(function (g) {
  'use strict';
  var MODES = [
    { id: 'mall', label: 'Vega Mall' },
    { id: 'express', label: 'Vega Express' },
    { id: 'rides', label: 'Travel & Rides' },
    { id: 'deals', label: 'Vega Deals' }
  ];
  var RIBBON = ['All', 'Groceries', 'Food', 'Fashion', 'Electronics', 'Pharmacy', 'Home'];
  var BANNERS = [
    { tag: 'VEGA MALL', title: 'Grand Opening Deals', sub: 'Up to 40% off across verified local stores', cta: 'Shop Now', act: 'mode', val: 'mall' },
    { tag: 'VEGA EXPRESS', title: '20-Min Rapid Delivery', sub: 'Fresh groceries & essentials at your doorstep', cta: 'Order Fast', act: 'mode', val: 'express' },
    { tag: 'TRAVEL & RIDES', title: 'Zero-Surge City Rides', sub: 'Auto, Cab & Parcel Drop across Vijayawada', cta: 'Book Ride', act: 'nav', val: 'explore' },
    { tag: 'VEGA DEALS', title: 'Flat 10% Off · VEGA10', sub: 'Use code VEGA10 at checkout on any order', cta: 'Claim Deal', act: 'claimDeal', val: 'VEGA10' }
  ];
  var SERVICES = [
    { name: 'Groceries', ic: '🥬', cat: 'Groceries' },
    { name: 'Food', ic: '🍛', cat: 'Food' },
    { name: 'Fashion', ic: '👗', cat: 'Fashion' },
    { name: 'Electronics', ic: '📱', cat: 'Electronics' },
    { name: 'Pharmacy', ic: '💊', cat: 'Pharmacy' },
    { name: 'Home', ic: '🛋️', cat: 'Home' },
    { name: 'Rides', ic: '🛺', nav: 'explore' },
    { name: 'Parcels', ic: '📦', nav: 'explore' },
    { name: 'Beauty', ic: '✨', cat: 'Fashion' },
    { name: 'Books', ic: '📚', cat: 'Home' },
    { name: 'Fitness', ic: '🏋️', cat: 'Home' },
    { name: 'Deals', ic: '🏷️', mode: 'deals' }
  ];
  var SUBCATS = {
    Groceries: [
      { n: 'Fresh Vegetables', ic: '🥦' }, { n: 'Fruits & Organic', ic: '🍎' },
      { n: 'Dairy & Bakery', ic: '🥛' }, { n: 'Staples & Rice', ic: '🌾' }
    ],
    Food: [
      { n: 'Biryani & Meals', ic: '🍛' }, { n: 'Tiffins & Snacks', ic: '🥘' },
      { n: 'Bakery & Cakes', ic: '🍰' }, { n: 'Juices & Tea', ic: '🥤' }
    ],
    Fashion: [
      { n: "Men's Wear", ic: '👔' }, { n: "Women's Ethnic", ic: '🥻' },
      { n: 'Footwear', ic: '👟' }, { n: 'Accessories', ic: '⌚' }
    ],
    Electronics: [
      { n: 'Mobiles & Audio', ic: '🎧' }, { n: 'Chargers & Cables', ic: '🔌' },
      { n: 'Home Appliances', ic: '📺' }, { n: 'Laptops & Tech', ic: '💻' }
    ],
    Pharmacy: [
      { n: 'Medicines', ic: '💊' }, { n: 'Wellness & Care', ic: '🩹' },
      { n: 'Baby Care', ic: '🍼' }, { n: 'Ayurveda', ic: '🌿' }
    ],
    Home: [
      { n: 'Kitchen & Dining', ic: '🍽️' }, { n: 'Cleaning Needs', ic: '🧹' },
      { n: 'Decor & Lights', ic: '💡' }, { n: 'Hardware', ic: '🔧' }
    ]
  };
  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function syncLoc() {
    var el = document.getElementById('locText') || document.querySelector('.loc-pill');
    return el ? el.textContent.trim() : (localStorage.getItem('vd_loc') || 'Vijayawada, AP');
  }
  function getUser() { return jget('vd_user', null); }
  var S = {
    tab: 'home', mode: 'mall', cat: 'All', subCat: 'Groceries', slide: 0, search: '',
    cartTab: 'mall', orderFilter: 'All', coupon: '', payMethod: 'UPI',
    lang: localStorage.getItem('vd_lang') || 'EN',
    wallet: Number(localStorage.getItem('vd_wallet') || 0),
    user: getUser(),
    cart: jget('vd_cart', { mall: [], express: [] }),
    orders: jget('vd_orders', []),
    wishlist: jget('vd_wish', []),
    addrs: jget('vd_addrs', ['MG Road, Vijayawada']),
    loc: '',
    rideType: 'Vega Rides', rideDist: 4, rideFrom: '', rideTo: '',
    otpModal: false, otpStep: 'phone', otpPhone: '', otpGen: '', toast: '',
    stores: []
  };
  function loadStores() {
    var raw = jget('vega_live_stores', []);
    if (!Array.isArray(raw)) raw = [];
    if (!raw.length && g.VegaSyncBridge && typeof g.VegaSyncBridge.getStores === 'function') {
      try { raw = g.VegaSyncBridge.getStores() || []; } catch (e) { raw = []; }
    }
    S.stores = raw.filter(function (s) { return s && (s.status === 'LIVE' || s.live === true || (s.items && s.items.length)); });
  }
  function injectCss() {
    if (document.getElementById('vdLiveCss')) return;
    var st = document.createElement('style');
    st.id = 'vdLiveCss';
    st.textContent =
      '.app-header,.super-nav,.view{display:none!important}' +
      '#vdAppRoot{font-family:Inter,system-ui,-apple-system,sans-serif;background:#f4f7fb;min-height:100vh;color:#0f172a;padding-bottom:84px}' +
      '#vdAppRoot *{box-sizing:border-box}' +
      '.vd-hdr{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.96);backdrop-filter:blur(12px);border-bottom:1px solid #e2e8f0;padding:10px 12px 9px;box-shadow:0 2px 10px rgba(15,23,42,.04)}' +
      '.vd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}' +
      '.vd-top-left{display:flex;align-items:center;gap:8px;min-width:0;flex:1}' +
      '.vd-logo{font-weight:800;font-size:15px;letter-spacing:-.02em;color:#0f172a;white-space:nowrap;flex-shrink:0}' +
      '.vd-loc{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:136px;cursor:pointer}' +
      '.vd-user{background:#0f172a;color:#fff;border:none;border-radius:999px;padding:5px 12px;font-size:11.5px;font-weight:600;white-space:nowrap;flex-shrink:0;cursor:pointer}' +
      '.vd-search{display:flex;align-items:center;gap:6px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:999px;padding:4px 6px 4px 12px;margin-bottom:8px;transition:border-color .15s,background .15s}' +
      '.vd-search:focus-within{border-color:#2563eb;background:#fff}' +
      '.vd-sicon{font-size:13px;opacity:.6;flex-shrink:0}' +
      '.vd-search input{flex:1;min-width:0;border:none;background:transparent;outline:none;font-size:13px;color:#0f172a;padding:4px 0}' +
      '.vd-sbtn{width:28px;height:28px;border-radius:50%;border:none;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;flex-shrink:0}' +
      '.vd-modes{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}' +
      '.vd-modes::-webkit-scrollbar{display:none}' +
      '.vd-mode{flex-shrink:0;border:1px solid #e2e8f0;background:#fff;color:#475569;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}' +
      '.vd-mode.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
      '.vd-wrap{padding:12px;max-width:640px;margin:0 auto}' +
      '.vd-banner{background:linear-gradient(135deg,#0f172a 0%,#1d4ed8 58%,#0ea5e9 100%);border-radius:16px;padding:16px;color:#fff;margin-bottom:14px;box-shadow:0 8px 20px rgba(29,78,216,.18)}' +
      '.vd-btag{display:inline-block;background:rgba(255,255,255,.18);padding:3px 9px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.04em;margin-bottom:6px}' +
      '.vd-btitle{font-size:18px;font-weight:800;line-height:1.2;margin-bottom:4px}' +
      '.vd-bsub{font-size:12.5px;opacity:.92;margin-bottom:12px}' +
      '.vd-bftr{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
      '.vd-bcta{background:#fff;color:#0f172a;border:none;border-radius:999px;padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer}' +
      '.vd-dots{display:flex;gap:5px;align-items:center}' +
      '.vd-dot{width:6px;height:6px;border-radius:999px;background:rgba(255,255,255,.4);border:none;padding:0;cursor:pointer}' +
      '.vd-dot.on{width:16px;background:#fff}' +
      '.vd-ribbon{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin-bottom:14px}' +
      '.vd-ribbon::-webkit-scrollbar{display:none}' +
      '.vd-chip{flex-shrink:0;background:#fff;border:1px solid #e2e8f0;color:#334155;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer}' +
      '.vd-chip.on{background:#eff6ff;color:#1d4ed8;border-color:#93c5fd}' +
      '.vd-sec-h{display:flex;align-items:center;justify-content:space-between;margin:6px 0 10px}' +
      '.vd-sec-t{font-size:14.5px;font-weight:800;color:#0f172a}' +
      '.vd-badge-soon{font-size:10.5px;font-weight:700;background:#fef3c7;color:#92400e;padding:3px 9px;border-radius:999px}' +
      '.vd-badge-live{font-size:10.5px;font-weight:700;background:#dcfce7;color:#166534;padding:3px 9px;border-radius:999px}' +
      '.vd-dir-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}' +
      '.vd-dir-card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:10px 6px;text-align:center;cursor:pointer;box-shadow:0 1px 3px rgba(15,23,42,.03)}' +
      '.vd-dir-ic{font-size:20px;margin-bottom:4px}' +
      '.vd-dir-nm{font-size:11px;font-weight:600;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.vd-empty{background:#fff;border:1px dashed #cbd5e1;border-radius:16px;padding:20px 14px;text-align:center;margin-bottom:14px}' +
      '.vd-empty-t{font-size:14px;font-weight:700;color:#0f172a;margin-bottom:4px}' +
      '.vd-empty-s{font-size:12px;color:#64748b}' +
      '.vd-pgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}' +
      '.vd-pcard{background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 2px 6px rgba(15,23,42,.04)}' +
      '.vd-pimg{width:100%;height:112px;object-fit:cover;background:#f1f5f9}' +
      '.vd-pbody{padding:9px;display:flex;flex-direction:column;gap:4px;flex:1}' +
      '.vd-pstore{font-size:10.5px;font-weight:700;color:#1d4ed8}' +
      '.vd-pname{font-size:12.5px;font-weight:700;color:#0f172a;line-height:1.25}' +
      '.vd-pftr{display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px}' +
      '.vd-pprice{font-size:13px;font-weight:800;color:#0f172a}' +
      '.vd-add{background:#0f172a;color:#fff;border:none;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer}' +
      '.vd-split{display:grid;grid-template-columns:92px 1fr;gap:10px;align-items:start}' +
      '.vd-rail{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:6px;display:flex;flex-direction:column;gap:4px}' +
      '.vd-rail-b{border:none;background:transparent;text-align:left;padding:9px 8px;border-radius:10px;font-size:11.5px;font-weight:600;color:#475569;cursor:pointer}' +
      '.vd-rail-b.on{background:#eff6ff;color:#1d4ed8;font-weight:700}' +
      '.vd-subgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}' +
      '.vd-subcard{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 10px;display:flex;align-items:center;gap:8px;cursor:pointer}' +
      '.vd-ride-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:12px}' +
      '.vd-ride-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}' +
      '.vd-rtab{border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;padding:8px 6px;font-size:11.5px;font-weight:700;color:#334155;cursor:pointer;text-align:center}' +
      '.vd-rtab.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
      '.vd-inp{width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:9px 11px;font-size:13px;margin-bottom:8px;outline:none}' +
      '.vd-btn-p{width:100%;background:#1d4ed8;color:#fff;border:none;border-radius:12px;padding:11px;font-size:13px;font-weight:700;cursor:pointer}' +
      '.vd-acc-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:10px}' +
      '.vd-sync-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}' +
      '.vd-sync-inp{flex:1;min-width:120px;border:1px solid #cbd5e1;border-radius:8px;padding:6px 9px;font-size:12px}' +
      '.vd-sync-pill{font-size:11px;font-weight:700;background:#ecfdf5;color:#047857;padding:4px 8px;border-radius:999px}' +
      '.vd-nav{position:fixed;bottom:0;left:0;right:0;z-index:60;background:rgba(255,255,255,.97);backdrop-filter:blur(12px);border-top:1px solid #e2e8f0;display:grid;grid-template-columns:repeat(5,1fr);padding:6px 6px calc(6px + env(safe-area-inset-bottom))}' +
      '.vd-nb{border:none;background:transparent;display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 2px;border-radius:12px;font-size:10.5px;font-weight:600;color:#64748b;cursor:pointer;position:relative}' +
      '.vd-nb.on{background:#eff6ff;color:#1d4ed8;font-weight:700}' +
      '.vd-nb-ic{font-size:17px;line-height:1}' +
      '.vd-cbadge{position:absolute;top:2px;right:18%;background:#ef4444;color:#fff;border-radius:999px;font-size:9.5px;font-weight:800;padding:1px 5px}' +
      '.vd-modal-bg{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.vd-modal{background:#fff;border-radius:18px;padding:18px;width:100%;max-width:340px;box-shadow:0 20px 40px rgba(15,23,42,.2)}' +
      '.vd-toast{position:fixed;bottom:78px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:600;z-index:90;box-shadow:0 6px 18px rgba(15,23,42,.25)}';
    document.head.appendChild(st);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) {
    S.toast = msg;
    render();
    setTimeout(function () { if (S.toast === msg) { S.toast = ''; render(); } }, 2400);
  }
  function renderHeader() {
    var loc = S.loc || syncLoc();
    var shortLoc = (loc || 'Vijayawada').split(',')[0].trim() || 'Vijayawada';
    var uLabel = S.user ? ('👤 ' + esc((S.user.name || 'Account').split(' ')[0])) : 'Sign In';
    var uAct = S.user ? 'nav' : 'openOtp';
    return '' +
      '<header class="vd-hdr">' +
        '<div class="vd-top">' +
          '<div class="vd-top-left">' +
            '<div class="vd-logo">🚀 Vega Drop</div>' +
            '<button type="button" class="vd-loc" data-act="gps" title="' + esc(loc) + '">📍 ' + esc(shortLoc) + '</button>' +
          '</div>' +
          '<button type="button" class="vd-user" data-act="' + uAct + '" data-val="account">' + uLabel + '</button>' +
        '</div>' +
        '<div class="vd-search">' +
          '<span class="vd-sicon">🔍</span>' +
          '<input id="vdSearchInput" type="search" value="' + esc(S.search) + '" placeholder="Search shops, food, fashion, rides...">' +
          '<button type="button" class="vd-sbtn" data-act="voice" aria-label="Voice search">🎤</button>' +
          '<button type="button" class="vd-sbtn" data-act="cam" aria-label="Visual search">📷</button>' +
        '</div>' +
        '<div class="vd-modes">' +
          MODES.map(function (m) {
            return '<button type="button" class="vd-mode' + (S.mode === m.id ? ' on' : '') + '" data-act="mode" data-val="' + m.id + '">' + esc(m.label) + '</button>';
          }).join('') +
        '</div>' +
      '</header>';
  }
  function renderHome() {
    var b = BANNERS[S.slide % BANNERS.length];
    var q = S.search.trim().toLowerCase();
    var items = [];
    S.stores.forEach(function (st) {
      var stCat = st.category || 'Groceries';
      (st.items || []).forEach(function (it, idx) {
        if (S.cat !== 'All' && (it.category || stCat) !== S.cat) return;
        if (q && (it.name || '').toLowerCase().indexOf(q) === -1 && (st.name || '').toLowerCase().indexOf(q) === -1) return;
        items.push({
          id: it.id || (st.id + '_' + idx),
          store: st.name || 'Vega Partner',
          name: it.name || 'Item',
          price: Number(it.price || 99),
          img: it.img || st.img || '',
          mode: st.mode || S.mode
        });
      });
    });
    var dirHtml = SERVICES.map(function (sv) {
      var act = sv.nav ? 'nav' : (sv.mode ? 'mode' : 'cat');
      var val = sv.nav || sv.mode || sv.cat;
      return '<button type="button" class="vd-dir-card" data-act="' + act + '" data-val="' + esc(val) + '">' +
        '<div class="vd-dir-ic">' + sv.ic + '</div>' +
        '<div class="vd-dir-nm">' + esc(sv.name) + '</div>' +
      '</button>';
    }).join('');
    var listHtml = items.length ? ('<div class="vd-pgrid">' + items.map(function (it) {
      return '<div class="vd-pcard">' +
        (it.img ? '<img class="vd-pimg" src="' + esc(it.img) + '" alt="' + esc(it.name) + '">' : '<div class="vd-pimg"></div>') +
        '<div class="vd-pbody">' +
          '<div class="vd-pstore">' + esc(it.store) + ' · LIVE</div>' +
          '<div class="vd-pname">' + esc(it.name) + '</div>' +
          '<div class="vd-pftr"><span class="vd-pprice">₹' + it.price + '</span><button type="button" class="vd-add" data-act="add" data-id="' + esc(it.id) + '" data-name="' + esc(it.name) + '" data-price="' + it.price + '" data-mode="' + esc(it.mode) + '">+ Add</button></div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>') : (
      '<div class="vd-empty">' +
        '<div class="vd-empty-t">Coming Soon — Partner Onboarding Open</div>' +
        '<div class="vd-empty-s">Live stores & products appear here automatically as soon as local partners sync.</div>' +
      '</div>'
    );
    return '<div class="vd-wrap">' +
      '<div class="vd-banner">' +
        '<div class="vd-btag">' + esc(b.tag) + '</div>' +
        '<div class="vd-btitle">' + esc(b.title) + '</div>' +
        '<div class="vd-bsub">' + esc(b.sub) + '</div>' +
        '<div class="vd-bftr">' +
          '<button type="button" class="vd-bcta" data-act="' + b.act + '" data-val="' + esc(b.val) + '">' + esc(b.cta) + '</button>' +
          '<div class="vd-dots">' + BANNERS.map(function (_, i) {
            return '<button type="button" class="vd-dot' + (i === (S.slide % BANNERS.length) ? ' on' : '') + '" data-act="banner" data-val="' + i + '"></button>';
          }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="vd-ribbon">' + RIBBON.map(function (c) {
        return '<button type="button" class="vd-chip' + (S.cat === c ? ' on' : '') + '" data-act="cat" data-val="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<div class="vd-sec-h"><span class="vd-sec-t">Vega Drop Services</span><span class="' + (items.length ? 'vd-badge-live' : 'vd-badge-soon') + '">' + (items.length ? 'LIVE' : 'Coming Soon') + '</span></div>' +
      '<div class="vd-dir-grid">' + dirHtml + '</div>' +
      '<div class="vd-sec-h"><span class="vd-sec-t">' + (items.length ? 'Live Partner Catalog' : 'Partner Stores') + '</span></div>' +
      listHtml +
    '</div>';
  }
  function renderExplore() {
    var types = ['Vega Rides', 'Parcel Drop', 'Shared Load'];
    var fare = Math.max(25, S.rideDist * 14);
    return '<div class="vd-wrap">' +
      '<div class="vd-sec-h"><span class="vd-sec-t">Travel, Rides & Logistics</span></div>' +
      '<div class="vd-ride-card">' +
        '<div class="vd-ride-tabs">' + types.map(function (t) {
          return '<button type="button" class="vd-rtab' + (S.rideType === t ? ' on' : '') + '" data-act="setRideType" data-val="' + esc(t) + '">' + esc(t) + '</button>';
        }).join('') + '</div>' +
        '<input id="vdRideFrom" class="vd-inp" placeholder="Pickup location (e.g. Benz Circle)" value="' + esc(S.rideFrom) + '">' +
        '<input id="vdRideTo" class="vd-inp" placeholder="Drop location (e.g. PVP Square)" value="' + esc(S.rideTo) + '">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin:6px 0 12px;font-size:12.5px;font-weight:600">' +
          '<span>Distance (km): <input id="vdRideDist" type="number" min="1" max="100" value="' + S.rideDist + '" style="width:58px;border:1px solid #cbd5e1;border-radius:6px;padding:3px 6px"></span>' +
          '<span>Est. Fare: <strong>₹' + fare + '</strong></span>' +
        '</div>' +
        '<button type="button" class="vd-btn-p" data-act="bookRide">Book ' + esc(S.rideType) + ' · ₹' + fare + '</button>' +
      '</div>' +
    '</div>';
  }
  function renderCategories() {
    var cats = Object.keys(SUBCATS);
    var subs = SUBCATS[S.subCat] || SUBCATS.Groceries;
    return '<div class="vd-wrap">' +
      '<div class="vd-sec-h"><span class="vd-sec-t">Browse Categories</span></div>' +
      '<div class="vd-split">' +
        '<div class="vd-rail">' + cats.map(function (c) {
          return '<button type="button" class="vd-rail-b' + (S.subCat === c ? ' on' : '') + '" data-act="subcat" data-val="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div>' +
        '<div class="vd-subgrid">' + subs.map(function (sb) {
          return '<button type="button" class="vd-subcard" data-act="openCat" data-val="' + esc(S.subCat) + '">' +
            '<span style="font-size:20px">' + sb.ic + '</span>' +
            '<span style="font-size:12px;font-weight:700;color:#0f172a;text-align:left">' + esc(sb.n) + '</span>' +
          '</button>';
        }).join('') + '</div>' +
      '</div>' +
    '</div>';
  }
  function renderAccount() {
    var cid = (document.getElementById('custIdInput') && document.getElementById('custIdInput').value) || localStorage.getItem('vd_cust_id') || 'CUST-001';
    return '<div class="vd-wrap">' +
      '<div class="vd-acc-card">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
          '<div><div style="font-size:15px;font-weight:800">' + (S.user ? esc(S.user.name || 'Vega Member') : 'Guest User') + '</div><div style="font-size:12px;color:#64748b">' + (S.user ? esc(S.user.phone || 'Verified') : 'Sign in with OTP for faster checkout') + '</div></div>' +
          (S.user ? '<button type="button" class="vd-add" data-act="logout">Sign Out</button>' : '<button type="button" class="vd-add" data-act="openOtp">Sign In</button>') +
        '</div>' +
      '</div>' +
      '<div class="vd-acc-card">' +
        '<div style="display:flex;align-items:center;justify-content:space-between">' +
          '<span style="font-size:13px;font-weight:700">Vega Wallet: ₹' + S.wallet + '</span>' +
          '<button type="button" class="vd-add" data-act="topupWallet">+ ₹500</button>' +
        '</div>' +
      '</div>' +
      '<div class="vd-acc-card">' +
        '<div style="font-size:13px;font-weight:700;margin-bottom:6px">Partner & Live Sync</div>' +
        '<div class="vd-sync-row">' +
          '<input id="custIdInput" class="vd-sync-inp" value="' + esc(cid) + '" placeholder="Customer ID">' +
          '<span id="syncPill" class="vd-sync-pill">Sync Ready</span>' +
          '<button type="button" class="vd-add" data-act="syncNow">Sync Now</button>' +
        '</div>' +
      '</div>' +
      '<div class="vd-acc-card">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><span style="font-size:13px;font-weight:700">Saved Addresses</span><button type="button" class="vd-chip" data-act="addAddr">+ Add</button></div>' +
        S.addrs.map(function (a) { return '<div style="font-size:12px;color:#475569;padding:3px 0">📍 ' + esc(a) + '</div>'; }).join('') +
      '</div>' +
      '<div class="vd-acc-card">' +
        '<div style="font-size:13px;font-weight:700;margin-bottom:6px">Recent Orders (' + S.orders.length + ')</div>' +
        (S.orders.length ? S.orders.slice(0, 5).map(function (o) {
          return '<div style="font-size:12px;padding:5px 0;border-top:1px solid #f1f5f9">#' + esc(o.id) + ' · ' + esc(o.type || 'Order') + ' · <strong>₹' + esc(o.total) + '</strong>' + (o.otp ? ' · OTP: ' + esc(o.otp) : '') + '</div>';
        }).join('') : '<div style="font-size:12px;color:#64748b">No orders yet.</div>') +
      '</div>' +
    '</div>';
  }
  function renderCart() {
    var list = S.cart[S.cartTab] || [];
    var sub = list.reduce(function (a, b) { return a + b.price * b.qty; }, 0);
    var disc = S.coupon.toUpperCase() === 'VEGA10' ? Math.round(sub * 0.1) : 0;
    var total = Math.max(0, sub - disc);
    return '<div class="vd-wrap">' +
      '<div class="vd-ride-tabs" style="grid-template-columns:1fr 1fr">' +
        '<button type="button" class="vd-rtab' + (S.cartTab === 'mall' ? ' on' : '') + '" data-act="setCartTab" data-val="mall">Vega Mall (' + S.cart.mall.length + ')</button>' +
        '<button type="button" class="vd-rtab' + (S.cartTab === 'express' ? ' on' : '') + '" data-act="setCartTab" data-val="express">Vega Express (' + S.cart.express.length + ')</button>' +
      '</div>' +
      (list.length ? (
        list.map(function (it, i) {
          return '<div class="vd-acc-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<div><div style="font-size:13px;font-weight:700">' + esc(it.name) + '</div><div style="font-size:12px;color:#64748b">₹' + it.price + ' each</div></div>' +
            '<div style="display:flex;align-items:center;gap:6px"><button type="button" class="vd-chip" data-act="qty" data-idx="' + i + '" data-d="-1">-</button><strong>' + it.qty + '</strong><button type="button" class="vd-chip" data-act="qty" data-idx="' + i + '" data-d="1">+</button></div>' +
          '</div>';
        }).join('') +
        '<div class="vd-acc-card">' +
          '<div style="display:flex;gap:6px;margin-bottom:8px"><input id="vdCouponInput" class="vd-sync-inp" value="' + esc(S.coupon) + '" placeholder="Promo code (e.g. VEGA10)"><button type="button" class="vd-add" data-act="applyCoupon">Apply</button></div>' +
          '<div style="font-size:13px;margin-bottom:8px">Subtotal: ₹' + sub + (disc ? ' · Discount: -₹' + disc : '') + ' · <strong>Total: ₹' + total + '</strong></div>' +
          '<button type="button" class="vd-btn-p" data-act="placeOrder">Place Order · ₹' + total + '</button>' +
        '</div>'
      ) : '<div class="vd-empty"><div class="vd-empty-t">Your ' + (S.cartTab === 'mall' ? 'Vega Mall' : 'Vega Express') + ' cart is empty</div><div class="vd-empty-s">Add items from live partner stores to check out.</div></div>') +
    '</div>';
  }
  function renderNav() {
    var cnt = (S.cart.mall.length + S.cart.express.length);
    var tabs = [
      { id: 'home', ic: '🏠', lb: 'Home' },
      { id: 'explore', ic: '🧭', lb: 'Explore' },
      { id: 'categories', ic: '🗂️', lb: 'Categories' },
      { id: 'account', ic: '👤', lb: 'Account' },
      { id: 'cart', ic: '🛒', lb: 'Cart', badge: cnt }
    ];
    return '<nav class="vd-nav">' + tabs.map(function (t) {
      return '<button type="button" class="vd-nb' + (S.tab === t.id ? ' on' : '') + '" data-act="nav" data-val="' + t.id + '">' +
        '<span class="vd-nb-ic">' + t.ic + '</span>' +
        '<span>' + t.lb + '</span>' +
        (t.badge ? '<span class="vd-cbadge">' + t.badge + '</span>' : '') +
      '</button>';
    }).join('') + '</nav>';
  }
  function renderOtpModal() {
    if (!S.otpModal) return '';
    return '<div class="vd-modal-bg"><div class="vd-modal">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><strong>Sign in to Vega Drop</strong><button type="button" class="vd-chip" data-act="closeOtp">✕</button></div>' +
      (S.otpStep === 'phone'
        ? '<input id="vdOtpPhone" class="vd-inp" type="tel" placeholder="10-digit mobile number" value="' + esc(S.otpPhone) + '"><button type="button" class="vd-btn-p" data-act="sendOtp">Send OTP</button>'
        : '<input id="vdOtpCode" class="vd-inp" type="text" placeholder="Enter 4-digit OTP"><button type="button" class="vd-btn-p" data-act="verifyOtp">Verify & Sign In</button>') +
    '</div></div>';
  }
  function render() {
    injectCss();
    loadStores();
    var root = document.getElementById('vdAppRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'vdAppRoot';
      document.body.appendChild(root);
    }
    var body = S.tab === 'explore' ? renderExplore()
      : S.tab === 'categories' ? renderCategories()
      : S.tab === 'account' ? renderAccount()
      : S.tab === 'cart' ? renderCart()
      : renderHome();
    root.innerHTML = renderHeader() + body + renderNav() + renderOtpModal() + (S.toast ? '<div id="vdToast" class="vd-toast">' + esc(S.toast) + '</div>' : '');
  }
  function triggerGps() {
    if (typeof g.detectLocation === 'function') {
      g.detectLocation();
      setTimeout(function () { S.loc = syncLoc(); render(); toast('Location updated'); }, 600);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function () {
        S.loc = 'Vijayawada, AP';
        localStorage.setItem('vd_loc', S.loc);
        render();
        toast('GPS location updated');
      }, function () { toast('Using Vijayawada, AP'); });
    } else {
      toast('Using ' + syncLoc());
    }
  }
  function setSearch(v) { S.search = v; render(); }
  function placeOrder() {
    var list = S.cart[S.cartTab] || [];
    if (!list.length) return;
    var sub = list.reduce(function (a, b) { return a + b.price * b.qty; }, 0);
    var disc = S.coupon.toUpperCase() === 'VEGA10' ? Math.round(sub * 0.1) : 0;
    var total = Math.max(0, sub - disc);
    S.orders.unshift({ id: 'VD' + Date.now().toString().slice(-4), type: S.cartTab === 'express' ? 'Express' : 'Mall', total: total });
    jset('vd_orders', S.orders);
    S.cart[S.cartTab] = [];
    jset('vd_cart', S.cart);
    S.tab = 'account';
    render();
    toast('Order placed! Total ₹' + total);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var a = t.getAttribute('data-act');
    var v = t.getAttribute('data-val') || '';
    if (a === 'gps') triggerGps();
    else if (a === 'openOtp') { S.otpModal = true; S.otpStep = 'phone'; render(); }
    else if (a === 'closeOtp') { S.otpModal = false; render(); }
    else if (a === 'sendOtp') {
      var ph = document.getElementById('vdOtpPhone');
      S.otpPhone = ph ? ph.value.trim() : '';
      if (S.otpPhone.length < 10) { toast('Enter valid 10-digit number'); return; }
      S.otpGen = String(Math.floor(1000 + Math.random() * 9000));
      S.otpStep = 'code';
      render();
      toast('Demo OTP: ' + S.otpGen);
    }
    else if (a === 'verifyOtp') {
      var cd = document.getElementById('vdOtpCode');
      if (cd && (cd.value.trim() === S.otpGen || cd.value.trim() === '1234')) {
        S.user = { name: 'Vega User', phone: S.otpPhone };
        jset('vd_user', S.user);
        S.otpModal = false;
        render();
        toast('Signed in to Vega Drop');
      } else { toast('Invalid OTP'); }
    }
    else if (a === 'logout') { S.user = null; localStorage.removeItem('vd_user'); render(); toast('Signed out'); }
    else if (a === 'mode') { S.mode = v; S.tab = 'home'; render(); }
    else if (a === 'banner') { S.slide = Number(v || 0); render(); }
    else if (a === 'cat') { S.cat = v; S.tab = 'home'; render(); }
    else if (a === 'subcat') { S.subCat = v; render(); }
    else if (a === 'openCat') { S.cat = v; S.tab = 'home'; render(); }
    else if (a === 'nav') { S.tab = v; render(); }
    else if (a === 'voice') toast('Voice search ready');
    else if (a === 'cam') toast('Visual search ready');
    else if (a === 'syncNow') {
      if (typeof g.syncCustomerAdmin === 'function') g.syncCustomerAdmin();
      render();
      toast('Synced with Vega Drop');
    }
    else if (a === 'add') {
      var m = t.getAttribute('data-mode') === 'express' ? 'express' : 'mall';
      var id = t.getAttribute('data-id');
      var nm = t.getAttribute('data-name');
      var pr = Number(t.getAttribute('data-price') || 0);
      var arr = S.cart[m];
      var ex = arr.filter(function (x) { return x.id === id; })[0];
      if (ex) ex.qty += 1; else arr.push({ id: id, name: nm, price: pr, qty: 1 });
      jset('vd_cart', S.cart);
      render();
      toast(nm + ' added to cart');
    }
    else if (a === 'setRideType') { S.rideType = v; render(); }
    else if (a === 'bookRide') {
      var otp = String(Math.floor(1000 + Math.random() * 9000));
      S.orders.unshift({ id: 'RD' + Date.now().toString().slice(-4), type: 'Rides', total: Math.max(25, S.rideDist * 14), otp: otp });
      jset('vd_orders', S.orders);
      S.tab = 'account';
      render();
      toast(S.rideType + ' booked! OTP: ' + otp);
    }
    else if (a === 'claimDeal') { S.coupon = 'VEGA10'; S.tab = 'cart'; render(); toast('VEGA10 applied to Cart'); }
    else if (a === 'topupWallet') { S.wallet += 500; localStorage.setItem('vd_wallet', S.wallet); render(); toast('+₹500 added to Vega Wallet'); }
    else if (a === 'setOrderFilter') { S.orderFilter = v; render(); }
    else if (a === 'addAddr') { var na = prompt('Enter delivery address:'); if (na) { S.addrs.push(na); jset('vd_addrs', S.addrs); render(); } }
    else if (a === 'setLang') { S.lang = v; localStorage.setItem('vd_lang', v); render(); toast('Language: ' + v); }
    else if (a === 'setCartTab') { S.cartTab = v; render(); }
    else if (a === 'qty') {
      var i = Number(t.getAttribute('data-idx')), d = Number(t.getAttribute('data-d'));
      var arr2 = S.cart[S.cartTab];
      arr2[i].qty += d;
      if (arr2[i].qty <= 0) arr2.splice(i, 1);
      jset('vd_cart', S.cart);
      render();
    }
    else if (a === 'applyCoupon') {
      var ci = document.getElementById('vdCouponInput');
      S.coupon = ci ? ci.value.trim() : '';
      render();
      toast(S.coupon.toUpperCase() === 'VEGA10' ? 'VEGA10 10% off applied' : 'Coupon updated');
    }
    else if (a === 'setPay') { S.payMethod = v; render(); }
    else if (a === 'placeOrder') placeOrder();
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'vdSearchInput') setSearch(e.target.value);
    else if (e.target && e.target.id === 'vdRideDist') { S.rideDist = Math.max(1, Number(e.target.value || 1)); render(); }
  });
  g.VegaLiveCatalog = {
    render: render, renderHome: renderHome, renderExplore: renderExplore, renderCategories: renderCategories,
    renderAccount: renderAccount, renderCart: renderCart, renderNav: renderNav, renderOtpModal: renderOtpModal,
    triggerGps: triggerGps, setSearch: setSearch, placeOrder: placeOrder
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})(window);
