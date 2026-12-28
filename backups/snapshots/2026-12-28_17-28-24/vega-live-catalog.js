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
    { tag: 'VEGA MALL', title: 'Maddineni Technologies Super-App', sub: 'Discover verified local merchants & instant delivery.', cta: 'Explore Deals' },
    { tag: 'VEGA EXPRESS', title: '15-Minute Hyperlocal Drop', sub: 'Fresh groceries & essentials at your doorstep.', cta: 'Shop Express' },
    { tag: 'TRAVEL & RIDES', title: 'Vega Rides & Parcel Drop', sub: 'Instant OTP-secured rides & shared loads.', cta: 'Book a Ride' },
    { tag: 'VEGA DEALS', title: 'Flat 10% Off with VEGA10', sub: 'Claim exclusive savings on your next order.', cta: 'Claim VEGA10' }
  ];
  var CAT_TREE = [
    { id: 'Groceries', icon: '🥬', subs: ['Fresh Produce', 'Dairy & Bakery', 'Staples & Grains', 'Beverages'] },
    { id: 'Food', icon: '🍲', subs: ['Biryani & Meals', 'Tiffins & Snacks', 'Sweets & Chai', 'Cloud Kitchens'] },
    { id: 'Fashion', icon: '👕', subs: ['Men & Women', 'Ethnic Wear', 'Footwear', 'Accessories'] },
    { id: 'Electronics', icon: '📱', subs: ['Mobiles & Audio', 'Chargers & Cables', 'Smart Gadgets', 'Appliances'] },
    { id: 'Pharmacy', icon: '💊', subs: ['Medicines', 'Personal Care', 'Baby Care', 'Wellness'] },
    { id: 'Home', icon: '🏠', subs: ['Kitchen & Dining', 'Cleaning', 'Decor & Tools', 'Pet Supplies'] }
  ];
  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  var S = {
    tab: 'home', mode: 'mall', cat: 'All', subCat: 'Groceries', slide: 0, search: '',
    cartTab: 'mall', orderFilter: 'All', coupon: '', payMethod: 'UPI',
    lang: localStorage.getItem('vd_lang') || 'English',
    wallet: Number(localStorage.getItem('vd_wallet') || 0),
    user: jget('vd_user', null),
    cart: jget('vd_cart', { mall: [], express: [] }),
    orders: jget('vd_orders', []),
    wishlist: jget('vd_wish', []),
    addrs: jget('vd_addrs', ['Vijayawada, Andhra Pradesh']),
    loc: '', rideType: 'Vega Rides', rideDist: 4, rideFrom: '', rideTo: '',
    otpModal: false, otpStep: 'phone', otpPhone: '', otpGen: '', toast: '', stores: []
  };
  function loadStores() {
    var raw = g.VegaLiveStores || jget('vega_live_catalog', null) || jget('vd_stores', null) || jget('vega_vendors', []);
    S.stores = Array.isArray(raw) ? raw : [];
  }
  function toast(msg) {
    S.toast = msg;
    var el = document.getElementById('vdToast');
    if (el) { el.textContent = msg; el.style.display = msg ? 'block' : 'none'; }
    if (msg) setTimeout(function () { if (S.toast === msg) toast(''); }, 2600);
  }
  function injectCss() {
    if (document.getElementById('vdLiveCss')) return;
    var st = document.createElement('style');
    st.id = 'vdLiveCss';
    st.textContent =
      '.app-header,.super-nav,.view{display:none!important}' +
      '#vdAppRoot{font-family:system-ui,-apple-system,sans-serif;background:#f4f6fb;color:#111827;min-height:100vh;padding-bottom:76px}' +
      '.vd-hdr{position:sticky;top:0;z-index:40;background:#0f172a;color:#fff;padding:10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.15)}' +
      '.vd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.vd-pill{background:#1e293b;color:#fff;border:1px solid #334155;border-radius:999px;padding:6px 11px;font-size:12px;cursor:pointer}' +
      '.vd-btn{background:#2563eb;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer}' +
      '.vd-btn.sec{background:#e2e8f0;color:#0f172a}.vd-btn.sm{padding:5px 9px;font-size:12px}' +
      '.vd-search{display:flex;gap:6px;margin-top:8px}.vd-search input{flex:1;padding:8px 10px;border-radius:8px;border:none;font-size:14px}' +
      '.vd-modes{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:2px}' +
      '.vd-mode{background:#1e293b;color:#cbd5e1;border:none;border-radius:8px;padding:6px 10px;font-size:12px;white-space:nowrap;cursor:pointer}' +
      '.vd-mode.on{background:#3b82f6;color:#fff;font-weight:700}' +
      '.vd-main{max-width:960px;margin:0 auto;padding:12px}' +
      '.vd-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px}' +
      '.vd-chip{background:#fff;border:1px solid #cbd5e1;border-radius:999px;padding:6px 12px;font-size:12px;cursor:pointer;white-space:nowrap}' +
      '.vd-chip.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
      '.vd-banner{background:linear-gradient(135deg,#1d4ed8,#0f172a);color:#fff;border-radius:14px;padding:16px;margin:8px 0}' +
      '.vd-dots{display:flex;gap:6px;margin-top:10px}.vd-dot{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.35);border:none;cursor:pointer;padding:0}' +
      '.vd-dot.on{background:#fff;width:18px;border-radius:4px}' +
      '.vd-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:10px}' +
      '.vd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}' +
      '.vd-split{display:grid;grid-template-columns:120px 1fr;gap:10px}' +
      '.vd-input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px}' +
      '.vd-badge{display:inline-block;background:#dbeafe;color:#1e40af;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700}' +
      '.vd-nav{position:fixed;bottom:0;left:0;right:0;z-index:45;background:#fff;border-top:1px solid #e2e8f0;display:flex;justify-content:space-around;padding:6px 0}' +
      '.vd-nav button{background:none;border:none;font-size:11px;color:#64748b;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}' +
      '.vd-nav button.on{color:#2563eb;font-weight:700}' +
      '.vd-modal{position:fixed;inset:0;z-index:60;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.vd-toast{position:fixed;bottom:74px;left:50%;transform:translateX(-50%);z-index:70;background:#0f172a;color:#fff;padding:8px 14px;border-radius:999px;font-size:12px;display:none}';
    document.head.appendChild(st);
  }
  function syncLoc() {
    var li = document.getElementById('locInput');
    return (li && li.value) || S.loc || (S.addrs[0] || 'Vijayawada, AP');
  }
  function cartCount() {
    return S.cart.mall.concat(S.cart.express).reduce(function (a, b) { return a + (b.qty || 1); }, 0);
  }
  function renderHeader() {
    var uTxt = S.user ? ('👤 ' + esc(S.user.name || S.user.phone)) : 'Sign In';
    return '<div class="vd-hdr">' +
      '<div class="vd-row" style="justify-content:space-between">' +
        '<strong style="font-size:16px">🚀 Vega Drop</strong>' +
        '<div class="vd-row">' +
          '<button class="vd-pill" data-act="triggerGps">📍 ' + esc(syncLoc()) + ' · Detect GPS</button>' +
          '<button class="vd-pill" data-act="openOtp">' + uTxt + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="vd-search">' +
        '<input id="vdSearchInput" type="search" placeholder="Search Vega Mall, Express, stores..." value="' + esc(S.search) + '">' +
        '<button class="vd-btn sm" data-act="voiceSearch" title="Voice Search">🎤</button>' +
        '<button class="vd-btn sm" data-act="visualSearch" title="Visual Search">📷</button>' +
      '</div>' +
      '<div class="vd-modes">' +
        MODES.map(function (m) {
          return '<button class="vd-mode' + (S.mode === m.id ? ' on' : '') + '" data-act="setMode" data-val="' + m.id + '">' + m.icon + ' ' + m.label + '</button>';
        }).join('') +
      '</div></div>';
  }
  function renderHome() {
    var b = BANNERS[S.slide % BANNERS.length];
    var q = S.search.trim().toLowerCase();
    var list = S.stores.filter(function (s) {
      var mOk = !s.mode || s.mode === S.mode || S.mode === 'deals';
      var cOk = S.cat === 'All' || (s.category || '').toLowerCase() === S.cat.toLowerCase();
      var qOk = !q || JSON.stringify(s).toLowerCase().indexOf(q) !== -1;
      return mOk && cOk && qOk;
    });
    var cards = list.length ? '<div class="vd-grid">' + list.map(function (s, idx) {
      var pid = esc(s.id || ('item_' + idx));
      var price = Number(s.price || 99);
      return '<div class="vd-card">' +
        '<div class="vd-badge">' + esc(s.category || S.mode.toUpperCase()) + '</div>' +
        '<h4 style="margin:8px 0 4px">' + esc(s.name || s.title || 'Partner Store') + '</h4>' +
        '<div style="font-size:12px;color:#475569">' + esc(s.store || 'Vega Partner') + ' · ₹' + price + '</div>' +
        '<div class="vd-row" style="margin-top:10px;justify-content:space-between">' +
          '<button class="vd-btn sm" data-act="addCart" data-id="' + pid + '" data-name="' + esc(s.name || s.title || 'Item') + '" data-price="' + price + '">+ Add</button>' +
          '<button class="vd-btn sec sm" data-act="toggleWish" data-id="' + pid + '" data-name="' + esc(s.name || s.title || 'Item') + '">♡</button>' +
        '</div></div>';
    }).join('') + '</div>' :
      '<div class="vd-card" style="text-align:center;padding:24px">' +
        '<div class="vd-badge">LIVE SYNC READY</div>' +
        '<h3 style="margin:10px 0 6px">Coming Soon — Partner Onboarding Open</h3>' +
        '<p style="font-size:13px;color:#475569;margin:0 0 12px">No placeholder items shown. Live merchant catalogs appear automatically once synced.</p>' +
        '<button class="vd-btn" data-act="syncNow">↻ Refresh Live Sync</button>' +
      '</div>';
    return '<div class="vd-chips">' + RIBBON.map(function (c) {
      return '<button class="vd-chip' + (S.cat === c ? ' on' : '') + '" data-act="setCat" data-val="' + c + '">' + c + '</button>';
    }).join('') + '</div>' +
      '<div class="vd-banner">' +
        '<span class="vd-badge" style="background:rgba(255,255,255,.2);color:#fff">' + b.tag + '</span>' +
        '<h3 style="margin:8px 0 4px">' + b.title + '</h3>' +
        '<p style="margin:0 0 10px;font-size:13px;opacity:.9">' + b.sub + '</p>' +
        '<button class="vd-btn sm" style="background:#fff;color:#0f172a" data-act="bannerCta">' + b.cta + '</button>' +
        '<div class="vd-dots">' + BANNERS.map(function (_, i) {
          return '<button class="vd-dot' + (S.slide === i ? ' on' : '') + '" data-act="setSlide" data-val="' + i + '"></button>';
        }).join('') + '</div>' +
      '</div>' + cards;
  }
  function renderExplore() {
    var rate = S.rideType === 'Vega Rides' ? 14 : (S.rideType === 'Parcel Drop' ? 18 : 11);
    var est = Math.max(25, Math.round(S.rideDist * rate));
    return '<div class="vd-card"><h3 style="margin:0 0 8px">Quick Booking · Travel & Logistics</h3>' +
      '<div class="vd-row" style="margin-bottom:10px">' + ['Vega Rides', 'Parcel Drop', 'Shared Load'].map(function (t) {
        return '<button class="vd-chip' + (S.rideType === t ? ' on' : '') + '" data-act="setRideType" data-val="' + t + '">' + t + '</button>';
      }).join('') + '</div>' +
      '<div class="vd-grid" style="margin-bottom:10px">' +
        '<input class="vd-input" id="vdRideFrom" placeholder="Pickup location" value="' + esc(S.rideFrom || syncLoc()) + '">' +
        '<input class="vd-input" id="vdRideTo" placeholder="Drop destination" value="' + esc(S.rideTo) + '">' +
        '<input class="vd-input" id="vdRideDist" type="number" min="1" max="100" value="' + S.rideDist + '">' +
      '</div>' +
      '<div class="vd-row" style="justify-content:space-between">' +
        '<span>Estimated Fare: <strong>₹' + est + '</strong> (' + S.rideDist + ' km)</span>' +
        '<button class="vd-btn" data-act="bookRide">Book with Instant OTP</button>' +
      '</div></div>' +
      '<div class="vd-card"><h4 style="margin:0 0 6px">🏷️ Exclusive Deal: VEGA10</h4>' +
        '<p style="font-size:13px;color:#475569;margin:0 0 10px">Apply code <strong>VEGA10</strong> for 10% off your Vega Mall or Express cart.</p>' +
        '<button class="vd-btn sm" data-act="claimDeal">Claim VEGA10</button></div>' +
      '<div class="vd-card"><h4 style="margin:0 0 6px">Trending Partner Storefronts</h4>' +
        (S.stores.length ? S.stores.slice(0, 4).map(function (s) {
          return '<div style="padding:6px 0;border-bottom:1px solid #f1f5f9">' + esc(s.name || s.store) + '</div>';
        }).join('') : '<p style="font-size:13px;color:#64748b;margin:0">Live partner storefronts will appear here upon sync.</p>') +
      '</div>';
  }
  function renderCategories() {
    var cur = CAT_TREE.filter(function (c) { return c.id === S.subCat; })[0] || CAT_TREE[0];
    return '<div class="vd-split">' +
      '<div class="vd-card" style="padding:8px">' + CAT_TREE.map(function (c) {
        return '<button class="vd-chip' + (c.id === cur.id ? ' on' : '') + '" style="width:100%;margin-bottom:6px;text-align:left" data-act="setSubCat" data-val="' + c.id + '">' + c.icon + ' ' + c.id + '</button>';
      }).join('') + '</div>' +
      '<div class="vd-grid">' + cur.subs.map(function (sub) {
        return '<div class="vd-card"><strong>' + cur.icon + ' ' + esc(sub) + '</strong>' +
          '<p style="font-size:12px;color:#64748b;margin:6px 0 10px">Browse ' + esc(cur.id) + ' storefronts</p>' +
          '<button class="vd-btn sm" data-act="openCatStore" data-val="' + esc(cur.id) + '">Open Storefronts</button></div>';
      }).join('') + '</div></div>';
  }
  function renderAccount() {
    var cid = document.getElementById('custIdInput');
    var sp = document.getElementById('syncPill');
    var ords = S.orders.filter(function (o) { return S.orderFilter === 'All' || o.type === S.orderFilter; });
    return '<div class="vd-card vd-row" style="justify-content:space-between">' +
        '<div><h3 style="margin:0">Hello, ' + esc(S.user ? (S.user.name || S.user.phone) : 'Vega Guest') + '</h3>' +
        '<div style="font-size:12px;color:#64748b">Maddineni Technologies · Vega Drop Account</div></div>' +
        '<button class="vd-btn sm" data-act="openOtp">' + (S.user ? 'Account / Switch' : 'Sign In') + '</button>' +
      '</div>' +
      '<div class="vd-card"><div class="vd-row" style="justify-content:space-between"><strong>💰 Vega Wallet: ₹' + S.wallet + '</strong>' +
        '<button class="vd-btn sm" data-act="topupWallet">+₹500 Top-up</button></div></div>' +
      '<div class="vd-card"><div class="vd-row" style="justify-content:space-between;margin-bottom:8px"><strong>📦 My Orders</strong>' +
        '<div class="vd-row">' + ['All', 'Mall', 'Express', 'Rides'].map(function (f) {
          return '<button class="vd-chip' + (S.orderFilter === f ? ' on' : '') + '" data-act="setOrderFilter" data-val="' + f + '">' + f + '</button>';
        }).join('') + '</div></div>' +
        (ords.length ? ords.map(function (o) {
          return '<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between">' +
            '<span>' + esc(o.id) + ' · ' + esc(o.type) + ' · ₹' + esc(o.total) + '</span>' +
            '<span class="vd-badge">OTP: ' + esc(o.otp) + '</span></div>';
        }).join('') : '<div style="font-size:13px;color:#64748b">No orders in this category yet.</div>') +
      '</div>' +
      '<div class="vd-card"><strong>❤️ Wishlist (' + S.wishlist.length + ')</strong>' +
        '<div style="font-size:12px;color:#64748b;margin-top:4px">' + (S.wishlist.length ? S.wishlist.map(function (w) { return esc(w.name); }).join(', ') : 'No saved items yet.') + '</div></div>' +
      '<div class="vd-card"><div class="vd-row" style="justify-content:space-between"><strong>📍 Saved Addresses</strong>' +
        '<button class="vd-btn sec sm" data-act="addAddr">+ Add</button></div>' +
        '<div style="font-size:12px;color:#475569;margin-top:6px">' + S.addrs.map(esc).join(' · ') + '</div></div>' +
      '<div class="vd-card"><div class="vd-row" style="justify-content:space-between"><strong>🌐 Language</strong><div class="vd-row">' +
        ['English', 'తెలుగు', 'हिन्दी'].map(function (l) {
          return '<button class="vd-chip' + (S.lang === l ? ' on' : '') + '" data-act="setLang" data-val="' + l + '">' + l + '</button>';
        }).join('') + '</div></div></div>' +
      '<div class="vd-card vd-row">' +
        '<a class="vd-chip" href="support.html">Support</a><a class="vd-chip" href="privacy-policy.html">Privacy Policy</a>' +
        '<a class="vd-chip" href="terms.html">Terms</a><a class="vd-chip" href="vendor.html">Partner Portal</a></div>' +
      '<div class="vd-card" style="font-size:12px;color:#475569"><div class="vd-row" style="justify-content:space-between">' +
        '<span>Sync ID: <strong>' + esc(cid ? cid.value : 'auto') + '</strong> · Status: <strong>' + esc(sp ? sp.textContent : 'Ready') + '</strong></span>' +
        '<button class="vd-btn sec sm" data-act="syncNow">Sync Now</button></div></div>';
  }
  function renderCart() {
    var items = S.cart[S.cartTab] || [];
    var sub = items.reduce(function (a, b) { return a + b.price * b.qty; }, 0);
    var disc = S.coupon.toUpperCase() === 'VEGA10' ? Math.round(sub * 0.1) : 0;
    var total = Math.max(0, sub - disc);
    return '<div class="vd-row" style="margin-bottom:10px">' +
        '<button class="vd-chip' + (S.cartTab === 'mall' ? ' on' : '') + '" data-act="setCartTab" data-val="mall">Vega Mall (' + S.cart.mall.length + ')</button>' +
        '<button class="vd-chip' + (S.cartTab === 'express' ? ' on' : '') + '" data-act="setCartTab" data-val="express">Vega Express (' + S.cart.express.length + ')</button>' +
      '</div>' +
      '<div class="vd-card">' + (items.length ? items.map(function (it, i) {
        return '<div class="vd-row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid #f1f5f9">' +
          '<span>' + esc(it.name) + ' (₹' + it.price + ')</span>' +
          '<div class="vd-row"><button class="vd-btn sec sm" data-act="qty" data-idx="' + i + '" data-d="-1">-</button>' +
          '<strong>' + it.qty + '</strong><button class="vd-btn sec sm" data-act="qty" data-idx="' + i + '" data-d="1">+</button></div></div>';
      }).join('') : '<div style="font-size:13px;color:#64748b">Your ' + (S.cartTab === 'mall' ? 'Vega Mall' : 'Vega Express') + ' cart is empty.</div>') + '</div>' +
      '<div class="vd-card"><div class="vd-row">' +
        '<input class="vd-input" id="vdCouponInput" style="flex:1" placeholder="Coupon code (try VEGA10)" value="' + esc(S.coupon) + '">' +
        '<button class="vd-btn sm" data-act="applyCoupon">Apply</button></div>' +
        '<div class="vd-row" style="margin-top:10px">' + ['UPI', 'Razorpay', 'Vega Wallet', 'COD'].map(function (p) {
          return '<button class="vd-chip' + (S.payMethod === p ? ' on' : '') + '" data-act="setPay" data-val="' + p + '">' + p + '</button>';
        }).join('') + '</div>' +
        '<div class="vd-row" style="margin-top:12px;justify-content:space-between">' +
          '<div>Subtotal: ₹' + sub + (disc ? ' · Discount: -₹' + disc : '') + ' · <strong>Total: ₹' + total + '</strong></div>' +
          '<button class="vd-btn" data-act="placeOrder">Place Order</button></div></div>';
  }
  function renderNav() {
    var tabs = [['home', '🏠', 'Home'], ['explore', '🧭', 'Explore'], ['categories', '📂', 'Categories'], ['account', '👤', 'Account'], ['cart', '🛒', 'Cart (' + cartCount() + ')']];
    return '<div class="vd-nav">' + tabs.map(function (t) {
      return '<button class="' + (S.tab === t[0] ? 'on' : '') + '" data-act="setTab" data-val="' + t[0] + '"><span>' + t[1] + '</span><span>' + t[2] + '</span></button>';
    }).join('') + '</div>';
  }
  function renderOtpModal() {
    if (!S.otpModal) return '';
    return '<div class="vd-modal"><div class="vd-card" style="width:100%;max-width:340px">' +
      '<div class="vd-row" style="justify-content:space-between;margin-bottom:10px"><strong>Sign In · Vega Drop</strong>' +
      '<button class="vd-btn sec sm" data-act="closeOtp">✕</button></div>' +
      (S.otpStep === 'phone' ?
        '<input class="vd-input" id="vdOtpPhone" placeholder="Enter 10-digit mobile" value="' + esc(S.otpPhone) + '">' +
        '<button class="vd-btn" style="width:100%;margin-top:10px" data-act="sendOtp">Send OTP</button>' :
        '<p style="font-size:12px;color:#475569;margin:0 0 8px">Demo OTP: <strong>' + esc(S.otpGen) + '</strong></p>' +
        '<input class="vd-input" id="vdOtpCode" placeholder="Enter 4-digit OTP">' +
        '<button class="vd-btn" style="width:100%;margin-top:10px" data-act="verifyOtp">Verify & Sign In</button>') +
      '</div></div>';
  }
  function render(skipHdr) {
    injectCss();
    var root = document.getElementById('vdAppRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'vdAppRoot';
      root.innerHTML = '<div id="vdHdr"></div><div id="vdMain" class="vd-main"></div><div id="vdNav"></div><div id="vdModal"></div><div id="vdToast" class="vd-toast"></div>';
      document.body.appendChild(root);
    }
    if (!skipHdr) document.getElementById('vdHdr').innerHTML = renderHeader();
    var body = S.tab === 'explore' ? renderExplore() : S.tab === 'categories' ? renderCategories() : S.tab === 'account' ? renderAccount() : S.tab === 'cart' ? renderCart() : renderHome();
    document.getElementById('vdMain').innerHTML = body;
    document.getElementById('vdNav').innerHTML = renderNav();
    document.getElementById('vdModal').innerHTML = renderOtpModal();
  }
  function syncNow() {
    if (typeof g.syncCustomerAdmin === 'function') try { g.syncCustomerAdmin(); } catch (e) {}
    loadStores();
    render();
    toast('Live sync refreshed');
  }
  function openOtp() {
    if (g.VegaOtp && typeof g.VegaOtp.open === 'function') { g.VegaOtp.open(); return; }
    S.otpModal = true; S.otpStep = 'phone'; render();
  }
  function triggerGps() {
    if (g.VegaGps && typeof g.VegaGps.detect === 'function') { g.VegaGps.detect(); toast('Detecting GPS...'); return; }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function (p) {
        S.loc = p.coords.latitude.toFixed(3) + ', ' + p.coords.longitude.toFixed(3);
        var li = document.getElementById('locInput'); if (li) li.value = S.loc;
        render(); toast('GPS updated');
      }, function () { toast('Location permission denied'); });
    } else toast('GPS unavailable');
  }
  function setSearch(v) { S.search = v || ''; render(true); }
  function voiceSearch() {
    var SR = g.SpeechRecognition || g.webkitSpeechRecognition;
    if (!SR) { toast('Voice search not supported on this browser'); return; }
    var r = new SR();
    r.onresult = function (e) { S.search = e.results[0][0].transcript; render(); };
    r.start(); toast('Listening...');
  }
  function visualSearch() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () { if (inp.files && inp.files[0]) { S.search = inp.files[0].name.replace(/\.[^.]+$/, ''); render(); toast('Visual search applied'); } };
    inp.click();
  }
  function addToCart(id, name, price) {
    var bucket = S.mode === 'express' ? 'express' : 'mall';
    var arr = S.cart[bucket];
    var found = arr.filter(function (x) { return x.id === id; })[0];
    if (found) found.qty += 1; else arr.push({ id: id, name: name, price: Number(price || 99), qty: 1 });
    jset('vd_cart', S.cart); render(); toast('Added to ' + (bucket === 'express' ? 'Vega Express' : 'Vega Mall'));
  }
  function placeOrder() {
    var items = S.cart[S.cartTab];
    if (!items.length) { toast('Cart is empty'); return; }
    var sub = items.reduce(function (a, b) { return a + b.price * b.qty; }, 0);
    var total = S.coupon.toUpperCase() === 'VEGA10' ? Math.round(sub * 0.9) : sub;
    var otp = String(Math.floor(1000 + Math.random() * 9000));
    S.orders.unshift({ id: 'VD' + Date.now().toString().slice(-5), type: S.cartTab === 'express' ? 'Express' : 'Mall', total: total, otp: otp, pay: S.payMethod });
    S.cart[S.cartTab] = [];
    jset('vd_orders', S.orders); jset('vd_cart', S.cart);
    S.tab = 'account'; render(); toast('Order placed! Handover OTP: ' + otp);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var a = t.getAttribute('data-act'), v = t.getAttribute('data-val');
    if (a === 'setTab') { S.tab = v; render(); }
    else if (a === 'setMode') { S.mode = v; S.tab = 'home'; render(); }
    else if (a === 'setCat') { S.cat = v; render(); }
    else if (a === 'setSubCat') { S.subCat = v; render(); }
    else if (a === 'openCatStore') { S.cat = v; S.tab = 'home'; render(); }
    else if (a === 'setSlide') { S.slide = Number(v); render(); }
    else if (a === 'bannerCta') { S.tab = S.slide === 2 ? 'explore' : 'home'; if (S.slide === 3) { S.coupon = 'VEGA10'; toast('VEGA10 claimed!'); } render(); }
    else if (a === 'openOtp') openOtp();
    else if (a === 'closeOtp') { S.otpModal = false; render(); }
    else if (a === 'sendOtp') { var ph = document.getElementById('vdOtpPhone'); S.otpPhone = ph ? ph.value.trim() : ''; S.otpGen = String(Math.floor(1000 + Math.random() * 9000)); S.otpStep = 'code'; render(); }
    else if (a === 'verifyOtp') { var cd = document.getElementById('vdOtpCode'); if (cd && cd.value.trim() === S.otpGen) { S.user = { phone: S.otpPhone || 'Customer' }; jset('vd_user', S.user); S.otpModal = false; render(); toast('Signed in'); } else toast('Invalid OTP'); }
    else if (a === 'triggerGps') triggerGps();
    else if (a === 'voiceSearch') voiceSearch();
    else if (a === 'visualSearch') visualSearch();
    else if (a === 'syncNow') syncNow();
    else if (a === 'addCart') addToCart(t.getAttribute('data-id'), t.getAttribute('data-name'), t.getAttribute('data-price'));
    else if (a === 'toggleWish') { S.wishlist.push({ id: t.getAttribute('data-id'), name: t.getAttribute('data-name') }); jset('vd_wish', S.wishlist); toast('Saved to Wishlist'); }
    else if (a === 'setRideType') { S.rideType = v; render(); }
    else if (a === 'bookRide') { var otp = String(Math.floor(1000 + Math.random() * 9000)); S.orders.unshift({ id: 'RD' + Date.now().toString().slice(-4), type: 'Rides', total: Math.max(25, S.rideDist * 14), otp: otp }); jset('vd_orders', S.orders); S.tab = 'account'; render(); toast(S.rideType + ' booked! OTP: ' + otp); }
    else if (a === 'claimDeal') { S.coupon = 'VEGA10'; S.tab = 'cart'; render(); toast('VEGA10 applied to Cart'); }
    else if (a === 'topupWallet') { S.wallet += 500; localStorage.setItem('vd_wallet', S.wallet); render(); toast('+₹500 added to Vega Wallet'); }
    else if (a === 'setOrderFilter') { S.orderFilter = v; render(); }
    else if (a === 'addAddr') { var na = prompt('Enter delivery address:'); if (na) { S.addrs.push(na); jset('vd_addrs', S.addrs); render(); } }
    else if (a === 'setLang') { S.lang = v; localStorage.setItem('vd_lang', v); render(); toast('Language: ' + v); }
    else if (a === 'setCartTab') { S.cartTab = v; render(); }
    else if (a === 'qty') { var i = Number(t.getAttribute('data-idx')), d = Number(t.getAttribute('data-d')); var arr = S.cart[S.cartTab]; arr[i].qty += d; if (arr[i].qty <= 0) arr.splice(i, 1); jset('vd_cart', S.cart); render(); }
    else if (a === 'applyCoupon') { var ci = document.getElementById('vdCouponInput'); S.coupon = ci ? ci.value.trim() : ''; render(); toast(S.coupon.toUpperCase() === 'VEGA10' ? 'VEGA10 10% off applied' : 'Coupon updated'); }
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
    openOtp: openOtp, triggerGps: triggerGps, setSearch: setSearch, voiceSearch: voiceSearch,
    visualSearch: visualSearch, syncNow: syncNow, placeOrder: placeOrder, addToCart: addToCart, state: S
  };
  loadStores();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { render(); });
  else render();
})(window);
