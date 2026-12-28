/**
 * Vega Drop — Live Catalog & All-India Service Directory
 * Zero dummy/fake data architecture. Lightweight, no extra polling timers.
 * Copyright (c) Maddineni Technologies. All rights reserved.
 */
(function (global) {
  'use strict';

  var SVG_PLACEHOLDER =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">' +
        '<rect width="320" height="200" fill="#eef2f7"/>' +
        '<text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" ' +
        'font-family="sans-serif" font-size="18" font-weight="700" fill="#2563eb">Vega Drop</text>' +
        '<text x="50%" y="62%" dominant-baseline="middle" text-anchor="middle" ' +
        'font-family="sans-serif" font-size="11" fill="#64748b">Maddineni Technologies</text>' +
      '</svg>'
    );

  var DIRECTORY_CATEGORIES = [
    { id: 'kirana', icon: '🛒', title: 'Local Kirana & Supermarket', keys: ['kirana', 'grocery', 'supermarket'] },
    { id: 'restaurants', icon: '🍽️', title: 'Restaurants & Cloud Kitchens', keys: ['restaurant', 'food', 'cloud kitchen', 'dining'] },
    { id: 'meat', icon: '🍗', title: 'Fresh Meat/Chicken/Fish', keys: ['meat', 'chicken', 'fish', 'seafood'] },
    { id: 'textiles', icon: '👕', title: 'Textiles & Clothing Shops', keys: ['textile', 'clothing', 'apparel', 'fashion'] },
    { id: 'footwear', icon: '👟', title: 'Footwear & Accessories', keys: ['footwear', 'shoes', 'accessories'] },
    { id: 'electronics', icon: '📱', title: 'Electronics & Mobiles', keys: ['electronics', 'mobile', 'gadgets'] },
    { id: 'pharmacy', icon: '💊', title: 'Pharmacy & Healthcare', keys: ['pharmacy', 'medical', 'healthcare', 'medicine'] },
    { id: 'bakery', icon: '🥐', title: 'Bakery & Sweets', keys: ['bakery', 'sweets', 'cake', 'dessert'] },
    { id: 'parcel', icon: '📦', title: 'Parcel & Courier', keys: ['parcel', 'courier', 'delivery'] },
    { id: 'tempo', icon: '🚚', title: 'Shared Load & Tempo', keys: ['tempo', 'load', 'logistics', 'truck'] },
    { id: 'rides', icon: '🛺', title: 'Vega Rides', keys: ['ride', 'auto', 'cab', 'taxi'] },
    { id: 'home', icon: '🛠️', title: 'Home & Repair Services', keys: ['home', 'repair', 'plumber', 'electrician'] }
  ];

  function getLivePartners() {
    var bridge = global.VegaSyncBridge;
    if (bridge && typeof bridge.getPartners === 'function') {
      var list = bridge.getPartners();
      if (Array.isArray(list)) return list;
    }
    try {
      var raw = global.localStorage.getItem('vega_live_partners') || global.localStorage.getItem('vega_partners');
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function countForCategory(partners, cat) {
    return partners.filter(function (p) {
      var text = ((p.category || '') + ' ' + (p.type || '') + ' ' + (p.name || '')).toLowerCase();
      return cat.keys.some(function (k) { return text.indexOf(k) !== -1; });
    }).length;
  }

  function hideStaticPlaceholders(liveCount) {
    var selectors = '[data-vega-dummy], .dummy-item, .placeholder-item, .mock-card';
    var nodes = document.querySelectorAll(selectors);
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].style.display = liveCount > 0 ? '' : 'none';
    }
  }

  function applyImageFallback(root) {
    var imgs = (root || document).querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      if (!imgs[i].dataset.vdFallbackBound) {
        imgs[i].dataset.vdFallbackBound = '1';
        imgs[i].onerror = function () {
          if (this.src !== SVG_PLACEHOLDER) {
            this.onerror = null;
            this.src = SVG_PLACEHOLDER;
          }
        };
      }
    }
  }

  function renderDirectory(containerId) {
    var container = document.getElementById(containerId || 'vdServiceDirectory');
    if (!container) {
      var anchor = document.querySelector('main, .main-content, #homeView, body');
      if (!anchor) return;
      container = document.createElement('section');
      container.id = 'vdServiceDirectory';
      anchor.appendChild(container);
    }

    var partners = getLivePartners();
    hideStaticPlaceholders(partners.length);

    var html = '<div class="vd-coming-soon-grid">';
    for (var i = 0; i < DIRECTORY_CATEGORIES.length; i++) {
      var cat = DIRECTORY_CATEGORIES[i];
      var count = countForCategory(partners, cat);
      var isLive = count > 0;
      var badge = isLive
        ? '<span class="vd-badge-live">LIVE NOW (' + count + ')</span>'
        : '<span class="vd-badge-soon">Coming Soon — Partner Onboarding Open</span>';

      html +=
        '<div class="vd-dir-card" data-category="' + cat.id + '">' +
          '<div class="vd-dir-head">' +
            '<span class="vd-dir-icon">' + cat.icon + '</span>' +
            badge +
          '</div>' +
          '<h4 class="vd-dir-title">' + cat.title + '</h4>' +
          '<p class="vd-dir-sub">' + (isLive ? 'Order from verified local partners' : 'Onboarding partners across India') + '</p>' +
        '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
    applyImageFallback(document);
  }

  function renderBottomNav() {
    if (document.querySelector('.vd-bottom-nav')) return;
    var tabs = [
      { key: 'home', icon: '🏠', label: 'Home' },
      { key: 'services', icon: '🧩', label: 'Services' },
      { key: 'orders', icon: '🧾', label: 'Orders' },
      { key: 'wallet', icon: '💳', label: 'Wallet' },
      { key: 'account', icon: '👤', label: 'Account' }
    ];

    var nav = document.createElement('nav');
    nav.className = 'vd-bottom-nav';
    nav.setAttribute('aria-label', 'Vega Drop Mobile Navigation');

    tabs.forEach(function (tab, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      if (idx === 0) btn.className = 'active';
      btn.innerHTML = '<span>' + tab.icon + '</span><span>' + tab.label + '</span>';
      btn.addEventListener('click', function () {
        var all = nav.querySelectorAll('button');
        for (var j = 0; j < all.length; j++) all[j].classList.remove('active');
        btn.classList.add('active');
        if (typeof global.showNav === 'function') {
          global.showNav(tab.key);
        }
      });
      nav.appendChild(btn);
    });

    document.body.appendChild(nav);
  }

  var VegaApp = {
    getLocation: function () {
      var el = document.getElementById('locInput');
      return el ? el.value.trim() : '';
    },
    setLocation: function (val) {
      var el = document.getElementById('locInput');
      if (el) el.value = val || '';
    },
    verifyOTP: function (phone, code) {
      if (global.VegaOTP && typeof global.VegaOTP.verify === 'function') {
        return global.VegaOTP.verify(phone, code);
      }
      return false;
    },
    getOrders: function () {
      try {
        var raw = global.localStorage.getItem('vega_cust_orders');
        var list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (e) {
        return [];
      }
    },
    placeOrder: function (orderPayload) {
      var payload = Object.assign({
        location: this.getLocation(),
        createdAt: new Date().toISOString()
      }, orderPayload || {});

      if (global.VegaSyncBridge && typeof global.VegaSyncBridge.placeOrder === 'function') {
        return global.VegaSyncBridge.placeOrder(payload);
      }
      var orders = this.getOrders();
      orders.unshift(payload);
      global.localStorage.setItem('vega_cust_orders', JSON.stringify(orders));
      return payload;
    },
    refreshCatalog: function () {
      renderDirectory();
    }
  };

  function hookSyncCustomerAdmin() {
    if (typeof global.syncCustomerAdmin === 'function' && !global.syncCustomerAdmin._vdWrapped) {
      var orig = global.syncCustomerAdmin;
      global.syncCustomerAdmin = function () {
        var res = orig.apply(this, arguments);
        renderDirectory();
        return res;
      };
      global.syncCustomerAdmin._vdWrapped = true;
    }
  }

  global.VegaApp = VegaApp;
  global.VegaFallbackImg = SVG_PLACEHOLDER;

  function init() {
    hookSyncCustomerAdmin();
    renderDirectory();
    renderBottomNav();
    applyImageFallback(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.addEventListener('storage', function (ev) {
    if (!ev.key || ev.key.indexOf('vega_') === 0) {
      renderDirectory();
    }
  });
})(window);
