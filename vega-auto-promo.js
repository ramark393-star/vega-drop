(function (global) {
  'use strict';

  var RTDB_BASE = ((typeof window !== 'undefined' && ((window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || window.FIREBASE_RTDB_URL)) || 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  var ALLOWED_CHANNELS = ['VEGA_APP', 'ONDC'];

  function normalizeChannel(ch) {
    var val = String(ch || 'VEGA_APP').trim().toUpperCase();
    return ALLOWED_CHANNELS.indexOf(val) !== -1 ? val : 'VEGA_APP';
  }

  async function rtdbRequest(path, method, body) {
    var opts = { method: method || 'GET' };
    if (body !== undefined) {
      opts.headers = { 'Content-Type': 'application/json' };
      opts.body = JSON.stringify(body);
    }
    var res = await fetch(RTDB_BASE + path, opts);
    if (!res.ok) throw new Error('RTDB error: ' + res.status);
    return res.json();
  }

  async function listPromos(channelFilter) {
    var data = await rtdbRequest('/autoPromos.json', 'GET').catch(function () { return null; });
    if (!data || typeof data !== 'object') return [];
    var chFilter = channelFilter ? normalizeChannel(channelFilter) : null;
    return Object.keys(data).map(function (id) {
      return Object.assign({ id: id }, data[id]);
    }).filter(function (item) {
      if (!chFilter) return true;
      return normalizeChannel(item.channel) === chFilter;
    });
  }

  async function createPromo(payload) {
    var p = payload || {};
    var id = 'PROMO_' + Date.now();
    var promo = {
      id: id,
      title: String(p.title || 'Vega Drop Flash Offer').trim(),
      code: String(p.code || ('VEGA' + String(Date.now()).slice(-4))).trim().toUpperCase(),
      channel: normalizeChannel(p.channel),
      discountPct: Math.min(80, Math.max(0, Number(p.discountPct) || 10)),
      maxDiscountInr: Math.max(0, Number(p.maxDiscountInr) || 75),
      minOrderInr: Math.max(0, Number(p.minOrderInr) || 149),
      zone: String(p.zone || 'Vijayawada').trim(),
      budgetInr: Math.max(0, Number(p.budgetInr) || 1000),
      active: p.active !== false,
      impressions: 0,
      redemptions: 0,
      createdAt: Date.now()
    };
    await rtdbRequest('/autoPromos/' + encodeURIComponent(id) + '.json', 'PUT', promo);
    return promo;
  }

  async function togglePromo(id, active) {
    if (!id) throw new Error('Promo id required');
    return rtdbRequest('/autoPromos/' + encodeURIComponent(id) + '.json', 'PATCH', {
      active: !!active,
      updatedAt: Date.now()
    });
  }

  async function evaluateBestPromo(orderAmount, channel) {
    var amt = Number(orderAmount) || 0;
    var ch = normalizeChannel(channel);
    var promos = await listPromos(ch);
    var best = null;
    var bestSaving = 0;

    promos.forEach(function (promo) {
      if (!promo.active) return;
      if (amt < (Number(promo.minOrderInr) || 0)) return;
      var raw = (amt * (Number(promo.discountPct) || 0)) / 100;
      var saving = Math.min(raw, Number(promo.maxDiscountInr) || raw);
      if (saving > bestSaving) {
        bestSaving = Math.round(saving * 100) / 100;
        best = promo;
      }
    });

    return {
      channel: ch,
      orderAmount: amt,
      promo: best,
      discountInr: bestSaving,
      finalAmount: Math.max(0, Math.round((amt - bestSaving) * 100) / 100)
    };
  }

  async function recordMetric(id, field) {
    if (!id) return null;
    var cur = await rtdbRequest('/autoPromos/' + encodeURIComponent(id) + '.json', 'GET').catch(function () { return null; });
    if (!cur) return null;
    var patch = {};
    patch[field] = (Number(cur[field]) || 0) + 1;
    patch.updatedAt = Date.now();
    return rtdbRequest('/autoPromos/' + encodeURIComponent(id) + '.json', 'PATCH', patch);
  }

  global.VegaAutoPromo = {
    RTDB_BASE: RTDB_BASE,
    ALLOWED_CHANNELS: ALLOWED_CHANNELS,
    listPromos: listPromos,
    createPromo: createPromo,
    togglePromo: togglePromo,
    evaluateBestPromo: evaluateBestPromo,
    recordImpression: function (id) { return recordMetric(id, 'impressions'); },
    recordRedemption: function (id) { return recordMetric(id, 'redemptions'); }
  };
})(window);
