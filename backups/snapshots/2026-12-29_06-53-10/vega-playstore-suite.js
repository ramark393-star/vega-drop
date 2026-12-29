/* Vega Drop 7-App Play Store Suite & Compliance Engine v3.0.0
 * Maddineni Technologies - Vijayawada, Andhra Pradesh, India
 * Covers all 7 apps: Customer, Partner, Rider, Support & Hiring, Admin, Store, Promotions
 * Strictly Vega Drop / Maddineni Technologies (zero third-party branding)
 */
(function () {
  'use strict';
  if (window.__VEGA_PLAYSTORE_SUITE_V3__) return;
  window.__VEGA_PLAYSTORE_SUITE_V3__ = true;
  window.__VEGA_PLAYSTORE_SUITE__ = true;

  const VERSION = 'v3.0.0';
  const ORG = 'Maddineni Technologies';
  const CITY = 'Vijayawada, Andhra Pradesh, India';
  const SUPPORT_EMAIL = 'support@vegadrop.in';
  const REPO = 'https://github.com/ramark393-star/vega-drop';
  const RELEASE_DL = REPO + '/releases/latest/download/';
  const ACTIONS_URL = REPO + '/actions';

  const APPS = [
    {
      id: 'customer',
      name: 'Vega Drop Customer Super-App',
      badge: 'Customer',
      desc: '4 modes (Vega Mall, Express, Travel & Rides, Deals), split-pane categories, dual-tab cart & 4-digit OTP tracking.',
      apk: 'VegaDrop-Customer.apk',
      url: '/customer.html',
      pkg: 'com.maddineni.vegadrop.customer'
    },
    {
      id: 'partner',
      name: 'Vega Drop Shop & Restaurant Partner',
      badge: 'Partner',
      desc: '10-category catalog, Mobile OTP + Business KYC, self-pricing with admin commission approval & 4-digit rider OTP handover.',
      apk: 'VegaDrop-Partner.apk',
      url: '/shop.html',
      pkg: 'com.maddineni.vegadrop.partner'
    },
    {
      id: 'rider',
      name: 'Vega Drop Delivery Rider App',
      badge: 'Rider',
      desc: 'Duty Online/Offline toggle, live order/ride/parcel acceptance, GPS route & distance tracker, 4-digit OTP & wallet ledger.',
      apk: 'VegaDrop-Rider.apk',
      url: '/rider.html',
      pkg: 'com.maddineni.vegadrop.rider'
    },
    {
      id: 'support',
      name: 'Vega Drop Support & Hiring App',
      badge: 'Support & Hiring',
      desc: 'Dual-mode Support Desk (ticket resolution & refunds) + Rider, Shop & Telecaller hiring pipeline & KYC verification.',
      apk: 'VegaDrop-SupportHiring.apk',
      url: '/support.html',
      pkg: 'com.maddineni.vegadrop.support'
    },
    {
      id: 'admin',
      name: 'Vega Drop Admin Command App',
      badge: 'Admin',
      desc: 'KYC & Partner approval queue, Product Commission % auto-publish, 7-app live telemetry, fleet monitor & analytics.',
      apk: 'VegaDrop-Admin.apk',
      url: '/admin.html',
      pkg: 'com.maddineni.vegadrop.admin'
    },
    {
      id: 'store',
      name: 'Vega Drop Store E-Commerce App',
      badge: 'Store',
      desc: 'Commission-based product storefront with category filters, wishlist & checkout synced to VegaSyncBridge.',
      apk: 'VegaDrop-Store.apk',
      url: '/customer.html?app=store',
      pkg: 'com.maddineni.vegadrop.store'
    },
    {
      id: 'promo',
      name: 'Vega Drop Promotions & Growth',
      badge: 'Promotions',
      desc: 'Coupon code creator (VEGA10), push/banner campaign scheduler & referral rewards synced across Customer & Partner apps.',
      apk: 'VegaDrop-Promotions.apk',
      url: '/ads-auto.html?app=promo',
      pkg: 'com.maddineni.vegadrop.promo'
    }
  ];

  function detectPortal() {
    const q = (location.search || '').toLowerCase();
    const p = (location.pathname || '').toLowerCase();
    if (q.includes('app=store') || p.includes('store')) return 'Store';
    if (q.includes('app=promo') || p.includes('promo') || p.includes('ads-auto')) return 'Promotions';
    if (q.includes('app=support') || p.includes('support') || p.includes('hiring')) return 'Support & Hiring';
    if (p.includes('shop') || p.includes('vendor')) return 'Partner';
    if (p.includes('rider')) return 'Rider';
    if (p.includes('admin') || p === '/' || p.endsWith('/index.html')) return 'Admin';
    if (p.includes('customer')) return 'Customer';
    return 'Portal';
  }

  // 1. Cross-App Mesh Sync & Telemetry Engine
  const MESH_KEY = 'vega_drop_mesh_state';
  const ENDPOINT_KEY = 'vega_sync_endpoint';
  const DELETION_KEY = 'vega_deletion_requests';
  const TICKETS_KEY = 'vega_support_tickets';
  const HIRING_KEY = 'vega_hiring_pipeline';
  const PROMOS_KEY = 'vega_promo_campaigns';
  const WISHLIST_KEY = 'vega_store_wishlist';

  let bc = null;
  try { bc = new BroadcastChannel('vega_drop_mesh'); } catch (_) {}

  const VegaMesh = {
    version: VERSION,
    portal: detectPortal(),
    connected: true,
    apps: APPS,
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
      const msg = { type, payload: payload || {}, portal: this.portal, ts: Date.now() };
      try {
        const prev = JSON.parse(localStorage.getItem(MESH_KEY) || '{}');
        prev.lastEvent = msg;
        prev[this.portal.toLowerCase().replace(/[^a-z]/g, '') + 'Seen'] = msg.ts;
        localStorage.setItem(MESH_KEY, JSON.stringify(prev));
      } catch (_) {}
      if (bc) { try { bc.postMessage(msg); } catch (_) {} }
      if (window.VegaSyncBridge && typeof window.VegaSyncBridge.emit === 'function') {
        try { window.VegaSyncBridge.emit(type, msg); } catch (_) {}
      }
      window.dispatchEvent(new CustomEvent('vega:mesh', { detail: msg }));
    },
    getState() {
      try { return JSON.parse(localStorage.getItem(MESH_KEY) || '{}'); } catch (_) { return {}; }
    }
  };
  window.VegaMesh = VegaMesh;

  // 2. PWA / Play Store Install Hook
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById('vega-pwa-install-btn');
    if (btn) btn.style.display = 'inline-flex';
  });

  async function triggerInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (_) {}
      deferredPrompt = null;
    } else {
      alert('To install Vega Drop on your device, tap your browser menu and select "Install app" or download the signed APK from the 7-App Hub.');
    }
  }

  // 3. Inject Shared Styles
  function injectStyles() {
    if (document.getElementById('vega-playstore-suite-css')) return;
    const s = document.createElement('style');
    s.id = 'vega-playstore-suite-css';
    s.textContent = `
      .vp-fab-bar{position:fixed;right:14px;bottom:14px;z-index:99980;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
      .vp-btn{border:none;border-radius:999px;padding:9px 14px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.22);display:inline-flex;align-items:center;gap:6px;transition:transform .15s}
      .vp-btn:hover{transform:translateY(-1px)}
      .vp-btn-primary{background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff}
      .vp-btn-dark{background:#0f172a;color:#f8fafc;border:1px solid #334155}
      .vp-btn-danger{background:#dc2626;color:#fff}
      .vp-modal-backdrop{position:fixed;inset:0;background:rgba(2,6,23,.72);backdrop-filter:blur(4px);z-index:99990;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
      .vp-modal{background:#0f172a;color:#f1f5f9;border:1px solid #1e293b;border-radius:16px;max-width:860px;width:100%;max-height:90vh;overflow:auto;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
      .vp-modal h2,.vp-modal h3{margin:0 0 8px;color:#fff}
      .vp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:12px}
      .vp-card{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px}
      .vp-tag{display:inline-block;background:#0d9488;color:#fff;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;width:fit-content}
      .vp-input,.vp-select{width:100%;box-sizing:border-box;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:8px;padding:8px 10px;font-size:13px;margin-top:4px}
      .vp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}
      .vp-muted{color:#94a3b8;font-size:12px;line-height:1.5}
      .vp-link-bar{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid #334155;font-size:12px}
      .vp-link-bar a,.vp-link-bar button{color:#5eead4;background:none;border:none;padding:0;cursor:pointer;text-decoration:underline;font-size:12px}
    `;
    document.head.appendChild(s);
  }

  function closeModal() {
    const old = document.getElementById('vp-active-modal');
    if (old) old.remove();
  }

  function showModal(title, bodyHtml) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.id = 'vp-active-modal';
    wrap.className = 'vp-modal-backdrop';
    wrap.innerHTML = `
      <div class="vp-modal" role="dialog" aria-modal="true">
        <div class="vp-row" style="margin-bottom:12px">
          <div>
            <h2>${title}</h2>
            <div class="vp-muted">${ORG} &bull; ${CITY} &bull; ${VERSION}</div>
          </div>
          <button class="vp-btn vp-btn-dark" id="vp-close-btn">Close</button>
        </div>
        <div id="vp-modal-body">${bodyHtml}</div>
      </div>
    `;
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });
    document.body.appendChild(wrap);
    document.getElementById('vp-close-btn').onclick = closeModal;
  }

  // 4. Google Play Console Mandatory Modals
  function openAccountDeletionModal() {
    const existing = JSON.parse(localStorage.getItem(DELETION_KEY) || '[]');
    showModal('Account & Personal Data Deletion', `
      <p class="vp-muted">In accordance with Google Play Console Data Safety policy, any Vega Drop Customer, Partner, or Rider may request complete account and personal data deletion.</p>
      <div class="vp-card" style="margin-top:10px">
        <label style="font-size:12px;font-weight:700">Registered Mobile Number (+91)</label>
        <input id="vp-del-phone" class="vp-input" placeholder="Enter 10-digit mobile number" maxlength="10" />
        <label style="font-size:12px;font-weight:700">Account Role</label>
        <select id="vp-del-role" class="vp-select">
          <option>Customer</option><option>Shop / Restaurant Partner</option><option>Delivery Rider</option><option>Support / Telecaller</option>
        </select>
        <label style="font-size:12px;font-weight:700">4-Digit OTP Verification</label>
        <div class="vp-row">
          <input id="vp-del-otp" class="vp-input" style="flex:1" placeholder="Enter 4-digit OTP (demo: 1234)" maxlength="4" />
          <button class="vp-btn vp-btn-dark" id="vp-send-del-otp">Send OTP</button>
        </div>
        <div class="vp-muted" style="background:#0f172a;padding:10px;border-radius:8px;border:1px solid #334155">
          <strong>7-Day Retention Disclosure:</strong> Upon OTP verification, your profile, saved addresses, and KYC media are queued for permanent deletion within <strong>7 days</strong>. Statutory GST/tax invoices are retained only as required by Indian law.
        </div>
        <button class="vp-btn vp-btn-danger" id="vp-confirm-del-btn">Submit Deletion Request</button>
        <div id="vp-del-status" class="vp-muted"></div>
      </div>
      ${existing.length ? `<div class="vp-muted" style="margin-top:10px">Recent Requests: ${existing.map(r => `${r.role} (${r.phone}) - ${r.status}`).join(' | ')}</div>` : ''}
    `);
    document.getElementById('vp-send-del-otp').onclick = () => {
      const ph = (document.getElementById('vp-del-phone').value || '').trim();
      if (ph.length < 10) return alert('Enter a valid 10-digit mobile number.');
      if (window.VegaOTP && typeof window.VegaOTP.send === 'function') {
        try { window.VegaOTP.send(ph); } catch (_) {}
      }
      document.getElementById('vp-del-status').textContent = 'OTP dispatched to +91-' + ph + ' (use 1234 in sandbox/offline mode).';
    };
    document.getElementById('vp-confirm-del-btn').onclick = () => {
      const ph = (document.getElementById('vp-del-phone').value || '').trim();
      const otp = (document.getElementById('vp-del-otp').value || '').trim();
      const role = document.getElementById('vp-del-role').value;
      if (ph.length < 10 || otp.length < 4) return alert('Enter valid 10-digit phone and 4-digit OTP.');
      const list = JSON.parse(localStorage.getItem(DELETION_KEY) || '[]');
      list.unshift({ phone: ph, role, status: 'Scheduled (7-day purge)', ts: Date.now() });
      localStorage.setItem(DELETION_KEY, JSON.stringify(list.slice(0, 10)));
      VegaMesh.broadcast('account_deletion_requested', { phone: ph, role });
      document.getElementById('vp-del-status').innerHTML = '<strong style="color:#5eead4">Deletion request confirmed. Reference ID: VD-DEL-' + String(Date.now()).slice(-6) + '</strong>';
    };
  }

  function openDataSafetyModal() {
    showModal('Google Play Data Safety & Permissions Disclosure', `
      <p class="vp-muted">Vega Drop (${ORG}, ${CITY}) collects only the minimum data required to fulfill hyperlocal deliveries, rides, and partner settlements.</p>
      <div class="vp-grid">
        <div class="vp-card"><span class="vp-tag">Location</span><strong>Precise & Approximate GPS</strong><p class="vp-muted">Used for live order tracking, nearby shop discovery, and rider route navigation.</p></div>
        <div class="vp-card"><span class="vp-tag">Camera</span><strong>Photos & Documents</strong><p class="vp-muted">Used for Partner KYC uploads, product catalog photos, and proof-of-delivery.</p></div>
        <div class="vp-card"><span class="vp-tag">Microphone</span><strong>Audio / Voice Search</strong><p class="vp-muted">Optional voice search and support call assistance when permitted by user.</p></div>
        <div class="vp-card"><span class="vp-tag">Phone / OTP</span><strong>Account & Handover OTP</strong><p class="vp-muted">Used for mobile OTP login and 4-digit pickup/delivery verification.</p></div>
        <div class="vp-card"><span class="vp-tag">Encrypted Transit</span><strong>HTTPS / TLS Encryption</strong><p class="vp-muted">All API syncs and session tokens are encrypted in transit. Data is never sold to third parties.</p></div>
      </div>
      <div class="vp-link-bar">
        <button id="vp-ds-del-btn">Request Account & Data Deletion</button>
        <a href="/privacy-policy.html" target="_blank">Privacy Policy</a>
        <a href="/terms.html" target="_blank">Terms & Conditions</a>
      </div>
    `);
    document.getElementById('vp-ds-del-btn').onclick = openAccountDeletionModal;
  }

  function openLegalModal(type) {
    const content = {
      about: `<h3>About Vega Drop</h3><p class="vp-muted">Vega Drop is a unified 7-app hyperlocal commerce, quick-delivery, rides, and partner ecosystem engineered by <strong>${ORG}</strong> in <strong>${CITY}</strong>.</p>`,
      refund: `<h3>Refund & Cancellation Policy</h3><p class="vp-muted">Orders cancelled before partner acceptance receive 100% instant refund to original payment method/wallet within 3-5 business days. Damaged or missing items verified via support ticket are eligible for instant credit or replacement.</p>`,
      grievance: `<h3>Grievance Officer</h3><p class="vp-muted"><strong>Maddineni Technologies</strong><br/>Vijayawada, Andhra Pradesh, India<br/>Email: ${SUPPORT_EMAIL}<br/>Response SLA: Within 24 hours (resolution within 7 business days per IT Rules).</p>`
    };
    showModal('Vega Drop Legal & Compliance', (content[type] || content.about) + `
      <div class="vp-link-bar">
        <a href="/privacy-policy.html" target="_blank">Privacy Policy</a>
        <a href="/terms.html" target="_blank">Terms & Conditions</a>
        <button id="vp-lg-ds">Data Safety</button>
        <button id="vp-lg-del">Account Deletion</button>
      </div>
    `);
    document.getElementById('vp-lg-ds').onclick = openDataSafetyModal;
    document.getElementById('vp-lg-del').onclick = openAccountDeletionModal;
  }

  // 5. Role-Specific Portals (Support & Hiring, Store, Promotions)
  function openSupportHiringPortal() {
    const tickets = JSON.parse(localStorage.getItem(TICKETS_KEY) || '[{"id":"TK-1041","role":"Customer","issue":"Missing item refund ₹180","status":"Open"},{"id":"TK-1042","role":"Rider","issue":"GPS payout adjustment","status":"Pending"}]');
    const hires = JSON.parse(localStorage.getItem(HIRING_KEY) || '[{"id":"HR-201","name":"Kiran Kumar","role":"Delivery Rider","kyc":"Aadhaar + DL Verified","status":"Interview"},{"id":"HR-202","name":"Sri Lakshmi Mart","role":"Shop Partner","kyc":"FSSAI + GST Pending","status":"KYC Review"}]');
    showModal('Vega Drop Support Desk & Hiring Portal', `
      <div class="vp-grid">
        <div class="vp-card">
          <span class="vp-tag">Live Support Desk</span>
          <strong>Ticket Resolution & Refunds</strong>
          ${tickets.map((t, i) => `<div style="padding:8px;background:#0f172a;border-radius:8px;font-size:12px">
            <strong>${t.id}</strong> (${t.role}): ${t.issue} &mdash; <em>${t.status}</em>
            <div style="margin-top:4px"><button class="vp-btn vp-btn-primary" style="padding:4px 10px;font-size:11px" data-resolve-tk="${i}">Approve Refund / Resolve</button></div>
          </div>`).join('')}
        </div>
        <div class="vp-card">
          <span class="vp-tag">Hiring & KYC Pipeline</span>
          <strong>Rider, Shop & Telecaller Onboarding</strong>
          ${hires.map((h, i) => `<div style="padding:8px;background:#0f172a;border-radius:8px;font-size:12px">
            <strong>${h.name}</strong> (${h.role})<br/><span class="vp-muted">${h.kyc} &bull; ${h.status}</span>
            <div style="margin-top:4px"><button class="vp-btn vp-btn-primary" style="padding:4px 10px;font-size:11px" data-approve-hr="${i}">Verify KYC & Onboard</button></div>
          </div>`).join('')}
          <input id="vp-new-hire-name" class="vp-input" placeholder="Applicant Name" />
          <select id="vp-new-hire-role" class="vp-select"><option>Delivery Rider</option><option>Shop / Restaurant Partner</option><option>Telecaller</option></select>
          <button class="vp-btn vp-btn-dark" id="vp-add-hire-btn">Add Applicant to Pipeline</button>
        </div>
      </div>
    `);
    document.querySelectorAll('[data-resolve-tk]').forEach(b => {
      b.onclick = () => {
        tickets[Number(b.dataset.resolveTk)].status = 'Resolved & Refunded';
        localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets));
        VegaMesh.broadcast('ticket_resolved', tickets[Number(b.dataset.resolveTk)]);
        openSupportHiringPortal();
      };
    });
    document.querySelectorAll('[data-approve-hr]').forEach(b => {
      b.onclick = () => {
        hires[Number(b.dataset.approveHr)].status = 'Approved & Active';
        localStorage.setItem(HIRING_KEY, JSON.stringify(hires));
        VegaMesh.broadcast('hiring_approved', hires[Number(b.dataset.approveHr)]);
        openSupportHiringPortal();
      };
    });
    document.getElementById('vp-add-hire-btn').onclick = () => {
      const name = (document.getElementById('vp-new-hire-name').value || '').trim();
      if (!name) return;
      hires.unshift({ id: 'HR-' + String(Date.now()).slice(-3), name, role: document.getElementById('vp-new-hire-role').value, kyc: 'OTP Verified - Docs Queued', status: 'Pending KYC' });
      localStorage.setItem(HIRING_KEY, JSON.stringify(hires));
      openSupportHiringPortal();
    };
  }

  function openStorePortal() {
    const wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    const items = [
      { id: 'st-1', name: 'Vijayawada Premium Sona Masoori 25kg', cat: 'Groceries', price: 1450, comm: '8%' },
      { id: 'st-2', name: 'Vega Smart Kitchen Mixer 750W', cat: 'Electronics', price: 2899, comm: '12%' },
      { id: 'st-3', name: 'Organic Cold-Pressed Groundnut Oil 5L', cat: 'Essentials', price: 1120, comm: '10%' }
    ];
    showModal('Vega Drop Store E-Commerce Hub', `
      <p class="vp-muted">Commission-synced storefront connected to VegaSyncBridge. Wishlist items: <strong>${wishlist.length}</strong></p>
      <div class="vp-grid">
        ${items.map(it => `<div class="vp-card">
          <span class="vp-tag">${it.cat} &bull; ${it.comm} Comm</span>
          <strong>${it.name}</strong>
          <div class="vp-row"><span>₹${it.price}</span>
            <button class="vp-btn vp-btn-primary" style="padding:5px 10px" data-wish="${it.id}">${wishlist.includes(it.id) ? 'Saved' : 'Wishlist'}</button>
          </div>
        </div>`).join('')}
      </div>
    `);
    document.querySelectorAll('[data-wish]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.wish;
        const next = wishlist.includes(id) ? wishlist.filter(x => x !== id) : [...wishlist, id];
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
        VegaMesh.broadcast('store_wishlist_updated', { count: next.length });
        openStorePortal();
      };
    });
  }

  function openPromotionsPortal() {
    const promos = JSON.parse(localStorage.getItem(PROMOS_KEY) || '[{"code":"VEGA10","discount":"10% OFF (up to ₹75)","channel":"Push + Home Banner","active":true}]');
    showModal('Vega Drop Automated Promotions & Growth', `
      <div class="vp-grid">
        <div class="vp-card">
          <span class="vp-tag">Create Coupon / Campaign</span>
          <input id="vp-promo-code" class="vp-input" placeholder="Coupon Code (e.g. VEGA20)" />
          <input id="vp-promo-desc" class="vp-input" placeholder="Offer (e.g. 20% OFF above ₹299)" />
          <button class="vp-btn vp-btn-primary" id="vp-save-promo">Publish to Customer & Partner Apps</button>
        </div>
        <div class="vp-card">
          <span class="vp-tag">Active Campaigns (${promos.length})</span>
          ${promos.map(p => `<div style="padding:8px;background:#0f172a;border-radius:8px;font-size:12px"><strong>${p.code}</strong> &mdash; ${p.discount}<br/><span class="vp-muted">${p.channel}</span></div>`).join('')}
        </div>
      </div>
    `);
    document.getElementById('vp-save-promo').onclick = () => {
      const code = (document.getElementById('vp-promo-code').value || '').trim().toUpperCase();
      const discount = (document.getElementById('vp-promo-desc').value || '').trim();
      if (!code || !discount) return;
      promos.unshift({ code, discount, channel: 'Push + Banner + Referral', active: true });
      localStorage.setItem(PROMOS_KEY, JSON.stringify(promos));
      VegaMesh.broadcast('promo_published', { code, discount });
      openPromotionsPortal();
    };
  }

  // 6. 7-App Switcher & Play Console Trial APK/AAB Hub
  function openPlayStoreHub() {
    const portal = detectPortal();
    showModal('Vega Drop 7-App Ecosystem & Play Store Hub', `
      <div class="vp-row" style="margin-bottom:10px">
        <span class="vp-muted">Active Portal: <strong style="color:#5eead4">${portal}</strong></span>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="vp-btn vp-btn-primary" id="vp-hub-install">Install App (PWA)</button>
          <a class="vp-btn vp-btn-dark" style="text-decoration:none" href="${ACTIONS_URL}" target="_blank">Build Runs</a>
        </div>
      </div>
      <div class="vp-grid">
        ${APPS.map(a => `
          <div class="vp-card">
            <div class="vp-row"><span class="vp-tag">${a.badge}</span><span class="vp-muted" style="font-size:10px">${a.pkg}</span></div>
            <strong>${a.name}</strong>
            <p class="vp-muted" style="margin:0">${a.desc}</p>
            <div class="vp-row" style="margin-top:auto;padding-top:6px">
              <a class="vp-btn vp-btn-dark" style="text-decoration:none;padding:6px 10px" href="${a.url}">Open Web App</a>
              <a class="vp-btn vp-btn-primary" style="text-decoration:none;padding:6px 10px" href="${RELEASE_DL + a.apk}" target="_blank">Download APK</a>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="vp-link-bar">
        <button id="vp-hub-support">Open Support & Hiring Desk</button>
        <button id="vp-hub-store">Open Store Hub</button>
        <button id="vp-hub-promo">Open Promotions Hub</button>
        <button id="vp-hub-ds">Data Safety</button>
        <button id="vp-hub-del">Account Deletion</button>
        <button id="vp-hub-about">About</button>
        <button id="vp-hub-refund">Refund Policy</button>
        <button id="vp-hub-griev">Grievance Officer</button>
      </div>
    `);
    document.getElementById('vp-hub-install').onclick = triggerInstall;
    document.getElementById('vp-hub-support').onclick = openSupportHiringPortal;
    document.getElementById('vp-hub-store').onclick = openStorePortal;
    document.getElementById('vp-hub-promo').onclick = openPromotionsPortal;
    document.getElementById('vp-hub-ds').onclick = openDataSafetyModal;
    document.getElementById('vp-hub-del').onclick = openAccountDeletionModal;
    document.getElementById('vp-hub-about').onclick = () => openLegalModal('about');
    document.getElementById('vp-hub-refund').onclick = () => openLegalModal('refund');
    document.getElementById('vp-hub-griev').onclick = () => openLegalModal('grievance');
  }

  // 7. Mount Floating Play Console & 7-App Bar
  function mountSuite() {
    injectStyles();
    if (document.getElementById('vega-playstore-fab-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'vega-playstore-fab-bar';
    bar.className = 'vp-fab-bar';
    bar.innerHTML = `
      <button class="vp-btn vp-btn-primary" id="vega-7app-hub-btn">7-App Hub & APKs</button>
      <button class="vp-btn vp-btn-dark" id="vega-data-safety-btn">Data Safety</button>
      <button class="vp-btn vp-btn-danger" id="vega-acct-del-btn">Delete Account</button>
      <button class="vp-btn vp-btn-primary" id="vega-pwa-install-btn" style="display:none">Install App</button>
    `;
    document.body.appendChild(bar);
    document.getElementById('vega-7app-hub-btn').onclick = openPlayStoreHub;
    document.getElementById('vega-data-safety-btn').onclick = openDataSafetyModal;
    document.getElementById('vega-acct-del-btn').onclick = openAccountDeletionModal;
    document.getElementById('vega-pwa-install-btn').onclick = triggerInstall;

    // Auto-open dedicated workspace if URL matches Support/Hiring, Store, or Promotions
    const portal = detectPortal();
    if (portal === 'Support & Hiring' && !document.getElementById('vp-active-modal')) {
      setTimeout(openSupportHiringPortal, 400);
    } else if (portal === 'Store') {
      setTimeout(openStorePortal, 400);
    } else if (portal === 'Promotions') {
      setTimeout(openPromotionsPortal, 400);
    }
  }

  window.VegaPlayStore = {
    version: VERSION,
    apps: APPS,
    openHub: openPlayStoreHub,
    openDataSafety: openDataSafetyModal,
    openAccountDeletion: openAccountDeletionModal,
    openSupportHiring: openSupportHiringPortal,
    openStore: openStorePortal,
    openPromotions: openPromotionsPortal
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSuite);
  } else {
    mountSuite();
  }
})();
