/**
 * VEGA DROP — Maddineni Technologies Private Limited
 * Senior Developer App Design, Settings & Cross-Portal Router (window.VegaSeniorRouter)
 * Zero-dummy, zero-hardcoded-secrets, multi-portal governance.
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
      density: 'UI Density',
      comfortable: 'Comfortable',
      compact: 'Compact',
      voice: 'Voice Readout',
      on: 'On',
      off: 'Off',
      portals: 'Portal Switcher & Policy',
      diagnostics: 'Senior Dev Diagnostics',
      pingRtdb: 'Ping RTDB',
      checkGps: 'Check GPS',
      checkOtp: 'OTP Session',
      resetSw: 'Reset SW & Cache',
      close: 'Close',
      kycReq: 'Mandatory KYC',
      noKyc: 'No KYC (6-digit WhatsApp OTP)',
      adminOtp: 'Admin WhatsApp OTP',
      publicHub: 'Public Hub'
    },
    te: {
      title: 'VEGA DROP సెట్టింగ్‌లు',
      subtitle: BRAND_NAME,
      theme: 'డేలైట్ / డార్క్ మోడ్',
      light: 'డేలైట్',
      dark: 'డార్క్',
      lang: 'భాష',
      density: 'UI డెన్సిటీ',
      comfortable: 'సౌకర్యవంతం',
      compact: 'కాంపాక్ట్',
      voice: 'వాయిస్ రీడౌట్',
      on: 'ఆన్',
      off: 'ఆఫ్',
      portals: 'పోర్టల్ స్విచ్చర్ & నియమాలు',
      diagnostics: 'సీనియర్ డెవ్ డయాగ్నోస్టిక్స్',
      pingRtdb: 'RTDB పింగ్',
      checkGps: 'GPS స్థితి',
      checkOtp: 'OTP సెషన్',
      resetSw: 'SW & క్యాష్ రీసెట్',
      close: 'మూసివేయండి',
      kycReq: 'KYC తప్పనిసరి',
      noKyc: 'KYC లేదు (6-అంకెల WhatsApp OTP)',
      adminOtp: 'అడ్మిన్ WhatsApp OTP',
      publicHub: 'పబ్లిక్ హబ్'
    }
  };

  function t(key) {
    var dict = I18N[state.settings.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function applySettingsToDom() {
    var s = state.settings;
    var root = document.documentElement;
    root.setAttribute('data-theme', s.theme);
    root.setAttribute('data-density', s.density);
    root.setAttribute('data-lang', s.lang);
    root.lang = s.lang;
    if (document.body) {
      document.body.setAttribute('data-theme', s.theme);
      document.body.setAttribute('data-density', s.density);
    }
    window.dispatchEvent(new CustomEvent('vega:settings-changed', { detail: Object.assign({}, s) }));
  }

  function speak(text) {
    if (!state.settings.voiceReadout || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = state.settings.lang === 'te' ? 'te-IN' : 'en-IN';
      window.speechSynthesis.speak(u);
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
      applySettingsToDom();
      renderDrawer();
      if (state.settings.voiceReadout) speak(t('title'));
    },
    speak: speak
  };

  var guard = {
    getConfig: function () {
      var cfg = window.VEGA_CONFIG || {};
      var rtdbUrl = cfg.rtdbUrl || cfg.FIREBASE_RTDB_URL || '';
      return {
        rtdbUrl: rtdbUrl ? String(rtdbUrl).replace(/\/+$/, '') : '',
        razorpayKeyId: cfg.razorpayKeyId || '',
        upiId: cfg.upiId || '',
        configured: Boolean(rtdbUrl)
      };
    },
    isCoreEngineReady: function () {
      return Boolean(window.VegaCoreEngine);
    },
    verifyConfig: function () {
      var cfg = guard.getConfig();
      return {
        ok: cfg.configured && guard.isCoreEngineReady(),
        hasRtdbUrl: Boolean(cfg.rtdbUrl),
        hasRazorpay: Boolean(cfg.razorpayKeyId),
        hasUpi: Boolean(cfg.upiId),
        coreEngineReady: guard.isCoreEngineReady()
      };
    },
    filterPublishedCatalog: function (items) {
      if (!items) return [];
      var list = Array.isArray(items) ? items : Object.keys(items).map(function (k) {
        return Object.assign({ id: k }, items[k]);
      });
      return list.filter(function (item) {
        if (!item || typeof item !== 'object') return false;
        if (item.isDummy || item.dummy) return false;
        return Boolean(item.adminApproved && item.commissionPublished);
      });
    },
    fetchPublishedCatalog: function () {
      var cfg = guard.getConfig();
      if (!cfg.rtdbUrl) {
        return Promise.reject(new Error('VEGA_CONFIG.rtdbUrl / FIREBASE_RTDB_URL is not configured'));
      }
      return window.fetch(cfg.rtdbUrl + '/admin_published_catalog.json')
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          return guard.filterPublishedCatalog(data);
        });
    }
  };

  var router = {
    getCurrentPortal: function () {
      var path = (window.location.pathname || '').split('/').pop() || 'index.html';
      return PORTAL_POLICIES[path] ? path : 'index.html';
    },
    getPolicy: function (portal) {
      var key = portal || router.getCurrentPortal();
      return PORTAL_POLICIES[key] || PORTAL_POLICIES['index.html'];
    },
    setOtpVerified: function (role, verified) {
      var sess = loadSession();
      sess.otp = sess.otp || {};
      sess.otp[role] = { verified: Boolean(verified), ts: Date.now() };
      saveSession(sess);
    },
    setKycCompleted: function (role, completed) {
      var sess = loadSession();
      sess.kyc = sess.kyc || {};
      sess.kyc[role] = { completed: Boolean(completed), ts: Date.now() };
      saveSession(sess);
    },
    checkAccess: function (portal) {
      var target = portal || router.getCurrentPortal();
      var policy = router.getPolicy(target);
      var sess = loadSession();
      var otpOk = !policy.otpRequired || Boolean(sess.otp && sess.otp[policy.role] && sess.otp[policy.role].verified);
      var kycOk = !policy.kycRequired || Boolean(sess.kyc && sess.kyc[policy.role] && sess.kyc[policy.role].completed);
      return {
        portal: target,
        role: policy.role,
        allowed: otpOk && kycOk,
        otpRequired: policy.otpRequired,
        otpType: policy.otpType || null,
        otpVerified: otpOk,
        kycRequired: policy.kycRequired,
        kycCompleted: kycOk
      };
    },
    enforce: function () {
      var status = router.checkAccess();
      document.documentElement.setAttribute('data-vega-portal', status.portal);
      document.documentElement.setAttribute('data-vega-kyc-required', String(status.kycRequired));
      window.dispatchEvent(new CustomEvent('vega:access-checked', { detail: status }));
      return status;
    },
    navigate: function (portal) {
      if (!PORTAL_POLICIES[portal]) return false;
      window.location.href = portal;
      return true;
    }
  };

  var diagnostics = {
    pingRtdb: function () {
      var cfg = guard.getConfig();
      if (!cfg.rtdbUrl) return Promise.resolve({ ok: false, error: 'Missing rtdbUrl in VEGA_CONFIG' });
      var start = Date.now();
      return window.fetch(cfg.rtdbUrl + '/admin_published_catalog.json?shallow=true')
        .then(function (r) {
          return { ok: r.ok, status: r.status, latencyMs: Date.now() - start };
        })
        .catch(function (err) {
          return { ok: false, error: err && err.message ? err.message : 'Network error' };
        });
    },
    checkGps: function () {
      if (!navigator.geolocation) return Promise.resolve({ ok: false, status: 'unsupported' });
      if (navigator.permissions && navigator.permissions.query) {
        return navigator.permissions.query({ name: 'geolocation' })
          .then(function (p) { return { ok: p.state !== 'denied', state: p.state }; })
          .catch(function () { return { ok: true, state: 'available' }; });
      }
      return Promise.resolve({ ok: true, state: 'available' });
    },
    checkOtpSession: function () {
      var access = router.checkAccess();
      return {
        portal: access.portal,
        role: access.role,
        otpRequired: access.otpRequired,
        otpType: access.otpType,
        otpVerified: access.otpVerified,
        kycRequired: access.kycRequired,
        kycCompleted: access.kycCompleted
      };
    },
    resetSwAndCache: function () {
      var tasks = [];
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        tasks.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }));
      }
      if (window.caches && window.caches.keys) {
        tasks.push(window.caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return window.caches.delete(k); }));
        }));
      }
      return Promise.all(tasks).then(function () {
        return { ok: true, message: 'SW & caches cleared' };
      });
    }
  };

  function injectStyles() {
    if (document.getElementById('vega-senior-router-styles')) return;
    var style = document.createElement('style');
    style.id = 'vega-senior-router-styles';
    style.textContent = [
      ':root[data-theme="dark"] { color-scheme: dark; --vega-bg: #0f172a; --vega-surface: #1e293b; --vega-text: #f8fafc; --vega-border: #334155; }',
      ':root[data-theme="light"] { color-scheme: light; --vega-bg: #f8fafc; --vega-surface: #ffffff; --vega-text: #0f172a; --vega-border: #cbd5e1; }',
      ':root[data-density="compact"] body { font-size: 13px; line-height: 1.35; }',
      ':root[data-density="comfortable"] body { font-size: 15px; line-height: 1.5; }',
      '#vega-senior-fab { position: fixed; right: 16px; bottom: 16px; z-index: 99990; width: 44px; height: 44px; border-radius: 999px; border: 1px solid var(--vega-border, #cbd5e1); background: var(--vega-surface, #fff); color: var(--vega-text, #0f172a); box-shadow: 0 4px 14px rgba(0,0,0,0.18); cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; }',
      '#vega-senior-drawer { position: fixed; right: 16px; bottom: 70px; z-index: 99991; width: 320px; max-width: calc(100vw - 32px); max-height: 80vh; overflow-y: auto; border-radius: 12px; border: 1px solid var(--vega-border, #cbd5e1); background: var(--vega-surface, #fff); color: var(--vega-text, #0f172a); box-shadow: 0 12px 32px rgba(0,0,0,0.24); padding: 14px; font-family: system-ui, -apple-system, sans-serif; display: none; }',
      '#vega-senior-drawer.open { display: block; }',
      '.vsr-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0; }',
      '.vsr-btn { padding: 5px 10px; border-radius: 6px; border: 1px solid var(--vega-border, #cbd5e1); background: transparent; color: inherit; cursor: pointer; font-size: 12px; }',
      '.vsr-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }',
      '.vsr-sec { border-top: 1px solid var(--vega-border, #cbd5e1); margin-top: 10px; padding-top: 8px; font-size: 12px; }',
      '.vsr-diag-out { margin-top: 6px; padding: 6px; border-radius: 6px; background: rgba(100,116,139,0.12); font-family: monospace; font-size: 11px; white-space: pre-wrap; word-break: break-word; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function renderDrawer() {
    var drawer = document.getElementById('vega-senior-drawer');
    if (!drawer) return;
    var s = state.settings;
    var portalsHtml = Object.keys(PORTAL_POLICIES).map(function (p) {
      var pol = PORTAL_POLICIES[p];
      var lbl = s.lang === 'te' ? pol.labelTe : pol.labelEn;
      var rule = pol.kycRequired ? t('kycReq') : (pol.otpType === 'admin_whatsapp_otp' ? t('adminOtp') : (pol.otpRequired ? t('noKyc') : t('publicHub')));
      return '<div class="vsr-row"><a href="' + p + '" style="color:inherit;text-decoration:none;font-weight:600;">' + lbl + '</a><span style="opacity:.75;font-size:11px;">' + rule + '</span></div>';
    }).join('');

    drawer.innerHTML = ''
      + '<div class="vsr-row"><div><strong>' + t('title') + '</strong><div style="font-size:10px;opacity:.75;">' + t('subtitle') + '</div></div>'
      + '<button type="button" class="vsr-btn" data-vsr-act="close">' + t('close') + '</button></div>'
      + '<div class="vsr-row"><span>' + t('theme') + '</span><div>'
      + '<button type="button" class="vsr-btn ' + (s.theme === 'light' ? 'active' : '') + '" data-vsr-act="theme-light">' + t('light') + '</button> '
      + '<button type="button" class="vsr-btn ' + (s.theme === 'dark' ? 'active' : '') + '" data-vsr-act="theme-dark">' + t('dark') + '</button>'
      + '</div></div>'
      + '<div class="vsr-row"><span>' + t('lang') + '</span><div>'
      + '<button type="button" class="vsr-btn ' + (s.lang === 'en' ? 'active' : '') + '" data-vsr-act="lang-en">EN</button> '
      + '<button type="button" class="vsr-btn ' + (s.lang === 'te' ? 'active' : '') + '" data-vsr-act="lang-te">తెలుగు</button>'
      + '</div></div>'
      + '<div class="vsr-row"><span>' + t('density') + '</span><div>'
      + '<button type="button" class="vsr-btn ' + (s.density === 'comfortable' ? 'active' : '') + '" data-vsr-act="den-comf">' + t('comfortable') + '</button> '
      + '<button type="button" class="vsr-btn ' + (s.density === 'compact' ? 'active' : '') + '" data-vsr-act="den-comp">' + t('compact') + '</button>'
      + '</div></div>'
      + '<div class="vsr-row"><span>' + t('voice') + '</span><div>'
      + '<button type="button" class="vsr-btn ' + (s.voiceReadout ? 'active' : '') + '" data-vsr-act="voice-on">' + t('on') + '</button> '
      + '<button type="button" class="vsr-btn ' + (!s.voiceReadout ? 'active' : '') + '" data-vsr-act="voice-off">' + t('off') + '</button>'
      + '</div></div>'
      + '<div class="vsr-sec"><strong>' + t('portals') + '</strong>' + portalsHtml + '</div>'
      + '<div class="vsr-sec"><strong>' + t('diagnostics') + '</strong>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">'
      + '<button type="button" class="vsr-btn" data-vsr-act="diag-rtdb">' + t('pingRtdb') + '</button>'
      + '<button type="button" class="vsr-btn" data-vsr-act="diag-gps">' + t('checkGps') + '</button>'
      + '<button type="button" class="vsr-btn" data-vsr-act="diag-otp">' + t('checkOtp') + '</button>'
      + '<button type="button" class="vsr-btn" data-vsr-act="diag-sw">' + t('resetSw') + '</button>'
      + '</div><div id="vsr-diag-out" class="vsr-diag-out">Ready</div></div>';
  }

  function ensureDrawerDom() {
    if (!document.body) return;
    injectStyles();
    if (!document.getElementById('vega-senior-fab')) {
      var fab = document.createElement('button');
      fab.id = 'vega-senior-fab';
      fab.type = 'button';
      fab.title = 'VEGA DROP Settings';
      fab.setAttribute('aria-label', 'VEGA DROP Settings');
      fab.textContent = '⚙';
      fab.addEventListener('click', function () {
        if (state.drawerOpen) closeSettingsDrawer(); else openSettingsDrawer();
      });
      document.body.appendChild(fab);
    }
    if (!document.getElementById('vega-senior-drawer')) {
      var drawer = document.createElement('aside');
      drawer.id = 'vega-senior-drawer';
      drawer.setAttribute('aria-label', 'VEGA DROP Quick Settings');
      drawer.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-vsr-act]') : null;
        if (!btn) return;
        var act = btn.getAttribute('data-vsr-act');
        var out = document.getElementById('vsr-diag-out');
        if (act === 'close') closeSettingsDrawer();
        else if (act === 'theme-light') settings.setTheme('light');
        else if (act === 'theme-dark') settings.setTheme('dark');
        else if (act === 'lang-en') settings.setLang('en');
        else if (act === 'lang-te') settings.setLang('te');
        else if (act === 'den-comf') settings.setDensity('comfortable');
        else if (act === 'den-comp') settings.setDensity('compact');
        else if (act === 'voice-on') settings.setVoiceReadout(true);
        else if (act === 'voice-off') settings.setVoiceReadout(false);
        else if (act === 'diag-rtdb' && out) {
          out.textContent = 'Pinging RTDB...';
          diagnostics.pingRtdb().then(function (r) { out.textContent = JSON.stringify(r); });
        } else if (act === 'diag-gps' && out) {
          diagnostics.checkGps().then(function (r) { out.textContent = JSON.stringify(r); });
        } else if (act === 'diag-otp' && out) {
          out.textContent = JSON.stringify(diagnostics.checkOtpSession());
        } else if (act === 'diag-sw' && out) {
          diagnostics.resetSwAndCache().then(function (r) { out.textContent = JSON.stringify(r); });
        }
      });
      document.body.appendChild(drawer);
      renderDrawer();
    }
  }

  function openSettingsDrawer() {
    ensureDrawerDom();
    state.drawerOpen = true;
    var d = document.getElementById('vega-senior-drawer');
    if (d) d.classList.add('open');
  }

  function closeSettingsDrawer() {
    state.drawerOpen = false;
    var d = document.getElementById('vega-senior-drawer');
    if (d) d.classList.remove('open');
  }

  function init() {
    applySettingsToDom();
    ensureDrawerDom();
    router.enforce();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.VegaSeniorRouter = {
    brand: BRAND_NAME,
    version: '1.0.0',
    settings: settings,
    router: router,
    guard: guard,
    diagnostics: diagnostics,
    openSettingsDrawer: openSettingsDrawer,
    closeSettingsDrawer: closeSettingsDrawer,
    toggleSettingsDrawer: function () {
      if (state.drawerOpen) closeSettingsDrawer(); else openSettingsDrawer();
    }
  };
})(window, document);
