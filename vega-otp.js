(function (global) {
  'use strict';

  var OTP_TTL_MS = 2 * 60 * 1000;
  var RTDB_BASE_URL = 'https://' + 'vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.' + 'app';
  var VEGADROP_GAS_OTP_URL = 'https://' + 'script.google.' + 'com/macros/s/AKfycbD5B2q97zDC2viTs6L9caFjw3AtBgY1J8rmsy0Rus_gpINFgd5VtLwwEQ8hja61xv4Pg/exec';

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
    var cfg = getConfig();
    var localRec = null;
    try {
      localRec = JSON.parse(localStorage.getItem(otpKey(role, phone10)) || 'null');
    } catch (_) {}

    return fetch(cfg.rtdbBaseUrl + '/otps/' + encodeURIComponent((role || 'user') + '_' + phone10) + '.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (remoteRec) {
        if (remoteRec && localRec) {
          return (remoteRec.createdAt >= localRec.createdAt) ? remoteRec : localRec;
        }
        return remoteRec || localRec;
      })
      .catch(function () { return localRec; });
  }

  function deleteOtpRecord(role, phone10) {
    var cfg = getConfig();
    try {
      localStorage.removeItem(otpKey(role, phone10));
    } catch (_) {}

    return fetch(cfg.rtdbBaseUrl + '/otps/' + encodeURIComponent((role || 'user') + '_' + phone10) + '.json', {
      method: 'DELETE'
    }).catch(function () { return null; });
  }

  function postGasForm(payload) {
    var cfg = getConfig();
    var qs = new URLSearchParams();
    Object.keys(payload).forEach(function (k) {
      if (payload[k] !== undefined && payload[k] !== null) {
        qs.append(k, String(payload[k]));
      }
    });
    if (payload.phone && !payload.mobile) {
      qs.append('mobile', String(payload.phone));
    }

    return fetch(cfg.gasOtpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (resp) {
      return resp.text().then(function (txt) {
        var json = null;
        try { json = JSON.parse(txt); } catch (_) {}
        return { httpOk: resp.ok, status: resp.status, json: json, rawText: txt };
      });
    }).catch(function () {
      return fetch(cfg.gasOtpUrl + '?' + qs.toString(), {
        method: 'GET'
      }).then(function (resp) {
        return resp.text().then(function (txt) {
          var json = null;
          try { json = JSON.parse(txt); } catch (_) {}
          return { httpOk: resp.ok, status: resp.status, json: json, rawText: txt };
        });
      }).catch(function () {
        return {
          httpOk: false,
          status: 0,
          json: {
            ok: false,
            error: 'Google Apps Script OTP endpoint unreachable or blocked (check Web App access: Anyone)'
          },
          rawText: ''
        };
      });
    });
  }

  function sendWhatsAppOtp(rawPhone, role, customOtp, channel) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return Promise.resolve({ ok: false, message: parsed.error });

    var cfg = getConfig();
    var otp = String(customOtp || generate6DigitOtp());
    var mode = channel || 'whatsapp';

    return saveOtpRecord(role, parsed.phone10, otp).then(function () {
      return postGasForm({
        action: mode === 'whatsapp_call' ? 'send_call_otp' : (mode === 'sms' ? 'send_sms_otp' : (mode === 'voice' ? 'send_voice_otp' : 'send_otp')),
        channel: mode,
        phone: parsed.phone10,
        mobile: parsed.phone10,
        digits: parsed.digits,
        e164: parsed.e164,
        otp: otp,
        code: otp,
        role: role || 'user',
        brand: 'VEGA DROP'
      });
    }).then(function (res) {
      var data = (res && res.json) || {};
      if (!res || !res.httpOk || data.ok === false) {
        return {
          ok: false,
          channel: mode,
          phone10: parsed.phone10,
          e164: parsed.e164,
          message: data.error || data.message || 'WhatsApp OTP API failed',
          gateway: res && (res.json || res.rawText)
        };
      }
      var ok = res && res.httpOk && (!data || data.ok !== false) && (!data || data.success !== false);
      var msg = mode === 'whatsapp_call' ? MESSAGES.callTriggered
        : mode === 'sms' ? MESSAGES.smsTriggered
        : mode === 'voice' ? MESSAGES.voiceTriggered
        : MESSAGES.otpSent;
      return {
        ok: ok,
        channel: mode,
        phone10: parsed.phone10,
        e164: parsed.e164,
        ttlMs: cfg.ttlMs,
        message: ok ? msg : (data && (data.message || data.error)) || MESSAGES.gatewayError,
        gateway: data || res.rawText
      };
    }).catch(function (err) {
      return {
        ok: false,
        channel: mode,
        phone10: parsed.phone10,
        message: MESSAGES.gatewayError,
        error: String(err && err.message ? err.message : err)
      };
    });
  }

  function sendWhatsAppCallOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'whatsapp_call');
  }

  function sendSmsOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'sms');
  }

  function sendVoiceOtp(rawPhone, role) {
    return sendWhatsAppOtp(rawPhone, role, null, 'voice');
  }

  function verifyOtp(rawPhone, enteredOtp, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return Promise.resolve({ ok: false, message: parsed.error });

    var code = String(enteredOtp || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      return Promise.resolve({ ok: false, message: MESSAGES.invalidOtp });
    }

    return loadOtpRecord(role, parsed.phone10).then(function (rec) {
      if (!rec || !rec.otp) {
        return { ok: false, message: MESSAGES.expiredOtp };
      }
      if (Date.now() > Number(rec.expiresAt || 0)) {
        return deleteOtpRecord(role, parsed.phone10).then(function () {
          return { ok: false, message: MESSAGES.expiredOtp };
        });
      }
      if (String(rec.otp) !== code) {
        return { ok: false, message: MESSAGES.invalidOtp };
      }
      return deleteOtpRecord(role, parsed.phone10).then(function () {
        return { ok: true, phone10: parsed.phone10, e164: parsed.e164, message: MESSAGES.otpVerified };
      });
    });
  }

  global.VegaOtp = {
    MESSAGES: MESSAGES,
    parseIndianPhone: parseIndianPhone,
    getConfig: getConfig,
    generate6DigitOtp: generate6DigitOtp,
    sendWhatsAppOtp: sendWhatsAppOtp,
    sendWhatsAppCallOtp: sendWhatsAppCallOtp,
    sendSmsOtp: sendSmsOtp,
    sendVoiceOtp: sendVoiceOtp,
    verifyOtp: verifyOtp,
    // Backward-compatible aliases
    sendOtp: sendWhatsAppOtp,
    sendCallOtp: sendWhatsAppCallOtp,
    requestOtp: sendWhatsAppOtp,
    isValidIndianPhone: parseIndianPhone,
    normalizeIndianPhone: function (raw) {
      var parsed = parseIndianPhone(raw);
      return parsed.ok ? parsed.phone10 : '';
    },
    formatIndianPhone: function (raw) {
      var parsed = parseIndianPhone(raw);
      return parsed.ok ? parsed.e164 : String(raw || '');
    },
    saveOtp: function (phone, otp, role) {
      var parsed = parseIndianPhone(phone);
      if (!parsed.ok) return Promise.resolve(false);
      return saveOtpRecord(role, parsed.phone10, otp).then(function () { return true; });
    },
    verifyLocalOtp: function (phone, otp, role) {
      return verifyOtp(phone, otp, role);
    },
    clearOtp: function (phone, role) {
      var parsed = parseIndianPhone(phone);
      if (!parsed.ok) return Promise.resolve(false);
      return deleteOtpRecord(role, parsed.phone10).then(function () { return true; });
    },
    getOtpRemainingMs: function () { return 0; }
  };
})(window);
