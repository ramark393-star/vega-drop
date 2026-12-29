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
    ['vega-strict-rules.js', 'vega-rides-services.js', 'vega-rider-dual.js'].forEach(function (src) {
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
    if (!document.querySelector('script[src*="vega-master-suite.js"]')) {
      var ms = document.createElement('script');
      ms.src = 'vega-master-suite.js';
      ms.defer = true;
      head.appendChild(ms);
    }}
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

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }

    if (path.indexOf('shop.html') !== -1 || path.indexOf('vendor.html') !== -1) {
      var pa = document.createElement('script');
      pa.src = 'vega-partner-app.js';
      pa.defer = true;
      head.appendChild(pa);
    }

    if (path.indexOf('customer.html') !== -1) {
      var mergePartnerProducts = function () {
        try {
          var raw = localStorage.getItem('vega_partner_products');
          if (!raw) return;
          var list = JSON.parse(raw);
          if (!Array.isArray(list)) return;
          var approved = list.filter(function (p) {
            return p && (p.live === true || p.status === 'Approved') && p.inStock !== false;
          });
          if (!approved.length) return;

          var upsertInto = function (arr) {
            if (!Array.isArray(arr)) return;
            approved.forEach(function (item) {
              var exists = arr.some(function (x) { return x && x.id === item.id; });
              if (!exists) arr.unshift(item);
            });
          };

          if (global.VegaLiveCatalog) {
            if (typeof global.VegaLiveCatalog.mergeProducts === 'function') {
              global.VegaLiveCatalog.mergeProducts(approved);
            } else if (typeof global.VegaLiveCatalog.addProducts === 'function') {
              global.VegaLiveCatalog.addProducts(approved);
            } else if (Array.isArray(global.VegaLiveCatalog)) {
              upsertInto(global.VegaLiveCatalog);
            } else if (Array.isArray(global.VegaLiveCatalog.products)) {
              upsertInto(global.VegaLiveCatalog.products);
            } else if (Array.isArray(global.VegaLiveCatalog.items)) {
              upsertInto(global.VegaLiveCatalog.items);
            }
          }
          if (Array.isArray(global.VEGA_CATALOG)) upsertInto(global.VEGA_CATALOG);
          if (Array.isArray(global.catalog)) upsertInto(global.catalog);
          global.dispatchEvent(new CustomEvent('vega:catalog-updated', { detail: { partnerProducts: approved } }));
        } catch (e) { /* ignore */ }
      };

      global.VegaPartnerCatalogMerge = mergePartnerProducts;
      lc.addEventListener('load', mergePartnerProducts);
      document.addEventListener('DOMContentLoaded', mergePartnerProducts);
      global.addEventListener('storage', function (e) {
        if (e.key === 'vega_partner_products') mergePartnerProducts();
      });
    }
  }
  global.VegaCore = new Proxy({}, {
    get: function (_t, prop) {
      return global.__VegaCoreImpl ? global.__VegaCoreImpl[prop] : undefined;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
