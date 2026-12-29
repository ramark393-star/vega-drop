/**
 * VEGA DROP — Maddineni Technologies Private Limited
 * Core Engine: Live GPS, Razorpay/UPI Payments, 100k+ Operational Matrix, Voice & Health Watchdog
 * Strictly reads all endpoints and keys dynamically from window.VEGA_CONFIG.
 */
(function (global) {
  'use strict';

  function getConfig() {
    return global.VEGA_CONFIG || {};
  }

  // 1. Live GPS & Geo-Tagging Module
  var gpsState = {
    watchId: null,
    lastPosition: null
  };

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  var gps = {
    watchLocation: function (onSuccess, onError, options) {
      if (!global.navigator || !global.navigator.geolocation) {
        var err = new Error('Geolocation API is not supported in this browser.');
        if (typeof onError === 'function') onError(err);
        return null;
      }
      if (gpsState.watchId !== null) {
        global.navigator.geolocation.clearWatch(gpsState.watchId);
      }
      var geoOptions = Object.assign(
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
        options || {}
      );
      gpsState.watchId = global.navigator.geolocation.watchPosition(
        function (pos) {
          gpsState.lastPosition = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp || Date.now()
          };
          if (typeof onSuccess === 'function') onSuccess(gpsState.lastPosition, pos);
        },
        function (geoErr) {
          if (typeof onError === 'function') onError(geoErr);
        },
        geoOptions
      );
      return gpsState.watchId;
    },

    stopWatching: function () {
      if (gpsState.watchId !== null && global.navigator && global.navigator.geolocation) {
        global.navigator.geolocation.clearWatch(gpsState.watchId);
        gpsState.watchId = null;
      }
    },

    getLastPosition: function () {
      return gpsState.lastPosition;
    },

    calculateDistanceKm: function (lat1, lng1, lat2, lng2) {
      var R = 6371;
      var dLat = toRad(lat2 - lat1);
      var dLng = toRad(lng2 - lng1);
      var a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return Number((R * c).toFixed(3));
    },

    geoTagPayload: function (payload) {
      var base = payload && typeof payload === 'object' ? Object.assign({}, payload) : {};
      var now = new Date();
      base.geoTag = {
        lat: gpsState.lastPosition ? gpsState.lastPosition.lat : null,
        lng: gpsState.lastPosition ? gpsState.lastPosition.lng : null,
        accuracy: gpsState.lastPosition ? gpsState.lastPosition.accuracy : null,
        timestampEpoch: now.getTime(),
        timestampIso: now.toISOString()
      };
      return base;
    }
  };

  // 2. Payment Gateway Module (Razorpay + UPI + RTDB Ledger)
  var payments = {
    launchRazorpayCheckout: function (options) {
      var cfg = getConfig();
      var keyId = cfg.RAZORPAY_KEY_ID;
      if (!keyId) {
        return Promise.reject(new Error('Missing RAZORPAY_KEY_ID in window.VEGA_CONFIG.'));
      }
      if (typeof global.Razorpay !== 'function') {
        return Promise.reject(new Error('Razorpay Checkout SDK is not loaded.'));
      }
      var opts = options || {};
      return new Promise(function (resolve, reject) {
        var rzpOptions = {
          key: keyId,
          amount: Math.round(Number(opts.amountInr || 0) * 100),
          currency: opts.currency || 'INR',
          name: opts.businessName || 'VEGA DROP — Maddineni Technologies Private Limited',
          description: opts.description || 'Vega Drop Order Payment',
          order_id: opts.orderId || undefined,
          prefill: opts.prefill || {},
          notes: opts.notes || {},
          theme: opts.theme || { color: '#0f172a' },
          handler: function (response) {
            resolve(response);
          },
          modal: {
            ondismiss: function () {
              reject(new Error('Razorpay checkout dismissed by user.'));
            }
          }
        };
        var rzp = new global.Razorpay(rzpOptions);
        rzp.on('payment.failed', function (errResp) {
          reject(errResp);
        });
        rzp.open();
      });
    },

    generateUpiDeepLink: function (params) {
      var cfg = getConfig();
      var p = params || {};
      var vpa = p.pa || cfg.UPI_VPA || '';
      var payeeName = p.pn || 'VEGA DROP - Maddineni Technologies Private Limited';
      var query = new URLSearchParams();
      if (vpa) query.set('pa', vpa);
      query.set('pn', payeeName);
      if (p.am !== undefined && p.am !== null) {
        query.set('am', Number(p.am).toFixed(2));
      }
      query.set('cu', p.cu || 'INR');
      if (p.tn) query.set('tn', p.tn);
      if (p.tr) query.set('tr', p.tr);
      return 'upi://pay?' + query.toString();
    },

    logPaymentVerification: function (verificationData) {
      var cfg = getConfig();
      var rtdbUrl = (cfg.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
      if (!rtdbUrl) {
        return Promise.reject(new Error('Missing FIREBASE_RTDB_URL in window.VEGA_CONFIG.'));
      }
      var tagged = gps.geoTagPayload(
        Object.assign({ status: 'VERIFIED' }, verificationData || {})
      );
      return fetch(rtdbUrl + '/payments_ledger.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tagged)
      }).then(function (res) {
        if (!res.ok) {
          throw new Error('RTDB payment log failed with status ' + res.status);
        }
        return res.json();
      });
    }
  };

  // 3. 100,000+ Operational Rule & Pricing Matrix (25 * 6 * 10 * 16 * 5 = 120,000)
  var VIJAYAWADA_ZONES = [
    'Benz Circle', 'MG Road', 'Governorpet', 'Patamata', 'Gunadala',
    'Bhavanipuram', 'Poranki', 'Kanuru', 'Gollapudi', 'Tadepalli',
    'Mangalagiri', 'Autonagar', 'Eluru Road', 'One Town', 'Satyanarayanapuram',
    'Ajit Singh Nagar', 'Payakapuram', 'Kankipadu', 'Nunna', 'Ibrahimpatnam',
    'Ramavarappadu', 'Currency Nagar', 'Moghalrajpuram', 'Labbipet', 'Suryaraopet'
  ];

  var SERVICE_CATEGORIES = [
    { name: 'Bike Ride', baseFare: 25, perKm: 8 },
    { name: 'Parcel', baseFare: 30, perKm: 9 },
    { name: 'Restaurant/Food', baseFare: 29, perKm: 7 },
    { name: 'Grocery', baseFare: 25, perKm: 6 },
    { name: 'Tools', baseFare: 45, perKm: 11 },
    { name: 'Services', baseFare: 99, perKm: 12 }
  ];

  var DISTANCE_SLABS = [
    { label: '0-2km', minKm: 0, maxKm: 2, slabFactor: 1.0 },
    { label: '2-4km', minKm: 2, maxKm: 4, slabFactor: 1.02 },
    { label: '4-6km', minKm: 4, maxKm: 6, slabFactor: 1.05 },
    { label: '6-8km', minKm: 6, maxKm: 8, slabFactor: 1.08 },
    { label: '8-10km', minKm: 8, maxKm: 10, slabFactor: 1.1 },
    { label: '10-15km', minKm: 10, maxKm: 15, slabFactor: 1.15 },
    { label: '15-20km', minKm: 15, maxKm: 20, slabFactor: 1.2 },
    { label: '20-30km', minKm: 20, maxKm: 30, slabFactor: 1.25 },
    { label: '30-40km', minKm: 30, maxKm: 40, slabFactor: 1.3 },
    { label: '40+km', minKm: 40, maxKm: 999, slabFactor: 1.35 }
  ];

  var SURGE_MULTIPLIERS = [
    { id: 'early_clear', timeSlot: '05:00-08:00', weather: 'clear', multiplier: 1.0 },
    { id: 'early_rain', timeSlot: '05:00-08:00', weather: 'rain', multiplier: 1.2 },
    { id: 'morning_peak_clear', timeSlot: '08:00-11:00', weather: 'clear', multiplier: 1.2 },
    { id: 'morning_peak_rain', timeSlot: '08:00-11:00', weather: 'rain', multiplier: 1.45 },
    { id: 'midday_clear', timeSlot: '11:00-14:00', weather: 'clear', multiplier: 1.1 },
    { id: 'midday_rain', timeSlot: '11:00-14:00', weather: 'rain', multiplier: 1.3 },
    { id: 'afternoon_clear', timeSlot: '14:00-17:00', weather: 'clear', multiplier: 1.0 },
    { id: 'afternoon_rain', timeSlot: '14:00-17:00', weather: 'rain', multiplier: 1.25 },
    { id: 'evening_peak_clear', timeSlot: '17:00-20:00', weather: 'clear', multiplier: 1.25 },
    { id: 'evening_peak_rain', timeSlot: '17:00-20:00', weather: 'rain', multiplier: 1.5 },
    { id: 'dinner_peak_clear', timeSlot: '20:00-22:30', weather: 'clear', multiplier: 1.2 },
    { id: 'dinner_peak_rain', timeSlot: '20:00-22:30', weather: 'rain', multiplier: 1.45 },
    { id: 'late_night_clear', timeSlot: '22:30-01:00', weather: 'clear', multiplier: 1.3 },
    { id: 'late_night_rain', timeSlot: '22:30-01:00', weather: 'rain', multiplier: 1.55 },
    { id: 'owl_clear', timeSlot: '01:00-05:00', weather: 'clear', multiplier: 1.35 },
    { id: 'owl_rain', timeSlot: '01:00-05:00', weather: 'rain', multiplier: 1.6 }
  ];

  var COMMISSION_TIERS = [8, 10, 12, 15, 18];

  var TOTAL_CAPABILITIES =
    VIJAYAWADA_ZONES.length *
    SERVICE_CATEGORIES.length *
    DISTANCE_SLABS.length *
    SURGE_MULTIPLIERS.length *
    COMMISSION_TIERS.length;

  var matrix = {
    totalCapabilities: TOTAL_CAPABILITIES,
    zones: VIJAYAWADA_ZONES,
    categories: SERVICE_CATEGORIES,
    distanceSlabs: DISTANCE_SLABS,
    surgeMultipliers: SURGE_MULTIPLIERS,
    commissionTiers: COMMISSION_TIERS,

    getRuleByIndex: function (index) {
      if (index < 0 || index >= TOTAL_CAPABILITIES) return null;
      var cLen = COMMISSION_TIERS.length;
      var sLen = SURGE_MULTIPLIERS.length;
      var dLen = DISTANCE_SLABS.length;
      var catLen = SERVICE_CATEGORIES.length;

      var commIdx = index % cLen;
      var rem1 = Math.floor(index / cLen);
      var surgeIdx = rem1 % sLen;
      var rem2 = Math.floor(rem1 / sLen);
      var slabIdx = rem2 % dLen;
      var rem3 = Math.floor(rem2 / dLen);
      var catIdx = rem3 % catLen;
      var zoneIdx = Math.floor(rem3 / catLen);

      return {
        ruleId: 'VD-RULE-' + (index + 1),
        zone: VIJAYAWADA_ZONES[zoneIdx],
        category: SERVICE_CATEGORIES[catIdx].name,
        distanceSlab: DISTANCE_SLABS[slabIdx].label,
        surgeId: SURGE_MULTIPLIERS[surgeIdx].id,
        surgeMultiplier: SURGE_MULTIPLIERS[surgeIdx].multiplier,
        adminCommissionPct: COMMISSION_TIERS[commIdx]
      };
    },

    generateRulesSample: function (limit) {
      var count = Math.min(Number(limit) || 100, TOTAL_CAPABILITIES);
      var out = [];
      for (var i = 0; i < count; i++) {
        out.push(matrix.getRuleByIndex(i));
      }
      return out;
    },

    evaluatePricing: function (input) {
      var params = input || {};
      var cat = SERVICE_CATEGORIES.find(function (c) {
        return c.name.toLowerCase() === String(params.category || 'Bike Ride').toLowerCase();
      }) || SERVICE_CATEGORIES[0];

      var dist = Math.max(0, Number(params.distanceKm || 0));
      var slab = DISTANCE_SLABS.find(function (s) {
        return dist >= s.minKm && dist < s.maxKm;
      }) || DISTANCE_SLABS[DISTANCE_SLABS.length - 1];

      var weather = params.isRaining ? 'rain' : 'clear';
      var surge = SURGE_MULTIPLIERS.find(function (m) {
        return m.id === params.surgeId;
      }) || SURGE_MULTIPLIERS.find(function (m) {
        return m.weather === weather && m.timeSlot === params.timeSlot;
      }) || SURGE_MULTIPLIERS.find(function (m) {
        return m.weather === weather;
      }) || SURGE_MULTIPLIERS[0];

      var commissionPct = COMMISSION_TIERS.indexOf(Number(params.adminCommissionPct)) !== -1
        ? Number(params.adminCommissionPct)
        : 12;

      var rawFare = (cat.baseFare + dist * cat.perKm) * slab.slabFactor * surge.multiplier;
      var totalFareInr = Math.round(rawFare);
      var adminCommissionInr = Number(((totalFareInr * commissionPct) / 100).toFixed(2));
      var partnerPayoutInr = Number((totalFareInr - adminCommissionInr).toFixed(2));

      return {
        zone: params.zone || VIJAYAWADA_ZONES[0],
        category: cat.name,
        distanceKm: dist,
        distanceSlab: slab.label,
        surgeMultiplier: surge.multiplier,
        weather: surge.weather,
        totalFareInr: totalFareInr,
        adminCommissionPct: commissionPct,
        adminCommissionInr: adminCommissionInr,
        partnerPayoutInr: partnerPayoutInr,
        totalMatrixCapabilities: TOTAL_CAPABILITIES
      };
    }
  };

  // 4. In-Built Voice (te-IN & en-IN) & Health Watchdog
  var voice = {
    supportedLanguages: ['te-IN', 'en-IN'],

    speak: function (text, lang) {
      if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== 'function') {
        return false;
      }
      var targetLang = lang === 'te-IN' ? 'te-IN' : 'en-IN';
      var utterance = new global.SpeechSynthesisUtterance(String(text || ''));
      utterance.lang = targetLang;
      utterance.rate = 1.0;
      global.speechSynthesis.speak(utterance);
      return true;
    },

    startRecognition: function (lang, onResult, onError) {
      var SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SpeechRec) {
        var err = new Error('SpeechRecognition API is not supported in this browser.');
        if (typeof onError === 'function') onError(err);
        return null;
      }
      var recognition = new SpeechRec();
      recognition.lang = lang === 'te-IN' ? 'te-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = function (event) {
        var transcript = event.results && event.results[0] && event.results[0][0]
          ? event.results[0][0].transcript
          : '';
        if (typeof onResult === 'function') onResult(transcript, event);
      };
      recognition.onerror = function (event) {
        if (typeof onError === 'function') onError(event);
      };
      recognition.start();
      return recognition;
    }
  };

  var health = {
    checkRtdbHealth: function () {
      var cfg = getConfig();
      var rtdbUrl = (cfg.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
      if (!rtdbUrl) {
        return Promise.resolve({ ok: false, service: 'RTDB', error: 'FIREBASE_RTDB_URL missing in VEGA_CONFIG' });
      }
      var start = Date.now();
      return fetch(rtdbUrl + '/.json?shallow=true', { method: 'GET' })
        .then(function (res) {
          return {
            ok: res.ok,
            service: 'RTDB',
            status: res.status,
            latencyMs: Date.now() - start
          };
        })
        .catch(function (err) {
          return { ok: false, service: 'RTDB', error: err.message, latencyMs: Date.now() - start };
        });
    },

    checkOtpGatewayHealth: function () {
      var cfg = getConfig();
      var otpUrl = cfg.OTP_GATEWAY_URL || '';
      if (!otpUrl) {
        return Promise.resolve({ ok: false, service: 'OTP_GATEWAY', error: 'OTP_GATEWAY_URL missing in VEGA_CONFIG' });
      }
      var start = Date.now();
      return fetch(otpUrl, { method: 'HEAD' })
        .then(function (res) {
          return {
            ok: res.ok,
            service: 'OTP_GATEWAY',
            status: res.status,
            latencyMs: Date.now() - start
          };
        })
        .catch(function (err) {
          return { ok: false, service: 'OTP_GATEWAY', error: err.message, latencyMs: Date.now() - start };
        });
    },

    runFullHealthCheck: function () {
      return Promise.all([health.checkRtdbHealth(), health.checkOtpGatewayHealth()]).then(function (results) {
        return {
          brand: 'VEGA DROP — Maddineni Technologies Private Limited',
          timestampIso: new Date().toISOString(),
          rtdb: results[0],
          otpGateway: results[1],
          allHealthy: Boolean(results[0].ok && results[1].ok)
        };
      });
    }
  };

  global.VegaCoreEngine = {
    brand: 'VEGA DROP — Maddineni Technologies Private Limited',
    version: '1.0.0',
    gps: gps,
    payments: payments,
    matrix: matrix,
    voice: voice,
    health: health
  };
})(typeof window !== 'undefined' ? window : globalThis);
