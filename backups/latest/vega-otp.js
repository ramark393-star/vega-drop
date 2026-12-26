(function (global) {
  'use strict';

  var OTP_TTL_MS = 5 * 60 * 1000;

  var MESSAGES = {
    invalidPhone: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి. / Enter a valid 10-digit Indian mobile number.',
    invalidOtpFormat: 'దయచేసి 6-అంకెల OTP నమోదు చేయండి. / Please enter a valid 6-digit OTP.',
    sendingOtp: 'WhatsApp ద్వారా OTP పంపుతోంది... / Sending OTP via WhatsApp...',
    otpSent: 'OTP మీ WhatsApp నంబర్‌కు పంపబడింది! / OTP sent to your WhatsApp!',
    callTriggered: 'వాట్సాప్ కాల్ ద్వారా OTP ప్రారంభించబడింది! దయచేసి కాల్ స్వీకరించండి. / WhatsApp Call OTP triggered! Please answer the call.',
    smsTriggered: 'SMS ద్వారా OTP పంపబడింది! / OTP sent via SMS!',
    voiceTriggered: 'వాయిస్ కాల్ ద్వారా OTP ప్రారంభించబడింది! / Voice Call OTP triggered!',
    invalidOtp: 'తప్పు OTP! దయచేసి మళ్లీ తనిఖీ చేయండి. / Invalid OTP! Please check and try again.',
    expiredOtp: 'OTP గడువు ముగిసింది! వాట్సాప్ కాల్ ద్వారా OTP పొందండి. / OTP expired! Request OTP via WhatsApp Call or SMS/Voice.',
    verifiedLogin: 'లాగిన్ విజయవంతమైంది! స్వాగతం. / Login verified successfully! Welcome.',
    networkError: 'నెట్‌వర్క్ లోపం! దయచేసి మళ్లీ ప్రయత్నించండి. / Network error! Please check your connection and try again.'
  };

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    var rtdb = (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
    var gas = cfg.GAS_OTP_URL || global.GAS_OTP_URL || '';
    return { rtdbUrl: rtdb, gasOtpUrl: gas };
  }

  function parseIndianPhone(rawPhone) {
    var digits = String(rawPhone || '').replace(/\D/g, '');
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

  function normalizePhone(rawPhone) {
    var parsed = parseIndianPhone(rawPhone);
    return parsed.ok ? parsed.digits : '';
  }

  async function getSettings() {
    var cfg = getConfig();
    if (cfg.rtdbUrl) {
      try {
        var directRes = await fetch(cfg.rtdbUrl + '/settings/whatsapp/gasOtpUrl.json');
        if (directRes.ok) {
          var directUrl = await directRes.json();
          if (typeof directUrl === 'string' && directUrl.indexOf('https://') === 0) {
            return { gasOtpUrl: directUrl.trim(), rtdbUrl: cfg.rtdbUrl };
          }
        }
      } catch (e) {}
      try {
        var res = await fetch(cfg.rtdbUrl + '/settings/whatsapp.json');
        if (res.ok) {
          var data = await res.json();
          if (data && data.gasOtpUrl && String(data.gasOtpUrl).indexOf('https://') === 0) {
            return { gasOtpUrl: String(data.gasOtpUrl).trim(), rtdbUrl: cfg.rtdbUrl };
          }
        }
      } catch (e) {}
    }
    return { gasOtpUrl: cfg.gasOtpUrl, rtdbUrl: cfg.rtdbUrl };
  }

  async function postGas(payload) {
    var settings = await getSettings();
    if (!settings.gasOtpUrl) {
      return { ok: false, error: MESSAGES.networkError, message: MESSAGES.networkError };
    }
    try {
      var res = await fetch(settings.gasOtpUrl, {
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

  async function saveOtpRecord(rtdbUrl, phone10, record) {
    if (!rtdbUrl) return;
    try {
      await fetch(rtdbUrl + '/otp_sessions/' + phone10 + '.json', {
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

    var gasRes = await postGas({
      action: action,
      channel: targetChannel,
      otp: otp,
      mobile: parsed.digits,
      phone: parsed.digits,
      phone10: parsed.phone10,
      portal: targetRole,
      role: targetRole
    });

    if (!gasRes || gasRes.ok === false) {
      return {
        ok: false,
        channel: targetChannel,
        error: (gasRes && gasRes.error) || MESSAGES.networkError,
        message: (gasRes && gasRes.error) || MESSAGES.networkError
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

  async function requestSmsVoiceOtp(rawPhone, role, channel) {
    var ch = channel === 'voice' ? 'voice' : 'sms';
    return dispatchOtp(rawPhone, role, ch);
  }

  async function verifyWhatsAppOtp(rawPhone, otpInput, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, verified: false, error: parsed.error, message: parsed.error };

    var code = String(otpInput || '').replace(/\D/g, '');
    if (code.length !== 6) {
      return { ok: false, verified: false, error: MESSAGES.invalidOtpFormat, message: MESSAGES.invalidOtpFormat };
    }

    var targetRole = String(role || 'customer').trim() || 'customer';
    var cfg = getConfig();

    if (cfg.rtdbUrl) {
      try {
        var res = await fetch(cfg.rtdbUrl + '/otp_sessions/' + parsed.phone10 + '.json');
        if (res.ok) {
          var rec = await res.json();
          if (rec && rec.otp) {
            if (rec.expiresAt && Date.now() > Number(rec.expiresAt)) {
              return { ok: false, verified: false, expired: true, error: MESSAGES.expiredOtp, message: MESSAGES.expiredOtp };
            }
            if (String(rec.otp) !== code) {
              return { ok: false, verified: false, error: MESSAGES.invalidOtp, message: MESSAGES.invalidOtp };
            }
            await fetch(cfg.rtdbUrl + '/otp_sessions/' + parsed.phone10 + '.json', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ verified: true, verifiedAt: Date.now() })
            }).catch(function () {});
            var session = persistSession(targetRole, parsed.phone10, parsed.digits);
            return { ok: true, verified: true, phone: parsed.digits, phone10: parsed.phone10, role: targetRole, session: session, message: MESSAGES.verifiedLogin };
          }
        }
      } catch (e) {}
    }

    var gasVerify = await postGas({
      action: 'verify_otp',
      otp: code,
      mobile: parsed.digits,
      phone: parsed.digits,
      phone10: parsed.phone10,
      portal: targetRole,
      role: targetRole
    });

    if (gasVerify && gasVerify.ok) {
      var verifiedSession = persistSession(targetRole, parsed.phone10, parsed.digits);
      return { ok: true, verified: true, phone: parsed.digits, phone10: parsed.phone10, role: targetRole, session: verifiedSession, message: MESSAGES.verifiedLogin };
    }

    return {
      ok: false,
      verified: false,
      error: (gasVerify && gasVerify.error) || MESSAGES.invalidOtp,
      message: (gasVerify && gasVerify.error) || MESSAGES.invalidOtp
    };
  }

  var activeTimer = null;
  function startOtpTimer(opts) {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
    var totalSec = (opts && opts.totalSec) || 300;
    var callRevealAfterSec = (opts && opts.callRevealAfterSec) || 45;
    var elapsed = 0;
    var timerEl = opts && opts.timerEl;
    var callBtn = opts && opts.callBtn;
    var onExpire = opts && opts.onExpire;

    function fmt(sec) {
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    if (callBtn) {
      callBtn.classList.add('hidden');
      callBtn.disabled = true;
    }
    if (timerEl) {
      timerEl.textContent = 'OTP గడువు / Expires in: ' + fmt(totalSec);
    }

    activeTimer = setInterval(function () {
      elapsed += 1;
      var rem = Math.max(0, totalSec - elapsed);
      if (timerEl) {
        timerEl.textContent = rem > 0 ? ('OTP గడువు / Expires in: ' + fmt(rem)) : MESSAGES.expiredOtp;
      }
      if (callBtn && elapsed >= callRevealAfterSec) {
        callBtn.classList.remove('hidden');
        callBtn.disabled = false;
      }
      if (rem <= 0) {
        clearInterval(activeTimer);
        activeTimer = null;
        if (callBtn) {
          callBtn.classList.remove('hidden');
          callBtn.disabled = false;
        }
        if (typeof onExpire === 'function') onExpire();
      }
    }, 1000);

    return function stop() {
      if (activeTimer) {
        clearInterval(activeTimer);
        activeTimer = null;
      }
    };
  }

  var api = {
    MESSAGES: MESSAGES,
    parseIndianPhone: parseIndianPhone,
    normalizePhone: normalizePhone,
    getSettings: getSettings,
    sendOTP: sendWhatsAppOtp,
    verifyOTP: verifyWhatsAppOtp,
    sendWhatsAppOtp: sendWhatsAppOtp,
    requestWhatsAppCallOtp: requestWhatsAppCallOtp,
    requestSmsVoiceOtp: requestSmsVoiceOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    persistSession: persistSession,
    getStoredSession: getStoredSession,
    applyAuthBodyClass: applyAuthBodyClass,
    startOtpTimer: startOtpTimer
  };

  global.sendWhatsAppOtp = sendWhatsAppOtp;
  global.requestWhatsAppCallOtp = requestWhatsAppCallOtp;
  global.requestSmsVoiceOtp = requestSmsVoiceOtp;
  global.verifyWhatsAppOtp = verifyWhatsAppOtp;
  global.VegaOTP = api;

  global.VegaBridge = global.VegaBridge || {};
  global.VegaBridge.MESSAGES = MESSAGES;
  global.VegaBridge.getGasOtpUrl = async function () {
    var s = await getSettings();
    return s.gasOtpUrl;
  };
  global.VegaBridge.sendWhatsAppOtp = sendWhatsAppOtp;
  global.VegaBridge.requestWhatsAppCallOtp = requestWhatsAppCallOtp;
  global.VegaBridge.requestSmsVoiceOtp = requestSmsVoiceOtp;
  global.VegaBridge.verifyWhatsAppOtp = verifyWhatsAppOtp;
  global.VegaBridge.persistSession = persistSession;
  global.VegaBridge.getStoredSession = getStoredSession;
  global.VegaBridge.startOtpTimer = startOtpTimer;
})(typeof window !== 'undefined' ? window : this);
