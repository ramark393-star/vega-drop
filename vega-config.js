(function (global) {
  'use strict';(function (global) {
  'use strict';

  var FIREBASE_RTDB_URL = 'https://' + 'vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.' + 'app';
  var GAS_OTP_URL = 'https://' + 'script.google.' + 'com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjw3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';

  var BRANDING = Object.freeze({
    brandName: 'VEGA DROP',
    companyName: 'MADDINENI TECHNOLOGIES',
    fullBrand: 'VEGA DROP - MADDINENI TECHNOLOGIES',
    region: 'Vijayawada, Andhra Pradesh, India',
    logoPath: 'icon.svg',
    locked: true
  });

  var PORTALS = Object.freeze({
    index: Object.freeze({ id: 'index', file: 'index.html', role: 'guest' }),
    customer: Object.freeze({ id: 'customer', file: 'customer.html', role: 'customer' }),
    shop: Object.freeze({ id: 'shop', file: 'shop.html', role: 'shop' }),
    rider: Object.freeze({ id: 'rider', file: 'rider.html', role: 'rider' }),
    support: Object.freeze({ id: 'support', file: 'support.html', role: 'support' }),
    finance: Object.freeze({ id: 'finance', file: 'finance.html', role: 'finance' }),
    admin: Object.freeze({ id: 'admin', file: 'admin.html', role: 'admin' })
  });

  var VEGA_CONFIG = Object.freeze({
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    GAS_OTP_URL: GAS_OTP_URL,
    OTP_LENGTH: 6,
    OTP_TTL_MS: 5 * 60 * 1000,
    ALLOW_DUMMY_OTP: false,
    BRANDING: BRANDING,
    OTP_BRANDING: Object.freeze({
      company_name: 'VEGA DROP',
      template_name: 'vega_drop_otp',
      message_template: 'Your VEGA DROP verification OTP is {{1}}.'
    }),
    PORTALS: PORTALS,
    getPortalConfig: function (portalId) {
      return PORTALS[portalId] || PORTALS.index;
    }
  });

  global.VEGA_CONFIG = VEGA_CONFIG;

  if (typeof location !== 'undefined' && location.pathname && location.pathname.indexOf('admin') !== -1) {
    var st = document.createElement('style');
    st.id = 'vega-hide-login-flash';
    st.textContent = '#admin-login-card{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureScript(src, cb) {
    if (document.querySelector('script[src*="' + src + '"]')) {
      if (cb) cb();
      return;
    }
    var s = document.createElement('script');
    s.src = src;
    s.defer = true;
    if (cb) s.onload = cb;
    (document.head || document.documentElement).appendChild(s);
  }

  ensureScript('vega-otp.js', function () {
    ensureScript('vega-firebase-kyc-otp.js');
  });
  ensureScript('vega-kyc-drawer-ui.js');
})(window);
/*

  var FIREBASE_RTDB_URL = 'https://' + 'vega-drop-e5448-default-rtdb.' + 'asia-southeast1.firebasedatabase.' + 'app';
  var GAS_OTP_URL = 'https://' + 'script.google.' + 'com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';

  var BRANDING = Object.freeze({
    brandName: 'VEGA DROP',
    companyName: 'MADDINENI TECHNOLOGIES',
    fullBrand: 'VEGA DROP - MADDINENI TECHNOLOGIES',
    region: 'Vijayawada, Andhra Pradesh, India',
    logoPath: 'icon.svg',
    locked: true
  });

  var PORTALS = Object.freeze({
    index: Object.freeze({ id: 'index', file: 'index.html', role: 'guest' }),
    customer: Object.freeze({ id: 'customer', file: 'customer.html', role: 'customer' }),
    shop: Object.freeze({ id: 'shop', file: 'shop.html', role: 'shop' }),
    rider: Object.freeze({ id: 'rider', file: 'rider.html', role: 'rider' }),
    support: Object.freeze({ id: 'support', file: 'support.html', role: 'support' }),
    finance: Object.freeze({ id: 'finance', file: 'finance.html', role: 'finance' }),
    admin: Object.freeze({ id: 'admin', file: 'admin.html', role: 'admin' })
  });

  var VEGA_CONFIG = Object.freeze({
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    GAS_OTP_URL: GAS_OTP_URL,
    OTP_LENGTH: 6,
    OTP_TTL_MS: 5 * 60 * 1000,
    ALLOW_DUMMY_OTP: false,
    BRANDING: BRANDING,
    OTP_BRANDING: Object.freeze({
      company_name: 'VEGA DROP',
      template_name: 'vega_drop_otp',
      message_template: 'Your VEGA DROP verification OTP is {{1}}.'
    }),
    PORTALS: PORTALS,
    getPortalConfig: function (portalId) {
      return PORTALS[portalId] || PORTALS.index;
    }
  });

  global.VEGA_CONFIG = VEGA_CONFIG;

  function ensureScript(src, cb) {
    if (document.querySelector('script[src*="' + src + '"]')) {
      if (cb) cb();
      return;
    }
    var s = document.createElement('script');
    s.src = src;
    s.async = false;
    if (cb) s.onload = cb;
    (document.head || document.documentElement).appendChild(s);
  }

  ensureScript('vega-otp.js', function () {
    ensureScript('vega-firebase-kyc-otp.js');
  });
})(window);
*/
