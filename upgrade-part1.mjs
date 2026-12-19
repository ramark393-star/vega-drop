import fs from 'fs';

const vegaCore = `/* Vega Drop Core Engine - Schema 2026.12.pro.ui */
(function (global) {
  const VEGA_SCHEMA_VERSION = "2026.12.pro.ui";
  const FIREBASE_BASE = "https://vega-drop-e5448-default-rtdb.firebaseio.com/pilotState";
  const FIREBASE_URL = FIREBASE_BASE + ".json";
  const STORAGE_KEY = "vega_drop_state_v2026_12";
  const SCHEMA_KEY = "vega_drop_schema_version";
  const DEFAULT_CONFIG = {
    hiddenMarkupPct: 15,
    baseDeliveryFee: 40,
    riderBasePay: 30,
    platformFee: 10,
    perKmRate: 12,
    adminPin: "vega2026"
  };

  function emptyState() {
    return {
      schemaVersion: VEGA_SCHEMA_VERSION,
      config: Object.assign({}, DEFAULT_CONFIG),
      shops: {},
      items: {},
      riders: {},
      customers: {},
      orders: {},
      tickets: {},
      payouts: {}
    };
  }

  function purgeStaleStorage() {
    try {
      const cur = localStorage.getItem(SCHEMA_KEY);
      if (cur !== VEGA_SCHEMA_VERSION) {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("vega") || k.startsWith("vd_") || k.startsWith("pilot"))) keys.push(k);
        }
        keys.forEach(k => localStorage.removeItem(k));
        localStorage.setItem(SCHEMA_KEY, VEGA_SCHEMA_VERSION);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyState()));
      }
    } catch (e) {}
  }

  purgeStaleStorage();

  let state = emptyState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && saved.schemaVersion === VEGA_SCHEMA_VERSION) {
      state = Object.assign(emptyState(), saved);
      state.config = Object.assign({}, DEFAULT_CONFIG, saved.config || {});
    }
  } catch (e) { state = emptyState(); }

  const listeners = new Set();
  let syncStatus = "connecting";
  let bc = null;
  try { bc = new BroadcastChannel("vega_drop_rt"); } catch (e) {}

  function notify() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    listeners.forEach(fn => { try { fn(state, syncStatus); } catch (e) {} });
  }

  if (bc) {
    bc.onmessage = (ev) => {
      if (ev.data && ev.data.type === "STATE_SYNC") syncFromFirebase();
    };
  }
  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY && ev.newValue) {
      try {
        const next = JSON.parse(ev.newValue);
        if (next && next.schemaVersion === VEGA_SCHEMA_VERSION) {
          state = Object.assign(emptyState(), next);
          listeners.forEach(fn => { try { fn(state, syncStatus); } catch (e) {} });
        }
      } catch (e) {}
    }
  });

  async function syncFromFirebase() {
    try {
      const res = await fetch(FIREBASE_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const remote = await res.json();
      if (!remote || remote.schemaVersion !== VEGA_SCHEMA_VERSION) {
        const fresh = emptyState();
        await fetch(FIREBASE_URL, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fresh)
        });
        state = fresh;
      } else {
        state = Object.assign(emptyState(), remote);
        state.config = Object.assign({}, DEFAULT_CONFIG, remote.config || {});
      }
      syncStatus = "live";
      notify();
    } catch (err) {
      syncStatus = "offline";
      notify();
    }
    return state;
  }

  function setLocalPath(path, val, isMerge) {
    const parts = path.split("/").filter(Boolean);
    let cur = state;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    const last = parts[parts.length - 1];
    if (isMerge && cur[last] && typeof cur[last] === "object" && typeof val === "object") {
      cur[last] = Object.assign({}, cur[last], val);
    } else {
      cur[last] = val;
    }
    notify();
  }

  async function patchPath(path, data) {
    setLocalPath(path, data, true);
    try {
      const res = await fetch(FIREBASE_BASE + "/" + path + ".json", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("PATCH failed");
      syncStatus = "live";
      if (bc) bc.postMessage({ type: "STATE_SYNC", path });
    } catch (e) {
      syncStatus = "offline";
    }
    notify();
    return true;
  }

  async function deletePath(path) {
    const parts = path.split("/").filter(Boolean);
    let cur = state;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]]) break;
      cur = cur[parts[i]];
    }
    if (cur && parts.length) delete cur[parts[parts.length - 1]];
    notify();
    try {
      await fetch(FIREBASE_BASE + "/" + path + ".json", { method: "DELETE" });
      if (bc) bc.postMessage({ type: "STATE_SYNC", path });
    } catch (e) {}
  }

  async function resetAllData() {
    const fresh = emptyState();
    state = fresh;
    try {
      localStorage.setItem(SCHEMA_KEY, VEGA_SCHEMA_VERSION);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      await fetch(FIREBASE_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fresh)
      });
      if (bc) bc.postMessage({ type: "STATE_SYNC", path: "" });
    } catch (e) {}
    notify();
  }

  let pollTimer = null;
  function startSync(intervalMs) {
    syncFromFirebase();
    if (!pollTimer) pollTimer = setInterval(syncFromFirebase, intervalMs || 2500);
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(state, syncStatus);
    return () => listeners.delete(fn);
  }

  function getConfig() {
    return Object.assign({}, DEFAULT_CONFIG, state.config || {});
  }

  function applyHiddenMarkup(basePrice) {
    const cfg = getConfig();
    return Math.round(Number(basePrice || 0) * (1 + Number(cfg.hiddenMarkupPct || 15) / 100));
  }

  function calcDeliveryBreakdown(distanceKm) {
    const cfg = getConfig();
    const km = Math.max(1, Number(distanceKm || 2));
    const baseFee = Number(cfg.baseDeliveryFee || 40);
    const riderBase = Number(cfg.riderBasePay || 30);
    const platformBase = Math.max(0, baseFee - riderBase);
    const perKm = Number(cfg.perKmRate || 12);
    const distanceFee = Math.round(km * perKm);
    return {
      km, baseFee, riderBase, platformBase, perKm, distanceFee,
      totalDeliveryFee: baseFee + distanceFee,
      riderPayout: riderBase + distanceFee
    };
  }

  function uid(prefix) {
    return (prefix || "VD") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString(36).slice(-3).toUpperCase();
  }
  function genOtp4() { return String(Math.floor(1000 + Math.random() * 9000)); }
  function fmtINR(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function toast(msg, isErr) {
    let el = document.getElementById("vd-toast-box");
    if (!el) {
      el = document.createElement("div");
      el.id = "vd-toast-box";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = "vd-toast show" + (isErr ? " err" : "");
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.className = "vd-toast"; }, 3200);
  }

  function injectStyles() {
    if (document.getElementById("vega-pro-styles")) return;
    const st = document.createElement("style");
    st.id = "vega-pro-styles";
    st.textContent = \`
:root{--vd-navy:#0f172a;--vd-saffron:#f97316;--vd-emerald:#10b981;--vd-blue:#2563eb;--vd-bg:#f1f5f9;--vd-card:#ffffff;--vd-border:#e2e8f0;--vd-text:#0f172a;--vd-muted:#64748b;--vd-danger:#ef4444}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--vd-bg);color:var(--vd-text);padding-bottom:76px;line-height:1.45}
a{color:inherit;text-decoration:none}
.vd-topbar{position:sticky;top:0;z-index:40;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:12px 16px;box-shadow:0 4px 16px rgba(15,23,42,.18)}
.vd-topbar-row{display:flex;align-items:center;justify-content:space-between;gap:10px;max-width:1160px;margin:0 auto}
.vd-brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.15rem;letter-spacing:-.02em}
.vd-brand-badge{background:linear-gradient(90deg,#f97316,#10b981);color:#fff;font-size:.68rem;padding:3px 8px;border-radius:999px;font-weight:700;text-transform:uppercase}
.vd-sync-pill{font-size:.72rem;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.12);display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.vd-dot{width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block}
.vd-dot.off{background:#f59e0b}
.vd-container{max-width:1160px;margin:0 auto;padding:16px}
.vd-hero{background:linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#ea580c 130%);color:#fff;border-radius:20px;padding:24px 20px;margin-bottom:18px;box-shadow:0 12px 30px rgba(15,23,42,.18)}
.vd-hero h1{margin:0 0 8px;font-size:1.65rem;line-height:1.2}
.vd-hero p{margin:0;opacity:.9;font-size:.95rem}
.vd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
.vd-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px}
.vd-card{background:var(--vd-card);border:1px solid var(--vd-border);border-radius:16px;padding:16px;box-shadow:0 2px 8px rgba(15,23,42,.04);transition:transform .15s,box-shadow .15s}
.vd-card-hover:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(15,23,42,.08)}
.vd-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px;scrollbar-width:none}
.vd-tabs::-webkit-scrollbar{display:none}
.vd-tab{border:1px solid var(--vd-border);background:#fff;color:var(--vd-text);padding:9px 15px;border-radius:999px;font-weight:600;font-size:.86rem;cursor:pointer;white-space:nowrap;transition:all .15s}
.vd-tab.active{background:var(--vd-navy);color:#fff;border-color:var(--vd-navy);box-shadow:0 4px 10px rgba(15,23,42,.18)}
.vd-btn{border:none;border-radius:12px;padding:10px 16px;font-weight:700;font-size:.9rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:opacity .15s,transform .1s}
.vd-btn:active{transform:scale(.98)}
.vd-btn-primary{background:var(--vd-saffron);color:#fff}
.vd-btn-navy{background:var(--vd-navy);color:#fff}
.vd-btn-emerald{background:var(--vd-emerald);color:#fff}
.vd-btn-danger{background:var(--vd-danger);color:#fff}
.vd-btn-outline{background:#fff;color:var(--vd-text);border:1px solid var(--vd-border)}
.vd-btn-sm{padding:6px 11px;font-size:.8rem;border-radius:9px}
.vd-input,.vd-select{width:100%;padding:10px 12px;border:1px solid var(--vd-border);border-radius:11px;font-size:.92rem;background:#fff;color:var(--vd-text);outline:none}
.vd-input:focus,.vd-select:focus{border-color:var(--vd-blue);box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.vd-label{display:block;font-size:.8rem;font-weight:700;color:var(--vd-muted);margin:10px 0 4px}
.vd-badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.74rem;font-weight:700}
.vd-badge-green{background:#dcfce7;color:#166534}
.vd-badge-amber{background:#fef3c7;color:#92400e}
.vd-badge-red{background:#fee2e2;color:#991b1b}
.vd-badge-blue{background:#dbeafe;color:#1e40af}
.vd-prod-img{width:100%;height:150px;object-fit:cover;border-radius:12px;background:#e2e8f0;margin-bottom:10px}
.vd-fare-box{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;padding:10px 12px;font-size:.82rem;margin:10px 0}
.vd-steps{display:flex;justify-content:space-between;gap:4px;margin:12px 0;font-size:.7rem;text-align:center}
.vd-step{flex:1;padding:6px 4px;border-radius:8px;background:#f1f5f9;color:var(--vd-muted);font-weight:600}
.vd-step.done{background:#dcfce7;color:#166534}
.vd-step.active{background:#ffedd5;color:#c2410c;border:1px solid #fb923c}
.vd-otp-box{background:#0f172a;color:#fff;padding:6px 12px;border-radius:10px;font-weight:800;letter-spacing:2px;display:inline-block;font-size:1rem}
.vd-empty{text-align:center;padding:36px 16px;color:var(--vd-muted);background:#fff;border:1px dashed var(--vd-border);border-radius:16px}
.vd-drawer-bg{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:60;display:none;align-items:flex-end;justify-content:center}
.vd-drawer-bg.open{display:flex}
.vd-drawer{background:#fff;width:100%;max-width:560px;max-height:88vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:18px 18px 28px;box-shadow:0 -10px 30px rgba(0,0,0,.2)}
.vd-bottom-nav{position:fixed;bottom:0;left:0;right:0;z-index:50;background:#fff;border-top:1px solid var(--vd-border);display:flex;justify-content:space-around;padding:6px 4px;box-shadow:0 -4px 14px rgba(15,23,42,.06)}
.vd-nav-item{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.72rem;font-weight:600;color:var(--vd-muted);padding:4px 10px;border-radius:10px;cursor:pointer;border:none;background:none}
.vd-nav-item.active{color:var(--vd-saffron)}
.vd-toast{position:fixed;bottom:86px;left:50%;transform:translateX(-50%) translateY(20px);background:#0f172a;color:#fff;padding:10px 18px;border-radius:999px;font-size:.86rem;font-weight:600;opacity:0;pointer-events:none;transition:all .22s;z-index:80;box-shadow:0 8px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center}
.vd-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
.vd-toast.err{background:#dc2626}
.vd-switch{position:relative;display:inline-block;width:54px;height:30px}
.vd-switch input{opacity:0;width:0;height:0}
.vd-slider{position:absolute;cursor:pointer;inset:0;background:#cbd5e1;border-radius:30px;transition:.2s}
.vd-slider:before{position:absolute;content:"";height:22px;width:22px;left:4px;bottom:4px;background:#fff;border-radius:50%;transition:.2s}
.vd-switch input:checked+.vd-slider{background:#10b981}
.vd-switch input:checked+.vd-slider:before{transform:translateX(24px)}
\`;
    document.head.appendChild(st);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectStyles);
  else injectStyles();

  global.VegaCore = {
    VEGA_SCHEMA_VERSION, FIREBASE_URL,
    getState: () => state, getConfig, applyHiddenMarkup, calcDeliveryBreakdown,
    startSync, syncFromFirebase, subscribe, patchPath, deletePath, resetAllData,
    uid, genOtp4, fmtINR, esc, toast, injectStyles
  };
})(window);
`;

