/* Vega Drop Real-Time GPS & Geo-Tagging + Customer Form Cleanup */
(function () {
  if (window.__VEGA_GPS_LOADED__) return;
  window.__VEGA_GPS_LOADED__ = true;

  var STORAGE_KEY = 'vegadrop_gps_location';
  var riderWatchId = null;

  function isTelugu() {
    var lang = (localStorage.getItem('vegadrop_lang') || document.documentElement.lang || '').toLowerCase();
    var btn = document.querySelector('[data-lang-toggle], #langToggle, .lang-toggle');
    if (btn && /english|\ben\b/i.test(btn.textContent || '')) return true;
    return lang.indexOf('te') === 0;
  }

  function isCustomerPage() {
    return /customer\.html/i.test(location.pathname) || /VEGA DROP - Customer/i.test(document.title || '');
  }

  // 1. Remove Aadhaar/PAN Images & Number on Customer Page ONLY
  function cleanCustomerAadhaarPan() {
    if (!isCustomerPage()) return;
    var selectors = 'input, label, div, section, p, h3, h4, span, button';
    document.querySelectorAll(selectors).forEach(function (el) {
      if (el.dataset && el.dataset.vegaCleaned) return;
      var txt = (el.textContent || '').trim();
      var ph = (el.getAttribute && (el.getAttribute('placeholder') || el.getAttribute('name') || el.getAttribute('id') || '')) || '';

      // Hide Aadhaar/PAN text inputs & labels
      if (
        (el.tagName === 'INPUT' && el.type !== 'file' && /aadhaar|aadhar|pan/i.test(ph + ' ' + txt)) ||
        ((el.tagName === 'LABEL' || el.tagName === 'P' || el.tagName === 'H4') &&
          /aadhaar\s*\/\s*pan|aadhaar number|pan number|front\s*&\s*back\s*-\s*no\s*selfie/i.test(txt) &&
          txt.length < 120)
      ) {
        var box = el.closest('.form-group, .field-group, .kyc-field, .input-group') || el;
        box.style.display = 'none';
        box.dataset.vegaCleaned = '1';
      }

      // Hide Aadhaar/PAN Front & Back file upload containers
      if (el.tagName === 'INPUT' && el.type === 'file') {
        var parentCard = el.closest('.kyc-upload, .upload-box, .doc-upload, .form-group, .grid, div');
        var contextText = parentCard ? parentCard.textContent : '';
        if (/aadhaar|aadhar|pan|front image|back image|no selfie/i.test(contextText)) {
          if (parentCard && parentCard.tagName !== 'FORM' && parentCard.tagName !== 'BODY') {
            parentCard.style.display = 'none';
            parentCard.dataset.vegaCleaned = '1';
          } else {
            el.style.display = 'none';
          }
        }
      }

      // Rename "Submit Customer KYC" button to "Sign Up & Continue"
      if (el.tagName === 'BUTTON' && /submit customer kyc/i.test(txt)) {
        el.textContent = isTelugu() ? 'సైన్ అప్ & కొనసాగండి' : 'Sign Up & Continue';
        el.dataset.vegaCleaned = '1';
      }
    });
  }

  // 2. Multi-Sample High-Accuracy GPS Fix (Geo-Tagging)
  function getBestGeoFix(onProgress) {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        return reject(new Error('GPS not supported on this device/browser'));
      }
      var bestPos = null;
      var watchId = null;
      var settled = false;

      function finish(pos, err) {
        if (settled) return;
        settled = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        if (pos) resolve(pos);
        else reject(err || new Error('Unable to get GPS location'));
      }

      var timer = setTimeout(function () {
        if (bestPos) finish(bestPos);
        else {
          navigator.geolocation.getCurrentPosition(
            function (p) { finish(p); },
            function (e) { finish(null, e); },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
          );
        }
      }, 3500);

      watchId = navigator.geolocation.watchPosition(
        function (pos) {
          if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
            bestPos = pos;
            if (onProgress) onProgress(pos);
          }
          if (pos.coords.accuracy <= 15) {
            clearTimeout(timer);
            finish(pos);
          }
        },
        function (err) {
          if (err && err.code === 1) {
            clearTimeout(timer);
            finish(null, err);
          }
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    });
  }

  // 3. Full Reverse Geocoding (Nominatim + BigDataCloud Fallback)
  async function reverseGeocodeGeoTag(lat, lng, accuracy) {
    var parts = {
      dno: '',
      street: '',
      area: '',
      city: '',
      district: '',
      state: '',
      pincode: ''
    };

    try {
      var res = await fetch(
        'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
          encodeURIComponent(lat) +
          '&lon=' +
          encodeURIComponent(lng) +
          '&addressdetails=1&zoom=18&namedetails=1',
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        var data = await res.json();
        var a = data.address || {};
        parts.dno = a.house_number || a.building || a.amenity || a.plot || '';
        parts.street = a.road || a.pedestrian || a.footway || a.street || '';
        parts.area =
          a.neighbourhood || a.suburb || a.residential || a.quarter || a.hamlet || a.locality || '';
        parts.city = a.city || a.town || a.village || a.municipality || '';
        parts.district = a.state_district || a.county || '';
        parts.state = a.state || '';
        parts.pincode = a.postcode || '';
      }
    } catch (e) {}

    if (!parts.city || !parts.pincode) {
      try {
        var bdc = await fetch(
          'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
            encodeURIComponent(lat) +
            '&longitude=' +
            encodeURIComponent(lng) +
            '&localityLanguage=en'
        );
        if (bdc.ok) {
          var b = await bdc.json();
          parts.area = parts.area || b.locality || '';
          parts.city = parts.city || b.city || b.principalSubdivision || '';
          parts.state = parts.state || b.principalSubdivision || '';
          parts.pincode = parts.pincode || b.postcode || '';
        }
      } catch (e2) {}
    }

    var addrItems = [];
    if (parts.dno) addrItems.push('D.No: ' + parts.dno);
    if (parts.street) addrItems.push(parts.street);
    if (parts.area && addrItems.indexOf(parts.area) === -1) addrItems.push(parts.area);
    if (parts.city && addrItems.indexOf(parts.city) === -1) addrItems.push(parts.city);
    if (parts.district && parts.district !== parts.city) addrItems.push(parts.district);
    if (parts.state) addrItems.push(parts.state);

    var formatted = addrItems.join(', ');
    if (parts.pincode) formatted += (formatted ? ' - ' : '') + parts.pincode;
    if (!formatted) formatted = 'GPS Location (' + lat.toFixed(6) + ', ' + lng.toFixed(6) + ')';

    return {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      accuracy: Math.round(accuracy || 0),
      dno: parts.dno,
      pincode: parts.pincode,
      fullAddress: formatted,
      mapUrl: 'https://www.google.com/maps?q=' + lat + ',' + lng,
      geoTaggedAt: new Date().toISOString()
    };
  }

  function saveGeoTag(geo) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(geo));
      if (window.firebase && firebase.database) {
        var uid = localStorage.getItem('vegadrop_user_phone') || 'guest_' + Date.now();
        firebase.database().ref('geo_tags/' + uid).set(geo);
      }
    } catch (e) {}
  }

  // 4. Attach Clean Geo-Tag Button & Card to Address Inputs
  function enhanceAddressFields() {
    var fields = document.querySelectorAll('textarea, input[type="text"], input:not([type])');
    fields.forEach(function (field) {
      if (field.dataset.vegaGpsBound) return;
      if (field.offsetParent === null) return;
      var meta = (
        (field.placeholder || '') +
        ' ' +
        (field.name || '') +
        ' ' +
        (field.id || '') +
        ' ' +
        (field.getAttribute('aria-label') || '')
      ).toLowerCase();
      var prevLabel = field.previousElementSibling ? field.previousElementSibling.textContent.toLowerCase() : '';
      var combined = meta + ' ' + prevLabel;

      if (!/address|చిరునామా|pincode|పిన్‌కోడ్|pickup|drop|location|లొకేషన్|store|shop/.test(combined)) return;
      if (/email|password|otp|aadhaar|aadhar|pan|name|phone|mobile|search/.test(combined) && !/address|చిరునామా|pickup|drop|location|లొకేషన్/.test(combined)) return;

      field.dataset.vegaGpsBound = '1';

      var wrap = document.createElement('div');
      wrap.style.cssText = 'margin:6px 0 8px 0;display:flex;flex-direction:column;gap:6px;';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = isTelugu() ? '📍 ప్రస్తుత లొకేషన్ వాడండి (Geo-Tag)' : '📍 Use Current Location (Geo-Tag)';
      btn.style.cssText =
        'align-self:flex-start;background:#0f766e;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 2px 6px rgba(15,118,110,0.25);';

      var tagCard = document.createElement('div');
      tagCard.style.cssText =
        'display:none;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:8px 10px;font-size:12px;color:#14532d;';

      btn.addEventListener('click', async function () {
        var origText = btn.textContent;
        btn.disabled = true;
        btn.textContent = isTelugu() ? '🛰️ కచ్చితమైన GPS గుర్తిస్తోంది...' : '🛰️ Locking High-Accuracy GPS...';
        try {
          var pos = await getBestGeoFix(function (p) {
            btn.textContent =
              (isTelugu() ? '🛰️ GPS ఖచ్చితత్వం: ±' : '🛰️ GPS Accuracy: ±') +
              Math.round(p.coords.accuracy) +
              'm...';
          });
          var geo = await reverseGeocodeGeoTag(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          field.value = geo.fullAddress;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          field.dispatchEvent(new Event('change', { bubbles: true }));
          saveGeoTag(geo);

          tagCard.style.display = 'block';
          tagCard.innerHTML =
            '<div style="font-weight:700;margin-bottom:4px;">✅ Geo-Tagged: ' +
            geo.lat +
            ', ' +
            geo.lng +
            ' (±' +
            geo.accuracy +
            'm)</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">' +
            '<input type="text" placeholder="D.No / Landmark" value="' +
            (geo.dno || '') +
            '" style="flex:1;min-width:120px;padding:5px 8px;border:1px solid #4ade80;border-radius:6px;font-size:12px;" />' +
            '<button type="button" data-apply-dno style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;">Apply D.No</button>' +
            '<a href="' +
            geo.mapUrl +
            '" target="_blank" rel="noopener" style="color:#0369a1;font-weight:600;text-decoration:underline;font-size:12px;">🗺️ View Map</a>' +
            '</div>';

          var dnoInput = tagCard.querySelector('input');
          var applyBtn = tagCard.querySelector('[data-apply-dno]');
          applyBtn.addEventListener('click', function () {
            var val = (dnoInput.value || '').trim();
            if (!val) return;
            var cleaned = field.value.replace(/^D\.No:\s*[^,]*,\s*/i, '');
            field.value = 'D.No: ' + val + ', ' + cleaned;
            geo.dno = val;
            geo.fullAddress = field.value;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
            saveGeoTag(geo);
          });
        } catch (err) {
          alert(
            isTelugu()
              ? 'దయచేసి మీ మొబైల్/బ్రౌజర్ Settings లో Location (GPS) ఆన్ చేసి మళ్లీ ప్రయత్నించండి.'
              : 'Please turn ON Device/Browser Location (GPS) permission in Settings and try again.'
          );
        } finally {
          btn.disabled = false;
          btn.textContent = origText;
        }
      });

      wrap.appendChild(btn);
      field.parentNode.insertBefore(wrap, field);
      field.parentNode.insertBefore(tagCard, field.nextSibling);
    });
  }

  // 5. Public VegaGPS API (Rider Live Watch & Distance Helpers)
  window.VegaGPS = {
    getSaved: function () {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      } catch (e) {
        return null;
      }
    },
    haversineKm: function (lat1, lon1, lat2, lon2) {
      var R = 6371;
      var dLat = ((lat2 - lat1) * Math.PI) / 180;
      var dLon = ((lon2 - lon1) * Math.PI) / 180;
      var a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    },
    startRiderWatch: function (riderId) {
      if (!navigator.geolocation || riderWatchId !== null) return;
      var id = riderId || localStorage.getItem('vegadrop_rider_id') || 'rider_live';
      riderWatchId = navigator.geolocation.watchPosition(
        function (pos) {
          var payload = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speed: pos.coords.speed || 0,
            heading: pos.coords.heading || 0,
            accuracy: Math.round(pos.coords.accuracy || 0),
            updatedAt: Date.now()
          };
          localStorage.setItem('vegadrop_rider_live_gps', JSON.stringify(payload));
          try {
            if (window.firebase && firebase.database) {
              firebase.database().ref('live_locations/riders/' + id).set(payload);
            }
          } catch (e) {}
        },
        function () {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    },
    stopRiderWatch: function () {
      if (riderWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(riderWatchId);
        riderWatchId = null;
      }
    },
    openMap: function (lat, lng) {
      window.open('https://www.google.com/maps?q=' + lat + ',' + lng, '_blank', 'noopener');
    }
  };

  function runAll() {
    cleanCustomerAadhaarPan();
    enhanceAddressFields();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
  new MutationObserver(runAll).observe(document.documentElement, { childList: true, subtree: true });
})();
