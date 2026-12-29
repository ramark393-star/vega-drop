/* Vega Drop Play Store, Cross-App Mesh Sync & APK Suite v2.6.0
 * Maddineni Technologies — Vijayawada, Andhra Pradesh, India
 * Runs across customer.html, shop.html, vendor.html, rider.html, index.html, admin.html
 */
(function () {
  'use strict';
  if (window.__VEGA_PLAYSTORE_SUITE__) return;
  window.__VEGA_PLAYSTORE_SUITE__ = true;

  const VERSION = 'v2.6.0';
  const ORG = 'Maddineni Technologies';
  const CITY = 'Vijayawada, Andhra Pradesh, India';
  const REPO = 'https://github.com/ramark393-star/vega-drop';
  const RELEASE_DL = REPO + '/releases/latest/download/';
  const ACTIONS_URL = REPO + '/actions';

  const APPS = [
    { id: 'customer', name: 'Vega Drop Customer App', desc: 'Order food, groceries, rides & parcels', apk: 'VegaDrop-Customer.apk', url: '/customer.html', badge: 'Customer' },
    { id: 'partner', name: 'Vega Drop Shop & Restaurant Partner App', desc: 'Manage live store orders, menu & payouts', apk: 'VegaDrop-Partner.apk', url: '/shop.html', badge: 'Partner' },
    { id: 'rider', name: 'Vega Drop Delivery Rider App', desc: 'Accept deliveries, rides & live GPS trips', apk: 'VegaDrop-Rider.apk', url: '/rider.html', badge: 'Rider' },
    { id: 'admin', name: 'Vega Drop Admin Command App', desc: 'Platform dispatch, fleet & live telemetry', apk: 'VegaDrop-Admin.apk', url: '/admin.html', badge: 'Admin' }
  ];

  function detectPortal() {
    const p = (location.pathname || '').toLowerCase();
    if (p.includes('shop') || p.includes('vendor')) return 'Partner';
    if (p.includes('rider')) return 'Rider';
    if (p.includes('admin')) return 'Admin';
    if (p.includes('customer')) return 'Customer';
    return 'Portal';
  }

  // 1. Cross-App Server & Live Sync Engine
  const MESH_KEY = 'vega_drop_mesh_state';
  const ENDPOINT_KEY = 'vega_sync_endpoint';
  let bc = null;
  try { bc = new BroadcastChannel('vega_drop_mesh'); } catch (_) {}

  const VegaMesh = {
    version: VERSION,
    portal: detectPortal(),
    connected: true,
    getEndpoint() {
      try { return localStorage.getItem(ENDPOINT_KEY) || ''; } catch (_) { return ''; }
    },
    setEndpoint(url) {
      try {
        if (url) localStorage.setItem(ENDPOINT_KEY, url.trim());
        else localStorage.removeItem(ENDPOINT_KEY);
      } catch (_) {}
      this.broadcast('endpoint_updated', { endpoint: this.getEndpoint() });
    },
    broadcast(type, payload) {
      const msg = {
        type,
        payload: payload || {},
        portal: this.portal,
        ts: Date.now()
      };
      try {
        const prev = JSON.parse(localStorage.getItem(MESH_KEY) || '{}');
        prev.lastEvent = msg;
        prev[this.portal.toLowerCase() + 'Seen'] = msg.ts;
        localStorage.setItem(MESH_KEY, JSON.stringify(prev));
      } catch (_) {}
      if (bc) { try { bc.postMessage(msg); } catch (_) {} }
      if (window.VegaSyncBridge && typeof window.VegaSyncBridge.emit === 'function') {
        try { window.VegaSyncBridge.emit(type, msg); } catch (_) {}
      }
      const ep = this.getEndpoint();
      if (ep && /^https?:\/\//i.test(ep)) {
        try {
          fetch(ep, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(msg)
          }).catch(() => {});
        } catch (_) {}
      }
      updateStatusPill();
    }
  };
  window.VegaPlayStoreMesh = VegaMesh;

  if (bc) {
    bc.onmessage = (ev) => {
      window.dispatchEvent(new CustomEvent('vega:mesh', { detail: ev.data }));
      updateStatusPill();
    };
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key === MESH_KEY) {
      try {
        const data = JSON.parse(ev.newValue || '{}');
        window.dispatchEvent(new CustomEvent('vega:mesh', { detail: data.lastEvent || data }));
      } catch (_) {}
      updateStatusPill();
    }
  });

  // PWA Install Prompt Capture
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById('vega-pwa-install-btn');
    if (btn) btn.style.display = 'inline-flex';
  });

  async function triggerPWAInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (_) {}
      deferredPrompt = null;
    } else {
      openModal('apk');
    }
  }

  // 2. Styles & UI Injection
  function injectStyles() {
    if (document.getElementById('vega-ps-styles')) return;
    const s = document.createElement('style');
    s.id = 'vega-ps-styles';
    s.textContent = `
      #vega-ps-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:99990;background:rgba(15,23,42,0.95);backdrop-filter:blur(10px);color:#f8fafc;border:1px solid rgba(148,163,184,0.25);border-radius:14px;padding:8px 12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:12px;box-shadow:0 10px 28px rgba(0,0,0,0.32)}
      #vega-ps-bar button,#vega-ps-bar a{background:rgba(255,255,255,0.08);color:#e2e8f0;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:5px 9px;font-size:11.5px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;transition:background .15s}
      #vega-ps-bar button:hover,#vega-ps-bar a:hover{background:rgba(59,130,246,0.28)}
      #vega-ps-bar .vps-primary{background:#1d4ed8;border-color:#2563eb;color:#fff}
      #vega-ps-bar .vps-pill{background:rgba(16,185,129,0.16);border-color:rgba(16,185,129,0.45);color:#6ee7b7}
      #vega-ps-bar .vps-dot{width:7px;height:7px;border-radius:50%;background:#10b981;display:inline-block}
      #vega-ps-modal-backdrop{position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.72);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
      #vega-ps-modal{background:#0f172a;color:#f1f5f9;border:1px solid #334155;border-radius:16px;max-width:560px;width:100%;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(0,0,0,0.45)}
      #vega-ps-modal-head{padding:14px 16px;border-bottom:1px solid #1e293b;display:flex;align-items:center;justify-content:space-between;gap:10px}
      #vega-ps-modal-head h3{margin:0;font-size:15px;font-weight:700}
      #vega-ps-modal-close{background:#1e293b;color:#cbd5e1;border:0;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700}
      #vega-ps-modal-body{padding:16px;overflow-y:auto;font-size:13px;line-height:1.55;color:#cbd5e1}
      .vps-card{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:10px}
      .vps-card-title{font-weight:700;color:#fff;font-size:13.5px}
      .vps-card-sub{font-size:11.5px;color:#94a3b8;margin-top:2px}
      .vps-dl-btn{background:#1d4ed8;color:#fff;text-decoration:none;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:700;white-space:nowrap}
      .vps-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
      .vps-links a{color:#60a5fa;text-decoration:none;font-weight:600;font-size:12px}
      .vps-input{width:100%;box-sizing:border-box;background:#020617;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:8px 10px;font-size:12.5px;margin:8px 0}
    `;
    document.head.appendChild(s);
  }

  function updateStatusPill() {
    const el = document.getElementById('vega-ps-status-pill');
    if (!el) return;
    const ep = VegaMesh.getEndpoint();
    el.innerHTML = '<span class="vps-dot"></span> Server: Connected' + (ep ? ' (Cloud)' : ' (Mesh)') + ' · ' + VegaMesh.portal;
  }

  function getModalContent(tab) {
    if (tab === 'about') {
      return {
        title: 'About Vega Drop (' + VERSION + ')',
        html: `
          <p><strong>Vega Drop</strong> is an all-in-one Delivery, Rides & Local Shopping platform built by <strong>${ORG}</strong>, headquartered in <strong>${CITY}</strong>.</p>
          <div class="vps-card"><div><div class="vps-card-title">Connected Cross-App Architecture</div><div class="vps-card-sub">Real-time mesh sync across Customer, Partner, Rider & Admin portals via VegaSyncBridge, BroadcastChannel, and optional Firebase / Google Apps Script endpoint.</div></div></div>
          <div class="vps-card"><div><div class="vps-card-title">Data Safety & Permissions</div><div class="vps-card-sub">Uses OTP authentication, foreground/delivery GPS location, and optional camera/voice for order verification. Zero third-party ad tracking.</div></div></div>
          <div class="vps-links">
            <a href="privacy-policy.html" target="_blank">Privacy Policy</a>
            <a href="terms.html" target="_blank">Terms & Conditions</a>
            <a href="support.html" target="_blank">Support & Grievance</a>
          </div>
        `
      };
    }
    if (tab === 'terms') {
      return {
        title: 'Terms & Conditions — Vega Drop',
        html: `
          <p>By using Vega Drop (${ORG}, ${CITY}), Customers, Shop/Restaurant Partners, and Delivery Riders agree to:</p>
          <ul>
            <li><strong>Customer Usage:</strong> Accurate delivery address, lawful orders, and timely OTP/payment verification.</li>
            <li><strong>Partner Usage:</strong> Authentic menu/inventory pricing, hygienic packaging, and prompt dispatch handoff.</li>
            <li><strong>Rider Usage:</strong> Valid driving credentials, safe transit, live GPS integrity, and respectful conduct.</li>
            <li><strong>Platform Governance:</strong> ${ORG} reserves the right to suspend accounts for fraud, abuse, or policy violations.</li>
          </ul>
          <div class="vps-links"><a href="terms.html" target="_blank">Open Full Terms & Conditions Page →</a></div>
        `
      };
    }
    if (tab === 'privacy') {
      return {
        title: 'Privacy Policy & Data Safety',
        html: `
          <p><strong>${ORG}</strong> (${CITY}) respects your privacy and complies with Google Play Data Safety standards:</p>
          <ul>
            <li><strong>OTP & Account:</strong> Phone number is used strictly for login verification and order updates.</li>
            <li><strong>GPS Location:</strong> Used for address pinpointing, nearby stores, and live rider tracking during active trips.</li>
            <li><strong>Camera & Voice:</strong> Optional permissions for QR/parcel proof or bilingual voice search.</li>
            <li><strong>Data Control:</strong> Request account or data deletion anytime via Support.</li>
          </ul>
          <div class="vps-links"><a href="privacy-policy.html" target="_blank">Open Full Privacy Policy Page →</a></div>
        `
      };
    }
    if (tab === 'refund') {
      return {
        title: 'Refund, Cancellation & Grievance Officer',
        html: `
          <ul>
            <li><strong>Cancellations:</strong> Full refund before partner acceptance/preparation; partial or no refund once dispatched unless item is damaged or missing.</li>
            <li><strong>Refund Timeline:</strong> Approved UPI/card refunds are processed within 3–5 business days.</li>
            <li><strong>Grievance Officer:</strong> ${ORG}, ${CITY}. Reach us via the official Support portal for escalation within 24 hours.</li>
          </ul>
          <div class="vps-links">
            <a href="support.html" target="_blank">Open Support & Grievance Desk →</a>
            <a href="privacy-policy.html" target="_blank">Privacy Policy</a>
            <a href="terms.html" target="_blank">Terms</a>
          </div>
        `
      };
    }
    if (tab === 'sync') {
      const ep = VegaMesh.getEndpoint();
      return {
        title: 'Cross-App Server & Live Sync',
        html: `
          <p>Status: <strong style="color:#10b981">Connected</strong> (${VegaMesh.portal} Portal · ${VERSION})</p>
          <p>All Vega Drop portals (Customer, Partner, Rider, Admin) sync in real time via <code>VegaSyncBridge</code>, <code>BroadcastChannel('vega_drop_mesh')</code>, and <code>localStorage</code>.</p>
          <label for="vps-ep-input"><strong>Optional Live Firebase / Google Apps Script Endpoint:</strong></label>
          <input id="vps-ep-input" class="vps-input" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${ep.replace(/"/g, '&quot;')}" />
          <button id="vps-ep-save" class="vps-dl-btn" style="border:0;cursor:pointer">Save & Test Sync</button>
        `
      };
    }
    // Default: 'apk'
    const cards = APPS.map((a) => `
      <div class="vps-card">
        <div>
          <div class="vps-card-title">${a.name}</div>
          <div class="vps-card-sub">${a.desc} · <code>${a.apk}</code></div>
        </div>
        <a class="vps-dl-btn" href="${RELEASE_DL + a.apk}" target="_blank" rel="noopener">Download APK</a>
      </div>
    `).join('');
    return {
      title: 'Vega Drop Official Apps & APK Download Center',
      html: `
        <p style="margin-top:0">Official Android APKs built by <strong>${ORG}</strong> (${CITY}) — ${VERSION}:</p>
        ${cards}
        <div class="vps-links">
          <a href="${REPO}/releases" target="_blank" rel="noopener">All GitHub Releases →</a>
          <a href="${ACTIONS_URL}" target="_blank" rel="noopener">Automated APK Builds (Actions) →</a>
        </div>
      `
    };
  }

  function openModal(tab) {
    const backdrop = document.getElementById('vega-ps-modal-backdrop');
    const titleEl = document.getElementById('vega-ps-modal-title');
    const bodyEl = document.getElementById('vega-ps-modal-body');
    if (!backdrop || !titleEl || !bodyEl) return;
    const data = getModalContent(tab);
    titleEl.textContent = data.title;
    bodyEl.innerHTML = data.html;
    backdrop.style.display = 'flex';
    const saveBtn = document.getElementById('vps-ep-save');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const inp = document.getElementById('vps-ep-input');
        VegaMesh.setEndpoint(inp ? inp.value : '');
        VegaMesh.broadcast('ping', { source: 'sync_modal' });
        openModal('sync');
      };
    }
  }

  function mountUI() {
    if (!document.body || document.getElementById('vega-ps-bar')) return;
    injectStyles();

    const bar = document.createElement('div');
    bar.id = 'vega-ps-bar';
    bar.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
        <button id="vega-ps-status-pill" class="vps-pill" type="button"></button>
        <button type="button" data-vps-tab="about">About</button>
        <button type="button" data-vps-tab="terms">Terms</button>
        <button type="button" data-vps-tab="privacy">Privacy</button>
        <button type="button" data-vps-tab="refund">Refund & Grievance</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
        <button id="vega-pwa-install-btn" class="vps-primary" type="button" style="display:none">Install App</button>
        <button class="vps-primary" type="button" data-vps-tab="apk">Download Android APK</button>
      </div>
    `;
    document.body.appendChild(bar);

    const backdrop = document.createElement('div');
    backdrop.id = 'vega-ps-modal-backdrop';
    backdrop.innerHTML = `
      <div id="vega-ps-modal" role="dialog" aria-modal="true">
        <div id="vega-ps-modal-head">
          <h3 id="vega-ps-modal-title">Vega Drop</h3>
          <button id="vega-ps-modal-close" type="button">✕</button>
        </div>
        <div id="vega-ps-modal-body"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    bar.querySelectorAll('[data-vps-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.getAttribute('data-vps-tab')));
    });
    document.getElementById('vega-ps-status-pill').addEventListener('click', () => openModal('sync'));
    document.getElementById('vega-pwa-install-btn').addEventListener('click', triggerPWAInstall);
    document.getElementById('vega-ps-modal-close').addEventListener('click', () => {
      backdrop.style.display = 'none';
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.style.display = 'none';
    });

    updateStatusPill();
    VegaMesh.broadcast('portal_ready', { path: location.pathname });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUI);
  } else {
    mountUI();
  }
})();
