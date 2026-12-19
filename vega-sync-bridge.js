(function () {
  'use strict';

  var STORAGE_KEY = 'vegadrop_pilot_state_v1';
  var FIREBASE_HOST = 'vega-drop-e5448-default-rtdb.firebaseio.com';
  var FIREBASE_URL = 'https://' + FIREBASE_HOST;
  var PORTALS = ['index.html', 'customer.html', 'shop.html', 'rider.html', 'admin.html', 'support.html'];
  var SYNC_KEYS = ['partnerRequests', 'riderRequests', 'partners', 'riders', 'users', 'catalog', 'orders', 'complaints', 'commissionPct', 'markupPct', 'policies', 'bills', 'ledger', 'auditLog', 'quarantineQueue', 'deliveryPricing'];
  var isApplyingRemote = false;
  var eventSource = null;
  var pollTimer = null;

  function safeParse(raw) {
    try {
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function getLocalState() {
    return safeParse(localStorage.getItem(STORAGE_KEY));
  }

  function syncCommissionFields(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.commissionPct !== undefined && obj.markupPct === undefined) {
      obj.markupPct = obj.commissionPct;
    } else if (obj.markupPct !== undefined && obj.commissionPct === undefined) {
      obj.commissionPct = obj.markupPct;
    } else if (obj.commissionPct !== undefined && obj.markupPct !== undefined && obj.commissionPct !== obj.markupPct) {
      obj.markupPct = obj.commissionPct;
    }
  }

  function normalizeState(state) {
    var next = state && typeof state === 'object' ? Object.assign({}, state) : {};
    next.users = next.users && typeof next.users === 'object' ? next.users : {};
    next.partnerRequests = next.partnerRequests || [];
    next.riderRequests = next.riderRequests || [];
    next.catalog = next.catalog || [];
    next.complaints = next.complaints || [];

    syncCommissionFields(next);
    if (next.settings) syncCommissionFields(next.settings);
    if (next.config) syncCommissionFields(next.config);
    if (Array.isArray(next.catalog)) {
      next.catalog.forEach(function (item) { syncCommissionFields(item); });
    }

    function syncKycFromRequests(reqs) {
      var list = Array.isArray(reqs) ? reqs : Object.values(reqs || {});
      list.forEach(function (req) {
        if (!req || !req.phone) return;
        var phone = String(req.phone).trim();
        if (!next.users[phone]) next.users[phone] = { phone: phone };
        if (req.status || req.kycStatus || req.kyc) {
          var status = req.kyc || req.kycStatus || req.status;
          next.users[phone].kyc = status;
        }
      });
    }

    syncKycFromRequests(next.partnerRequests);
    syncKycFromRequests(next.riderRequests);
    return next;
  }

  function saveLocalState(state, skipRemote) {
    var normalized = normalizeState(state);
    var serialized = JSON.stringify(normalized);
    if (localStorage.getItem(STORAGE_KEY) !== serialized) {
      localStorage.setItem(STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent('vegadrop:state-synced', { detail: normalized }));
    }
    if (!skipRemote && !isApplyingRemote) {
      pushToFirebase(normalized);
    }
    return normalized;
  }

  function mergeStates(localState, remoteState) {
    var merged = Object.assign({}, localState, remoteState);
    SYNC_KEYS.forEach(function (key) {
      if (remoteState && remoteState[key] !== undefined) {
        if (key === 'users' && localState.users && typeof remoteState.users === 'object') {
          merged.users = Object.assign({}, localState.users, remoteState.users);
          Object.keys(merged.users).forEach(function (phone) {
            if (localState.users[phone] && remoteState.users[phone]) {
              merged.users[phone] = Object.assign({}, localState.users[phone], remoteState.users[phone]);
            }
          });
        } else {
          merged[key] = remoteState[key];
        }
      }
    });
    return normalizeState(merged);
  }

  function pushToFirebase(state) {
    var payload = normalizeState(state || getLocalState());
    payload._updatedAt = Date.now();
    return fetch(FIREBASE_URL + '/pilotState.json', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function () {});
  }

  function pullFromFirebase() {
    return fetch(FIREBASE_URL + '/pilotState.json')
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (remote) {
        if (!remote || typeof remote !== 'object') return;
        isApplyingRemote = true;
        var merged = mergeStates(getLocalState(), remote);
        saveLocalState(merged, true);
        isApplyingRemote = false;
      })
      .catch(function () { isApplyingRemote = false; });
  }

  function startRealtimeSync() {
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource(FIREBASE_URL + '/pilotState.json');
        var handleEvent = function (evt) {
          var parsed = safeParse(evt.data);
          var data = parsed && parsed.data !== undefined ? parsed.data : parsed;
          if (!data || typeof data !== 'object') return;
          isApplyingRemote = true;
          var merged = mergeStates(getLocalState(), data);
          saveLocalState(merged, true);
          isApplyingRemote = false;
        };
        eventSource.addEventListener('put', handleEvent);
        eventSource.addEventListener('patch', handleEvent);
      } catch (e) {}
    }
    pullFromFirebase();
    pollTimer = setInterval(pullFromFirebase, 15000);
  }

  function setupCleanTabNavigation() {
    var style = document.createElement('style');
    style.textContent =
      '.vega-tab-hidden{display:none!important;}' +
      '.vega-tab-active{display:block!important;}' +
      'html,body{overflow-x:hidden;}';
    document.head.appendChild(style);

    function switchTab(tabId) {
      if (!tabId) return;
      var panels = document.querySelectorAll('[data-tab-panel], [role="tabpanel"], .tab-panel, .tab-content');
      var buttons = document.querySelectorAll('[data-tab], [role="tab"], .tab-btn, .nav-tab');
      panels.forEach(function (panel) {
        var id = panel.getAttribute('data-tab-panel') || panel.id;
        var match = id === tabId;
        panel.classList.toggle('vega-tab-hidden', !match);
        panel.classList.toggle('vega-tab-active', match);
        panel.hidden = !match;
      });
      buttons.forEach(function (btn) {
        var target = btn.getAttribute('data-tab') || btn.getAttribute('aria-controls');
        var active = target === tabId;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      try {
        sessionStorage.setItem('vega_active_tab_' + location.pathname, tabId);
      } catch (e) {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tab], [role="tab"], .tab-btn, .nav-tab');
      if (!btn) return;
      var tabId = btn.getAttribute('data-tab') || btn.getAttribute('aria-controls');
      if (tabId) switchTab(tabId);
    });

    var savedTab = null;
    try {
      savedTab = sessionStorage.getItem('vega_active_tab_' + location.pathname);
    } catch (e) {}
    if (savedTab) switchTab(savedTab);

    return switchTab;
  }

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY && e.newValue) {
      var next = normalizeState(safeParse(e.newValue));
      window.dispatchEvent(new CustomEvent('vegadrop:state-synced', { detail: next }));
    }
  });

  var rawSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function (key, value) {
    rawSetItem(key, value);
    if (key === STORAGE_KEY && !isApplyingRemote) {
      var normalized = normalizeState(safeParse(value));
      rawSetItem(key, JSON.stringify(normalized));
      pushToFirebase(normalized);
    }
  };

  var switchTabFn = null;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      switchTabFn = setupCleanTabNavigation();
      startRealtimeSync();
    });
  } else {
    switchTabFn = setupCleanTabNavigation();
    startRealtimeSync();
  }

  window.VegaSyncBridge = {
    STORAGE_KEY: STORAGE_KEY,
    FIREBASE_URL: FIREBASE_URL,
    PORTALS: PORTALS,
    getState: getLocalState,
    saveState: saveLocalState,
    normalizeState: normalizeState,
    pushToFirebase: pushToFirebase,
    pullFromFirebase: pullFromFirebase,
    switchTab: function (tabId) { if (switchTabFn) switchTabFn(tabId); }
  };
})();