const vegaBridge = `/* Vega Drop Real-Time Sync Bridge */
(function (global) {
  const ORDER_STEPS = ["Placed", "Accepted", "Rider Assigned", "Out for Delivery", "Delivered"];
  const CHAIN_LINKS = {
    home: "index.html", customer: "customer.html", shop: "shop.html",
    rider: "rider.html", support: "support.html", admin: "admin.html"
  };

  function init(portalName, onUpdate) {
    if (!global.VegaCore) return;
    global.VegaCore.injectStyles();
    global.VegaCore.subscribe((state, status) => {
      const badge = document.getElementById("vd-sync-badge");
      if (badge) {
        badge.innerHTML = status === "live"
          ? '<span class="vd-dot"></span> Live Sync'
          : '<span class="vd-dot off"></span> Syncing...';
      }
      if (typeof onUpdate === "function") onUpdate(state, status);
    });
    global.VegaCore.startSync(2500);
  }

  async function reportIssue(orderId, role, summary, detail) {
    const id = "CMP-" + Math.floor(100000 + Math.random() * 900000);
    const ticket = {
      id, orderId: orderId || "GENERAL", role: role || "customer",
      summary: summary || "Order / Delivery Issue", detail: detail || "",
      status: "Open", agentNote: "", createdAt: Date.now()
    };
    await global.VegaCore.patchPath("tickets/" + id, ticket);
    return id;
  }

  global.VegaBridge = { init, ORDER_STEPS, CHAIN_LINKS, reportIssue };
})(window);
`;

