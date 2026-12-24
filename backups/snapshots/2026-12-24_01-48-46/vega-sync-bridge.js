/**
 * Vega Drop - Sync Bridge v27 (Firebase RTDB + Apps Script OTP + Order Splits)
 * Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  const FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.' + 'firebaseio.com';
  const FIREBASE_RTDB_FALLBACK_URL = 'https://vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.app';
  let activeRtdbUrl = FIREBASE_RTDB_URL;
  const GAS_OTP_URL = 'https://script.google.com/macros/s/AKfycbzIz4TD_PXgunT6bIB8hqxWHfcOmJuS7ac76DCibt8GZcboM0P6O7KmU65z4tRBqJgF9w/exec';
  const APPS_SCRIPT_URL = GAS_OTP_URL;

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
    const res = await fetch(GAS_OTP_URL, {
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
      global.localStorage.setItem('vega_otp_session_' + cleanPhone, JSON.stringify(sessionData));
    } catch (lsErr) {}
    const res = await callAppsScript({
      action: 'sendWhatsAppOtp',
      phone: cleanPhone,
      portal: portalId || 'customer',
      otp: otp
    });
    if (res && res.ok === true) {
      if (res.otp) {
        sessionData.otp = String(res.otp);
        try {
          global.localStorage.setItem('vega_otp_session_' + cleanPhone, JSON.stringify(sessionData));
        } catch (lsErr) {}
      }
      return Object.assign({
        ok: true,
        phone: cleanPhone,
        portal: portalId || 'customer',
        otp: sessionData.otp
      }, res);
    }
    return res || { ok: false, error: 'OTP service unavailable' };
  }

  async function verifyWhatsAppOtp(phone, code, portalId) {
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(code || '').trim();
    if (!cleanPhone || !cleanCode) {
      return { ok: false, error: 'Phone and OTP are required' };
    }
    let session = null;
    try {
      const raw = global.localStorage.getItem('vega_otp_session_' + cleanPhone);
      if (raw) session = JSON.parse(raw);
    } catch (lsErr) {}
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
      const updatedSession = Object.assign({}, session, {
        verified: true,
        portal: portal,
        verifiedAt: verifiedAt
      });
      global.localStorage.setItem('vega_otp_session_' + cleanPhone, JSON.stringify(updatedSession));
    } catch (lsErr) {}
    return { ok: true, verified: true, phone: cleanPhone, portal: portal };
  }

  async function placeOrder(orderData) {
    const orderId = 'VD-' + Date.now().toString().slice(-6);
    const deliveryOtp = String(Math.floor(100000 + Math.random() * 900000));
    const subtotal = Number(orderData.subtotal || 0);
    const deliveryFee = Number(orderData.deliveryFee || 25);
    const platformFee = Number(orderData.platformFee || 5);
    const total = subtotal + deliveryFee + platformFee;
    const order = Object.assign({}, orderData, {
      id: orderId,
      deliveryOtp: deliveryOtp,
      status: 'PLACED',
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      platformFee: platformFee,
      total: total,
      shopShare: Math.round(subtotal * 0.9),
      riderShare: deliveryFee,
      platformShare: Math.round(subtotal * 0.1) + platformFee,
      createdAt: new Date().toISOString()
    });
    await dbPut('/orders/' + orderId, order);
    try {
      await callAppsScript({ action: 'placeOrder', order: order });
    } catch (e) {}
    return { ok: true, order: order };
  }

  async function updateOrderStatus(orderId, status, extra) {
    const patch = Object.assign({ status: status, updatedAt: new Date().toISOString() }, extra || {});
    await dbPatch('/orders/' + orderId, patch);
    try {
      await callAppsScript({ action: 'updateOrderStatus', orderId: orderId, status: status, extra: extra || {} });
    } catch (e) {}
    return { ok: true, orderId: orderId, status: status };
  }

  async function getOrder(orderId) {
    return dbGet('/orders/' + orderId);
  }

  async function listOrders() {
    const data = await dbGet('/orders');
    if (!data) return [];
    return Object.keys(data).map((k) => data[k]).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function verifyDeliveryOtp(orderId, otp) {
    const order = await getOrder(orderId);
    if (!order) return { ok: false, error: 'Order not found' };
    if (String(order.deliveryOtp) !== String(otp).trim()) {
      return { ok: false, error: 'Invalid delivery OTP' };
    }
    await updateOrderStatus(orderId, 'DELIVERED', { deliveredAt: new Date().toISOString() });
    return { ok: true, orderId: orderId };
  }

  async function getWalletSummary(phone) {
    const cleanPhone = normalizePhone(phone);
    return (await dbGet('/wallets/' + cleanPhone)) || { balance: 0, pendingPayout: 0, totalEarned: 0 };
  }

  async function requestPayout(phone, amount, upiId) {
    const cleanPhone = normalizePhone(phone);
    const reqId = 'PAY-' + Date.now().toString().slice(-6);
    const payout = {
      id: reqId,
      phone: cleanPhone,
      amount: Number(amount),
      upiId: upiId,
      status: 'REQUESTED',
      createdAt: new Date().toISOString()
    };
    await dbPut('/payouts/' + reqId, payout);
    return { ok: true, payout: payout };
  }

  async function saveRiderKyc(phone, kycData) {
    const cleanPhone = normalizePhone(phone);
    const data = Object.assign({}, kycData, { phone: cleanPhone, updatedAt: new Date().toISOString() });
    await dbPut('/riders/' + cleanPhone + '/kyc', data);
    return { ok: true, kyc: data };
  }

  async function getRiderKyc(phone) {
    const cleanPhone = normalizePhone(phone);
    return dbGet('/riders/' + cleanPhone + '/kyc');
  }

  const VegaSyncBridge = {
    GAS_OTP_URL: GAS_OTP_URL,
    normalizePhone: normalizePhone,
    dbGet: dbGet,
    dbPut: dbPut,
    dbPatch: dbPatch,
    callAppsScript: callAppsScript,
    sendWhatsAppOtp: sendWhatsAppOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    placeOrder: placeOrder,
    updateOrderStatus: updateOrderStatus,
    getOrder: getOrder,
    listOrders: listOrders,
    verifyDeliveryOtp: verifyDeliveryOtp,
    getWalletSummary: getWalletSummary,
    requestPayout: requestPayout,
    saveRiderKyc: saveRiderKyc,
    getRiderKyc: getRiderKyc
  };

  global.VegaSyncBridge = VegaSyncBridge;
})(window);
