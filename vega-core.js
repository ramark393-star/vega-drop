/* Vega Drop - Root Compatibility Wrapper -> assets/vega-core.js */
(function (global) {
  'use strict';
  if (global.VegaCore) return;
  if (typeof document !== 'undefined') {
    var head = document.head || document.documentElement;
    var path = (typeof location !== 'undefined' && location.pathname) ? location.pathname.toLowerCase() : '';
    if (!document.querySelector('link[href*="vega-ecosystem.css"]')) {
      var ecoCss = document.createElement('link');
      ecoCss.rel = 'stylesheet';
      ecoCss.href = 'vega-ecosystem.css';
      head.appendChild(ecoCss);
    }
    ['vega-strict-rules.js', 'vega-rides-services.js', 'vega-rider-dual.js', 'vega-third-party-routing.js'].forEach(function (src) {
      if (!document.querySelector('script[src*="' + src + '"]')) {
        var s = document.createElement('script');
        s.src = src;
        s.defer = true;
        head.appendChild(s);
      }
    });
    if (!document.querySelector('link[href*="vega-theme.css"]')) {
      var themeCss = document.createElement('link');
      themeCss.rel = 'stylesheet';
      themeCss.href = 'vega-theme.css';
      head.appendChild(themeCss);
    }

    if (!document.querySelector('script[src*="vega-shared-header.js"]')) {
      var sh = document.createElement('script');
      sh.src = 'vega-shared-header.js';
      sh.defer = true;
      head.appendChild(sh);
    }
    if (!document.querySelector('script[src*="vega-promo-filters.js"]')) {
      var pf = document.createElement('script');
      pf.src = 'vega-promo-filters.js';
      pf.defer = true;
      head.appendChild(pf);
    }

    if (!document.querySelector('script[src*="vega-auth-account.js"]')) {
      var aa = document.createElement('script');
      aa.src = 'vega-auth-account.js';
      aa.defer = true;
      head.appendChild(aa);
    }
    if (!document.querySelector('script[src*="vega-master-suite.js"]')) {
      var ms = document.createElement('script');
      ms.src = 'vega-master-suite.js';
      ms.defer = true;
      head.appendChild(ms);
    }
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'vega-consumer-ui.css';
    head.appendChild(css);

    if (!document.querySelector('link[rel="manifest"]')) {
      var mf = document.createElement('link');
      mf.rel = 'manifest';
      mf.href = 'manifest.json';
      head.appendChild(mf);
    }

    if (!document.querySelector('meta[name="theme-color"]')) {
      var tc = document.createElement('meta');
      tc.name = 'theme-color';
      tc.content = '#1d4ed8';
      head.appendChild(tc);
    }

    var s = document.createElement('script');
    s.src = './assets/vega-core.js';
    head.appendChild(s);

    var lc = document.createElement('script');
    lc.src = 'vega-live-catalog.js';
    lc.defer = true;
    head.appendChild(lc);

    var ap = document.createElement('script');
    ap.src = 'vega-admin-pro.js';
    ap.defer = true;
    head.appendChild(ap);

    var ps = document.createElement('script');
    ps.src = 'vega-playstore-suite.js';
    ps.defer = true;
    head.appendChild(ps);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && path.indexOf('/admin') === -1) {
      try {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      } catch (e) {}
    }
  }
  function get(k, d) {
    try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; }
  }
  function upsertInto(k, item) {
    var list = get(k, []);
    var idx = list.findIndex(function (x) { return x && x.id === item.id; });
    if (idx >= 0) list[idx] = Object.assign({}, list[idx], item); else list.unshift(item);
    try { localStorage.setItem(k, JSON.stringify(list)); } catch (e) {}
    return list;
  }
  function mergePartnerProducts(id, arr) {
    var list = get('vd_partner_products_' + id, []);
    var map = {};
    list.forEach(function (p) { if (p && p.id) map[p.id] = p; });
    (arr || []).forEach(function (p) { if (p && p.id) map[p.id] = Object.assign({}, map[p.id] || {}, p); });
    var out = Object.keys(map).map(function (k) { return map[k]; });
    try { localStorage.setItem('vd_partner_products_' + id, JSON.stringify(out)); } catch (e) {}
    return out;
  }
  global.VegaCore = {
    get: get,
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return true; },
    upsertInto: upsertInto,
    mergePartnerProducts: mergePartnerProducts,
    removeFrom: function (k, id) {
      var list = get(k, []).filter(function (x) { return !x || x.id !== id; });
      try { localStorage.setItem(k, JSON.stringify(list)); } catch (e) {}
      return list;
    },
    getAllOrders: function () { return get('vd_orders', []); },
    saveOrder: function (o) { return upsertInto('vd_orders', o); },
    getAllPartners: function () { return get('vd_partners', []); },
    savePartner: function (p) { return upsertInto('vd_partners', p); },
    getPartnerProducts: function (id) { return get('vd_partner_products_' + id, []); },
    savePartnerProduct: function (id, p) { return mergePartnerProducts(id, [p]); },
    getAllRiders: function () { return get('vd_riders', []); },
    saveRider: function (r) { return upsertInto('vd_riders', r); },
    getWallet: function () { return get('vd_wallet', { balance: 0, txns: [] }); },
    saveWallet: function (w) { try { localStorage.setItem('vd_wallet', JSON.stringify(w)); } catch (e) {} return w; },
    getTickets: function () { return get('vd_tickets', []); },
    saveTicket: function (t) { return upsertInto('vd_tickets', t); },
    getReviews: function () { return get('vd_reviews', []); },
    saveReview: function (r) { return upsertInto('vd_reviews', r); },
    getPromos: function () { return get('vd_promos', []); },
    savePromo: function (p) { return upsertInto('vd_promos', p); },
    getNotifications: function () { return get('vd_notifications', []); },
    pushNotification: function (n) { return upsertInto('vd_notifications', n); },
    getAds: function () { return get('vd_ads', []); },
    saveAd: function (a) { return upsertInto('vd_ads', a); },
    trackEvent: function () { return true; },
    clearCacheAndReload: function () {
      try {
        if ('caches' in window) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); });
        localStorage.removeItem('vega_app_cache_version');
      } catch (e) {}
      location.reload();
    }
  };
})(window);