const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Made in India Super App</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row">
      <div class="vd-brand">🚀 Vega Drop <span class="vd-brand-badge">🇮🇳 Made in India</span></div>
      <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live Sync</div>
    </div>
  </header>

  <main class="vd-container">
    <section class="vd-hero">
      <h1>India's Unified Commerce, Rides &amp; Parcel Network</h1>
      <p>Order food, groceries &amp; local essentials, book Bike/Auto/Cab rides, or send Porter parcels — powered by real-time chain-linked dispatch.</p>
    </section>

    <div class="vd-grid-2">
      <a href="customer.html" class="vd-card vd-card-hover">
        <div style="font-size:1.8rem">🛍️</div>
        <h2 style="margin:8px 0 4px;font-size:1.15rem">Customer Super App</h2>
        <p style="margin:0 0 12px;color:var(--vd-muted);font-size:.9rem">Food &amp; Restaurants, Grocery &amp; Mart, Local Shops, Bike/Auto/Cab Rides &amp; Porter Parcels.</p>
        <span class="vd-btn vd-btn-primary vd-btn-sm">Order or Book Now →</span>
      </a>

      <a href="shop.html" class="vd-card vd-card-hover">
        <div style="font-size:1.8rem">🏪</div>
        <h2 style="margin:8px 0 4px;font-size:1.15rem">Restaurant &amp; Store Partner</h2>
        <p style="margin:0 0 12px;color:var(--vd-muted);font-size:.9rem">Register with KYC, manage your live menu/catalog, accept incoming orders &amp; track payouts.</p>
        <span class="vd-btn vd-btn-navy vd-btn-sm">Open Partner Portal →</span>
      </a>

      <a href="rider.html" class="vd-card vd-card-hover">
        <div style="font-size:1.8rem">🛵</div>
        <h2 style="margin:8px 0 4px;font-size:1.15rem">Delivery &amp; Ride Captain</h2>
        <p style="margin:0 0 12px;color:var(--vd-muted);font-size:.9rem">Complete KYC, toggle On-Duty, accept live radar trips with transparent ₹30 + per-km payouts.</p>
        <span class="vd-btn vd-btn-emerald vd-btn-sm">Open Captain Portal →</span>
      </a>

      <a href="support.html" class="vd-card vd-card-hover">
        <div style="font-size:1.8rem">🎧</div>
        <h2 style="margin:8px 0 4px;font-size:1.15rem">Help &amp; Support Center</h2>
        <p style="margin:0 0 12px;color:var(--vd-muted);font-size:.9rem">Lookup CMP-... tickets, view live support queue, or verify Order IDs &amp; delivery OTPs.</p>
        <span class="vd-btn vd-btn-outline vd-btn-sm">Open Support Desk →</span>
      </a>
    </div>

    <footer style="margin-top:26px;text-align:center;color:var(--vd-muted);font-size:.82rem;padding:14px;border-top:1px solid var(--vd-border)">
      <strong>Vega Drop</strong> • 🇮🇳 Made in India • Real-Time Firebase Chain-Linked Platform
    </footer>
  </main>

  <nav class="vd-bottom-nav">
    <a class="vd-nav-item active" href="index.html"><span>🏠</span>Home</a>
    <a class="vd-nav-item" href="customer.html"><span>🛍️</span>Order</a>
    <a class="vd-nav-item" href="shop.html"><span>🏪</span>Partner</a>
    <a class="vd-nav-item" href="rider.html"><span>🛵</span>Captain</a>
    <a class="vd-nav-item" href="support.html"><span>🎧</span>Support</a>
  </nav>

  <script>
    VegaBridge.init("index");
  </script>
