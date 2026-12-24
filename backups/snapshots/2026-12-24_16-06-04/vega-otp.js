(function (global) {
  'use strict';

  function getConfig() {
    var cfg = global.VEGA_CONFIG || {};
    var rtdb = (cfg.FIREBASE_RTDB_URL || global.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
    var gas = cfg.GAS_OTP_URL || global.GAS_OTP_URL || '';
    return {
      rtdbUrl: rtdb,
      gasOtpUrl: gas
    };
  }

  function parseIndianPhone(rawPhone) {
    var digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
    }
    return {
      ok: true,
      phone10: digits,
      digits: '91' + digits,
      e164: '+91' + digits
    };
  }

  function normalizePhone(rawPhone) {
    var parsed = parseIndianPhone(rawPhone);
    return parsed.ok ? parsed.digits : '';
  }

  async function getSettings() {
    var cfg = getConfig();
    if (cfg.rtdbUrl) {
      try {
        var res = await fetch(cfg.rtdbUrl + '/settings/whatsapp.json');
        if (res.ok) {
          var data = await res.json();
          if (data && data.gasOtpUrl) {
            return { gasOtpUrl: data.gasOtpUrl, rtdbUrl: cfg.rtdbUrl };
          }
        }
      } catch (e) {}
    }
    return { gasOtpUrl: cfg.gasOtpUrl, rtdbUrl: cfg.rtdbUrl };
  }

  async function postGas(payload) {
    var settings = await getSettings();
    if (!settings.gasOtpUrl) {
      throw new Error('OTP service URL is not configured in vega-config.js.');
    }
    var res = await fetch(settings.gasOtpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error('OTP server returned HTTP ' + res.status);
    }
    return await res.json();
  }

  async function sendOTP(rawPhone, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return parsed;
    try {
      var data = await postGas({
        action: 'send_otp',
        phone: parsed.digits,
        role: role || 'customer'
      });
      if (data && data.ok === true) {
        return {
          ok: true,
          phone: parsed.digits,
          phone10: parsed.phone10,
          message: data.message || 'OTP sent via WhatsApp.'
        };
      }
      return {
        ok: false,
        error: (data && data.error) || 'Failed to send WhatsApp OTP.'
      };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Unable to reach OTP service.'
      };
    }
  }

  async function verifyOTP(rawPhone, otp, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, verified: false, error: parsed.error };
    var code = String(otp || '').trim();
    if (!/^\d{4,6}$/.test(code)) {
      return { ok: false, verified: false, error: 'Enter the 4-6 digit WhatsApp OTP.' };
    }
    try {
      var data = await postGas({
        action: 'verify_otp',
        phone: parsed.digits,
        otp: code,
        role: role || 'customer'
      });
      if (data && data.ok === true && data.verified === true) {
        var session = {
          verified: true,
          phone: parsed.digits,
          phone10: parsed.phone10,
          e164: parsed.e164,
          role: role || 'customer',
          verifiedAt: Date.now()
        };
        try {
          localStorage.setItem('vega_session_' + session.role, JSON.stringify(session));
          localStorage.setItem('vega_session', JSON.stringify(session));
        } catch (e) {}
        return {
          ok: true,
          verified: true,
          phone: parsed.digits,
          phone10: parsed.phone10,
          role: session.role,
          session: session
        };
      }
      return {
        ok: false,
        verified: false,
        error: (data && data.error) || 'Invalid or expired OTP.'
      };
    } catch (err) {
      return {
        ok: false,
        verified: false,
        error: err && err.message ? err.message : 'OTP verification failed.'
      };
    }
  }

  function getSession(role) {
    try {
      var key = role ? 'vega_session_' + role : 'vega_session';
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.verified === true && parsed.phone) {
        return parsed;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function logout(role) {
    try {
      if (role) {
        localStorage.removeItem('vega_session_' + role);
      } else {
        localStorage.removeItem('vega_session');
        localStorage.removeItem('vega_session_customer');
        localStorage.removeItem('vega_session_rider');
        localStorage.removeItem('vega_session_admin');
      }
    } catch (e) {}
  }

  global.VegaOTP = {
    parseIndianPhone: parseIndianPhone,
    normalizePhone: normalizePhone,
    getSettings: getSettings,
    sendOTP: sendOTP,
    verifyOTP: verifyOTP,
    getSession: getSession,
    logout: logout
  };
})(window);
