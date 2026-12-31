(function (global) {
  'use strict';

  var RTDB_BASE = 'https://' + 'vegadrop-default-rtdb' + '.firebaseio.com';
  var KEY = 'vega_gps_last';
  var GEO_KEY = 'vega_geo_tag';
  var DEV_KEY = 'vega_device_id';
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
      '.vega-gps-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(15,118,110,.25);}',
      '.vega-gps-btn:active{transform:scale(.97);}',
      '.vega-gps-btn:disabled{opacity:.65;cursor:wait;}',
      '.vega-gps-status{font-size:12px;color:#0f766e;font-weight:600;}',
      '.vega-geotag-card{margin:8px 0 4px 0;padding:10px 12px;border-radius:12px;background:#f0fdfa;border:1px solid #99f6e4;font-size:12.5px;color:#0f172a;line-height:1.45;}',
      '.vega-geotag-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;}',
      '.vega-geotag-title{font-weight:800;color:#0f766e;font-size:13px;}',
      '.vega-geotag-acc{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#166534;}',
      '.vega-geotag-acc.warn{background:#fef3c7;color:#92400e;}',
      '.vega-geotag-meta{font-size:11.5px;color:#475569;margin-bottom:6px;word-break:break-word;}',
      '.vega-geotag-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.vega-geotag-link{display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;color:#0369a1;font-size:12px;font-weight:700;text-decoration:none;}',
      '.vega-geotag-editbtn{display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;color:#334155;font-size:12px;font-weight:700;cursor:pointer;}',
      '.vega-geotag-editbox{display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #99f6e4;gap:6px;flex-direction:column;}',
      '.vega-geotag-editbox.open{display:flex;}',
      '.vega-geotag-row{display:flex;gap:6px;flex-wrap:wrap;}',
      '.vega-geotag-inp{flex:1;min-width:120px;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:12.5px;box-sizing:border-box;}',
      '.vega-geotag-save{padding:7px 12px;border-radius:8px;border:none;background:#16a34a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;}'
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

  function getDeviceKey() {
    try {
      var mobEl = document.getElementById('cust-mobile') || document.querySelector('input[type="tel"]');
      var mob = mobEl && mobEl.value ? mobEl.value.replace(/\D/g, '').slice(-10) : '';
      if (mob && mob.length === 10) return 'cust_' + mob;
      var c = JSON.parse(localStorage.getItem('vega_customer') || 'null');
      if (c && c.id) return c.id;
      var dev = localStorage.getItem(DEV_KEY);
      if (!dev) {
        dev = 'dev_' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEV_KEY, dev);
      }
      return dev;
    } catch (e) {
      return 'dev_' + Date.now();
    }
  }

  function saveGeoTagToFirebase(obj) {
    if (!obj || !obj.lat || !obj.lng) return;
    var k = getDeviceKey();
    var payload = JSON.stringify(obj);
    fetch(RTDB_BASE + '/geo_tags/' + encodeURIComponent(k) + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    }).catch(function () {});
    fetch(RTDB_BASE + '/live_locations/' + encodeURIComponent(k) + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: obj.lat,
        lng: obj.lng,
        accuracy: obj.accuracy,
        address: obj.fullAddress,
        pincode: obj.pincode || '',
        mapUrl: obj.mapUrl,
        geoTaggedAt: obj.geoTaggedAt,
        ts: obj.ts
      })
    }).catch(function () {});
  }

  function saveGps(obj) {
    try {
      localStorage.setItem(KEY, JSON.stringify(obj));
      localStorage.setItem(GEO_KEY, JSON.stringify(obj));
    } catch (e) {}
    saveGeoTagToFirebase(obj);
  }

  function getSaved() {
    try {
      var raw = localStorage.getItem(GEO_KEY) || localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function openMap(lat, lng) {
    var url = 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng);
    window.open(url, '_blank', 'noopener');
  }

  function checkPermission() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve('prompt');
    return navigator.permissions.query({ name: 'geolocation' }).then(function (r) { return r.state; }).catch(function () { return 'prompt'; });
  }

  function getBestGpsFix(onProgress) {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }
      var best = null;
      var samples = 0;
      var start = Date.now();
      var done = false;
      var watchId = null;
      var timer = null;

      function finish(err) {
        if (done) return;
        done = true;
        if (watchId !== null) {
          try { navigator.geolocation.clearWatch(watchId); } catch (e) {}
        }
        if (timer) clearTimeout(timer);
        if (best) {
          resolve(best);
        } else {
          navigator.geolocation.getCurrentPosition(
            function (pos) { resolve(pos); },
            function (e2) { reject(err || e2); },
            { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
          );
        }
      }

      watchId = navigator.geolocation.watchPosition(
        function (pos) {
          samples++;
          var acc = pos && pos.coords && typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : 9999;
          if (!best || acc < best.coords.accuracy) {
            best = pos;
          }
          if (onProgress) onProgress(samples, Math.round(best.coords.accuracy));
          var elapsed = Date.now() - start;
          if (acc <= 12 && elapsed >= 1500) {
            finish();
          }
        },
        function (err) {
          if (!best && err && err.code === 1) {
            finish(err);
          }
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );

      timer = setTimeout(function () { finish(); }, 3500);
    });
  }

  function reverseGeocodeFull(lat, lng) {
    var nomUrl = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&addressdetails=1&zoom=18&namedetails=1';
    var bdcUrl = 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lng) + '&localityLanguage=en';

    var pNom = fetch(nomUrl, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var pBdc = fetch(bdcUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

    return Promise.all([pNom, pBdc]).then(function (res) {
      var nom = res[0] || {};
      var bdc = res[1] || {};
      var a = nom.address || {};

      var house = a.house_number || a.building || '';
      var road = a.road || a.street || a.pedestrian || a.footway || a.path || '';
      var colony = a.neighbourhood || a.suburb || a.residential || a.quarter || a.hamlet || bdc.locality || '';
      var landmark = (nom.name && nom.name !== road && nom.name !== colony) ? nom.name : '';
      var city = a.city || a.town || a.village || bdc.city || bdc.locality || '';
      var district = a.county || a.state_district || '';
      var state = a.state || bdc.principalSubdivision || '';
      var pincode = a.postcode || bdc.postcode || '';

      return {
        houseNumber: house,
        street: road,
        colony: colony,
        landmark: landmark,
        city: city,
        district: district,
        state: state,
        pincode: pincode,
        displayName: nom.display_name || ''
      };
    });
  }

  function formatFullAddress(parts, doorNo, customLandmark) {
    var items = [];
    var seen = {};
    function add(val) {
      var v = (val || '').trim();
      if (!v) return;
      var k = v.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      items.push(v);
    }

    if (doorNo) add('D.No: ' + doorNo);
    else if (parts.houseNumber) add('D.No: ' + parts.houseNumber);

    add(parts.street);
    add(parts.colony);
    if (customLandmark) add('Near ' + customLandmark);
    else if (parts.landmark) add('Near ' + parts.landmark);

    add(parts.city);
    add(parts.district);
    var statePin = parts.state ? (parts.pincode ? (parts.state + ' - ' + parts.pincode) : parts.state) : (parts.pincode || '');
    add(statePin);

    if (items.length <= 2 && parts.displayName) {
      return (doorNo ? 'D.No: ' + doorNo + ', ' : '') + parts.displayName;
    }
    return items.join(', ');
  }

  function findAddressInput(btn) {
    var container = btn && btn.closest ? btn.closest('.form-group, form, div') : document;
    var el = (container && container.querySelector('#cust-address, textarea, input[id*="address" i], input[name*="address" i]')) ||
      document.getElementById('cust-address') ||
      document.querySelector('textarea[id*="address" i], textarea[placeholder*="address" i], textarea');
    return el;
  }

  function renderGeoTagCard(targetInput, data) {
    if (!targetInput || !data || !data.lat) return;
    injectStyles();
    var parent = targetInput.parentNode;
    if (!parent) return;

    var cardId = 'vega-geotag-card';
    var card = parent.querySelector('#' + cardId) || document.getElementById(cardId);
    if (!card) {
      card = document.createElement('div');
      card.id = cardId;
      card.className = 'vega-geotag-card';
      if (targetInput.nextSibling) parent.insertBefore(card, targetInput.nextSibling);
      else parent.appendChild(card);
    }

    var acc = Math.round(data.accuracy || 0);
    var accCls = acc <= 30 ? 'vega-geotag-acc' : 'vega-geotag-acc warn';
    var latStr = Number(data.lat).toFixed(6);
    var lngStr = Number(data.lng).toFixed(6);
    var mapUrl = data.mapUrl || ('https://www.google.com/maps?q=' + latStr + ',' + lngStr);

    card.innerHTML =
      '<div class="vega-geotag-top">' +
        '<span class="vega-geotag-title">📍 ' + t('Geo-Tag Verified', 'జియో-ట్యాగ్ నిర్ధారించబడింది') + '</span>' +
        '<span class="' + accCls + '">±' + acc + 'm</span>' +
      '</div>' +
      '<div class="vega-geotag-meta">' +
        '<div><strong>Coords:</strong> ' + latStr + ', ' + lngStr + ' &bull; <strong>Time:</strong> ' + (data.geoTaggedAt || '') + '</div>' +
      '</div>' +
      '<div class="vega-geotag-actions">' +
        '<a class="vega-geotag-link" href="' + mapUrl + '" target="_blank" rel="noopener">📍 ' + t('Pin / Verify on Map', 'మ్యాప్‌లో పిన్ / వెరిఫై చేయండి') + '</a>' +
        '<button type="button" class="vega-geotag-editbtn">✏️ ' + t('Edit D.No. / Landmark', 'D.No. / ల్యాండ్‌మార్క్ ఎడిట్') + '</button>' +
      '</div>' +
      '<div class="vega-geotag-editbox">' +
        '<div class="vega-geotag-row">' +
          '<input type="text" class="vega-geotag-inp vega-gt-door" placeholder="' + t('Door No / Flat (e.g. 4-12)', 'డోర్ నం / ఫ్లాట్') + '" value="' + (data.doorNo || '').replace(/"/g, '&quot;') + '">' +
          '<input type="text" class="vega-geotag-inp vega-gt-land" placeholder="' + t('Landmark (e.g. Near Temple)', 'ల్యాండ్‌మార్క్') + '" value="' + (data.customLandmark || '').replace(/"/g, '&quot;') + '">' +
        '</div>' +
        '<div><button type="button" class="vega-geotag-save">' + t('Save Address & Geo-Tag', 'సేవ్ చేయండి') + '</button></div>' +
      '</div>';

    var editBtn = card.querySelector('.vega-geotag-editbtn');
    var editBox = card.querySelector('.vega-geotag-editbox');
    var saveBtn = card.querySelector('.vega-geotag-save');
    var doorInp = card.querySelector('.vega-gt-door');
    var landInp = card.querySelector('.vega-gt-land');

    editBtn.addEventListener('click', function () {
      editBox.classList.toggle('open');
    });

    saveBtn.addEventListener('click', function () {
      var dNo = doorInp.value.trim();
      var lMk = landInp.value.trim();
      data.doorNo = dNo;
      data.customLandmark = lMk;
      if (data._parts) {
        data.fullAddress = formatFullAddress(data._parts, dNo, lMk);
      } else {
        var prefix = [dNo ? ('D.No: ' + dNo) : '', lMk ? ('Near ' + lMk) : ''].filter(Boolean).join(', ');
        if (prefix && targetInput.value) {
          var cleaned = targetInput.value.replace(/^D\.No:\s*[^,]*,\s*/i, '');
          data.fullAddress = prefix + ', ' + cleaned;
        }
      }
      if (data.fullAddress) {
        targetInput.value = data.fullAddress;
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
        targetInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
      saveGps(data);
      editBox.classList.remove('open');
    });
  }

  function detectLocation(targetInput, statusEl, btn) {
    injectStyles();
    if (btn) {
      btn.disabled = true;
      btn.dataset.origText = btn.dataset.origText || btn.textContent;
      btn.textContent = '📡 ' + t('Locking High-Accuracy GPS...', 'ఖచ్చితమైన GPS తీసుకుంటోంది...');
    }
    if (statusEl) statusEl.textContent = t('Sampling GPS for best accuracy...', 'అత్యంత కచ్చితమైన GPS సిగ్నల్ కోసం చూస్తోంది...');

    return getBestGpsFix(function (samples, acc) {
      if (statusEl) statusEl.textContent = t('GPS sample #' + samples + ' (±' + acc + 'm)...', 'GPS శాంపిల్ #' + samples + ' (±' + acc + 'm)...');
    }).then(function (pos) {
      var lat = pos.coords.latitude;
      var lng = pos.coords.longitude;
      var accuracy = Math.round(pos.coords.accuracy || 0);
      if (statusEl) statusEl.textContent = t('Fetching full street & geo-tag details...', 'పూర్తి అడ్రస్ & జియో-ట్యాగ్ వివరాలు పొందుతోంది...');

      return reverseGeocodeFull(lat, lng).then(function (parts) {
        var saved = getSaved() || {};
        var doorNo = saved.doorNo || '';
        var customLandmark = saved.customLandmark || '';
        var fullAddress = formatFullAddress(parts, doorNo, customLandmark);
        var mapUrl = 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lng.toFixed(6);
        var nowStr = new Date().toLocaleString();

        var geoData = {
          lat: lat,
          lng: lng,
          accuracy: accuracy,
          fullAddress: fullAddress,
          street: parts.street,
          colony: parts.colony,
          landmark: customLandmark || parts.landmark,
          customLandmark: customLandmark,
          doorNo: doorNo,
          city: parts.city,
          district: parts.district,
          state: parts.state,
          pincode: parts.pincode,
          geoTaggedAt: nowStr,
          mapUrl: mapUrl,
          ts: Date.now(),
          _parts: parts
        };

        if (targetInput) {
          targetInput.value = fullAddress;
          targetInput.dispatchEvent(new Event('input', { bubbles: true }));
          targetInput.dispatchEvent(new Event('change', { bubbles: true }));
          renderGeoTagCard(targetInput, geoData);
        }
        saveGps(geoData);
        if (statusEl) statusEl.textContent = '✅ ' + t('Geo-Tagged (±' + accuracy + 'm)', 'జియో-ట్యాగ్ పూర్తయింది (±' + accuracy + 'm)');
        if (btn) {
          btn.disabled = false;
          btn.textContent = btn.dataset.origText || ('📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి'));
        }
        return geoData;
      });
    }).catch(function (err) {
      if (statusEl) statusEl.textContent = '⚠️ ' + t('Location permission denied or unavailable. Please allow GPS.', 'లొకేషన్ అనుమతి లేదు లేదా GPS అందుబాటులో లేదు.');
      if (btn) {
        btn.disabled = false;
        btn.textContent = btn.dataset.origText || ('📍 ' + t('Use Current Location', 'ప్రస్తుత లొకేషన్ వాడండి'));
      }
      throw err;
    });
  }

  function attachGpsButtons() {
    injectStyles();
    removeLegacyBadges();
    var btns = document.querySelectorAll('button, a');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.dataset.vegaGpsBound) continue;
      var txt = (b.textContent || '').trim();
      if (/use\s*current\s*location|ప్రస్తుత\s*లొకేషన్/i.test(txt)) {
        b.dataset.vegaGpsBound = '1';
        (function (btn) {
          var target = findAddressInput(btn);
          var statusEl = btn.parentNode && btn.parentNode.querySelector('.vega-gps-status');
          if (!statusEl && btn.parentNode) {
            statusEl = document.createElement('span');
            statusEl.className = 'vega-gps-status';
            btn.parentNode.appendChild(statusEl);
          }
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            detectLocation(target || findAddressInput(btn), statusEl, btn).catch(function () {});
          }, true);

          var saved = getSaved();
          if (saved && saved.lat && target) {
            renderGeoTagCard(target, saved);
          }
        })(b);
      }
    }
  }

  function broadcastRider(riderId, pos) {
    if (!riderId || !pos || !pos.coords) return;
    var now = Date.now();
    if (now - lastBroadcast < 4000) return;
    lastBroadcast = now;
    var payload = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy || 0),
      ts: now,
      mapUrl: 'https://www.google.com/maps?q=' + pos.coords.latitude + ',' + pos.coords.longitude
    };
    fetch(RTDB_BASE + '/live_locations/rider_' + encodeURIComponent(riderId) + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function () {});
  }

  function startRiderWatch(riderId, onPos) {
    stopRiderWatch();
    if (!navigator.geolocation) return null;
    riderWatchId = navigator.geolocation.watchPosition(
      function (pos) {
        broadcastRider(riderId, pos);
        if (typeof onPos === 'function') onPos(pos);
      },
      function () {},
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
    return riderWatchId;
  }

  function stopRiderWatch() {
    if (riderWatchId !== null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(riderWatchId); } catch (e) {}
      riderWatchId = null;
    }
  }

  function updateFloatingCard() {
    removeLegacyBadges();
  }

  function init() {
    attachGpsButtons();
    setTimeout(attachGpsButtons, 400);
    setTimeout(attachGpsButtons, 1200);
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
    checkPermission: checkPermission,
    updateFloatingCard: updateFloatingCard
  };
})(window);