</body>
</html>
`;

const supportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Help &amp; Support</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row">
      <a href="index.html" class="vd-brand">🎧 Vega Drop Support <span class="vd-brand-badge">Made in India</span></a>
      <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live Sync</div>
    </div>
  </header>

  <main class="vd-container">
    <div class="vd-tabs">
      <button class="vd-tab active" onclick="setTab('lookup',this)">Ticket Lookup (CMP-...)</button>
      <button class="vd-tab" onclick="setTab('queue',this)">Live Open Queue</button>
      <button class="vd-tab" onclick="setTab('verifier',this)">Order &amp; OTP Verifier</button>
    </div>

    <section id="tab-lookup" class="vd-card">
      <h2 style="margin-top:0;font-size:1.1rem">Ticket Lookup</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input id="cmp-input" class="vd-input" placeholder="Enter Ticket ID (e.g. CMP-123456)" />
        <button class="vd-btn vd-btn-navy" onclick="renderLookup()">Search</button>
      </div>
      <div id="lookup-result"></div>
    </section>

    <section id="tab-queue" style="display:none">
      <div id="queue-list"></div>
    </section>

    <section id="tab-verifier" class="vd-card" style="display:none">
      <h2 style="margin-top:0;font-size:1.1rem">Order &amp; OTP Verifier</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input id="ord-input" class="vd-input" placeholder="Enter Order ID (e.g. ORD-...)" />
        <button class="vd-btn vd-btn-primary" onclick="renderOrderVerify()">Verify</button>
      </div>
      <div id="verify-result"></div>
    </section>
  </main>

  <nav class="vd-bottom-nav">
    <button class="vd-nav-item active" onclick="setTab('lookup')"><span>🔍</span>Lookup</button>
    <button class="vd-nav-item" onclick="setTab('queue')"><span>📋</span>Queue</button>
    <button class="vd-nav-item" onclick="setTab('verifier')"><span>🔐</span>OTP Verify</button>
    <a class="vd-nav-item" href="index.html"><span>🏠</span>Home</a>
  </nav>

  <script>
    function setTab(t, btn) {
      ["lookup", "queue", "verifier"].forEach(x => {
        document.getElementById("tab-" + x).style.display = x === t ? "block" : "none";
      });
      document.querySelectorAll(".vd-tab").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      render(VegaCore.getState());
    }

    function renderLookup() {
      const id = document.getElementById("cmp-input").value.trim().toUpperCase();
      const box = document.getElementById("lookup-result");
      const tickets = VegaCore.getState().tickets || {};
      if (!id) { box.innerHTML = '<div class="vd-empty">Enter a CMP-... ticket ID to inspect live status.</div>'; return; }
      const t = tickets[id];
      if (!t) { box.innerHTML = '<div class="vd-empty">No ticket found for ' + VegaCore.esc(id) + '</div>'; return; }
      box.innerHTML = '<div class="vd-card"><strong>' + VegaCore.esc(t.id) + '</strong> <span class="vd-badge ' + (t.status === 'Resolved' ? 'vd-badge-green' : 'vd-badge-amber') + '">' + VegaCore.esc(t.status) + '</span><p style="margin:6px 0">Order: ' + VegaCore.esc(t.orderId) + ' • ' + VegaCore.esc(t.summary) + '</p><p style="margin:0;color:var(--vd-muted);font-size:.86rem">Note: ' + VegaCore.esc(t.agentNote || "Awaiting agent review") + '</p></div>';
    }

    async function resolveTicket(id) {
      const note = prompt("Enter resolution note for " + id + ":", "Resolved by Vega Drop Support");
      if (note === null) return;
      await VegaCore.patchPath("tickets/" + id, { status: "Resolved", agentNote: note, resolvedAt: Date.now() });
      VegaCore.toast("Ticket " + id + " resolved");
    }

    function renderOrderVerify() {
      const id = document.getElementById("ord-input").value.trim().toUpperCase();
      const box = document.getElementById("verify-result");
      const orders = VegaCore.getState().orders || {};
      if (!id) { box.innerHTML = '<div class="vd-empty">Enter an ORD-... ID to verify OTP and status.</div>'; return; }
      const o = orders[id];
      if (!o) { box.innerHTML = '<div class="vd-empty">Order not found: ' + VegaCore.esc(id) + '</div>'; return; }
      box.innerHTML = '<div class="vd-card"><strong>' + VegaCore.esc(o.id) + '</strong> <span class="vd-badge vd-badge-blue">' + VegaCore.esc(o.status) + '</span><p style="margin:8px 0">Customer: ' + VegaCore.esc(o.customerName || "Guest") + ' • Total: ' + VegaCore.fmtINR(o.total) + '</p><div>Delivery OTP: <span class="vd-otp-box">' + VegaCore.esc(o.otp) + '</span></div></div>';
    }

    function render(state) {
      const tickets = Object.values(state.tickets || {}).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const qBox = document.getElementById("queue-list");
      if (!tickets.length) {
        qBox.innerHTML = '<div class="vd-empty">No support tickets in queue yet.</div>';
      } else {
        qBox.innerHTML = '<div class="vd-grid">' + tickets.map(t => \`
          <div class="vd-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>\${VegaCore.esc(t.id)}</strong>
              <span class="vd-badge \${t.status === 'Resolved' ? 'vd-badge-green' : 'vd-badge-amber'}">\${VegaCore.esc(t.status)}</span>
            </div>
            <p style="margin:6px 0;font-size:.9rem">Order: <strong>\${VegaCore.esc(t.orderId)}</strong> (\${VegaCore.esc(t.role)})</p>
            <p style="margin:0 0 10px;color:var(--vd-muted);font-size:.85rem">\${VegaCore.esc(t.summary)} \${t.detail ? '— ' + VegaCore.esc(t.detail) : ''}</p>
            \${t.status !== 'Resolved' ? '<button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="resolveTicket(\\'' + VegaCore.esc(t.id) + '\\')">Mark Resolved</button>' : '<small style="color:var(--vd-emerald)">✓ ' + VegaCore.esc(t.agentNote || 'Resolved') + '</small>'}
          </div>\`).join("") + '</div>';
      }
      if (document.getElementById("cmp-input").value.trim()) renderLookup();
      if (document.getElementById("ord-input").value.trim()) renderOrderVerify();
    }

    const qTicket = new URLSearchParams(location.search).get("ticket");
    if (qTicket) document.getElementById("cmp-input").value = qTicket;
    VegaBridge.init("support", render);
  </script>
</body>
</html>
`;

const adminHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Admin Command Center</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row">
      <a href="index.html" class="vd-brand">🛡️ Vega Drop Admin <span class="vd-brand-badge">Command</span></a>
      <div style="display:flex;gap:8px;align-items:center">
        <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live Sync</div>
        <button id="admin-logout-btn" class="vd-btn vd-btn-outline vd-btn-sm" style="display:none" onclick="adminLogout()">Logout</button>
      </div>
    </div>
  </header>

  <main class="vd-container">
    <section id="admin-login-view" class="vd-card" style="max-width:420px;margin:24px auto">
      <h2 style="margin-top:0">Admin Protected Access</h2>
      <p style="color:var(--vd-muted);font-size:.88rem">Sign in to manage partner approvals, commissions, fleet, and payouts.</p>
      <label class="vd-label">Admin ID</label>
      <input id="adm-id" class="vd-input" value="admin" />
      <label class="vd-label">Passcode</label>
      <input id="adm-pin" type="password" class="vd-input" placeholder="Enter admin passcode" />
      <button class="vd-btn vd-btn-navy" style="width:100%;margin-top:14px" onclick="adminLogin()">Unlock Command Center</button>
    </section>

    <section id="admin-dash-view" style="display:none">
      <div class="vd-tabs">
        <button class="vd-tab active" onclick="setAdmTab('approvals',this)">Approvals</button>
        <button class="vd-tab" onclick="setAdmTab('pricing',this)">Pricing &amp; Commissions</button>
        <button class="vd-tab" onclick="setAdmTab('orders',this)">Live Orders &amp; Fleet</button>
        <button class="vd-tab" onclick="setAdmTab('support',this)">Support &amp; Escalations</button>
        <button class="vd-tab" onclick="setAdmTab('ledger',this)">Ledger &amp; Payouts</button>
      </div>
      <div id="adm-content"></div>
    </section>
  </main>

  <nav class="vd-bottom-nav" id="adm-bnav" style="display:none">
    <button class="vd-nav-item active" onclick="setAdmTab('approvals')"><span>✅</span>Approvals</button>
    <button class="vd-nav-item" onclick="setAdmTab('pricing')"><span>💰</span>Pricing</button>
    <button class="vd-nav-item" onclick="setAdmTab('orders')"><span>📦</span>Orders</button>
    <button class="vd-nav-item" onclick="setAdmTab('support')"><span>🎧</span>Support</button>
    <button class="vd-nav-item" onclick="setAdmTab('ledger')"><span>📊</span>Ledger</button>
  </nav>

  <script>
    const ADM_SESSION_KEY = "vd_admin_authed";
    let admTab = "approvals";

    function isAuthed() { return localStorage.getItem(ADM_SESSION_KEY) === "1"; }
    function adminLogin() {
      const id = document.getElementById("adm-id").value.trim();
      const pin = document.getElementById("adm-pin").value.trim();
      const expected = (VegaCore.getConfig().adminPin || "vega2026");
      if (id === "admin" && pin === expected) {
        localStorage.setItem(ADM_SESSION_KEY, "1");
        VegaCore.toast("Admin unlocked");
        render(VegaCore.getState());
      } else {
        VegaCore.toast("Invalid Admin credentials", true);
      }
    }
    function adminLogout() {
      localStorage.removeItem(ADM_SESSION_KEY);
      render(VegaCore.getState());
    }
    function setAdmTab(t, btn) {
      admTab = t;
      document.querySelectorAll(".vd-tab").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      render(VegaCore.getState());
    }

    async function setApproval(col, id, status) {
      await VegaCore.patchPath(col + "/" + id, { status, approved: status === "approved", updatedAt: Date.now() });
      VegaCore.toast("Updated " + id + " → " + status);
    }

    async function savePricing() {
      const hiddenMarkupPct = Math.min(20, Math.max(10, Number(document.getElementById("cfg-markup").value || 15)));
      const baseDeliveryFee = Math.max(0, Number(document.getElementById("cfg-base").value || 40));
      const riderBasePay = Math.max(0, Number(document.getElementById("cfg-rider-base").value || 30));
      const platformFee = Math.max(0, baseDeliveryFee - riderBasePay);
      const perKmRate = Math.max(1, Number(document.getElementById("cfg-km").value || 12));
      await VegaCore.patchPath("config", { hiddenMarkupPct, baseDeliveryFee, riderBasePay, platformFee, perKmRate });
      VegaCore.toast("Live pricing & commissions updated!");
    }

    async function handleResetDemo() {
      if (!confirm("Reset ALL Vega Drop data across Firebase & all portals? This cannot be undone.")) return;
      await VegaCore.resetAllData();
      VegaCore.toast("All data reset to clean empty state");
    }

    function render(state) {
      const authed = isAuthed();
      document.getElementById("admin-login-view").style.display = authed ? "none" : "block";
      document.getElementById("admin-dash-view").style.display = authed ? "block" : "none";
      document.getElementById("adm-bnav").style.display = authed ? "flex" : "none";
      document.getElementById("admin-logout-btn").style.display = authed ? "inline-flex" : "none";
      if (!authed) return;

      const box = document.getElementById("adm-content");
      const shops = Object.values(state.shops || {});
      const items = Object.values(state.items || {});
      const riders = Object.values(state.riders || {});
      const orders = Object.values(state.orders || {}).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const tickets = Object.values(state.tickets || {}).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const cfg = VegaCore.getConfig();

      if (admTab === "approvals") {
        box.innerHTML = \`
          <div class="vd-card" style="margin-bottom:14px">
            <h3 style="margin-top:0">Shops &amp; Restaurants (\${shops.length})</h3>
            \${shops.length ? shops.map(s => \`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--vd-border)">
              <div><strong>\${VegaCore.esc(s.shopName)}</strong> <span class="vd-badge \${s.status === 'approved' ? 'vd-badge-green' : 'vd-badge-amber'}">\${VegaCore.esc(s.status || 'pending')}</span><br><small style="color:var(--vd-muted)">\${VegaCore.esc(s.category)} • \${VegaCore.esc(s.phone)} • KYC: \${VegaCore.esc(s.kycDoc || 'N/A')}</small></div>
              <div style="display:flex;gap:6px">
                <button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="setApproval('shops','\${VegaCore.esc(s.id)}','approved')">Approve</button>
                <button class="vd-btn vd-btn-danger vd-btn-sm" onclick="setApproval('shops','\${VegaCore.esc(s.id)}','rejected')">Reject</button>
              </div>
            </div>\`).join("") : '<div class="vd-empty">No shop registrations yet.</div>'}
          </div>
          <div class="vd-card" style="margin-bottom:14px">
            <h3 style="margin-top:0">Catalog / Menu Items (\${items.length})</h3>
            \${items.length ? items.map(it => \`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--vd-border)">
              <div><strong>\${VegaCore.esc(it.name)}</strong> (\${VegaCore.fmtINR(it.basePrice)}) <span class="vd-badge \${it.approved ? 'vd-badge-green' : 'vd-badge-amber'}">\${it.approved ? 'approved' : 'pending'}</span><br><small style="color:var(--vd-muted)">\${VegaCore.esc(it.shopName || it.shopId)} • \${VegaCore.esc(it.category)}</small></div>
              <div style="display:flex;gap:6px">
                <button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="setApproval('items','\${VegaCore.esc(it.id)}','approved')">Approve</button>
                <button class="vd-btn vd-btn-danger vd-btn-sm" onclick="setApproval('items','\${VegaCore.esc(it.id)}','rejected')">Reject</button>
              </div>
            </div>\`).join("") : '<div class="vd-empty">No catalog items submitted yet.</div>'}
          </div>
          <div class="vd-card">
            <h3 style="margin-top:0">Delivery &amp; Ride Captains (\${riders.length})</h3>
            \${riders.length ? riders.map(r => \`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--vd-border)">
              <div><strong>\${VegaCore.esc(r.name)}</strong> (\${VegaCore.esc(r.vehicleType)}) <span class="vd-badge \${r.status === 'approved' ? 'vd-badge-green' : 'vd-badge-amber'}">\${VegaCore.esc(r.status || 'pending')}</span><br><small style="color:var(--vd-muted)">\${VegaCore.esc(r.phone)} • \${VegaCore.esc(r.vehicleNo)} • KYC: \${VegaCore.esc(r.kycDoc || 'N/A')}</small></div>
              <div style="display:flex;gap:6px">
                <button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="setApproval('riders','\${VegaCore.esc(r.id)}','approved')">Approve</button>
                <button class="vd-btn vd-btn-danger vd-btn-sm" onclick="setApproval('riders','\${VegaCore.esc(r.id)}','rejected')">Reject</button>
              </div>
            </div>\`).join("") : '<div class="vd-empty">No rider registrations yet.</div>'}
          </div>\`;
      } else if (admTab === "pricing") {
        box.innerHTML = \`<div class="vd-card" style="max-width:520px">
          <h3 style="margin-top:0">Live Pricing &amp; Commission Controls</h3>
          <label class="vd-label">Hidden Item Commission (10–20%)</label>
          <input id="cfg-markup" type="number" min="10" max="20" class="vd-input" value="\${cfg.hiddenMarkupPct}" />
          <label class="vd-label">Base Delivery Fee (₹)</label>
          <input id="cfg-base" type="number" class="vd-input" value="\${cfg.baseDeliveryFee}" />
          <label class="vd-label">Rider Base Pay Split (₹)</label>
          <input id="cfg-rider-base" type="number" class="vd-input" value="\${cfg.riderBasePay}" />
          <label class="vd-label">Per-KM Rate (₹/km)</label>
          <input id="cfg-km" type="number" class="vd-input" value="\${cfg.perKmRate}" />
          <p style="font-size:.82rem;color:var(--vd-muted);margin:10px 0">Platform delivery split: <strong>\${VegaCore.fmtINR(cfg.baseDeliveryFee - cfg.riderBasePay)}</strong> per order + \${cfg.hiddenMarkupPct}% hidden item markup.</p>
          <button class="vd-btn vd-btn-primary" onclick="savePricing()">Save Live Pricing</button>
        </div>\`;
      } else if (admTab === "orders") {
        const onDuty = riders.filter(r => r.isOnDuty);
        box.innerHTML = \`
          <div class="vd-card" style="margin-bottom:14px">
            <h3 style="margin-top:0">Active Fleet On-Duty (\${onDuty.length} / \${riders.length})</h3>
            \${onDuty.length ? onDuty.map(r => '<span class="vd-badge vd-badge-green" style="margin-right:6px">' + VegaCore.esc(r.name) + ' (' + VegaCore.esc(r.vehicleType) + ')</span>').join("") : '<span style="color:var(--vd-muted)">No captains currently On-Duty.</span>'}
          </div>
          <div class="vd-card">
            <h3 style="margin-top:0">Live Orders &amp; Rides (\${orders.length})</h3>
            \${orders.length ? orders.map(o => \`<div style="padding:10px 0;border-bottom:1px solid var(--vd-border)">
              <strong>\${VegaCore.esc(o.id)}</strong> <span class="vd-badge vd-badge-blue">\${VegaCore.esc(o.status)}</span> • \${VegaCore.fmtINR(o.total)} • OTP: <strong>\${VegaCore.esc(o.otp)}</strong><br>
              <small style="color:var(--vd-muted)">\${VegaCore.esc(o.serviceType)} • \${VegaCore.esc(o.dropAddress || '')}</small>
            </div>\`).join("") : '<div class="vd-empty">No orders placed yet.</div>'}
          </div>\`;
      } else if (admTab === "support") {
        box.innerHTML = \`<div class="vd-card">
          <h3 style="margin-top:0">Support &amp; Escalations (\${tickets.length})</h3>
          \${tickets.length ? tickets.map(t => \`<div style="padding:10px 0;border-bottom:1px solid var(--vd-border)">
            <strong>\${VegaCore.esc(t.id)}</strong> <span class="vd-badge \${t.status === 'Resolved' ? 'vd-badge-green' : 'vd-badge-amber'}">\${VegaCore.esc(t.status)}</span> — Order \${VegaCore.esc(t.orderId)}<br>
            <small>\${VegaCore.esc(t.summary)}</small>
          </div>\`).join("") : '<div class="vd-empty">No support tickets raised yet.</div>'}
        </div>\`;
      } else if (admTab === "ledger") {
        const delivered = orders.filter(o => o.status === "Delivered");
        const gmv = delivered.reduce((s, o) => s + Number(o.total || 0), 0);
        const riderPay = delivered.reduce((s, o) => s + Number(o.riderPayout || 0), 0);
        const platRev = delivered.reduce((s, o) => s + Number(o.platformCommission || 0) + Number(o.platformDeliveryShare || 0), 0);
        box.innerHTML = \`
          <div class="vd-grid" style="margin-bottom:16px">
            <div class="vd-card"><small style="color:var(--vd-muted)">Delivered GMV</small><h2 style="margin:6px 0 0">\${VegaCore.fmtINR(gmv)}</h2></div>
            <div class="vd-card"><small style="color:var(--vd-muted)">Captain Payouts</small><h2 style="margin:6px 0 0;color:var(--vd-emerald)">\${VegaCore.fmtINR(riderPay)}</h2></div>
            <div class="vd-card"><small style="color:var(--vd-muted)">Platform Revenue</small><h2 style="margin:6px 0 0;color:var(--vd-blue)">\${VegaCore.fmtINR(platRev)}</h2></div>
          </div>
          <div class="vd-card" style="border-color:#fecaca;background:#fff5f5">
            <h3 style="margin-top:0;color:#991b1b">Danger Zone</h3>
            <p style="font-size:.86rem;color:#7f1d1d">Purge all Firebase pilotState records and reset to clean empty state.</p>
            <button class="vd-btn vd-btn-danger" onclick="handleResetDemo()">Reset All Demo Data</button>
          </div>\`;
      }
    }

    VegaBridge.init("admin", render);
  </script>
</body>
</html>
`;

fs.writeFileSync('vega-core.js', vegaCore);
fs.writeFileSync('vega-sync-bridge.js', vegaBridge);
fs.writeFileSync('index.html', indexHtml);
fs.writeFileSync('support.html', supportHtml);
fs.writeFileSync('admin.html', adminHtml);
console.log('Part 1 generated');
