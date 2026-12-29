/**
 * Vega Drop - Shared Sticky Header & Category Tabs
 * Maddineni Technologies | Strictly Vega Drop Branding
 * Preserves existing connections: VegaOTP, detectLocation, VegaSyncBridge, routes
 */
(function (window, document) {
  'use strict';

  var STORAGE_LOC_KEY = 'vega_user_location';
  var STORAGE_CAT_KEY = 'vega_active_category';

  var CATEGORIES = [
    { id: 'all', label: 'అన్నీ (All)' },
    { id: 'budget', label: 'బడ్జెట్ స్టోర్ (Budget)' },
    { id: 'offers', label: 'ఆఫర్లు (Offers)' },
    { id: 'party', label: 'పార్టీ (Party)' },
    { id: 'fast', label: 'ఫాస్ట్ డెలివరీ (Fast)' },
    { id: 'healthy', label: 'హెల్తీ (Healthy)' }
  ];

  function injectStyles() {
    if (document.getElementById('vd-shared-header-styles')) return;
    var style = document.createElement('style');
    style.id = 'vd-shared-header-styles';
    style.textContent = [
      '.vd-sh-wrap {',
      '  position: sticky;',
      '  top: 0;',
      '  z-index: 900;',
      '  background: var(--vd-bg-surface, var(--vd-surface, #ffffff));',
      '  box-shadow: var(--vd-shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.06));',
      '  border-bottom: 1px solid var(--vd-border, #e2e8f0);',
      '  font-family: var(--vd-font-sans, Inter, -apple-system, BlinkMacSystemFont, sans-serif);',
      '}',
      '.vd-sh-top {',
      '  max-width: 1200px;',
      '  margin: 0 auto;',
      '  padding: 10px 14px 8px;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '}',
      '.vd-sh-brand-loc {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '  min-width: 0;',
      '  flex: 1;',
      '}',
      '.vd-sh-logo {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-weight: 800;',
      '  font-size: 15px;',
      '  color: var(--vd-orange-500, var(--vd-primary, #f97316));',
      '  text-decoration: none;',
      '  white-space: nowrap;',
      '}',
      '.vd-sh-loc-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 6px 12px;',
      '  border-radius: var(--vd-radius-full, 9999px);',
      '  border: 1px solid var(--vd-primary-border, rgba(249, 115, 22, 0.3));',
      '  background: var(--vd-primary-soft, rgba(249, 115, 22, 0.12));',
      '  color: var(--vd-text, #0f172a);',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  cursor: pointer;',
      '  max-width: 240px;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.vd-sh-loc-btn:hover {',
      '  border-color: var(--vd-orange-500, var(--vd-primary, #f97316));',
      '}',
      '.vd-sh-meta {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '.vd-sh-search-row {',
      '  max-width: 1200px;',
      '  margin: 0 auto;',
      '  padding: 0 14px 10px;',
      '}',
      '.vd-sh-search-box {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  background: var(--vd-surface-muted, #f1f5f9);',
      '  border: 1px solid var(--vd-border, #e2e8f0);',
      '  border-radius: var(--vd-radius-full, 9999px);',
      '  padding: 6px 12px;',
      '  box-shadow: var(--vd-shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.06));',
      '}',
      '.vd-sh-search-box:focus-within {',
      '  border-color: var(--vd-orange-500, var(--vd-primary, #f97316));',
      '  background: var(--vd-bg-surface, var(--vd-surface, #ffffff));',
      '}',
      '.vd-sh-search-input {',
      '  flex: 1;',
      '  border: none;',
      '  background: transparent;',
      '  outline: none;',
      '  font-size: 14px;',
      '  color: var(--vd-text, #0f172a);',
      '  min-width: 0;',
      '}',
      '.vd-sh-icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 32px;',
      '  height: 32px;',
      '  border-radius: var(--vd-radius-full, 9999px);',
      '  border: none;',
      '  background: var(--vd-bg-surface, var(--vd-surface, #ffffff));',
      '  box-shadow: var(--vd-shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.06));',
      '  cursor: pointer;',
      '  font-size: 15px;',
      '}',
      '.vd-sh-icon-btn:hover {',
      '  background: var(--vd-primary-soft, rgba(249, 115, 22, 0.12));',
      '}',
      '.vd-sh-tabs {',
      '  max-width: 1200px;',
      '  margin: 0 auto;',
      '  padding: 0 14px 10px;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  overflow-x: auto;',
      '  scrollbar-width: none;',
      '}',
      '.vd-sh-tabs::-webkit-scrollbar { display: none; }',
      '.vd-sh-tab {',
      '  flex: 0 0 auto;',
      '  padding: 7px 14px;',
      '  border-radius: var(--vd-radius-full, 9999px);',
      '  border: 1px solid var(--vd-border, #e2e8f0);',
      '  background: var(--vd-bg-surface, var(--vd-surface, #ffffff));',
      '  color: var(--vd-text-secondary, #475569);',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '  transition: all 0.15s ease;',
      '}',
      '.vd-sh-tab.is-active {',
      '  background: var(--vd-orange-500, var(--vd-primary, #f97316));',
      '  border-color: var(--vd-orange-500, var(--vd-primary, #f97316));',
      '  color: var(--vd-text-on-primary, #ffffff);',
      '  box-shadow: var(--vd-shadow-primary, 0 4px 14px rgba(249, 115, 22, 0.28));',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function readSavedLocation() {
    try {
      var raw = localStorage.getItem(STORAGE_LOC_KEY);
      if (!raw) return 'లొకేషన్ ఎంచుకోండి';
      if (raw.charAt(0) === '{') {
        var parsed = JSON.parse(raw);
        return parsed.label || parsed.address || parsed.city || 'లొకేషన్ ఎంచుకోండి';
      }
      return raw;
    } catch (e) {
      return 'లొకేషన్ ఎంచుకోండి';
    }
  }

  function getActiveCategory() {
    try {
      return localStorage.getItem(STORAGE_CAT_KEY) || 'all';
    } catch (e) {
      return 'all';
    }
  }

  function triggerLocationDetect(btnEl) {
    if (typeof window.detectLocation === 'function') {
      try {
        var res = window.detectLocation();
        if (res && typeof res.then === 'function') {
          res.then(function () {
            if (btnEl) btnEl.querySelector('.vd-sh-loc-text').textContent = readSavedLocation();
          });
        }
      } catch (e) {}
    }
    window.dispatchEvent(new CustomEvent('vega:detect-location'));
  }

  function mount(targetSelector, options) {
    injectStyles();
    var opts = options || {};
    var host = typeof targetSelector === 'string'
      ? document.querySelector(targetSelector)
      : targetSelector;
    if (!host) return null;

    var activeCat = opts.activeCategory || getActiveCategory();
    var locLabel = readSavedLocation();

    host.innerHTML = '';
    var header = document.createElement('header');
    header.className = 'vd-sh-wrap';
    header.setAttribute('data-brand', 'Vega Drop - Maddineni Technologies');

    header.innerHTML = [
      '<div class="vd-sh-top">',
      '  <div class="vd-sh-brand-loc">',
      '    <a class="vd-sh-logo" href="customer.html" aria-label="Vega Drop Home">',
      '      <span>⚡ Vega Drop</span>',
      '    </a>',
      '    <button type="button" class="vd-sh-loc-btn" id="vd-sh-loc-btn" title="Detect Location">',
      '      <span>📍</span>',
      '      <span class="vd-sh-loc-text"></span>',
      '      <span>▾</span>',
      '    </button>',
      '  </div>',
      '  <div class="vd-sh-meta">',
      '    <span class="vd-badge">Maddineni Tech</span>',
      '  </div>',
      '</div>',
      '<div class="vd-sh-search-row">',
      '  <div class="vd-sh-search-box">',
      '    <span>🔍</span>',
      '    <input type="search" class="vd-sh-search-input" id="vd-sh-search-input" placeholder="కిరాణా, పండ్లు, ఆఫర్లు వెతకండి..." aria-label="Search Vega Drop">',
      '    <button type="button" class="vd-sh-icon-btn" id="vd-sh-voice-btn" title="Voice Search" aria-label="Voice Search">🎤</button>',
      '    <button type="button" class="vd-sh-icon-btn" id="vd-sh-camera-btn" title="Visual Search" aria-label="Visual Search">📷</button>',
      '  </div>',
      '</div>',
      '<nav class="vd-sh-tabs" id="vd-sh-tabs" aria-label="Product Categories"></nav>'
    ].join('\n');

    host.appendChild(header);

    var locBtn = header.querySelector('#vd-sh-loc-btn');
    locBtn.querySelector('.vd-sh-loc-text').textContent = locLabel;
    locBtn.addEventListener('click', function () {
      triggerLocationDetect(locBtn);
    });

    var searchInput = header.querySelector('#vd-sh-search-input');
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim();
      if (typeof opts.onSearch === 'function') opts.onSearch(q);
      window.dispatchEvent(new CustomEvent('vega:search', { detail: { query: q } }));
    });
    searchInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        var q = searchInput.value.trim();
        if (typeof opts.onSearchSubmit === 'function') opts.onSearchSubmit(q);
        window.dispatchEvent(new CustomEvent('vega:search-submit', { detail: { query: q } }));
      }
    });

    header.querySelector('#vd-sh-voice-btn').addEventListener('click', function () {
      if (window.VegaVoice && typeof window.VegaVoice.start === 'function') {
        window.VegaVoice.start(function (transcript) {
          searchInput.value = transcript || '';
          searchInput.dispatchEvent(new Event('input'));
        });
      }
      window.dispatchEvent(new CustomEvent('vega:voice-search'));
    });

    header.querySelector('#vd-sh-camera-btn').addEventListener('click', function () {
      window.dispatchEvent(new CustomEvent('vega:camera-search'));
    });

    var tabsNav = header.querySelector('#vd-sh-tabs');
    CATEGORIES.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vd-sh-tab' + (cat.id === activeCat ? ' is-active' : '');
      btn.setAttribute('data-category', cat.id);
      btn.textContent = cat.label;
      btn.addEventListener('click', function () {
        setActiveCategory(cat.id, header);
        if (typeof opts.onCategoryChange === 'function') opts.onCategoryChange(cat.id);
        window.dispatchEvent(new CustomEvent('vega:category-change', { detail: { category: cat.id } }));
      });
      tabsNav.appendChild(btn);
    });

    window.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_LOC_KEY && locBtn) {
        locBtn.querySelector('.vd-sh-loc-text').textContent = readSavedLocation();
      }
    });

    return header;
  }

  function setActiveCategory(catId, root) {
    try {
      localStorage.setItem(STORAGE_CAT_KEY, catId);
    } catch (e) {}
    var scope = root || document;
    var tabs = scope.querySelectorAll('.vd-sh-tab');
    for (var i = 0; i < tabs.length; i++) {
      var isMatch = tabs[i].getAttribute('data-category') === catId;
      tabs[i].classList.toggle('is-active', isMatch);
    }
  }

  function autoMount() {
    var autoTarget = document.querySelector('#vega-shared-header, [data-vega-header="auto"]');
    if (autoTarget) {
      mount(autoTarget);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }

  window.VegaSharedHeader = {
    mount: mount,
    setActiveCategory: setActiveCategory,
    getActiveCategory: getActiveCategory,
    refreshLocation: function () {
      var el = document.querySelector('#vd-sh-loc-btn .vd-sh-loc-text');
      if (el) el.textContent = readSavedLocation();
    },
    CATEGORIES: CATEGORIES
  };
})(window, document);
