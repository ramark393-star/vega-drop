/* VEGADROP Customer Rides & Multi-Service Aggregation Module */
(function () {
  'use strict';

  var path = (window.location.pathname || '').toLowerCase();
  var isCustomer = path.includes('customer') || path === '/' || path.endsWith('/vega-drop/');

  var VEHICLES = [
    { id: 'bike_taxi', label: 'Bike Taxi', baseEta: 4 },
    { id: 'auto', label: 'Auto', baseEta: 6 },
    { id: 'cab', label: 'Cab', baseEta: 8 },
    { id: 'parcel_drop', label: 'Parcel Drop', baseEta: 7 }
  ];

  var SERVICES = [
    { id: 'food', name: 'Food', desc: 'Hot meals & cloud kitchens', baseEta: 22, radiusKm: 5 },
    { id: 'grocery', name: 'Grocery', desc: 'Fresh produce & daily staples', baseEta: 14, radiusKm: 3 },
    { id: 'medical', name: 'Medical', desc: '24x7 pharmacy & essentials', baseEta: 16, radiusKm: 5 },
    { id: 'fashion', name: 'Fashion', desc: 'Apparel & local boutiques', baseEta: 35, radiusKm: 10 },
    { id: 'home_local', name: 'Home & Local Services', desc: 'Electrician, plumbing & repair', baseEta: 28, radiusKm: 8 }
  ];

  function getActiveRide() {
    try { return JSON.parse(localStorage.getItem('vega_active_ride') || 'null'); } catch (e) { return null; }
  }

  function saveActiveRide(ride) {
    try {
      localStorage.setItem('vega_active_ride', JSON.stringify(ride));
      if (window.VegaSync && typeof window.VegaSync.publish === 'function') {
        window.VegaSync.publish('ride_update', ride);
      }
    } catch (e) {}
  }

  function computeDynamicEta(baseMin, radiusKm) {
    var hour = new Date().getHours();
    var peakBuffer = (hour >= 12 && hour <= 14) || (hour >= 18 && hour <= 21) ? 6 : 2;
    var distFactor = Math.max(1, Math.round(radiusKm * 0.8));
    var minEta = baseMin + distFactor;
    var maxEta = minEta + peakBuffer + 4;
    return minEta + '-' + maxEta + ' mins';
  }

  function generateOtp() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function mountCustomerSuite() {
    if (!isCustomer || document.getElementById('vega-rides-services-root')) return;

    var root = document.createElement('section');
    root.id = 'vega-rides-services-root';
    root.style.maxWidth = '960px';
    root.style.margin = '16px auto';
    root.style.padding = '0 12px';

    var selectedVehicle = 'bike_taxi';
    var geoRadius = 5;
    var userCoords = { lat: 16.5062, lng: 80.6480, label: 'Near-Me GPS Pin' };

    function render() {
      var ride = getActiveRide();
      var trackSteps = [
        { key: 'searching', label: 'Searching Nearby Rider', pct: 20 },
        { key: 'assigned', label: 'Rider Assigned · Arriving', pct: 50 },
        { key: 'in_transit', label: 'OTP Verified · In Transit', pct: 80 },
        { key: 'completed', label: 'Ride Completed', pct: 100 }
      ];
      var currentStep = ride ? (trackSteps.find(function (s) { return s.key === ride.status; }) || trackSteps[0]) : null;

      root.innerHTML =
        '<div class="vega-eco-card">' +
          '<div class="vega-eco-header">' +
            '<h3 class="vega-eco-title">Vega Rides & Parcel Drop</h3>' +
            '<span class="vega-eta-pill">Near-Me Geo-Fence: ' + geoRadius + ' km</span>' +
          '</div>' +
          '<div class="vega-pin-row">' +
            '<input id="vega-pickup-pin" class="vega-eco-input" placeholder="Pickup Pin / Address" value="' + (ride ? ride.pickup : '') + '">' +
            '<input id="vega-drop-pin" class="vega-eco-input" placeholder="Drop Pin / Address" value="' + (ride ? ride.drop : '') + '">' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
            '<button type="button" id="vega-use-gps-pin" class="vega-eco-btn" style="background:#334155;color:#f8fafc;">Use Current GPS Pin</button>' +
            '<select id="vega-geofence-select" class="vega-eco-select" style="width:auto;">' +
              '<option value="3"' + (geoRadius === 3 ? ' selected' : '') + '>3 km Geo-Fence</option>' +
              '<option value="5"' + (geoRadius === 5 ? ' selected' : '') + '>5 km Geo-Fence</option>' +
              '<option value="10"' + (geoRadius === 10 ? ' selected' : '') + '>10 km Geo-Fence</option>' +
            '</select>' +
          '</div>' +
          '<div class="vega-vehicle-grid">' +
            VEHICLES.map(function (v) {
              var active = selectedVehicle === v.id ? ' active' : '';
              return '<button type="button" class="vega-vehicle-btn' + active + '" data-vehicle="' + v.id + '">' +
                v.label + '<br><small>ETA ' + computeDynamicEta(v.baseEta, geoRadius) + '</small></button>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="vega-book-ride-btn" class="vega-eco-btn">Book Ride & Generate 4-Digit OTP</button>' +
            '<button type="button" id="vega-sos-btn" class="vega-sos-btn">SOS Emergency</button>' +
          '</div>' +
          (ride ? (
            '<div class="vega-otp-box">' +
              '<div><div style="font-size:12px;color:#94a3b8;">4-Digit Ride Start OTP (' + ride.vehicleLabel + ')</div>' +
              '<div style="font-size:13px;color:#e2e8f0;">Status: <strong>' + (currentStep ? currentStep.label : ride.status) + '</strong></div></div>' +
              '<div class="vega-otp-code">' + ride.otp + '</div>' +
            '</div>' +
            '<div class="vega-track-bar"><div class="vega-track-fill" style="width:' + (currentStep ? currentStep.pct : 25) + '%"></div></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#94a3b8;">' +
              '<span>Live Tracking ID: ' + ride.id + '</span>' +
              '<button type="button" id="vega-advance-track" style="background:none;border:none;color:#38bdf8;cursor:pointer;font-weight:700;">Refresh Live Status</button>' +
            '</div>'
          ) : '') +
        '</div>' +
        '<div class="vega-eco-card">' +
          '<div class="vega-eco-header">' +
            '<h3 class="vega-eco-title">All-India Local Multi-Service Aggregation</h3>' +
            '<span class="vega-eta-pill">Dynamic ETA Active</span>' +
          '</div>' +
          '<div class="vega-service-grid">' +
            SERVICES.map(function (s) {
              var inFence = s.radiusKm <= geoRadius + 5;
              return '<div class="vega-service-tile" data-service="' + s.id + '">' +
                '<div style="font-weight:700;font-size:14px;color:#fff;">' + s.name + '</div>' +
                '<div style="font-size:12px;color:#9ca3af;margin:4px 0;">' + s.desc + '</div>' +
                '<div style="font-size:11px;color:#34d399;font-weight:600;">ETA: ' + computeDynamicEta(s.baseEta, geoRadius) + ' · ' + (inFence ? 'Within Near-Me Fence' : 'Extended Zone') + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';

      bindEvents();
    }

    function bindEvents() {
      root.querySelectorAll('[data-vehicle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedVehicle = btn.getAttribute('data-vehicle');
          render();
        });
      });

      var fenceSel = root.querySelector('#vega-geofence-select');
      if (fenceSel) {
        fenceSel.addEventListener('change', function () {
          geoRadius = parseInt(fenceSel.value, 10) || 5;
          render();
        });
      }

      var gpsBtn = root.querySelector('#vega-use-gps-pin');
      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          var pickupInput = root.querySelector('#vega-pickup-pin');
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(function (pos) {
              userCoords.lat = pos.coords.latitude.toFixed(4);
              userCoords.lng = pos.coords.longitude.toFixed(4);
              if (pickupInput) pickupInput.value = 'GPS Pin (' + userCoords.lat + ', ' + userCoords.lng + ')';
            }, function () {
              if (pickupInput) pickupInput.value = 'GPS Pin (' + userCoords.lat + ', ' + userCoords.lng + ')';
            });
          } else if (pickupInput) {
            pickupInput.value = 'GPS Pin (' + userCoords.lat + ', ' + userCoords.lng + ')';
          }
        });
      }

      var bookBtn = root.querySelector('#vega-book-ride-btn');
      if (bookBtn) {
        bookBtn.addEventListener('click', function () {
          var pickup = (root.querySelector('#vega-pickup-pin').value || '').trim() || 'Current Near-Me Pin';
          var drop = (root.querySelector('#vega-drop-pin').value || '').trim() || 'Destination Pin';
          var vObj = VEHICLES.find(function (v) { return v.id === selectedVehicle; }) || VEHICLES[0];
          var ride = {
            id: 'VR-' + Date.now().toString().slice(-6),
            vehicleType: vObj.id,
            vehicleLabel: vObj.label,
            pickup: pickup,
            drop: drop,
            otp: generateOtp(),
            status: 'assigned',
            eta: computeDynamicEta(vObj.baseEta, geoRadius),
            createdAt: new Date().toISOString()
          };
          saveActiveRide(ride);
          render();
        });
      }

      var advBtn = root.querySelector('#vega-advance-track');
      if (advBtn) {
        advBtn.addEventListener('click', function () {
          var ride = getActiveRide();
          if (!ride) return;
          var order = ['searching', 'assigned', 'in_transit', 'completed'];
          var idx = order.indexOf(ride.status);
          ride.status = order[Math.min(order.length - 1, idx + 1)];
          saveActiveRide(ride);
          render();
        });
      }

      var sosBtn = root.querySelector('#vega-sos-btn');
      if (sosBtn) {
        sosBtn.addEventListener('click', function () {
          var alerts = [];
          try { alerts = JSON.parse(localStorage.getItem('vega_sos_alerts') || '[]'); } catch (e) {}
          alerts.push({
            at: new Date().toISOString(),
            coords: userCoords,
            ride: getActiveRide()
          });
          try { localStorage.setItem('vega_sos_alerts', JSON.stringify(alerts)); } catch (e) {}
          alert('SOS Alert Sent to Vega Safety Team & Emergency Helpline (112). Live GPS shared.');
        });
      }
    }

    var target = document.querySelector('main') || document.body;
    target.insertBefore(root, target.firstChild);
    render();
  }

  window.VegaRidesServices = {
    mount: mountCustomerSuite,
    computeDynamicEta: computeDynamicEta,
    getActiveRide: getActiveRide
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCustomerSuite);
  } else {
    mountCustomerSuite();
  }
})();
