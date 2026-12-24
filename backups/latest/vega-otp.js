(function (global) {
  'use strict';

  var RTDB_BASE = (global.VegaSync && global.VegaSync.RTDB_URL) || ('https://vega-drop-e5448-default-rtdb' + '.firebaseio.com');
  var DEFAULT_GAS_OTP_URL = 'https://script.google' + '.com/macros/s/AKfycbzIz4TD_PXgunT6bIB8hqxWHfcOmJuS7ac76DCibt8GZcboM0P607KmU65z4tRBqJgF9w/exec';
  var OTP_TTL_MS = 5 * 60 * 1000;

  function parseIndianPhone(rawPhone) {
    var digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        ok: false,
        error: 'Please enter a valid 10-digit Indian mobile number.'
      };
    }
    return {
      ok: true,
      mobile: digits,
      phone: '91' + digits
    };
  }

  function normalizePhone(phone) {
    var parsed = parseIndianPhone(phone);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    return parsed.mobile;
  }

  function safeLocalGet(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeLocalSet(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, val);
      }
    } catch (e) {}
  }

  function safeLocalRemove(key) {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(key);
      }
    } catch (e) {}
  }

  async function rtdbRequest(path, method, data) {
    var opts = {
      method: method || 'GET',
      headers: { 'Content-Type': 'application/json' }
    };
    if (data !== undefined) {
      opts.body = JSON.stringify(data);
    }
    var resp = await fetch(RTDB_BASE + path + '.json', opts);
    if (!resp.ok) {
      throw new Error('RTDB ' + (method || 'GET') + ' failed (' + resp.status + ')');
    }
    return resp.json();
  }

  async function getWhatsAppSettings() {
    var settings = {};
    try {
      var remote = await rtdbRequest('/vega_settings/whatsapp', 'GET');
      if (remote && typeof remote === 'object') {
        settings = remote;
      }
    } catch (e) {}

    if (!settings || !Object.keys(settings).length) {
      try {
        var cached = safeLocalGet('vega_wa_settings');
        if (cached) {
          settings = JSON.parse(cached) || {};
        }
      } catch (e) {}
    }

    var gasOtpUrl =
      settings.gasOtpUrl ||
      settings.gas_otp_url ||
      settings.appsScriptUrl ||
      settings.otpUrl ||
      (global.VegaSync && global.VegaSync.GAS_OTP_URL) ||
      DEFAULT_GAS_OTP_URL;

    return {
      gasOtpUrl: String(gasOtpUrl || '').trim(),
      settings: settings
    };
  }

  async function sendOTP(rawPhone, portal) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    var targetPortal = String(portal || 'customer').trim() || 'customer';
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var expiresAt = Date.now() + OTP_TTL_MS;
    var createdAt = new Date().toISOString();

    var gasOtpUrl = DEFAULT_GAS_OTP_URL;
    try {
      var cfg = await getWhatsAppSettings();
      if (cfg && cfg.gasOtpUrl) {
        gasOtpUrl = cfg.gasOtpUrl;
      }
    } catch (e) {}

    if (!gasOtpUrl) {
      return { ok: false, error: 'GAS_OTP_URL is not configured.' };
    }

    try {
      var resp = await fetch(gasOtpUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'send_otp',
          phone: parsed.phone,
          mobile: parsed.mobile,
          otp: otp,
          portal: targetPortal
        })
      });

      var rawText = await resp.text();
      var res = null;
      try {
        res = rawText ? JSON.parse(rawText) : null;
      } catch (parseErr) {
        return {
          ok: false,
          error: 'Non-JSON response from OTP service: ' + String(rawText || '').slice(0, 120)
        };
      }

      var confirmed = Boolean(
        res && (res.ok === true || res.status === 'sent' || res.success === true)
      );

      if (!confirmed) {
        var backendErr =
          (res && (res.error || res.message)) ||
          (!resp.ok ? 'HTTP ' + resp.status + ' from OTP service' : 'OTP delivery not confirmed by backend.');
        return { ok: false, error: String(backendErr) };
      }

      var sessionRecord = {
        phone: parsed.phone,
        mobile: parsed.mobile,
        otp: otp,
        portal: targetPortal,
        expiresAt: expiresAt,
        createdAt: createdAt,
        verified: false
      };

      safeLocalSet('vega_otp_' + parsed.mobile, JSON.stringify(sessionRecord));
      safeLocalSet('vega_otp_session_' + parsed.mobile, JSON.stringify(sessionRecord));

      try {
        await rtdbRequest('/vega_otp_logs/' + parsed.mobile, 'PUT', sessionRecord);
      } catch (rtdbErr) {}

      return {
        ok: true,
        mobile: parsed.mobile,
        phone: parsed.phone,
        portal: targetPortal,
        expiresIn: Math.floor(OTP_TTL_MS / 1000),
        via: 'apps_script'
      };
    } catch (err) {
      return {
        ok: false,
        error: (err && err.message) ? err.message : 'Network error sending OTP.'
      };
    }
  }

  async function verifyOTP(rawPhone, code, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    var cleanCode = String(code || '').replace(/\D/g, '').trim();
    if (!cleanCode) {
      return { ok: false, error: 'Please enter the OTP code.' };
    }

    var record = null;
    try {
      record = await rtdbRequest('/vega_otp_logs/' + parsed.mobile, 'GET');
    } catch (e) {}

    if (!record || !record.otp) {
      try {
        var localRaw =
          safeLocalGet('vega_otp_' + parsed.mobile) ||
          safeLocalGet('vega_otp_session_' + parsed.mobile);
        if (localRaw) {
          record = JSON.parse(localRaw);
        }
      } catch (e) {}
    }

    if (!record || !record.otp) {
      return { ok: false, error: 'No OTP found. Please request a new OTP.' };
    }

    if (record.expiresAt && Date.now() > Number(record.expiresAt)) {
      return { ok: false, error: 'OTP expired. Please request a new OTP.' };
    }

    if (String(record.otp).trim() !== cleanCode) {
      return { ok: false, error: 'Invalid OTP code.' };
    }

    var nowIso = new Date().toISOString();
    var userRole = String(role || record.portal || 'customer').trim() || 'customer';
    var userKey = userRole + '_' + parsed.mobile;

    try {
      await rtdbRequest('/vega_otp_logs/' + parsed.mobile, 'PATCH', {
        verified: true,
        verifiedAt: nowIso
      });
    } catch (e) {}

    safeLocalRemove('vega_otp_' + parsed.mobile);
    safeLocalRemove('vega_otp_session_' + parsed.mobile);

    var existingUser = {};
    try {
      var fetchedUser = await rtdbRequest('/vega_users/' + userKey, 'GET');
      if (fetchedUser && typeof fetchedUser === 'object') {
        existingUser = fetchedUser;
      }
    } catch (e) {}

    var user = Object.assign({}, existingUser, {
      phone: parsed.mobile,
      fullPhone: parsed.phone,
      role: userRole,
      verified: true,
      lastLoginAt: nowIso
    });
    if (!user.createdAt) {
      user.createdAt = nowIso;
    }

    try {
      await rtdbRequest('/vega_users/' + userKey, 'PUT', user);
    } catch (e) {}

    var authSession = {
      phone: parsed.phone,
      mobile: parsed.mobile,
      role: userRole,
      verified: true,
      loggedInAt: nowIso
    };

    safeLocalSet('vega_user', JSON.stringify(user));
    safeLocalSet('vega_users_' + userKey, JSON.stringify(user));
    safeLocalSet('vega_auth_session', JSON.stringify(authSession));
    safeLocalSet('vega_role', userRole);

    return {
      ok: true,
      mobile: parsed.mobile,
      phone: parsed.phone,
      role: userRole,
      user: user
    };
  }

  function getSession() {
    try {
      var raw = safeLocalGet('vega_auth_session') || safeLocalGet('vega_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function logout() {
    safeLocalRemove('vega_user');
    safeLocalRemove('vega_auth_session');
    safeLocalRemove('vega_role');
    return { ok: true };
  }

  global.VegaOTP = {
    parseIndianPhone: parseIndianPhone,
    normalizePhone: normalizePhone,
    getSettings: getWhatsAppSettings,
    sendOTP: sendOTP,
    verifyOTP: verifyOTP,
    getSession: getSession,
    logout: logout
  };
})(window);
