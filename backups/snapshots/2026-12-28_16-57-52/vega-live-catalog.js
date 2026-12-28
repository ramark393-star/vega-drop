/* Vega Drop Super-App Catalog & Consumer UI - Maddineni Technologies */
(function (g) {
  'use strict';
  var MODES = [
    { id: 'mall', icon: '🛍️', label: 'Vega Mall', sub: 'All-in-One' },
    { id: 'express', icon: '⚡', label: 'Vega Express', sub: '10-20 min' },
    { id: 'rides', icon: '🛵', label: 'Travel & Rides', sub: 'Bike/Cab/Load' },
    { id: 'deals', icon: '🏷️', label: 'Vega Deals', sub: 'Daily Savings' }
  ];
  var RIBBON = ['For You', 'Fashion', 'Mobiles', 'Electronics', 'Beauty', 'Home', 'Grocery', 'Fresh Meat', 'Footwear', 'Home Services'];
  var BANNERS = [
    { cls: '', title: 'Vega Mall — Maddineni Technologies', sub: 'Everything local & trusted. Partner onboarding open across Vijayawada.' },
    { cls: 'express', title: 'Vega Express — 10–20 Min Delivery', sub: 'Grocery, Fresh Meat & Hot Food from verified neighbourhood stores.' },
    { cls: 'rides', title: 'Vega Travel, Parcel & Shared Load', sub: 'Book Bike, Auto, Cab, Instant Courier or Mini Truck in seconds.' },
    { cls: 'deals', title: 'Vega Deals — Daily Savings', sub: 'Use code VEGA10 for extra savings on your first Vega Drop order.' }
  ];
  var CAT_TREE = [
    { id: 'fashion', icon: '👕', name: 'Fashion', subs: [['Men Wear', '👔'], ['Women Wear', '👗'], ['Kids', '🧒'], ['Ethnic', '👘']] },
    { id: 'mobiles', icon: '📱', name: 'Mobiles', subs: [['Smartphones', '📲'], ['Cases & Audio', '🎧'], ['Chargers', '🔌'], ['Tablets', '📟']] },
    { id: 'appliances', icon: '🧺', name: 'Appliances', subs: [['Kitchen', '🍳'], ['Cooling & AC', '❄️'], ['Washing', '🫧'], ['Small Appl.', '☕']] },
    { id: 'electronics', icon: '💻', name: 'Electronics', subs: [['Laptops', '💻'], ['TV & Audio', '📺'], ['Cameras', '📷'], ['Accessories', '🖱️']] },
    { id: 'home', icon: '🏠', name: 'Home', subs: [['Decor', '🪴'], ['Bedding', '🛏️'], ['Storage', '📦'], ['Lighting', '💡']] },
    { id: 'beauty', icon: '💄', name: 'Beauty', subs: [['Skincare', '🧴'], ['Makeup', '💋'], ['Grooming', '🪒'], ['Fragrance', '🌸']] },
    { id: 'food', icon: '🥗', name: 'Food & Health', subs: [['Grocery', '🛒'], ['Fresh Meat', '🍗'], ['Restaurants', '🍛'], ['Pharmacy', '💊']] },
    { id: 'sports', icon: '🏏', name: 'Sports', subs: [['Fitness', '🏋️'], ['Cricket', '🏏'], ['Cycling', '🚴'], ['Outdoor', '⛺']] },
    { id: 'auto', icon: '🚗', name: 'Auto', subs: [['Car Care', '🧽'], ['Helmets', '🪖'], ['Tyres & Oils', '🛞'], ['Accessories', '🔧']] },
    { id: 'furniture', icon: '🛋️', name: 'Furniture', subs: [['Sofas', '🛋️'], ['Beds', '🛏️'], ['Study Desk', '🪑'], ['Wardrobes', '🚪']] },
    { id: 'bikes', icon: '🏍️', name: 'Bikes', subs: [['EV Scooters', '🛵'], ['Motorbikes', '🏍️'], ['Spares', '⚙️'], ['Riding Gear', '🦺']] },
    { id: 'services', icon: '🛠️', name: 'Home Services', subs: [['Electrician', '⚡'], ['Plumber', '🔧'], ['AC Repair', '❄️'], ['Cleaning', '🧹']] }
  ];

  var st = {
    mode: 'mall', tab: 'home', ribbon: 'For You', sideCat: 'fashion',
    cartTab: 'mall', orderFilter: 'All', pay: 'UPI', coupon: '', query: '',
    bannerIdx: 0, phone: localStorage.getItem('vd_phone') || '',
    lang: localStorage.getItem('vd_lang') || 'English',
    cart: JSON.parse(localStorage.getItem('vd_cart') || '{"mall":[],"express":[]}'),
    orders: JSON.parse(localStorage.getItem('vd_orders') || '[]'),
    wishlist: JSON.parse(localStorage.getItem('vd_wish') || '[]'),
    liveItems: []
  };

  function save() {
    localStorage.setItem('vd_cart', JSON.stringify(st.cart));
    localStorage.setItem('vd_orders', JSON.stringify(st.orders));
    localStorage.setItem('vd_wish', JSON.stringify(st.wishlist));
  }

  function readLive() {
    var src = [];
    if (g.VegaSyncBridge && typeof g.VegaSyncBridge.getItems === 'function') src = g.VegaSyncBridge.getItems() || [];
    else if (Array.isArray(g.vegaProducts)) src = g.vegaProducts;
    else if (Array.isArray(g.products)) src = g.products;
    else { try { src = JSON.parse(localStorage.getItem('vega_live_products') || '[]'); } catch (e) { src = []; } }
    st.liveItems = Array.isArray(src) ? src : [];
  }

  function getAddr() {
    var el = document.getElementById('locInput');
    return (el && el.value.trim()) ? el.value.trim() : 'HOME • Vijayawada';
  }

  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function renderHeader() {
    var modesHtml = MODES.map(function (m) {
      return '<button class="vd-mode-btn ' + (st.mode === m.id ? 'active' : '') + '" data-mode="' + m.id + '" onclick="VegaLiveCatalog.setMode(\'' + m.id + '\')"><span>' + m.icon + '</span>' + m.label + '</button>';
    }).join('');
    var userBtn = st.phone ? '👤 +91 ' + esc(st.phone.slice(-4).padStart(10, '•')) : '🔐 Login / OTP';
    return '<div class="vd-header">' +
      '<div class="vd-modes">' + modesHtml + '</div>' +
      '<div class="vd-loc-bar">' +
        '<button class="vd-loc-pill" onclick="VegaLiveCatalog.pickLocation()">📍 <span>' + esc(getAddr()) + '</span> <small>▾</small></button>' +
        '<button class="vd-login-chip" onclick="VegaLiveCatalog.openOtp()">' + userBtn + '</button>' +
      '</div>' +
      '<div class="vd-search-row">' +
        '<div class="vd-search-pill"><span>🔍</span><input id="vdSearchIn" value="' + esc(st.query) + '" placeholder="Search Vega Mall, Express, Rides..." oninput="VegaLiveCatalog.search(this.value)">' +
        '<button class="vd-icon-btn" title="Voice Search" onclick="VegaLiveCatalog.voiceSearch()">🎤</button>' +
        '<button class="vd-icon-btn" title="Visual Search" onclick="VegaLiveCatalog.camSearch()">📷</button></div>' +
      '</div></div>';
  }

  function filterItems() {
    return st.liveItems.filter(function (it) {
      var q = st.query.toLowerCase();
      var okQ = !q || (it.name || '').toLowerCase().indexOf(q) > -1 || (it.category || '').toLowerCase().indexOf(q) > -1;
      var okR = st.ribbon === 'For You' || (it.category || '').toLowerCase().indexOf(st.ribbon.toLowerCase()) > -1;
      return okQ && okR;
    });
  }

  function renderHome() {
    var rib = RIBBON.map(function (r) {
      return '<button class="vd-chip ' + (st.ribbon === r ? 'active' : '') + '" onclick="VegaLiveCatalog.setRibbon(\'' + r + '\')">' + r + '</button>';
    }).join('');
    var b = BANNERS[st.bannerIdx % BANNERS.length];
    var dots = BANNERS.map(function (_, i) {
      return '<span class="vd-dot ' + (i === st.bannerIdx ? 'active' : '') + '" onclick="VegaLiveCatalog.setBanner(' + i + ')"></span>';
    }).join('');
    var items = filterItems();
    var grid = '';
    if (items.length) {
      grid = items.map(function (it, idx) {
        var bucket = (it.mode === 'express' || st.mode === 'express') ? 'express' : 'mall';
        return '<div class="vd-card"><div class="vd-card-img">' + (it.image ? '<img src="' + esc(it.image) + '" alt="">' : '📦') + '</div>' +
          '<div><span class="vd-badge live">LIVE</span><h4>' + esc(it.name) + '</h4>' +
          '<div class="vd-price-row"><span class="vd-price">₹' + (it.price || 0) + '</span>' +
          '<button class="vd-add-btn" onclick="VegaLiveCatalog.addCart(\'' + bucket + '\',' + idx + ')">+ Add</button></div></div></div>';
      }).join('');
    } else {
      var cards = [
        ['🏪 Local Stores & Mall', 'Vega Mall Onboarding Open'],
        ['⚡ 10–20 Min Express', 'Grocery & Fresh Meat Partners'],
        ['🍛 Restaurants & Cloud Kitchens', 'Vijayawada Kitchens Joining'],
        ['🛠️ Home Services & Rides', 'Verified Local Pros Onboarding']
      ];
      grid = cards.map(function (c) {
        return '<div class="vd-card"><div class="vd-card-img">' + c[0].split(' ')[0] + '</div>' +
          '<div><span class="vd-badge soon">Coming Soon</span><h4>' + c[0].slice(2) + '</h4>' +
          '<small style="color:var(--vd-muted);font-size:11px">' + c[1] + ' — Auto-goes LIVE via Sync</small></div></div>';
      }).join('');
    }
    return '<div class="vd-ribbon">' + rib + '</div>' +
      '<div class="vd-slider"><div class="vd-banner ' + b.cls + '"><h3>' + b.title + '</h3><p>' + b.sub + '</p></div><div class="vd-dots">' + dots + '</div></div>' +
      '<div class="vd-sec-title"><span>' + (items.length ? 'Live Near You' : 'Partner Onboarding Open') + '</span><small style="color:var(--vd-muted)">' + esc(st.mode.toUpperCase()) + '</small></div>' +
      '<div class="vd-grid-2">' + grid + '</div>';
  }

  function renderExplore() {
    return '<div class="vd-sec-title"><span>Quick Mobility & Delivery</span></div>' +
      '<div class="vd-srv-grid">' +
        '<div class="vd-srv-card" onclick="VegaLiveCatalog.bookService(\'Vega Rides (Bike/Auto/Cab)\')"><span>🛵</span>Rides</div>' +
        '<div class="vd-srv-card" onclick="VegaLiveCatalog.bookService(\'Vega Parcel Courier\')"><span>📦</span>Parcel</div>' +
        '<div class="vd-srv-card" onclick="VegaLiveCatalog.bookService(\'Shared Load & Tempo\')"><span>🚛</span>Shared Load</div>' +
      '</div>' +
      '<div class="vd-box"><div class="vd-sec-title" style="margin-top:0"><span>Trending Local Storefronts</span><span class="vd-badge soon">Onboarding</span></div>' +
      '<p style="font-size:12px;color:var(--vd-muted);margin:0">Verified Vijayawada merchants, kiranas & restaurants appear here automatically as soon as they sync via VegaSyncBridge.</p></div>' +
      '<div class="vd-box"><div class="vd-sec-title" style="margin-top:0"><span>Curated Vega Deals</span><span class="vd-badge live">VEGA10</span></div>' +
      '<p style="font-size:12px;color:var(--vd-muted);margin:0">Apply promo code <b>VEGA10</b> in Cart for 10% off on Mall & Express orders.</p></div>';
  }

  function renderCategories() {
    var active = CAT_TREE.find(function (c) { return c.id === st.sideCat; }) || CAT_TREE[0];
    var side = CAT_TREE.map(function (c) {
      return '<div class="vd-side-item ' + (c.id === active.id ? 'active' : '') + '" onclick="VegaLiveCatalog.setSideCat(\'' + c.id + '\')"><span>' + c.icon + '</span>' + c.name + '</div>';
    }).join('');
    var subs = active.subs.map(function (s) {
      var hasLive = st.liveItems.some(function (it) { return (it.category || '').toLowerCase().indexOf(s[0].toLowerCase()) > -1; });
      return '<div class="vd-sub-card" onclick="VegaLiveCatalog.openSub(\'' + s[0] + '\')"><span>' + s[1] + '</span><b>' + s[0] + '</b>' +
        '<span class="vd-badge ' + (hasLive ? 'live' : 'soon') + '">' + (hasLive ? 'LIVE' : 'Coming Soon') + '</span></div>';
    }).join('');
    return '<div class="vd-split"><div class="vd-side">' + side + '</div>' +
      '<div class="vd-sub-pane"><div class="vd-sec-title" style="margin-top:0"><span>' + active.icon + ' ' + active.name + '</span></div>' +
      '<div class="vd-sub-grid">' + subs + '</div></div></div>';
  }

  function renderAccount() {
    var ordHtml = st.orders.filter(function (o) { return st.orderFilter === 'All' || o.type === st.orderFilter; }).map(function (o) {
      return '<div style="border-top:1px solid var(--vd-border);padding-top:8px;margin-top:8px;font-size:12px">' +
        '<b>#' + o.id + ' (' + o.type + ') — ₹' + o.total + '</b> • OTP: <b>' + o.otp + '</b>' +
        '<div class="vd-milestone"><span class="done">✓ Placed</span><span class="done">✓ Packed</span><span>• Out</span><span>• OTP Verified</span></div></div>';
    }).join('') || '<p style="font-size:12px;color:var(--vd-muted);margin:6px 0 0">No orders yet. Your live OTP milestone tracker will appear here.</p>';

    return '<div class="vd-box" style="display:flex;justify-content:space-between;align-items:center">' +
      '<div><h3 style="margin:0;font-size:15px">' + (st.phone ? 'Hi, +91 ' + esc(st.phone) : 'Welcome to Vega Drop') + '</h3>' +
      '<small style="color:var(--vd-muted)">Maddineni Technologies • Vijayawada</small></div>' +
      '<button class="vd-btn-outline" onclick="VegaLiveCatalog.openOtp()">' + (st.phone ? 'Switch' : 'Login OTP') + '</button></div>' +
      '<div class="vd-box"><div class="vd-sec-title" style="margin-top:0"><span>My Orders</span>' +
      '<select onchange="VegaLiveCatalog.setOrderFilter(this.value)" style="font-size:11px;border:1px solid var(--vd-border);border-radius:6px;padding:2px 6px">' +
      '<option>All</option><option>Mall</option><option>Express</option><option>Service</option></select></div>' + ordHtml + '</div>' +
      '<div class="vd-box">' +
        '<div class="vd-menu-row" onclick="VegaLiveCatalog.toast(\'Wishlist: ' + st.wishlist.length + ' saved items\')"><span>❤️ Wishlist</span><span>' + st.wishlist.length + ' ▸</span></div>' +
        '<div class="vd-menu-row" onclick="VegaLiveCatalog.toast(\'Vega Wallet Balance: ₹0 • UPI & Razorpay Ready\')"><span>💳 Vega Wallet & Saved Payments</span><span>▸</span></div>' +
        '<div class="vd-menu-row" onclick="VegaLiveCatalog.pickLocation()"><span>📍 Saved Addresses</span><span>' + esc(getAddr()) + ' ▸</span></div>' +
        '<div class="vd-menu-row" onclick="VegaLiveCatalog.cycleLang()"><span>🌐 Language</span><span>' + esc(st.lang) + ' ▸</span></div>' +
        '<a class="vd-menu-row" href="support.html"><span>❓ FAQ & Support</span><span>▸</span></a>' +
        '<a class="vd-menu-row" href="privacy-policy.html"><span>🔒 Privacy Policy</span><span>▸</span></a>' +
        '<a class="vd-menu-row" href="terms.html"><span>📄 Terms & Conditions</span><span>▸</span></a>' +
        '<a class="vd-menu-row" href="vendor.html"><span>🏪 Sell on Vega Drop</span><span class="vd-badge live">Partner</span></a>' +
      '</div>' +
      '<div class="vd-box vd-account-sync" id="vdAccountSync"><div class="vd-sec-title" style="margin-top:0"><span>Sync & Diagnostics</span>' +
      '<button class="vd-btn-outline" onclick="if(window.syncCustomerAdmin)syncCustomerAdmin()">Sync Now</button></div></div>';
  }

  function renderCart() {
    var list = st.cart[st.cartTab] || [];
    var sub = list.reduce(function (a, b) { return a + (b.price || 0) * b.qty; }, 0);
    var disc = st.coupon.toUpperCase() === 'VEGA10' ? Math.round(sub * 0.1) : 0;
    var total = Math.max(0, sub - disc);
    var itemsHtml = list.map(function (it, i) {
      return '<div class="vd-box" style="display:flex;justify-content:space-between;align-items:center">' +
        '<div><b>' + esc(it.name) + '</b><div style="font-size:12px;color:var(--vd-muted)">₹' + it.price + '</div></div>' +
        '<div class="vd-qty"><button onclick="VegaLiveCatalog.qty(' + i + ',-1)">-</button><span>' + it.qty + '</span><button onclick="VegaLiveCatalog.qty(' + i + ',1)">+</button></div></div>';
    }).join('') || '<div class="vd-box" style="text-align:center;color:var(--vd-muted);font-size:13px">Your ' + (st.cartTab === 'mall' ? 'Vega Mall' : 'Vega Express') + ' cart is empty.</div>';

    var pays = ['Razorpay', 'UPI', 'Vega Wallet', 'COD'].map(function (p) {
      return '<button class="vd-pay-btn ' + (st.pay === p ? 'active' : '') + '" onclick="VegaLiveCatalog.setPay(\'' + p + '\')">' + p + '</button>';
    }).join('');

    return '<div class="vd-cart-tabs">' +
      '<button class="vd-cart-tab ' + (st.cartTab === 'mall' ? 'active' : '') + '" onclick="VegaLiveCatalog.setCartTab(\'mall\')">🛍️ Vega Mall (' + st.cart.mall.length + ')</button>' +
      '<button class="vd-cart-tab ' + (st.cartTab === 'express' ? 'active' : '') + '" onclick="VegaLiveCatalog.setCartTab(\'express\')">⚡ Vega Express (' + st.cart.express.length + ')</button>' +
      '</div>' + itemsHtml +
      '<div class="vd-box"><div style="display:flex;gap:6px"><input class="vd-input" style="margin:0" id="vdCouponIn" value="' + esc(st.coupon) + '" placeholder="Promo code (try VEGA10)">' +
      '<button class="vd-btn-outline" onclick="VegaLiveCatalog.applyCoupon()">Apply</button></div>' +
      '<div class="vd-pay-grid">' + pays + '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:13px;margin:6px 0"><span>Total (incl. ₹' + disc + ' saved)</span><b>₹' + total + '</b></div>' +
      '<button class="vd-btn-primary" onclick="VegaLiveCatalog.checkout()">Checkout with ' + st.pay + '</button></div>';
  }

  function renderNav() {
    var cnt = st.cart.mall.length + st.cart.express.length;
    var tabs = [
      ['home', '🏠', 'Home'], ['explore', '🧭', 'Explore'], ['categories', '🗂️', 'Categories'],
      ['account', '👤', 'Account'], ['cart', '🛒', 'Cart']
    ];
    return '<div class="vd-bottom-nav">' + tabs.map(function (t) {
      return '<button class="vd-nav-btn ' + (st.tab === t[0] ? 'active' : '') + '" onclick="VegaLiveCatalog.setTab(\'' + t[0] + '\')">' +
        '<span>' + t[1] + '</span>' + t[2] + (t[0] === 'cart' && cnt ? '<i class="vd-nav-badge">' + cnt + '</i>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function render() {
    readLive();
    var root = document.getElementById('vdSuperApp');
    if (!root) {
      root = document.createElement('div');
      root.id = 'vdSuperApp';
      document.body.prepend(root);
    }
    var view = st.tab === 'home' ? renderHome() : st.tab === 'explore' ? renderExplore() :
      st.tab === 'categories' ? renderCategories() : st.tab === 'account' ? renderAccount() : renderCart();
    root.innerHTML = renderHeader() + '<div class="vd-app">' + view + '</div>' + renderNav();
    if (st.tab === 'account') {
      var box = document.getElementById('vdAccountSync');
      ['custIdInput', 'syncPill'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && box && el.parentNode !== box) box.appendChild(el);
      });
    }
  }

  function ensureSheet() {
    var b = document.getElementById('vdSheetBackdrop');
    if (!b) {
      b = document.createElement('div');
      b.id = 'vdSheetBackdrop';
      b.className = 'vd-backdrop';
      b.innerHTML = '<div class="vd-sheet" id="vdSheetBody"></div>';
      b.onclick = function (e) { if (e.target === b) b.classList.remove('open'); };
      document.body.appendChild(b);
    }
    return b;
  }

  g.VegaLiveCatalog = {
    refresh: render,
    setMode: function (m) { st.mode = m; st.tab = 'home'; render(); },
    setTab: function (t) { st.tab = t; render(); },
    setRibbon: function (r) { st.ribbon = r; render(); },
    setBanner: function (i) { st.bannerIdx = i; render(); },
    setSideCat: function (c) { st.sideCat = c; render(); },
    setCartTab: function (t) { st.cartTab = t; render(); },
    setPay: function (p) { st.pay = p; render(); },
    setOrderFilter: function (f) { st.orderFilter = f; render(); },
    search: function (q) { st.query = q; render(); var i = document.getElementById('vdSearchIn'); if (i) { i.focus(); i.setSelectionRange(q.length, q.length); } },
    openSub: function (name) { st.ribbon = 'For You'; st.query = name; st.tab = 'home'; render(); },
    pickLocation: function () {
      if (typeof g.detectLocation === 'function') g.detectLocation();
      else this.toast('Location: ' + getAddr());
    },
    voiceSearch: function () {
      var SR = g.SpeechRecognition || g.webkitSpeechRecognition;
      if (!SR) return this.toast('Voice search ready on supported mobile browsers.');
      var r = new SR();
      r.lang = 'en-IN';
      r.onresult = function (e) { st.query = e.results[0][0].transcript; render(); };
      r.start();
    },
    camSearch: function () {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'environment';
      inp.onchange = function () { if (inp.files[0]) VegaLiveCatalog.toast('Visual search captured: ' + inp.files[0].name); };
      inp.click();
    },
    openOtp: function () {
      if (g.VegaOTP && typeof g.VegaOTP.open === 'function') { g.VegaOTP.open(); return; }
      var b = ensureSheet();
      document.getElementById('vdSheetBody').innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center"><b>Login / Sign Up with Mobile OTP</b>' +
        '<button class="vd-icon-btn" onclick="document.getElementById(\'vdSheetBackdrop\').classList.remove(\'open\')">✕</button></div>' +
        '<p style="font-size:12px;color:var(--vd-muted)">Powered by VegaOTP • Secure 10-digit mobile sign-in</p>' +
        '<input class="vd-input" id="vdPhoneIn" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number" value="' + esc(st.phone) + '">' +
        '<div id="vdOtpStep" style="display:none"><input class="vd-input" id="vdOtpIn" type="tel" maxlength="6" placeholder="Enter OTP"></div>' +
        '<button class="vd-btn-primary" id="vdOtpBtn" onclick="VegaLiveCatalog.sendOtp()">Send OTP</button>';
      b.classList.add('open');
    },
    sendOtp: function () {
      var p = (document.getElementById('vdPhoneIn').value || '').replace(/\D/g, '');
      if (p.length !== 10) return this.toast('Enter a valid 10-digit mobile number');
      if (g.VegaOTP && typeof g.VegaOTP.sendOtp === 'function') g.VegaOTP.sendOtp(p);
      document.getElementById('vdOtpStep').style.display = 'block';
      var btn = document.getElementById('vdOtpBtn');
      btn.textContent = 'Verify & Continue';
      btn.onclick = function () {
        var code = document.getElementById('vdOtpIn').value.trim();
        if (code.length < 4) return VegaLiveCatalog.toast('Enter OTP');
        if (g.VegaOTP && typeof g.VegaOTP.verifyOtp === 'function') g.VegaOTP.verifyOtp(p, code);
        st.phone = p; localStorage.setItem('vd_phone', p);
        document.getElementById('vdSheetBackdrop').classList.remove('open');
        render();
      };
    },
    addCart: function (bucket, idx) {
      var it = filterItems()[idx]; if (!it) return;
      var found = st.cart[bucket].find(function (x) { return x.name === it.name; });
      if (found) found.qty += 1; else st.cart[bucket].push({ name: it.name, price: Number(it.price || 0), qty: 1 });
      save(); render();
    },
    qty: function (idx, d) {
      var list = st.cart[st.cartTab];
      if (!list[idx]) return;
      list[idx].qty += d;
      if (list[idx].qty <= 0) list.splice(idx, 1);
      save(); render();
    },
    applyCoupon: function () { st.coupon = document.getElementById('vdCouponIn').value.trim(); render(); },
    checkout: function () {
      if (!st.phone) return this.openOtp();
      var list = st.cart[st.cartTab];
      if (!list.length) return this.toast('Cart is empty');
      var total = list.reduce(function (a, b) { return a + b.price * b.qty; }, 0);
      st.orders.unshift({ id: 'VD' + Date.now().toString().slice(-5), type: st.cartTab === 'mall' ? 'Mall' : 'Express', total: total, otp: Math.floor(1000 + Math.random() * 9000) });
      st.cart[st.cartTab] = []; save(); st.tab = 'account'; render();
    },
    bookService: function (name) {
      if (!st.phone) return this.openOtp();
      st.orders.unshift({ id: 'VD' + Date.now().toString().slice(-5), type: 'Service', total: 0, otp: Math.floor(1000 + Math.random() * 9000) });
      save(); st.tab = 'account'; render(); this.toast(name + ' request created!');
    },
    cycleLang: function () {
      var langs = ['English', 'తెలుగు', 'हिन्दी'];
      st.lang = langs[(langs.indexOf(st.lang) + 1) % langs.length];
      localStorage.setItem('vd_lang', st.lang); render();
    },
    toast: function (msg) { alert(msg); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  setInterval(function () { st.bannerIdx = (st.bannerIdx + 1) % BANNERS.length; if (st.tab === 'home') render(); }, 6000);
})(window);
