/* Vega Drop Core v2026.21 — Made in India, Andhra Pradesh | Hyperlocal Logistics, Grocery, Wallet & Live RTDB Engine */
(function (global) {
  'use strict';

  const RTDB_URL = 'https://vega-drop-e5448-default-rtdb.firebaseio.com/pilotState.json';
  const RTDB_BASE = 'https://vega-drop-e5448-default-rtdb.firebaseio.com/pilotState';
  const STORAGE_KEY = 'vega_drop_pilot_state_v1';
  const SCHEMA_KEY = 'vega_drop_schema_ver';
  const VEGA_SCHEMA_VERSION = '2026.21';
  const SESSION_PREFIX = 'vega_active_session_';

  function purgeStaleStorage() {
    try {
      const cur = localStorage.getItem(SCHEMA_KEY);
      if (cur !== VEGA_SCHEMA_VERSION) {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (k.startsWith(SESSION_PREFIX) || k === STORAGE_KEY) continue;
          if (k.startsWith('vega') || k.startsWith('vd_') || k.startsWith('pilot')) keys.push(k);
        }
        keys.forEach((k) => { try { localStorage.removeItem(k); } catch (_) {} });
        localStorage.setItem(SCHEMA_KEY, VEGA_SCHEMA_VERSION);
      }
    } catch (_) {}
  }
  purgeStaleStorage();

  function defaultGroceryCatalog() {
    return [
      { id: 'GRC-101', name: 'Sona Masoori Rice (5kg)', category: 'Grocery', price: 295, mrp: 340, unit: '5 kg', stock: 50, shopId: 'VD-SHP-GROCERY', emoji: '🌾' },
      { id: 'GRC-102', name: 'Sunflower Cooking Oil (1L)', category: 'Grocery', price: 138, mrp: 165, unit: '1 L', stock: 80, shopId: 'VD-SHP-GROCERY', emoji: '🌻' },
      { id: 'GRC-103', name: 'Farm Fresh Tomatoes (1kg)', category: 'Vegetables', price: 36, mrp: 50, unit: '1 kg', stock: 100, shopId: 'VD-SHP-GROCERY', emoji: '🍅' },
      { id: 'GRC-104', name: 'Red Onions (1kg)', category: 'Vegetables', price: 32, mrp: 45, unit: '1 kg', stock: 100, shopId: 'VD-SHP-GROCERY', emoji: '🧅' },
      { id: 'GRC-105', name: 'Toor Dal Premium (1kg)', category: 'Grocery', price: 158, mrp: 185, unit: '1 kg', stock: 60, shopId: 'VD-SHP-GROCERY', emoji: '🍲' },
      { id: 'GRC-106', name: 'Full Cream Fresh Milk (500ml)', category: 'Dairy', price: 32, mrp: 34, unit: '500 ml', stock: 90, shopId: 'VD-SHP-GROCERY', emoji: '🥛' },
      { id: 'GRC-107', name: 'Farm Eggs Pack (12 pcs)', category: 'Dairy', price: 84, mrp: 96, unit: '12 pcs', stock: 45, shopId: 'VD-SHP-GROCERY', emoji: '🥚' },
      { id: 'GRC-108', name: 'Chakki Fresh Atta (5kg)', category: 'Grocery', price: 225, mrp: 260, unit: '5 kg', stock: 40, shopId: 'VD-SHP-GROCERY', emoji: '🫓' }
    ];
  }

  function defaultState() {
    return {
      customers: [],
      shops: [],
      riders: [],
      products: defaultGroceryCatalog(),
      orders: [],
      rides: [],
      tickets: [],
      payoutRequests: [],
      wallets: {},
      companyLedger: { balance: 0, entries: [] },
      settings: {
        companyUpiId: 'vegadrop@upi',
        companyName: 'VegaDrop Logistics',
        baseDeliveryFee: 25,
        perKmRate: 8,
        platformCommissionPct: 10,
        riderSharePct: 85,
        maxRiderCodLimit: 2500,
        razorpayKeyId: '',
        phonepeMerchantId: ''
      },
      updatedAt: new Date().toISOString()
    };
  }

  function toArr(val) {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object') return Object.values(val);
    return [];
  }

  function normalizeState(raw) {
    const base = defaultState();
    const s = raw && typeof raw === 'object' ? raw : {};
    const prods = toArr(s.products);
    return {
      customers: toArr(s.customers),
      shops: toArr(s.shops),
      riders: toArr(s.riders),
      products: prods.length ? prods : base.products,
      orders: toArr(s.orders),
      rides: toArr(s.rides),
      tickets: toArr(s.tickets),
      payoutRequests: toArr(s.payoutRequests),
      wallets: s.wallets && typeof s.wallets === 'object' ? s.wallets : base.wallets,
      companyLedger: s.companyLedger && typeof s.companyLedger === 'object'
        ? { balance: Number(s.companyLedger.balance || 0), entries: toArr(s.companyLedger.entries) }
        : base.companyLedger,
      settings: s.settings && typeof s.settings === 'object'
        ? Object.assign({}, base.settings, s.settings)
        : base.settings,
      updatedAt: s.updatedAt || new Date().toISOString()
    };
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return normalizeState(raw ? JSON.parse(raw) : defaultState());
    } catch (_) {
      return defaultState();
    }
  }

  let _pushTimer = null;
  function pushToRtdb(normState) {
    clearTimeout(_pushTimer);
    _pushTimer = setTimeout(() => {
      fetch(RTDB_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normState)
      }).catch(() => {});
    }, 250);
  }

  async function pullFromRtdb() {
    try {
      const res = await fetch(RTDB_URL + '?t=' + Date.now());
      if (!res.ok) return getState();
      const data = await res.json();
      if (!data) {
        const init = getState();
        pushToRtdb(init);
        return init;
      }
      const norm = normalizeState(data);
      const local = getState();
      if (!local.updatedAt || new Date(norm.updatedAt) >= new Date(local.updatedAt)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
        window.dispatchEvent(new CustomEvent('vega:state', { detail: norm }));
        return norm;
      }
      return local;
    } catch (_) {
      return getState();
    }
  }

  function startLiveSync(intervalMs) {
    pullFromRtdb();
    return setInterval(pullFromRtdb, intervalMs || 4000);
  }

  function saveState(nextState, skipRemote) {
    const norm = normalizeState(nextState);
    norm.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
    } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent('vega:state', { detail: norm }));
    } catch (_) {}
    if (!skipRemote) {
      pushToRtdb(norm);
    }
    return norm;
  }

  function updateState(mutator) {
    const cur = getState();
    const res = mutator(cur) || cur;
    return saveState(res);
  }

  function getSession(role) {
    try {
      const raw = localStorage.getItem(SESSION_PREFIX + String(role || '').toLowerCase());
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setSession(role, userObj) {
    try {
      const r = String(role || '').toLowerCase();
      const obj = Object.assign({}, userObj || {}, {
        role: r,
        vegaId: (userObj && userObj.vegaId) || makeVegaId(r, (userObj && (userObj.phone || userObj.id)) || ''),
        loggedInAt: (userObj && userObj.loggedInAt) || new Date().toISOString()
      });
      localStorage.setItem(SESSION_PREFIX + r, JSON.stringify(obj));
      return obj;
    } catch (_) {
      return userObj;
    }
  }

  function clearSession(role) {
    try {
      localStorage.removeItem(SESSION_PREFIX + String(role || '').toLowerCase());
    } catch (_) {}
  }

  function makeVegaId(role, seed) {
    const prefix = { customer: 'VD-CST', shop: 'VD-SHP', rider: 'VD-RDR', support: 'VD-SUP', admin: 'VD-ADM' }[String(role || '').toLowerCase()] || 'VD-USR';
    const clean = String(seed || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
    return prefix + '-' + (clean || Math.random().toString(36).slice(2, 8).toUpperCase());
  }

  function makeOtp4() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function calcDeliveryFee(km, state) {
    const s = normalizeState(state || getState());
    const d = Math.max(1, Number(km || 2));
    const base = Number(s.settings.baseDeliveryFee || 25);
    const rate = Number(s.settings.perKmRate || 8);
    if (d <= 2) return base;
    return Math.round(base + (d - 2) * rate);
  }

  function getWalletKey(role, id) {
    return String(role || 'user').toLowerCase().trim() + ':' + String(id || 'unknown').trim();
  }

  function getWallet(state, role, id) {
    const s = normalizeState(state || getState());
    const key = getWalletKey(role, id);
    const w = s.wallets[key];
    if (!w || typeof w !== 'object') {
      return { key, role: String(role || '').toLowerCase(), id: String(id || ''), name: '', balance: 0, codHolding: 0, ledger: [] };
    }
    return {
      key,
      role: w.role || String(role || '').toLowerCase(),
      id: w.id || String(id || ''),
      name: w.name || '',
      balance: Number(Number(w.balance || 0).toFixed(2)),
      codHolding: Number(Number(w.codHolding || 0).toFixed(2)),
      ledger: Array.isArray(w.ledger) ? w.ledger : []
    };
  }

  function applyWalletTx(state, tx) {
    const s = normalizeState(state || getState());
    const role = String(tx.role || 'customer').toLowerCase().trim();
    const id = String(tx.id || '').trim();
    if (!id) return s;
    const key = getWalletKey(role, id);
    const existing = getWallet(s, role, id);
    const amt = Number(tx.amount || 0);
    const codDelta = Number(tx.codDelta || 0);
    const nextBal = Number((existing.balance + amt).toFixed(2));
    const nextCod = Math.max(0, Number((existing.codHolding + codDelta).toFixed(2)));
    const entry = {
      id: 'TX-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      ts: new Date().toISOString(),
      type: tx.type || (amt >= 0 ? 'CREDIT' : 'DEBIT'),
      amount: Number(amt.toFixed(2)),
      balanceAfter: nextBal,
      reason: String(tx.reason || 'Wallet Transaction'),
      refId: String(tx.refId || ''),
      actor: String(tx.actor || 'System')
    };
    const ledger = [entry].concat(existing.ledger).slice(0, 150);
    s.wallets[key] = {
      role,
      id,
      name: tx.name || existing.name || id,
      balance: nextBal,
      codHolding: nextCod,
      ledger
    };
    return s;
  }

  function creditCompanyLedger(state, entry) {
    const s = normalizeState(state || getState());
    const amt = Number(entry.amount || 0);
    s.companyLedger.balance = Number((Number(s.companyLedger.balance || 0) + amt).toFixed(2));
    const item = {
      id: 'CL-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      ts: new Date().toISOString(),
      amount: Number(amt.toFixed(2)),
      balanceAfter: s.companyLedger.balance,
      source: String(entry.source || 'ORDER_COMMISSION'),
      orderId: String(entry.orderId || ''),
      note: String(entry.note || '')
    };
    s.companyLedger.entries = [item].concat(s.companyLedger.entries || []).slice(0, 200);
    return s;
  }

  function settleCompletedOrder(state, orderId) {
    const s = normalizeState(state || getState());
    const idx = s.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return s;
    const ord = s.orders[idx];
    if (ord.settled) return s;

    const itemTotal = Number(ord.itemTotal || 0);
    const deliveryFee = Number(ord.deliveryFee || 0);
    const grandTotal = Number(ord.total || (itemTotal + deliveryFee));
    const commPct = Number(s.settings.platformCommissionPct || 10) / 100;
    const riderSharePct = Number(s.settings.riderSharePct || 85) / 100;

    const shopCommission = Number((itemTotal * commPct).toFixed(2));
    const shopNet = Number((itemTotal - shopCommission).toFixed(2));
    const riderEarning = Number((deliveryFee * riderSharePct).toFixed(2));
    const platformDeliveryShare = Number((deliveryFee - riderEarning).toFixed(2));

    if (ord.shopId && shopNet > 0) {
      applyWalletTx(s, {
        role: 'shop',
        id: ord.shopId,
        name: ord.shopName || ord.shopId,
        amount: shopNet,
        type: 'ORDER_PAYOUT',
        reason: 'Order #' + ord.id + ' Settlement (after ' + (commPct * 100) + '% fee)',
        refId: ord.id,
        actor: 'AutoSettlement'
      });
    }

    if (ord.riderId) {
      const isCod = String(ord.paymentMethod || '').toUpperCase() === 'COD';
      applyWalletTx(s, {
        role: 'rider',
        id: ord.riderId,
        name: ord.riderName || ord.riderId,
        amount: riderEarning,
        codDelta: isCod ? grandTotal : 0,
        type: 'DELIVERY_EARNING',
        reason: 'Delivery Payout #' + ord.id + (isCod ? ' (COD Collected: ' + fmtINR(grandTotal) + ')' : ' (Prepaid)'),
        refId: ord.id,
        actor: 'AutoSettlement'
      });
    }

    const companyRevenue = Number((shopCommission + platformDeliveryShare).toFixed(2));
    if (companyRevenue > 0) {
      creditCompanyLedger(s, {
        amount: companyRevenue,
        source: 'ORDER_REVENUE',
        orderId: ord.id,
        note: 'Shop Comm: ' + fmtINR(shopCommission) + ' + Delivery Margin: ' + fmtINR(platformDeliveryShare)
      });
    }

    s.orders[idx] = Object.assign({}, ord, {
      settled: true,
      settledAt: new Date().toISOString(),
      payoutBreakdown: { shopNet, riderEarning, companyRevenue }
    });
    return s;
  }

  function buildUpiLink(state, amount, note) {
    const s = normalizeState(state || getState());
    const upi = (s.settings && s.settings.companyUpiId) || 'vegadrop@upi';
    const name = encodeURIComponent((s.settings && s.settings.companyName) || 'VegaDrop');
    const amt = Number(amount || 0).toFixed(2);
    const tn = encodeURIComponent(note || 'VegaDrop Payment');
    return 'upi://pay?pa=' + encodeURIComponent(upi) + '&pn=' + name + '&am=' + amt + '&cu=INR&tn=' + tn;
  }

  function openPaymentSheet(opts) {
    const options = opts || {};
    const amount = Number(options.amount || 0);
    const title = options.title || 'VegaDrop Secure Checkout';
    const note = options.note || 'VegaDrop Order';
    const role = options.role || 'customer';
    const userId = options.userId || '';
    const s = getState();
    const wallet = userId ? getWallet(s, role, userId) : { balance: 0 };
    const upiUri = buildUpiLink(s, amount, note);
    const qrSvg = makeQrSvg(upiUri, 190);
    const canPayWallet = userId && wallet.balance >= amount && amount > 0 && options.allowWallet !== false;

    const html = '<div style="display:flex;flex-direction:column;gap:12px;">' +
      '<div class="vd-card" style="background:#0f172a;color:#fff;text-align:center;">' +
        '<div style="font-size:12px;opacity:.8;">PAYABLE AMOUNT</div>' +
        '<div class="vd-num" style="font-size:34px;font-weight:900;margin:4px 0;">' + fmtINR(amount) + '</div>' +
        '<div style="font-size:12px;opacity:.85;">' + esc(note) + '</div>' +
      '</div>' +
      (options.allowWallet !== false && userId ? (
        '<div class="vd-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
          '<div><div style="font-weight:800;font-size:14px;">VegaDrop Wallet</div><div style="font-size:12px;color:#64748b;">Available: <strong class="vd-num">' + fmtINR(wallet.balance) + '</strong></div></div>' +
          (canPayWallet
            ? '<button type="button" class="vd-btn vd-btn-green" id="vd-pay-wallet-btn">Pay via Wallet</button>'
            : '<span class="vd-pill vd-pill-amber">Low Balance</span>') +
        '</div>'
      ) : '') +
      '<div class="vd-card" style="text-align:center;">' +
        '<div style="font-weight:800;font-size:14px;margin-bottom:8px;">Scan & Pay via Any UPI App</div>' +
        '<div style="display:flex;justify-content:center;">' + qrSvg + '</div>' +
        '<div style="font-size:11px;color:#64748b;margin-top:8px;">UPI ID: <strong>' + esc(s.settings.companyUpiId || 'vegadrop@upi') + '</strong></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
          '<a href="' + esc(upiUri) + '" class="vd-btn vd-btn-dark" style="text-decoration:none;">Open UPI App</a>' +
          '<button type="button" class="vd-btn vd-btn-green" id="vd-pay-upi-confirm">Confirm Paid ✓</button>' +
        '</div>' +
        '<input id="vd-utr-input" placeholder="Enter 12-digit UPI UTR / Ref (Optional)" style="width:100%;margin-top:8px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;">' +
      '</div>' +
      (options.allowCod ? '<button type="button" class="vd-btn vd-btn-ghost" id="vd-pay-cod-btn" style="width:100%;border:1px solid #cbd5e1;">💵 Cash on Delivery (COD)</button>' : '') +
    '</div>';

    openSheet(title, html);

    setTimeout(() => {
      const wBtn = document.getElementById('vd-pay-wallet-btn');
      if (wBtn) {
        wBtn.onclick = () => {
          closeSheet();
          if (typeof options.onSuccess === 'function') options.onSuccess({ method: 'WALLET', refId: 'WLT-' + Date.now() });
        };
      }
      const uBtn = document.getElementById('vd-pay-upi-confirm');
      if (uBtn) {
        uBtn.onclick = () => {
          const utr = (document.getElementById('vd-utr-input') || {}).value || ('UPI-' + Date.now());
          closeSheet();
          if (typeof options.onSuccess === 'function') options.onSuccess({ method: 'UPI_ONLINE', refId: utr.trim() });
        };
      }
      const cBtn = document.getElementById('vd-pay-cod-btn');
      if (cBtn) {
        cBtn.onclick = () => {
          closeSheet();
          if (typeof options.onSuccess === 'function') options.onSuccess({ method: 'COD', refId: 'COD-' + Date.now() });
        };
      }
    }, 30);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtINR(n) {
    const num = Number(n || 0);
    const abs = Math.abs(num).toFixed(2);
    return (num < 0 ? '-₹' : '₹') + abs;
  }

  function renderWalletHtml(state, role, id, heading) {
    const w = getWallet(state, role, id);
    const isNeg = w.balance < 0;
    const isRider = String(role || '').toLowerCase() === 'rider';
    const rows = w.ledger.length
      ? w.ledger.map((e) => {
          const pos = Number(e.amount) >= 0;
          const dt = e.ts ? new Date(e.ts).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '';
          return '<div class="vd-ledger-row">' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span class="vd-pill ' + (pos ? 'vd-pill-green' : 'vd-pill-red') + '">' + esc(e.type) + '</span>' +
                '<strong style="font-size:13px;">' + esc(e.reason) + '</strong>' +
              '</div>' +
              '<div style="font-size:11px;color:#64748b;margin-top:3px;">' + esc(dt) + (e.refId ? ' • Ref: ' + esc(e.refId) : '') + '</div>' +
            '</div>' +
            '<div class="vd-num ' + (pos ? 'vd-amt-pos' : 'vd-amt-neg') + '">' + (pos ? '+' : '') + fmtINR(e.amount) +
              '<div style="font-size:10px;color:#64748b;font-weight:500;">Bal: ' + fmtINR(e.balanceAfter) + '</div>' +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="vd-empty">No wallet transactions recorded yet.</div>';

    return '<div class="vd-card ' + (isNeg ? 'vd-wallet-neg' : 'vd-wallet-pos') + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div>' +
          '<div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.8;">' + esc(heading || 'VegaDrop Live Wallet') + '</div>' +
          '<div class="vd-wallet-bal vd-num" style="font-size:32px;font-weight:800;margin-top:4px;' + (isNeg ? 'color:#dc2626;' : 'color:#0f172a;') + '">' + fmtINR(w.balance) + '</div>' +
        '</div>' +
        (isNeg
          ? '<span class="vd-pill vd-pill-red">SETTLEMENT DUE</span>'
          : '<span class="vd-pill vd-pill-green">ACTIVE • SYNCED</span>') +
      '</div>' +
      (isRider ? '<div style="margin-top:10px;padding:10px 12px;background:#fef3c7;border-radius:12px;display:flex;justify-content:space-between;align-items:center;font-size:13px;"><span>💵 Cash in Hand (COD Holding)</span><strong class="vd-num" style="color:#92400e;">' + fmtINR(w.codHolding) + '</strong></div>' : '') +
      '<div style="font-size:12px;color:#64748b;margin-top:8px;">Account ID: <strong class="vd-num">' + esc(id || 'Not Signed In') + '</strong></div>' +
    '</div>' +
    '<div class="vd-card" style="margin-top:12px;">' +
      '<h3 style="margin:0 0 10px 0;font-size:15px;">Itemized Ledger History</h3>' +
      rows +
    '</div>';
  }

  const QR = (function () {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
      if (a === 0 || b === 0) return 0;
      return EXP[LOG[a] + LOG[b]];
    }

    function rsPoly(ecLen) {
      let p = [1];
      for (let i = 0; i < ecLen; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) {
          next[j] ^= p[j];
          next[j + 1] ^= gfMul(p[j], EXP[i]);
        }
        p = next;
      }
      return p;
    }

    function rsEncode(data, ecLen) {
      const gen = rsPoly(ecLen);
      const res = new Uint8Array(data.length + ecLen);
      res.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    const SPECS = [
      null,
      { ver: 1, size: 21, cap: 14, total: 16, ec: 10, blocks: 1 },
      { ver: 2, size: 25, cap: 26, total: 28, ec: 16, blocks: 1 },
      { ver: 3, size: 29, cap: 42, total: 44, ec: 26, blocks: 1 },
      { ver: 4, size: 33, cap: 62, total: 64, ec: 18, blocks: 2 },
      { ver: 5, size: 37, cap: 84, total: 86, ec: 24, blocks: 2 },
      { ver: 6, size: 41, cap: 106, total: 108, ec: 16, blocks: 4 }
    ];
    const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

    function encode(text) {
      const bytes = new TextEncoder().encode(String(text || ''));
      let spec = SPECS[6];
      for (let v = 1; v <= 6; v++) {
        if (bytes.length <= SPECS[v].cap) { spec = SPECS[v]; break; }
      }
      const dataBytes = bytes.slice(0, spec.cap);
      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };
      pushBits(0b0100, 4);
      pushBits(dataBytes.length, 8);
      for (const b of dataBytes) pushBits(b, 8);
      pushBits(0, Math.min(4, spec.total * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);
      let pad = 0xec;
      while (bits.length < spec.total * 8) {
        pushBits(pad, 8);
        pad = pad === 0xec ? 0x11 : 0xec;
      }
      const cw = new Uint8Array(spec.total);
      for (let i = 0; i < spec.total; i++) {
        let v = 0;
        for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
        cw[i] = v;
      }
      const blkLen = Math.floor(spec.total / spec.blocks);
      const dataBlocks = [];
      const ecBlocks = [];
      let off = 0;
      for (let b = 0; b < spec.blocks; b++) {
        const len = blkLen + (b >= spec.blocks - (spec.total % spec.blocks) ? 1 : 0);
        const slice = cw.slice(off, off + len);
        off += len;
        dataBlocks.push(slice);
        ecBlocks.push(rsEncode(slice, spec.ec));
      }
      const finalBytes = [];
      const maxD = Math.max(...dataBlocks.map((d) => d.length));
      for (let i = 0; i < maxD; i++) for (const d of dataBlocks) if (i < d.length) finalBytes.push(d[i]);
      for (let i = 0; i < spec.ec; i++) for (const e of ecBlocks) if (i < e.length) finalBytes.push(e[i]);

      const N = spec.size;
      const mat = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
      const res = Array.from({ length: N }, () => new Uint8Array(N));

      const setMod = (r, c, v, isRes) => {
        if (r < 0 || c < 0 || r >= N || c >= N) return;
        mat[r][c] = v ? 1 : 0;
        if (isRes) res[r][c] = 1;
      };
      const finder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) {
          for (let c = -1; c <= 7; c++) {
            const rr = r0 + r, cc = c0 + c;
            if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
            const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
            setMod(rr, cc, on, true);
          }
        }
      };
      finder(0, 0);
      finder(0, N - 7);
      finder(N - 7, 0);

      const al = ALIGN[spec.ver];
      for (const r of al) {
        for (const c of al) {
          if (res[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              setMod(r + dr, c + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0), true);
            }
          }
        }
      }
      for (let i = 8; i < N - 8; i++) {
        if (!res[6][i]) setMod(6, i, i % 2 === 0, true);
        if (!res[i][6]) setMod(i, 6, i % 2 === 0, true);
      }
      setMod(N - 8, 8, 1, true);
      for (let i = 0; i < 9; i++) {
        if (!res[8][i]) setMod(8, i, 0, true);
        if (!res[i][8]) setMod(i, 8, 0, true);
      }
      for (let i = 0; i < 8; i++) {
        if (!res[8][N - 1 - i]) setMod(8, N - 1 - i, 0, true);
        if (!res[N - 1 - i][8]) setMod(N - 1 - i, 8, 0, true);
      }

      const stream = [];
      for (const b of finalBytes) for (let i = 7; i >= 0; i--) stream.push((b >> i) & 1);
      let idx = 0;
      let up = true;
      for (let col = N - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let i = 0; i < N; i++) {
          const r = up ? N - 1 - i : i;
          for (let dc = 0; dc < 2; dc++) {
            const c = col - dc;
            if (!res[r][c]) {
              const bit = idx < stream.length ? stream[idx++] : 0;
              mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
            }
          }
        }
        up = !up;
      }

      const fmt = 0b101010000010010;
      for (let i = 0; i < 15; i++) {
        const bit = (fmt >> (14 - i)) & 1;
        if (i < 6) mat[8][i] = bit;
        else if (i === 6) mat[8][7] = bit;
        else if (i === 7) mat[8][8] = bit;
        else if (i === 8) mat[7][8] = bit;
        else mat[14 - i][8] = bit;

        if (i < 8) mat[N - 1 - i][8] = bit;
        else mat[8][N - 15 + i] = bit;
      }
      return mat;
    }

    function toSvg(text, size) {
      const mat = encode(text);
      const N = mat.length;
      const s = size || 220;
      const pad = 4;
      const vb = N + pad * 2;
      let d = '';
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (mat[r][c] === 1) d += 'M' + (c + pad) + ',' + (r + pad) + 'h1v1h-1z';
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 ' + vb + ' ' + vb + '" shape-rendering="crispEdges" style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;">' +
        '<rect width="' + vb + '" height="' + vb + '" fill="#ffffff"/>' +
        '<path d="' + d + '" fill="#0f172a"/>' +
      '</svg>';
    }

    return { toSvg };
  })();

  function makeQrSvg(text, size) {
    return QR.toSvg(text, size);
  }

  function ensureSheetHost() {
    let bd = document.getElementById('vd-sheet-backdrop');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vd-sheet-backdrop';
    bd.className = 'vd-sheet-backdrop';
    bd.innerHTML = '<div class="vd-sheet" role="dialog" aria-modal="true">' +
      '<div class="vd-sheet-handle"></div>' +
      '<div class="vd-sheet-head"><strong id="vd-sheet-title" style="font-size:17px;"></strong><button type="button" class="vd-btn vd-btn-ghost" onclick="VegaCore.closeSheet()" style="min-height:36px;padding:6px 12px;">✕ Close</button></div>' +
      '<div id="vd-sheet-body"></div>' +
    '</div>';
    bd.addEventListener('click', (e) => { if (e.target === bd) closeSheet(); });
    document.body.appendChild(bd);
    return bd;
  }

  function openSheet(title, htmlContent) {
    const bd = ensureSheetHost();
    document.getElementById('vd-sheet-title').textContent = title || 'VegaDrop';
    document.getElementById('vd-sheet-body').innerHTML = htmlContent || '';
    bd.classList.add('open');
  }

  function closeSheet() {
    const bd = document.getElementById('vd-sheet-backdrop');
    if (bd) bd.classList.remove('open');
  }

  function openDigitalIdSheet(userObj) {
    const u = userObj || {};
    const role = String(u.role || 'member').toUpperCase();
    const roleLabel = { CUSTOMER: 'VERIFIED CUSTOMER', SHOP: 'PARTNER MERCHANT', RIDER: 'DELIVERY CAPTAIN', SUPPORT: 'SUPPORT SPECIALIST', ADMIN: 'SYSTEM ADMIN' }[role] || role;
    const name = u.name || u.shopName || 'VegaDrop Member';
    const phone = u.phone || u.mobile || 'Not Set';
    const vegaId = u.vegaId || makeVegaId(role, phone || name);
    const kycOk = u.kycStatus === 'verified' || u.kycVerified === true || role === 'ADMIN';
    const initials = String(name).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'VD';
    const qrPayload = 'VEGA-DROP|ID:' + vegaId + '|ROLE:' + role + '|PHONE:' + phone + '|NAME:' + name;
    const qrSvg = makeQrSvg(qrPayload, 168);

    const html = '<div class="vd-id-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<div><div style="font-size:11px;letter-spacing:.12em;opacity:.85;font-weight:700;">🇮🇳 MADE IN INDIA • ANDHRA PRADESH</div><div style="font-size:16px;font-weight:800;">VEGADROP OFFICIAL ID</div></div>' +
        '<span class="vd-pill ' + (kycOk ? 'vd-pill-green' : 'vd-pill-amber') + '">' + (kycOk ? '✓ KYC VERIFIED' : 'KYC ACTIVE') + '</span>' +
      '</div>' +
      '<div style="display:flex;gap:14px;align-items:center;margin:16px 0;">' +
        '<div style="width:64px;height:64px;border-radius:16px;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;border:2px solid rgba(255,255,255,.35);">' + esc(initials) + '</div>' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="font-size:19px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(name) + '</div>' +
          '<div style="margin-top:4px;"><span class="vd-pill" style="background:rgba(255,87,34,.92);color:#fff;">' + esc(roleLabel) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:rgba(255,255,255,.08);padding:12px;border-radius:14px;font-size:13px;">' +
        '<div><div style="font-size:10px;opacity:.75;">VEGA ID</div><div class="vd-num" style="font-weight:700;">' + esc(vegaId) + '</div></div>' +
        '<div><div style="font-size:10px;opacity:.75;">MOBILE</div><div class="vd-num" style="font-weight:700;">' + esc(phone) + '</div></div>' +
      '</div>' +
      '<div style="margin-top:14px;display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff;padding:12px;border-radius:14px;">' +
        qrSvg +
        '<div style="font-size:11px;color:#475569;font-weight:600;">Scan to Verify Official VegaDrop Identity</div>' +
      '</div>' +
    '</div>';
    openSheet('Official Digital ID Card', html);
  }

  function injectSuperAppCss() {
    if (document.getElementById('vega-superapp-css')) return;
    const style = document.createElement('style');
    style.id = 'vega-superapp-css';
    style.textContent = [
      ':root { --vd-primary:#ff5722; --vd-navy:#0f172a; --vd-bg:#f8fafc; --vd-surface:#ffffff; --vd-border:rgba(15,23,42,0.09); }',
      '* { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }',
      'body { margin:0; font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif; background:var(--vd-bg); color:var(--vd-navy); padding-bottom:84px; }',
      '.vd-num, .vd-wallet-bal, .vd-ledger-amt, .vd-price { font-variant-numeric:tabular-nums; }',
      '.vd-topbar { position:sticky; top:0; z-index:90; backdrop-filter:blur(18px) saturate(180%); -webkit-backdrop-filter:blur(18px) saturate(180%); background:rgba(255,255,255,0.92); border-bottom:1px solid var(--vd-border); padding:10px 16px; }',
      '.vd-topbar-row { display:flex; align-items:center; justify-content:space-between; gap:10px; max-width:960px; margin:0 auto; }',
      '.vd-container { max-width:960px; margin:0 auto; padding:14px 16px 96px; }',
      '.vd-card { background:var(--vd-surface); border:1px solid var(--vd-border); border-radius:18px; padding:16px; box-shadow:0 4px 20px rgba(15,23,42,0.04); }',
      '.vd-btn, button, select, input, textarea { font-family:inherit; min-height:44px; }',
      '.vd-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:none; border-radius:12px; padding:10px 16px; font-weight:700; font-size:14px; cursor:pointer; background:var(--vd-primary); color:#fff; }',
      '.vd-btn:active { transform:scale(0.97); }',
      '.vd-btn-dark { background:var(--vd-navy); color:#fff; }' ,
      '.vd-btn-green { background:#16a34a; color:#fff; }' ,
      '.vd-btn-red { background:#dc2626; color:#fff; }' ,
      '.vd-btn-ghost { background:#f1f5f9; color:#0f172a; }' ,
      '.vd-pill { display:inline-flex; align-items:center; gap:4px; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; background:#e2e8f0; color:#334155; letter-spacing:.02em; }' ,
      '.vd-pill-green { background:#dcfce7; color:#166534; }' ,
      '.vd-pill-red { background:#fee2e2; color:#b91c1c; }' ,
      '.vd-pill-amber { background:#fef3c7; color:#92400e; }' ,
      '.vd-pill-blue { background:#dbeafe; color:#1e40af; }' ,
      '.vd-skeleton { background:linear-gradient(90deg,#e2e8f0 25%,#f1f5f9 50%,#e2e8f0 75%); background-size:200% 100%; animation:vdShimmer 1.4s infinite; border-radius:12px; }' ,
      '@keyframes vdShimmer { 0%{background-position:200% 0;} 100%{background-position:-200% 0;} }' ,
      '.vd-bottom-nav { position:fixed; bottom:0; left:0; right:0; z-index:95; backdrop-filter:blur(18px) saturate(180%); -webkit-backdrop-filter:blur(18px) saturate(180%); background:rgba(255,255,255,0.92); border-top:1px solid var(--vd-border); display:flex; justify-content:space-around; align-items:center; padding:6px 8px calc(6px + env(safe-area-inset-bottom)); }' ,
      '.vd-nav-item { flex:1; min-height:46px; border:none; background:transparent; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; font-size:11px; font-weight:700; color:#64748b; cursor:pointer; border-radius:12px; }' ,
      '.vd-nav-item.active { color:var(--vd-primary); background:rgba(255,87,34,0.08); }' ,
      '.vd-sheet-backdrop { position:fixed; inset:0; z-index:9900; background:rgba(15,23,42,0.55); display:none; align-items:flex-end; justify-content:center; }' ,
      '.vd-sheet-backdrop.open { display:flex; }' ,
      '.vd-sheet { width:100%; max-width:540px; max-height:90vh; overflow-y:auto; background:#fff; border-radius:24px 24px 0 0; padding:12px 18px calc(22px + env(safe-area-inset-bottom)); box-shadow:0 -10px 40px rgba(0,0,0,0.22); }' ,
      '.vd-sheet-handle { width:42px; height:5px; border-radius:99px; background:#cbd5e1; margin:0 auto 12px; }' ,
      '.vd-sheet-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }' ,
      '.vd-id-card { background:linear-gradient(145deg,#0f172a 0%,#1e293b 65%,#334155 100%); color:#fff; border-radius:20px; padding:18px; box-shadow:0 12px 32px rgba(15,23,42,0.28); }' ,
      '.vd-wallet-neg { background:#fef2f2 !important; border:1.5px solid #fecaca !important; }' ,
      '.vd-wallet-pos { background:linear-gradient(135deg,#ffffff 0%,#f8fafc 100%); }' ,
      '.vd-ledger-row { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid #f1f5f9; }' ,
      '.vd-ledger-row:last-child { border-bottom:none; }' ,
      '.vd-amt-pos { color:#16a34a; font-weight:800; text-align:right; white-space:nowrap; }' ,
      '.vd-amt-neg { color:#dc2626; font-weight:800; text-align:right; white-space:nowrap; }' ,
      '.vd-empty { text-align:center; padding:24px 12px; color:#64748b; font-size:13px; }' ,
      '.vd-big-alert-overlay { position:fixed; inset:0; z-index:9999; background:linear-gradient(165deg,#0f172a 0%,#1e293b 100%); color:#fff; display:flex; flex-direction:column; justify-content:space-between; padding:20px 18px calc(20px + env(safe-area-inset-bottom)); overflow-y:auto; }' ,
      '.vd-cash-banner { background:linear-gradient(135deg,#fef08a 0%,#fde047 100%); color:#713f12; border:2px solid #eab308; border-radius:16px; padding:14px 16px; text-align:center; font-weight:900; font-size:20px; }' ,
      '.vd-paid-flash { background:#dcfce7; color:#166534; border:2px solid #22c55e; border-radius:14px; padding:14px; font-weight:800; text-align:center; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function registerVegaSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function injectAndhraBranding() {
    if (document.getElementById('vd-ap-branding')) return;
    const tag = document.createElement('div');
    tag.id = 'vd-ap-branding';
    tag.style.cssText = 'text-align:center;padding:12px 16px 24px;font-size:12px;color:#64748b;font-weight:700;';
    tag.innerHTML = '🇮🇳 Made in India, Andhra Pradesh • VegaDrop';
    const host = document.querySelector('.vd-container') || document.body;
    if (host && !host.textContent.includes('Made in India, Andhra Pradesh')) {
      host.appendChild(tag);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectSuperAppCss();
      registerVegaSW();
      injectAndhraBranding();
    });
  } else {
    injectSuperAppCss();
    registerVegaSW();
    injectAndhraBranding();
  }

  global.VegaCore = {
    RTDB_URL,
    RTDB_BASE,
    STORAGE_KEY,
    getState,
    saveState,
    updateState,
    normalizeState,
    pullFromRtdb,
    startLiveSync,
    getSession,
    setSession,
    clearSession,
    makeVegaId,
    makeOtp4,
    calcDeliveryFee,
    getWalletKey,
    getWallet,
    applyWalletTx,
    creditCompanyLedger,
    settleCompletedOrder,
    buildUpiLink,
    openPaymentSheet,
    renderWalletHtml,
    makeQrSvg,
    openSheet,
    closeSheet,
    openDigitalIdSheet,
    esc,
    fmtINR
  };
})(window);
