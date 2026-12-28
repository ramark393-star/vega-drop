(function (global) {
  'use strict';

  const RTDB_BASE = 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app';
  const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
  const GEO_OPTIONS = {
    enableHighAccuracy: true,
    maximumAge: 3000,
    timeout: 10000
  };
  const BROADCAST_INTERVAL_MS = 4000;
  const DEFAULT_BASE_DELIVERY_FEE = 20;
  const DEFAULT_PER_KM_FEE = 8;
  const AVG_DELIVERY_SPEED_KMH = 25;

  let watchId = null;
  let lastPosition = null;
  let broadcastTimer = null;
  let activeBroadcastTarget = null;
  let cachedSettings = null;

  function toNumber(val, fallback) {
    const num = Number(val);
    return Number.isFinite(num) ? num : fallback;
  }

  function formatCoords(position) {
    const c = position && position.coords ? position.coords : {};
    return {
      lat: c.latitude,
      lng: c.longitude,
      accuracy: c.accuracy != null ? c.accuracy : null,
      speed: c.speed != null ? c.speed : null,
      heading: c.heading != null ? c.heading : null,
      timestamp: position && position.timestamp ? position.timestamp : Date.now()
    };
  }

  async function rtdbGet(path) {
    const res = await fetch(`${RTDB_BASE}/${path}.json`);
    if (!res.ok) throw new Error(`RTDB GET failed (${res.status}) for ${path}`);
    return res.json();
  }

  async function rtdbPut(path, data) {
    const res = await fetch(`${RTDB_BASE}/${path}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`RTDB PUT failed (${res.status}) for ${path}`);
    return res.json();
  }

  function ensureWatch(onUpdate, onError) {
    if (!global.navigator || !global.navigator.geolocation) {
      if (typeof onError === 'function') {
        onError(new Error('Geolocation is not supported by this browser.'));
      }
      return null;
    }
    if (watchId !== null) {
      return watchId;
    }
    watchId = global.navigator.geolocation.watchPosition(
      function (pos) {
        lastPosition = formatCoords(pos);
        if (typeof onUpdate === 'function') {
          onUpdate(lastPosition);
        }
      },
      function (err) {
        if (typeof onError === 'function') {
          onError(err);
        }
      },
      GEO_OPTIONS
    );
    return watchId;
  }

  function clearWatch() {
    if (watchId !== null && global.navigator && global.navigator.geolocation) {
      global.navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
  }

  function getCurrentCoords() {
    return new Promise(function (resolve, reject) {
      if (!global.navigator || !global.navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }
      if (lastPosition && Date.now() - lastPosition.timestamp <= GEO_OPTIONS.maximumAge) {
        resolve(Object.assign({}, lastPosition));
        return;
      }
      global.navigator.geolocation.getCurrentPosition(
        function (pos) {
          lastPosition = formatCoords(pos);
          resolve(Object.assign({}, lastPosition));
        },
        function (err) {
          reject(err);
        },
        GEO_OPTIONS
      );
    });
  }

  async function reverseGeocode(lat, lng) {
    const url = `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) {
      throw new Error(`Nominatim reverse geocode failed (${res.status})`);
    }
    const data = await res.json();
    const addr = data && data.address ? data.address : {};
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.town ||
      addr.village ||
      addr.city ||
      '';
    const landmark =
      data.name ||
      addr.amenity ||
      addr.building ||
      addr.shop ||
      addr.road ||
      '';

    return {
      area: area,
      landmark: landmark,
      displayName: data && data.display_name ? data.display_name : '',
      address: addr
    };
  }

  async function getPinLocation() {
    const coords = await getCurrentCoords();
    let geoInfo = {
      area: '',
      landmark: '',
      displayName: '',
      address: {}
    };
    try {
      geoInfo = await reverseGeocode(coords.lat, coords.lng);
    } catch (e) {
      // Fallback gracefully if reverse geocoding is unavailable
    }
    return Object.assign({}, coords, geoInfo);
  }

  function startLiveBroadcast(entityId, role) {
    if (!entityId || !role) {
      throw new Error('entityId and role are required for live broadcast.');
    }
    stopLiveBroadcast();

    const safeRole = encodeURIComponent(String(role).trim());
    const safeId = encodeURIComponent(String(entityId).trim());
    const path = `vega_live_gps/${safeRole}/${safeId}`;
    activeBroadcastTarget = path;

    ensureWatch();

    const pushUpdate = async function () {
      if (!activeBroadcastTarget) return;
      try {
        const coords = lastPosition || (await getCurrentCoords());
        await rtdbPut(activeBroadcastTarget, {
          lat: coords.lat,
          lng: coords.lng,
          accuracy: coords.accuracy,
          speed: coords.speed,
          heading: coords.heading,
          timestamp: coords.timestamp || Date.now(),
          entityId: String(entityId),
          role: String(role)
        });
      } catch (e) {
        // Ignore transient push errors; next 4s tick will retry
      }
    };

    pushUpdate();
    broadcastTimer = global.setInterval(pushUpdate, BROADCAST_INTERVAL_MS);
  }

  function stopLiveBroadcast() {
    if (broadcastTimer !== null) {
      global.clearInterval(broadcastTimer);
      broadcastTimer = null;
    }
    activeBroadcastTarget = null;
    clearWatch();
  }

  function subscribeLiveLocation(role, entityId, callback) {
    if (!role || !entityId || typeof callback !== 'function') {
      throw new Error('role, entityId, and callback are required.');
    }
    const safeRole = encodeURIComponent(String(role).trim());
    const safeId = encodeURIComponent(String(entityId).trim());
    const path = `vega_live_gps/${safeRole}/${safeId}`;
    let active = true;

    const poll = async function () {
      if (!active) return;
      try {
        const data = await rtdbGet(path);
        if (active && data) {
          callback(data);
        }
      } catch (e) {
        // Keep polling on transient network errors
      }
    };

    poll();
    const timer = global.setInterval(poll, BROADCAST_INTERVAL_MS);

    return function unsubscribe() {
      active = false;
      global.clearInterval(timer);
    };
  }

  function haversineDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = function (deg) {
      return (deg * Math.PI) / 180;
    };
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async function loadPlatformSettings() {
    try {
      const settings = await rtdbGet('vega_platform_settings');
      if (settings && typeof settings === 'object') {
        cachedSettings = settings;
        return settings;
      }
    } catch (e) {
      // Use cached or fallback settings
    }
    return cachedSettings || {};
  }

  async function calculateRouteMetrics(lat1, lng1, lat2, lng2) {
    const pLat1 = toNumber(lat1, 0);
    const pLng1 = toNumber(lng1, 0);
    const pLat2 = toNumber(lat2, 0);
    const pLng2 = toNumber(lng2, 0);

    const distanceKm = Number(haversineDistanceKm(pLat1, pLng1, pLat2, pLng2).toFixed(2));
    const etaMinutes = Math.max(1, Math.round((distanceKm / AVG_DELIVERY_SPEED_KMH) * 60));

    const settings = await loadPlatformSettings();
    const baseDeliveryFee = toNumber(settings.baseDeliveryFee, DEFAULT_BASE_DELIVERY_FEE);
    const perKmFee = toNumber(settings.perKmFee, DEFAULT_PER_KM_FEE);
    const deliveryFee = Math.round(baseDeliveryFee + distanceKm * perKmFee);

    return {
      distanceKm: distanceKm,
      etaMinutes: etaMinutes,
      deliveryFee: deliveryFee,
      baseDeliveryFee: baseDeliveryFee,
      perKmFee: perKmFee
    };
  }

  function openTurnByTurnNavigation(destLat, destLng, label) {
    const lat = toNumber(destLat, null);
    const lng = toNumber(destLng, null);
    if (lat === null || lng === null) {
      throw new Error('Valid destination coordinates are required.');
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${lat},${lng}`
    )}&travelmode=driving`;
    if (typeof global.open === 'function') {
      const win = global.open(url, '_blank', 'noopener,noreferrer');
      if (!win && global.location) {
        global.location.href = url;
      }
    }
    return { url: url, label: label || '' };
  }

  const VegaGPS = {
    GEO_OPTIONS: GEO_OPTIONS,
    BROADCAST_INTERVAL_MS: BROADCAST_INTERVAL_MS,
    startWatching: ensureWatch,
    stopWatching: clearWatch,
    getLastPosition: function () {
      return lastPosition ? Object.assign({}, lastPosition) : null;
    },
    getPinLocation: getPinLocation,
    startLiveBroadcast: startLiveBroadcast,
    stopLiveBroadcast: stopLiveBroadcast,
    subscribeLiveLocation: subscribeLiveLocation,
    calculateRouteMetrics: calculateRouteMetrics,
    openTurnByTurnNavigation: openTurnByTurnNavigation
  };

  global.VegaGPS = VegaGPS;
})(typeof window !== 'undefined' ? window : globalThis);
