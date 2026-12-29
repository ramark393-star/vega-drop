(function (g) {
  'use strict';
  if (g.__vdLiveCatalogInit) return;
  g.__vdLiveCatalogInit = true;

  var MODES = [
    { id: 'mall', label: 'Vega Mall', ico: 'bag' },
    { id: 'express', label: 'Vega Express', ico: 'bolt' },
    { id: 'rides', label: 'Travel & Rides', ico: 'car' },
    { id: 'deals', label: 'Vega Deals', ico: 'tag' }
  ];

  var BANNERS = {
    mall: {
      tag: 'VEGA MALL',
      title: 'Verified Local Stores & Brands',
      sub: 'Electronics, fashion, home & essentials delivered across Vijayawada.'
    },
    express: {
      tag: 'VEGA EXPRESS',
      title: 'Rapid Neighborhood Delivery',
      sub: 'Fresh groceries, pharmacy & daily needs from nearby verified partners.'
    },
    rides: {
      tag: 'TRAVEL & RIDES',
      title: 'Zero-Surge City Rides & Parcels',
      sub: 'Reliable local rides and point-to-point parcel drops by Vega Drop.'
    },
    deals: {
      tag: 'VEGA DEALS',
      title: 'Partner Launch Offers',
      sub: 'Special launch savings as verified merchants go live on Vega Drop.'
    }
  };

  var CATEGORIES = [
    { name: 'Groceries', ico: 'basket', mode: 'express' },
    { name: 'Electronics', ico: 'phone', mode: 'mall' },
    { name: 'Fashion', ico: 'shirt', mode: 'mall' },
    { name: 'Food & Dining', ico: 'food', mode: 'express' },
    { name: 'Pharmacy', ico: 'med', mode: 'express' },
    { name: 'Home & Kitchen', ico: 'home', mode: 'mall' },
    { name: 'Beauty', ico: 'spark', mode: 'mall' },
    { name: 'Travel & Rides', ico: 'car', mode: 'rides' }
  ];

  var SUBCATS = {
    Groceries: ['Fresh Vegetables', 'Fruits & Organic', 'Dairy & Bakery', 'Staples & Rice', 'Beverages', 'Snacks & Packaged'],
    Electronics: ['Smartphones', 'Audio & Earbuds', 'Chargers & Cables', 'Laptops & Accessories', 'Smart Watches', 'Home Appliances'],
    Fashion: ["Men's Wear", "Women's Wear", 'Footwear', 'Bags & Watches', 'Kids Wear', 'Ethnic Collection'],
    'Food & Dining': ['Biryani & Meals', 'Tiffins & South Indian', 'Bakery & Cakes', 'Juices & Beverages', 'Healthy Bowls', 'Snacks'],
    Pharmacy: ['Medicines', 'Wellness & Vitamins', 'Baby Care', 'Personal Hygiene', 'First Aid', 'Ayurveda'],
    'Home & Kitchen': ['Cookware & Dining', 'Cleaning Supplies', 'Home Decor', 'Lighting & Electricals', 'Storage', 'Hardware'],
    Beauty: ['Skin Care', 'Hair Care', 'Bath & Body', 'Grooming', 'Fragrances', 'Cosmetics'],
    'Travel & Rides': ['City Auto', 'Cab Booking', 'Bike Ride', 'Parcel Drop', 'Airport Transfer', 'Outstation']
  };

  function svgIcon(name, size) {
    var s = size || 20;
    var p = 'width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    var map = {
      bag: '<svg ' + p + '><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
      bolt: '<svg ' + p + '><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      car: '<svg ' + p + '><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
      tag: '<svg ' + p + '><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
      basket: '<svg ' + p + '><path d="M5 11l4-7"/><path d="M19 11l-4-7"/><path d="M2 11h20"/><path d="M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6L20.5 11"/></svg>',
      phone: '<svg ' + p + '><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
      shirt: '<svg ' + p + '><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
      food: '<svg ' + p + '><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
      med: '<svg ' + p + '><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
      home: '<svg ' + p + '><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      spark: '<svg ' + p + '><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>',
      search: '<svg ' + p + '><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
      mic: '<svg ' + p + '><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>',
      cam: '<svg ' + p + '><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
      pin: '<svg ' + p + '><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      grid: '<svg ' + p + '><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
      user: '<svg ' + p + '><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      cart: '<svg ' + p + '><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
      compass: '<svg ' + p + '><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    };
    return map[name] || map.bag;
  }

  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function ensureViewportAndCss() {
    var vp = document.querySelector('meta[name="viewport"]');
    if (vp) {
      vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0');
    } else {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0';
      document.head.appendChild(vp);
    }
    if (!document.querySelector('link[href*="vega-consumer-ui.css"]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'vega-consumer-ui.css';
      document.head.appendChild(lk);
    }
  }

  function getLoc() {
    var el = document.getElementById('locText') || document.querySelector('.loc-pill');
    var txt = el ? el.textContent.trim() : '';
    if (txt && txt.toLowerCase().indexOf('detect') === -1) return txt;
    return localStorage.getItem('vd_loc') || 'Vijayawada';
  }

  function getLiveItems() {
    var raw = jget('vega_live_products', null);
    if (Array.isArray(raw) && raw.length) return raw;
    var sync = jget('vega_sync_state', null);
    if (sync && Array.isArray(sync.products) && sync.products.length) return sync.products;
    if (g.VegaSyncBridge && typeof g.VegaSyncBridge.getProducts === 'function') {
      var bridged = g.VegaSyncBridge.getProducts();
      if (Array.isArray(bridged) && bridged.length) return bridged;
    }
    return [];
  }

  var S = {
    tab: 'home',
    mode: 'mall',
    activeCat: 'Groceries',
    search: '',
    cart: jget('vd_cart', [])
  };

  function toast(msg) {
    var t = document.getElementById('vdToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'vdToast';
      t.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:600;z-index:200;box-shadow:0 4px 12px rgba(0,0,0,0.2);';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.style.display = 'none'; }, 2400);
  }

  function addToCart(item) {
    var found = false;
    for (var i = 0; i < S.cart.length; i++) {
      if (S.cart[i].id === item.id) { S.cart[i].qty += 1; found = true; break; }
    }
    if (!found) S.cart.push({ id: item.id, name: item.name, price: Number(item.price || 0), mrp: Number(item.mrp || item.price || 0), img: item.img || '', qty: 1 });
    jset('vd_cart', S.cart);
    toast('Added to cart');
    render();
  }

  function updateQty(idx, delta) {
    if (!S.cart[idx]) return;
    S.cart[idx].qty += delta;
    if (S.cart[idx].qty <= 0) S.cart.splice(idx, 1);
    jset('vd_cart', S.cart);
    render();
  }

  function renderHeader() {
    var user = jget('vd_user', null);
    var custEl = document.getElementById('custIdInput');
    var authLbl = user && user.phone ? user.phone : (custEl && custEl.value ? custEl.value : 'Sign In');
    var modesHtml = MODES.map(function (m) {
      return '<button type="button" class="vd-mode' + (S.mode === m.id ? ' active' : '') + '" data-mode="' + m.id + '">' + svgIcon(m.ico, 16) + '<span>' + esc(m.label) + '</span></button>';
    }).join('');
    return (
      '<header class="vd-hdr">' +
        '<div class="vd-top">' +
          '<div class="vd-brand"><span class="vd-brand-mark">V</span><span>Vega Drop</span></div>' +
          '<button type="button" class="vd-auth-btn" id="vdAuthBtn">' + esc(authLbl) + '</button>' +
        '</div>' +
        '<div class="vd-loc" id="vdLocBtn">' +
          '<div class="vd-loc-left">' + svgIcon('pin', 14) + '<span>Delivering to <strong>' + esc(getLoc()) + '</strong></span></div>' +
          '<span class="vd-loc-tag">Change</span>' +
        '</div>' +
        '<div class="vd-search">' +
          svgIcon('search', 16) +
          '<input id="vdSearchInput" type="search" value="' + esc(S.search) + '" placeholder="Search for Products, Brands and More">' +
          '<button type="button" class="vd-icon-btn" id="vdMicBtn" aria-label="Voice Search">' + svgIcon('mic', 15) + '</button>' +
          '<button type="button" class="vd-icon-btn" id="vdCamBtn" aria-label="Visual Search">' + svgIcon('cam', 15) + '</button>' +
        '</div>' +
        '<div class="vd-modes">' + modesHtml + '</div>' +
      '</header>'
    );
  }

  function renderEmptyCatalog(title) {
    return (
      '<div class="vd-empty">' +
        '<div style="color:#1d4ed8;display:inline-flex;">' + svgIcon('bag', 28) + '</div>' +
        '<div class="vd-empty-title">' + esc(title || 'Coming Soon — Partner Onboarding Open') + '</div>' +
        '<p class="vd-empty-sub">Verified local stores, restaurants, and service partners in ' + esc(getLoc()) + ' are onboarding now. Live inventory syncs automatically.</p>' +
        '<button type="button" class="vd-primary-btn" id="vdRefreshSyncBtn">Check Live Sync</button>' +
      '</div>'
    );
  }

  function renderProductCard(p, idx) {
    var price = Number(p.price || 0);
    var mrp = Number(p.mrp || price);
    var off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
    var rating = p.rating || '4.4';
    return (
      '<div class="vd-prod-card">' +
        '<div class="vd-prod-img">' +
          (off > 0 ? '<span class="vd-prod-badge">' + off + '% OFF</span>' : '') +
          (p.img ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '">' : '<div style="color:#94a3b8;">' + svgIcon('bag', 32) + '</div>') +
        '</div>' +
        '<div class="vd-prod-name">' + esc(p.name) + '</div>' +
        '<span class="vd-prod-rating">' + esc(rating) + ' ★</span>' +
        '<div class="vd-prod-price-row">' +
          '<span class="vd-prod-price">₹' + price + '</span>' +
          (mrp > price ? '<span class="vd-prod-mrp">₹' + mrp + '</span>' : '') +
        '</div>' +
        '<button type="button" class="vd-add-btn" data-add-idx="' + idx + '">Add</button>' +
      '</div>'
    );
  }

  function renderHome() {
    var b = BANNERS[S.mode] || BANNERS.mall;
    var items = getLiveItems().filter(function (it) {
      if (!S.search) return true;
      return String(it.name || '').toLowerCase().indexOf(S.search.toLowerCase()) !== -1;
    });
    var catsHtml = CATEGORIES.map(function (c) {
      return '<button type="button" class="vd-cat-tile" data-cat-jump="' + esc(c.name) + '">' +
        '<span class="vd-cat-ico">' + svgIcon(c.ico, 22) + '</span>' +
        '<span class="vd-cat-lbl">' + esc(c.name) + '</span>' +
      '</button>';
    }).join('');

    var catalogHtml = items.length
      ? '<div class="vd-prod-grid">' + items.map(renderProductCard).join('') + '</div>'
      : renderEmptyCatalog('Coming Soon — Partner Onboarding Open');

    return (
      '<section class="vd-hero">' +
        '<div>' +
          '<span class="vd-hero-tag">' + esc(b.tag) + '</span>' +
          '<h2>' + esc(b.title) + '</h2>' +
          '<p>' + esc(b.sub) + '</p>' +
        '</div>' +
        '<div style="opacity:0.9;flex-shrink:0;">' + svgIcon('bag', 36) + '</div>' +
      '</section>' +
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">Shop by Category</h3><button type="button" class="vd-sec-link" data-nav="categories">View All</button></div>' +
        '<div class="vd-cat-grid">' + catsHtml + '</div>' +
      '</section>' +
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">Live Stores &amp; Catalog</h3><span style="font-size:11px;color:#059669;font-weight:700;">● Live Sync</span></div>' +
        catalogHtml +
      '</section>' +
      '<div class="vd-footer-note">Vega Drop • Powered by Maddineni Technologies</div>'
    );
  }

  function renderExplore() {
    var items = getLiveItems().filter(function (it) {
      if (!S.search) return true;
      return String(it.name || '').toLowerCase().indexOf(S.search.toLowerCase()) !== -1;
    });
    return (
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">Explore Marketplace</h3><span style="font-size:11px;color:#64748b;">' + esc(getLoc()) + '</span></div>' +
        (items.length ? '<div class="vd-prod-grid">' + items.map(renderProductCard).join('') + '</div>' : renderEmptyCatalog('No Live Listings Yet — Partner Onboarding Open')) +
      '</section>'
    );
  }

  function renderCategories() {
    var railHtml = CATEGORIES.map(function (c) {
      return '<button type="button" class="vd-rail-item' + (S.activeCat === c.name ? ' active' : '') + '" data-rail="' + esc(c.name) + '">' +
        svgIcon(c.ico, 18) + '<span>' + esc(c.name) + '</span>' +
      '</button>';
    }).join('');
    var subs = SUBCATS[S.activeCat] || [];
    var paneHtml = subs.map(function (s) {
      return '<button type="button" class="vd-sub-tile" data-sub="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');
    return (
      '<div class="vd-split">' +
        '<div class="vd-rail">' + railHtml + '</div>' +
        '<div class="vd-card">' +
          '<div class="vd-sec-hdr"><h3 class="vd-sec-title">' + esc(S.activeCat) + '</h3></div>' +
          '<div class="vd-sub-grid">' + paneHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderAccount() {
    var user = jget('vd_user', null);
    var custEl = document.getElementById('custIdInput');
    var custVal = custEl ? custEl.value : '';
    var syncEl = document.getElementById('syncPill');
    var syncTxt = syncEl ? syncEl.textContent.trim() : 'Connected';
    return (
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">My Account</h3><button type="button" class="vd-sec-link" id="vdAcctAuth">' + (user ? 'Switch Account' : 'Sign In with OTP') + '</button></div>' +
        '<div class="vd-row"><span>Customer ID</span><strong>' + esc((user && user.phone) || custVal || 'Guest') + '</strong></div>' +
        '<div class="vd-row"><span>Delivery City</span><strong>' + esc(getLoc()) + '</strong></div>' +
        '<div class="vd-row"><span>Sync Status</span><strong style="color:#059669;">' + esc(syncTxt) + '</strong></div>' +
      '</section>' +
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">Quick Actions</h3></div>' +
        '<div class="vd-row"><span>My Orders</span><span style="color:#64748b;">0 orders</span></div>' +
        '<div class="vd-row"><span>Saved Addresses</span><span style="color:#1d4ed8;font-weight:600;" id="vdAcctLoc">' + esc(getLoc()) + '</span></div>' +
        '<div class="vd-row"><span>Partner Onboarding</span><span style="color:#059669;font-weight:600;">Open</span></div>' +
      '</section>' +
      '<div class="vd-footer-note">Vega Drop Consumer App • Maddineni Technologies</div>'
    );
  }

  function renderCart() {
    if (!S.cart.length) {
      return (
        '<section class="vd-card">' +
          '<div class="vd-empty">' +
            '<div style="color:#1d4ed8;display:inline-flex;">' + svgIcon('cart', 28) + '</div>' +
            '<div class="vd-empty-title">Your Vega Drop Cart is Empty</div>' +
            '<p class="vd-empty-sub">Explore categories or check live synced partner stores to add items.</p>' +
            '<button type="button" class="vd-primary-btn" data-nav="categories">Browse Categories</button>' +
          '</div>' +
        '</section>'
      );
    }
    var total = 0;
    var rows = S.cart.map(function (it, idx) {
      total += it.price * it.qty;
      return (
        '<div class="vd-row">' +
          '<div><div style="font-weight:600;">' + esc(it.name) + '</div><div style="font-size:11px;color:#64748b;">₹' + it.price + ' each</div></div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<button type="button" class="vd-icon-btn" data-qty="' + idx + ':-1">-</button>' +
            '<strong>' + it.qty + '</strong>' +
            '<button type="button" class="vd-icon-btn" data-qty="' + idx + ':1">+</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    return (
      '<section class="vd-card">' +
        '<div class="vd-sec-hdr"><h3 class="vd-sec-title">Shopping Cart (' + S.cart.length + ')</h3></div>' +
        rows +
        '<div class="vd-row" style="margin-top:6px;"><strong>Total Payable</strong><strong style="font-size:15px;color:#1d4ed8;">₹' + total + '</strong></div>' +
        '<button type="button" class="vd-primary-btn" style="width:100%;margin-top:10px;" id="vdCheckoutBtn">Proceed to Checkout</button>' +
      '</section>'
    );
  }

  function renderNav() {
    var cnt = S.cart.reduce(function (a, b) { return a + (b.qty || 1); }, 0);
    var tabs = [
      { id: 'home', label: 'Home', ico: 'home' },
      { id: 'explore', label: 'Explore', ico: 'compass' },
      { id: 'categories', label: 'Categories', ico: 'grid' },
      { id: 'account', label: 'Account', ico: 'user' },
      { id: 'cart', label: 'Cart', ico: 'cart', badge: cnt }
    ];
    return '<nav class="vd-nav">' + tabs.map(function (t) {
      return '<button type="button" class="vd-nav-btn' + (S.tab === t.id ? ' active' : '') + '" data-nav="' + t.id + '">' +
        svgIcon(t.ico, 18) +
        '<span>' + t.label + '</span>' +
        (t.badge ? '<span class="vd-badge-cnt">' + t.badge + '</span>' : '') +
      '</button>';
    }).join('') + '</nav>';
  }

  function render() {
    var root = document.getElementById('vdAppRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'vdAppRoot';
      document.body.prepend(root);
    }
    var bodyHtml = S.tab === 'home' ? renderHome()
      : S.tab === 'explore' ? renderExplore()
      : S.tab === 'categories' ? renderCategories()
      : S.tab === 'account' ? renderAccount()
      : renderCart();

    root.innerHTML = renderHeader() + '<main class="vd-wrap">' + bodyHtml + '</main>' + renderNav();

    var si = document.getElementById('vdSearchInput');
    if (si) {
      si.oninput = function (e) { S.search = e.target.value; };
      si.onkeydown = function (e) { if (e.key === 'Enter') { S.tab = 'explore'; render(); } };
    }
    var locBtn = document.getElementById('vdLocBtn');
    if (locBtn) {
      locBtn.onclick = function () {
        if (typeof g.detectLocation === 'function') g.detectLocation();
        toast('Location updated: ' + getLoc());
        setTimeout(render, 400);
      };
    }
    var authBtn = document.getElementById('vdAuthBtn') || document.getElementById('vdAcctAuth');
    if (authBtn) {
      authBtn.onclick = function () {
        if (typeof g.openAuthModal === 'function') g.openAuthModal();
          else if (g.VegaAuth && typeof g.VegaAuth.openLogin === 'function') g.VegaAuth.openLogin();
          else if (g.VegaOTP && typeof g.VegaOTP.open === 'function') g.VegaOTP.open();
          else { var b = document.getElementById('vega-bar-login'); if (b) b.click(); else toast('Sign in via OTP ready'); }
      };
    }
    var micBtn = document.getElementById('vdMicBtn');
    if (micBtn) micBtn.onclick = function () { toast('Voice search listening...'); };
    var camBtn = document.getElementById('vdCamBtn');
    if (camBtn) camBtn.onclick = function () { toast('Visual search ready'); };
    var refBtn = document.getElementById('vdRefreshSyncBtn');
    if (refBtn) {
      refBtn.onclick = function () {
        if (typeof g.syncCustomerAdmin === 'function') g.syncCustomerAdmin();
        toast('Checked live partner sync');
        render();
      };
    }
    var chkBtn = document.getElementById('vdCheckoutBtn');
    if (chkBtn) chkBtn.onclick = function () { toast('Proceeding to checkout...'); };

    root.querySelectorAll('[data-mode]').forEach(function (el) {
      el.onclick = function () { S.mode = el.getAttribute('data-mode'); S.tab = 'home'; render(); };
    });
    root.querySelectorAll('[data-nav]').forEach(function (el) {
      el.onclick = function () { S.tab = el.getAttribute('data-nav'); render(); g.scrollTo(0, 0); };
    });
    root.querySelectorAll('[data-cat-jump]').forEach(function (el) {
      el.onclick = function () { S.activeCat = el.getAttribute('data-cat-jump'); S.tab = 'categories'; render(); };
    });
    root.querySelectorAll('[data-rail]').forEach(function (el) {
      el.onclick = function () { S.activeCat = el.getAttribute('data-rail'); render(); };
    });
    root.querySelectorAll('[data-sub]').forEach(function (el) {
      el.onclick = function () { S.search = el.getAttribute('data-sub'); S.tab = 'explore'; render(); };
    });
    root.querySelectorAll('[data-add-idx]').forEach(function (el) {
      el.onclick = function () {
        var list = getLiveItems();
        var item = list[Number(el.getAttribute('data-add-idx'))];
        if (item) addToCart(item);
      };
    });
    root.querySelectorAll('[data-qty]').forEach(function (el) {
      el.onclick = function () {
        var parts = el.getAttribute('data-qty').split(':');
        updateQty(Number(parts[0]), Number(parts[1]));
      };
    });
  }

  function boot() {
    ensureViewportAndCss();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
