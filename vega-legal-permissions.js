/**
 * Vega Drop - Google Play Store Prominent Disclosure & Legal Permissions
 * (vega-legal-permissions.js)
 * Displays clear, prominent in-app disclosures before requesting sensitive
 * permissions (Location, Camera, Notifications) and persists consent safely.
 */
(function (global) {
  'use strict';

  var CONSENT_KEY = 'legal_permission_consents';

  var DISCLOSURES = {
    location: {
      title: 'Location Access Disclosure',
      body: 'Vega Drop collects location data to enable nearby shop discovery, accurate pickup/drop-off navigation, and live delivery tracking even when the app is in use for active orders.',
      acceptLabel: 'Allow Location',
      declineLabel: 'Not Now'
    },
    camera: {
      title: 'Camera Access Disclosure',
      body: 'Vega Drop uses your camera to scan QR codes, verify delivery packages, and upload KYC or shop product photos when requested by you.',
      acceptLabel: 'Allow Camera',
      declineLabel: 'Not Now'
    },
    notifications: {
      title: 'Notification Permission',
      body: 'Vega Drop sends real-time order status updates, rider arrival alerts, and important account notifications.',
      acceptLabel: 'Allow Notifications',
      declineLabel: 'Not Now'
    }
  };

  function getConsents() {
    if (global.VegaLocker && typeof global.VegaLocker.getJSON === 'function') {
      return global.VegaLocker.getJSON(CONSENT_KEY, {});
    }
    try {
      var raw = global.localStorage.getItem('vega_locker_' + CONSENT_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveConsent(type, granted) {
    var consents = getConsents();
    consents[type] = {
      granted: Boolean(granted),
      updatedAt: new Date().toISOString()
    };
    if (global.VegaLocker && typeof global.VegaLocker.setJSON === 'function') {
      global.VegaLocker.setJSON(CONSENT_KEY, consents);
    } else {
      try {
        global.localStorage.setItem('vega_locker_' + CONSENT_KEY, JSON.stringify(consents));
      } catch (e) {
        // Ignore storage errors
      }
    }
  }

  function showDisclosure(type, onAccept, onDecline) {
    var info = DISCLOSURES[type] || {
      title: 'Permission Disclosure',
      body: 'Vega Drop requests this permission strictly to provide core app functionality.',
      acceptLabel: 'Continue',
      declineLabel: 'Cancel'
    };

    var existing = document.getElementById('vega-prominent-disclosure-modal');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    var overlay = document.createElement('div');
    overlay.id = 'vega-prominent-disclosure-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';

    var card = document.createElement('div');
    card.style.cssText = 'background:#ffffff;color:#111827;max-width:420px;width:100%;border-radius:14px;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.3);';

    var h = document.createElement('h3');
    h.textContent = info.title;
    h.style.cssText = 'margin:0 0 10px;font-size:18px;font-weight:700;';

    var p = document.createElement('p');
    p.textContent = info.body;
    p.style.cssText = 'margin:0 0 18px;font-size:14px;line-height:1.5;color:#374151;';

    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';

    var declineBtn = document.createElement('button');
    declineBtn.type = 'button';
    declineBtn.textContent = info.declineLabel;
    declineBtn.style.cssText = 'padding:9px 14px;border-radius:8px;border:1px solid #d1d5db;background:#ffffff;color:#374151;font-weight:600;cursor:pointer;';

    var acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.textContent = info.acceptLabel;
    acceptBtn.style.cssText = 'padding:9px 16px;border-radius:8px;border:none;background:#16a34a;color:#ffffff;font-weight:600;cursor:pointer;';

    function cleanup() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }

    declineBtn.onclick = function () {
      saveConsent(type, false);
      cleanup();
      if (typeof onDecline === 'function') onDecline();
    };

    acceptBtn.onclick = function () {
      saveConsent(type, true);
      cleanup();
      if (typeof onAccept === 'function') onAccept();
    };

    actions.appendChild(declineBtn);
    actions.appendChild(acceptBtn);
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  var VegaLegalPermissions = {
    version: '1.0.0',

    hasConsent: function (type) {
      var consents = getConsents();
      return Boolean(consents[type] && consents[type].granted);
    },

    showDisclosure: showDisclosure,

    requestLocation: function (onSuccess, onError) {
      var runGeo = function () {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(onSuccess || function () {}, onError || function () {});
        } else if (typeof onError === 'function') {
          onError(new Error('Geolocation not supported'));
        }
      };
      if (this.hasConsent('location')) {
        runGeo();
      } else {
        showDisclosure('location', runGeo, function () {
          if (typeof onError === 'function') onError(new Error('User declined location disclosure'));
        });
      }
    },

    requestCamera: function (onSuccess, onError) {
      var runCam = function () {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices.getUserMedia({ video: true }).then(onSuccess || function () {}, onError || function () {});
        } else if (typeof onError === 'function') {
          onError(new Error('Camera API not supported'));
        }
      };
      if (this.hasConsent('camera')) {
        runCam();
      } else {
        showDisclosure('camera', runCam, function () {
          if (typeof onError === 'function') onError(new Error('User declined camera disclosure'));
        });
      }
    },

    requestNotifications: function (onResult) {
      var runNotif = function () {
        if ('Notification' in global && typeof Notification.requestPermission === 'function') {
          Notification.requestPermission().then(onResult || function () {});
        } else if (typeof onResult === 'function') {
          onResult('unsupported');
        }
      };
      if (this.hasConsent('notifications')) {
        runNotif();
      } else {
        showDisclosure('notifications', runNotif, function () {
          if (typeof onResult === 'function') onResult('denied');
        });
      }
    }
  };

  global.VegaLegalPermissions = VegaLegalPermissions;
})(typeof window !== 'undefined' ? window : this);
