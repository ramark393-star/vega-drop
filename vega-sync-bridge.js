/**
 * Vega Drop - Sync Bridge (Firebase RTDB + Apps Script OTP + Order Sync)
 * VEGA DROP • MADDINENI TECHNOLOGIES | Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  function getCfg() {
    var cfg = global.VEGA_CONFIG || {};
    var rtdb = (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
    var gas = cfg.GAS_OTP_URL || global.GAS_OTP_URL || '';
    return { rtdbUrl: rtdb, gasOtpUrl: gas };
  }

  function normalizePhone(raw) {
    if (global.VegaOTP && typeof global.VegaOTP.normalizePhone === 'function') {
      return global.VegaOTP.normalizePhone(raw);
    }
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.indexOf('0') === 0) digits = digits.slice(1);
    return /^[6-9]\d{9}$/.test(digits) ? '91' + digits : '';
  }

  function cleanPath(path) {
    return String(path || '').replace(/^\/+|\/+$/g, '').replace(/\.json$/, '');
  }

  async function dbRequest(method, path, payload) {
    var cfg = getCfg();
    if (!cfg.rtdbUrl) throw new Error('FIREBASE_RTDB_URL is not configured in vega-config.js');
    var url = cfg.rtdbUrl + '/' + cleanPath(path) + '.json';
    var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
    if (payload !== undefined) opts.body = JSON.stringify(payload);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error('Firebase RTDB error: HTTP ' + res.status);
    return await res.json();
  }

  function dbGet(path) { return dbRequest('GET', path); }
  function dbPut(path, data) { return dbRequest('PUT', path, data); }
  function dbPatch(path, data) { return dbRequest('PATCH', path, data); }

  async function callAppsScript(payload) {
    var cfg = getCfg();
    if (!cfg.gasOtpUrl) throw new Error('GAS_OTP_URL is not configured in vega-config.js');
    var res = await fetch(cfg.gasOtpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload || {})
    });
    if (!res.ok) throw new Error('Apps Script error: HTTP ' + res.status);
    return await res.json();
  }

  async function sendWhatsAppOtp(phone, role) {
    if (global.VegaOTP && typeof global.VegaOTP.sendOTP === 'function') {
      return await global.VegaOTP.sendOTP(phone, role);
    }
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
    var res = await callAppsScript({ action: 'send_otp', phone: norm, role: role || 'customer' });
    return res && res.ok === true
      ? { ok: true, phone: norm, message: res.message || 'OTP sent via WhatsApp.' }
      : { ok: false, error: (res && res.error) || 'Failed to send WhatsApp OTP.' };
  }

  async function verifyWhatsAppOtp(phone, otp, role) {
    if (global.VegaOTP && typeof global.VegaOTP.verifyOTP === 'function') {
      return await global.VegaOTP.verifyOTP(phone, otp, role);
    }
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, verified: false, error: 'Invalid mobile number.' };
    var res = await callAppsScript({ action: 'verify_otp', phone: norm, otp: String(otp || '').trim(), role: role || 'customer' });
    if (res && res.ok === true && res.verified === true) {
      return { ok: true, verified: true, phone: norm, role: role || 'customer' };
    }
    return { ok: false, verified: false, error: (res && res.error) || 'Invalid or expired OTP.' };
  }

  async function placeOrder(orderInput) {
    var now = Date.now();
    var orderId = 'VD' + String(now).slice(-6) + String(Math.floor(10 + Math.random() * 90));
    var deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
    var order = Object.assign({}, orderInput, {
      id: orderId,
      status: 'PENDING',
      deliveryOtp: deliveryOtp,
      createdAt: now,
      updatedAt: now
    });
    await dbPut('orders/' + orderId, order);
    return { ok: true, orderId: orderId, order: order };
  }

  async function updateOrderStatus(orderId, status, extra) {
    var patch = Object.assign({}, extra || {}, {
      status: status,
      updatedAt: Date.now()
    });
    await dbPatch('orders/' + orderId, patch);
    return { ok: true, orderId: orderId, status: status };
  }

  async function getOrder(orderId) {
    return await dbGet('orders/' + orderId);
  }

  async function listOrders() {
    var data = await dbGet('orders');
    if (!data || typeof data !== 'object') return [];
    return Object.keys(data).map(function (k) {
      var item = data[k] || {};
      if (!item.id) item.id = k;
      return item;
    }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }

  async function verifyDeliveryOtp(orderId, otp) {
    var order = await getOrder(orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (String(order.deliveryOtp || '').trim() !== String(otp || '').trim()) {
      return { ok: false, error: 'Incorrect delivery OTP.' };
    }
    await updateOrderStatus(orderId, 'DELIVERED', { deliveredAt: Date.now() });
    return { ok: true, orderId: orderId };
  }

  async function getWalletSummary(phone) {
    var norm = normalizePhone(phone);
    if (!norm) return { balance: 0, totalEarned: 0, trips: 0 };
    var data = await dbGet('wallets/' + norm);
    return data || { balance: 0, totalEarned: 0, trips: 0 };
  }

  async function requestPayout(phone, amount, upiOrBank) {
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: 'Invalid phone.' };
    var id = 'PAY' + Date.now();
    await dbPut('payouts/' + id, {
      id: id,
      phone: norm,
      amount: Number(amount) || 0,
      destination: upiOrBank || '',
      status: 'REQUESTED',
      createdAt: Date.now()
    });
    return { ok: true, id: id };
  }

  async function saveRiderKyc(phone, kycData) {
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: 'Invalid phone.' };
    var payload = Object.assign({}, kycData, {
      phone: norm,
      updatedAt: Date.now()
    });
    await dbPatch('riders/' + norm, payload);
    return { ok: true, data: payload };
  }

  async function getRiderKyc(phone) {
    var norm = normalizePhone(phone);
    if (!norm) return null;
    return await dbGet('riders/' + norm);
  }

  global.VegaSyncBridge = {
    get GAS_OTP_URL() { return getCfg().gasOtpUrl; },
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
})(window);
