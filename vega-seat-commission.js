(function (global) {
  'use strict';

  var RTDB_BASE = ((typeof window !== 'undefined' && ((window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || window.FIREBASE_RTDB_URL)) || 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  var ALLOWED_CHANNELS = ['VEGA_APP', 'ONDC'];

  var DEFAULT_CONFIG = {
    vegaAppPlatformFeePct: 12,
    ondcNetworkFeePct: 3,
    riderDeliverySharePct: 85,
    seatMonthlyFeeInr: 299,
    minWalletBalanceInr: 50
  };

  function normalizePhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return '91' + digits;
    if (digits.length === 12 && digits.indexOf('91') === 0) return digits;
    return digits;
  }

  function normalizeChannel(channel) {
    var ch = String(channel || 'VEGA_APP').trim().toUpperCase();
    return ALLOWED_CHANNELS.indexOf(ch) !== -1 ? ch : 'VEGA_APP';
  }

  async function rtdbGet(path) {
    var res = await fetch(RTDB_BASE + path);
    if (!res.ok) throw new Error('RTDB GET failed: ' + res.status);
    return res.json();
  }

  async function rtdbPatch(path, payload) {
    var res = await fetch(RTDB_BASE + path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('RTDB PATCH failed: ' + res.status);
    return res.json();
  }

  async function getCommissionConfig() {
    try {
      var pilot = await rtdbGet('/pilotState.json');
      var remote = (pilot && pilot.commissionConfig) || {};
      return Object.assign({}, DEFAULT_CONFIG, remote);
    } catch (e) {
      return Object.assign({}, DEFAULT_CONFIG);
    }
  }

  function calculateSplit(orderAmount, deliveryFee, channel, config) {
    var cfg = Object.assign({}, DEFAULT_CONFIG, config || {});
    var ch = normalizeChannel(channel);
    var amt = Math.max(0, Number(orderAmount) || 0);
    var del = Math.max(0, Number(deliveryFee) || 0);

    var platformFee = ch === 'ONDC'
      ? Math.round((amt * (cfg.ondcNetworkFeePct / 100)) * 100) / 100
      : Math.round((amt * (cfg.vegaAppPlatformFeePct / 100)) * 100) / 100;

    var riderShare = Math.round((del * (cfg.riderDeliverySharePct / 100)) * 100) / 100;
    var deliveryPlatformCut = Math.round((del - riderShare) * 100) / 100;
    var shopShare = Math.max(0, Math.round((amt - platformFee) * 100) / 100);

    return {
      channel: ch,
      orderAmount: amt,
      deliveryFee: del,
      platformFee: platformFee,
      deliveryPlatformCut: deliveryPlatformCut,
      riderShare: riderShare,
      shopShare: shopShare,
      totalCollected: Math.round((amt + del) * 100) / 100
    };
  }

  async function getSeatStatus(phone) {
    var key = normalizePhone(phone);
    if (!key) return { active: false, plan: 'NONE', balance: 0 };
    var [seat, wallet] = await Promise.all([
      rtdbGet('/seats/' + encodeURIComponent(key) + '.json').catch(function () { return null; }),
      rtdbGet('/wallets/' + encodeURIComponent(key) + '.json').catch(function () { return null; })
    ]);
    var now = Date.now();
    var active = !!(seat && seat.active && (!seat.expiresAt || Number(seat.expiresAt) > now));
    return {
      phone: key,
      active: active,
      plan: (seat && seat.plan) || 'STANDARD',
      expiresAt: (seat && seat.expiresAt) || null,
      balance: Number((wallet && wallet.balance) || 0)
    };
  }

  async function activateSeat(phone, planId, durationDays) {
    var key = normalizePhone(phone);
    if (!key) throw new Error('Valid phone required');
    var days = Number(durationDays) || 30;
    var expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;
    var seatData = {
      phone: key,
      active: true,
      plan: String(planId || 'PRO_SEAT').toUpperCase(),
      activatedAt: Date.now(),
      expiresAt: expiresAt
    };
    await rtdbPatch('/seats/' + encodeURIComponent(key) + '.json', seatData);
    return seatData;
  }

  async function settleCommission(orderId, split, riderPhone, shopPhone) {
    if (!orderId) throw new Error('orderId required');
    var entry = Object.assign({}, split, {
      orderId: String(orderId),
      riderPhone: normalizePhone(riderPhone),
      shopPhone: normalizePhone(shopPhone),
      settledAt: Date.now()
    });
    await rtdbPatch('/commissionLedger/' + encodeURIComponent(orderId) + '.json', entry);

    if (entry.riderPhone && entry.riderShare > 0) {
      var rWallet = (await rtdbGet('/wallets/' + encodeURIComponent(entry.riderPhone) + '.json').catch(function () { return {}; })) || {};
      var rBal = Number(rWallet.balance || 0) + entry.riderShare;
      await rtdbPatch('/wallets/' + encodeURIComponent(entry.riderPhone) + '.json', {
        balance: Math.round(rBal * 100) / 100,
        updatedAt: Date.now()
      });
    }
    if (entry.shopPhone && entry.shopShare > 0) {
      var sWallet = (await rtdbGet('/wallets/' + encodeURIComponent(entry.shopPhone) + '.json').catch(function () { return {}; })) || {};
      var sBal = Number(sWallet.balance || 0) + entry.shopShare;
      await rtdbPatch('/wallets/' + encodeURIComponent(entry.shopPhone) + '.json', {
        balance: Math.round(sBal * 100) / 100,
        updatedAt: Date.now()
      });
    }
    return entry;
  }

  global.VegaSeatCommission = {
    RTDB_BASE: RTDB_BASE,
    ALLOWED_CHANNELS: ALLOWED_CHANNELS,
    getCommissionConfig: getCommissionConfig,
    calculateSplit: calculateSplit,
    getSeatStatus: getSeatStatus,
    activateSeat: activateSeat,
    settleCommission: settleCommission
  };
})(window);
