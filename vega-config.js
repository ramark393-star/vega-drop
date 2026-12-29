(function (global) {
  'use strict';

  var FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  var GAS_OTP_URL = 'https://script.google.com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';

  var BRANDING = Object.freeze({
    brandName: 'VEGA DROP',
    companyName: 'MADDINENI TECHNOLOGIES',
    fullBrand: 'VEGA DROP - MADDINENI TECHNOLOGIES',
    region: 'Vijayawada, Andhra Pradesh, India',
    logoPath: 'icon.svg',
    locked: true
  });

  var PORTALS = Object.freeze({
    index: Object.freeze({ id: 'index', file: 'index.html', title: 'VEGA DROP - Master Portal' }),
    customer: Object.freeze({ id: 'customer', file: 'customer.html', title: 'VEGA DROP - Customer Super App' }),
    shop: Object.freeze({ id: 'shop', file: 'shop.html', title: 'VEGA DROP - Business Partner' }),
    rider: Object.freeze({ id: 'rider', file: 'rider.html', title: 'VEGA DROP - Delivery Partner' }),
    hiring: Object.freeze({ id: 'hiring', file: 'hiring.html', title: 'VEGA DROP - Fleet & Hiring' }),
    finance: Object.freeze({ id: 'finance', file: 'finance.html', title: 'VEGA DROP - Orders, Finance & CA Ledger' }),
    admin: Object.freeze({ id: 'admin', file: 'admin.html', title: 'VEGA DROP - Owner & Master Admin' })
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
      message_template: 'Your VEGA DROP verification code is {{otp}}. Valid for 5 minutes. Do not share this code with anyone.'
    }),
    PORTALS: PORTALS,
    getPortalConfig: function (portalId) {
      return PORTALS[portalId] || PORTALS.index;
    }
  });

  global.FIREBASE_RTDB_URL = FIREBASE_RTDB_URL;
  global.GAS_OTP_URL = GAS_OTP_URL;
  global.VEGA_CONFIG = VEGA_CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
