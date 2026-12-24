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
      ok: true,(function (global) {
  'use strict';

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
      return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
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
      throw new Error('GAS_OTP_URL not configured in vega-config.js');
    }
    var res = await fetch(settings.gasOtpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    var text = await res.text();
    try { return JSON.parse(text); } catch (e) { return { ok: res.ok, raw: text }; }
  }

  async function sendOTP(rawPhone, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    var targetRole = String(role || 'customer').trim() || 'customer';
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var record = {
      otp: otp,
      phone: parsed.digits,
      phone10: parsed.phone10,
      portal: targetRole,
      createdAt: Date.now(),
      expiresAt: Date.now() + 300000
    };
    try { localStorage.setItem('vega_otp_' + parsed.phone10, JSON.stringify(record)); } catch (e) {}
    var cfg = getConfig();
    if (cfg.rtdbUrl) {
      try {
        await fetch(cfg.rtdbUrl + '/vega_otp_logs/' + parsed.phone10 + '.json', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record)
        });
      } catch (e) {}
    }
    try {
      var data = await postGas({
        action: 'send_otp',
        phone: parsed.digits,
        mobile: parsed.phone10,
        otp: otp,
        portal: targetRole,
        role: targetRole
      });
      if (!data || data.ok === false || data.success === false || data.error) {
        return { ok: false, error: (data && (data.error || data.message)) || 'Failed to send OTP.' };
      }
      return { ok: true, phone: parsed.digits, e164: parsed.e164, data: data };
    } catch (e) {
      return { ok: false, error: e.message || 'Network error while sending OTP.' };
    }
  }

  async function verifyOTP(rawPhone, otp, role) {
    var parsed = parseIndianPhone(rawPhone);
    if (!parsed.ok) return { ok: false, verified: false, error: parsed.error };
    var code = String(otp || '').replace(/\D/g, '');
    if (code.length !== 6) return { ok: false, verified: false, error: 'Enter the 6-digit OTP.' };
    var targetRole = String(role || 'customer').trim() || 'customer';
    var record = null;
    var cfg = getConfig();
    if (cfg.rtdbUrl) {
      try {
        var res = await fetch(cfg.rtdbUrl + '/vega_otp_logs/' + parsed.phone10 + '.json');
        if (res.ok) record = await res.json();
      } catch (e) {}
    }
    if (!record) {
      try {
        var raw = localStorage.getItem('vega_otp_' + parsed.phone10);
        if (raw) record = JSON.parse(raw);
      } catch (e) {}
    }
    if (!record || String(record.otp) !== code || (record.expiresAt && Number(record.expiresAt) < Date.now())) {
      return { ok: false, verified: false, error: 'Invalid or expired OTP.' };
    }
    try { localStorage.removeItem('vega_otp_' + parsed.phone10); } catch (e) {}
    var session = {
      phone: parsed.digits,
      phone10: parsed.phone10,
      e164: parsed.e164,
      role: targetRole,
      verifiedAt: Date.now()
    };
    setSession(session);
    return { ok: true, verified: true, session: session };
  }

  function getSession(role) {
    try {
      var key = role ? 'vega_session_' + role : 'vega_session_latest';
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setSession(session) {
    if (!session) return;
    try {
      if (session.role) localStorage.setItem('vega_session_' + session.role, JSON.stringify(session));
      localStorage.setItem('vega_session_latest', JSON.stringify(session));
    } catch (e) {}
  }

  function clearSession(role) {
    try {
      if (role) localStorage.removeItem('vega_session_' + role);
      localStorage.removeItem('vega_session_latest');
    } catch (e) {}
  }

  global.VegaOTP = {
    parseIndianPhone: parseIndianPhone,
    normalizePhone: normalizePhone,
    sendOTP: sendOTP,
    verifyOTP: verifyOTP,
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession
  };
})(typeof window !== 'undefined' ? window : this);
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
