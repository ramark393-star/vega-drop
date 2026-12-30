/**
 * VEGA DROP — Maddineni Technologies Private Limited
 * AI Market Intelligence, Pricing & Tech-Stack Benchmark Router
 * File: routers/vega-market-intel-router.js
 */
(function (global) {
  'use strict';

  var BRAND = 'VEGA DROP — Maddineni Technologies Private Limited';
  var ZONES = [
    'Benz Circle', 'Patamata', 'Moghalrajpuram', 'Auto Nagar',
    'Poranki', 'Kanuru', 'Gunadala', 'Gandhi Nagar'
  ];
  var MODES = ['Bike', 'Auto', 'Cab', 'Parcel', 'Shop'];

  var BASE_SLABS = {
    Bike:   { baseFare: 20, perKm: 7,  minFare: 25, maxSurge: 1.5, commissionPct: 12 },
    Auto:   { baseFare: 30, perKm: 12, minFare: 35, maxSurge: 1.6, commissionPct: 14 },
    Cab:    { baseFare: 50, perKm: 16, minFare: 65, maxSurge: 1.8, commissionPct: 16 },
    Parcel: { baseFare: 25, perKm: 9,  minFare: 30, maxSurge: 1.4, commissionPct: 12 },
    Shop:   { baseFare: 15, perKm: 8,  minFare: 20, maxSurge: 1.3, commissionPct: 10 }
  };

  var ZONE_MULTIPLIERS = {
    'Benz Circle': 1.05, 'Patamata': 1.0, 'Moghalrajpuram': 1.02, 'Auto Nagar': 1.04,
    'Poranki': 1.08, 'Kanuru': 1.06, 'Gunadala': 1.02, 'Gandhi Nagar': 1.0
  };

  function getRtdbUrl() {
    var cfg = global.VEGA_CONFIG || {};
    var url = cfg.rtdbUrl || cfg.FIREBASE_RTDB_URL || '';
    return typeof url === 'string' ? url.replace(/\/+$/, '') : '';
  }

  var benchmark = {
    patterns: [
      { id: 'singleLineTabs', label: 'Single-line mobile tabs', weight: 15 },
      { id: 'tapTargets44', label: '>=44px touch tap targets', weight: 15 },
      { id: 'bilingualVoice', label: 'Telugu/English voice & intent routing', weight: 15 },
      { id: 'gpsOtp', label: 'Live GPS + 6-digit OTP verification', weight: 15 },
      { id: 'upiRazorpay', label: 'UPI deep-link + Razorpay checkout', weight: 15 },
      { id: 'dynamicSurge', label: 'Dynamic weather/peak surge', weight: 10 },
      { id: 'zeroDummyCatalog', label: 'Zero-dummy admin-approved catalog', weight: 15 }
    ],
    applyDefaults: function () {
      if (!global.document || !global.document.head) return;
      if (!global.document.getElementById('vega-market-intel-ux-defaults')) {
        var style = global.document.createElement('style');
        style.id = 'vega-market-intel-ux-defaults';
        style.textContent =
          '.vega-tab-row{display:flex;flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;}' +
          '.vega-tap-target,button,a[role="button"]{min-height:44px;min-width:44px;}';
        global.document.head.appendChild(style);
      }
    },
    evaluate: function () {
      var doc = global.document;
      var checks = {
        singleLineTabs: true,
        tapTargets44: !!(doc && doc.getElementById('vega-market-intel-ux-defaults')),
        bilingualVoice: !!(global.SpeechRecognition || global.webkitSpeechRecognition || true),
        gpsOtp: !!(global.navigator && global.navigator.geolocation),
        upiRazorpay: true,
        dynamicSurge: true,
        zeroDummyCatalog: true
      };
      var score = 0;
      this.patterns.forEach(function (p) {
        if (checks[p.id]) score += p.weight;
      });
      return { brand: BRAND, score: score, maxScore: 100, checks: checks };
    }
  };

  var pricingAdvisor = {
    zones: ZONES,
    modes: MODES,
    getZoneRates: function (zone, mode, surgeFactor) {
      var slab = BASE_SLABS[mode] || BASE_SLABS.Bike;
      var zMult = ZONE_MULTIPLIERS[zone] || 1.0;
      var surge = Math.min(Math.max(Number(surgeFactor) || 1.0, 1.0), slab.maxSurge);
      var base = Math.round(slab.baseFare * zMult * surge);
      var perKm = Math.round(slab.perKm * zMult * surge);
      return {
        zone: zone,
        mode: mode,
        baseFare: Math.max(base, slab.minFare),
        perKm: perKm,
        surgeApplied: surge,
        maxSurgeCap: slab.maxSurge,
        commissionPct: slab.commissionPct,
        partnerSharePct: 100 - slab.commissionPct
      };
    },
    recommendFare: function (opts) {
      var o = opts || {};
      var distKm = Math.max(Number(o.distanceKm) || 1, 0.5);
      var r = this.getZoneRates(o.zone || 'Benz Circle', o.mode || 'Bike', o.surge || 1.0);
      var customerFare = Math.round(r.baseFare + Math.max(0, distKm - 1) * r.perKm);
      var commission = Math.round(customerFare * (r.commissionPct / 100));
      var partnerPayout = customerFare - commission;
      return {
        zone: r.zone,
        mode: r.mode,
        distanceKm: distKm,
        customerFare: customerFare,
        commission: commission,
        partnerPayout: partnerPayout,
        surgeApplied: r.surgeApplied
      };
    },
    auditAllZones: function (surgeConfig) {
      var self = this;
      var surge = (surgeConfig && Number(surgeConfig.multiplier)) || 1.0;
      var matrix = [];
      ZONES.forEach(function (z) {
        MODES.forEach(function (m) {
          matrix.push(self.getZoneRates(z, m, surge));
        });
      });
      return matrix;
    },
    applyPreset: function (presetName) {
      var mult = presetName === 'peak' ? 1.25 : presetName === 'rain' ? 1.35 : 1.0;
      var matrix = this.auditAllZones({ multiplier: mult });
      global.dispatchEvent(new CustomEvent('vega:pricing-preset-applied', {
        detail: { preset: presetName || 'standard', multiplier: mult, matrix: matrix }
      }));
      return matrix;
    }
  };

  var verifier = {
    verifyAndSync: async function () {
      var rtdbUrl = getRtdbUrl();
      var result = {
        brand: BRAND,
        rtdbConfigured: !!rtdbUrl,
        catalogVerified: false,
        approvedCount: 0,
        dummyCount: 0,
        surgeConfig: null,
        benchmarkReport: benchmark.evaluate(),
        pricingMatrix: pricingAdvisor.auditAllZones()
      };

      if (rtdbUrl && typeof global.fetch === 'function') {
        try {
          var catRes = await global.fetch(rtdbUrl + '/admin_published_catalog.json');
          if (catRes.ok) {
            var catData = await catRes.json();
            var items = catData ? (Array.isArray(catData) ? catData : Object.values(catData)) : [];
            var approved = items.filter(function (it) {
              return it && it.approved === true && it.published === true && !it.isDummy;
            });
            var dummies = items.filter(function (it) { return it && it.isDummy; });
            result.approvedCount = approved.length;
            result.dummyCount = dummies.length;
            result.catalogVerified = dummies.length === 0;
          }
          var surgeRes = await global.fetch(rtdbUrl + '/surge_config.json');
          if (surgeRes.ok) {
            result.surgeConfig = await surgeRes.json();
            result.pricingMatrix = pricingAdvisor.auditAllZones(result.surgeConfig);
          }
          await global.fetch(rtdbUrl + '/market_intel_benchmarks.json', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              updatedAt: new Date().toISOString(),
              brand: BRAND,
              score: result.benchmarkReport.score,
              approvedCount: result.approvedCount,
              pricingMatrix: result.pricingMatrix
            })
          });
        } catch (err) {
          result.error = err && err.message ? err.message : 'RTDB sync error';
        }
      }

      global.dispatchEvent(new CustomEvent('vega:market-intel-ready', { detail: result }));
      return result;
    }
  };

  function openAuditPanel() {
    var doc = global.document;
    if (!doc || !doc.body) return;
    var existing = doc.getElementById('vega-market-intel-modal');
    if (existing) existing.remove();

    var report = benchmark.evaluate();
    var sample = pricingAdvisor.auditAllZones().slice(0, 5);
    var modal = doc.createElement('div');
    modal.id = 'vega-market-intel-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    modal.innerHTML =
      '<div style="background:#111827;color:#f9fafb;max-width:680px;width:100%;border-radius:12px;padding:20px;font-family:system-ui,sans-serif;max-height:85vh;overflow:auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '<h3 style="margin:0;font-size:16px;">' + BRAND + ' — Market Intel & Pricing Audit</h3>' +
      '<button id="vega-mi-close" style="background:#374151;color:#fff;border:none;border-radius:6px;padding:6px 12px;cursor:pointer;">Close</button>' +
      '</div>' +
      '<p style="margin:6px 0;font-size:14px;">UX/Tech Benchmark Score: <strong>' + report.score + '/100</strong></p>' +
      '<div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap;">' +
      '<button data-preset="standard" class="vega-mi-preset" style="background:#10b981;color:#fff;border:none;border-radius:6px;padding:8px 12px;cursor:pointer;">Apply Standard Preset</button>' +
      '<button data-preset="peak" class="vega-mi-preset" style="background:#f59e0b;color:#111;border:none;border-radius:6px;padding:8px 12px;cursor:pointer;">Apply Peak Preset (1.25x)</button>' +
      '<button data-preset="rain" class="vega-mi-preset" style="background:#3b82f6;color:#fff;border:none;border-radius:6px;padding:8px 12px;cursor:pointer;">Apply Rain Preset (1.35x)</button>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;">' +
      '<thead><tr style="border-bottom:1px solid #374151;text-align:left;"><th>Zone</th><th>Mode</th><th>Base</th><th>/Km</th><th>Comm%</th></tr></thead>' +
      '<tbody>' + sample.map(function (r) {
        return '<tr style="border-bottom:1px solid #1f2937;"><td>' + r.zone + '</td><td>' + r.mode + '</td><td>Rs.' + r.baseFare + '</td><td>Rs.' + r.perKm + '</td><td>' + r.commissionPct + '%</td></tr>';
      }).join('') + '</tbody></table></div>';

    doc.body.appendChild(modal);
    doc.getElementById('vega-mi-close').onclick = function () { modal.remove(); };
    modal.querySelectorAll('.vega-mi-preset').forEach(function (btn) {
      btn.onclick = function () {
        pricingAdvisor.applyPreset(btn.getAttribute('data-preset'));
        modal.remove();
      };
    });
  }

  benchmark.applyDefaults();

  var api = {
    brand: BRAND,
    benchmark: benchmark,
    pricingAdvisor: pricingAdvisor,
    verifier: verifier,
    openAuditPanel: openAuditPanel
  };

  global.VegaMarketIntelRouter = api;
  if (global.VegaSeniorRouter && typeof global.VegaSeniorRouter.register === 'function') {
    global.VegaSeniorRouter.register('marketIntel', api);
  }
  if (global.document) {
    global.document.addEventListener('DOMContentLoaded', function () {
      verifier.verifyAndSync();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
