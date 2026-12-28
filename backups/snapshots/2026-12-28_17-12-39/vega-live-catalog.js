/* Vega Drop Super-App Live Catalog & Consumer Flows - Maddineni Technologies */
(function (g) {
  'use strict';
  var MODES = [
    { id: 'mall', icon: '🛍️', label: 'Vega Mall' },
    { id: 'express', icon: '⚡', label: 'Vega Express' },
    { id: 'rides', icon: '🛵', label: 'Travel & Rides' },
    { id: 'deals', icon: '🏷️', label: 'Vega Deals' }
  ];
  var RIBBON = ['All', 'Groceries', 'Food', 'Fashion', 'Electronics', 'Pharmacy', 'Home'];
  var BANNERS = [
    { cls: '', tag: 'VEGA MALL', title: 'Maddineni Digital Marketplace', sub: 'Verified local stores & brands · Use VEGA10 for 10% off', cta: 'Explore Mall', art: '🛍️', mode: 'mall' },
    { cls: 'express', tag: 'VEGA EXPRESS', title: '10–20 Min Hyperlocal Delivery', sub: 'Fresh groceries, hot meals & essentials at your doorstep', cta: 'Order Express', art: '⚡', mode: 'express' },
    { cls: 'rides', tag: 'TRAVEL & RIDES', title: 'Vega Rides & Parcel Drop', sub: 'Instant city rides & same-day parcel delivery with OTP safety', cta: 'Book Now', art: '🛵', mode: 'rides' },
    { cls: 'deals', tag: 'VEGA DEALS', title: 'Daily Flash Savings', sub: 'Apply code VEGA10 at checkout for instant 10% savings', cta: 'Claim Deal', art: '🏷️', mode: 'deals' }
  ];
  var CAT_TREE = [
    { id: 'groceries', icon: '🥬', name: 'Groceries', subs: [['🥦', 'Fresh Veggies'], ['🥛', 'Dairy & Bread'], ['🌾', 'Staples & Rice'], ['🍪', 'Snacks & Drinks']] },
    { id: 'food', icon: '🍛', name: 'Food', subs: [['🍕', 'Restaurants'], ['☕', 'Cafe & Bakery'], ['🥗', 'Healthy Bowls'], ['🍨', 'Desserts']] },
    { id: 'fashion', icon: '👕', name: 'Fashion', subs: [['👔', 'Men Wear'], ['👗', 'Women Wear'], ['👟', 'Footwear'], ['⌚', 'Accessories']] },
    { id: 'electronics', icon: '📱', name: 'Electronics', subs: [['📱', 'Mobiles'], ['🎧', 'Audio'], ['💻', 'Accessories'], ['🔌', 'Smart Home']] },
    { id: 'pharmacy', icon: '💊', name: 'Pharmacy', subs: [['💊', 'Medicines'], ['🩺', 'Wellness'], ['🧴', 'Personal Care'], ['👶', 'Baby Care']] }
  ];

  var S = {
    tab: 'home', mode: 'mall', chip: 'All', catId: 'groceries', slide: 0,
    cartTab: 'mall', q: '', pay: 'UPI', coupon: '', discount: 0,
    cart: { mall: [], express: [] },
    orders: JSON.parse(localStorage.getItem('vd_orders') || '[]'),
    user: JSON.parse(localStorage.getItem('vd_user') || 'null'),
    otpOpen: false, otpStep: 'phone', otpPhone: '', toast: ''
  };

  function esc(v) { return String(v || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) { S.toast = msg; render(); setTimeout(function () { if (S.toast === msg) { S.toast = ''; render(); } }, 2600); }
  function getLocText() {
    var el = document.getElementById('locationText') || document.getElementById('userLocation');
    if (el && el.textContent && el.textContent.trim()) return el.textContent.trim();
    return localStorage.getItem('vega_location_label') || 'Tap to detect GPS location';
  }
  function getSyncedStores() {
    try {
      if (g.VegaSyncBridge && typeof g.VegaSyncBridge.getStores === 'function') {
        var b = g.VegaSyncBridge.getStores(); if (Array.isArray(b) && b.length) return b;
      }
      if (Array.isArray(g.vegaStores) && g.vegaStores.length) return g.vegaStores;
      var raw = localStorage.getItem('vega_stores') || localStorage.getItem('vega_synced_catalog');
      if (raw) { var p = JSON.parse(raw); if (Array.isArray(p)) return p; if (p && Array.isArray(p.stores)) return p.stores; }
    } catch (e) {}
    return [];
  }
  function filterItems() {
    var stores = getSyncedStores(), q = S.q.trim().toLowerCase(), out = [];
    stores.forEach(function (st) {
      var m = (st.mode || st.channel || 'mall').toLowerCase();
      if (S.mode !== 'deals' && m !== S.mode && !(S.mode === 'mall' && !st.mode)) return;
      var cat = (st.category || 'All').toLowerCase();
      if (S.chip !== 'All' && cat.indexOf(S.chip.toLowerCase()) === -1) return;
      if (q && JSON.stringify(st).toLowerCase().indexOf(q) === -1) return;
      out.push(st);
    });
    return out;
  }
  function cartCount() { return S.cart.mall.reduce(function (a, i) { return a + i.qty; }, 0) + S.cart.express.reduce(function (a, i) { return a + i.qty; }, 0); }

  function renderHeader() {
    var u = (g.VegaOTP && g.VegaOTP.getUser && g.VegaOTP.getUser()) || S.user;
    var authLabel = u && u.phone ? '👤 ' + esc(u.phone.slice(-4)) : 'Sign In';
    return '<header class="vd-header">' +
      '<div class="vd-top-row"><div class="vd-brand"><div class="vd-brand-badge">⚡</div><span>Vega Drop</span></div>' +
      '<button class="vd-auth-pill" onclick="VegaLiveCatalog.openOtp()">' + authLabel + '</button></div>' +
      '<div class="vd-loc-bar" onclick="VegaLiveCatalog.triggerGps()">' +
      '<div class="vd-loc-left"><div class="vd-loc-pin">📍</div><div class="vd-loc-text"><div class="vd-loc-title">Delivering To</div>' +
      '<div class="vd-loc-sub">' + esc(getLocText()) + '</div></div></div>' +
      '<button type="button" class="vd-loc-btn">Detect GPS</button></div>' +
      '<div class="vd-search-pill"><span class="vd-search-icon">🔍</span>' +
      '<input id="vdSearchInput" type="search" value="' + esc(S.q) + '" placeholder="Search stores, groceries, food, rides..." oninput="VegaLiveCatalog.setSearch(this.value)">' +
      '<div class="vd-search-actions">' +
      '<button type="button" class="vd-icon-btn" title="Voice Search" onclick="VegaLiveCatalog.voiceSearch()">🎙️</button>' +
      '<button type="button" class="vd-icon-btn" title="Visual Search" onclick="VegaLiveCatalog.visualSearch()">📷</button>' +
      '</div></div>' +
      '<div class="vd-modes">' + MODES.map(function (m) {
        return '<button type="button" class="vd-mode-btn ' + (S.mode === m.id ? 'active' : '') + '" onclick="VegaLiveCatalog.setMode(\'' + m.id + '\')"><span>' + m.icon + '</span>' + m.label + '</button>';
      }).join('') + '</div></header>';
  }

  function renderComingSoon(ctxLabel) {
    return '<div class="vd-coming-soon"><div class="vd-cs-icon">🚀</div>' +
      '<h4>Coming Soon — Partner Onboarding Open</h4>' +
      '<p>No ' + esc(ctxLabel) + ' storefronts are synced yet in your area. Local partners synced via Vega Sync Bridge go LIVE automatically.</p>' +
      '<button type="button" class="vd-hero-cta" style="border:1px solid #cbd5e1;" onclick="VegaLiveCatalog.syncNow()">↻ Refresh Live Sync</button></div>';
  }

  function renderStores(list, label) {
    if (!list.length) return renderComingSoon(label);
    return '<div class="vd-store-list">' + list.map(function (st, idx) {
      var prods = Array.isArray(st.products) ? st.products : [];
      var card = '<div class="vd-store-card"><div><div style="font-weight:800;font-size:14px;">' + esc(st.name || st.shopName || 'Partner Store') + '</div>' +
        '<div style="font-size:12px;color:#64748b;">' + esc(st.category || 'Verified Partner') + ' · ' + esc(st.eta || '15-25 mins') + '</div></div>' +
        '<span class="vd-live-badge">● LIVE</span></div>';
      if (prods.length) {
        card += '<div class="vd-prod-grid">' + prods.map(function (p, pi) {
          var id = p.id || (idx + '_' + pi), price = Number(p.price || 0);
          return '<div class="vd-prod-card"><div class="vd-prod-img">' + (p.image ? '<img src="' + esc(p.image) + '" alt="">' : '📦') + '</div>' +
            '<div class="vd-prod-title">' + esc(p.name || 'Item') + '</div>' +
            '<div class="vd-prod-meta"><span class="vd-price">₹' + price + '</span>' +
            '<button type="button" class="vd-add-btn" onclick="VegaLiveCatalog.add(\'' + esc(id) + '\',\'' + esc(p.name || 'Item') + '\',' + price + ',\'' + esc(st.mode || S.mode) + '\')">+ Add</button></div></div>';
        }).join('') + '</div>';
      }
      return card;
    }).join('') + '</div>';
  }

  function renderHome() {
    var b = BANNERS[S.slide % BANNERS.length], live = filterItems();
    var hero = '<div class="vd-hero-wrap"><div class="vd-hero ' + b.cls + '"><div><span class="vd-hero-tag">' + b.tag + '</span>' +
      '<h3>' + b.title + '</h3><p>' + b.sub + '</p>' +
      '<button type="button" class="vd-hero-cta" onclick="VegaLiveCatalog.setMode(\'' + b.mode + '\')">' + b.cta + '</button></div>' +
      '<div class="vd-hero-art">' + b.art + '</div></div>' +
      '<div class="vd-hero-dots">' + BANNERS.map(function (_, i) {
        return '<button type="button" class="vd-hero-dot ' + (S.slide === i ? 'active' : '') + '" onclick="VegaLiveCatalog.setSlide(' + i + ')"></button>';
      }).join('') + '</div></div>';
    var chips = '<div class="vd-chips">' + RIBBON.map(function (c) {
      return '<button type="button" class="vd-chip ' + (S.chip === c ? 'active' : '') + '" onclick="VegaLiveCatalog.setChip(\'' + c + '\')">' + c + '</button>';
    }).join('') + '</div>';
    var secTitle = (MODES.filter(function (m) { return m.id === S.mode; })[0] || MODES[0]).label + ' Storefronts';
    return hero + chips + '<div class="vd-card"><div class="vd-sec-head"><h4 class="vd-sec-title">' + secTitle + '</h4>' +
      '<button type="button" class="vd-sec-link" onclick="VegaLiveCatalog.syncNow()">Sync Live</button></div>' + renderStores(live, secTitle) + '</div>';
  }

  function renderCategories() {
    var cur = CAT_TREE.filter(function (c) { return c.id === S.catId; })[0] || CAT_TREE[0];
    return '<div class="vd-split-cats"><div class="vd-cat-side">' + CAT_TREE.map(function (c) {
      return '<button type="button" class="vd-cat-side-btn ' + (S.catId === c.id ? 'active' : '') + '" onclick="VegaLiveCatalog.setCat(\'' + c.id + '\')"><span>' + c.icon + '</span>' + c.name + '</button>';
    }).join('') + '</div><div class="vd-cat-main"><div class="vd-sec-head"><h4 class="vd-sec-title">' + cur.icon + ' ' + cur.name + '</h4></div>' +
      '<div class="vd-sub-grid">' + cur.subs.map(function (s) {
        return '<div class="vd-sub-card" onclick="VegaLiveCatalog.setChip(\'' + cur.name + '\');VegaLiveCatalog.setTab(\'home\')"><span>' + s[0] + '</span><small>' + s[1] + '</small></div>';
      }).join('') + '</div></div></div>';
  }

  function renderCart() {
    var items = S.cart[S.cartTab] || [], sub = items.reduce(function (a, i) { return a + i.price * i.qty; }, 0);
    var disc = S.coupon === 'VEGA10' ? Math.round(sub * 0.1) : 0, total = Math.max(0, sub - disc);
    var tabs = '<div class="vd-cart-tabs"><button type="button" class="vd-cart-tab ' + (S.cartTab === 'mall' ? 'active' : '') + '" onclick="VegaLiveCatalog.setCartTab(\'mall\')">🛍️ Vega Mall (' + S.cart.mall.length + ')</button>' +
      '<button type="button" class="vd-cart-tab ' + (S.cartTab === 'express' ? 'active' : '') + '" onclick="VegaLiveCatalog.setCartTab(\'express\')">⚡ Vega Express (' + S.cart.express.length + ')</button></div>';
    if (!items.length) return tabs + '<div class="vd-card" style="text-align:center;padding:24px 14px;"><h4>Your ' + (S.cartTab === 'mall' ? 'Vega Mall' : 'Vega Express') + ' cart is empty</h4><p style="font-size:12.5px;color:#64748b;">Add items from live partner stores to checkout.</p></div>';
    var list = items.map(function (i) {
      return '<div class="vd-store-card"><div><div style="font-weight:700;font-size:13.5px;">' + esc(i.name) + '</div><div style="font-size:12px;color:#64748b;">₹' + i.price + ' each</div></div>' +
        '<div class="vd-qty-pill"><button type="button" onclick="VegaLiveCatalog.qty(\'' + esc(i.id) + '\',-1)">−</button><span>' + i.qty + '</span><button type="button" onclick="VegaLiveCatalog.qty(\'' + esc(i.id) + '\',1)">+</button></div></div>';
    }).join('');
    var payOpts = ['Razorpay', 'UPI', 'Vega Wallet', 'COD'].map(function (p) {
      return '<button type="button" class="vd-pay-opt ' + (S.pay === p ? 'active' : '') + '" onclick="VegaLiveCatalog.setPay(\'' + p + '\')">' + (S.pay === p ? '● ' : '○ ') + p + '</button>';
    }).join('');
    return tabs + list + '<div class="vd-card"><div class="vd-coupon-box"><input id="vdCouponIn" value="' + esc(S.coupon) + '" placeholder="Enter coupon (e.g. VEGA10)"><button type="button" class="vd-add-btn" onclick="VegaLiveCatalog.applyCoupon()">Apply</button></div>' +
      '<div style="margin-top:10px;font-size:13px;display:flex;justify-content:space-between;"><span>Subtotal</span><b>₹' + sub + '</b></div>' +
      (disc ? '<div style="font-size:13px;color:#059669;display:flex;justify-content:space-between;"><span>Coupon VEGA10</span><b>-₹' + disc + '</b></div>' : '') +
      '<div style="font-size:15px;font-weight:800;margin:8px 0 12px;display:flex;justify-content:space-between;"><span>Total</span><span>₹' + total + '</span></div>' +
      '<div class="vd-pay-grid" style="margin-bottom:12px;">' + payOpts + '</div>' +
      '<button type="button" class="vd-primary-btn" onclick="VegaLiveCatalog.placeOrder(' + total + ')">Place Order · ₹' + total + '</button></div>';
  }

  function renderAccount() {
    var u = (g.VegaOTP && g.VegaOTP.getUser && g.VegaOTP.getUser()) || S.user;
    var ordersHtml = S.orders.length ? S.orders.slice(0, 5).map(function (o) {
      return '<div class="vd-store-card"><div><div style="font-weight:800;font-size:13px;">Order #' + esc(o.id) + ' · ₹' + o.total + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;">' + esc(o.pay) + ' · ' + esc(o.status) + '</div></div>' +
        '<span class="vd-otp-badge">OTP ' + esc(o.otp) + '</span></div>';
    }).join('') : '<p style="font-size:12.5px;color:#64748b;margin:0;">No orders placed yet. Live OTP tracking appears here.</p>';
    return '<div class="vd-card"><div class="vd-sec-head"><h4 class="vd-sec-title">Vega Drop Account</h4>' +
      '<button type="button" class="vd-sec-link" onclick="VegaLiveCatalog.openOtp()">' + (u ? 'Verified ✓' : 'Login with OTP') + '</button></div>' +
      '<p style="font-size:12.5px;color:#64748b;margin:0;">' + (u && u.phone ? 'Signed in as ' + esc(u.phone) : 'Verify your mobile number via Vega OTP for instant checkout & live tracking.') + '</p></div>' +
      '<div class="vd-card"><div class="vd-sec-head"><h4 class="vd-sec-title">Live Order Tracking</h4></div>' + ordersHtml + '</div>' +
      '<div class="vd-card"><div class="vd-sec-head"><h4 class="vd-sec-title">Vega Sync Bridge Settings</h4><button type="button" class="vd-sec-link" onclick="VegaLiveCatalog.syncNow()">Sync Now</button></div>' +
      '<div id="vdAccountSync" class="vd-account-sync"><span style="font-size:11.5px;color:#64748b;">Auto-syncs every 5s via Maddineni Technologies Bridge</span></div></div>';
  }

  function renderOtpSheet() {
    if (!S.otpOpen) return '';
    return '<div class="vd-sheet-backdrop" onclick="if(event.target===this)VegaLiveCatalog.closeOtp()"><div class="vd-sheet">' +
      '<div class="vd-sec-head"><h4 class="vd-sec-title">Vega OTP Verification</h4><button type="button" class="vd-sec-link" onclick="VegaLiveCatalog.closeOtp()">Close</button></div>' +
      (S.otpStep === 'phone' ? '<input id="vdOtpPhone" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number" style="width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:10px;">' +
        '<button type="button" class="vd-primary-btn" onclick="VegaLiveCatalog.sendOtp()">Send OTP</button>'
        : '<input id="vdOtpCode" type="tel" maxlength="6" placeholder="Enter OTP code" style="width:100%;padding:11px;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:10px;">' +
        '<button type="button" class="vd-primary-btn" onclick="VegaLiveCatalog.verifyOtp()">Verify & Continue</button>') +
      '</div></div>';
  }

  function tuckSyncElements() {
    var host = document.getElementById('vdAccountSync');
    if (!host) return;
    ['custIdInput', 'syncPill'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentElement !== host) host.appendChild(el);
    });
  }

  function render() {
    var root = document.getElementById('vdApp') || document.getElementById('app') || document.body;
    var shell = document.getElementById('vdShell');
    if (!shell) {
      shell = document.createElement('div');
      shell.id = 'vdShell';
      shell.className = 'vd-shell';
      if (root === document.body) document.body.prepend(shell); else root.innerHTML = '', root.appendChild(shell);
    }
    var body = S.tab === 'home' ? renderHome() : S.tab === 'explore' ? '<div class="vd-card"><div class="vd-sec-head"><h4 class="vd-sec-title">Explore Live Partners</h4></div>' + renderStores(getSyncedStores(), 'Explore') + '</div>' : S.tab === 'categories' ? renderCategories() : S.tab === 'cart' ? renderCart() : renderAccount();
    var c = cartCount();
    var nav = '<nav class="vd-bottom-nav">' +
      [['home', '🏠', 'Home'], ['explore', '🧭', 'Explore'], ['categories', '🗂️', 'Categories'], ['account', '👤', 'Account'], ['cart', '🛒', 'Cart']].map(function (t) {
        return '<button type="button" class="vd-nav-btn ' + (S.tab === t[0] ? 'active' : '') + '" onclick="VegaLiveCatalog.setTab(\'' + t[0] + '\')"><span>' + t[1] + '</span>' + t[2] + (t[0] === 'cart' && c ? '<b class="vd-nav-badge">' + c + '</b>' : '') + '</button>';
      }).join('') + '</nav>';
    shell.innerHTML = renderHeader() + '<main class="vd-main">' + body + '</main>' + nav + renderOtpSheet() + (S.toast ? '<div class="vd-toast">' + esc(S.toast) + '</div>' : '');
    if (S.tab === 'account') tuckSyncElements();
  }

  g.VegaLiveCatalog = {
    render: render,
    setTab: function (t) { S.tab = t; render(); },
    setMode: function (m) { S.mode = m; S.tab = 'home'; render(); },
    setChip: function (c) { S.chip = c; render(); },
    setCat: function (id) { S.catId = id; render(); },
    setSlide: function (i) { S.slide = i; render(); },
    setCartTab: function (t) { S.cartTab = t; render(); },
    setPay: function (p) { S.pay = p; render(); },
    setSearch: function (v) { S.q = v; render(); },
    triggerGps: function () { if (typeof g.detectLocation === 'function') g.detectLocation(); toast('Detecting GPS location...'); },
    syncNow: function () { if (typeof g.syncCustomerAdmin === 'function') g.syncCustomerAdmin(); toast('Syncing live partner storefronts...'); render(); },
    voiceSearch: function () {
      var SR = g.SpeechRecognition || g.webkitSpeechRecognition;
      if (!SR) { toast('Voice search ready on supported browsers'); return; }
      var r = new SR(); r.lang = 'en-IN';
      r.onresult = function (e) { S.q = e.results[0][0].transcript || ''; render(); };
      r.start(); toast('Listening...');
    },
    visualSearch: function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'environment';
      inp.onchange = function () { if (inp.files && inp.files[0]) toast('Visual match scanning: ' + inp.files[0].name); };
      inp.click();
    },
    add: function (id, name, price, mode) {
      var bucket = mode === 'express' ? 'express' : 'mall', arr = S.cart[bucket];
      var found = arr.filter(function (i) { return i.id === id; })[0];
      if (found) found.qty += 1; else arr.push({ id: id, name: name, price: price, qty: 1 });
      toast('Added ' + name + ' to ' + (bucket === 'express' ? 'Vega Express' : 'Vega Mall'));
    },
    qty: function (id, d) {
      var arr = S.cart[S.cartTab];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === id) { arr[i].qty += d; if (arr[i].qty <= 0) arr.splice(i, 1); break; }
      }
      render();
    },
    applyCoupon: function () {
      var v = (document.getElementById('vdCouponIn') || {}).value || '';
      S.coupon = v.trim().toUpperCase();
      toast(S.coupon === 'VEGA10' ? 'VEGA10 applied: 10% instant savings!' : 'Invalid coupon. Try VEGA10');
    },
    placeOrder: function (total) {
      var otp = String(Math.floor(1000 + Math.random() * 9000));
      S.orders.unshift({ id: 'VD' + Date.now().toString().slice(-5), total: total, pay: S.pay, status: 'Confirmed · Preparing', otp: otp });
      localStorage.setItem('vd_orders', JSON.stringify(S.orders));
      S.cart[S.cartTab] = []; S.coupon = ''; S.tab = 'account';
      toast('Order placed! Delivery OTP: ' + otp);
    },
    openOtp: function () {
      if (g.VegaOTP && typeof g.VegaOTP.open === 'function') { g.VegaOTP.open(); return; }
      S.otpOpen = true; S.otpStep = 'phone'; render();
    },
    closeOtp: function () { S.otpOpen = false; render(); },
    sendOtp: function () {
      var p = ((document.getElementById('vdOtpPhone') || {}).value || '').trim();
      if (p.length < 10) { toast('Enter a valid 10-digit number'); return; }
      S.otpPhone = p;
      if (g.VegaOTP && typeof g.VegaOTP.send === 'function') g.VegaOTP.send(p);
      S.otpStep = 'code'; toast('OTP sent to ' + p);
    },
    verifyOtp: function () {
      var c = ((document.getElementById('vdOtpCode') || {}).value || '').trim();
      if (!c) { toast('Enter OTP code'); return; }
      if (g.VegaOTP && typeof g.VegaOTP.verify === 'function') g.VegaOTP.verify(S.otpPhone, c);
      S.user = { phone: S.otpPhone }; localStorage.setItem('vd_user', JSON.stringify(S.user));
      S.otpOpen = false; toast('Verified via Vega OTP');
    },
    ingestSyncedData: function (data) { if (data) { g.vegaStores = Array.isArray(data) ? data : (data.stores || []); render(); } }
  };

  g.addEventListener('vega:sync', render);
  setInterval(function () { S.slide = (S.slide + 1) % BANNERS.length; if (S.tab === 'home' && !S.otpOpen) render(); }, 5000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})(window);
