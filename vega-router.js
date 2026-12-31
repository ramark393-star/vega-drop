(function (w, d) {
  'use strict';
  if (w.__VEGA_ROUTER_LOADED__) return;
  w.__VEGA_ROUTER_LOADED__ = true;

  var ERROR_LOG_KEY = 'vega_router_error_log';
  function safeParse(s, f) { try { return s ? JSON.parse(s) : f; } catch (e) { return f; } }
  function safeGet(k, f) { try { var v = w.localStorage.getItem(k); return v !== null ? v : f; } catch (e) { return f; } }
  function safeSet(k, v) { try { w.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function recordError(t, m, src) {
    try {
      var l = safeParse(safeGet(ERROR_LOG_KEY, '[]'), []);
      if (!Array.isArray(l)) l = [];
      l.unshift({ type: t, message: String(m || 'Error'), source: String(src || ''), portal: getCurrentPortal(), ts: new Date().toISOString() });
      if (l.length > 25) l.length = 25;
      safeSet(ERROR_LOG_KEY, l);
    } catch (e) {}
  }

  function getCurrentPortal() {
    var p = (w.location && w.location.pathname ? w.location.pathname : '').toLowerCase();
    var pages = ['customer', 'rider', 'admin', 'shop', 'support', 'vendor', 'finance', 'hiring'];
    for (var i = 0; i < pages.length; i++) if (p.indexOf(pages[i]) !== -1) return pages[i];
    return 'index';
  }

  // Fail-safe Splash Screen Auto-Dismiss (prevents getting stuck on splash screen)
  function hideSplashSafe() {
    var sp = d.getElementById('splash-screen') || d.querySelector('.splash-screen, #splash');
    if (sp) {
      sp.style.pointerEvents = 'none';
      sp.style.opacity = '0';
      setTimeout(function () { if (sp && sp.parentNode) sp.remove(); }, 350);
    }
  }
  setTimeout(hideSplashSafe, 800);
  setTimeout(hideSplashSafe, 2000);

  function cleanAllPortals() {
    var p = getCurrentPortal();
    if (p === 'support') {
      d.querySelectorAll('div, section, p, button').forEach(function (e) {
        if (/something went wrong|reload router/i.test(e.textContent || '') && (e.textContent || '').length < 90) e.remove();
      });
    }
    if (p === 'rider') {
      d.querySelectorAll('input').forEach(function (i) {
        if (/demo/i.test(i.placeholder || '')) i.placeholder = 'Enter 6-digit OTP';
      });
    }
    if (p === 'admin') {
      d.querySelectorAll('label, span, p, h3').forEach(function (e) {
        if (/^admin pin$/i.test((e.textContent || '').trim())) e.textContent = 'Admin Password';
      });
      d.querySelectorAll('#cust-kyc-front, #cust-kyc-back, #cust-kyc-id').forEach(function (el) {
        el.removeAttribute('required');
        var box = el.closest('.form-group') || el.parentElement;
        if (box) box.remove();
      });
    }
  }

  function ensureScript(src, cb) {
    if (d.querySelector('script[src*="' + src + '"]')) { if (cb) cb(); return; }
    var s = d.createElement('script');
    s.src = src; s.async = false;
    s.onload = function () { if (cb) cb(); };
    s.onerror = function () { recordError('script_load_error', 'Failed to load ' + src, src); if (cb) cb(); };
    (d.head || d.documentElement).appendChild(s);
  }

  function bootstrapCoreScripts() {
    ensureScript('vega-config.js', function () {
      ensureScript('vega-otp.js', function () {
        ensureScript('vega-firebase-kyc-otp.js', function () {
          w.__VEGA_CORE_READY__ = true;
          try { d.dispatchEvent(new CustomEvent('vega:router-ready', { detail: { portal: getCurrentPortal() } })); } catch (e) {}
        });
      });
    });
  }

  d.addEventListener('error', function (ev) {
    var el = ev && ev.target;
    if (el && el.tagName === 'IMG' && !el.dataset.vegaFallback) { el.dataset.vegaFallback = '1'; el.style.visibility = 'hidden'; }
  }, true);

  w.VEGA_ROUTER = {
    version: '1.2.0', getCurrentPortal: getCurrentPortal, safeGet: safeGet, safeSet: safeSet,
    safeParse: safeParse, escapeHtml: escapeHtml, recordError: recordError, ensureScript: ensureScript,
    navigate: function (f) { if (f) w.location.href = f; }
  };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', cleanAllPortals);
  else cleanAllPortals();
  new MutationObserver(cleanAllPortals).observe(d.documentElement, { childList: true, subtree: true });
  bootstrapCoreScripts();
})(window, document);
