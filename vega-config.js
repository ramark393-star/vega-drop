(function (global) {
  'use strict';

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

  var APP_PREFIX = 'vega_';
  var DEFAULTS = {
    OTP_LENGTH: 6,
    OTP_RESEND_SECONDS: 120,
    OTP_TTL_MS: 2 * 60 * 1000,
    API_TIMEOUT_MS: 12000,
    SESSION_STORAGE_KEY: 'vega_active_session'
  };

  function getFirebaseDbUrl() {
    return FIREBASE_RTDB_URL;
  }

  function getGasOtpUrl() {
    return GAS_OTP_URL;
  }

  function getBranding() {
    return BRANDING;
  }

  function getPortals() {
    return PORTALS;
  }

  function getConfig() {
    return {
      firebaseDbUrl: FIREBASE_RTDB_URL,
      gasOtpUrl: GAS_OTP_URL,
      branding: BRANDING,
      portals: PORTALS,
      appPrefix: APP_PREFIX,
      defaults: DEFAULTS
    };
  }

  global.VEGA_CONFIG = Object.freeze({
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    GAS_OTP_URL: GAS_OTP_URL,
    BRANDING: BRANDING,
    PORTALS: PORTALS,
    APP_PREFIX: APP_PREFIX,
    DEFAULTS: DEFAULTS,
    getFirebaseDbUrl: getFirebaseDbUrl,
    getGasOtpUrl: getGasOtpUrl,
    getBranding: getBranding,
    getPortals: getPortals,
    getConfig: getConfig
  });
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof document !== 'undefined' && !document.querySelector('script[src*="vega-otp-fix.js"]')) {
  (function () {
    var s = document.createElement('script');
    s.src = 'vega-otp-fix.js?v=1';
    s.defer = true;
    document.head.appendChild(s);
  })();
}
if (typeof document !== 'undefined' && !document.querySelector('script[src*="vega-gps.js"]')) {
  (function () {
    var g = document.createElement('script');
    g.src = 'vega-gps.js?v=2';
    g.defer = true;
    document.head.appendChild(g);
  })();
}
if (typeof document !== 'undefined' && !document.querySelector('script[src*="vega-app-switcher.js"]')) {
  (function () {
    var sw = document.createElement('script');
    sw.src = 'vega-app-switcher.js?v=1';
    sw.defer = true;
    (document.head || document.documentElement).appendChild(sw);
  })();
}
