(function (global) {
  'use strict';

  // Auto-load vega-config.js and vega-splash.js if not already loaded
  if (typeof document !== 'undefined' && !global.VEGA_CONFIG && !document.querySelector('script[src*="vega-config.js"]')) {
    var cfgScript = document.createElement('script');
    cfgScript.src = 'vega-config.js';
    cfgScript.async = false;
    (document.head || document.documentElement).appendChild(cfgScript);
  }
  if (typeof document !== 'undefined' && !global.VegaSplashLoaded && !document.querySelector('script[src*="vega-splash.js"]')) {
    global.VegaSplashLoaded = true;
    var splashScript = document.createElement('script');
    splashScript.src = 'vega-splash.js';
    splashScript.async = false;
    (document.head || document.documentElement).appendChild(splashScript);
  }

  var OTP_TTL_MS = 5 * 60 * 1000;
  var DEFAULT_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  var DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';
  var OTP_GATEWAY_PORTAL = 'customer';

  var MESSAGES = {
    invalidPhone: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి. / Enter a valid 10-digit Indian mobile number.',
    invalidOtp: 'తప్పు OTP! దయచేసి మళ్లీ తనిఖీ చేయండి. / Invalid OTP! Please check and try again.',
    expiredOtp: 'OTP గడువు ముగిసింది! వాట్సాప్ కాల్ ద్వారా OTP పొందండి. / OTP expired! Request OTP via WhatsApp Call or SMS/Voice.',
    otpSent: 'OTP మీ WhatsApp నంబర్‌కు పంపబడింది! / OTP sent to your WhatsApp!',
    callTriggered: 'వాట్సాప్ కాల్ ద్వారా OTP ప్రారంభించబడింది! దయచేసి కాల్ స్వీకరించండి. / WhatsApp Call OTP triggered! Please answer the call.',
    smsTriggered: 'SMS ద్వారా OTP పంపబడింది! / OTP sent via SMS!',
    voiceTriggered: 'వాయిస్ కాల్ ద్వారా OTP ప్రారంభించబడింది! / Voice Call OTP triggered!',
    verifiedLogin: 'లాగిన్ విజయవంతమైంది! స్వాగతం. / Login verified successfully! Welcome.',
    timeoutError: '15 సెకన్లలో సర్వర్ స్పందించలేదు! మళ్లీ ప్రయత్నించండి. / Server timeout (15s). Please retry.',
    networkError: 'నెట్‌వర్క్ లోపం! దయచేసి మళ్లీ ప్రయత్నించండి. / Network error! Please check your connection and try again.'
  };

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    var rtdb = (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || DEFAULT_RTDB_URL).replace(/\/+$/, '');
    var gas = cfg.GAS_OTP_URL || global.GAS_OTP_URL || DEFAULT_GAS_URL;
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
    var url = cfg.rtdbUrl + '/' + path.replace(/^\/+/, '') + '.json';
    var opts = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error('RTDB HTTP ' + res.status);
    return res.json();
  }

  async function getGasOtpUrl() {
    var cfg = getConfig();
    var gasUrl = cfg.gasOtpUrl;
    try {
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 5000);
      var res = await fetch(cfg.rtdbUrl + '/settings/whatsapp/gasOtpUrl.json', { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        var directUrl = await res.json();
        if (typeof directUrl === 'string' && directUrl.trim().indexOf('https://') === 0) {
          return directUrl.trim();
        }
      }
    } catch (e) {}
    return gasUrl;
  }

  async function callAppsScript(payload) {
    var gasUrl = await getGasOtpUrl();
    if (!gasUrl) {
      return { ok: false, error: MESSAGES.networkError, message: MESSAGES.networkError };
    }
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 15000);
    try {
      var res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      var text = await res.text();
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.ok === 'undefined') parsed.ok = res.ok;
          return parsed;
        }
      } catch (e) {}
      return { ok: res.ok, raw: text, message: res.ok ? MESSAGES.otpSent : ('HTTP ' + res.status) };
    } catch (err) {
      clearTimeout(timer);
      var isTimeout = err && (err.name === 'AbortError' || String(err.message).indexOf('aborted') !== -1);
      var errMsg = isTimeout ? MESSAGES.timeoutError : MESSAGES.networkError;
      return { ok: false, error: errMsg, message: errMsg, detail: String((err && err.message) || err || '') };
    }
  }

  function applyAuthBodyClass(isLoggedIn) {
    if (typeof document === 'undefined' || !document.body) return;
    if (isLoggedIn) {
      document.body.classList.remove('is-logged-out');
      document.body.classList.add('is-logged-in');
    } else {
      document.body.classList.remove('is-logged-in');
      document.body.classList.add('is-logged-out');
    }
  }

  function saveSession(role, sessionData) {
    var key = 'vega_session_' + String(role || 'customer').toLowerCase();
    var payload = Object.assign({ role: role || 'customer', verified: true, loggedInAt: Date.now() }, sessionData || {});
    try {
      global.localStorage.setItem(key, JSON.stringify(payload));
      global.localStorage.setItem('vega_session_latest', JSON.stringify(payload));
    } catch (e) {}
    applyAuthBodyClass(true);
    return payload;
  }

  function getSession(role) {
    var key = 'vega_session_' + String(role || 'customer').toLowerCase();
    try {
      var raw = global.localStorage.getItem(key) || global.localStorage.getItem('vega_session_latest');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.verified ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function clearSession(role) {
    var key = 'vega_session_' + String(role || 'customer').toLowerCase();
    try {
      global.localStorage.removeItem(key);
      global.localStorage.removeItem('vega_session_latest');
    } catch (e) {}
    applyAuthBodyClass(false);
  }

  async function dispatchBridgeOtp(phone, role, channel) {
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: MESSAGES.invalidPhone, message: MESSAGES.invalidPhone };
    var phone10 = norm.slice(2);
    var targetRole = String(role || 'customer').trim() || 'customer';
    var ch = String(channel || 'whatsapp').trim().toLowerCase();

    var action = 'send_otp';
    if (ch === 'whatsapp_call') action = 'whatsapp_call_otp';
    else if (ch === 'sms' || ch === 'voice') action = 'sms_voice_fallback';

    var otpBranding = (global.VEGA_CONFIG && global.VEGA_CONFIG.OTP_BRANDING) || {};
    var gasRes = await callAppsScript({
      action: action,
      channel: ch,
      company_name: otpBranding.company_name || 'VEGA DROP',
      brand_name: 'VEGA DROP',
      template_name: otpBranding.template_name || 'vega_drop_otp',
      message: otpBranding.message_template || 'Your VEGA DROP verification code is {{otp}}. Valid for 5 minutes. Do not share this code with anyone.',
      phone: norm,
      mobile: norm,
      phone10: phone10,
      portal: OTP_GATEWAY_PORTAL,
      role: OTP_GATEWAY_PORTAL
    });

    if (gasRes && gasRes.ok) {
      var defaultMsg = ch === 'whatsapp_call' ? MESSAGES.callTriggered : (ch === 'sms' || ch === 'voice' ? MESSAGES.smsTriggered : MESSAGES.otpSent);
      gasRes.message = gasRes.messageTe ? (gasRes.messageTe + ' / ' + (gasRes.message || defaultMsg)) : (gasRes.message || defaultMsg);
      gasRes.phone = norm;
      gasRes.phone10 = phone10;
    } else if (gasRes) {
      gasRes.message = gasRes.messageTe ? (gasRes.messageTe + ' / ' + (gasRes.message || '')) : (gasRes.message || gasRes.error || MESSAGES.networkError);
    }
    return gasRes;
  }

  function sendWhatsAppOtp(phone, role) {
    return dispatchBridgeOtp(phone, role, 'whatsapp');
  }

  function requestWhatsAppCallOtp(phone, role) {
    return dispatchBridgeOtp(phone, role, 'whatsapp_call');
  }

  function requestSmsVoiceOtp(phone, role, mode) {
    return dispatchBridgeOtp(phone, role, mode || 'sms');
  }

  async function verifyWhatsAppOtp(phone, otp, role) {
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: MESSAGES.invalidPhone, message: MESSAGES.invalidPhone };
    var code = String(otp || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
    var targetRole = String(role || 'customer').trim() || 'customer';

    var gasRes = await callAppsScript({
      action: 'verify_otp',
      phone: norm,
      mobile: norm,
      otp: code,
      portal: OTP_GATEWAY_PORTAL,
      role: OTP_GATEWAY_PORTAL
    });

    if (gasRes && gasRes.ok) {
      var sess = saveSession(targetRole, {
        phone: norm,
        phone10: norm.slice(2),
        sessionToken: gasRes.sessionToken || ('vd_' + Date.now()),
        expiresAt: gasRes.expiresAt || (Date.now() + 24 * 60 * 60 * 1000)
      });
      var nodeMap = { customer: 'users', rider: 'riders', shop: 'shops', admin: 'admins', support: 'support_agents' };
      var node = (nodeMap[targetRole.toLowerCase()] || 'users') + '/' + norm;
      try {
        await rtdbPath(node, 'PATCH', {
          phone: norm,
          localPhone: norm.slice(2),
          lastLoginAt: Date.now(),
          whatsappVerified: true
        });
      } catch (e) {}
      gasRes.session = sess;
      gasRes.message = MESSAGES.verifiedLogin;
    } else if (gasRes) {
      gasRes.message = gasRes.messageTe ? (gasRes.messageTe + ' / ' + (gasRes.message || MESSAGES.invalidOtp)) : (gasRes.message || gasRes.error || MESSAGES.invalidOtp);
    }
    return gasRes;
  }

  async function placeOrder(orderData) {
    var orderId = (orderData && orderData.id) || ('VD' + Date.now().toString(36).toUpperCase());
    var payload = Object.assign({ id: orderId, status: 'PLACED', createdAt: Date.now() }, orderData || {});
    await rtdbPath('orders/' + orderId, 'PUT', payload);
    return payload;
  }

  async function updateOrderStatus(orderId, status, extra) {
    var patch = Object.assign({ status: status, updatedAt: Date.now() }, extra || {});
    await rtdbPath('orders/' + orderId, 'PATCH', patch);
    return patch;
  }

  async function getOrder(orderId) {
    return rtdbPath('orders/' + orderId, 'GET');
  }

  async function listOrders() {
    var data = await rtdbPath('orders', 'GET');
    if (!data) return [];
    return Object.keys(data).map(function (k) { return data[k]; });
  }

  async function verifyDeliveryOtp(orderId, otp) {
    var order = await getOrder(orderId);
    if (!order || String(order.deliveryOtp || '') !== String(otp || '').trim()) {
      return { ok: false, error: 'Invalid delivery OTP' };
    }
    await updateOrderStatus(orderId, 'DELIVERED', { deliveredAt: Date.now() });
    return { ok: true };
  }

  async function getWalletSummary(riderPhone) {
    var p = normalizePhone(riderPhone);
    var wallet = await rtdbPath('wallets/' + p, 'GET').catch(function () { return null; });
    return wallet || { balance: 0, totalEarned: 0, pendingPayout: 0, transactions: [] };
  }

  async function requestPayout(riderPhone, amount, method) {
    var p = normalizePhone(riderPhone);
    var reqId = 'PAY' + Date.now().toString(36).toUpperCase();
    var payload = { id: reqId, riderPhone: p, amount: Number(amount), method: method || 'UPI', status: 'REQUESTED', createdAt: Date.now() };
    await rtdbPath('payoutRequests/' + reqId, 'PUT', payload);
    return payload;
  }

  async function saveRiderKyc(riderPhone, kycData) {
    var p = normalizePhone(riderPhone);
    var payload = Object.assign({}, kycData, { phone: p, updatedAt: Date.now() });
    await rtdbPath('riders/' + p + '/kyc', 'PUT', payload);
    return payload;
  }

  async function getRiderKyc(riderPhone) {
    var p = normalizePhone(riderPhone);
    return rtdbPath('riders/' + p + '/kyc', 'GET');
  }

  var bridge = {
    MESSAGES: MESSAGES,
    getConfig: getConfig,
    getGasOtpUrl: getGasOtpUrl,
    normalizePhone: normalizePhone,
    dbGet: function (path) { return rtdbPath(path, 'GET'); },
    dbPut: function (path, data) { return rtdbPath(path, 'PUT', data); },
    dbPatch: function (path, data) { return rtdbPath(path, 'PATCH', data); },
    dbPush: function (path, data) { return rtdbPath(path, 'POST', data); },
    dbDelete: function (path) { return rtdbPath(path, 'DELETE'); },
    callAppsScript: callAppsScript,
    sendWhatsAppOtp: sendWhatsAppOtp,
    sendWhatsappOtp: sendWhatsAppOtp,
    requestWhatsAppCallOtp: requestWhatsAppCallOtp,
    requestSmsVoiceOtp: requestSmsVoiceOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    verifyWhatsappOtp: verifyWhatsAppOtp,
    getSession: getSession,
    saveSession: saveSession,
    clearSession: clearSession,
    applyAuthBodyClass: applyAuthBodyClass,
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

  if (typeof global.sendWhatsAppOtp !== 'function') global.sendWhatsAppOtp = sendWhatsAppOtp;
  if (typeof global.requestWhatsAppCallOtp !== 'function') global.requestWhatsAppCallOtp = requestWhatsAppCallOtp;
  if (typeof global.requestSmsVoiceOtp !== 'function') global.requestSmsVoiceOtp = requestSmsVoiceOtp;
  if (typeof global.verifyWhatsAppOtp !== 'function') global.verifyWhatsAppOtp = verifyWhatsAppOtp;

  global.VegaSync = bridge;
  global.VegaSyncBridge = bridge;
  global.VegaBridge = Object.assign(global.VegaBridge || {}, bridge);
})(typeof window !== 'undefined' ? window : this);
