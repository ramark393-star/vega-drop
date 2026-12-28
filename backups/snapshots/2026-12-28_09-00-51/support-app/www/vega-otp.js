(function (global) {
  'use strict';

  var OTP_TTL_MS = 5 * 60 * 1000;
  var RTDB_BASE_URL = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  var VEGADROP_GAS_OTP_URL = 'https://script.google.com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';
  var OTP_GATEWAY_PORTAL = 'customer';
  var MESSAGES = {
    invalidPhone: 'Enter a valid 10-digit Indian mobile number.',
    otpSent: 'OTP sent via WhatsApp! Valid for 5 minutes.',
    callTriggered: 'WhatsApp call OTP triggered. Answer the incoming call.',
    smsTriggered: 'SMS OTP sent! Valid for 5 minutes.',
    voiceTriggered: 'Voice OTP call triggered.',
    otpVerified: 'Phone verified! Logging in...',
    invalidOtp: 'Invalid OTP. Please check and try again.',
    expiredOtp: 'OTP expired. Please request a new OTP.',
    networkError: 'OTP Gateway unreachable. Check GAS deployment or network connection.'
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
    return { ok: true, phone10: digits, digits: '91' + digits };
  }

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    return {
      rtdbUrl: (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || RTDB_BASE_URL).replace(/\/+$/, ''),
      gasOtpUrl: cfg.GAS_OTP_URL || global.GAS_OTP_URL || VEGADROP_GAS_OTP_URL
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
          if (typeof val === 'string' && val.trim()) {
            gasOtpUrl = val.trim();
          }
        }
      } catch (e) {}

      if (!gasOtpUrl) {
        try {
          var full = await fetch(cfg.rtdbUrl + '/settings/whatsapp.json', { cache: 'no-store' });
          if (full.ok) {
            var data = await full.json();
            if (data && typeof data.gasOtpUrl === 'string' && data.gasOtpUrl.trim()) {
              gasOtpUrl = data.gasOtpUrl.trim();
            }
          }
        } catch (e) {}
      }
    }
    return {
      rtdbUrl: cfg.rtdbUrl,
      gasOtpUrl: gasOtpUrl || VEGADROP_GAS_OTP_URL
    };
  }

  async function postGas(payload) {
    var settings = await getSettings();
    if (!settings.gasOtpUrl) {
      var missingMsg = 'OTP Gateway URL missing (check settings/whatsapp/gasOtpUrl in RTDB or VEGA_CONFIG.GAS_OTP_URL).';
      return { ok: false, error: missingMsg, message: missingMsg };
    }
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;
    try {
      var fetchOpts = {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload)
      };
      if (controller) fetchOpts.signal = controller.signal;
      var res = await fetch(settings.gasOtpUrl, fetchOpts);
      if (timer) clearTimeout(timer);
      var text = await res.text();
      var snippet = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.ok === 'undefined') parsed.ok = res.ok;
          if (!parsed.ok && !parsed.error && !parsed.message) {
            parsed.error = 'OTP Gateway HTTP ' + res.status + (res.statusText ? ' ' + res.statusText : '') + (snippet ? ': ' + snippet : '');
            parsed.message = parsed.error;
          }
          return parsed;
        }
      } catch (e) {}
      if (!res.ok) {
        var httpErr = 'OTP Gateway HTTP ' + res.status + (res.statusText ? ' ' + res.statusText : '') + (snippet ? ': ' + snippet : '');
        return { ok: false, status: res.status, error: httpErr, message: httpErr, raw: text };
      }
      var nonJsonErr = 'OTP Gateway returned non-JSON response (HTTP ' + res.status + ')' + (snippet ? ': ' + snippet : '');
      return { ok: false, status: res.status, error: nonJsonErr, message: nonJsonErr, raw: text };
    } catch (err) {
      if (timer) clearTimeout(timer);
      var detail = (err && err.message) ? String(err.message) : String(err || 'unknown error');
      var diag = (err && err.name === 'AbortError')
        ? 'OTP Gateway request timed out after 20s.'
        : ('OTP Gateway fetch failed: ' + detail);
      return { ok: false, error: diag, message: diag, detail: detail };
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

  function applyAuthBodyClass(isLoggedIn) {
    if (!global.document || !global.document.body) return;
    var body = global.document.body;
    if (isLoggedIn) {
      body.classList.remove('is-logged-out');
      body.classList.add('is-logged-in');
    } else {
      body.classList.remove('is-logged-in');
      body.classList.add('is-logged-out');
    }
  }

  async function dispatchOtp(rawPhone, role, channel) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, error: parsed.error, message: parsed.error };

    var targetRole = String(role || 'customer').trim() || 'customer';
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
      expiresAt: now + OTP_TTL_MS,
      verified: false
    };

    var cfg = getConfig();
    await saveOtpRecord(cfg.rtdbUrl, parsed.phone10, record);

    var action = 'send_otp';
    if (targetChannel === 'whatsapp_call') action = 'send_whatsapp_call';
    else if (targetChannel === 'sms' || targetChannel === 'voice') action = 'send_sms_voice_otp';

    var otpBranding = (global.VEGA_CONFIG && global.VEGA_CONFIG.OTP_BRANDING) || {};
    var otpMessageTemplate = otpBranding.message_template || 'Your VEGA DROP verification code is {{otp}}. Valid for 5 minutes. Do not share this code with anyone.';
    var gasRes = await postGas({
      action: action,
      channel: targetChannel,
      otp: otp,
      company_name: otpBranding.company_name || 'VEGA DROP',
      brand_name: 'VEGA DROP',
      template_name: otpBranding.template_name || 'vega_drop_otp',
      message: otpMessageTemplate.replace('{{otp}}', otp),
      mobile: parsed.digits,
      phone: parsed.digits,
      phone10: parsed.phone10,
      portal: OTP_GATEWAY_PORTAL,
      role: OTP_GATEWAY_PORTAL
    });

    if (!gasRes || gasRes.ok === false) {
      var errMsg = (gasRes && (gasRes.error || gasRes.message)) || MESSAGES.networkError;
      return {
        ok: false,
        channel: targetChannel,
        error: errMsg,
        message: errMsg
      };
    }

    var successMsg = MESSAGES.otpSent;
    if (targetChannel === 'whatsapp_call') successMsg = MESSAGES.callTriggered;
    else if (targetChannel === 'sms') successMsg = MESSAGES.smsTriggered;
    else if (targetChannel === 'voice') successMsg = MESSAGES.voiceTriggered;

    return {
      ok: true,
      channel: targetChannel,
      phone: parsed.digits,
      phone10: parsed.phone10,
      expiresInSec: 300,
      message: successMsg,
      gasResponse: gasRes
    };
  }

  async function sendWhatsAppOtp(rawPhone, role, options) {
    var channel = (options && options.channel) || 'whatsapp';
    return dispatchOtp(rawPhone, role, channel);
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
      return { ok: false, error: 'RTDB URL missing in configuration.', message: 'RTDB URL missing in configuration.' };
    }

    try {
      var res = await fetch(cfg.rtdbUrl + '/otps/' + encodeURIComponent(parsed.phone10) + '.json', { cache: 'no-store' });
      if (!res.ok) {
        var rtdbErr = 'OTP verification RTDB HTTP ' + res.status + (res.statusText ? ' ' + res.statusText : '');
        return { ok: false, error: rtdbErr, message: rtdbErr };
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
      var detail = (err && err.message) ? String(err.message) : String(err || 'unknown error');
      var verifyDiag = 'OTP verification fetch failed: ' + detail;
      return { ok: false, error: verifyDiag, message: verifyDiag };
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
      applyAuthBodyClass(Boolean(global.localStorage.getItem('vega_session_latest')));
    } catch (e) {
      applyAuthBodyClass(false);
    }
  }

  function bindOtpForm(options) {
    if (!global.document) return null;
    var opts = options || {};
    var role = opts.role || 'customer';
    var phoneInput = global.document.querySelector(opts.phoneSelector || '[data-vega-phone]');
    var otpInput = global.document.querySelector(opts.otpSelector || '[data-vega-otp]');
    var sendBtn = global.document.querySelector(opts.sendSelector || '[data-vega-send-otp]');
    var callBtn = global.document.querySelector(opts.callSelector || '[data-vega-call-otp]');
    var smsBtn = global.document.querySelector(opts.smsSelector || '[data-vega-sms-otp]');
    var verifyBtn = global.document.querySelector(opts.verifySelector || '[data-vega-verify-otp]');
    var statusEl = global.document.querySelector(opts.statusSelector || '[data-vega-otp-status]');

    function setStatus(msg, isError) {
      if (!statusEl) return;
      statusEl.textContent = msg || '';
      statusEl.style.color = isError ? '#ff5252' : '#00e676';
    }

    if (sendBtn && phoneInput) {
      sendBtn.addEventListener('click', async function () {
        var r = await sendWhatsAppOtp(phoneInput.value, role);
        setStatus(r.message || r.error, !r.ok);
      });
    }
    if (callBtn && phoneInput) {
      callBtn.addEventListener('click', async function () {
        var r = await requestWhatsAppCallOtp(phoneInput.value, role);
        setStatus(r.message || r.error, !r.ok);
      });
    }
    if (smsBtn && phoneInput) {
      smsBtn.addEventListener('click', async function () {
        var r = await sendSmsOrVoiceOtp(phoneInput.value, role, 'sms');
        setStatus(r.message || r.error, !r.ok);
      });
    }
    if (verifyBtn && phoneInput && otpInput) {
      verifyBtn.addEventListener('click', async function () {
        var r = await verifyOtp(phoneInput.value, otpInput.value, role);
        setStatus(r.message || r.error, !r.ok);
        if (r.ok && typeof opts.onVerified === 'function') {
          opts.onVerified(r);
        }
      });
    }
    return { setStatus: setStatus };
  }

  var api = {
    OTP_TTL_MS: OTP_TTL_MS,
    RTDB_BASE_URL: RTDB_BASE_URL,
    VEGADROP_GAS_OTP_URL: VEGADROP_GAS_OTP_URL,
    MESSAGES: MESSAGES,
    parseIndianPhone: parseIndianPhone,
    getConfig: getConfig,
    getSettings: getSettings,
    sendOTP: sendWhatsAppOtp,
    sendWhatsAppOtp: sendWhatsAppOtp,
    requestWhatsAppCallOtp: requestWhatsAppCallOtp,
    sendSmsOrVoiceOtp: sendSmsOrVoiceOtp,
    verifyOTP: verifyOtp,
    verifyWhatsAppOtp: verifyOtp,
    verifyOtp: verifyOtp,
    getSession: getStoredSession,
    getStoredSession: getStoredSession,
    logout: logout,
    persistSession: persistSession,
    applyAuthBodyClass: applyAuthBodyClass,
    bindOtpForm: bindOtpForm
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
