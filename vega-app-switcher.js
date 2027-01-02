(function () {
  if (window.__VEGA_SWITCHER_LOADED__) return;
  window.__VEGA_SWITCHER_LOADED__ = true;

  var host = window.location.hostname || '';
  var path = (window.location.pathname || '/').toLowerCase();
  var isStoreDomain = host.indexOf('store.vegadrop.in') !== -1;
  var base = isStoreDomain ? 'https://vegadrop.in/' : '/';

  var APPS = [
    {
      id: 'hub',
      name: 'Vega Drop SuperHub',
      shortName: 'SuperHub',
      tagline: 'VEGA DROP • SuperHub',
      icon: '💠',
      href: base + 'index.html',
      primary: '#10b981',
      secondary: '#eab308',
      headerBg: 'linear-gradient(135deg, #061812 0%, #0b1f1a 55%, #1a1608 100%)',
      glow: 'rgba(16, 185, 129, 0.32)'
    },
    {
      id: 'customer',
      name: 'VegaMart',
      shortName: 'VegaMart',
      tagline: 'VegaMart • Express Delivery',
      icon: '🛒',
      href: isStoreDomain ? '/' : base + 'customer.html',
      primary: '#10b981',
      secondary: '#06b6d4',
      headerBg: 'linear-gradient(135deg, #042f2e 0%, #064e3b 55%, #083344 100%)',
      glow: 'rgba(6, 182, 212, 0.32)'
    },
    {
      id: 'shop',
      name: 'VegaMerchant',
      shortName: 'VegaMerchant',
      tagline: 'VegaMerchant • Partner Studio',
      icon: '🏪',
      href: base + 'shop.html',
      primary: '#f97316',
      secondary: '#f59e0b',
      headerBg: 'linear-gradient(135deg, #2a1205 0%, #431407 55%, #451a03 100%)',
      glow: 'rgba(249, 115, 22, 0.35)'
    },
    {
      id: 'rider',
      name: 'VegaFleet',
      shortName: 'VegaFleet',
      tagline: 'VegaFleet • Rider Captain',
      icon: '🛵',
      href: base + 'rider.html',
      primary: '#3b82f6',
      secondary: '#14b8a6',
      headerBg: 'linear-gradient(135deg, #09152b 0%, #0f172a 55%, #042f2e 100%)',
      glow: 'rgba(59, 130, 246, 0.35)'
    },
    {
      id: 'admin',
      name: 'VegaCommand',
      shortName: 'VegaCommand',
      tagline: 'VegaCommand • Master Control',
      icon: '⚡',
      href: base + 'admin.html',
      primary: '#6366f1',
      secondary: '#eab308',
      headerBg: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 55%, #064e3b 100%)',
      glow: 'rgba(99, 102, 241, 0.38)'
    },
    {
      id: 'support',
      name: 'VegaCare & Careers',
      shortName: 'VegaCare',
      tagline: 'VegaCare • Help & Hiring',
      icon: '💜',
      href: base + 'support.html',
      primary: '#a855f7',
      secondary: '#f43f5e',
      headerBg: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 55%, #4c0519 100%)',
      glow: 'rgba(168, 85, 247, 0.35)'
    }
  ];

  function detectAppId() {
    if (isStoreDomain || path.indexOf('customer') !== -1) return 'customer';
    if (path.indexOf('shop') !== -1) return 'shop';
    if (path.indexOf('rider') !== -1) return 'rider';
    if (path.indexOf('admin') !== -1) return 'admin';
    if (path.indexOf('support') !== -1 || path.indexOf('hiring') !== -1) return 'support';
    return 'hub';
  }

  var activeId = detectAppId();
  var activeApp = APPS.find(function (a) { return a.id === activeId; }) || APPS[0];

  function injectThemeStyles() {
    if (document.getElementById('vega-app-theme')) return;
    document.documentElement.setAttribute('data-vega-app', activeApp.id);
    var style = document.createElement('style');
    style.id = 'vega-app-theme';
    style.textContent =
      ':root {' +
      '  --vega-app-primary: ' + activeApp.primary + ';' +
      '  --vega-app-secondary: ' + activeApp.secondary + ';' +
      '  --vega-app-glow: ' + activeApp.glow + ';' +
      '  --vega-orange: ' + activeApp.primary + ';' +
      '  --vega-accent: ' + activeApp.secondary + ';' +
      '}' +
      '#vega-unified-switcher {' +
      '  position: sticky; top: 0; z-index: 99999;' +
      '  background: ' + activeApp.headerBg + ';' +
      '  border-bottom: 1px solid rgba(255,255,255,0.14);' +
      '  box-shadow: 0 4px 20px rgba(0,0,0,0.35);' +
      '  padding: 8px 14px;' +
      '  font-family: Inter, system-ui, -apple-system, sans-serif;' +
      '  color: #f8fafc;' +
      '}' +
      '#vega-unified-switcher .vus-inner {' +
      '  max-width: 1280px; margin: 0 auto;' +
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;' +
      '  flex-wrap: wrap;' +
      '}' +
      '#vega-unified-switcher .vus-brand {' +
      '  display: inline-flex; align-items: center; gap: 8px;' +
      '  font-weight: 800; font-size: 13px; letter-spacing: 0.2px;' +
      '  color: #ffffff; text-decoration: none; white-space: nowrap;' +
      '}' +
      '#vega-unified-switcher .vus-badge {' +
      '  background: linear-gradient(135deg, ' + activeApp.primary + ', ' + activeApp.secondary + ');' +
      '  color: #0b0f19; font-weight: 900; font-size: 10px;' +
      '  padding: 2px 8px; border-radius: 999px; text-transform: uppercase;' +
      '}' +
      '#vega-unified-switcher .vus-nav {' +
      '  display: flex; align-items: center; gap: 6px; overflow-x: auto;' +
      '  scrollbar-width: none; -ms-overflow-style: none; max-width: 100%;' +
      '}' +
      '#vega-unified-switcher .vus-nav::-webkit-scrollbar { display: none; }' +
      '#vega-unified-switcher .vus-pill {' +
      '  display: inline-flex; align-items: center; gap: 5px;' +
      '  padding: 5px 10px; border-radius: 999px;' +
      '  font-size: 12px; font-weight: 700; white-space: nowrap;' +
      '  text-decoration: none; color: #cbd5e1;' +
      '  background: rgba(255,255,255,0.06);' +
      '  border: 1px solid rgba(255,255,255,0.1);' +
      '  transition: all 0.2s ease;' +
      '}' +
      '#vega-unified-switcher .vus-pill:hover {' +
      '  color: #ffffff; background: rgba(255,255,255,0.14);' +
      '}' +
      '#vega-unified-switcher .vus-pill.is-active {' +
      '  color: #ffffff;' +
      '  background: linear-gradient(135deg, ' + activeApp.primary + ', ' + activeApp.secondary + ');' +
      '  border-color: transparent;' +
      '  box-shadow: 0 0 14px ' + activeApp.glow + ';' +
      '  text-shadow: 0 1px 2px rgba(0,0,0,0.4);' +
      '}' +
      'body[data-vega-app="' + activeApp.id + '"] header,' +
      'body[data-vega-app="' + activeApp.id + '"] .topbar,' +
      'body[data-vega-app="' + activeApp.id + '"] .navbar {' +
      '  border-bottom-color: ' + activeApp.primary + ' !important;' +
      '}';
    document.head.appendChild(style);
  }

  function applyBranding() {
    document.title = activeApp.tagline + ' | Vega Drop';
    if (document.body) {
      document.body.setAttribute('data-vega-app', activeApp.id);
    }

    if (!document.getElementById('vega-unified-switcher') && document.body) {
      var bar = document.createElement('div');
      bar.id = 'vega-unified-switcher';
      var linksHtml = APPS.map(function (app) {
        var cls = app.id === activeApp.id ? 'vus-pill is-active' : 'vus-pill';
        return '<a class="' + cls + '" href="' + app.href + '">' +
          '<span>' + app.icon + '</span><span>' + app.shortName + '</span></a>';
      }).join('');

      bar.innerHTML =
        '<div class="vus-inner">' +
          '<a class="vus-brand" href="' + activeApp.href + '">' +
            '<span>' + activeApp.icon + '</span>' +
            '<span>' + activeApp.tagline + '</span>' +
            '<span class="vus-badge">' + activeApp.shortName + '</span>' +
          '</a>' +
          '<nav class="vus-nav" aria-label="Vega Drop Ecosystem Switcher">' + linksHtml + '</nav>' +
        '</div>';

      document.body.insertBefore(bar, document.body.firstChild);
    }

    if (activeApp.id !== 'hub') {
      var brandEls = document.querySelectorAll('header h1, header .brand, .topbar .brand, .logo-text, .app-title');
      brandEls.forEach(function (el) {
        if (el.closest && el.closest('#vega-unified-switcher')) return;
        var txt = (el.textContent || '').trim();
        if (/vega\s*drop/i.test(txt) && txt.length < 40) {
          el.textContent = activeApp.icon + ' ' + activeApp.tagline;
        }
      });
    }
  }

  injectThemeStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyBranding);
  } else {
    applyBranding();
  }
})();
