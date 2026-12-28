/* Vega Drop Live Catalog & Service Directory — Maddineni Technologies */
(function (global) {
  'use strict';

  var CATEGORIES = [
    { id: 'kirana', name: 'Local Kirana & Supermarket', icon: '🛒' },
    { id: 'food', name: 'Restaurants & Cloud Kitchens', icon: '🍛' },
    { id: 'meat', name: 'Fresh Meat/Chicken/Fish', icon: '🍗' },
    { id: 'textiles', name: 'Textiles & Clothing Shops', icon: '👕' },
    { id: 'footwear', name: 'Footwear & Accessories', icon: '👟' },
    { id: 'electronics', name: 'Electronics & Mobiles', icon: '📱' },
    { id: 'pharmacy', name: 'Pharmacy & Healthcare', icon: '💊' },
    { id: 'bakery', name: 'Bakery & Sweets', icon: '🧁' },
    { id: 'parcel', name: 'Parcel & Courier', icon: '📦' },
    { id: 'tempo', name: 'Shared Load & Tempo', icon: '🚚' },
    { id: 'rides', name: 'Vega Rides', icon: '🛵' },
    { id: 'services', name: 'Home & Repair Services', icon: '🔧' }
  ];

  var FALLBACK_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#f5f7fb"/><rect x="36" y="34" width="48" height="44" rx="8" fill="#e5e9f2" stroke="#cbd5e1" stroke-width="2"/><text x="60" y="96" font-family="sans-serif" font-size="11" font-weight="700" fill="#64748b" text-anchor="middle">VEGA DROP</text></svg>'
  );

  function VegaFallbackImg(src, alt, cls) {
    var img = document.createElement('img');
    img.src = src || FALLBACK_SVG;
    img.alt = alt || 'Vega Drop';
    if (cls) img.className = cls;
    img.onerror = function () { this.onerror = null; this.src = FALLBACK_SVG; };
    return img;
  }

  function getLivePartners() {
    try {
      if (global.VegaSyncBridge && typeof global.VegaSyncBridge.getPartners === 'function') {
        var p = global.VegaSyncBridge.getPartners();
        if (Array.isArray(p)) return p;
      }
      var raw = global.localStorage.getItem('vega_partners');
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function renderDirectory(targetId) {
    var el = document.getElementById(targetId || 'vegaDirectory');
    if (!el) return;
    var partners = getLivePartners();
    el.className = 'vd-directory-grid';
    el.innerHTML = CATEGORIES.map(function (c) {
      var liveCount = partners.filter(function (p) { return p.category === c.id && p.active !== false; }).length;
      var badge = liveCount > 0
        ? '<span class="vd-badge-live">LIVE NOW (' + liveCount + ')</span>'
        : '<span class="vd-badge-soon">Coming Soon — Partner Onboarding Open</span>';
      return '<div class="vd-cat-card" data-cat="' + c.id + '">' +
        '<div class="vd-cat-icon">' + c.icon + '</div>' +
        '<div class="vd-cat-title">' + c.name + '</div>' + badge + '</div>';
    }).join('');
  }

  function renderBottomNav() {
    var existing = document.getElementById('vegaBottomNav');
    if (existing) existing.remove();
    var tabs = [
      { key: 'home', label: 'Home', icon: '🏠' },
      { key: 'services', label: 'Services', icon: '🧩' },
      { key: 'orders', label: 'Orders', icon: '📦' },
      { key: 'wallet', label: 'Wallet', icon: '💳' },
      { key: 'account', label: 'Account', icon: '👤' }
    ];
    var nav = document.createElement('nav');
    nav.id = 'vegaBottomNav';
    nav.className = 'vd-bottom-nav';
    tabs.forEach(function (t, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vd-nav-item' + (idx === 0 ? ' active' : '');
      btn.innerHTML = '<span>' + t.icon + '</span><span>' + t.label + '</span>';
      btn.onclick = function () {
        nav.querySelectorAll('.vd-nav-item').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        if (typeof global.showNav === 'function') global.showNav(t.key);
      };
      nav.appendChild(btn);
    });
    document.body.appendChild(nav);
  }

  var VegaApp = {
    categories: CATEGORIES,
    getLocation: function () { var el = document.getElementById('locInput'); return el ? el.value.trim() : ''; },
    setLocation: function (val) { var el = document.getElementById('locInput'); if (el) el.value = val || ''; },
    detectLocation: function () { if (typeof global.detectLocation === 'function') return global.detectLocation(); },
    verifyOTP: function (phone, code) { return global.VegaOTP && global.VegaOTP.verify ? global.VegaOTP.verify(phone, code) : false; },
    getOrders: function () {
      try { var raw = global.localStorage.getItem('vega_cust_orders'); var l = raw ? JSON.parse(raw) : []; return Array.isArray(l) ? l : []; }
      catch (e) { return []; }
    },
    placeOrder: function (orderPayload) {
      var payload = Object.assign({ location: this.getLocation(), createdAt: new Date().toISOString() }, orderPayload || {});
      if (global.VegaSyncBridge && typeof global.VegaSyncBridge.placeOrder === 'function') return global.VegaSyncBridge.placeOrder(payload);
      var orders = this.getOrders(); orders.unshift(payload);
      global.localStorage.setItem('vega_cust_orders', JSON.stringify(orders));
      return payload;
    },
    sync: function () { if (typeof global.syncCustomerAdmin === 'function') global.syncCustomerAdmin(); renderDirectory(); }
  };

  function init() { renderDirectory(); renderBottomNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  global.addEventListener('storage', function () { renderDirectory(); });
  global.VegaFallbackImg = VegaFallbackImg;
  global.VegaApp = VegaApp;
  global.renderVegaDirectory = renderDirectory;
})(window);
