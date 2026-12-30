(function (w, d) {
  'use strict';
  if (w.__VEGA_ROUTER_LOADED__) return;
  w.__VEGA_ROUTER_LOADED__ = true;

  var ERROR_LOG_KEY = 'vega_router_error_log';

  function safeParse(str, fallback) {
    try {
      return str ? JSON.parse(str) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeGet(key, fallback) {
    try {
      var val = w.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      w.localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function recordError(type, message, source) {
    try {
      var logs = safeParse(safeGet(ERROR_LOG_KEY, '[]'), []);
      if (!Array.isArray(logs)) logs = [];
      logs.unshift({
        type: type,
        message: String(message || 'Unknown error'),
        source: String(source || ''),
        portal: getCurrentPortal(),
        ts: new Date().toISOString()
      });
      if (logs.length > 25) logs.length = 25;
      safeSet(ERROR_LOG_KEY, logs);
    } catch (e) {}
  }

  // Global HTML / JS error & bug safety guards
  w.addEventListener('error', function (ev) {
    var msg = ev && ev.message ? ev.message : 'Script error';
    var src = ev && ev.filename ? ev.filename + ':' + (ev.lineno || 0) : '';
    recordError('error', msg, src);
  }, true);

  w.addEventListener('unhandledrejection', function (ev) {
    var reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : 'Unhandled promise rejection';
    recordError('unhandledrejection', reason, w.location ? w.location.pathname : '');
  });

  function getCurrentPortal() {
    var path = (w.location && w.location.pathname ? w.location.pathname : '').toLowerCase();
    var pages = ['customer', 'rider', 'admin', 'shop', 'support', 'vendor', 'finance', 'hiring'];
    for (var i = 0; i < pages.length; i++) {
      if (path.indexOf(pages[i] + '.html') !== -1 || path.indexOf('/' + pages[i]) !== -1) {
        return pages[i];
      }
    }
    return 'index';
  }

  function ensureScript(src, cb) {
    var existing = d.querySelector('script[src*="' + src + '"]');
    if (existing) {
      if (cb) cb();
      return;
    }
    var s = d.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = function () { if (cb) cb(); };
    s.onerror = function () {
      recordError('script_load_error', 'Failed to load ' + src, src);
      if (cb) cb();
    };
    (d.head || d.documentElement).appendChild(s);
  }

  // Load central config, WhatsApp OTP, and Firebase KYC sync (Auto-Login, Backend Mobile Lookup, Cross-App Block, Anti-Self-Order Stop)
  function bootstrapCoreScripts() {
    ensureScript('vega-config.js', function () {
      ensureScript('vega-otp.js', function () {
        ensureScript('vega-firebase-kyc-otp.js', function () {
          w.__VEGA_CORE_READY__ = true;
          try {
            d.dispatchEvent(new CustomEvent('vega:router-ready', {
              detail: { portal: getCurrentPortal() }
            }));
          } catch (e) {}
        });
      });
    });
  }

  // Broken image safety guard
  d.addEventListener('error', function (ev) {
    var el = ev && ev.target;
    if (el && el.tagName === 'IMG' && !el.dataset.vegaFallback) {
      el.dataset.vegaFallback = '1';
      el.style.visibility = 'hidden';
    }
  }, true);

  w.VEGA_ROUTER = {
    version: '1.0.0',
    getCurrentPortal: getCurrentPortal,
    safeGet: safeGet,
    safeSet: safeSet,
    safeParse: safeParse,
    escapeHtml: escapeHtml,
    recordError: recordError,
    ensureScript: ensureScript,
    navigate: function (portalFile) {
      if (!portalFile) return;
      w.location.href = portalFile;
    }
  };

  bootstrapCoreScripts();
})(window, document);
