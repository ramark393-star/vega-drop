(function (global) {
  'use strict';

  const PORTALS = {
    customer: { title: 'Vega Drop Customer • కస్టమర్ పోర్టల్', badge: 'విజయవాడ • Vijayawada' },
    shop: { title: 'Vega Drop Shop • షాప్ పార్ట్‌నర్', badge: 'స్టోర్ • Store' },
    admin: { title: 'Vega Drop Admin • అడ్మిన్ కంట్రోల్', badge: 'లైవ్ • Live Ops' },
    support: { title: 'Vega Drop Support • సపోర్ట్ హబ్', badge: 'హెల్ప్‌డెస్క్ • Desk' }
  };

  const VIJAYAWADA_ZONES = [
    { id: 'benz-circle', label: 'Benz Circle • బెంజ్ సర్కిల్' },
    { id: 'mg-road', label: 'MG Road • ఎంజీ రోడ్' },
    { id: 'governorpet', label: 'Governorpet • గవర్నర్‌పేట్' },
    { id: 'patamata', label: 'Patamata • పటమట' },
    { id: 'auto-nagar', label: 'Auto Nagar • ఆటో నగర్' },
    { id: 'bhavanipuram', label: 'Bhavanipuram • భవానీపురం' },
    { id: 'gollapudi', label: 'Gollapudi • గొల్లపూడి' },
    { id: 'kanuru', label: 'Kanuru • కానూరు' }
  ];

  const SERVICES = [
    { id: 'bike', name: 'Bike • బైక్', base: 45 },
    { id: 'parcel', name: 'Parcel • పార్శిల్', base: 65 },
    { id: 'food', name: 'Food • ఫుడ్', base: 220 },
    { id: 'grocery', name: 'Grocery • కిరాణా', base: 340 },
    { id: 'shop', name: 'Shop • షాప్', base: 499 }
  ];

  function injectStyles() {
    if (document.getElementById('vega-portal-guard-css')) return;
    const s = document.createElement('style');
    s.id = 'vega-portal-guard-css';
    s.textContent = `
      html, body { overflow-x: hidden !important; max-width: 100vw !important; margin: 0; padding: 0; box-sizing: border-box; background: #0B0F19; color: #F8FAFC; }
      *, *::before, *::after { box-sizing: border-box; }
      body.is-logged-out .post-login-only,
      body.is-logged-out #menuBtn,
      body.is-logged-out #logoutBtn,
      body.is-logged-out #sideDrawer,
      body.is-logged-out #drawerBackdrop { display: none !important; }
      .vega-shell { width: 100%; max-width: 480px; margin: 0 auto; padding: 12px; font-family: system-ui, -apple-system, sans-serif; }
      .vega-card { background: #131C2E; color: #F8FAFC; border: 1px solid #263248; border-radius: 14px; padding: 14px; margin-bottom: 12px; }
      .vega-grid-5 { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; }
      .vega-btn { width: 100%; padding: 11px 14px; border-radius: 10px; border: 0; font-weight: 700; font-size: 14px; cursor: pointer; background: #FF6B00; color: #0B0F19; }
      .vega-btn:disabled { opacity: 0.65; cursor: not-allowed; }
      .vega-btn-sec { background: #1E293B; color: #E2E8F0; border: 1px solid #334155; font-weight: 600; }
      .vega-btn-success { background: #22C55E; color: #052E16; }
      .vega-input, .vega-select { width: 100%; padding: 11px; border-radius: 10px; border: 1px solid #334155; background: #0B0F19; color: #F8FAFC; font-size: 15px; margin-bottom: 10px; }
      .vega-ringing { animation: vegaPulse 1s infinite; border-color: #FF6B00 !important; }
      @keyframes vegaPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(255,107,0,.5); } 50% { box-shadow: 0 0 0 8px rgba(255,107,0,0); } }
    `;
    document.head.appendChild(s);
  }

  function getBridge() {
    global.VegaBridge = global.VegaBridge || global.VegaSyncBridge;
    return global.VegaBridge;
  }

  function getSession(portalId) {
    try { return JSON.parse(localStorage.getItem('vega_session_' + portalId) || 'null'); } catch (e) { return null; }
  }

  function setSession(portalId, sess) {
    if (sess) localStorage.setItem('vega_session_' + portalId, JSON.stringify(sess));
    else localStorage.removeItem('vega_session_' + portalId);
  }

  function applyAuthGuard(portalId) {
    const sess = getSession(portalId);
    const verified = Boolean(sess && sess.verified);
    document.body.classList.toggle('is-logged-out', !verified);
    return verified ? sess : null;
  }

  function initVegaPortal(portalId) {
    injectStyles();
    const bridge = getBridge();
    const meta = PORTALS[portalId] || PORTALS.customer;
    const root = document.getElementById('vega-app') || document.getElementById('appRoot') || document.body;

    root.innerHTML = `
      <div class="vega-shell">
        <div class="vega-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="min-width:0;">
            <strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${meta.title}</strong>
            <div style="font-size:12px;color:#94A3B8;">${meta.badge}</div>
          </div>
          <button id="vega-logout-btn" class="vega-btn vega-btn-sec post-login-only" style="width:auto;padding:6px 10px;">Logout • లాగ్అవుట్</button>
        </div>

        <div id="vega-auth-box" class="vega-card">
          <div id="vega-step-splash">
            <h3 style="margin:0 0 6px;">Vega Drop • వేగ డ్రాప్</h3>
            <p style="font-size:13px;color:#CBD5E1;margin:0 0 10px;">Vijayawada Hyperlocal Delivery • విజయవాడ హైపర్‌లోకల్ డెలివరీ</p>
            <input id="vega-phone" class="vega-input" type="tel" maxlength="10" placeholder="10-digit mobile • 10 అంకెల మొబైల్ నంబర్" />
            <button id="vega-send-otp" class="vega-btn" style="background:#FF6B00;color:#0B0F19;">Send WhatsApp OTP • OTP పంపండి</button>
          </div>
          <div id="vega-step-otp" style="display:none;margin-top:12px;">
            <input id="vega-otp-code" class="vega-input" type="text" maxlength="6" placeholder="6-digit OTP • 6 అంకెల OTP" />
            <button id="vega-verify-otp" class="vega-btn vega-btn-success">Verify & Enter • ధృవీకరించండి</button>
          </div>
          <div id="vega-auth-msg" style="font-size:13px;margin-top:10px;line-height:1.4;color:#FBBF24;"></div>
        </div>

        <div id="vega-portal-content" class="post-login-only"></div>
      </div>
    `;

    const authBox = document.getElementById('vega-auth-box');
    const msgEl = document.getElementById('vega-auth-msg');
    const sendBtn = document.getElementById('vega-send-otp');
    const stepOtp = document.getElementById('vega-step-otp');
    const logoutBtn = document.getElementById('vega-logout-btn');

    function syncUI() {
      const sess = applyAuthGuard(portalId);
      authBox.style.display = sess ? 'none' : 'block';
      if (sess) loadPortalData(portalId, sess);
    }

    sendBtn.onclick = async function () {
      const phone = document.getElementById('vega-phone').value.trim();
      stepOtp.style.display = 'none';
      if (!/^[6-9]\d{9}$/.test(phone)) {
        msgEl.style.color = '#F87171';
        msgEl.textContent = 'Enter valid 10-digit mobile • సరైన 10 అంకెల నంబర్ నమోదు చేయండి';
        return;
      }
      if (!bridge || typeof bridge.sendWhatsAppOtp !== 'function') {
        msgEl.style.color = '#F87171';
        msgEl.textContent = 'Bridge not loaded • పేజీని రీఫ్రెష్ చేయండి';
        return;
      }
      sendBtn.disabled = true;
      msgEl.style.color = '#FBBF24';
      msgEl.textContent = 'Sending WhatsApp OTP... • OTP పంపుతోంది...';

      try {
        const res = await bridge.sendWhatsAppOtp(phone, portalId);
        if (res && res.ok === true) {
          stepOtp.style.display = 'block';
          msgEl.style.color = '#4ADE80';
          msgEl.textContent = 'OTP sent on WhatsApp • వాట్సాప్‌లో OTP పంపబడింది';
        } else {
          stepOtp.style.display = 'none';
          msgEl.style.color = '#F87171';
          msgEl.textContent = 'OTP Failed: ' + ((res && (res.error || res.status)) || 'Server error');
        }
      } catch (err) {
        stepOtp.style.display = 'none';
        msgEl.style.color = '#F87171';
        msgEl.textContent = 'OTP Error: ' + (err && err.message ? err.message : 'Network error');
      } finally {
        sendBtn.disabled = false;
      }
    };

    document.getElementById('vega-verify-otp').onclick = async function () {
      const phone = document.getElementById('vega-phone').value.trim();
      const code = document.getElementById('vega-otp-code').value.trim();
      msgEl.style.color = '#FBBF24';
      msgEl.textContent = 'Verifying OTP... • ధృవీకరిస్తోంది...';

      const res = await bridge.verifyWhatsAppOtp(phone, code, portalId);
      if (!res || res.ok !== true) {
        msgEl.style.color = '#F87171';
        msgEl.textContent = (res && res.error) || 'Invalid OTP • చెల్లని OTP';
        return;
      }

      setSession(portalId, { phone: res.phone, portal: portalId, verified: true, loginAt: Date.now() });
      syncUI();
    };

    logoutBtn.onclick = function () {
      setSession(portalId, null);
      stepOtp.style.display = 'none';
      document.getElementById('vega-otp-code').value = '';
      msgEl.textContent = '';
      syncUI();
    };

    syncUI();
  }

  async function loadPortalData(portalId, session) {
    const box = document.getElementById('vega-portal-content');
    if (portalId === 'customer') renderCustomer(box, session);
    else if (portalId === 'shop') renderShop(box);
    else if (portalId === 'admin') renderAdmin(box);
    else if (portalId === 'support') renderSupport(box);
  }

  function renderCustomer(box, session) {
    const bridge = getBridge();
    let selectedSvc = SERVICES[0];

    box.innerHTML = `
      <div class="vega-card">
        <label style="font-size:12px;color:#94A3B8;">Vijayawada Location • విజయవాడ ప్రాంతం</label>
        <select id="cust-zone" class="vega-select">
          ${VIJAYAWADA_ZONES.map(z => `<option value="${z.id}">${z.label}</option>`).join('')}
        </select>
        <div class="vega-grid-5" id="cust-services">
          ${SERVICES.map(s => `<button class="vega-btn vega-btn-sec" data-svc="${s.id}">${s.name}<br>₹${s.base}</button>`).join('')}
        </div>
      </div>

      <div class="vega-card">
        <h4 style="margin:0 0 8px;">Checkout • చెల్లింపు</h4>
        <select id="cust-pay" class="vega-select">
          <option value="UPI_QR">UPI QR • యూపీఐ క్యూఆర్</option>
          <option value="RAZORPAY">Razorpay • రేజర్‌పే</option>
          <option value="COD">Cash on Delivery • క్యాష్ ఆన్ డెలివరీ</option>
        </select>
        <div id="cust-splits" style="font-size:12px;color:#CBD5E1;margin-bottom:8px;"></div>
        <button id="cust-place-order" class="vega-btn">Place Order • ఆర్డర్ చేయండి</button>
      </div>

      <div id="cust-tracking" class="vega-card" style="display:none;"></div>
    `;

    const updateSplits = () => {
      const pay = document.getElementById('cust-pay').value;
      const sp = bridge.calculateOrderSplits(selectedSvc.base, { paymentMethod: pay });
      document.getElementById('cust-splits').textContent =
        `Subtotal ₹${sp.subtotal} + Delivery ₹${sp.deliveryFee} + Platform ₹${sp.platformFee} = Total ₹${sp.total}`;
    };

    document.getElementById('cust-pay').onchange = updateSplits;
    document.querySelectorAll('#cust-services button').forEach(btn => {
      btn.onclick = () => {
        selectedSvc = SERVICES.find(x => x.id === btn.dataset.svc) || SERVICES[0];
        updateSplits();
      };
    });
    updateSplits();

    document.getElementById('cust-place-order').onclick = async () => {
      const id = 'VG-' + Date.now().toString().slice(-6);
      const handoffOtp = String(Math.floor(1000 + Math.random() * 9000));
      const pay = document.getElementById('cust-pay').value;
      const splits = bridge.calculateOrderSplits(selectedSvc.base, { paymentMethod: pay });

      await bridge.upsertOrder(id, {
        customerPhone: session.phone,
        zone: document.getElementById('cust-zone').value,
        service: selectedSvc.id,
        amount: splits.total,
        splits: splits,
        paymentMethod: pay,
        handoffOtp: handoffOtp,
        status: 'PLACED'
      });

      const tr = document.getElementById('cust-tracking');
      tr.style.display = 'block';
      tr.innerHTML = `
        <strong>Live Tracking • లైవ్ ట్రాకింగ్ (${id})</strong>
        <div style="margin-top:6px;">Status • స్థితి: <span id="tr-status">PLACED</span></div>
        <div style="margin-top:6px;padding:8px;background:#0B0F19;border-radius:8px;">
          Delivery Handoff OTP • డెలివరీ OTP: <strong style="color:#4ADE80;font-size:16px;">${handoffOtp}</strong>
        </div>
      `;
    };
  }

  async function renderShop(box) {
    const bridge = getBridge();
    const shop = (await bridge.dbGet('/shops/default')) || {
      isOpen: true,
      inventory: { 'Veg Biryani • వెజ్ బిర్యానీ': true, 'Filter Coffee • ఫిల్టర్ కాఫీ': true, 'Groceries Combo • కిరాణా కాంబో': true }
    };
    const ordersObj = (await bridge.dbGet('/orders')) || {};
    const orders = Object.values(ordersObj).filter(o => o && (o.status === 'PLACED' || o.status === 'PREPARING'));
    const hasNew = orders.some(o => o.status === 'PLACED');

    box.innerHTML = `
      <div class="vega-card" style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong>Store Status • స్టోర్ స్థితి</strong>
          <div>${shop.isOpen ? 'OPEN • తెరిచి ఉంది' : 'CLOSED • మూసి ఉంది'}</div>
        </div>
        <button id="shop-toggle-open" class="vega-btn" style="width:auto;">
          ${shop.isOpen ? 'Close • మూయండి' : 'Open • తెరవండి'}
        </button>
      </div>

      <div class="vega-card">
        <h4 style="margin:0 0 8px;">Item Stock Toggle • స్టాక్ నియంత్రణ</h4>
        ${Object.keys(shop.inventory || {}).map(item => `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
            <span>${item}</span>
            <button class="vega-btn vega-btn-sec stock-btn" data-item="${item}" style="width:auto;padding:4px 10px;">
              ${shop.inventory[item] ? 'In Stock • ఉంది' : 'Out • లేదు'}
            </button>
          </div>
        `).join('')}
      </div>

      <div class="vega-card ${hasNew ? 'vega-ringing' : ''}">
        <h4 style="margin:0 0 8px;">${hasNew ? '🔔 Ringing Order Alert • కొత్త ఆర్డర్ అలర్ట్!' : 'Active Orders • ఆర్డర్లు'} (${orders.length})</h4>
        ${orders.map(o => `
          <div style="border-top:1px solid #263248;padding-top:8px;margin-top:8px;">
            <div><strong>${o.id}</strong> • ₹${o.amount || 0} • ${o.status}</div>
            <div style="display:flex;gap:8px;margin-top:6px;">
              <button class="vega-btn prep-btn" data-id="${o.id}">Accept & Prep Timer (15m) • అంగీకరించు</button>
              <button class="vega-btn vega-btn-sec ready-btn" data-id="${o.id}">Ready • సిద్ధం</button>
            </div>
          </div>
        `).join('') || '<div>No active orders • ఆర్డర్లు లేవు</div>'}
      </div>
    `;

    document.getElementById('shop-toggle-open').onclick = async () => {
      await bridge.dbPatch('/shops/default', { isOpen: !shop.isOpen });
      renderShop(box);
    };
    box.querySelectorAll('.stock-btn').forEach(b => b.onclick = async () => {
      const inv = Object.assign({}, shop.inventory);
      inv[b.dataset.item] = !inv[b.dataset.item];
      await bridge.dbPatch('/shops/default/inventory', inv);
      renderShop(box);
    });
    box.querySelectorAll('.prep-btn').forEach(b => b.onclick = async () => {
      await bridge.updateOrderStatus(b.dataset.id, 'PREPARING', { prepEndsAt: Date.now() + 15 * 60 * 1000 });
      renderShop(box);
    });
    box.querySelectorAll('.ready-btn').forEach(b => b.onclick = async () => {
      await bridge.updateOrderStatus(b.dataset.id, 'READY_FOR_PICKUP');
      renderShop(box);
    });
  }

  async function renderAdmin(box) {
    const bridge = getBridge();
    const [ordersObj, ridersObj, shopsObj] = await Promise.all([
      bridge.dbGet('/orders'),
      bridge.dbGet('/riders'),
      bridge.dbGet('/shops')
    ]);
    const orders = Object.values(ordersObj || {});
    const riders = Object.entries(ridersObj || {});
    const shops = Object.entries(shopsObj || {});
    const totalGmv = orders.reduce((s, o) => s + Number((o && o.amount) || 0), 0);
    const splitSummary = bridge.calculateOrderSplits(totalGmv);

    box.innerHTML = `
      <div class="vega-card">
        <h4 style="margin:0 0 6px;">Live Monitoring • లైవ్ మానిటరింగ్</h4>
        <div>Orders • ఆర్డర్లు: <strong>${orders.length}</strong> | Riders • రైడర్లు: <strong>${riders.length}</strong> | Shops • షాపులు: <strong>${shops.length}</strong></div>
      </div>

      <div class="vega-card">
        <h4 style="margin:0 0 6px;">Commission & Payouts • కమిషన్ & చెల్లింపులు</h4>
        <div>GMV: ₹${splitSummary.total} | Commission: ₹${splitSummary.commission} | Shop: ₹${splitSummary.shopPayout} | Rider: ₹${splitSummary.riderPayout}</div>
      </div>

      <div class="vega-card">
        <h4 style="margin:0 0 8px;">Rider & Shop KYC Approvals • KYC ఆమోదాలు</h4>
        ${riders.map(([id, r]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
            <span>Rider: ${(r && r.name) || id} (${(r && r.kycStatus) || 'PENDING'})</span>
            <button class="vega-btn rider-kyc" data-id="${id}" style="width:auto;padding:4px 10px;">Approve • ఆమోదించు</button>
          </div>
        `).join('') || ''}
        ${shops.map(([id, s]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
            <span>Shop: ${(s && s.name) || id} (${(s && s.kycStatus) || 'PENDING'})</span>
            <button class="vega-btn shop-kyc" data-id="${id}" style="width:auto;padding:4px 10px;">Approve • ఆమోదించు</button>
          </div>
        `).join('') || ''}
        ${!riders.length && !shops.length ? '<div>No pending KYC • పెండింగ్ KYC లేదు</div>' : ''}
      </div>
    `;

    box.querySelectorAll('.rider-kyc').forEach(b => b.onclick = async () => {
      await bridge.dbPatch('/riders/' + b.dataset.id, { kycStatus: 'APPROVED' });
      renderAdmin(box);
    });
    box.querySelectorAll('.shop-kyc').forEach(b => b.onclick = async () => {
      await bridge.dbPatch('/shops/' + b.dataset.id, { kycStatus: 'APPROVED' });
      renderAdmin(box);
    });
  }

  function renderSupport(box) {
    const bridge = getBridge();
    box.innerHTML = `
      <div class="vega-card">
        <h4 style="margin:0 0 8px;">Live Ticket Lookup • టికెట్ / ఆర్డర్ శోధన</h4>
        <input id="sup-query" class="vega-input" placeholder="Order ID or Phone • ఆర్డర్ ID లేదా ఫోన్" />
        <button id="sup-search" class="vega-btn">Search • వెతకండి</button>
      </div>
      <div id="sup-result" class="vega-card" style="display:none;"></div>
    `;

    document.getElementById('sup-search').onclick = async () => {
      const q = document.getElementById('sup-query').value.trim().toLowerCase();
      const ordersObj = (await bridge.dbGet('/orders')) || {};
      const match = Object.values(ordersObj).find(o =>
        o && (String(o.id || '').toLowerCase() === q || String(o.customerPhone || '').includes(q))
      );
      const resEl = document.getElementById('sup-result');
      resEl.style.display = 'block';
      if (!match) {
        resEl.innerHTML = 'No order found • ఆర్డర్ కనపడలేదు';
        return;
      }
      resEl.innerHTML = `
        <div><strong>${match.id}</strong> • ${match.status} • ₹${match.amount || 0}</div>
        <div style="margin-top:6px;">Contact Hub • సంప్రదించండి: <a href="tel:${match.customerPhone}" style="color:#38BDF8;">${match.customerPhone}</a></div>
        <button id="sup-resolve" class="vega-btn" style="margin-top:8px;">Resolve Issue • సమస్య పరిష్కరించు</button>
      `;
      document.getElementById('sup-resolve').onclick = async () => {
        await bridge.dbPut('/tickets/TK-' + match.id, {
          orderId: match.id,
          phone: match.customerPhone,
          status: 'RESOLVED',
          resolvedAt: new Date().toISOString()
        });
        resEl.innerHTML += '<div style="color:#4ADE80;margin-top:6px;">Resolved • పరిష్కరించబడింది</div>';
      };
    };
  }

  global.initVegaPortal = initVegaPortal;
})(window);
