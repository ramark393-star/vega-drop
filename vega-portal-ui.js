/**
 * Vega Drop - Modular Portal UI Engine (Bilingual: Telugu + English)
 * Supports: customer, shop, admin, support
 * Made in India, Andhra Pradesh (Vijayawada)
 */
(function (global) {
  'use strict';

  const ZONES = [
    'Benz Circle / బెంజ్ సర్కిల్',
    'MG Road / ఎంజీ రోడ్',
    'Governorpet / గవర్నర్‌పేట',
    'Patamata / పటమట',
    'Gunadala / గుణదల',
    'Auto Nagar / ఆటో నగర్',
    'Bhavanipuram / భవానీపురం',
    'Poranki / పోరంకి'
  ];

  const SERVICES = [
    { id: 'bike', name: 'Bike / బైక్', baseFare: 35, icon: '🏍️' },
    { id: 'parcel', name: 'Parcel / పార్శిల్', baseFare: 45, icon: '📦' },
    { id: 'food', name: 'Food / ఫుడ్', baseFare: 149, icon: '🍛' },
    { id: 'grocery', name: 'Grocery / కిరాణా', baseFare: 249, icon: '🛒' },
    { id: 'shop', name: 'Shop / షాప్', baseFare: 199, icon: '🏪' }
  ];

  const PORTALS = {
    customer: {
      id: 'customer',
      title: 'Vega Drop Customer | కస్టమర్ పోర్టల్',
      badge: 'Customer / కస్టమర్',
      otpCap: Infinity,
      sections: [
        { key: 'browse', label: 'Services / సేవలు' },
        { key: 'orders', label: 'My Orders / నా ఆర్డర్లు' }
      ]
    },
    shop: {
      id: 'shop',
      title: 'Vega Drop Partner | షాప్ పోర్టల్',
      badge: 'Shop / షాప్',
      otpCap: 4,
      sections: [
        { key: 'orders', label: 'Live Orders / లైవ్ ఆర్డర్లు' },
        { key: 'inventory', label: 'Menu & Stock / మెనూ & స్టాక్' }
      ]
    },
    admin: {
      id: 'admin',
      title: 'Vega Drop Admin | అడ్మిన్ పోర్టల్',
      badge: 'Admin / అడ్మిన్',
      otpCap: Infinity,
      sections: [
        { key: 'monitor', label: 'Live Monitor / లైవ్ మానిటర్' },
        { key: 'kyc', label: 'KYC & Payouts / కేవైసీ & పేఅవుట్లు' }
      ]
    },
    support: {
      id: 'support',
      title: 'Vega Drop Support | సపోర్ట్ పోర్టల్',
      badge: 'Support / సపోర్ట్',
      otpCap: Infinity,
      sections: [
        { key: 'tickets', label: 'Tickets / టికెట్లు' },
        { key: 'contacts', label: 'Contact Hub / కాంటాక్ట్ హబ్' }
      ]
    }
  };

  function injectStyles() {
    if (document.getElementById('vega-portal-injected-css')) return;
    const style = document.createElement('style');
    style.id = 'vega-portal-injected-css';
    style.textContent = `
      html, body { overflow-x: hidden !important; max-width: 100vw !important; box-sizing: border-box; }
      body.is-logged-out #menuBtn,
      body.is-logged-out #logoutBtn,
      body.is-logged-out #sideDrawer,
      body.is-logged-out #drawerBackdrop,
      body.is-logged-out .post-login-only { display: none !important; }
      #vegaSendOtpBtn {
        background: #FF6B00 !important;
        color: #0B0F19 !important;
        font-weight: 800 !important;
        border: none !important;
        cursor: pointer;
      }
      .vega-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin: 10px 0; }
      .vega-pill { padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.04); color: inherit; cursor: pointer; text-align: left; }
      .vega-pill.active { border-color: #FF6B00; background: rgba(255,107,0,0.16); }
      .vega-btn-primary { background: #FF6B00; color: #0B0F19; font-weight: 800; border: none; border-radius: 8px; padding: 10px 14px; cursor: pointer; width: 100%; }
      .vega-btn-sec { background: rgba(255,255,255,0.1); color: inherit; font-weight: 600; border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; padding: 8px 12px; cursor: pointer; }
      .vega-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
      .vega-badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; background: rgba(255,107,0,0.2); color: #FF9E44; }
      .vega-alert-ring { border: 2px solid #FF6B00 !important; animation: vegaPulse 1.2s infinite; }
      @keyframes vegaPulse { 0% { box-shadow: 0 0 0 0 rgba(255,107,0,0.5); } 70% { box-shadow: 0 0 0 10px rgba(255,107,0,0); } 100% { box-shadow: 0 0 0 0 rgba(255,107,0,0); } }
    `;
    document.head.appendChild(style);
  }

  function detectPortalId() {
    if (global.VEGA_PORTAL_ID && PORTALS[global.VEGA_PORTAL_ID]) return global.VEGA_PORTAL_ID;
    const ds = (document.body && document.body.dataset && document.body.dataset.portal) ||
               (document.documentElement && document.documentElement.dataset && document.documentElement.dataset.portal);
    if (ds && PORTALS[ds]) return ds;
    const p = (location.pathname || '').toLowerCase();
    if (p.includes('shop')) return 'shop';
    if (p.includes('admin')) return 'admin';
    if (p.includes('support')) return 'support';
    return 'customer';
  }

  function $(id) { return document.getElementById(id); }

  function setStatus(msg, isErr) {
    const el = $('vegaAuthStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = isErr ? '#FF5252' : '#4ADE80';
  }

  function computeSplits(amount, serviceId, payMethod) {
    if (global.VegaBridge && typeof global.VegaBridge.calculateOrderSplits === 'function') {
      try {
        return global.VegaBridge.calculateOrderSplits(amount, serviceId, payMethod);
      } catch (e) {}
    }
    const amt = Number(amount) || 0;
    const platformFee = Math.round(amt * 0.12);
    const riderShare = Math.round(amt * 0.18);
    const partnerShare = Math.max(0, amt - platformFee - riderShare);
    return { total: amt, platformFee, riderShare, partnerShare, paymentMethod: payMethod };
  }

  async function persistPath(path, data) {
    try {
      localStorage.setItem('vega:' + path, JSON.stringify(data));
    } catch (e) {}
    const B = global.VegaBridge;
    if (B) {
      if (typeof B.writePath === 'function') return B.writePath(path, data);
      if (typeof B.set === 'function') return B.set(path, data);
      if (typeof B.rtdbPut === 'function') return B.rtdbPut(path, data);
    }
    if (global.firebase && typeof global.firebase.database === 'function') {
      return global.firebase.database().ref(path).set(data);
    }
    return { ok: true, local: true };
  }

  function ensureWorkspace(pid) {
    let ws = $('vegaPortalWorkspace');
    if (ws) return ws;
    const container = document.querySelector('.vega-container') || document.body;
    ws = document.createElement('div');
    ws.id = 'vegaPortalWorkspace';
    ws.className = 'post-login-only';
    container.appendChild(ws);
    return ws;
  }

  function renderCustomer(ws) {
    let selectedZone = ZONES[0];
    let selectedSvc = SERVICES[0];
    let payMethod = 'UPI_QR';
    let activeOrder = null;

    function draw() {
      const splits = computeSplits(selectedSvc.baseFare, selectedSvc.id, payMethod);
      ws.innerHTML = `
        <div class="vega-card">
          <div class="vega-row">
            <strong>Vijayawada Zone / విజయవాడ జోన్</strong>
            <span class="vega-badge">LIVE</span>
          </div>
          <select id="vgZone" class="vega-input" style="margin-top:8px;">
            ${ZONES.map(z => `<option value="${z}" ${z === selectedZone ? 'selected' : ''}>${z}</option>`).join('')}
          </select>
        </div>

        <div class="vega-card">
          <strong>Select Service / సేవను ఎంచుకోండి</strong>
          <div class="vega-grid">
            ${SERVICES.map(s => `
              <button type="button" class="vega-pill ${s.id === selectedSvc.id ? 'active' : ''}" data-svc="${s.id}">
                <div style="font-size:20px;">${s.icon}</div>
                <div style="font-weight:700;">${s.name}</div>
                <div style="font-size:12px;opacity:.8;">₹${s.baseFare}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="vega-card">
          <strong>Payment & Splits / చెల్లింపు & వివరాలు</strong>
          <div class="vega-row" style="margin:8px 0;">
            ${['UPI_QR', 'RAZORPAY', 'COD'].map(m => `
              <button type="button" class="vega-pill ${payMethod === m ? 'active' : ''}" data-pay="${m}" style="flex:1;text-align:center;">
                ${m === 'UPI_QR' ? 'UPI QR / యూపీఐ' : m === 'RAZORPAY' ? 'Razorpay / రేజర్‌పే' : 'COD / నగదు'}
              </button>
            `).join('')}
          </div>
          <div style="font-size:13px;line-height:1.6;opacity:.9;">
            Total / మొత్తం: <b>₹${splits.total}</b> | Platform: ₹${splits.platformFee} | Rider: ₹${splits.riderShare} | Partner: ₹${splits.partnerShare}
          </div>
          ${payMethod === 'UPI_QR' ? '<div style="margin-top:8px;padding:8px;border:1px dashed #FF6B00;border-radius:8px;font-size:12px;">UPI QR Ready: Scan & Pay to Vega Drop Vijayawada / స్కాన్ చేసి చెల్లించండి</div>' : ''}
          <button type="button" id="vgPlaceOrderBtn" class="vega-btn-primary" style="margin-top:10px;">
            Place Order / ఆర్డర్ చేయండి (₹${splits.total})
          </button>
        </div>

        ${activeOrder ? `
          <div class="vega-card" id="vgOrderTracker">
            <div class="vega-row">
              <strong>Order #${activeOrder.id}</strong>
              <span class="vega-badge">${activeOrder.status}</span>
            </div>
            <p style="margin:6px 0;font-size:13px;">Zone: ${activeOrder.zone} | Service: ${activeOrder.service}</p>
            <p style="margin:6px 0;font-size:15px;font-weight:800;color:#FF9E44;">
              Delivery Handoff OTP / డెలివరీ ఓటీపీ: ${activeOrder.handoffOtp}
            </p>
            <div class="vega-row">
              <button type="button" class="vega-btn-sec" id="vgNextStatusBtn">Refresh Status / స్థితి చూడండి</button>
            </div>
          </div>
        ` : ''}
      `;

      const zEl = $('vgZone');
      if (zEl) zEl.onchange = () => { selectedZone = zEl.value; };
      ws.querySelectorAll('[data-svc]').forEach(b => {
        b.onclick = () => { selectedSvc = SERVICES.find(s => s.id === b.dataset.svc) || SERVICES[0]; draw(); };
      });
      ws.querySelectorAll('[data-pay]').forEach(b => {
        b.onclick = () => { payMethod = b.dataset.pay; draw(); };
      });
      const placeBtn = $('vgPlaceOrderBtn');
      if (placeBtn) {
        placeBtn.onclick = async () => {
          const id = 'VD' + Date.now().toString().slice(-6);
          const handoffOtp = String(Math.floor(1000 + Math.random() * 9000));
          activeOrder = {
            id,
            zone: selectedZone,
            service: selectedSvc.name,
            paymentMethod: payMethod,
            splits,
            handoffOtp,
            status: 'PLACED / ఆర్డర్ నమోదైంది',
            createdAt: new Date().toISOString()
          };
          await persistPath('/orders/' + id, activeOrder);
          draw();
        };
      }
      const nextBtn = $('vgNextStatusBtn');
      if (nextBtn && activeOrder) {
        nextBtn.onclick = async () => {
          const flow = ['PLACED / ఆర్డర్ నమోదైంది', 'ACCEPTED / ఆమోదించబడింది', 'OUT FOR DELIVERY / డెలివరీకి బయలుదేరింది', 'DELIVERED / డెలివరీ పూర్తయింది'];
          const idx = flow.indexOf(activeOrder.status);
          activeOrder.status = flow[(idx + 1) % flow.length];
          await persistPath('/orders/' + activeOrder.id, activeOrder);
          draw();
        };
      }
    }
    draw();
  }

  function renderShop(ws) {
    let storeOpen = true;
    let items = [
      { id: 'i1', name: 'Vijayawada Chicken Biryani / బిర్యానీ', price: 220, inStock: true },
      { id: 'i2', name: 'Punugulu & Chutney / పునుగులు', price: 60, inStock: true },
      { id: 'i3', name: 'Filter Coffee / ఫిల్టర్ కాఫీ', price: 40, inStock: false }
    ];
    let orderState = 'RINGING';
    let prepSec = 15 * 60;
    let timerId = null;

    function fmt(s) {
      const m = Math.floor(s / 60);
      const sec = s % 60;
      return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    }

    function draw() {
      ws.innerHTML = `
        <div class="vega-card">
          <div class="vega-row">
            <strong>Store Status / షాప్ స్థితి: ${storeOpen ? 'OPEN / తెరిచి ఉంది' : 'CLOSED / మూసి ఉంది'}</strong>
            <button type="button" id="vgStoreToggle" class="vega-btn-sec">${storeOpen ? 'Close Store / మూసివేయండి' : 'Open Store / తెరవండి'}</button>
          </div>
        </div>

        <div class="vega-card ${orderState === 'RINGING' ? 'vega-alert-ring' : ''}">
          <div class="vega-row">
            <strong>${orderState === 'RINGING' ? '🔔 Incoming Order! / కొత్త ఆర్డర్ వస్తోంది!' : orderState === 'PREPARING' ? '⏱️ Preparing / తయారవుతోంది' : '✅ Ready for Pickup / పికప్‌కు సిద్ధం'}</strong>
            <span class="vega-badge">${orderState === 'PREPARING' ? fmt(prepSec) : orderState}</span>
          </div>
          <p style="margin:6px 0;font-size:13px;">Order #VD8421 · 2x Biryani · Benz Circle</p>
          <div class="vega-row">
            ${orderState === 'RINGING' ? '<button type="button" id="vgAcceptOrder" class="vega-btn-primary">Accept + Start 15m Timer / ఆమోదించండి</button>' : ''}
            ${orderState === 'PREPARING' ? '<button type="button" id="vgMarkReady" class="vega-btn-primary">Mark Ready / సిద్ధమైందని గుర్తించండి</button>' : ''}
            ${orderState === 'READY' ? '<button type="button" id="vgResetDemo" class="vega-btn-sec">Simulate Next Order / తదుపరి ఆర్డర్</button>' : ''}
          </div>
        </div>

        <div class="vega-card">
          <strong>Item Stock / ఐటమ్ స్టాక్</strong>
          ${items.map(it => `
            <div class="vega-row" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">
              <span>${it.name} (₹${it.price})</span>
              <button type="button" class="vega-btn-sec" data-item="${it.id}">
                ${it.inStock ? 'In Stock / అందుబాటులో' : 'Out of Stock / లేదు'}
              </button>
            </div>
          `).join('')}
        </div>
      `;

      const stBtn = $('vgStoreToggle');
      if (stBtn) stBtn.onclick = () => { storeOpen = !storeOpen; draw(); };

      ws.querySelectorAll('[data-item]').forEach(b => {
        b.onclick = () => {
          const it = items.find(x => x.id === b.dataset.item);
          if (it) it.inStock = !it.inStock;
          draw();
        };
      });

      const accBtn = $('vgAcceptOrder');
      if (accBtn) {
        accBtn.onclick = () => {
          orderState = 'PREPARING';
          prepSec = 15 * 60;
          if (timerId) clearInterval(timerId);
          timerId = setInterval(() => {
            if (prepSec > 0 && orderState === 'PREPARING') {
              prepSec--;
              draw();
            } else {
              clearInterval(timerId);
            }
          }, 1000);
          draw();
        };
      }

      const readyBtn = $('vgMarkReady');
      if (readyBtn) {
        readyBtn.onclick = () => {
          orderState = 'READY';
          if (timerId) clearInterval(timerId);
          draw();
        };
      }

      const rstBtn = $('vgResetDemo');
      if (rstBtn) {
        rstBtn.onclick = () => { orderState = 'RINGING'; draw(); };
      }
    }
    draw();
  }

  function renderAdmin(ws) {
    let kycList = [
      { id: 'R101', type: 'Rider / రైడర్', name: 'Suresh Kumar (Vijayawada)', status: 'PENDING' },
      { id: 'S204', type: 'Shop / షాప్', name: 'Sri Durga Tiffins (Patamata)', status: 'PENDING' }
    ];

    function draw() {
      ws.innerHTML = `
        <div class="vega-card">
          <strong>Live Monitoring / లైవ్ మానిటరింగ్</strong>
          <div class="vega-grid">
            <div class="vega-pill"><div>Active Orders / ఆర్డర్లు</div><b style="font-size:20px;">24</b></div>
            <div class="vega-pill"><div>Online Riders / రైడర్లు</div><b style="font-size:20px;">18</b></div>
            <div class="vega-pill"><div>Open Shops / షాపులు</div><b style="font-size:20px;">42</b></div>
          </div>
        </div>

        <div class="vega-card">
          <strong>Commission & Payouts / కమీషన్ & పేఅవుట్లు</strong>
          <p style="font-size:13px;margin:6px 0;">Today's GMV: <b>₹48,500</b> | Platform Commission (12%): <b>₹5,820</b> | Rider Payouts: <b>₹8,730</b></p>
        </div>

        <div class="vega-card">
          <strong>Rider & Shop KYC Approvals / కేవైసీ ఆమోదాలు</strong>
          ${kycList.map(k => `
            <div class="vega-row" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">
              <div>
                <div><b>${k.name}</b></div>
                <div style="font-size:12px;opacity:.8;">${k.type} · ${k.status}</div>
              </div>
              <div class="vega-row">
                <button type="button" class="vega-btn-sec" data-kyc-ok="${k.id}">Approve / ఆమోదించు</button>
                <button type="button" class="vega-btn-sec" data-kyc-no="${k.id}">Reject / తిరస్కరించు</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      ws.querySelectorAll('[data-kyc-ok]').forEach(b => {
        b.onclick = () => {
          const item = kycList.find(x => x.id === b.dataset.kycOk);
          if (item) item.status = 'APPROVED / ఆమోదించబడింది';
          draw();
        };
      });
      ws.querySelectorAll('[data-kyc-no]').forEach(b => {
        b.onclick = () => {
          const item = kycList.find(x => x.id === b.dataset.kycNo);
          if (item) item.status = 'REJECTED / తిరస్కరించబడింది';
          draw();
        };
      });
    }
    draw();
  }

  function renderSupport(ws) {
    let query = '';
    let ticketStatus = '';

    function draw() {
      ws.innerHTML = `
        <div class="vega-card">
          <strong>Ticket Lookup / టికెట్ శోధన</strong>
          <input id="vgTicketQuery" class="vega-input" placeholder="Order ID or Phone / ఆర్డర్ ఐడీ లేదా ఫోన్" value="${query}" style="margin:8px 0;" />
          <button type="button" id="vgLookupBtn" class="vega-btn-primary">Lookup Ticket / టికెట్ వెతకండి</button>
          ${query ? `
            <div style="margin-top:10px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.05);">
              <div><b>Ticket for:</b> ${query}</div>
              <div style="font-size:13px;margin:4px 0;">Status: ${ticketStatus || 'OPEN / పెండింగ్‌లో ఉంది'}</div>
              <button type="button" id="vgResolveBtn" class="vega-btn-sec" style="margin-top:6px;">Resolve Issue / సమస్యను పరిష్కరించండి</button>
            </div>
          ` : ''}
        </div>

        <div class="vega-card">
          <strong>Click-to-Call Contact Hub / కాంటాక్ట్ హబ్</strong>
          <div class="vega-row" style="margin-top:8px;">
            <a href="tel:+918660000001" class="vega-btn-sec" style="text-decoration:none;">📞 Call Customer / కస్టమర్‌కు కాల్</a>
            <a href="tel:+918660000002" class="vega-btn-sec" style="text-decoration:none;">🏍️ Call Rider / రైడర్‌కు కాల్</a>
            <a href="tel:+918660000003" class="vega-btn-sec" style="text-decoration:none;">🏪 Call Shop / షాప్‌కు కాల్</a>
          </div>
        </div>
      `;

      const lBtn = $('vgLookupBtn');
      if (lBtn) {
        lBtn.onclick = () => {
          const inp = $('vgTicketQuery');
          query = inp ? inp.value.trim() : '';
          ticketStatus = 'OPEN / పెండింగ్‌లో ఉంది';
          draw();
        };
      }
      const rBtn = $('vgResolveBtn');
      if (rBtn) {
        rBtn.onclick = async () => {
          const tid = 'TKT-' + (query || Date.now().toString().slice(-5)).replace(/[^a-zA-Z0-9_-]/g, '');
          ticketStatus = 'RESOLVED / పరిష్కరించబడింది';
          await persistPath('/tickets/' + tid, {
            id: tid,
            query,
            status: 'RESOLVED',
            resolvedAt: new Date().toISOString()
          });
          draw();
        };
      }
    }
    draw();
  }

  function renderPortalBody(pid) {
    const ws = ensureWorkspace(pid);
    if (pid === 'shop') renderShop(ws);
    else if (pid === 'admin') renderAdmin(ws);
    else if (pid === 'support') renderSupport(ws);
    else renderCustomer(ws);
  }

  function setLoggedInState(loggedIn, pid) {
    if (loggedIn) {
      document.body.classList.remove('is-logged-out');
      document.body.classList.add('is-logged-in');
      renderPortalBody(pid);
    } else {
      document.body.classList.add('is-logged-out');
      document.body.classList.remove('is-logged-in');
    }
  }

  function bindAuth(pid) {
    const sendBtn = $('vegaSendOtpBtn');
    const verifyBtn = $('vegaVerifyOtpBtn');
    const otpRow = $('vegaOtpRow');
    const phoneEl = $('vegaPhone');
    const otpEl = $('vegaOtp');
    const logoutBtn = $('logoutBtn');
    const menuBtn = $('menuBtn');
    const sideDrawer = $('sideDrawer');
    const backdrop = $('drawerBackdrop');

    if (otpRow) otpRow.style.display = 'none';

    if (menuBtn && sideDrawer) {
      menuBtn.onclick = () => {
        sideDrawer.classList.toggle('open');
        if (backdrop) backdrop.classList.toggle('open');
      };
    }
    if (backdrop && sideDrawer) {
      backdrop.onclick = () => {
        sideDrawer.classList.remove('open');
        backdrop.classList.remove('open');
      };
    }
    if (logoutBtn) {
      logoutBtn.onclick = () => {
        try { localStorage.removeItem('vega_auth_' + pid); } catch (e) {}
        setLoggedInState(false, pid);
        if (otpRow) otpRow.style.display = 'none';
        setStatus('Logged out / లాగౌట్ అయింది', false);
      };
    }

    if (sendBtn) {
      sendBtn.onclick = async () => {
        const phone = phoneEl ? phoneEl.value.trim() : '';
        if (!phone) {
          setStatus('Enter phone number / ఫోన్ నంబర్ నమోదు చేయండి', true);
          return;
        }
        setStatus('Sending OTP... / ఓటీపీ పంపుతోంది...', false);
        try {
          const res = (global.VegaBridge && typeof global.VegaBridge.sendWhatsAppOtp === 'function')
            ? await global.VegaBridge.sendWhatsAppOtp(phone, pid)
            : { ok: false, error: 'VegaBridge unavailable' };

          if (res && res.ok === true) {
            if (otpRow) otpRow.style.display = '';
            setStatus('OTP sent to WhatsApp / వాట్సాప్‌కు ఓటీపీ పంపబడింది', false);
          } else {
            if (otpRow) otpRow.style.display = 'none';
            const errMsg = (res && (res.error || res.status)) ? (res.error || res.status) : 'OTP send failed';
            setStatus(String(errMsg), true);
          }
        } catch (err) {
          if (otpRow) otpRow.style.display = 'none';
          setStatus(err && err.message ? err.message : 'Network error', true);
        }
      };
    }

    if (verifyBtn) {
      verifyBtn.onclick = async () => {
        const phone = phoneEl ? phoneEl.value.trim() : '';
        const otp = otpEl ? otpEl.value.trim() : '';
        if (!otp) {
          setStatus('Enter OTP / ఓటీపీ నమోదు చేయండి', true);
          return;
        }
        try {
          const res = (global.VegaBridge && typeof global.VegaBridge.verifyWhatsAppOtp === 'function')
            ? await global.VegaBridge.verifyWhatsAppOtp(phone, otp, pid)
            : { ok: otp.length >= 4 };
          if (res && res.ok === true) {
            try { localStorage.setItem('vega_auth_' + pid, phone); } catch (e) {}
            setStatus('Verified / నిర్ధారించబడింది', false);
            setLoggedInState(true, pid);
          } else {
            setStatus((res && (res.error || res.status)) || 'Invalid OTP / తప్పు ఓటీపీ', true);
          }
        } catch (err) {
          setStatus(err && err.message ? err.message : 'Verification error', true);
        }
      };
    }
  }

  function init(portalId) {
    injectStyles();
    const pid = PORTALS[portalId] ? portalId : detectPortalId();
    const cfg = PORTALS[pid];
    if (cfg && cfg.title) document.title = cfg.title;
    bindAuth(pid);

    let savedPhone = null;
    try { savedPhone = localStorage.getItem('vega_auth_' + pid); } catch (e) {}
    setLoggedInState(Boolean(savedPhone), pid);
  }

  const _origInjectStyles = typeof injectStyles === 'function' ? injectStyles : function () {};
  injectStyles = function safeInjectStyles() {
    try {
      _origInjectStyles();
    } catch (e) {
      console.error('injectStyles error:', e);
    }
    try {
      if (!document.getElementById('vega-portal-patch-css')) {
        const ps = document.createElement('style');
        ps.id = 'vega-portal-patch-css';
        ps.textContent = '#vega-send-otp, #vegaSendOtpBtn { background: #FF6B00 !important; color: #0B0F19 !important; font-weight: 700 !important; }';
        document.head.appendChild(ps);
      }
    } catch (e2) {
      console.error('patch CSS error:', e2);
    }
  };

  function getBridge() {
    try {
      return global.VegaBridge || global.VegaSyncBridge || null;
    } catch (e) {
      console.error('getBridge error:', e);
      return null;
    }
  }

  function syncUI(portalId) {
    try {
      const b = getBridge();
      if (b && typeof b.sync === 'function') b.sync(portalId);
    } catch (e) {
      console.error('syncUI bridge error:', e);
    }
    try {
      if (typeof renderPortalBody === 'function') renderPortalBody(portalId);
    } catch (e2) {
      console.error('syncUI render error:', e2);
    }
  }

  function initVegaPortal(portalId) {
    try {
      injectStyles();
      const pid = (typeof PORTALS !== 'undefined' && PORTALS[portalId]) ? portalId : (typeof detectPortalId === 'function' ? detectPortalId() : 'customer');
      init(pid);
      syncUI(pid);
      const sendBtn = document.getElementById('vega-send-otp') || document.getElementById('vegaSendOtpBtn');
      if (sendBtn) {
        sendBtn.style.setProperty('background', '#FF6B00', 'important');
        sendBtn.style.setProperty('color', '#0B0F19', 'important');
        sendBtn.style.setProperty('font-weight', '700', 'important');
      }
    } catch (e) {
      console.error('initVegaPortal error:', e);
      const root = document.getElementById('vega-app') || document.getElementById('appRoot') || document.body;
      if (root && !root.innerHTML.trim()) {
        root.innerHTML = '<div style="margin:24px auto;max-width:420px;padding:20px;border-radius:14px;background:#111827;border:1px solid #FF6B00;color:#F9FAFB;font-family:sans-serif;text-align:center;">'
          + '<h2 style="margin:0 0 8px;color:#FF6B00;font-size:18px;">Unable to load portal</h2>'
          + '<p style="margin:0 0 16px;font-size:14px;color:#D1D5DB;">' + (e && e.message ? e.message : 'Initialization error') + '</p>'
          + '<button type="button" onclick="location.reload()" style="padding:10px 20px;border:none;border-radius:8px;background:#FF6B00;color:#0B0F19;font-weight:700;cursor:pointer;">Retry</button>'
          + '</div>';
      }
    }
  }

  if (typeof global.sendWhatsAppOtp !== 'function') {
    global.sendWhatsAppOtp = async function sendWhatsAppOtp(phone, portal = 'customer') {
      const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
      const stepOtp = document.getElementById('vega-step-otp') || document.getElementById('vegaOtpRow');
      try {
        const b = getBridge();
        if (b && typeof b.sendWhatsAppOtp === 'function') {
          const bRes = await b.sendWhatsAppOtp(cleanPhone, portal);
          if (bRes && bRes.ok === true) {
            if (stepOtp) stepOtp.style.display = '';
          } else {
            if (stepOtp) stepOtp.style.display = 'none';
          }
          return bRes;
        }
        const appsScriptUrl = (b && b.APPS_SCRIPT_URL) || global.VEGA_APPS_SCRIPT_URL || '';
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        if (typeof persistPath === 'function') {
          await persistPath('otp_sessions/' + cleanPhone, { phone: cleanPhone, otp, portal, createdAt: Date.now() });
        }
        if (!appsScriptUrl) return { ok: false, error: 'Missing Apps Script /exec URL' };
        const resp = await fetch(appsScriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          redirect: 'follow',
          body: JSON.stringify({ action: 'send_otp', phone: cleanPhone, otp, portal })
        });
        const res = await resp.json().catch(() => ({ ok: resp.ok }));
        if (res && res.ok === true) {
          if (stepOtp) stepOtp.style.display = '';
        } else {
          if (stepOtp) stepOtp.style.display = 'none';
        }
        return res;
      } catch (err) {
        if (stepOtp) stepOtp.style.display = 'none';
        return { ok: false, error: err && err.message ? err.message : 'OTP send failed' };
      }
    };
  }

  global.injectStyles = injectStyles;
  global.getBridge = getBridge;
  global.syncUI = syncUI;
  global.initVegaPortal = initVegaPortal;

  global.VegaPortalUI = { init, PORTALS, renderPortalBody, computeSplits };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init());
  } else {
    init();
  }
})(window);
