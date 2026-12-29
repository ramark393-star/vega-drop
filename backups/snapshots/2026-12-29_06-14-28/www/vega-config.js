(function (global) {
  'use strict';
  var FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  var GAS_OTP_URL = 'https://script.google.com/macros/s/AKfycbyDSB2q97zDC2viTs6L9caFjW3AtBgY1j8rmsy0Rus_gpINFgd5VtLwVEQ8hja61xv4Pg/exec';
  var BRANDING = Object.freeze({
    brandName: 'VEGA DROP',
    companyName: 'MADDINENI TECHNOLOGIES',
    fullBrand: 'VEGA DROP - MADDINENI TECHNOLOGIES',
    logoPath: 'icon.svg',
    locked: true
  });
  var PORTALS = Object.freeze({
    index: Object.freeze({ id: 'index', logo: 'icon.svg', splashTitle: 'VEGA DROP - MADDINENI TECHNOLOGIES', pageTitle: 'VEGA DROP - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    customer: Object.freeze({ id: 'customer', logo: 'icon.svg', splashTitle: 'VEGA DROP - CUSTOMER', pageTitle: 'VEGA DROP Customer - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    rider: Object.freeze({ id: 'rider', logo: 'icon.svg', splashTitle: 'VEGA DROP - RIDER', pageTitle: 'VEGA DROP Rider - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    shop: Object.freeze({ id: 'shop', logo: 'icon.svg', splashTitle: 'VEGA DROP - SHOP', pageTitle: 'VEGA DROP Shop - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    admin: Object.freeze({ id: 'admin', logo: 'icon.svg', splashTitle: 'VEGA DROP - ADMIN', pageTitle: 'VEGA DROP Admin - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    support: Object.freeze({ id: 'support', logo: 'icon.svg', splashTitle: 'VEGA DROP - SUPPORT', pageTitle: 'VEGA DROP Support - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    hiring: Object.freeze({ id: 'hiring', logo: 'icon.svg', splashTitle: 'VEGA DROP - HIRING', pageTitle: 'VEGA DROP Hiring - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' }),
    adsAuto: Object.freeze({ id: 'ads-auto', logo: 'icon.svg', splashTitle: 'VEGA DROP - AUTO ADS', pageTitle: 'VEGA DROP Auto Ads - MADDINENI TECHNOLOGIES', brand: 'VEGA DROP - MADDINENI TECHNOLOGIES' })
  });
  var VEGA_CONFIG = Object.freeze({
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    GAS_OTP_URL: GAS_OTP_URL,
    BRANDING: BRANDING,
    OTP_BRANDING: Object.freeze({
      company_name: 'VEGA DROP',
      template_name: 'vega_drop_otp',
      message_template: 'Your VEGA DROP verification code is {{otp}}. Valid for 5 minutes. Do not share this code with anyone.'
    }),
    PORTALS: PORTALS,
    CHANNELS: Object.freeze(['VEGA_APP', 'ONDC']),
    getPortalConfig: function (portalId) {
      return PORTALS[portalId] || PORTALS.index;
    }
  });
  global.FIREBASE_RTDB_URL = FIREBASE_RTDB_URL;
  global.GAS_OTP_URL = GAS_OTP_URL;
  global.VEGA_CONFIG = VEGA_CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
