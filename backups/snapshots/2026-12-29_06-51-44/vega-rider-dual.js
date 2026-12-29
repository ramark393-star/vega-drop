/* VEGADROP Rider/Driver Dual Mode, Vehicle KYC, OTP & Zero Cancellation Payout */
(function () {
  'use strict';

  var path = (window.location.pathname || '').toLowerCase();
  var isRider = path.includes('rider') || path.includes('driver');

  function getRiderMode() {
    return localStorage.getItem('vega_rider_mode') || 'passenger_rides';
  }

  function getKycState() {
    try { return JSON.parse(localStorage.getItem('vega_rider_vehicle_kyc') || '{}'); } catch (e) { return {}; }
  }

  function calculateRiderPayout(order) {
    if (!order) return 0;
    if (order.status === 'cancelled' || order.cancelled === true || order.cancelledBy) {
      return 0; // Strict Rule: Zero payout on cancellations
    }
    return Number(order.payout || 0);
  }

  function mountRiderDual() {
    if (!isRider || document.getElementById('vega-rider-dual-root')) return;

    var root = document.createElement('section');
    root.id = 'vega-rider-dual-root';
    root.style.maxWidth = '960px';
    root.style.margin = '14px auto';
    root.style.padding = '0 12px';

    function render() {
      var mode = getRiderMode();
      var kyc = getKycState();
      var activeRide = null;
      try { activeRide = JSON.parse(localStorage.getItem('vega_active_ride') || 'null'); } catch (e) {}

      root.innerHTML =
        '<div class="vega-eco-card">' +
          '<div class="vega-eco-header">' +
            '<h3 class="vega-eco-title">Rider Dual Mode Control</h3>' +
            '<span class="vega-eta-pill">' + (mode === 'passenger_rides' ? 'Passenger Rides' : 'Delivery Orders') + '</span>' +
          '</div>' +
          '<div class="vega-dual-toggle">' +
            '<button type="button" class="vega-dual-tab' + (mode === 'passenger_rides' ? ' active' : '') + '" data-mode="passenger_rides">Passenger Rides</button>' +
            '<button type="button" class="vega-dual-tab' + (mode === 'delivery_orders' ? ' active' : '') + '" data-mode="delivery_orders">Delivery Orders</button>' +
          '</div>' +
          '<div style="font-size:12px;color:#9ca3af;margin-bottom:10px;">' +
            (mode === 'passenger_rides'
              ? 'Accepting Bike Taxi, Auto & Cab passenger rides.'
              : 'Accepting Food, Grocery, Medical, Fashion & Parcel Drop deliveries.') +
          '</div>' +
          '<div style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;font-size:12px;color:#fca5a5;">' +
            '<strong>Policy:</strong> Zero payout on cancellations (Cancelled orders/rides strictly yield ₹0 payout).' +
          '</div>' +
        '</div>' +
        '<div class="vega-eco-card">' +
          '<div class="vega-eco-header">' +
            '<h3 class="vega-eco-title">Vehicle Type KYC Upload & Verification</h3>' +
            '<span class="vega-eta-pill">' + (kyc.status || 'Not Submitted') + '</span>' +
          '</div>' +
          '<div class="vega-pin-row">' +
            '<select id="vega-kyc-vehicle" class="vega-eco-select">' +
              '<option value="bike"' + (kyc.vehicleType === 'bike' ? ' selected' : '') + '>Bike / Two-Wheeler</option>' +
              '<option value="auto"' + (kyc.vehicleType === 'auto' ? ' selected' : '') + '>Auto Rickshaw</option>' +
              '<option value="cab"' + (kyc.vehicleType === 'cab' ? ' selected' : '') + '>Cab / Four-Wheeler</option>' +
              '<option value="parcel_ev"' + (kyc.vehicleType === 'parcel_ev' ? ' selected' : '') + '>Parcel / Delivery EV</option>' +
            '</select>' +
            '<input id="vega-kyc-rc" class="vega-eco-input" placeholder="RC / Vehicle Reg No." value="' + (kyc.rcNumber || '') + '">' +
          '</div>' +
          '<div class="vega-pin-row">' +
            '<input id="vega-kyc-dl" class="vega-eco-input" placeholder="Driving License Number" value="' + (kyc.dlNumber || '') + '">' +
            '<input id="vega-kyc-file" type="file" accept="image/*,.pdf" class="vega-eco-input">' +
          '</div>' +
          '<button type="button" id="vega-submit-kyc" class="vega-eco-btn">Upload & Verify Vehicle KYC</button>' +
        '</div>' +
        '<div class="vega-eco-card">' +
          '<div class="vega-eco-header">' +
            '<h3 class="vega-eco-title">4-Digit Ride Start OTP Confirmation</h3>' +
            '<span class="vega-eta-pill">' + (activeRide ? activeRide.status : 'Waiting for Ride') + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<input id="vega-rider-otp-input" class="vega-eco-input" maxlength="4" placeholder="Enter 4-Digit Customer OTP" style="max-width:220px;">' +
            '<button type="button" id="vega-verify-ride-otp" class="vega-eco-btn">Verify OTP & Start Ride</button>' +
            '<button type="button" id="vega-cancel-ride-zero" class="vega-sos-btn">Cancel Ride (₹0 Payout)</button>' +
          '</div>' +
          '<div id="vega-rider-otp-msg" style="font-size:12px;color:#93c5fd;margin-top:8px;"></div>' +
        '</div>';

      bindEvents();
    }

    function bindEvents() {
      root.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          localStorage.setItem('vega_rider_mode', btn.getAttribute('data-mode'));
          render();
        });
      });

      var kycBtn = root.querySelector('#vega-submit-kyc');
      if (kycBtn) {
        kycBtn.addEventListener('click', function () {
          var vType = root.querySelector('#vega-kyc-vehicle').value;
          var rc = (root.querySelector('#vega-kyc-rc').value || '').trim();
          var dl = (root.querySelector('#vega-kyc-dl').value || '').trim();
          var fileEl = root.querySelector('#vega-kyc-file');
          var fileName = fileEl && fileEl.files && fileEl.files[0] ? fileEl.files[0].name : 'uploaded_doc.pdf';
          if (!rc || !dl) {
            alert('Please enter both RC Number and Driving License Number.');
            return;
          }
          var payload = {
            vehicleType: vType,
            rcNumber: rc,
            dlNumber: dl,
            fileName: fileName,
            status: 'Verified',
            verifiedAt: new Date().toISOString()
          };
          localStorage.setItem('vega_rider_vehicle_kyc', JSON.stringify(payload));
          render();
        });
      }

      var otpBtn = root.querySelector('#vega-verify-ride-otp');
      if (otpBtn) {
        otpBtn.addEventListener('click', function () {
          var entered = (root.querySelector('#vega-rider-otp-input').value || '').trim();
          var msg = root.querySelector('#vega-rider-otp-msg');
          var activeRide = null;
          try { activeRide = JSON.parse(localStorage.getItem('vega_active_ride') || 'null'); } catch (e) {}
          if (!/^\d{4}$/.test(entered)) {
            if (msg) msg.textContent = 'Enter a valid 4-digit numeric OTP.';
            return;
          }
          if (activeRide && activeRide.otp && activeRide.otp !== entered) {
            if (msg) msg.textContent = 'Invalid OTP. Ask customer for the 4-digit Ride Start OTP.';
            return;
          }
          if (activeRide) {
            activeRide.status = 'in_transit';
            activeRide.otpVerifiedAt = new Date().toISOString();
            localStorage.setItem('vega_active_ride', JSON.stringify(activeRide));
          }
          if (msg) msg.textContent = '4-Digit OTP Confirmed! Ride is now In Transit.';
        });
      }

      var cancelBtn = root.querySelector('#vega-cancel-ride-zero');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          var activeRide = null;
          try { activeRide = JSON.parse(localStorage.getItem('vega_active_ride') || 'null'); } catch (e) {}
          if (activeRide) {
            activeRide.status = 'cancelled';
            activeRide.cancelled = true;
            activeRide.cancelledBy = 'rider';
            activeRide.payout = calculateRiderPayout(activeRide);
            localStorage.setItem('vega_active_ride', JSON.stringify(activeRide));
          }
          var msg = root.querySelector('#vega-rider-otp-msg');
          if (msg) msg.textContent = 'Ride Cancelled. Payout: ₹0 (Zero payout on cancellations rule).';
        });
      }
    }

    var target = document.querySelector('main') || document.body;
    target.insertBefore(root, target.firstChild);
    render();
  }

  window.VegaRiderDual = {
    mount: mountRiderDual,
    calculateRiderPayout: calculateRiderPayout,
    getRiderMode: getRiderMode
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountRiderDual);
  } else {
    mountRiderDual();
  }
})();
