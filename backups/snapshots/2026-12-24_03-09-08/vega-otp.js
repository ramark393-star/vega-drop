(function (global) {
  'use strict';

  var RTDB_BASE = 'https://vega-drop-e5448-default-rtdb.firebaseio.com';
  var DEFAULT_API_URL = 'https://graph.facebook.com/v21.0';
  var DEFAULT_TEMPLATE = 'vegadrop_otp';
  var OTP_TTL_MS = 5 * 60 * 1000;
  var FALLBACK_ERROR_CODES = [132000, 132001, 132012];

  function normalizePhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits) && !/^\d{10}$/.test(digits)) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    return digits;
  }

  function generateOTP() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function readLocalSettings() {
    var parsed = {};
    try {
      var raw = localStorage.getItem('vega_partner_apis');
      if (raw) {
        parsed = JSON.parse(raw) || {};
      }
    } catch (e) {
      parsed = {};
    }
    return {
      whatsappToken: parsed.whatsappToken || localStorage.getItem('whatsappToken') || '',
      whatsappPhoneId: parsed.whatsappPhoneId || localStorage.getItem('whatsappPhoneId') || '',
      whatsappApiUrl: parsed.whatsappApiUrl || localStorage.getItem('whatsappApiUrl') || DEFAULT_API_URL,
      whatsappTemplateName: parsed.whatsappTemplateName || localStorage.getItem('whatsappTemplateName') || DEFAULT_TEMPLATE
    };
  }

  async function getWhatsAppSettings() {
    var local = readLocalSettings();
    try {
      var res = await fetch(RTDB_BASE + '/vega_partner_apis.json', { cache: 'no-store' });
      if (res.ok) {
        var data = await res.json();
        if (data && typeof data === 'object') {
          var settings = {
            whatsappToken: data.whatsappToken || local.whatsappToken,
            whatsappPhoneId: data.whatsappPhoneId || local.whatsappPhoneId,
            whatsappApiUrl: (data.whatsappApiUrl || local.whatsappApiUrl || DEFAULT_API_URL).replace(/\/+$/, ''),
            whatsappTemplateName: data.whatsappTemplateName || local.whatsappTemplateName || DEFAULT_TEMPLATE
          };
          try {
            localStorage.setItem('vega_partner_apis', JSON.stringify(settings));
          } catch (e) {}
          return settings;
        }
      }
    } catch (e) {
      // Fallback to localStorage below
    }
    local.whatsappApiUrl = (local.whatsappApiUrl || DEFAULT_API_URL).replace(/\/+$/, '');
    local.whatsappTemplateName = local.whatsappTemplateName || DEFAULT_TEMPLATE;
    return local;
  }

  async function sendWhatsAppTemplate(settings, phone10, otp, langCode) {
    var endpoint = settings.whatsappApiUrl + '/' + encodeURIComponent(settings.whatsappPhoneId) + '/messages';
    var payload = {
      messaging_product: 'whatsapp',
      to: '91' + phone10,
      type: 'template',
      template: {
        name: settings.whatsappTemplateName,
        language: { code: langCode },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: otp }
            ]
          }
        ]
      }
    };

    var res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + settings.whatsappToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    var data = {};
    try {
      data = await res.json();
    } catch (e) {
      data = {};
    }

    return { ok: res.ok, status: res.status, data: data };
  }

  async function savePendingOTP(phone10, role, otp) {
    var now = Date.now();
    var record = {
      phone: phone10,
      role: role || 'customer',
      otp: otp,
      createdAt: now,
      expiresAt: now + OTP_TTL_MS,
      verified: false
    };

    try {
      localStorage.setItem('vega_otp_' + phone10, JSON.stringify(record));
    } catch (e) {}

    try {
      await fetch(RTDB_BASE + '/vega_otp_logs/' + encodeURIComponent(phone10) + '.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });
    } catch (e) {
      // Keep localStorage copy even if RTDB write fails
    }

    return record;
  }

  async function loadPendingOTP(phone10) {
    try {
      var res = await fetch(RTDB_BASE + '/vega_otp_logs/' + encodeURIComponent(phone10) + '.json', { cache: 'no-store' });
      if (res.ok) {
        var remote = await res.json();
        if (remote && remote.otp) {
          return remote;
        }
      }
    } catch (e) {}

    try {
      var raw = localStorage.getItem('vega_otp_' + phone10);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {}

    return null;
  }

  async function sendOTP(phone, role) {
    var phone10 = normalizePhone(phone);
    var userRole = role || 'customer';
    var settings = await getWhatsAppSettings();

    if (!settings.whatsappToken || !settings.whatsappPhoneId) {
      throw new Error('WhatsApp Cloud API credentials are not configured.');
    }

    var otp = generateOTP();
    var response = await sendWhatsAppTemplate(settings, phone10, otp, 'en_US');

    if (!response.ok) {
      var errCode = response.data && response.data.error ? Number(response.data.error.code) : 0;
      if (FALLBACK_ERROR_CODES.indexOf(errCode) !== -1) {
        response = await sendWhatsAppTemplate(settings, phone10, otp, 'en');
      }
    }

    if (!response.ok) {
      var errMsg = (response.data && response.data.error && response.data.error.message) ||
        ('WhatsApp API error (HTTP ' + response.status + ')');
      throw new Error(errMsg);
    }

    var record = await savePendingOTP(phone10, userRole, otp);
    return {
      ok: true,
      phone: phone10,
      role: userRole,
      expiresAt: record.expiresAt,
      messageId: response.data && response.data.messages && response.data.messages[0] ? response.data.messages[0].id : null
    };
  }

  async function verifyOTP(phone, code, role) {
    var phone10 = normalizePhone(phone);
    var userRole = role || 'customer';
    var enteredCode = String(code || '').trim();

    if (!/^\d{6}$/.test(enteredCode)) {
      throw new Error('Please enter a valid 6-digit OTP.');
    }

    var record = await loadPendingOTP(phone10);
    if (!record || !record.otp) {
      throw new Error('No pending OTP found for this number. Please request a new OTP.');
    }

    var now = Date.now();
    if (!record.expiresAt || now > Number(record.expiresAt) || (record.createdAt && now - Number(record.createdAt) > OTP_TTL_MS)) {
      throw new Error('OTP has expired. Please request a new OTP.');
    }

    if (String(record.otp) !== enteredCode) {
      throw new Error('Invalid OTP. Please check and try again.');
    }

    var userKey = userRole + '_' + phone10;
    var user = {
      id: userKey,
      phone: phone10,
      role: userRole,
      verified: true,
      verifiedAt: now
    };

    try {
      await fetch(RTDB_BASE + '/vega_users/' + encodeURIComponent(userKey) + '.json', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
    } catch (e) {}

    try {
      await fetch(RTDB_BASE + '/vega_otp_logs/' + encodeURIComponent(phone10) + '.json', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified: true, verifiedAt: now })
      });
    } catch (e) {}

    try {
      localStorage.setItem('vega_user', JSON.stringify(user));
      localStorage.setItem('vega_users_' + userKey, JSON.stringify(user));
      localStorage.removeItem('vega_otp_' + phone10);
    } catch (e) {}

    return { ok: true, user: user };
  }

  global.VegaOTP = {
    normalizePhone: normalizePhone,
    getSettings: getWhatsAppSettings,
    sendOTP: sendOTP,
    verifyOTP: verifyOTP
  };
})(typeof window !== 'undefined' ? window : globalThis);
