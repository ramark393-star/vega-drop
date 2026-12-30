/* VEGA DROP — Maddineni Technologies Private Limited
 * Shared AI Core Engine (vega-core-engine.js)
 * Dynamic config via window.VEGA_CONFIG (zero hardcoded URLs or keys)
 */
(function (global) {
  'use strict';

  var BRAND = 'VEGA DROP';
  var COMPANY = 'Maddineni Technologies Private Limited';
  var VERSION = '3.0.0';

  function getConfig() {
    return (global && global.VEGA_CONFIG) ? global.VEGA_CONFIG : {};
  }

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  /* 1. AI-Assisted Telugu/English Natural Language Intent Parser */
  var ZONES = [
    'Benz Circle', 'Auto Nagar', 'Patamata', 'Governorpet',
    'Moghalrajpuram', 'Gollapudi', 'Kanuru', 'Poranki',
    'Gunadala', 'Suryaraopet', 'Bhavanipuram', 'Kankipadu'
  ];

  var SERVICES = [
    'Bike Ride', 'Auto Ride', 'Cab Mini', 'Parcel Express',
    'Grocery Drop', 'Food Delivery', 'Pharmacy', 'Electronics',
    'Bulk Vendor', 'Enterprise Logistics'
  ];

  var ai = {
    parseIntent: function (text) {
      var raw = String(text || '').trim();
      var lower = raw.toLowerCase();
      var isTelugu = /[\u0C00-\u0C7F]/.test(raw);
      var intent = 'unknown';
      var portal = 'customer';
      var confidence = 0.5;

      if (/(approve|kyc|verify|catalog|publish|commission|అప్రూవ్|కేవైసీ|కమిషన్)/i.test(lower)) {
        intent = 'admin_approval';
        portal = 'admin';
        confidence = 0.92;
      } else if (/(online|offline|available|duty|shift|rider|ఆన్‌లైన్|డ్యూటీ|రైడర్)/i.test(lower)) {
        intent = 'rider_availability';
        portal = 'rider';
        confidence = 0.9;
      } else if (/(parcel|courier|package|send|drop|పంపాలి|పార్సిల్|కొరియర్)/i.test(lower)) {
        intent = 'parcel';
        portal = 'customer';
        confidence = 0.91;
      } else if (/(order|shop|grocery|food|medicine|biryani|ఆర్డర్|షాప్|కిరాణా|మందులు)/i.test(lower)) {
        intent = 'shop_order';
        portal = 'shop';
        confidence = 0.9;
      } else if (/(ride|auto|cab|bike|book|vellali|kavali|పోవాలి|ఆటో|బైక్|రైడ్|క్యాబ్)/i.test(lower)) {
        intent = 'ride_booking';
        portal = 'customer';
        confidence = 0.93;
      }

      var matchedZone = null;
      for (var i = 0; i < ZONES.length; i++) {
        if (lower.indexOf(ZONES[i].toLowerCase()) !== -1) {
          matchedZone = ZONES[i];
          break;
        }
      }

      var matchedService = null;
      for (var j = 0; j < SERVICES.length; j++) {
        if (lower.indexOf(SERVICES[j].toLowerCase().split(' ')[0]) !== -1) {
          matchedService = SERVICES[j];
          break;
        }
      }

      return {
        intent: intent,
        portal: portal,
        confidence: confidence,
        entities: {
          zone: matchedZone,
          service: matchedService,
          language: isTelugu ? 'te-IN' : 'en-IN'
        },
        originalText: raw
      };
    }
  };

  /* 2. Smart ETA & Dynamic Pricing/Surge Matrix (120,000+ combinations) */
  var DISTANCE_SLABS = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20];
  var SURGE_MULTIPLIERS = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.0];
  var COMMISSION_TIERS = [8, 10, 12, 15, 18];
  var TOTAL_COMBINATIONS = ZONES.length * SERVICES.length * DISTANCE_SLABS.length * SURGE_MULTIPLIERS.length * COMMISSION_TIERS.length;

  var matrix = {
    VIJAYAWADA_ZONES: ZONES,
    SERVICE_CATEGORIES: SERVICES,
    DISTANCE_SLABS: DISTANCE_SLABS,
    SURGE_MULTIPLIERS: SURGE_MULTIPLIERS,
    COMMISSION_TIERS: COMMISSION_TIERS,
    TOTAL_COMBINATIONS: TOTAL_COMBINATIONS,

    getRuleByIndex: function (idx) {
      var n = Math.abs(Number(idx) || 0) % TOTAL_COMBINATIONS;
      var cIdx = n % COMMISSION_TIERS.length;
      n = Math.floor(n / COMMISSION_TIERS.length);
      var sIdx = n % SURGE_MULTIPLIERS.length;
      n = Math.floor(n / SURGE_MULTIPLIERS.length);
      var dIdx = n % DISTANCE_SLABS.length;
      n = Math.floor(n / DISTANCE_SLABS.length);
      var srvIdx = n % SERVICES.length;
      var zIdx = Math.floor(n / SERVICES.length) % ZONES.length;
      return {
        index: idx,
        zone: ZONES[zIdx],
        service: SERVICES[srvIdx],
        distanceKm: DISTANCE_SLABS[dIdx],
        surgeMultiplier: SURGE_MULTIPLIERS[sIdx],
        commissionPct: COMMISSION_TIERS[cIdx]
      };
    },

    generateRuleSample: function (limit) {
      var count = Math.min(Number(limit) || 10, 100);
      var out = [];
      for (var i = 0; i < count; i++) {
        out.push(matrix.getRuleByIndex(i * 977));
      }
      return out;
    },

    calculateSmartEta: function (distanceKm, zone, service, surgeMultiplier) {
      var dist = Math.max(0.5, Number(distanceKm) || 1);
      var surge = Math.max(1.0, Number(surgeMultiplier) || 1.0);
      var isPeakZone = (zone === 'Benz Circle' || zone === 'Governorpet' || zone === 'Auto Nagar');
      var trafficFactor = (isPeakZone ? 1.25 : 1.05) * (surge > 1.3 ? 1.15 : 1.0);
      var speedKmPerHr = (service && service.indexOf('Bike') !== -1) ? 28 : 22;
      var pickupMinutes = Math.round(4 * surge);
      var transitMinutes = Math.max(3, Math.round((dist / speedKmPerHr) * 60 * trafficFactor));
      return {
        pickupMinutes: pickupMinutes,
        transitMinutes: transitMinutes,
        etaMinutes: pickupMinutes + transitMinutes,
        trafficFactor: Number(trafficFactor.toFixed(2))
      };
    },

    evaluatePricing: function (opts) {
      var o = opts || {};
      var dist = Math.max(1, Number(o.distanceKm) || 2);
      var surge = Math.max(1.0, Number(o.surgeMultiplier) || 1.0);
      var commPct = Number(o.commissionPct) || 12;
      var baseFare = (o.service && o.service.indexOf('Cab') !== -1) ? 55 : 25;
      var perKm = (o.service && o.service.indexOf('Cab') !== -1) ? 16 : 9;
      var distanceFare = dist * perKm;
      var subtotal = baseFare + distanceFare;
      var surgeAmount = Math.round(subtotal * (surge - 1));
      var totalFare = Math.round(subtotal + surgeAmount);
      var commissionAmount = Math.round((totalFare * commPct) / 100);
      var eta = matrix.calculateSmartEta(dist, o.zone, o.service, surge);
      return {
        zone: o.zone || ZONES[0],
        service: o.service || SERVICES[0],
        distanceKm: dist,
        surgeMultiplier: surge,
        commissionPct: commPct,
        baseFare: baseFare,
        distanceFare: distanceFare,
        surgeAmount: surgeAmount,
        totalFare: totalFare,
        commissionAmount: commissionAmount,
        partnerPayout: totalFare - commissionAmount,
        etaMinutes: eta.etaMinutes,
        currency: 'INR'
      };
    }
  };

  /* 3. Live GPS & Geo-Tagging */
  var _watchId = null;
  var _lastPosition = null;

  var gps = {
    watchLocation: function (onUpdate, onError) {
      if (!global.navigator || !global.navigator.geolocation) {
        if (onError) onError(new Error('Geolocation unavailable'));
        return null;
      }
      _watchId = global.navigator.geolocation.watchPosition(
        function (pos) {
          _lastPosition = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp
          };
          if (onUpdate) onUpdate(_lastPosition);
        },
        function (err) {
          if (onError) onError(err);
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
      );
      return _watchId;
    },
    stopWatching: function () {
      if (_watchId !== null && global.navigator && global.navigator.geolocation) {
        global.navigator.geolocation.clearWatch(_watchId);
        _watchId = null;
      }
    },
    getLastPosition: function () {
      return _lastPosition;
    },
    calculateDistanceKm: function (lat1, lon1, lat2, lon2) {
      var R = 6371;
      var dLat = toRad(lat2 - lat1);
      var dLon = toRad(lon2 - lon1);
      var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
    },
    geoTagPayload: function (payload) {
      var p = Object.assign({}, payload || {});
      if (_lastPosition) {
        p.geo = _lastPosition;
      }
      p.taggedAt = new Date().toISOString();
      return p;
    }
  };

  /* 4. Razorpay & UPI Payment Gateway Helpers */
  var payments = {
    launchRazorpayCheckout: function (opts, onSuccess, onFailure) {
      var cfg = getConfig();
      var key = (opts && opts.key) || cfg.razorpayKeyId || '';
      if (!key) {
        if (onFailure) onFailure(new Error('Missing Razorpay key in VEGA_CONFIG'));
        return;
      }
      if (!global.Razorpay) {
        if (onFailure) onFailure(new Error('Razorpay SDK not loaded'));
        return;
      }
      var rzp = new global.Razorpay(Object.assign({
        key: key,
        currency: 'INR',
        name: BRAND + ' — ' + COMPANY,
        handler: function (res) { if (onSuccess) onSuccess(res); }
      }, opts || {}));
      rzp.on('payment.failed', function (err) { if (onFailure) onFailure(err); });
      rzp.open();
    },
    generateUpiDeepLink: function (opts) {
      var cfg = getConfig();
      var o = opts || {};
      var vpa = o.vpa || cfg.upiVpa || '';
      var amount = Number(o.amount || 0).toFixed(2);
      var note = encodeURIComponent(o.note || BRAND + ' Order');
      var name = encodeURIComponent(o.payeeName || COMPANY);
      return 'upi://pay?pa=' + encodeURIComponent(vpa) + '&pn=' + name + '&am=' + amount + '&cu=INR&tn=' + note;
    },
    logPaymentVerification: function (tx) {
      return Object.assign({ verifiedAt: new Date().toISOString(), brand: BRAND }, tx || {});
    }
  };

  /* 5. Voice Recognition & Synthesis (Telugu / English) */
  var voice = {
    supportedLanguages: ['te-IN', 'en-IN'],
    speak: function (text, lang) {
      if (!global.speechSynthesis) return false;
      var utter = new global.SpeechSynthesisUtterance(String(text || ''));
      utter.lang = lang || 'en-IN';
      global.speechSynthesis.speak(utter);
      return true;
    },
    startRecognition: function (lang, onResult, onError) {
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) {
        if (onError) onError(new Error('SpeechRecognition unsupported'));
        return null;
      }
      var rec = new SR();
      rec.lang = lang || 'en-IN';
      rec.interimResults = false;
      rec.onresult = function (e) {
        var transcript = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
        if (onResult) onResult({ transcript: transcript, parsed: ai.parseIntent(transcript) });
      };
      rec.onerror = function (e) { if (onError) onError(e); };
      rec.start();
      return rec;
    }
  };

  /* 6. Cross-Portal RTDB Health & Sync Utilities */
  var health = {
    checkRtdbHealth: function () {
      var dbUrl = (getConfig().firebaseDatabaseURL || '').replace(/\/$/, '');
      if (!dbUrl) return Promise.resolve({ ok: false, reason: 'firebaseDatabaseURL missing in VEGA_CONFIG' });
      var t0 = Date.now();
      return fetch(dbUrl + '/.info/connected.json')
        .then(function (r) { return { ok: r.ok, status: r.status, latencyMs: Date.now() - t0 }; })
        .catch(function (err) { return { ok: false, error: err.message }; });
    },
    checkOtpGatewayHealth: function () {
      var otpUrl = getConfig().otpGatewayUrl || '';
      if (!otpUrl) return Promise.resolve({ ok: false, reason: 'otpGatewayUrl missing in VEGA_CONFIG' });
      return fetch(otpUrl, { method: 'HEAD' })
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function (err) { return { ok: false, error: err.message }; });
    },
    syncPortalEvent: function (portal, eventName, payload) {
      var dbUrl = (getConfig().firebaseDatabaseURL || '').replace(/\/$/, '');
      var record = {
        portal: portal || 'unknown',
        event: eventName || 'heartbeat',
        payload: payload || {},
        updatedAt: new Date().toISOString()
      };
      if (!dbUrl) return Promise.resolve({ synced: false, localRecord: record });
      return fetch(dbUrl + '/portal_sync/' + encodeURIComponent(record.portal) + '.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      }).then(function (r) { return { synced: r.ok, status: r.status, record: record }; })
        .catch(function (err) { return { synced: false, error: err.message }; });
    },
    runFullHealthCheck: function () {
      return Promise.all([health.checkRtdbHealth(), health.checkOtpGatewayHealth()])
        .then(function (res) {
          return {
            brand: BRAND,
            company: COMPANY,
            version: VERSION,
            rtdb: res[0],
            otpGateway: res[1],
            checkedAt: new Date().toISOString()
          };
        });
    }
  };

  global.VegaCoreEngine = {
    version: VERSION,
    brand: BRAND,
    company: COMPANY,
    getConfig: getConfig,
    ai: ai,
    matrix: matrix,
    gps: gps,
    payments: payments,
    voice: voice,
    health: health
  };
})(typeof window !== 'undefined' ? window : this);
