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
