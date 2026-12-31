(function (global) {
  'use strict';

  const RTDB_BASE = (
    global.FIREBASE_RTDB_URL ||
    (global.VEGA_CONFIG && global.VEGA_CONFIG.firebaseUrl) ||
    ('https://' + 'vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app')
  ).replace(/\/+$/, '');

  const NOMINATIM_URL = 'https://' + 'nominatim.openstreetmap.org/reverse';
  const BIGDATACLOUD_URL = 'https://' + 'api.bigdatacloud.net/data/reverse-geocode-client';
  const GEO_OPTIONS = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
  const STORAGE_KEY = 'vegadrop_gps_location';

  let riderWatchId = null;
  let lastBroadcastTs = 0;

  function isTelugu() {
    try {
      var l = (
        localStorage.getItem('vegadrop_lang') ||
        localStorage.getItem('vega_lang') ||
        localStorage.getItem('lang') ||
        document.documentElement.lang ||
        ''
      ).toLowerCase();
      if (l.indexOf('te') === 0 || l.indexOf('telugu') !== -1) return true;
      if (l.indexOf('en') === 0) return false;
      var activeBtn = document.querySelector('.lang-btn.active, [data-lang].active, button.active[onclick*="Lang"], button.active[onclick*="lang"]');
      if (activeBtn && /తెలుగు|te/i.test(activeBtn.textContent || activeBtn.getAttribute('data-lang') || '')) return true;
      var bodyText = (document.body && document.body.innerText) || '';
      if (bodyText.indexOf('డెలివరీ చిరునామా') !== -1 || bodyText.indexOf('ప్రస్తుత') !== -1) return true;
    } catch (e) {}
    return false;
  }

  function t(en, te) {
    return isTelugu() ? te : en;
  }

  function injectStyles() {
    if (document.getElementById('vega-gps-v3-style')) return;
    var s = document.createElement('style');
    s.id = 'vega-gps-v3-style';
    s.textContent =
      '.vega-gps-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0 8px 0;width:100%;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}' +
      '.vega-gps-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border:none;border-radius:10px;background:linear-gradient(135deg,#ff5a1f,#e11d48);color:#fff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 3px 10px rgba(225,29,72,.28);transition:transform .15s,opacity .15s;line-height:1.2;}' +
      '.vega-gps-btn:active{transform:scale(.97);}' +
      '.vega-gps-btn[disabled]{opacity:.7;cursor:wait;}' +
      '.vega-gps-pill{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;padding:5px 10px;border-radius:999px;background:#f1f5f9;border:1px solid #cbd5e1;color:#0f172a;font-size:11.5px;font-weight:600;max-width:100%;}' +
      '.vega-gps-pill.ok{background:#ecfdf5;border-color:#6ee7b7;color:#065f46;}' +
      '.vega-gps-pill.err{background:#fef2f2;border-color:#fca5a5;color:#991b1b;}' +
      '.vega-gps-retry{padding:3px 9px;border:none;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:700;cursor:pointer;}' +
      '.vega-gps-spinner{width:13px;height:13px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;display:inline-block;animation:vgSpin .7s linear infinite;}' +
      '@keyframes vgSpin{to{transform:rotate(360deg);}}' +
      '#vega-gps-float{position:fixed;bottom:14px;left:14px;z-index:9990;background:rgba(15,23,42,.94);color:#f8fafc;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:9px 12px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.32);max-width:290px;backdrop-filter:blur(8px);}' +
      '#vega-gps-float .vg-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '#vega-gps-float .vg-map-btn{margin-top:6px;width:100%;padding:6px 10px;border:none;border-radius:8px;background:#0ea5e9;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;}';
    (document.head || document.documentElement).appendChild(s);
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getSavedLocation() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveLocation(loc) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
    } catch (e) {}
    try {
      var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/i, '');
      var uid = localStorage.getItem('vegadrop_phone') || localStorage.getItem('userPhone') || 'guest';
      var safeKey = (page + '_' + uid).replace(/[^a-zA-Z0-9_-]/g, '_');
      fetch(RTDB_BASE + '/gps_locations/' + safeKey + '.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loc)
      }).catch(function () {});
    } catch (e) {}
  }

  function setNativeValue(el, val) {
    if (!el) return;
    try {
      var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      var desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, val);
      else el.value = val;
    } catch (e) {
      el.value = val;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function reverseGeocode(lat, lng) {
    var nomUrl = NOMINATIM_URL + '?format=jsonv2&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&addressdetails=1';
    return fetch(nomUrl, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('nom'); return r.json(); })
      .then(function (d) {
        var a = d.address || {};
        var area = a.suburb || a.neighbourhood || a.village || a.town || a.city_district || a.city || '';
        var city = a.city || a.town || a.state_district || a.state || '';
        var pincode = a.postcode || '';
        var parts = [a.house_number, a.road, area, city, pincode].filter(Boolean);
        var formatted = parts.length ? parts.join(', ') : (d.display_name || ('GPS: ' + lat.toFixed(5) + ', ' + lng.toFixed(5)));
        return { address: formatted, area: area || city || 'GPS', pincode: pincode };
      })
      .catch(function () {
        var bdcUrl = BIGDATACLOUD_URL + '?latitude=' + encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lng) + '&localityLanguage=en';
        return fetch(bdcUrl)
          .then(function (r) { if (!r.ok) throw new Error('bdc'); return r.json(); })
          .then(function (d) {
            var area = d.locality || d.city || d.principalSubdivision || 'GPS';
            var pincode = d.postcode || '';
            var parts = [d.locality, d.city, d.principalSubdivision, pincode].filter(Boolean);
            var formatted = parts.length ? parts.join(', ') : ('GPS: ' + lat.toFixed(5) + ', ' + lng.toFixed(5));
            return { address: formatted, area: area, pincode: pincode };
          })
          .catch(function () {
            return { address: 'GPS: ' + lat.toFixed(5) + ', ' + lng.toFixed(5), area: 'GPS', pincode: '' };
          });
      });
  }

  function detectLocation(targetEl, statusPill, btnEl) {
    if (!navigator.geolocation) {
      if (statusPill) {
        statusPill.className = 'vega-gps-pill err';
        statusPill.textContent = t('⚠️ GPS not supported on this browser.', '⚠️ ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు.');
      }
      return;
    }

    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '<span class="vega-gps-spinner"></span><span>' + t('Detecting GPS...', 'లొకేషన్ గుర్తిస్తోంది...') + '</span>';
    }
    if (statusPill) {
      statusPill.className = 'vega-gps-pill';
      statusPill.textContent = t('📡 Acquiring high-accuracy GPS...', '📡 ఖచ్చితమైన GPS సిగ్నల్ తీసుకుంటోంది...');
    }

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lng = pos.coords.longitude;
        var acc = Math.round(pos.coords.accuracy || 0);

        reverseGeocode(lat, lng).then(function (geo) {
          var loc = {
            lat: lat,
            lng: lng,
            accuracy: acc,
            area: geo.area,
            pincode: geo.pincode,
            address: geo.address,
            ts: Date.now()
          };
          saveLocation(loc);

          if (targetEl) {
            var meta = ((targetEl.id || '') + ' ' + (targetEl.name || '') + ' ' + (targetEl.placeholder || '')).toLowerCase();
            if (/pin\s*code|పిన్‌కోడ్/.test(meta) && !/address|చిరునామా/.test(meta) && geo.pincode) {
              setNativeValue(targetEl, geo.pincode);
            } else {
              setNativeValue(targetEl, geo.address);
              if (geo.pincode) {
                var form = targetEl.closest('form, .card, .modal, div') || document;
                var pinInput = form.querySelector('input[id*="pin" i], input[name*="pin" i], input[placeholder*="pin" i], input[placeholder*="పిన్"]');
                if (pinInput && pinInput !== targetEl && !pinInput.value) {
                  setNativeValue(pinInput, geo.pincode);
                }
              }
            }
          }

          if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = t('📍 Use Current Location', '📍 ప్రస్తుత లొకేషన్ వాడండి');
          }
          if (statusPill) {
            statusPill.className = 'vega-gps-pill ok';
            statusPill.textContent = '✅ ' + geo.area + (geo.pincode ? ' • ' + geo.pincode : '') + ' (±' + acc + 'm) • ' + lat.toFixed(4) + ', ' + lng.toFixed(4);
          }
          updateFloatingCard();
        });
      },
      function (err) {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.innerHTML = t('📍 Use Current Location', '📍 ప్రస్తుత లొకేషన్ వాడండి');
        }
        if (statusPill) {
          statusPill.className = 'vega-gps-pill err';
          var msg = err && err.code === 1
            ? t('⚠️ Location permission off. Enable GPS & tap Retry.', '⚠️ లొకేషన్ అనుమతి ఆఫ్‌లో ఉంది. GPS ఆన్ చేసి మళ్ళీ ప్రయత్నించండి.')
            : t('⚠️ Could not detect GPS. Tap Retry.', '⚠️ GPS గుర్తించలేకపోయింది. మళ్ళీ ప్రయత్నించండి.');
          statusPill.innerHTML = '<span>' + msg + '</span>';
          var retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'vega-gps-retry';
          retry.textContent = t('🔄 Retry', '🔄 మళ్ళీ ప్రయత్నించండి');
          retry.onclick = function () { detectLocation(targetEl, statusPill, btnEl); };
          statusPill.appendChild(retry);
        }
      },
      GEO_OPTIONS
    );
  }

  function getFieldLabelText(el) {
    var parts = [
      el.id || '',
      el.name || '',
      el.placeholder || '',
      el.getAttribute('aria-label') || '',
      el.getAttribute('data-i18n') || ''
    ];
    if (el.id) {
      var lbl = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (lbl) parts.push(lbl.textContent || '');
    }
    var wrapLbl = el.closest('label');
    if (wrapLbl) parts.push(wrapLbl.textContent || '');
    var prev = el.previousElementSibling;
    if (prev) parts.push(prev.textContent || '');
    if (el.parentElement) {
      var pLbl = el.parentElement.querySelector('label, .label, .field-label');
      if (pLbl) parts.push(pLbl.textContent || '');
    }
    return parts.join(' ').toLowerCase();
  }

  function isAddressField(el) {
    if (!el || el.dataset.vegaGpsAttached === '1') return false;
    var tag = el.tagName;
    if (tag !== 'TEXTAREA' && tag !== 'INPUT') return false;
    var type = (el.type || 'text').toLowerCase();
    if (/^(hidden|checkbox|radio|file|password|submit|button|reset|date|time|color|range)$/.test(type)) return false;

    var meta = getFieldLabelText(el);
    if (/(email|otp|password|aadhaar|pan\b|vehicle|price|amount|qty|quantity|phone|mobile)/.test(meta) && !/(address|చిరునామా|pincode|పిన్‌కోడ్)/.test(meta)) {
      return false;
    }
    return /(address|చిరునామా|pincode|పిన్‌కోడ్|pin\s*code|location|లొకేషన్|pickup|drop|shop|store|city|area|street|house|landmark|delivery)/.test(meta);
  }

  function attachGpsButtons() {
    injectStyles();
    var fields = document.querySelectorAll('textarea, input');
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!isAddressField(el)) continue;
      el.dataset.vegaGpsAttached = '1';

      var bar = document.createElement('div');
      bar.className = 'vega-gps-bar';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vega-gps-btn';
      btn.innerHTML = t('📍 Use Current Location', '📍 ప్రస్తుత లొకేషన్ వాడండి');

      var pill = document.createElement('span');
      pill.className = 'vega-gps-pill';
      var saved = getSavedLocation();
      if (saved && saved.lat) {
        pill.className = 'vega-gps-pill ok';
        pill.textContent = '✅ ' + (saved.area || 'GPS') + (saved.pincode ? ' • ' + saved.pincode : '') + ' (±' + (saved.accuracy || 0) + 'm)';
      } else {
        pill.textContent = t('Tap to auto-fill GPS address', 'GPS చిరునామా కోసం నొక్కండి');
      }

      (function (target, p, b) {
        b.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          detectLocation(target, p, b);
        });
      })(el, pill, btn);

      bar.appendChild(btn);
      bar.appendChild(pill);
      if (el.parentNode) {
        el.parentNode.insertBefore(bar, el);
      }
    }
    refreshLabels();
  }

  function refreshLabels() {
    var btns = document.querySelectorAll('.vega-gps-btn');
    for (var i = 0; i < btns.length; i++) {
      if (!btns[i].disabled) {
        btns[i].innerHTML = t('📍 Use Current Location', '📍 ప్రస్తుత లొకేషన్ వాడండి');
      }
    }
  }

  function openMap(lat, lng) {
    var url = 'https://' + 'www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng);
    window.open(url, '_blank', 'noopener');
  }

  function startRiderWatch(riderId) {
    if (!navigator.geolocation || riderWatchId !== null) return;
    var id = riderId || localStorage.getItem('vegadrop_phone') || localStorage.getItem('riderId') || 'rider_live';
    riderWatchId = navigator.geolocation.watchPosition(
      function (pos) {
        var now = Date.now();
        if (now - lastBroadcastTs < 4000) return;
        lastBroadcastTs = now;
        var payload = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
          speedKmh: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0,
          ts: now
        };
        saveLocation({ lat: payload.lat, lng: payload.lng, accuracy: payload.accuracy, area: 'Rider Live', pincode: '', address: '', ts: now });
        fetch(RTDB_BASE + '/live_locations/riders/' + encodeURIComponent(id) + '.json', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(function () {});
        updateFloatingCard(payload);
      },
      function () {},
      GEO_OPTIONS
    );
  }

  function stopRiderWatch() {
    if (riderWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(riderWatchId);
      riderWatchId = null;
    }
  }

  function updateFloatingCard(riderPayload) {
    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    if (!/(customer|rider|admin)/.test(page)) return;
    injectStyles();

    var box = document.getElementById('vega-gps-float');
    if (!box) {
      box = document.createElement('div');
      box.id = 'vega-gps-float';
      document.body && document.body.appendChild(box);
    }

    var saved = getSavedLocation();
    if (page.indexOf('rider') !== -1) {
      var p = riderPayload || saved;
      var statusTxt = p && p.lat
        ? '🟢 ' + t('Live Sync', 'లైవ్ సింక్') + ' • ' + p.lat.toFixed(4) + ',' + p.lng.toFixed(4) + ' (±' + (p.accuracy || 0) + 'm)' + (p.speedKmh ? ' • ' + p.speedKmh + ' km/h' : '')
        : '🛰️ ' + t('Rider GPS Ready', 'రైడర్ GPS సిద్ధంగా ఉంది');
      box.innerHTML = '<div class="vg-row"><span>' + statusTxt + '</span></div>';
      if (p && p.lat) {
        var mb = document.createElement('button');
        mb.type = 'button';
        mb.className = 'vg-map-btn';
        mb.textContent = t('🗺️ View on Map / Directions', '🗺️ మ్యాప్‌లో చూడండి');
        mb.onclick = function () { openMap(p.lat, p.lng); };
        box.appendChild(mb);
      }
      return;
    }

    if (saved && saved.lat) {
      box.innerHTML =
        '<div class="vg-row"><span>📍 ' + (saved.area || 'GPS') + (saved.pincode ? ' (' + saved.pincode + ')' : '') + ' • ±' + (saved.accuracy || 0) + 'm</span></div>';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vg-map-btn';
      btn.textContent = t('🗺️ View on Map / Directions', '🗺️ మ్యాప్‌లో చూడండి');
      btn.onclick = function () { openMap(saved.lat, saved.lng); };
      box.appendChild(btn);
    } else {
      box.innerHTML = '<div class="vg-row"><span>🛰️ ' + t('GPS Ready', 'GPS సిద్ధం') + '</span></div>';
    }
  }

  function init() {
    attachGpsButtons();
    updateFloatingCard();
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
    haversineKm: haversineKm,
    openMap: openMap,
    getSavedLocation: getSavedLocation
  };
})(window);
