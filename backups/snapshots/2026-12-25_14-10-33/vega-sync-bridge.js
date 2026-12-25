(function (global) {
  'use strict';

  // Auto-load vega-config.js if not already loaded
  if (typeof document !== 'undefined' && !global.VEGA_CONFIG && !document.querySelector('script[src*="vega-config.js"]')) {
    var cfgScript = document.createElement('script');
    cfgScript.src = 'vega-config.js';
    cfgScript.async = false;
    (document.head || document.documentElement).appendChild(cfgScript);
  }

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    var rtdb = (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
    var gas = cfg.GAS_OTP_URL || global.GAS_OTP_URL || '';
    return { rtdbUrl: rtdb, gasOtpUrl: gas };
  }

  function normalizePhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    if (d.length === 11 && d.indexOf('0') === 0) d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? '91' + d : '';
  }

  async function rtdbPath(path, method, body) {
    var cfg = getConfig();
    if (!cfg.rtdbUrl) throw new Error('FIREBASE_RTDB_URL not configured in vega-config.js');
    var url = cfg.rtdbUrl + '/' + path.replace(/^\/+/, '') + '.json';
    var opts = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error('RTDB HTTP ' + res.status);
    return res.json();
  }

  async function callAppsScript(payload) {
    var cfg = getConfig();
    var gasUrl = cfg.gasOtpUrl;
    try {
      var waSettings = await rtdbPath('settings/whatsapp', 'GET');
      if (waSettings && waSettings.gasOtpUrl) gasUrl = waSettings.gasOtpUrl;
    } catch (e) {}
    if (!gasUrl) throw new Error('GAS_OTP_URL not configured in vega-config.js');
    var res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    var text = await res.text();
    try { return JSON.parse(text); } catch (e) { return { ok: res.ok, raw: text }; }
  }

  async function sendWhatsAppOtp(phone, role) {
    if (global.VegaOTP && typeof global.VegaOTP.sendOTP === 'function') {
      return await global.VegaOTP.sendOTP(phone, role);
    }
    var norm = normalizePhone(phone);
    if (!norm) throw new Error('Invalid 10-digit Indian mobile number.');
    var phone10 = norm.slice(2);
    var targetRole = String(role || 'customer').trim() || 'customer';
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var record = {
      otp: otp,
      phone: norm,
      phone10: phone10,
      portal: targetRole,
      createdAt: Date.now(),
      expiresAt: Date.now() + 300000
    };
    try { localStorage.setItem('vega_otp_' + phone10, JSON.stringify(record)); } catch (e) {}
    try { await rtdbPath('vega_otp_logs/' + phone10, 'PUT', record); } catch (e) {}
    var resp = await callAppsScript({
      action: 'sendWhatsAppOtp',
      phone: norm,
      mobile: phone10,
      otp: otp,
      portal: targetRole,
      role: targetRole
    });
    if (resp && resp.ok === false) {
      throw new Error(resp.error || 'WhatsApp OTP send failed.');
    }
    return resp;
  }

  async function verifyWhatsAppOtp(phone, otp, role) {
    if (global.VegaOTP && typeof global.VegaOTP.verifyOTP === 'function') {
      return await global.VegaOTP.verifyOTP(phone, otp, role);
    }
    var norm = normalizePhone(phone);
    if (!norm) throw new Error('Invalid phone number.');
    var phone10 = norm.slice(2);
    var code = String(otp || '').replace(/\D/g, '');
    if (code.length !== 6) throw new Error('Enter the 6-digit OTP.');
    var record = null;
    try { record = await rtdbPath('vega_otp_logs/' + phone10, 'GET'); } catch (e) {}
    if (!record) {
      try {
        var raw = localStorage.getItem('vega_otp_' + phone10);
        if (raw) record = JSON.parse(raw);
      } catch (e) {}
    }
    if (!record || String(record.otp) !== code || (record.expiresAt && Number(record.expiresAt) < Date.now())) {
      throw new Error('Invalid or expired OTP.');
    }
    try { localStorage.removeItem('vega_otp_' + phone10); } catch (e) {}
    var sessionObj = {
      phone: norm,
      phone10: phone10,
      e164: '+' + norm,
      role: role || 'customer',
      verifiedAt: Date.now()
    };
    saveSession(role || 'customer', sessionObj);
    return { ok: true, verified: true, session: sessionObj };
  }

  function saveSession(role, sessionObj) {
    try {
      localStorage.setItem('vega_session_' + (role || 'customer'), JSON.stringify(sessionObj));
    } catch (e) {}
  }

  function getSession(role) {
    try {
      var raw = localStorage.getItem('vega_session_' + (role || 'customer'));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function clearSession(role) {
    try {
      localStorage.removeItem('vega_session_' + (role || 'customer'));
    } catch (e) {}
  }

  async function placeOrder(order) {
    var id = order.orderId || ('VG' + Date.now());
    var deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
    var payload = Object.assign({}, order, {
      orderId: id,
      deliveryOtp: deliveryOtp,
      status: order.status || 'placed',
      createdAt: order.createdAt || Date.now(),
      updatedAt: Date.now()
    });
    await rtdbPath('orders/' + id, 'PUT', payload);
    return { ok: true, orderId: id, deliveryOtp: deliveryOtp, order: payload };
  }

  async function updateOrderStatus(orderId, status, extra) {
    var patch = Object.assign({ status: status, updatedAt: Date.now() }, extra || {});
    await rtdbPath('orders/' + orderId, 'PATCH', patch);
    return { ok: true, orderId: orderId, status: status };
  }

  async function getOrder(orderId) {
    return rtdbPath('orders/' + orderId, 'GET');
  }

  async function listOrders(filter) {
    var data = await rtdbPath('orders', 'GET');
    if (!data) return [];
    var arr = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
    if (filter && filter.status) {
      arr = arr.filter(function (o) { return o.status === filter.status; });
    }
    if (filter && filter.customerPhone) {
      var p = normalizePhone(filter.customerPhone);
      arr = arr.filter(function (o) { return normalizePhone(o.customerPhone) === p; });
    }
    if (filter && filter.riderPhone) {
      var rp = normalizePhone(filter.riderPhone);
      arr = arr.filter(function (o) { return normalizePhone(o.riderPhone) === rp; });
    }
    arr.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    return arr;
  }

  async function verifyDeliveryOtp(orderId, otp) {
    var order = await getOrder(orderId);
    if (!order) return { ok: false, error: 'Order not found' };
    if (String(order.deliveryOtp || '') !== String(otp || '').trim()) {
      return { ok: false, error: 'Invalid delivery OTP' };
    }
    await updateOrderStatus(orderId, 'delivered', { deliveredAt: Date.now() });
    return { ok: true };
  }

  async function getWalletSummary(riderPhone) {
    var rp = normalizePhone(riderPhone);
    if (!rp) return { balance: 0, totalEarned: 0, payouts: [] };
    var w = (await rtdbPath('wallets/' + rp, 'GET')) || { balance: 0, totalEarned: 0, payouts: [] };
    return w;
  }

  async function requestPayout(riderPhone, amount, method) {
    var rp = normalizePhone(riderPhone);
    if (!rp) return { ok: false, error: 'Invalid rider phone' };
    var w = await getWalletSummary(rp);
    var amt = Number(amount || 0);
    if (amt <= 0 || amt > (w.balance || 0)) {
      return { ok: false, error: 'Insufficient wallet balance' };
    }
    var reqId = 'PO' + Date.now();
    var payout = { id: reqId, amount: amt, method: method || 'UPI', status: 'requested', requestedAt: Date.now() };
    var payouts = Array.isArray(w.payouts) ? w.payouts.slice() : [];
    payouts.unshift(payout);
    await rtdbPath('wallets/' + rp, 'PATCH', { balance: (w.balance || 0) - amt, payouts: payouts });
    return { ok: true, payout: payout };
  }

  async function saveRiderKyc(riderPhone, kycData) {
    var rp = normalizePhone(riderPhone);
    if (!rp) return { ok: false, error: 'Invalid rider phone' };
    await rtdbPath('riders/' + rp + '/kyc', 'PUT', Object.assign({}, kycData, { updatedAt: Date.now() }));
    return { ok: true };
  }

  async function getRiderKyc(riderPhone) {
    var rp = normalizePhone(riderPhone);
    if (!rp) return null;
    return rtdbPath('riders/' + rp + '/kyc', 'GET');
  }

  // Standard VegaSync API
  global.VegaSync = {
    normalizePhone: normalizePhone,
    rtdbPath: rtdbPath,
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

  // Compatibility Bridge for admin.html and other portals
  global.VegaSyncBridge = {
    getSession: getSession,
    saveSession: saveSession,
    clearSession: clearSession,
    sendWhatsappOtp: sendWhatsAppOtp,
    verifyWhatsappOtp: async function (phone, otp, role) {
      var res = await verifyWhatsAppOtp(phone, otp, role);
      return res.session;
    },
    dbGet: function (path) { return rtdbPath(path, 'GET'); },
    dbPut: function (path, data) { return rtdbPath(path, 'PUT', data); },
    dbPatch: function (path, data) { return rtdbPath(path, 'PATCH', data); }
  };

  (function () {
    if (typeof document === 'undefined') return;
    if (document.querySelector('script[src*="vega-splash.js"]') || window.__VEGA_SPLASH_INJECTED__) return;
    window.__VEGA_SPLASH_INJECTED__ = true;
    var s = document.createElement('script');
    s.src = 'vega-splash.js';
    s.async = false;
    (document.head || document.documentElement).appendChild(s);
  })();
})(typeof window !== 'undefined' ? window : this);
