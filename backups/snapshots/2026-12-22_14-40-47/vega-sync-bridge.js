/**
 * Vega Drop - Sync Bridge (Firebase RTDB + Apps Script OTP + Order Splits)
 * Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  const FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.' + 'firebaseio.com';
  const FIREBASE_RTDB_FALLBACK_URL = 'https://vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.app';
  let activeRtdbUrl = FIREBASE_RTDB_URL;
  const APPS_SCRIPT_URL = 'https://script.google.' + 'com/macros/s/AKfycbywwOix5cNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NWayib6Us46DNrJwRrag/exec';

  function normalizePath(path) {
    const clean = String(path || '').replace(/^\/+/, '').replace(/\.json$/, '');
    return clean ? '/' + clean : '';
  }

  function normalizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return '91' + digits;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits;
  }

  async function rtdbRequest(method, path, body) {
    const cleanPath = normalizePath(path);
    const opts = {
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body !== undefined) opts.body = JSON.stringify(body);
    let res = await fetch(activeRtdbUrl + cleanPath + '.json', opts);
    if (res.status === 404 && activeRtdbUrl !== FIREBASE_RTDB_FALLBACK_URL) {
      const fallbackRes = await fetch(FIREBASE_RTDB_FALLBACK_URL + cleanPath + '.json', opts);
      if (fallbackRes.ok) {
        activeRtdbUrl = FIREBASE_RTDB_FALLBACK_URL;
      }
      res = fallbackRes;
    }
    if (!res.ok) throw new Error('RTDB ' + method + ' failed: ' + res.status);
    return res.json();
  }

  function dbGet(path) { return rtdbRequest('GET', path); }
  function dbPut(path, data) { return rtdbRequest('PUT', path, data); }
  function dbPatch(path, data) { return rtdbRequest('PATCH', path, data); }

  async function callAppsScript(payload) {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload || {})
    });
    const text = await res.text();
    try { return JSON.parse(text); } catch (e) { return { ok: res.ok, raw: text }; }
  }

  async function sendWhatsAppOtp(phone, portalId) {
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      throw new Error('Valid 10-digit mobile number required');
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const now = Date.now();
    const sessionData = {
      phone: cleanPhone,
      portal: portalId || 'customer',
      otp: otp,
      verified: false,
      createdAt: new Date(now).toISOString(),
      expiresAt: now + 5 * 60 * 1000
    };
    try {
      await dbPut('/otp_sessions/' + cleanPhone, sessionData);
    } catch (e) {
      console.warn('RTDB OTP session save fallback:', e);
      try {
        global.localStorage.setItem('vega_otp_session_' + cleanPhone, JSON.stringify(sessionData));
      } catch (lsErr) {}
    }
    try {
      await callAppsScript({
        action: 'sendWhatsAppOtp',
        phone: cleanPhone,
        portal: portalId || 'customer',
        otp: otp
      });
    } catch (err) {
      console.warn('Apps Script OTP notice:', err);
    }
    return { ok: true, phone: cleanPhone, portal: portalId || 'customer' };
  }

  async function verifyWhatsAppOtp(phone, code, portalId) {
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(code || '').trim();
    if (!cleanPhone || !cleanCode) {
      return { ok: false, error: 'Phone and OTP are required' };
    }
    let session = null;
    try {
      session = await dbGet('/otp_sessions/' + cleanPhone);
    } catch (e) {
      session = null;
    }
    if (!session || !session.otp) {
      try {
        const raw = global.localStorage.getItem('vega_otp_session_' + cleanPhone);
        if (raw) session = JSON.parse(raw);
      } catch (lsErr) {}
    }
    if (!session || !session.otp) {
      return { ok: false, error: 'OTP session not found. Please resend OTP.' };
    }
    if (session.expiresAt && Date.now() > Number(session.expiresAt)) {
      return { ok: false, error: 'OTP expired. Please resend OTP.' };
    }
    if (String(session.otp).trim() !== cleanCode) {
      return { ok: false, error: 'Invalid OTP code' };
    }
    const portal = portalId || session.portal || 'customer';
    const verifiedAt = new Date().toISOString();
    try {
      await dbPatch('/otp_sessions/' + cleanPhone, {
        verified: true,
        portal: portal,
        verifiedAt: verifiedAt
      });
    } catch (e) {}
    try {
      const updatedSession = Object.assign({}, session, {
        verified: true,
        portal: portal,
        verifiedAt: verifiedAt
      });
      global.localStorage.setItem('vega_otp_session_' + cleanPhone, JSON.stringify(updatedSession));
    } catch (lsErr) {}
    return { ok: true, verified: true, phone: cleanPhone, portal: portal };
  }

  function calculateOrderSplits(totalAmount, options) {
    const opts = options || {};
    const total = Math.max(0, Math.round(Number(totalAmount || 0)));
    const deliveryFee = opts.deliveryFee !== undefined ? Number(opts.deliveryFee) : Math.min(45, Math.max(20, Math.round(total * 0.12)));
    const platformFee = opts.platformFee !== undefined ? Number(opts.platformFee) : Math.max(5, Math.round(total * 0.05));
    const subtotal = Math.max(0, total - deliveryFee - platformFee);
    const commission = Math.round(subtotal * 0.12) + platformFee;
    const shopPayout = Math.max(0, subtotal - Math.round(subtotal * 0.12));
    const riderPayout = deliveryFee;
    return {
      total: total,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      platformFee: platformFee,
      commission: commission,
      shopPayout: shopPayout,
      riderPayout: riderPayout,
      paymentMethod: opts.paymentMethod || 'UPI_QR'
    };
  }

  async function upsertOrder(orderId, orderData) {
    const id = String(orderId || ('VG-' + Date.now()));
    const payload = Object.assign({ id: id, updatedAt: new Date().toISOString() }, orderData || {});
    await dbPatch('/orders/' + id, payload);
    return payload;
  }

  async function updateOrderStatus(orderId, status, extra) {
    const patch = Object.assign({ status: status, updatedAt: new Date().toISOString() }, extra || {});
    return dbPatch('/orders/' + String(orderId), patch);
  }

  function getPortalState(portalId) { return dbGet('/portal_state/' + String(portalId || 'customer')); }
  function setPortalState(portalId, state) { return dbPatch('/portal_state/' + String(portalId || 'customer'), state || {}); }

  const bridge = {
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    APPS_SCRIPT_URL: APPS_SCRIPT_URL,
    normalizePhone: normalizePhone,
    dbGet: dbGet,
    dbPut: dbPut,
    dbPatch: dbPatch,
    callAppsScript: callAppsScript,
    sendWhatsAppOtp: sendWhatsAppOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    calculateOrderSplits: calculateOrderSplits,
    upsertOrder: upsertOrder,
    updateOrderStatus: updateOrderStatus,
    getPortalState: getPortalState,
    setPortalState: setPortalState
  };

  global.VegaSyncBridge = bridge;
  global.VegaBridge = bridge;
  global.sendWhatsAppOtp = sendWhatsAppOtp;
})(window);
