(function (global) {
  'use strict';

  // Auto-load vega-config.js if not already loaded
  if (typeof document !== 'undefined' && !global.VEGA_CONFIG && !document.querySelector('script[src*="vega-config.js"]')) {
    var cfgScript = document.createElement('script');
    cfgScript.src = 'vega-config.js';
    cfgScript.async = false;
    (document.head || document.documentElement).appendChild(cfgScript);
  }

  var OTP_TTL_MS = 5 * 60 * 1000;
  var MESSAGES = {
    invalidPhone: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి. / Enter a valid 10-digit Indian mobile number.',
    invalidOtp: 'తప్పు OTP! దయచేసి మళ్లీ తనిఖీ చేయండి. / Invalid OTP! Please check and try again.',
    expiredOtp: 'OTP గడువు ముగిసింది! వాట్సాప్ కాల్ ద్వారా OTP పొందండి. / OTP expired! Request OTP via WhatsApp Call or SMS/Voice.',
    otpSent: 'OTP మీ WhatsApp నంబర్‌కు పంపబడింది! / OTP sent to your WhatsApp!',
    callTriggered: 'వాట్సాప్ కాల్ ద్వారా OTP ప్రారంభించబడింది! దయచేసి కాల్ స్వీకరించండి. / WhatsApp Call OTP triggered! Please answer the call.',
    smsTriggered: 'SMS ద్వారా OTP పంపబడింది! / OTP sent via SMS!',
    voiceTriggered: 'వాయిస్ కాల్ ద్వారా OTP ప్రారంభించబడింది! / Voice Call OTP triggered!',
    verifiedLogin: 'లాగిన్ విజయవంతమైంది! స్వాగతం. / Login verified successfully! Welcome.',
    networkError: 'నెట్‌వర్క్ లోపం! దయచేసి మళ్లీ ప్రయత్నించండి. / Network error! Please check your connection and try again.'
  };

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

  async function getGasOtpUrl() {
    var cfg = getConfig();
    var gasUrl = cfg.gasOtpUrl;
    try {
      var directUrl = await rtdbPath('settings/whatsapp/gasOtpUrl', 'GET');
      if (typeof directUrl === 'string' && directUrl.indexOf('https://') === 0) {
        return directUrl.trim();
      }
    } catch (e) {}
    try {
      var waSettings = await rtdbPath('settings/whatsapp', 'GET');
      if (waSettings && waSettings.gasOtpUrl && String(waSettings.gasOtpUrl).indexOf('https://') === 0) {
        return String(waSettings.gasOtpUrl).trim();
      }
    } catch (e) {}
    return gasUrl;
  }

  async function callAppsScript(payload) {
    var gasUrl = await getGasOtpUrl();
    if (!gasUrl) {
      return { ok: false, error: MESSAGES.networkError, message: MESSAGES.networkError };
    }
    try {
      var res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload)
      });
      var text = await res.text();
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.ok === 'undefined') parsed.ok = res.ok;
          return parsed;
        }
      } catch (e) {}
      return { ok: res.ok, raw: text };
    } catch (err) {
      return { ok: false, error: MESSAGES.networkError, message: MESSAGES.networkError, detail: String(err && err.message || err || '') };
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
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var now = Date.now();
    var record = {
      otp: otp,
      phone: norm,
      phone10: phone10,
      role: targetRole,
      channel: ch,
      createdAt: now,
      expiresAt: now + OTP_TTL_MS,
      verified: false
    };
    try {
      await rtdbPath('otp_sessions/' + phone10, 'PUT', record);
    } catch (e) {}

    var action = 'send_otp';
    if (ch === 'whatsapp_call') action = 'send_whatsapp_call';
    else if (ch === 'sms' || ch === 'voice') action = 'send_sms_voice_otp';

    var gasRes = await callAppsScript({
      action: action,
      channel: ch,
      otp: otp,
      mobile: norm,
      phone: norm,
      phone10: phone10,
      portal: targetRole,
      role: targetRole
    });
    if (!gasRes || gasRes.ok === false) {
      return { ok: false, channel: ch, error: (gasRes && gasRes.error) || MESSAGES.networkError, message: (gasRes && gasRes.error) || MESSAGES.networkError };
    }
    var msg = MESSAGES.otpSent;
    if (ch === 'whatsapp_call') msg = MESSAGES.callTriggered;
    else if (ch === 'sms') msg = MESSAGES.smsTriggered;
    else if (ch === 'voice') msg = MESSAGES.voiceTriggered;

    return { ok: true, channel: ch, phone: norm, phone10: phone10, expiresInSec: 300, message: msg, gasResponse: gasRes };
  }

  async function sendWhatsAppOtp(phone, role, options) {
    if (global.VegaOTP && typeof global.VegaOTP.sendWhatsAppOtp === 'function') {
      return global.VegaOTP.sendWhatsAppOtp(phone, role, options);
    }
    return dispatchBridgeOtp(phone, role, (options && options.channel) || 'whatsapp');
  }

  async function requestWhatsAppCallOtp(phone, role) {
    if (global.VegaOTP && typeof global.VegaOTP.requestWhatsAppCallOtp === 'function') {
      return global.VegaOTP.requestWhatsAppCallOtp(phone, role);
    }
    return dispatchBridgeOtp(phone, role, 'whatsapp_call');
  }

  async function requestSmsVoiceOtp(phone, role, channel) {
    if (global.VegaOTP && typeof global.VegaOTP.requestSmsVoiceOtp === 'function') {
      return global.VegaOTP.requestSmsVoiceOtp(phone, role, channel);
    }
    return dispatchBridgeOtp(phone, role, channel === 'voice' ? 'voice' : 'sms');
  }

  async function verifyWhatsAppOtp(phone, otp, role) {
    if (global.VegaOTP && typeof global.VegaOTP.verifyWhatsAppOtp === 'function') {
      return global.VegaOTP.verifyWhatsAppOtp(phone, otp, role);
    }
    var norm = normalizePhone(phone);
    if (!norm) return { ok: false, error: MESSAGES.invalidPhone, message: MESSAGES.invalidPhone };
    var code = String(otp || '').replace(/\D/g, '');
    if (code.length !== 6) return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
    var phone10 = norm.slice(2);
    var targetRole = String(role || 'customer').trim() || 'customer';
    try {
      var rec = await rtdbPath('otp_sessions/' + phone10, 'GET');
      if (rec && rec.otp) {
        if (rec.expiresAt && Date.now() > Number(rec.expiresAt)) {
          return { ok: false, expired: true, error: MESSAGES.expiredOtp, message: MESSAGES.expiredOtp };
        }
        if (String(rec.otp) !== code) {
          return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
        }
        await rtdbPath('otp_sessions/' + phone10, 'PATCH', { verified: true, verifiedAt: Date.now() }).catch(function () {});
        var session = saveSession(targetRole, { phone: phone10, phone10: phone10, digits: norm });
        return { ok: true, phone: norm, phone10: phone10, role: targetRole, session: session, message: MESSAGES.verifiedLogin };
      }
    } catch (e) {}
    return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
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
    requestWhatsAppCallOtp: requestWhatsAppCallOtp,
    requestSmsVoiceOtp: requestSmsVoiceOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    getSession: getSession,
    saveSession: saveSession,
    clearSession: clearSession,
    applyAuthBodyClass: applyAuthBodyClass
  };

  if (typeof global.sendWhatsAppOtp !== 'function') global.sendWhatsAppOtp = sendWhatsAppOtp;
  if (typeof global.requestWhatsAppCallOtp !== 'function') global.requestWhatsAppCallOtp = requestWhatsAppCallOtp;
  if (typeof global.requestSmsVoiceOtp !== 'function') global.requestSmsVoiceOtp = requestSmsVoiceOtp;
  if (typeof global.verifyWhatsAppOtp !== 'function') global.verifyWhatsAppOtp = verifyWhatsAppOtp;

  global.VegaSync = bridge;
  global.VegaSyncBridge = bridge;
  global.VegaBridge = Object.assign(global.VegaBridge || {}, bridge);
})(typeof window !== 'undefined' ? window : this);
