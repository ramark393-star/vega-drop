/**
 * VEGA DROP — Maddineni Technologies Private Limited
 * Senior Developer App Design, Settings, Self-Healing & AI Auto-Correction Router
 * (window.VegaSeniorRouter)
 * Zero-dummy, zero-hardcoded-secrets, multi-portal governance across all 8 portals.
 */
(function (window, document) {
  'use strict';

  var BRAND_NAME = 'VEGA DROP — Maddineni Technologies Private Limited';
  var SETTINGS_KEY = 'vega_senior_settings_v1';
  var SESSION_KEY = 'vega_senior_session_v1';

  var PORTAL_POLICIES = {
    'index.html': { role: 'public', kycRequired: false, otpRequired: false, labelEn: 'Ecosystem Hub', labelTe: 'పోర్టల్ హబ్' },
    'customer.html': { role: 'customer', kycRequired: false, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Customer Portal', labelTe: 'కస్టమర్ పోర్టల్' },
    'shop.html': { role: 'shop', kycRequired: true, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Shop Partner', labelTe: 'షాప్ పార్ట్‌నర్' },
    'rider.html': { role: 'rider', kycRequired: true, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Delivery Rider', labelTe: 'డెలివరీ రైడర్' },
    'hiring.html': { role: 'hiring', kycRequired: true, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Hiring & Onboarding', labelTe: 'హైరింగ్ & ఆన్‌బోర్డింగ్' },
    'support.html': { role: 'support', kycRequired: true, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Support Desk', labelTe: 'సపోర్ట్ డెస్క్' },
    'vendor.html': { role: 'vendor', kycRequired: true, otpRequired: true, otpType: 'whatsapp_6digit', labelEn: 'Vendor Portal', labelTe: 'వెండర్ పోర్టల్' },
    'admin.html': { role: 'admin', kycRequired: false, otpRequired: true, otpType: 'admin_whatsapp_otp', labelEn: 'Admin Control', labelTe: 'అడ్మిన్ కంట్రోల్' }
  };

  var DEFAULT_SETTINGS = {
    theme: 'light',
    lang: 'en',
    density: 'comfortable',
    voiceReadout: false
  };

  var healedScripts = {};
  var healthLogCount = 0;
  var MAX_HEALTH_LOGS = 25;

  function safeParse(str, fallback) {
    try { return str ? JSON.parse(str) : fallback; } catch (e) { return fallback; }
  }

  function loadSettings() {
    var saved = safeParse(window.localStorage.getItem(SETTINGS_KEY), {});
    return {
      theme: saved.theme === 'dark' ? 'dark' : 'light',
      lang: saved.lang === 'te' ? 'te' : 'en',
      density: saved.density === 'compact' ? 'compact' : 'comfortable',
      voiceReadout: Boolean(saved.voiceReadout)
    };
  }

  function saveSettings(s) {
    try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function loadSession() {
    return safeParse(window.localStorage.getItem(SESSION_KEY), { otp: {}, kyc: {} });
  }

  function saveSession(sess) {
    try { window.localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
  }

  var state = {
    settings: loadSettings(),
    drawerOpen: false
  };

  var I18N = {
    en: {
      title: 'VEGA DROP Settings',
      subtitle: BRAND_NAME,
      theme: 'Daylight / Dark Mode',
      light: 'Daylight',
      dark: 'Dark',
      lang: 'Language',
      density: 'Layout Density',
      comfortable: 'Comfortable',
      compact: 'Compact',
      voice: 'Voice Readout',
      on: 'Enabled',
      off: 'Disabled',
      diagnostics: 'Self-Healing & Diagnostics',
      healNow: 'Run Auto-Heal',
      close: 'Close'
    },
    te: {
      title: 'VEGA DROP సెట్టింగ్‌లు',
      subtitle: BRAND_NAME,
      theme: 'డేలైట్ / డార్క్ మోడ్',
      light: 'డేలైట్',
      dark: 'డార్క్',
      lang: 'భాష',
      density: 'లేఅవుట్ సాంద్రత',
      comfortable: 'సౌకర్యవంతం',
      compact: 'కాంపాక్ట్',
      voice: 'వాయిస్ రీడౌట్',
      on: 'ఆన్',
      off: 'ఆఫ్',
      diagnostics: 'సెల్ఫ్-హీలింగ్ & డయాగ్నోస్టిక్స్',
      healNow: 'ఆటో-హీల్ రన్ చేయండి',
      close: 'మూసివేయండి'
    }
  };

  function t(key) {
    var dict = I18N[state.settings.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function applySettingsToDom() {
    var root = document.documentElement;
    if (!root) return;
    root.setAttribute('data-vega-theme', state.settings.theme);
    root.setAttribute('data-vega-lang', state.settings.lang);
    root.setAttribute('data-vega-density', state.settings.density);
    if (state.settings.theme === 'dark') {
      root.classList.add('vega-dark');
    } else {
      root.classList.remove('vega-dark');
    }
  }

  function speak(text) {
    if (!state.settings.voiceReadout || !text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var utter = new window.SpeechSynthesisUtterance(String(text));
      utter.lang = state.settings.lang === 'te' ? 'te-IN' : 'en-IN';
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  var settings = {
    get: function () { return Object.assign({}, state.settings); },
    setTheme: function (theme) {
      state.settings.theme = theme === 'dark' ? 'dark' : 'light';
      saveSettings(state.settings);
      applySettingsToDom();
      renderDrawer();
    },
    toggleTheme: function () {
      settings.setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
    },
    setLang: function (lang) {
      state.settings.lang = lang === 'te' ? 'te' : 'en';
      saveSettings(state.settings);
      applySettingsToDom();
      renderDrawer();
    },
    setDensity: function (density) {
      state.settings.density = density === 'compact' ? 'compact' : 'comfortable';
      saveSettings(state.settings);
      applySettingsToDom();
      renderDrawer();
    },
    setVoiceReadout: function (enabled) {
      state.settings.voiceReadout = Boolean(enabled);
      saveSettings(state.settings);
      renderDrawer();
    }
  };

  function normalizeRtdbUrl(url) {
    if (!url || typeof url !== 'string') return '';
    return url.trim().replace(/\/+$/, '');
  }

  function getConfig() {
    var cfg = window.VEGA_CONFIG || {};
    var rawUrl = cfg.rtdbUrl || window.FIREBASE_RTDB_URL || '';
    var cleanUrl = normalizeRtdbUrl(rawUrl);
    if (cleanUrl) {
      if (window.VEGA_CONFIG && window.VEGA_CONFIG.rtdbUrl !== cleanUrl) {
        window.VEGA_CONFIG.rtdbUrl = cleanUrl;
      }
      if (window.FIREBASE_RTDB_URL && window.FIREBASE_RTDB_URL !== cleanUrl) {
        window.FIREBASE_RTDB_URL = cleanUrl;
      }
    }
    return {
      rtdbUrl: cleanUrl,
      raw: cfg
    };
  }

  function isCoreEngineReady() {
    return Boolean(window.VegaCoreEngine);
  }

  function verifyConfig() {
    var cfg = getConfig();
    return {
      brand: BRAND_NAME,
      hasConfig: Boolean(window.VEGA_CONFIG),
      hasRtdbUrl: Boolean(cfg.rtdbUrl),
      rtdbUrlNormalized: cfg.rtdbUrl,
      hasCoreEngine: isCoreEngineReady(),
      hasOtp: Boolean(window.VegaOTP)
    };
  }

  function filterPublishedCatalog(items) {
    if (!Array.isArray(items)) return [];
    return items.filter(function (item) {
      return Boolean(item && item.approved === true && item.published === true);
    });
  }

  function fetchPublishedCatalog() {
    var cfg = getConfig();
    if (!cfg.rtdbUrl || typeof window.fetch !== 'function') {
      return Promise.resolve([]);
    }
    return window.fetch(cfg.rtdbUrl + '/shops.json')
      .then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (data) {
        if (!data || typeof data !== 'object') return [];
        var list = Object.keys(data).map(function (k) {
          var row = data[k] || {};
          row.id = row.id || k;
          return row;
        });
        return filterPublishedCatalog(list);
      })
      .catch(function () { return []; });
  }

  function getCurrentPortal() {
    var path = (window.location && window.location.pathname) ? window.location.pathname : '';
    var file = path.split('/').pop() || 'index.html';
    if (!PORTAL_POLICIES[file]) file = 'index.html';
    return file;
  }

  function getPolicy(portalName) {
    return PORTAL_POLICIES[portalName || getCurrentPortal()] || PORTAL_POLICIES['index.html'];
  }

  function setOtpVerified(role, verified) {
    var sess = loadSession();
    sess.otp = sess.otp || {};
    sess.otp[role] = Boolean(verified);
    saveSession(sess);
  }

  function setKycCompleted(role, completed) {
    var sess = loadSession();
    sess.kyc = sess.kyc || {};
    sess.kyc[role] = Boolean(completed);
    saveSession(sess);
  }

  function checkAccess(portalName) {
    var target = portalName || getCurrentPortal();
    var policy = getPolicy(target);
    var sess = loadSession();
    var otpOk = !policy.otpRequired || Boolean(sess.otp && sess.otp[policy.role]);
    var kycOk = !policy.kycRequired || Boolean(sess.kyc && sess.kyc[policy.role]);
    return {
      portal: target,
      policy: policy,
      otpOk: otpOk,
      kycOk: kycOk,
      allowed: otpOk && kycOk
    };
  }

  function lockPortalAccess(reason) {
    if (!document.body) return;
    document.documentElement.setAttribute('data-vega-access-locked', reason || 'unauthorized');
    var gate = document.getElementById('vega-portal-lock-overlay');
    if (gate) return;
    var policy = getPolicy();
    var overlay = document.createElement('div');
    overlay.id = 'vega-portal-lock-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(10,14,23,0.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif;';
    overlay.innerHTML =
      '<div style="max-width:420px;background:#161b22;border:1px solid #30363d;border-radius:14px;padding:24px;">' +
      '<h2 style="margin:0 0 8px;font-size:18px;">' + BRAND_NAME + '</h2>' +
      '<p style="margin:0 0 16px;font-size:14px;color:#c9d1d9;">' +
      (policy.role === 'admin'
        ? 'Admin OTP verification is required to access ' + policy.labelEn + '.'
        : (policy.kycRequired
            ? 'Mandatory KYC & OTP verification required for ' + policy.labelEn + '.'
            : 'OTP verification required for ' + policy.labelEn + '.')) +
      '</p>' +
      '<a href="index.html" style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:10px 18px;border-radius:8px;background:#2ea043;color:#fff;text-decoration:none;font-weight:600;">Return to Hub</a>' +
      '</div>';
    document.body.appendChild(overlay);
  }

  var guard = {
    setOtpVerified: setOtpVerified,
    setKycCompleted: setKycCompleted,
    checkAccess: checkAccess,
    enforce: function () {
      var status = checkAccess();
      var portal = status.portal;
      if (portal === 'customer.html' && status.policy.kycRequired) {
        status.policy.kycRequired = false;
      }
      if (!status.allowed && portal !== 'index.html') {
        var authEl = document.getElementById('sec-auth') || document.querySelector('[data-vega-auth], .vega-otp-banner');
        if (!authEl) {
          lockPortalAccess(!status.otpOk ? 'otp_required' : 'kyc_required');
        }
      }
      return status;
    }
  };

  var router = {
    policies: PORTAL_POLICIES,
    getCurrentPortal: getCurrentPortal,
    getPolicy: getPolicy,
    navigate: function (portalName) {
      var target = PORTAL_POLICIES[portalName] ? portalName : 'index.html';
      window.location.href = target;
    }
  };

  function logHealthTelemetry(eventType, details) {
    if (healthLogCount >= MAX_HEALTH_LOGS) return;
    var cfg = getConfig();
    if (!cfg.rtdbUrl || typeof window.fetch !== 'function') return;
    healthLogCount += 1;
    try {
      window.fetch(cfg.rtdbUrl + '/system_health_logs.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: BRAND_NAME,
          portal: getCurrentPortal(),
          type: eventType,
          details: String(details || '').slice(0, 500),
          ts: Date.now()
        })
      }).catch(function () {});
    } catch (e) {}
  }

  function injectFallbackScriptOnce(key, src) {
    if (healedScripts[key] || !document.head) return false;
    healedScripts[key] = true;
    var existing = document.querySelector('script[data-vega-heal="' + key + '"], script[src*="' + src + '"]');
    if (existing) return false;
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.setAttribute('data-vega-heal', key);
    s.onerror = function () {
      logHealthTelemetry('script_heal_failed', src);
    };
    document.head.appendChild(s);
    logHealthTelemetry('script_healed', src);
    return true;
  }

  function healScriptsAndConfig() {
    var actions = [];
    getConfig();
    if (!window.VEGA_CONFIG) {
      if (injectFallbackScriptOnce('config', 'config.js')) actions.push('reinjected:config.js');
    }
    if (!window.VegaCoreEngine) {
      if (injectFallbackScriptOnce('core', 'core/vega-core-engine.js')) actions.push('reinjected:core/vega-core-engine.js');
    }
    if (!window.VegaOTP) {
      if (injectFallbackScriptOnce('otp', 'core/vega-otp.js')) actions.push('reinjected:core/vega-otp.js');
    }
    return actions;
  }

  function deduplicateAuthBanners() {
    var secAuth = document.getElementById('sec-auth');
    var extBanners = document.querySelectorAll('#vega-otp-banner, .vega-otp-banner, [data-vega-otp-banner]');
    if (!secAuth || !extBanners.length) return 0;
    var hidden = 0;
    for (var i = 0; i < extBanners.length; i++) {
      var el = extBanners[i];
      if (el && el !== secAuth && !secAuth.contains(el)) {
        el.style.display = 'none';
        el.setAttribute('data-vega-merged', 'true');
        hidden += 1;
      }
    }
    return hidden;
  }

  function stripDummyAndUnapprovedShops() {
    var portal = getCurrentPortal();
    if (portal !== 'customer.html' && portal !== 'index.html') return 0;
    var cards = document.querySelectorAll('[data-shop-card], .shop-card, .vega-shop-card');
    var removed = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var approvedAttr = card.getAttribute('data-approved');
      var publishedAttr = card.getAttribute('data-published');
      var isDummy = card.getAttribute('data-dummy') === 'true' || /\b(dummy|sample\s+shop|test\s+shop)\b/i.test(card.textContent || '');
      var explicitlyUnapproved = (approvedAttr !== null && approvedAttr !== 'true') || (publishedAttr !== null && publishedAttr !== 'true');
      if (isDummy || explicitlyUnapproved) {
        card.style.display = 'none';
        card.setAttribute('data-vega-stripped', 'true');
        removed += 1;
      }
    }
    return removed;
  }

  var FALLBACK_IMG_SVG = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120"><rect width="160" height="120" fill="#1f2937"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="12">VEGA DROP</text></svg>'
  );

  function fixBrokenImages() {
    var imgs = document.querySelectorAll('img');
    var fixed = 0;
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (!img.getAttribute('data-vega-img-bound')) {
          img.setAttribute('data-vega-img-bound', 'true');
          img.addEventListener('error', function () {
            if (img.src !== FALLBACK_IMG_SVG) {
              img.src = FALLBACK_IMG_SVG;
            }
          });
        }
        if (img.complete && img.naturalWidth === 0 && img.src !== FALLBACK_IMG_SVG) {
          img.src = FALLBACK_IMG_SVG;
          fixed += 1;
        }
      })(imgs[i]);
    }
    return fixed;
  }

  var ZONE_CORRECTIONS = [
    { pattern: /\b(benz\s*circl?e?|benj\s*circle|benze?\s*circle|బెంజ్\s*సర్కిల్)\b/gi, value: 'Benz Circle' },
    { pattern: /\b(patamata|patamatta|pathamata|పటమట)\b/gi, value: 'Patamata' },
    { pattern: /\b(poranki|porankee|poranky|పోరంకి)\b/gi, value: 'Poranki' },
    { pattern: /\b(kanuru|kanooru|kanoor|కానూరు)\b/gi, value: 'Kanuru' },
    { pattern: /\b(auto\s*nagar|autonagar|atto\s*nagar|ఆటో\s*నగర్)\b/gi, value: 'Auto Nagar' },
    { pattern: /\b(gunadala|gunadalla|gunadola|గుణదల)\b/gi, value: 'Gunadala' }
  ];

  var SERVICE_CORRECTIONS = [
    { pattern: /\b(byke|bik|baik|బైక్)\b/gi, value: 'Bike' },
    { pattern: /\b(aato|otto|awto|ఆటో)\b/gi, value: 'Auto' },
    { pattern: /\b(kabb?|caab|క్యాబ్)\b/gi, value: 'Cab' },
    { pattern: /\b(parsal|parsel|parcal|పార్సెల్)\b/gi, value: 'Parcel' },
    { pattern: /\b(shaap|shoop|sop|షాప్)\b/gi, value: 'Shop' }
  ];

  function aiCorrectQuery(input) {
    if (input === null || input === undefined) return '';
    var text = String(input).trim().replace(/\s+/g, ' ');
    if (!text) return '';
    var i;
    for (i = 0; i < ZONE_CORRECTIONS.length; i++) {
      text = text.replace(ZONE_CORRECTIONS[i].pattern, ZONE_CORRECTIONS[i].value);
    }
    for (i = 0; i < SERVICE_CORRECTIONS.length; i++) {
      text = text.replace(SERVICE_CORRECTIONS[i].pattern, SERVICE_CORRECTIONS[i].value);
    }
    return text;
  }

  function hookCoreEngineQueries() {
    if (!window.VegaCoreEngine || window.VegaCoreEngine.__vegaAiHooked) return;
    window.VegaCoreEngine.__vegaAiHooked = true;
    ['search', 'handleQuery', 'processVoiceQuery'].forEach(function (fnName) {
      if (typeof window.VegaCoreEngine[fnName] === 'function') {
        var orig = window.VegaCoreEngine[fnName];
        window.VegaCoreEngine[fnName] = function (query) {
          var corrected = typeof query === 'string' ? aiCorrectQuery(query) : query;
          var args = Array.prototype.slice.call(arguments);
          args[0] = corrected;
          return orig.apply(window.VegaCoreEngine, args);
        };
      }
    });
  }

  function attachGlobalErrorGuards() {
    if (window.__vegaErrorGuardsBound) return;
    window.__vegaErrorGuardsBound = true;
    window.addEventListener('error', function (ev) {
      var msg = (ev && ev.message) || 'Unknown runtime error';
      logHealthTelemetry('window_onerror', msg);
    });
    window.addEventListener('unhandledrejection', function (ev) {
      var reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : 'Unhandled promise rejection';
      logHealthTelemetry('unhandled_rejection', reason);
      if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    });
  }

  function runAutoHeal() {
    var scriptActions = healScriptsAndConfig();
    var mergedBanners = deduplicateAuthBanners();
    var strippedShops = stripDummyAndUnapprovedShops();
    var fixedImgs = fixBrokenImages();
    hookCoreEngineQueries();
    var access = guard.enforce();
    return {
      brand: BRAND_NAME,
      portal: getCurrentPortal(),
      scriptActions: scriptActions,
      mergedBanners: mergedBanners,
      strippedShops: strippedShops,
      fixedImages: fixedImgs,
      accessAllowed: access.allowed,
      config: verifyConfig()
    };
  }

  var autoHeal = {
    run: runAutoHeal,
    healScriptsAndConfig: healScriptsAndConfig,
    deduplicateAuthBanners: deduplicateAuthBanners,
    stripDummyAndUnapprovedShops: stripDummyAndUnapprovedShops,
    fixBrokenImages: fixBrokenImages,
    aiCorrectQuery: aiCorrectQuery,
    normalizeRtdbUrl: normalizeRtdbUrl
  };

  var diagnostics = {
    verifyConfig: verifyConfig,
    filterPublishedCatalog: filterPublishedCatalog,
    fetchPublishedCatalog: fetchPublishedCatalog,
    pingRtdb: function () {
      var cfg = getConfig();
      if (!cfg.rtdbUrl || typeof window.fetch !== 'function') {
        return Promise.resolve({ ok: false, reason: 'rtdb_not_configured' });
      }
      return window.fetch(cfg.rtdbUrl + '/.json?shallow=true')
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function (e) { return { ok: false, reason: String(e) }; });
    },
    checkOtpSession: function () {
      return loadSession();
    },
    resetSwAndCache: function () {
      if (window.navigator && window.navigator.serviceWorker && window.navigator.serviceWorker.getRegistrations) {
        return window.navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        });
      }
      return Promise.resolve([]);
    }
  };

  function injectStyles() {
    if (document.getElementById('vega-senior-router-styles') || !document.head) return;
    var style = document.createElement('style');
    style.id = 'vega-senior-router-styles';
    style.textContent =
      'button, a[role="button"], .vega-tab, [role="tab"] { min-height: 44px; min-width: 44px; }' +
      '@media (max-width: 768px) {' +
      '  .vega-tabs, [role="tablist"], nav .tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; white-space: nowrap; -webkit-overflow-scrolling: touch; }' +
      '  .vega-tabs > *, [role="tablist"] > * { flex: 0 0 auto; white-space: nowrap; min-height: 44px; }' +
      '}' +
      '#vega-senior-drawer { position: fixed; top: 0; right: 0; width: 320px; max-width: 92vw; height: 100vh; z-index: 99999; background: #111827; color: #f9fafb; box-shadow: -4px 0 24px rgba(0,0,0,0.45); padding: 20px; font-family: system-ui, sans-serif; display: none; overflow-y: auto; }' +
      '#vega-senior-drawer.open { display: block; }' +
      '#vega-senior-drawer button { min-height: 44px; min-width: 44px; border-radius: 8px; border: 1px solid #374151; background: #1f2937; color: #f9fafb; padding: 8px 12px; cursor: pointer; margin: 4px 4px 4px 0; }';
    document.head.appendChild(style);
  }

  function ensureDrawerDom() {
    var el = document.getElementById('vega-senior-drawer');
    if (el || !document.body) return el;
    el = document.createElement('aside');
    el.id = 'vega-senior-drawer';
    el.setAttribute('aria-label', 'VEGA DROP Settings');
    document.body.appendChild(el);
    return el;
  }

  function renderDrawer() {
    var el = ensureDrawerDom();
    if (!el) return;
    el.className = state.drawerOpen ? 'open' : '';
    if (!state.drawerOpen) return;
    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '  <div><strong style="font-size:16px;">' + t('title') + '</strong><div style="font-size:11px;color:#9ca3af;">' + t('subtitle') + '</div></div>' +
      '  <button type="button" id="vega-drawer-close">' + t('close') + '</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><div>' + t('theme') + '</div>' +
      '  <button type="button" id="vega-btn-light">' + t('light') + '</button>' +
      '  <button type="button" id="vega-btn-dark">' + t('dark') + '</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><div>' + t('lang') + '</div>' +
      '  <button type="button" id="vega-btn-en">English</button>' +
      '  <button type="button" id="vega-btn-te">తెలుగు</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><div>' + t('density') + '</div>' +
      '  <button type="button" id="vega-btn-comf">' + t('comfortable') + '</button>' +
      '  <button type="button" id="vega-btn-comp">' + t('compact') + '</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><div>' + t('voice') + '</div>' +
      '  <button type="button" id="vega-btn-voice">' + (state.settings.voiceReadout ? t('on') : t('off')) + '</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><div>' + t('diagnostics') + '</div>' +
      '  <button type="button" id="vega-btn-heal">' + t('healNow') + '</button>' +
      '</div>';

    var bind = function (id, fn) {
      var b = document.getElementById(id);
      if (b) b.onclick = fn;
    };
    bind('vega-drawer-close', closeSettingsDrawer);
    bind('vega-btn-light', function () { settings.setTheme('light'); });
    bind('vega-btn-dark', function () { settings.setTheme('dark'); });
    bind('vega-btn-en', function () { settings.setLang('en'); });
    bind('vega-btn-te', function () { settings.setLang('te'); });
    bind('vega-btn-comf', function () { settings.setDensity('comfortable'); });
    bind('vega-btn-comp', function () { settings.setDensity('compact'); });
    bind('vega-btn-voice', function () { settings.setVoiceReadout(!state.settings.voiceReadout); });
    bind('vega-btn-heal', function () { runAutoHeal(); });
  }

  function openSettingsDrawer() {
    state.drawerOpen = true;
    renderDrawer();
    speak(t('title'));
  }

  function closeSettingsDrawer() {
    state.drawerOpen = false;
    renderDrawer();
  }

  function init() {
    applySettingsToDom();
    injectStyles();
    attachGlobalErrorGuards();
    runAutoHeal();
  }

  window.VegaSeniorRouter = {
    brand: BRAND_NAME,
    version: '2.0.0',
    settings: settings,
    router: router,
    guard: guard,
    diagnostics: diagnostics,
    autoHeal: autoHeal,
    aiCorrectQuery: aiCorrectQuery,
    openSettingsDrawer: openSettingsDrawer,
    closeSettingsDrawer: closeSettingsDrawer,
    toggleSettingsDrawer: function () {
      if (state.drawerOpen) closeSettingsDrawer(); else openSettingsDrawer();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
