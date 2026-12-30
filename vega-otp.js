(function (global) {
  'use strict';

  var OTP_TTL_MS = 5 * 60 * 1000;
  var RTDB_BASE_URL = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  var VEGADROP_GAS_OTP_URL = 'https://script.google.com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';

  var MESSAGES = {
    invalidPhone: 'Enter a valid 10-digit Indian mobile number.',
    otpSent: 'OTP sent via WhatsApp! Valid for 5 minutes.',
    callTriggered: 'WhatsApp call OTP triggered. Answer the incoming call.',
    smsTriggered: 'SMS OTP sent! Valid for 5 minutes.',
    voiceTriggered: 'Voice OTP call triggered.',
    otpVerified: 'Phone verified! Logging in...',
    invalidOtp: 'Invalid 6-digit OTP. Please check and try again.',
    expiredOtp: 'OTP expired. Please request a new OTP.',
    gatewayError: 'WhatsApp OTP failed. Check GAS token, template approval, or network.'
  };
(function (global) {
  'use strict';

  var OTP_TTL_MS = 2 * 60 * 1000;
  var RTDB_BASE_URL = 'https://' + 'vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.' + 'app';
  var VEGADROP_GAS_OTP_URL = 'https://' + 'script.google.' + 'com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjw3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';

  var MESSAGES = {
    invalidPhone: 'Enter a valid 10-digit Indian mobile number.',
    otpSent: 'OTP sent via WhatsApp! Valid for 2 minutes.',
    callTriggered: 'WhatsApp call OTP triggered. Please answer the call.',
    smsTriggered: 'SMS OTP sent! Valid for 2 minutes.',
    voiceTriggered: 'Voice OTP call triggered.',
    otpVerified: 'Phone verified! Logging in...',
    invalidOtp: 'Invalid 6-digit OTP. Please check and try again.',
    expiredOtp: 'OTP expired. Please request a new OTP.',
    gatewayError: 'WhatsApp OTP failed. Check GAS gateway or try Call/SMS.'
  };

  function parseIndianPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return { ok: false, error: MESSAGES.invalidPhone };
    }
    return { ok: true, phone10: digits, digits: '91' + digits, e164: '+91' + digits };
  }

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    return {
      gasOtpUrl: cfg.GAS_OTP_URL || VEGADROP_GAS_OTP_URL,
      rtdbBaseUrl: (cfg.FIREBASE_RTDB_URL || RTDB_BASE_URL).replace(/\/$/, ''),
      ttlMs: Number(cfg.OTP_TTL_MS) || OTP_TTL_MS
    };
  }

  function otpKey(role, phone10) {
    var r = String(role || 'user').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return 'otp_' + r + '_' + phone10;
  }

  function generate6DigitOtp() {
    if (global.crypto && global.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      return String(100000 + (arr[0] % 900000));
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function saveOtpRecord(role, phone10, otp) {
    var cfg = getConfig();
    var now = Date.now();
    var record = {
      phone: phone10,
      role: role || 'user',
      otp: String(otp),
      createdAt: now,
      expiresAt: now + cfg.ttlMs,
      attempts: 0
    };
    try {
      localStorage.setItem(otpKey(role, phone10), JSON.stringify(record));
    } catch (_) {}

    return fetch(cfg.rtdbBaseUrl + '/otps/' + encodeURIComponent((role || 'user') + '_' + phone10) + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    }).catch(function () { return null; });
  }

  function loadOtpRecord(role, phone10) {
    var localRec = null;
    try {
      var raw = localStorage.getItem(otpKey(role, phone10));
      if (raw) localRec = JSON.parse(raw);
    } catch (_) {}

    var cfg = getConfig();
    return fetch(cfg.rtdbBaseUrl + '/otps/' + encodeURIComponent((role || 'user') + '_' + phone10) + '.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (remoteRec) {
        if (remoteRec && remoteRec.otp) {
          if (!localRec || (remoteRec.createdAt || 0) >= (localRec.createdAt || 0)) {
            return remoteRec;
          }
        }
        return localRec;
      })
      .catch(function () { return localRec; });
  }

  function deleteOtpRecord(role, phone10) {
    try {
      localStorage.removeItem(otpKey(role, phone10));
    } catch (_) {}
    var cfg = getConfig();
    return fetch(cfg.rtdbBaseUrl + '/otps/' + encodeURIComponent((role || 'user') + '_' + phone10) + '.json', {
      method: 'DELETE'
    }).catch(function () { return null; });
  }

  function postGasForm(payload) {
    var cfg = getConfig();
    var body = new URLSearchParams();
    Object.keys(payload).forEach(function (k) {
      if (payload[k] !== undefined && payload[k] !== null) {
        body.append(k, String(payload[k]));
      }
    });
    return fetch(cfg.gasOtpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: body.toString()
    }).then(function (resp) {
      return resp.text().then(function (txt) {
        var json = null;
        try { json = JSON.parse(txt); } catch (_) {}
        return { httpOk: resp.ok, status: resp.status, json: json, rawText: txt };
      });
    });
  }

  function sendWhatsAppOtp(rawPhone, role, otpOverride, channel) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) {
      return Promise.resolve({ ok: false, error: parsed.error, message: parsed.error });
    }

    var otp = otpOverride ? String(otpOverride) : generate6DigitOtp();
    var mode = String(channel || 'whatsapp').toLowerCase();
    var userRole = role || 'user';

    return saveOtpRecord(userRole, parsed.phone10, otp).then(function () {
      var payload = {
        action: 'send_otp',
        channel: mode,
        phone: parsed.phone10,
        phone91: parsed.digits,
        e164: parsed.e164,
        otp: otp,
        code: otp,
        role: userRole,
        brand: 'VEGA DROP'
      };

      return postGasForm(payload).then(function (res) {
        var ok = res.httpOk && (!res.json || res.json.ok !== false);
        if (!ok) {
          var errMsg = (res.json && (res.json.error || res.json.message)) || MESSAGES.gatewayError;
          return {
            ok: false,
            error: errMsg,
            message: errMsg,
            phone: parsed.phone10,
            channel: mode,
            otpSaved: true
          };
        }
        var sentMsg = mode === 'sms'
          ? MESSAGES.smsTriggered
          : (mode === 'voice' || mode === 'call')
            ? MESSAGES.callTriggered
            : (res.json && res.json.message) || MESSAGES.otpSent;

        return {
          ok: true,
          channel: mode,
          phone: parsed.phone10,
          message: sentMsg,
          provider: 'gas-whatsapp',
          raw: res.json
        };
      }).catch(function (err) {
        return {
          ok: false,
          error: (err && err.message) || MESSAGES.gatewayError,
          message: MESSAGES.gatewayError,
          phone: parsed.phone10,
          channel: mode,
          otpSaved: true
        };
      });
    });
  }

  function sendWhatsAppCallOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'call');
  }

  function sendSmsOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'sms');
  }

  function sendVoiceOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'voice');
  }

  function verifyOtp(rawPhone, enteredOtp, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) {
      return Promise.resolve({ ok: false, error: parsed.error, message: parsed.error });
    }

    var code = String(enteredOtp || '').replace(/\D/g, '');
    if (code.length !== 6) {
      return Promise.resolve({ ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp });
    }

    var userRole = role || 'user';
    return loadOtpRecord(userRole, parsed.phone10).then(function (record) {
      if (!record || !record.otp) {
        return { ok: false, error: MESSAGES.expiredOtp, message: MESSAGES.expiredOtp };
      }

      if (record.expiresAt && Date.now() > Number(record.expiresAt)) {
        deleteOtpRecord(userRole, parsed.phone10);
        return { ok: false, error: MESSAGES.expiredOtp, message: MESSAGES.expiredOtp };
      }

      if (String(record.otp) !== code) {
        return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
      }

      return deleteOtpRecord(userRole, parsed.phone10).then(function () {
        return {
          ok: true,
          phone: parsed.phone10,
          role: userRole,
          message: MESSAGES.otpVerified
        };
      });
    });
  }

  function sendOtp(rawPhone, role, channel) {
    return sendWhatsAppOtp(rawPhone, role, null, channel || 'whatsapp');
  }

  function createOtpHelper(opts) {
    opts = opts || {};
    var role = opts.role || 'user';
    return {
      sendWhatsAppOtp: function (phone, channel) {
        return sendWhatsAppOtp(phone, role, null, channel || 'whatsapp');
      },
      sendCallOtp: function (phone) {
        return sendWhatsAppCallOtp(phone, role);
      },
      sendSmsOtp: function (phone) {
        return sendSmsOtp(phone, role);
      },
      sendVoiceOtp: function (phone) {
        return sendVoiceOtp(phone, role);
      },
      verifyOtp: function (phone, otp) {
        return verifyOtp(phone, otp, role);
      }
    };
  }

  var api = {
    OTP_TTL_MS: OTP_TTL_MS,
    MESSAGES: MESSAGES,
    parseIndianPhone: parseIndianPhone,
    sendOtp: sendOtp,
    sendWhatsAppOtp: sendWhatsAppOtp,
    sendWhatsAppCallOtp: sendWhatsAppCallOtp,
    sendSmsOtp: sendSmsOtp,
    sendVoiceOtp: sendVoiceOtp,
    verifyOtp: verifyOtp,
    createOtpHelper: createOtpHelper
  };

  global.VEGA_OTP = api;
  global.VegaOtp = api;
})(window);
  function parseIndianPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return { ok: false, error: MESSAGES.invalidPhone };
    }
    return { ok: true, phone10: digits, digits: '91' + digits };
  }

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    return {
      rtdbUrl: (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || RTDB_BASE_URL).replace(/\/+$/, ''),
      gasOtpUrl: cfg.GAS_OTP_URL || global.GAS_OTP_URL || VEGADROP_GAS_OTP_URL,
      ttlMs: Number(cfg.OTP_TTL_MS) || OTP_TTL_MS
    };
  }

  async function getSettings() {
    var cfg = getConfig();
    var gasOtpUrl = cfg.gasOtpUrl;
    if (cfg.rtdbUrl) {
      try {
        var direct = await fetch(cfg.rtdbUrl + '/settings/whatsapp/gasOtpUrl.json', { cache: 'no-store' });
        if (direct.ok) {
          var val = await direct.json();
          if (typeof val === 'string' && val.trim().indexOf('https://') === 0) {
            gasOtpUrl = val.trim();
          }
        }
      } catch (e) {}
    }
    return { rtdbUrl: cfg.rtdbUrl, gasOtpUrl: gasOtpUrl, ttlMs: cfg.ttlMs };
  }

  async function postGas(payload) {
    var settings = await getSettings();
    if (!settings.gasOtpUrl) {
      return { ok: false, error: 'OTP Gateway URL missing.', message: 'OTP Gateway URL missing.' };
    }
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;
    try {
      var opts = {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload)
      };
      if (controller) opts.signal = controller.signal;
      var res = await fetch(settings.gasOtpUrl, opts);
      if (timer) clearTimeout(timer);
      var text = await res.text();
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.ok === 'undefined') parsed.ok = res.ok;
          if (!parsed.ok && !parsed.error && !parsed.message) {
            parsed.error = MESSAGES.gatewayError + ' (HTTP ' + res.status + ')';
            parsed.message = parsed.error;
          }
          return parsed;
        }
      } catch (e) {}
      if (!res.ok) {
        return { ok: false, error: MESSAGES.gatewayError + ' (HTTP ' + res.status + ')', message: MESSAGES.gatewayError };
      }
      return { ok: false, error: 'Invalid JSON from OTP Gateway.', message: 'Invalid JSON from OTP Gateway.' };
    } catch (err) {
      if (timer) clearTimeout(timer);
      var msg = (err && err.name === 'AbortError')
        ? 'OTP Gateway timeout (20s).'
        : (MESSAGES.gatewayError + ' ' + ((err && err.message) || ''));
      return { ok: false, error: msg, message: msg };
    }
  }

  async function saveOtpRecord(rtdbUrl, phone10, record) {
    if (!rtdbUrl) return;
    try {
      await fetch(rtdbUrl + '/otps/' + encodeURIComponent(phone10) + '.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });
    } catch (e) {}
  }

  function applyAuthBodyClass(isLoggedIn) {
    if (!global.document || !global.document.body) return;
    global.document.body.classList.toggle('is-logged-in', Boolean(isLoggedIn));
    global.document.body.classList.toggle('is-logged-out', !isLoggedIn);
  }

  function persistSession(role, phone10, digits) {
    var targetRole = String(role || 'customer').trim().toLowerCase() || 'customer';
    var session = {
      role: targetRole,
      phone: phone10,
      phone10: phone10,
      digits: digits || ('91' + phone10),
      verified: true,
      loggedInAt: Date.now()
    };
    try {
      global.localStorage.setItem('vega_session_' + targetRole, JSON.stringify(session));
      global.localStorage.setItem('vega_session_latest', JSON.stringify(session));
    } catch (e) {}
    applyAuthBodyClass(true);
    return session;
  }

  function getStoredSession(role) {
    var targetRole = String(role || 'customer').trim().toLowerCase() || 'customer';
    try {
      var raw = global.localStorage.getItem('vega_session_' + targetRole) || global.localStorage.getItem('vega_session_latest');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.verified ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  async function dispatchOtp(rawPhone, role, channel) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, error: parsed.error, message: parsed.error };

    var settings = await getSettings();
    var targetRole = String(role || 'customer').trim().toLowerCase() || 'customer';
    var targetChannel = String(channel || 'whatsapp').trim().toLowerCase();
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var now = Date.now();

    var record = {
      otp: otp,
      phone: parsed.digits,
      phone10: parsed.phone10,
      role: targetRole,
      channel: targetChannel,
      createdAt: now,
      expiresAt: now + settings.ttlMs,
      verified: false
    };

    await saveOtpRecord(settings.rtdbUrl, parsed.phone10, record);

    var action = 'send_otp';
    if (targetChannel === 'whatsapp_call') action = 'send_whatsapp_call';
    else if (targetChannel === 'sms' || targetChannel === 'voice') action = 'send_sms_voice_otp';

    var otpBranding = (global.VEGA_CONFIG && global.VEGA_CONFIG.OTP_BRANDING) || {};
    var tpl = otpBranding.message_template || 'Your VEGA DROP verification code is {{otp}}. Valid for 5 minutes. Do not share this code with anyone.';

    var gasRes = await postGas({
      action: action,
      channel: targetChannel,
      otp: otp,
      company_name: otpBranding.company_name || 'VEGA DROP',
      brand_name: 'VEGA DROP',
      template_name: otpBranding.template_name || 'vega_drop_otp',
      message: tpl.replace('{{otp}}', otp),
      mobile: parsed.digits,
      phone: parsed.digits,
      phone10: parsed.phone10,
      portal: targetRole,
      role: targetRole
    });

    if (!gasRes || gasRes.ok === false) {
      var errMsg = (gasRes && (gasRes.error || gasRes.message)) || MESSAGES.gatewayError;
      return { ok: false, channel: targetChannel, error: errMsg, message: errMsg };
    }

    var msg = MESSAGES.otpSent;
    if (targetChannel === 'whatsapp_call') msg = MESSAGES.callTriggered;
    else if (targetChannel === 'sms') msg = MESSAGES.smsTriggered;
    else if (targetChannel === 'voice') msg = MESSAGES.voiceTriggered;

    return {
      ok: true,
      channel: targetChannel,
      phone: parsed.digits,
      phone10: parsed.phone10,
      expiresInSec: Math.round(settings.ttlMs / 1000),
      message: msg,
      gasResponse: gasRes
    };
  }

  async function sendWhatsAppOtp(rawPhone, role, options) {
    return dispatchOtp(rawPhone, role, (options && options.channel) || 'whatsapp');
  }

  async function requestWhatsAppCallOtp(rawPhone, role) {
    return dispatchOtp(rawPhone, role, 'whatsapp_call');
  }

  async function sendSmsOrVoiceOtp(rawPhone, role, channel) {
    return dispatchOtp(rawPhone, role, channel === 'voice' ? 'voice' : 'sms');
  }

  async function verifyOtp(rawPhone, rawOtp, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, error: parsed.error, message: parsed.error };

    var code = String(rawOtp || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
    }

    var cfg = getConfig();
    if (!cfg.rtdbUrl) {
      return { ok: false, error: 'RTDB URL missing.', message: 'RTDB URL missing.' };
    }

    try {
      var res = await fetch(cfg.rtdbUrl + '/otps/' + encodeURIComponent(parsed.phone10) + '.json', { cache: 'no-store' });
      if (!res.ok) {
        return { ok: false, error: 'RTDB HTTP ' + res.status, message: 'RTDB HTTP ' + res.status };
      }
      var record = await res.json();
      if (!record || !record.otp) {
        return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
      }
      if (record.expiresAt && Date.now() > Number(record.expiresAt)) {
        return { ok: false, error: MESSAGES.expiredOtp, message: MESSAGES.expiredOtp };
      }
      if (String(record.otp) !== code) {
        return { ok: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
      }

      try {
        await fetch(cfg.rtdbUrl + '/otps/' + encodeURIComponent(parsed.phone10) + '.json', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ verified: true, verifiedAt: Date.now() })
        });
      } catch (e) {}

      var session = persistSession(role, parsed.phone10, parsed.digits);
      return {
        ok: true,
        verified: true,
        phone: parsed.digits,
        phone10: parsed.phone10,
        session: session,
        message: MESSAGES.otpVerified
      };
    } catch (err) {
      var errMsg = 'OTP verification failed: ' + ((err && err.message) || 'network error');
      return { ok: false, error: errMsg, message: errMsg };
    }
  }

  function logout(role) {
    var targetRole = String(role || 'customer').trim().toLowerCase() || 'customer';
    try {
      global.localStorage.removeItem('vega_session_' + targetRole);
      var latest = global.localStorage.getItem('vega_session_latest');
      if (latest) {
        var parsed = JSON.parse(latest);
        if (parsed && String(parsed.role || '').toLowerCase() === targetRole) {
          global.localStorage.removeItem('vega_session_latest');
        }
      }
    } catch (e) {}
    applyAuthBodyClass(false);
  }

  var api = {
    OTP_TTL_MS: OTP_TTL_MS,
    RTDB_BASE_URL: RTDB_BASE_URL,
    VEGADROP_GAS_OTP_URL: VEGADROP_GAS_OTP_URL,
    MESSAGES: MESSAGES,
    parseIndianPhone: parseIndianPhone,
    getConfig: getConfig,
    getSettings: getSettings,
    send: sendWhatsAppOtp,
    sendOTP: sendWhatsAppOtp,
    sendWhatsAppOtp: sendWhatsAppOtp,
    requestWhatsAppCallOtp: requestWhatsAppCallOtp,
    sendSmsOrVoiceOtp: sendSmsOrVoiceOtp,
    verify: verifyOtp,
    verifyOTP: verifyOtp,
    verifyWhatsAppOtp: verifyOtp,
    verifyOtp: verifyOtp,
    getSession: getStoredSession,
    getStoredSession: getStoredSession,
    logout: logout,
    persistSession: persistSession,
    applyAuthBodyClass: applyAuthBodyClass
  };

  global.VegaOTP = api;
  global.VegaDropOTP = api;

  if (global.document && global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', function () {
      applyAuthBodyClass(Boolean(getStoredSession()));
    });
  } else if (global.document) {
    applyAuthBodyClass(Boolean(getStoredSession()));
  }
})(typeof window !== 'undefined' ? window : globalThis);
