/* Vega Drop - Admin Pro Suite & Native App Polish | Maddineni Technologies */
(function () {
  'use strict';

  const BRAND = {
    name: 'Vega Drop',
    company: 'Maddineni Technologies',
    themeColor: '#1d4ed8'
  };

  const KEYS = {
    KYC_QUEUE: 'vega_partner_kyc_queue',
    PARTNERS: 'vega_partners',
    PRODUCTS: 'vega_partner_products',
    LIVE_CATALOG: 'vega_live_catalog',
    ORDERS: 'vega_orders',
    ZONES: 'vega_service_zones',
    COMMISSION_DEFAULTS: 'vega_commission_defaults'
  };

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStore(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      if (window.VegaSyncBridge && typeof window.VegaSyncBridge.publish === 'function') {
        window.VegaSyncBridge.publish(key, val);
      } else if (window.VegaSyncBridge && typeof window.VegaSyncBridge.set === 'function') {
        window.VegaSyncBridge.set(key, val);
      }
      window.dispatchEvent(new CustomEvent('vega:sync', { detail: { key, value: val } }));
    } catch (_) {}
  }

  function haptic() {
    try {
      if (navigator.vibrate) navigator.vibrate(10);
    } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 1. Native Google Play Store-grade App Polish across ALL portals
  function applyNativeAppPolish() {
    // True 1x mobile viewport scale
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      document.head.appendChild(vp);
    }
    vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';

    // Crisp system status bar theme-color (#1d4ed8)
    let tc = document.querySelector('meta[name="theme-color"]');
    if (!tc) {
      tc = document.createElement('meta');
      tc.name = 'theme-color';
      document.head.appendChild(tc);
    }
    tc.content = BRAND.themeColor;

    // Material-3 touch feedback & zero-clutter production polish CSS
    if (!document.getElementById('vega-native-polish-style')) {
      const style = document.createElement('style');
      style.id = 'vega-native-polish-style';
      style.textContent = `
        * { -webkit-tap-highlight-color: transparent; }
        html, body { overscroll-behavior-y: contain; }
        button, .vp-btn, [role="button"], a.btn {
          transition: transform 0.12s cubic-bezier(0.2, 0, 0, 1), opacity 0.12s ease;
        }
        button:active, .vp-btn:active, [role="button"]:active, a.btn:active {
          transform: scale(0.97);
          opacity: 0.92;
        }
        [data-action="test-sound"], [data-action="toggle-mute"] { display: none !important; }
        #vega-net-toast {
          position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%) translateY(80px);
          z-index: 99999; padding: 10px 18px; border-radius: 999px; font: 600 13px/1.3 system-ui, sans-serif;
          color: #fff; background: #0f172a; box-shadow: 0 8px 24px rgba(15,23,42,0.25);
          opacity: 0; pointer-events: none; transition: transform 0.25s ease, opacity 0.25s ease;
        }
        #vega-net-toast.show { transform: translateX(-50%) translateY(0); opacity: 1; }
        #vega-net-toast.offline { background: #dc2626; }
        #vega-net-toast.online { background: #16a34a; }
      `;
      document.head.appendChild(style);
    }

    // Subtle haptic feedback on primary interactive controls
    if (!window.__vegaHapticBound) {
      window.__vegaHapticBound = true;
      document.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.closest('button, [role="button"], .vp-btn, .va-btn')) {
          haptic();
        }
      }, { passive: true });
    }

    // Offline / Online connection toast banner
    let toast = document.getElementById('vega-net-toast');
    if (!toast && document.body) {
      toast = document.createElement('div');
      toast.id = 'vega-net-toast';
      document.body.appendChild(toast);
    }
    function showNetToast(msg, cls) {
      if (!toast) return;
      toast.textContent = msg;
      toast.className = 'show ' + cls;
      clearTimeout(toast._t);
      toast._t = setTimeout(() => { toast.className = cls; }, 3200);
    }
    window.addEventListener('offline', () => showNetToast('Offline mode - changes will sync when reconnected', 'offline'));
    window.addEventListener('online', () => showNetToast('Back online - Vega Drop synced', 'online'));
  }

  // 2. Admin Command Suite (index.html / admin.html)
  function isAdminPortal() {
    const p = (window.location.pathname || '').toLowerCase();
    return p.endsWith('/admin.html') || p.endsWith('/index.html') || p === '/' || p.endsWith('/vega-drop/');
  }

  function getKycQueue() {
    const q = readStore(KEYS.KYC_QUEUE, []);
    const single = readStore('vega_partner_kyc', null);
    const list = Array.isArray(q) ? [...q] : [];
    if (single && single.shopName && !list.some(x => x.id === single.id || x.shopName === single.shopName)) {
      list.unshift({ id: single.id || 'kyc-local', status: single.status || 'Pending', ...single });
    }
    return list;
  }

  function getAllProducts() {
    const partnerProds = readStore(KEYS.PRODUCTS, []);
    const liveProds = readStore(KEYS.LIVE_CATALOG, []);
    const map = new Map();
    [...(Array.isArray(liveProds) ? liveProds : []), ...(Array.isArray(partnerProds) ? partnerProds : [])].forEach((p, idx) => {
      if (!p) return;
      const id = p.id || ('prod-' + idx);
      map.set(id, { id, commissionPct: 12, status: 'Pending Review', ...p });
    });
    return Array.from(map.values());
  }

  function getOrders() {
    const o = readStore(KEYS.ORDERS, []);
    const po = readStore('vega_partner_orders', []);
    return [...(Array.isArray(o) ? o : []), ...(Array.isArray(po) ? po : [])];
  }

  function getZones() {
    return readStore(KEYS.ZONES, [
      { id: 'z1', name: 'Food & Restaurants', active: true },
      { id: 'z2', name: 'Groceries & Mart', active: true },
      { id: 'z3', name: 'Pharmacy & Wellness', active: true },
      { id: 'z4', name: 'Parcel & Express', active: true }
    ]);
  }

  function mountAdminSuite() {
    if (!isAdminPortal() || document.getElementById('vega-admin-pro-suite')) return;

    const style = document.createElement('style');
    style.id = 'vega-admin-pro-style';
    style.textContent = `
      #vega-admin-pro-suite {
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        max-width: 1200px; margin: 20px auto; padding: 18px;
        background: #f8fafc; color: #0f172a; border-radius: 20px;
        border: 1px solid #e2e8f0; box-shadow: 0 10px 30px rgba(15,23,42,0.06);
      }
      .va-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
      .va-brand { display: flex; align-items: center; gap: 10px; }
      .va-badge { background: #1d4ed8; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
      .va-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 18px; }
      .va-kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; }
      .va-kpi-lbl { font-size: 12px; color: #64748b; font-weight: 600; }
      .va-kpi-val { font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px; }
      .va-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
      .va-tab { border: 1px solid #cbd5e1; background: #fff; color: #334155; padding: 8px 14px; border-radius: 12px; font-weight: 600; font-size: 13px; cursor: pointer; }
      .va-tab.active { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }
      .va-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; }
      .va-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
      .va-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .va-meta { font-size: 12px; color: #475569; line-height: 1.45; }
      .va-pill { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: #e0f2fe; color: #0369a1; }
      .va-pill.ok { background: #dcfce7; color: #15803d; }
      .va-pill.bad { background: #fee2e2; color: #b91c1c; }
      .va-btn { border: none; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
      .va-btn-pri { background: #1d4ed8; color: #fff; }
      .va-btn-ok { background: #16a34a; color: #fff; }
      .va-btn-bad { background: #dc2626; color: #fff; }
      .va-input { width: 74px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; font-weight: 600; }
      .va-empty { background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; padding: 20px; text-align: center; color: #64748b; font-size: 13px; }
    `;
    document.head.appendChild(style);

    const root = document.createElement('section');
    root.id = 'vega-admin-pro-suite';
    document.body.appendChild(root);

    let activeTab = 'kyc';

    function renderSuite() {
      const kycList = getKycQueue();
      const partners = readStore(KEYS.PARTNERS, []);
      const products = getAllProducts();
      const orders = getOrders();
      const zones = getZones();

      const activePartners = (Array.isArray(partners) ? partners : []).filter(p => p.status === 'Approved').length;
      const liveProducts = products.filter(p => p.published || p.status === 'Live').length;
      const activeOrders = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').length;
      const commRev = orders.reduce((acc, o) => acc + Number(o.platformCommission || (Number(o.total || 0) * 0.12)), 0);

      let bodyHtml = '';
      if (activeTab === 'kyc') {
        bodyHtml = kycList.length ? `<div class="va-grid">${kycList.map((k, i) => `
          <div class="va-card">
            <div class="va-row">
              <strong>${esc(k.shopName || k.businessName || 'Partner #' + (i + 1))}</strong>
              <span class="va-pill ${k.status === 'Approved' ? 'ok' : k.status === 'Rejected' ? 'bad' : ''}">${esc(k.status || 'Pending')}</span>
            </div>
            <div class="va-meta">
              Category: ${esc(k.category || 'General')}<br/>
              Owner: ${esc(k.ownerName || 'N/A')} | Mobile: ${esc(k.phone || k.mobile || 'N/A')}<br/>
              Address/GPS: ${esc(k.address || k.gps || 'Verified GPS')}<br/>
              Bank/UPI: ${esc(k.upi || k.bankAccount || 'On file')} | License/GST/FSSAI: ${esc(k.gst || k.fssai || k.license || 'Submitted')}
            </div>
            <div class="va-row">
              <button class="va-btn va-btn-ok" data-va-approve-kyc="${esc(k.id || i)}">Approve Partner</button>
              <button class="va-btn va-btn-bad" data-va-reject-kyc="${esc(k.id || i)}">Reject</button>
            </div>
          </div>
        `).join('')}</div>` : '<div class="va-empty">No partner KYC applications in queue yet.</div>';
      } else if (activeTab === 'catalog') {
        bodyHtml = products.length ? `<div class="va-grid">${products.map(p => `
          <div class="va-card">
            <div class="va-row">
              <strong>${esc(p.name || p.title || 'Unnamed Item')}</strong>
              <span class="va-pill ${p.published || p.status === 'Live' ? 'ok' : ''}">${esc(p.published ? 'Live on Customer App' : (p.status || 'Pending'))}</span>
            </div>
            <div class="va-meta">
              Partner: ${esc(p.partnerName || p.shopName || 'Partner')} | Category: ${esc(p.category || 'General')}<br/>
              Partner Price: Rs.${esc(p.price || 0)} | Final Price: Rs.${esc(Math.round(Number(p.price || 0) * (1 + Number(p.commissionPct || 12) / 100)))}
            </div>
            <div class="va-row">
              <label class="va-meta">Commission %
                <input class="va-input" type="number" min="0" max="50" value="${esc(p.commissionPct || 12)}" data-va-comm-input="${esc(p.id)}" />
              </label>
              <button class="va-btn va-btn-pri" data-va-publish-prod="${esc(p.id)}">Approve &amp; Publish to Customer App</button>
            </div>
          </div>
        `).join('')}</div>` : '<div class="va-empty">No partner products uploaded yet.</div>';
      } else {
        bodyHtml = `
          <div class="va-grid">
            <div class="va-card">
              <strong>Live Order Status Monitor (${orders.length})</strong>
              ${orders.length ? orders.slice(0, 8).map(o => `
                <div class="va-row va-meta">
                  <span>#${esc(o.id || 'ORD')} - ${esc(o.customerName || 'Customer')}</span>
                  <span class="va-pill">${esc(o.status || 'Active')}</span>
                </div>
              `).join('') : '<div class="va-meta">No active orders right now.</div>'}
            </div>
            <div class="va-card">
              <strong>Category &amp; Zone Availability Controls</strong>
              ${zones.map(z => `
                <div class="va-row">
                  <span class="va-meta">${esc(z.name)}</span>
                  <button class="va-btn ${z.active ? 'va-btn-ok' : 'va-btn-bad'}" data-va-toggle-zone="${esc(z.id)}">${z.active ? 'Active' : 'Paused'}</button>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      root.innerHTML = `
        <div class="va-top">
          <div class="va-brand">
            <h2 style="margin:0;font-size:18px;font-weight:800;">${BRAND.name} Admin Command Suite</h2>
            <span class="va-badge">${BRAND.company}</span>
          </div>
          <button class="va-btn va-btn-pri" data-va-refresh="1">Sync Now</button>
        </div>
        <div class="va-kpis">
          <div class="va-kpi"><div class="va-kpi-lbl">Active Partners</div><div class="va-kpi-val">${activePartners}</div></div>
          <div class="va-kpi"><div class="va-kpi-lbl">Live Products</div><div class="va-kpi-val">${liveProducts}</div></div>
          <div class="va-kpi"><div class="va-kpi-lbl">Active Orders</div><div class="va-kpi-val">${activeOrders}</div></div>
          <div class="va-kpi"><div class="va-kpi-lbl">Commission Revenue</div><div class="va-kpi-val">Rs.${Math.round(commRev)}</div></div>
        </div>
        <div class="va-tabs">
          <button class="va-tab ${activeTab === 'kyc' ? 'active' : ''}" data-va-tab="kyc">KYC &amp; Partner Queue (${kycList.length})</button>
          <button class="va-tab ${activeTab === 'catalog' ? 'active' : ''}" data-va-tab="catalog">Product Catalog &amp; Commission (${products.length})</button>
          <button class="va-tab ${activeTab === 'ops' ? 'active' : ''}" data-va-tab="ops">Live Operations &amp; Fleet</button>
        </div>
        ${bodyHtml}
      `;
    }

    root.addEventListener('click', function (e) {
      const tabBtn = e.target.closest('[data-va-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-va-tab');
        renderSuite();
        return;
      }
      if (e.target.closest('[data-va-refresh]')) {
        renderSuite();
        return;
      }
      const approveKyc = e.target.closest('[data-va-approve-kyc]');
      const rejectKyc = e.target.closest('[data-va-reject-kyc]');
      if (approveKyc || rejectKyc) {
        const id = (approveKyc || rejectKyc).getAttribute(approveKyc ? 'data-va-approve-kyc' : 'data-va-reject-kyc');
        const newStatus = approveKyc ? 'Approved' : 'Rejected';
        const q = getKycQueue().map((k, i) => (String(k.id || i) === String(id) ? { ...k, status: newStatus, reviewedAt: Date.now() } : k));
        writeStore(KEYS.KYC_QUEUE, q);
        const approvedList = q.filter(k => k.status === 'Approved');
        writeStore(KEYS.PARTNERS, approvedList);
        renderSuite();
        return;
      }
      const pubBtn = e.target.closest('[data-va-publish-prod]');
      if (pubBtn) {
        const id = pubBtn.getAttribute('data-va-publish-prod');
        const commInput = root.querySelector(`[data-va-comm-input="${CSS.escape(id)}"]`);
        const commPct = commInput ? Math.max(0, Math.min(50, Number(commInput.value || 12))) : 12;
        const all = getAllProducts().map(p => {
          if (String(p.id) !== String(id)) return p;
          const base = Number(p.price || 0);
          return {
            ...p,
            commissionPct: commPct,
            customerPrice: Math.round(base * (1 + commPct / 100)),
            published: true,
            status: 'Live'
          };
        });
        writeStore(KEYS.PRODUCTS, all);
        writeStore(KEYS.LIVE_CATALOG, all.filter(p => p.published || p.status === 'Live'));
        renderSuite();
        return;
      }
      const zoneBtn = e.target.closest('[data-va-toggle-zone]');
      if (zoneBtn) {
        const zid = zoneBtn.getAttribute('data-va-toggle-zone');
        const zones = getZones().map(z => (z.id === zid ? { ...z, active: !z.active } : z));
        writeStore(KEYS.ZONES, zones);
        renderSuite();
      }
    });

    window.addEventListener('storage', renderSuite);
    window.addEventListener('vega:sync', renderSuite);
    renderSuite();
  }

  function init() {
    applyNativeAppPolish();
    mountAdminSuite();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
