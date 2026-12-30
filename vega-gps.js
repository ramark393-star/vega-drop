(function (global) {
  'use strict';

  const RTDB_BASE =
    global.FIREBASE_RTDB_URL ||
    (global.VEGA_CONFIG && global.VEGA_CONFIG.firebaseRtdbUrl) ||
    ('https://' + 'vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
  const GEO_OPTIONS = {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0
  };
  const BROADCAST_INTERVAL_MS = 4000;
  const DEFAULT_BASE_DELIVERY_FEE = 20;
  const DEFAULT_PER_KM_FEE = 8;
  const AVG_DELIVERY_SPEED_KMH = 25;

  let watchId = null;
  let lastPosition = null;
  let broadcastTimer = null;
  let activeBroadcastMeta = null;
  let lastGeoCache = null;

  function safeParse(raw) {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveLastPosition(pos) {
    lastPosition = pos;
    try {
      localStorage.setItem('vega_last_gps', JSON.stringify(pos));
    } catch (e) {}
  }

  function getLastPosition() {
    if (lastPosition) return lastPosition;
    try {
      const saved = safeParse(localStorage.getItem('vega_last_gps'));
      if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
        lastPosition = saved;
        return saved;
      }
    } catch (e) {}
    return null;
  }

  function normalizeCoords(coords) {
    return {
      lat: Number(coords.latitude),
      lng: Number(coords.longitude),
      accuracy: coords.accuracy != null ? Math.round(coords.accuracy) : null,
      speed: coords.speed != null ? Number((coords.speed * 3.6).toFixed(1)) : 0,
      heading: coords.heading != null ? Math.round(coords.heading) : 0,
      timestamp: Date.now()
    };
  }

  function buildGeoError(err) {
    const code = err && typeof err.code === 'number' ? err.code : 0;
    let enMessage = 'Unable to detect GPS location. Please turn on Location & retry.';
    let teMessage = 'దయచేసి GPS / Location ఆన్ చేసి మళ్ళీ ప్రయత్నించండి.';
    if (code === 1) {
      enMessage = 'Location permission denied. Please allow GPS access in your browser.';
      teMessage = 'దయచేసి GPS / Location అనుమతి (Permission) ఆన్ చేయండి.';
    } else if (code === 2) {
      enMessage = 'Location unavailable. Please turn on device GPS / Location.';
      teMessage = 'దయచేసి ఫోన్ GPS / Location ఆన్ చేయండి.';
    } else if (code === 3) {
      enMessage = 'GPS request timed out. Move to an open area and retry.';
      teMessage = 'GPS సిగ్నల్ ఆలస్యమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.';
    } else if (code === -1) {
      enMessage = 'Geolocation is not supported by this browser.';
      teMessage = 'ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు.';
    }
    return { code, enMessage, teMessage, message: teMessage + ' (' + enMessage + ')' };
  }

  function getCurrentPosition(options) {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(buildGeoError({ code: -1 }));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (position) {
          const pos = normalizeCoords(position.coords);
          saveLastPosition(pos);
          resolve(pos);
        },
        function (err) {
          reject(buildGeoError(err));
        },
        Object.assign({}, GEO_OPTIONS, options || {})
      );
    });
  }

  function startWatching(onPosition, onError, options) {
    if (!navigator.geolocation) {
      if (onError) onError(buildGeoError({ code: -1 }));
      return null;
    }
    stopWatching();
    watchId = navigator.geolocation.watchPosition(
      function (position) {
        const pos = normalizeCoords(position.coords);
        saveLastPosition(pos);
        if (onPosition) onPosition(pos);
      },
      function (err) {
        if (onError) onError(buildGeoError(err));
      },
      Object.assign({}, GEO_OPTIONS, options || {})
    );
    return watchId;
  }

  function stopWatching() {
    if (watchId !== null && navigator.geolocation) {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch (e) {}
      watchId = null;
    }
  }

  async function reverseGeocode(lat, lng) {
    if (
      lastGeoCache &&
      Math.abs(lastGeoCache.lat - lat) < 0.0003 &&
      Math.abs(lastGeoCache.lng - lng) < 0.0003
    ) {
      return lastGeoCache;
    }
    const fallback = {
      lat: lat,
      lng: lng,
      area: 'GPS Location',
      city: '',
      state: '',
      pincode: '',
      fullAddress: 'GPS: ' + lat.toFixed(5) + ', ' + lng.toFixed(5),
      fallback: true
    };
    try {
      const url =
        NOMINATIM_REVERSE_URL +
        '?format=jsonv2&lat=' +
        encodeURIComponent(lat) +
        '&lon=' +
        encodeURIComponent(lng) +
        '&addressdetails=1';
      const resp = await fetch(url, {
        headers: { Accept: 'application/json' }
      });
      if (!resp.ok) return fallback;
      const data = await resp.json();
      const a = data.address || {};
      const area =
        a.suburb ||
        a.neighbourhood ||
        a.residential ||
        a.road ||
        a.village ||
        a.town ||
        '';
      const city = a.city || a.town || a.village || a.county || a.state_district || '';
      const state = a.state || '';
      const pincode = a.postcode || '';
      const parts = [a.house_number, a.road, area, city, state, pincode].filter(function (v, idx, arr) {
        return v && arr.indexOf(v) === idx;
      });
      const result = {
        lat: lat,
        lng: lng,
        area: area || city || 'GPS Location',
        city: city,
        state: state,
        pincode: pincode,
        fullAddress: parts.length ? parts.join(', ') : data.display_name || fallback.fullAddress,
        fallback: false
      };
      lastGeoCache = result;
      return result;
    } catch (e) {
      return fallback;
    }
  }

  async function getPinLocation(options) {
    const pos = await getCurrentPosition(options);
    const geo = await reverseGeocode(pos.lat, pos.lng);
    const combined = Object.assign({}, pos, geo, { updatedAt: Date.now() });
    try {
      localStorage.setItem('vega_user_location', JSON.stringify(combined));
    } catch (e) {}
    return combined;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = function (d) {
      return (d * Math.PI) / 180;
    };
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
  }

  function estimateEtaMinutes(distanceKm, speedKmh) {
    const speed = speedKmh && speedKmh > 3 ? speedKmh : AVG_DELIVERY_SPEED_KMH;
    return Math.max(1, Math.round((distanceKm / speed) * 60));
  }

  function calculateRouteMetrics(lat1, lng1, lat2, lng2, speedKmh) {
    const distanceKm = haversineKm(lat1, lng1, lat2, lng2);
    const etaMinutes = estimateEtaMinutes(distanceKm, speedKmh);
    const deliveryFee = Math.round(DEFAULT_BASE_DELIVERY_FEE + distanceKm * DEFAULT_PER_KM_FEE);
    return { distanceKm: distanceKm, etaMinutes: etaMinutes, deliveryFee: deliveryFee };
  }

  function openTurnByTurnNavigation(destLat, destLng, originLat, originLng) {
    let url = 'https://www.google.com/maps/dir/?api=1&destination=' + destLat + ',' + destLng + '&travelmode=driving';
    if (originLat != null && originLng != null) {
      url += '&origin=' + originLat + ',' + originLng;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    return url;
  }

  async function rtdbPatch(path, payload) {
    try {
      const cleanPath = String(path).replace(/^\/+|\/+$/g, '');
      const resp = await fetch(RTDB_BASE + '/' + cleanPath + '.json', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return resp.ok;
    } catch (e) {
      return false;
    }
  }

  async function rtdbGet(path) {
    try {
      const cleanPath = String(path).replace(/^\/+|\/+$/g, '');
      const resp = await fetch(RTDB_BASE + '/' + cleanPath + '.json');
      if (!resp.ok) return null;
      return await resp.json();
    } catch (e) {
      return null;
    }
  }

  function pushRiderLocation(riderId, orderId, pos) {
    if (!riderId || !pos) return;
    const payload = {
      riderId: String(riderId),
      lat: pos.lat,
      lng: pos.lng,
      speed: pos.speed || 0,
      heading: pos.heading || 0,
      accuracy: pos.accuracy || null,
      updatedAt: Date.now()
    };
    try {
      localStorage.setItem('vega_rider_live_gps', JSON.stringify(payload));
    } catch (e) {}
    rtdbPatch('live_locations/riders/' + encodeURIComponent(riderId), payload);
    if (orderId) {
      rtdbPatch('live_locations/orders/' + encodeURIComponent(orderId) + '/rider', payload);
    }
  }

  function startLiveBroadcast(riderId, orderId, onUpdate, onError) {
    stopLiveBroadcast();
    activeBroadcastMeta = { riderId: riderId, orderId: orderId || null };
    startWatching(
      function (pos) {
        if (onUpdate) onUpdate(pos);
      },
      function (err) {
        if (onError) onError(err);
      }
    );
    getCurrentPosition()
      .then(function (pos) {
        pushRiderLocation(riderId, orderId, pos);
        if (onUpdate) onUpdate(pos);
      })
      .catch(function (err) {
        if (onError) onError(err);
      });
    broadcastTimer = setInterval(function () {
      const pos = getLastPosition();
      if (pos && activeBroadcastMeta) {
        pushRiderLocation(activeBroadcastMeta.riderId, activeBroadcastMeta.orderId, pos);
      }
    }, BROADCAST_INTERVAL_MS);
    return true;
  }

  function stopLiveBroadcast() {
    if (broadcastTimer) {
      clearInterval(broadcastTimer);
      broadcastTimer = null;
    }
    activeBroadcastMeta = null;
    stopWatching();
  }

  function subscribeLiveLocation(path, callback, intervalMs) {
    let active = true;
    const poll = async function () {
      if (!active) return;
      const data = await rtdbGet(path);
      if (active && callback) callback(data);
    };
    poll();
    const timer = setInterval(poll, intervalMs || 5000);
    return function unsubscribe() {
      active = false;
      clearInterval(timer);
    };
  }

  function showGpsError(err, onRetry) {
    const info = err && err.teMessage ? err : buildGeoError(err);
    let box = document.getElementById('vega-gps-error-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'vega-gps-error-toast';
      box.style.cssText =
        'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:99999;' +
        'max-width:92vw;width:380px;background:#1e293b;color:#fff;border:1px solid #ef4444;' +
        'border-radius:12px;padding:12px 14px;box-shadow:0 10px 25px rgba(0,0,0,0.35);' +
        'font-family:system-ui,-apple-system,sans-serif;font-size:13px;line-height:1.45;';
      document.body.appendChild(box);
    }
    box.innerHTML = '';
    const msg = document.createElement('div');
    msg.style.marginBottom = '8px';
    msg.innerHTML =
      '<strong style="color:#fca5a5;">⚠️ GPS / Location Error</strong><br>' +
      '<span>' + info.teMessage + '</span><br>' +
      '<span style="color:#cbd5e1;font-size:12px;">' + info.enMessage + '</span>';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;align-items:center;';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = '🔄 Retry / మళ్ళీ ప్రయత్నించండి';
    retryBtn.style.cssText =
      'background:#22c55e;color:#052e16;border:none;border-radius:8px;padding:6px 10px;' +
      'font-weight:700;font-size:12px;cursor:pointer;';
    retryBtn.onclick = function () {
      box.remove();
      if (typeof onRetry === 'function') onRetry();
    };

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.style.cssText =
      'background:transparent;color:#94a3b8;border:1px solid #475569;border-radius:8px;' +
      'padding:5px 9px;font-size:12px;cursor:pointer;';
    closeBtn.onclick = function () {
      box.remove();
    };

    row.appendChild(retryBtn);
    row.appendChild(closeBtn);
    box.appendChild(msg);
    box.appendChild(row);
  }

  function setNativeValue(el, val) {
    if (!el) return;
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findNearbyPincodeInput(targetEl) {
    const scope = targetEl.closest('form, section, .card, .modal, div') || document;
    const inputs = scope.querySelectorAll('input');
    for (let i = 0; i < inputs.length; i++) {
      const inp = inputs[i];
      if (inp === targetEl) continue;
      const meta = ((inp.id || '') + ' ' + (inp.name || '') + ' ' + (inp.placeholder || '')).toLowerCase();
      if (/pin|postal|zip|పిన్‌కోడ్/.test(meta)) return inp;
    }
    return null;
  }

  function isAddressInput(el) {
    if (!el || el.dataset.vegaGpsDone === '1') return false;
    const tag = el.tagName.toLowerCase();
    if (tag !== 'input' && tag !== 'textarea') return false;
    const type = (el.type || 'text').toLowerCase();
    if (/hidden|password|checkbox|radio|file|number|email|tel|date|time/.test(type)) return false;
    const meta = (
      (el.id || '') +
      ' ' +
      (el.name || '') +
      ' ' +
      (el.placeholder || '') +
      ' ' +
      (el.getAttribute('aria-label') || '')
    ).toLowerCase();
    if (/otp|phone|mobile|search|product|item|name|aadhaar|pan|vehicle|license|password/.test(meta)) {
      if (!/address|pickup|drop|location|street|house|చిరునామా|డెలివరీ/.test(meta)) return false;
    }
    return /address|pickup|drop|location|street|house|delivery|store|shop|చిరునామా|డెలివరీ|పిన్‌కోడ్/.test(meta);
  }

  function attachGpsButtons() {
    if (!document.body) return;
    const candidates = document.querySelectorAll('input, textarea');
    candidates.forEach(function (el) {
      if (!isAddressInput(el)) return;
      el.dataset.vegaGpsDone = '1';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vega-gps-fill-btn';
      btn.setAttribute('data-vega-gps-btn', '1');
      btn.textContent = '📍 Use Current GPS Location';
      btn.style.cssText =
        'display:inline-flex;align-items:center;gap:6px;margin-top:6px;margin-bottom:6px;' +
        'padding:6px 12px;border-radius:8px;border:1px solid #16a34a;background:#ecfdf5;' +
        'color:#166534;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit;';

      const statusSpan = document.createElement('span');
      statusSpan.style.cssText = 'display:block;font-size:11px;color:#475569;margin-bottom:4px;';

      async function handleDetect() {
        btn.disabled = true;
        btn.textContent = '📡 Detecting GPS...';
        try {
          const loc = await getPinLocation();
          const pinInput = findNearbyPincodeInput(el);
          if (pinInput && loc.pincode) {
            setNativeValue(pinInput, loc.pincode);
          }
          setNativeValue(el, loc.fullAddress);
          statusSpan.textContent =
            '✅ GPS: ' +
            loc.lat.toFixed(5) +
            ', ' +
            loc.lng.toFixed(5) +
            (loc.pincode ? ' • PIN: ' + loc.pincode : '');
          statusSpan.style.color = '#15803d';
          try {
            localStorage.setItem('vega_store_gps', JSON.stringify(loc));
          } catch (e) {}
          btn.textContent = '📍 GPS Location Updated';
        } catch (err) {
          btn.textContent = '📍 Use Current GPS Location';
          statusSpan.textContent = '⚠️ ' + (err.teMessage || 'GPS Error');
          statusSpan.style.color = '#dc2626';
          showGpsError(err, handleDetect);
        } finally {
          btn.disabled = false;
        }
      }

      btn.addEventListener('click', handleDetect);
      el.insertAdjacentElement('afterend', statusSpan);
      el.insertAdjacentElement('afterend', btn);
    });
  }

  function detectRiderId() {
    const keys = ['vega_rider_id', 'riderId', 'vega_phone', 'userPhone', 'phone'];
    for (let i = 0; i < keys.length; i++) {
      try {
        const val = localStorage.getItem(keys[i]);
        if (val && val.trim()) return val.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
      } catch (e) {}
    }
    const objKeys = ['vega_user', 'currentUser', 'loggedInRider', 'riderProfile'];
    for (let j = 0; j < objKeys.length; j++) {
      try {
        const parsed = safeParse(localStorage.getItem(objKeys[j]));
        if (parsed && (parsed.id || parsed.uid || parsed.phone)) {
          return String(parsed.id || parsed.uid || parsed.phone).replace(/[^a-zA-Z0-9_-]/g, '_');
        }
      } catch (e) {}
    }
    return 'rider_default';
  }

  function detectActiveOrderId() {
    const keys = ['vega_active_order_id', 'activeOrderId', 'currentOrderId'];
    for (let i = 0; i < keys.length; i++) {
      try {
        const val = localStorage.getItem(keys[i]);
        if (val && val.trim()) return val.trim();
      } catch (e) {}
    }
    return null;
  }

  function initRiderAutoSync() {
    const path = (location.pathname || '').toLowerCase();
    if (path.indexOf('rider') === -1) return;
    if (document.getElementById('vega-rider-gps-pill')) return;

    const pill = document.createElement('div');
    pill.id = 'vega-rider-gps-pill';
    pill.style.cssText =
      'position:fixed;bottom:14px;right:14px;z-index:9998;background:#0f172a;color:#fff;' +
      'border:1px solid #334155;border-radius:999px;padding:7px 12px;font-size:12px;' +
      'font-family:system-ui,sans-serif;display:flex;align-items:center;gap:8px;' +
      'box-shadow:0 6px 18px rgba(0,0,0,0.3);cursor:pointer;';
    pill.innerHTML = '<span>🛰️ Live GPS: Off</span>';
    document.body.appendChild(pill);

    let isLive = false;
    function toggleLive() {
      const riderId = detectRiderId();
      const orderId = detectActiveOrderId();
      if (!isLive) {
        isLive = true;
        pill.style.borderColor = '#22c55e';
        pill.innerHTML = '<span>🟢 Live GPS Syncing</span>';
        startLiveBroadcast(
          riderId,
          orderId,
          function (pos) {
            pill.innerHTML =
              '<span>🟢 GPS ' + pos.lat.toFixed(4) + ', ' + pos.lng.toFixed(4) + '</span>';
          },
          function (err) {
            isLive = false;
            pill.style.borderColor = '#ef4444';
            pill.innerHTML = '<span>🔴 GPS Off (Retry)</span>';
            showGpsError(err, toggleLive);
          }
        );
      } else {
        isLive = false;
        stopLiveBroadcast();
        pill.style.borderColor = '#334155';
        pill.innerHTML = '<span>🛰️ Live GPS: Off</span>';
      }
    }

    pill.addEventListener('click', toggleLive);

    try {
      if (localStorage.getItem('vega_rider_online') === 'true' || localStorage.getItem('riderOnline') === 'true') {
        toggleLive();
      }
    } catch (e) {}
  }

  function initLiveTrackingWidget() {
    const path = (location.pathname || '').toLowerCase();
    if (path.indexOf('customer') === -1 && path.indexOf('admin') === -1) return;
    if (document.getElementById('vega-live-track-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'vega-live-track-btn';
    btn.type = 'button';
    btn.textContent = '🛰️ Live GPS Track';
    btn.style.cssText =
      'position:fixed;bottom:14px;left:14px;z-index:9998;background:#0f172a;color:#fff;' +
      'border:1px solid #38bdf8;border-radius:999px;padding:8px 14px;font-size:12px;' +
      'font-weight:700;font-family:system-ui,sans-serif;cursor:pointer;' +
      'box-shadow:0 6px 18px rgba(0,0,0,0.3);';
    document.body.appendChild(btn);

    let panel = null;
    let unsub = null;

    function closePanel() {
      if (unsub) {
        unsub();
        unsub = null;
      }
      if (panel) {
        panel.remove();
        panel = null;
      }
    }

    btn.addEventListener('click', async function () {
      if (panel) {
        closePanel();
        return;
      }
      panel = document.createElement('div');
      panel.id = 'vega-live-track-panel';
      panel.style.cssText =
        'position:fixed;bottom:58px;left:14px;z-index:9999;width:320px;max-width:92vw;' +
        'background:#0f172a;color:#f8fafc;border:1px solid #38bdf8;border-radius:14px;' +
        'padding:14px;font-family:system-ui,sans-serif;font-size:13px;' +
        'box-shadow:0 12px 30px rgba(0,0,0,0.45);';
      panel.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<strong>🛰️ VegaDrop Live GPS</strong>' +
        '<button id="vega-track-close" type="button" style="background:none;border:none;color:#94a3b8;font-size:16px;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div id="vega-track-body" style="font-size:12px;color:#cbd5e1;">Loading live GPS...</div>';
      document.body.appendChild(panel);
      document.getElementById('vega-track-close').onclick = closePanel;

      const userPos = getLastPosition();
      unsub = subscribeLiveLocation('live_locations/riders', function (data) {
        const body = document.getElementById('vega-track-body');
        if (!body) return;
        if (!data) {
          body.innerHTML =
            'No active rider GPS broadcast yet.<br>' +
            (userPos
              ? 'Your GPS: ' + userPos.lat.toFixed(5) + ', ' + userPos.lng.toFixed(5)
              : 'Tap "Use Current GPS Location" to set your pin.');
          return;
        }
        const riders = Object.values(data).filter(function (r) {
          return r && typeof r.lat === 'number' && typeof r.lng === 'number';
        });
        if (!riders.length) {
          body.textContent = 'Waiting for rider GPS signal...';
          return;
        }
        riders.sort(function (a, b) {
          return (b.updatedAt || 0) - (a.updatedAt || 0);
        });
        const r = riders[0];
        let html =
          '<div><strong>Rider:</strong> ' + (r.riderId || 'Active Rider') + '</div>' +
          '<div><strong>Rider GPS:</strong> ' + r.lat.toFixed(5) + ', ' + r.lng.toFixed(5) + '</div>';
        if (userPos) {
          const metrics = calculateRouteMetrics(r.lat, r.lng, userPos.lat, userPos.lng, r.speed);
          html +=
            '<div><strong>Customer GPS:</strong> ' + userPos.lat.toFixed(5) + ', ' + userPos.lng.toFixed(5) + '</div>' +
            '<div><strong>Distance:</strong> ' + metrics.distanceKm + ' km • <strong>ETA:</strong> ~' + metrics.etaMinutes + ' mins</div>';
        }
        html +=
          '<div style="margin-top:8px;">' +
          '<button id="vega-open-gmaps-btn" type="button" style="width:100%;background:#2563eb;color:#fff;border:none;border-radius:8px;padding:8px;font-weight:700;cursor:pointer;">🗺️ Open Live Map / Google Maps Directions</button>' +
          '</div>';
        body.innerHTML = html;
        const mapBtn = document.getElementById('vega-open-gmaps-btn');
        if (mapBtn) {
          mapBtn.onclick = function () {
            if (userPos) {
              openTurnByTurnNavigation(userPos.lat, userPos.lng, r.lat, r.lng);
            } else {
              openTurnByTurnNavigation(r.lat, r.lng);
            }
          };
        }
      }, 5000);
    });
  }

  function trySilentAutoDetect() {
    if (!navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then(function (status) {
        if (status.state === 'granted') {
          getPinLocation().catch(function () {});
        }
      })
      .catch(function () {});
  }

  function initAll() {
    try {
      attachGpsButtons();
      initRiderAutoSync();
      initLiveTrackingWidget();
      trySilentAutoDetect();
      if (typeof MutationObserver !== 'undefined' && document.body) {
        let timer = null;
        const obs = new MutationObserver(function () {
          if (timer) clearTimeout(timer);
          timer = setTimeout(attachGpsButtons, 350);
        });
        obs.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  global.VegaGPS = {
    getCurrentPosition: getCurrentPosition,
    startWatching: startWatching,
    stopWatching: stopWatching,
    getLastPosition: getLastPosition,
    reverseGeocode: reverseGeocode,
    getPinLocation: getPinLocation,
    haversineKm: haversineKm,
    estimateEtaMinutes: estimateEtaMinutes,
    calculateRouteMetrics: calculateRouteMetrics,
    openTurnByTurnNavigation: openTurnByTurnNavigation,
    startLiveBroadcast: startLiveBroadcast,
    stopLiveBroadcast: stopLiveBroadcast,
    subscribeLiveLocation: subscribeLiveLocation,
    showGpsError: showGpsError,
    refreshButtons: attachGpsButtons
  };
})(window);
