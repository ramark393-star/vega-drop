/* Vega Drop Core Engine - Schema 2026.12.pro.ui */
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
    st.textContent = `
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
`;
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
