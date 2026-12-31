(function (global) {
  'use strict';

  var RTDB_BASE = 'https://' + 'vegadrop-default-rtdb' + '.firebaseio.com';
  var KEY = 'vega_gps_last';
  var riderWatchId = null;
  var lastBroadcast = 0;

  function isTe() {
    try {
      if (localStorage.getItem('vega_lang') === 'te') return true;
      if (document.documentElement && document.documentElement.lang === 'te') return true;
    } catch (e) {}
    return false;
  }

  function t(en, te) {
    return isTe() ? te : en;
  }

  function injectStyles() {
    if (document.getElementById('vega-gps-styles')) return;
    var s = document.createElement('style');
    s.id = 'vega-gps-styles';
    s.textContent = [
      '.vega-gps-bar{display:flex;align-items:center;gap:8px;margin:6px 0 8px 0;flex-wrap:wrap;}',
      '.vega-gps-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;border:none;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(22,163,74,.28);transition:transform .12s,opacity .12s;}',
      '.vega-gps-btn:active{transform:scale(.97);}',
      '.vega-gps-btn:disabled{opacity:.65;cursor:wait;}',
      '.vega-gps-modal-bg{position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px);}',
      '.vega-gps-modal{background:#fff;color:#0f172a;border-radius:16px;max-width:420px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:system-ui,-apple-system,sans-serif;}',
      '.vega-gps-modal h3{margin:0 0 10px 0;font-size:17px;font-weight:800;color:#0f172a;}',
      '.vega-gps-modal p{margin:0 0 10px 0;font-size:13.5px;line-height:1.5;color:#334155;}',
      '.vega-gps-steps{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin:10px 0 14px 0;font-size:12.5px;line-height:1.55;color:#1e293b;}',
      '.vega-gps-input{width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin:6px 0 14px 0;outline:none;}',
      '.vega-gps-input:focus{border-color:#16a34a;}',
      '.vega-gps-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;}',
      '.vega-gps-btn-sec{padding:9px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:13px;font-weight:600;cursor:pointer;}',
      '.vega-gps-btn-pri{padding:9px 16px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-size:13px;font-weight:700;cursor:pointer;}'
    ].join('');
    document.head.appendChild(s);
  }

  function removeLegacyBadges() {
    var oldFloat = document.getElementById('vega-gps-float');
    if (oldFloat && oldFloat.parentNode) oldFloat.parentNode.removeChild(oldFloat);
    var pills = document.querySelectorAll('.vega-gps-pill');
    for (var i = 0; i < pills.length; i++) {
      if (pills[i].parentNode) pills[i].parentNode.removeChild(pills[i]);
    }
  }

  function saveGps(obj) {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function getSaved() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function openMap(lat, lng) {
    var url = 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng);
    window.open(url, '_blank', 'noopener');
  }

  function broadcastRider(lat, lng, acc) {
    var now = Date.now();
    if (now - lastBroadcast < 8000) return;
    lastBroadcast = now;
    try {
      var riderId = localStorage.getItem('vega_rider_id') || localStorage.getItem('rider_id') || '';
      if (!riderId) return;
      fetch(RTDB_BASE + '/riders/' + encodeURIComponent(riderId) + '/location.json', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: lat, lng: lng, acc: acc || 0, ts: now })
      }).catch(function () {});
    } catch (e) {}
  }

  function startRiderWatch() {
    if (!navigator.geolocation || riderWatchId !== null) return;
    try {
      riderWatchId = navigator.geolocation.watchPosition(function (pos) {
        var c = pos.coords;
        saveGps({ lat: c.latitude, lng: c.longitude, acc: c.accuracy, ts: Date.now() });
        broadcastRider(c.latitude, c.longitude, c.accuracy);
      }, function () {}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
    } catch (e) {}
  }

  function stopRiderWatch() {
    if (riderWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(riderWatchId);
      riderWatchId = null;
    }
  }

  function buildAddressParts(houseNo, street, area, city, state, postcode) {
    var rest = [];
    if (street) rest.push(street);
    if (area && area !== street) rest.push(area);
    if (city && city !== area) rest.push(city);
    if (state && state !== city) rest.push(state);
    var base = rest.join(', ');
    if (postcode) base = base ? (base + ' - ' + postcode) : postcode;
    var dnoPrefix = 'D.No: ' + (houseNo ? houseNo : '');
    var full = base ? (dnoPrefix + ', ' + base) : dnoPrefix;
    return {
      houseNumber: houseNo || '',
      street: street || '',
      area: area || '',
      city: city || '',
      state: state || '',
      postcode: postcode || '',
      base: base,
      full: full
    };
  }

  function reverseGeocode(lat, lng) {
    var nomUrl = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
      encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&addressdetails=1&zoom=18';
    return fetch(nomUrl, { headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('nom'); return r.json(); })
      .then(function (d) {
        var a = (d && d.address) ? d.address : {};
        var houseNo = a.house_number || a.building || a.amenity || a.plot || '';
        var street = a.road || a.street || a.pedestrian || a.footway || a.path || '';
        var area = a.suburb || a.neighbourhood || a.locality || a.residential || a.quarter || a.city_district || '';
        var city = a.city || a.town || a.village || a.county || a.state_district || '';
        var state = a.state || '';
        var postcode = a.postcode || '';
        var parts = buildAddressParts(houseNo, street, area, city, state, postcode);
        if (!parts.base && d && d.display_name) {
          parts.base = d.display_name;
          parts.full = 'D.No: ' + (houseNo ? houseNo : '') + ', ' + d.display_name;
        }
        return parts;
      })
      .catch(function () {
        var bdcUrl = 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
          encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lng) + '&localityLanguage=en';
        return fetch(bdcUrl)
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var area = d.locality || '';
            var city = d.city || d.principalSubdivision || '';
            var state = d.principalSubdivision || '';
            var postcode = d.postcode || '';
            return buildAddressParts('', '', area, city, state, postcode);
          })
          .catch(function () {
            return buildAddressParts('', '', '', '', '', '');
          });
      });
  }

  function setInputValue(el, val) {
    if (!el) return;
    el.value = val;
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {}
  }

  function showPermissionModal(onRetry) {
    var old = document.getElementById('vega-gps-perm-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var bg = document.createElement('div');
    bg.id = 'vega-gps-perm-modal';
    bg.className = 'vega-gps-modal-bg';

    var box = document.createElement('div');
    box.className = 'vega-gps-modal';
    box.innerHTML =
      '<h3>📍 ' + t('Location Permission Required', 'లొకేషన్ పర్మిషన్ అవసరం') + '</h3>' +
      '<p><strong>English:</strong> Location permission is blocked or device GPS is turned off. Please allow location access to auto-fill your delivery address.</p>' +
      '<p><strong>తెలుగు:</strong> లొకేషన్ పర్మిషన్ బ్లాక్ చేయబడింది లేదా డివైస్ GPS ఆఫ్‌లో ఉంది. మీ అడ్రస్ ఆటో-ఫిల్ అవ్వడానికి లొకేషన్ అనుమతి ఇవ్వండి.</p>' +
      '<div class="vega-gps-steps">' +
        '<div>1. Open <strong>Browser / Mobile Settings</strong> → <strong>Site Settings / App Permissions</strong> → <strong>Location</strong> → Select <strong>Allow</strong>.</div>' +
        '<div>2. మొబైల్/బ్రౌజర్ <strong>Settings</strong> → <strong>Site Settings / App Permissions</strong> → <strong>Location</strong> → <strong>Allow</strong> చేసి డివైస్ <strong>GPS</strong> ఆన్ చేయండి.</div>' +
      '</div>' +
      '<div class="vega-gps-actions">' +
        '<button type="button" class="vega-gps-btn-sec" id="vega-gps-perm-close">' + t('Close', 'మూసివేయండి') + '</button>' +
        '<button type="button" class="vega-gps-btn-pri" id="vega-gps-perm-retry">🔄 ' + t('Retry Location Permission', 'మళ్లీ ప్రయత్నించండి') + '</button>' +
      '</div>';

    bg.appendChild(box);
    document.body.appendChild(bg);

    document.getElementById('vega-gps-perm-close').onclick = function () {
      if (bg.parentNode) bg.parentNode.removeChild(bg);
    };
    document.getElementById('vega-gps-perm-retry').onclick = function () {
      if (bg.parentNode) bg.parentNode.removeChild(bg);
      if (typeof onRetry === 'function') onRetry();
    };
  }

  function showDnoPromptModal(parts, inputEl) {
    var old = document.getElementById('vega-gps-dno-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var bg = document.createElement('div');
    bg.id = 'vega-gps-dno-modal';
    bg.className = 'vega-gps-modal-bg';

    var box = document.createElement('div');
    box.className = 'vega-gps-modal';
    box.innerHTML =
      '<h3>🏠 ' + t('Enter Door Number (D.No.)', 'డోర్ నంబర్ (D.No.) ఎంటర్ చేయండి') + '</h3>' +
      '<p>' + t('GPS found your street/area, but Door No. was not in map data. Enter your D.No. / House No. below:', 'GPS మీ వీధి/ఏరియాను గుర్తించింది, కానీ డోర్ నంబర్ లేదు. మీ D.No. / ఇంటి నంబర్ ఎంటర్ చేయండి:') + '</p>' +
      '<input type="text" id="vega-gps-dno-input" class="vega-gps-input" placeholder="' + t('e.g. 12-34 / Flat 201', 'ఉదా: 12-34 / Flat 201') + '" />' +
      '<div class="vega-gps-actions">' +
        '<button type="button" class="vega-gps-btn-sec" id="vega-gps-dno-skip">' + t('Skip', 'వదిలేయండి') + '</button>' +
        '<button type="button" class="vega-gps-btn-pri" id="vega-gps-dno-save">' + t('Set Full Address', 'పూర్తి అడ్రస్ సెట్ చేయండి') + '</button>' +
      '</div>';

    bg.appendChild(box);
    document.body.appendChild(bg);

    var dnoInput = document.getElementById('vega-gps-dno-input');
    setTimeout(function () { if (dnoInput) dnoInput.focus(); }, 60);

    function applyDno() {
      var val = dnoInput ? dnoInput.value.trim() : '';
      var updated = 'D.No: ' + val + (parts.base ? ', ' + parts.base : '');
      setInputValue(inputEl, updated);
      var saved = getSaved() || {};
      saved.address = updated;
      saveGps(saved);
      if (bg.parentNode) bg.parentNode.removeChild(bg);
    }

    document.getElementById('vega-gps-dno-save').onclick = applyDno;
    document.getElementById('vega-gps-dno-skip').onclick = function () {
      if (bg.parentNode) bg.parentNode.removeChild(bg);
    };
    if (dnoInput) {
      dnoInput.onkeydown = function (e) {
        if (e.key === 'Enter') { e.preventDefault(); applyDno(); }
      };
    }
  }

  function requestPositionAndFill(targetInput, btnEl) {
    if (!navigator.geolocation) {
      showPermissionModal(function () { detectLocation(targetInput, btnEl); });
      return;
    }

    var origText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = '⏳ ' + t('Detecting Location...', 'లొకేషన్ గుర్తిస్తున్నాము...');
    }

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lng = pos.coords.longitude;
        var acc = pos.coords.accuracy;
        reverseGeocode(lat, lng).then(function (parts) {
          if (btnEl) {
            btnEl.disabled = false;
            btnEl.textContent = '📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి');
          }
          var addrStr = parts.full || (lat.toFixed(6) + ', ' + lng.toFixed(6));
          saveGps({ lat: lat, lng: lng, acc: acc, address: addrStr, ts: Date.now() });
          if (targetInput) {
            setInputValue(targetInput, addrStr);
            if (!parts.houseNumber) {
              showDnoPromptModal(parts, targetInput);
            }
          }
          broadcastRider(lat, lng, acc);
        });
      },
      function (err) {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.textContent = origText || ('📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి'));
        }
        showPermissionModal(function () { detectLocation(targetInput, btnEl); });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  function detectLocation(targetInput, btnEl) {
    if (navigator.permissions && navigator.permissions.query) {
      try {
        navigator.permissions.query({ name: 'geolocation' }).then(function (perm) {
          if (perm.state === 'denied') {
            showPermissionModal(function () { detectLocation(targetInput, btnEl); });
          } else {
            requestPositionAndFill(targetInput, btnEl);
          }
        }).catch(function () {
          requestPositionAndFill(targetInput, btnEl);
        });
        return;
      } catch (e) {}
    }
    requestPositionAndFill(targetInput, btnEl);
  }

  function checkLocationPermission(opts) {
    opts = opts || {};
    if (!navigator.geolocation) return;
    if (navigator.permissions && navigator.permissions.query) {
      try {
        navigator.permissions.query({ name: 'geolocation' }).then(function (perm) {
          if (perm.state === 'prompt' && opts.triggerPrompt) {
            navigator.geolocation.getCurrentPosition(
              function (pos) {
                saveGps({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, ts: Date.now() });
              },
              function () {},
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
          } else if (perm.state === 'denied' && opts.showDeniedModal) {
            showPermissionModal(function () { checkLocationPermission({ triggerPrompt: true, showDeniedModal: true }); });
          }
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function isAddressField(el) {
    if (!el || el.disabled || el.readOnly) return false;
    var tag = (el.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea') return false;
    if (tag === 'input') {
      var tp = (el.type || 'text').toLowerCase();
      if (tp !== 'text' && tp !== 'search' && tp !== '') return false;
    }
    var meta = [el.id, el.name, el.placeholder, el.getAttribute('aria-label')].join(' ');
    return /address|addr|delivery|location|landmark|street|చిరునామా|అడ్రస్|లొకేషన్/i.test(meta);
  }

  function attachGpsButtons() {
    injectStyles();
    removeLegacyBadges();
    var fields = document.querySelectorAll('input, textarea');
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!isAddressField(el)) continue;
      if (el.getAttribute('data-vega-gps-attached') === '1') continue;
      el.setAttribute('data-vega-gps-attached', '1');

      var bar = document.createElement('div');
      bar.className = 'vega-gps-bar';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vega-gps-btn';
      btn.textContent = '📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి');
      (function (targetEl, buttonEl) {
        buttonEl.onclick = function () { detectLocation(targetEl, buttonEl); };
      })(el, btn);

      bar.appendChild(btn);
      if (el.parentNode) {
        el.parentNode.insertBefore(bar, el);
      }
    }
  }

  function refreshLabels() {
    var btns = document.querySelectorAll('.vega-gps-btn');
    for (var i = 0; i < btns.length; i++) {
      if (!btns[i].disabled) {
        btns[i].textContent = '📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి');
      }
    }
  }

  function updateFloatingCard() {
    removeLegacyBadges();
  }

  function init() {
    injectStyles();
    removeLegacyBadges();
    attachGpsButtons();
    checkLocationPermission({ triggerPrompt: true, showDeniedModal: false });

    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    if (page.indexOf('rider') !== -1) startRiderWatch();

    if (typeof MutationObserver !== 'undefined' && document.body) {
      var timer = null;
      var obs = new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(attachGpsButtons, 150);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
    setInterval(attachGpsButtons, 1200);
    document.addEventListener('click', function () {
      setTimeout(refreshLabels, 80);
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.VegaGPS = {
    detectLocation: detectLocation,
    attachGpsButtons: attachGpsButtons,
    startRiderWatch: startRiderWatch,
    stopRiderWatch: stopRiderWatch,
    broadcastRider: broadcastRider,
    openMap: openMap,
    getSaved: getSaved,
    checkPermission: checkLocationPermission,
    updateFloatingCard: updateFloatingCard
  };
})(window);
