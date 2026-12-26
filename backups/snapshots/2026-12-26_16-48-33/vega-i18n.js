(function (global) {
  'use strict';

  var STORAGE_KEY = 'vega_drop_lang';
  var SUPPORTED = ['en', 'te', 'hi'];

  function u(codes) {
    return String.fromCharCode.apply(null, codes);
  }

  var DICT = {
    en: {
      app_name: 'Vega Drop',
      tagline: 'Hyperlocal Logistics and ONDC Network',
      nav_customer: 'Customer',
      nav_rider: 'Rider',
      nav_shop: 'Shop',
      nav_admin: 'Admin',
      nav_support: 'Support',
      nav_hiring: 'Hiring',
      nav_ads: 'Auto Ads',
      login_phone: 'Enter 10-digit mobile number',
      send_otp: 'Send WhatsApp OTP',
      verify_otp: 'Verify OTP',
      logout: 'Logout',
      wallet_balance: 'Wallet Balance',
      place_order: 'Place Order',
      track_order: 'Live GPS Track',
      rto_kyc: 'RTO KYC Verification',
      kyc_verified: 'KYC Verified (Persistent)',
      kyc_pending: 'KYC Pending',
      channel_vega: 'VEGA_APP',
      channel_ondc: 'ONDC',
      online_duty: 'Go Online',
      offline_duty: 'Go Offline',
      apply_now: 'Submit Application',
      launch_campaign: 'Launch Auto Promo'
    },
    te: {
      app_name: u([0x0C35,0x0C47,0x0C17,0x0C3E,0x20,0x0C21,0x0C4D,0x0C30,0x0C3E,0x0C2A,0x0C4D]),
      tagline: 'Hyperlocal Delivery and ONDC Network',
      nav_customer: u([0x0C15,0x0C38,0x0C4D,0x0C1F,0x0C2E,0x0C30,0x0C4D]),
      nav_rider: u([0x0C30,0x0C48,0x0C21,0x0C30,0x0C4D]),
      nav_shop: u([0x0C37,0x0C3E,0x0C2A,0x0C4D]),
      nav_admin: u([0x0C05,0x0C21,0x0C4D,0x0C2E,0x0C3F,0x0C28,0x0C4D]),
      nav_support: u([0x0C38,0x0C39,0x0C3E,0x0C2F,0x0C02]),
      nav_hiring: 'Hiring',
      nav_ads: 'Auto Ads',
      login_phone: '10-digit mobile number',
      send_otp: 'WhatsApp OTP',
      verify_otp: 'Verify OTP',
      logout: u([0x0C32,0x0C3E,0x0C17,0x0C4C,0x0C1F,0x0C4D]),
      wallet_balance: 'Wallet Balance',
      place_order: 'Place Order',
      track_order: 'Live GPS Track',
      rto_kyc: 'RTO KYC Verification',
      kyc_verified: 'KYC Verified',
      kyc_pending: 'KYC Pending',
      channel_vega: 'VEGA_APP',
      channel_ondc: 'ONDC',
      online_duty: 'Go Online',
      offline_duty: 'Go Offline',
      apply_now: 'Submit Application',
      launch_campaign: 'Launch Auto Promo'
    },
    hi: {
      app_name: u([0x0935,0x0947,0x0917,0x093E,0x20,0x0921,0x094D,0x0930,0x0949,0x092A]),
      tagline: 'Hyperlocal Logistics and ONDC Network',
      nav_customer: u([0x0917,0x094D,0x0930,0x093E,0x0939,0x0915]),
      nav_rider: u([0x0930,0x093E,0x0907,0x0921,0x0930]),
      nav_shop: u([0x0926,0x0941,0x0915,0x093E,0x0928]),
      nav_admin: u([0x090F,0x0921,0x092E,0x093F,0x0928]),
      nav_support: u([0x0938,0x0939,0x093E,0x092F,0x0924,0x093E]),
      nav_hiring: u([0x092D,0x0930,0x094D,0x0924,0x0940]),
      nav_ads: 'Auto Ads',
      login_phone: '10-digit mobile number',
      send_otp: 'WhatsApp OTP',
      verify_otp: 'Verify OTP',
      logout: u([0x0932,0x0949,0x0917,0x0906,0x0909,0x091F]),
      wallet_balance: 'Wallet Balance',
      place_order: 'Place Order',
      track_order: 'Live GPS Track',
      rto_kyc: 'RTO KYC Verification',
      kyc_verified: 'KYC Verified',
      kyc_pending: 'KYC Pending',
      channel_vega: 'VEGA_APP',
      channel_ondc: 'ONDC',
      online_duty: 'Go Online',
      offline_duty: 'Go Offline',
      apply_now: 'Submit Application',
      launch_campaign: 'Launch Auto Promo'
    }
  };

  function getLang() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.indexOf(saved) !== -1 ? saved : 'en';
    } catch (e) {
      return 'en';
    }
  }

  function setLang(lang) {
    var code = SUPPORTED.indexOf(lang) !== -1 ? lang : 'en';
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
    applyTranslations(document);
    if (typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('vega:lang-changed', { detail: { lang: code } }));
    }
    return code;
  }

  function t(key, vars) {
    var lang = getLang();
    var str = (DICT[lang] && DICT[lang][key]) || (DICT.en && DICT.en[key]) || key;
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(function (k) {
        str = str.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return str;
  }

  function applyTranslations(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (key) nodes[i].textContent = t(key);
    }
    var inputs = scope.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < inputs.length; j++) {
      var pKey = inputs[j].getAttribute('data-i18n-placeholder');
      if (pKey) inputs[j].setAttribute('placeholder', t(pKey));
    }
  }

  function renderSwitcher(containerId) {
    var el = document.getElementById(containerId);
    if (!el) return;
    var current = getLang();
    var labels = {
      en: 'EN',
      te: u([0x0C24,0x0C46,0x0C32,0x0C41,0x0C17,0x0C41]),
      hi: u([0x0939,0x093F,0x0902])
    };
    el.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:inline-flex;gap:6px;background:rgb(19,26,43);padding:4px;border-radius:10px;border:1px solid rgba(255,255,255,0.1);';
    SUPPORTED.forEach(function (code) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = labels[code];
      btn.style.cssText = 'border:none;border-radius:7px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;' +
        (current === code ? 'background:rgb(255,107,0);color:rgb(11,15,25);' : 'background:transparent;color:rgb(148,163,184);');
      btn.onclick = function () {
        setLang(code);
        renderSwitcher(containerId);
      };
      wrap.appendChild(btn);
    });
    el.appendChild(wrap);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyTranslations(document); });
  } else {
    applyTranslations(document);
  }

  global.VegaI18n = {
    SUPPORTED: SUPPORTED,
    DICT: DICT,
    getLang: getLang,
    setLang: setLang,
    t: t,
    applyTranslations: applyTranslations,
    renderSwitcher: renderSwitcher
  };
})(window);
