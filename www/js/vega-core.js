(function (global) {
  "use strict";

  var RTDB_ROOT = ((typeof window !== 'undefined' && ((window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || window.FIREBASE_RTDB_URL)) || 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  var RTDB_BASE = RTDB_ROOT + "/pilotState";
  var RTDB_URL = RTDB_BASE + ".json";
  var VEGA_OTP_API = "https://" + "script.google." + "com/macros/s/AKfycbyww0ixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";

  var STORAGE_KEY = "vega_drop_pilot_state_v1";
  var RIDER_LOCAL_KEY = "vega_drop_rider_bundle_v2";
  var MAX_QUEUE = 10;
  var DELIVERY_STEPS = [
    { step: 1, key: "ARRIVED_HOTEL", label: "Arrived at Hotel" },
    { step: 2, key: "PICKED_UP", label: "Picked Up Order" },
    { step: 3, key: "ARRIVED_CUSTOMER", label: "Arrived at Customer" },
    { step: 4, key: "OTP_VERIFIED", label: "OTP Verified" },
    { step: 5, key: "DELIVERED", label: "Delivered" }
  ];

  var state = {
    dutyOn: false,
    services: { BIKE: true, FOOD: true, GROCERY: true, PARCEL: true },
    metrics: { todayEarnings: 0, walletBalance: 0, tripsCount: 0, totalKm: 0 },
    ordersQueue: [],
    activeOrders: [],
    stackCandidates: [],
    notifications: [],
    pollTimer: null
  };

  var listeners = [];

  function emit() {
    listeners.forEach(function (fn) {
      try { fn(getSnapshot()); } catch (e) {}
    });
  }

  function loadLocal() {
    try {
      var raw = global.localStorage.getItem(RIDER_LOCAL_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed.services) state.services = parsed.services;
        if (parsed.metrics) state.metrics = parsed.metrics;
      }
    } catch (e) {}
  }

  function saveLocal() {
    try {
      global.localStorage.setItem(RIDER_LOCAL_KEY, JSON.stringify({
        services: state.services,
        metrics: state.metrics
      }));
    } catch (e) {}
  }

  function getEnabledServices() {
    return Object.keys(state.services).filter(function (k) { return !!state.services[k]; });
  }

  function hasAnyServiceEnabled() {
    return getEnabledServices().length > 0;
  }

  function setServiceEnabled(serviceKey, enabled) {
    if (state.services.hasOwnProperty(serviceKey)) {
      state.services[serviceKey] = !!enabled;
      saveLocal();
      if (state.dutyOn && !hasAnyServiceEnabled()) {
        forceDutyOff();
      } else {
        emit();
      }
    }
  }

  function canGoDutyOn() {
    return hasAnyServiceEnabled();
  }

  function setDutyOn() {
    if (!canGoDutyOn()) {
      return { ok: false, reason: "NO_SERVICE_ENABLED" };
    }
    state.dutyOn = true;
    startPolling();
    fetchOrdersNow();
    emit();
    return { ok: true };
  }

  function forceDutyOff() {
    state.dutyOn = false;
    stopPolling();
    state.ordersQueue = [];
    state.stackCandidates = [];
    emit();
  }

  function stopPolling() {
    if (state.pollTimer) {
      global.clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    state.pollTimer = global.setInterval(function () {
      if (state.dutyOn) {
        fetchOrdersNow();
      } else {
        stopPolling();
      }
    }, 6000);
  }

  function normalizeOrder(id, raw) {
    var svc = String((raw && (raw.service || raw.type || raw.category)) || "FOOD").toUpperCase();
    if (["BIKE", "FOOD", "GROCERY", "PARCEL"].indexOf(svc) === -1) svc = "FOOD";
    return {
      id: id,
      service: svc,
      vendor: (raw && (raw.shopName || raw.hotelName || raw.pickupName)) || "Partner Outlet",
      pickup: (raw && (raw.pickupAddress || raw.pickup || raw.shopAddress)) || "Pickup Point",
      drop: (raw && (raw.dropAddress || raw.drop || raw.customerAddress)) || "Customer Location",
      earnings: Number((raw && (raw.riderEarning || raw.payout || raw.fare)) || 45),
      distanceKm: Number((raw && (raw.distanceKm || raw.km)) || 2.8),
      paymentMode: String((raw && (raw.paymentMode || raw.paymentType)) || "UPI").toUpperCase(),
      otp: String((raw && (raw.otp || raw.deliveryOtp)) || "1234"),
      status: String((raw && raw.status) || "READY").toUpperCase(),
      step: Number((raw && raw.riderStep) || 0)
    };
  }

  function fetchOrdersNow() {
    if (!state.dutyOn) {
      state.ordersQueue = [];
      state.stackCandidates = [];
      emit();
      return Promise.resolve([]);
    }
    var enabled = getEnabledServices();
    return global.fetch(RTDB_URL)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!state.dutyOn) return [];
        var ordersObj = (data && data.orders) ? data.orders : {};
        var queue = [];
        var stackList = [];
        var activeIds = state.activeOrders.map(function (o) { return o.id; });

        Object.keys(ordersObj).forEach(function (key) {
          var o = normalizeOrder(key, ordersObj[key]);
          if (enabled.indexOf(o.service) === -1) return;
          if (activeIds.indexOf(o.id) !== -1) return;
          if (o.status === "DELIVERED" || o.status === "CANCELLED") return;

          if (queue.length < MAX_QUEUE) {
            queue.push(o);
          }
          if (state.activeOrders.length > 0 && (o.status === "READY" || o.status === "PACKED") && stackList.length < 3) {
            stackList.push(o);
          }
        });

        var prevCount = state.ordersQueue.length;
        state.ordersQueue = queue;
        state.stackCandidates = stackList;
        if (queue.length > prevCount && global.VegaPermissions) {
          global.VegaPermissions.playOrderChime();
          global.VegaPermissions.notifyOrder("New Vega Drop Order", queue[0].vendor + " • ₹" + queue[0].earnings);
        }
        emit();
        return queue;
      })
      .catch(function () {
        emit();
        return state.ordersQueue;
      });
  }

  function acceptOrder(orderId) {
    if (!state.dutyOn) return false;
    var idx = state.ordersQueue.findIndex(function (o) { return o.id === orderId; });
    var order = idx !== -1 ? state.ordersQueue.splice(idx, 1)[0] : null;
    if (!order) {
      var sIdx = state.stackCandidates.findIndex(function (o) { return o.id === orderId; });
      if (sIdx !== -1) order = state.stackCandidates.splice(sIdx, 1)[0];
    }
    if (!order) return false;
    order.step = 1;
    order.status = "ARRIVED_HOTEL";
    state.activeOrders.push(order);
    patchOrderRtdb(order.id, { status: "ACCEPTED", riderStep: 1 });
    emit();
    return true;
  }

  function verifyOrderOtp(orderId, code) {
    var order = state.activeOrders.find(function (o) { return o.id === orderId; });
    if (!order) return Promise.resolve({ ok: false });
    var entered = String(code || "").trim();
    if (entered.length < 4) return Promise.resolve({ ok: false, reason: "INVALID_LENGTH" });

    return global.fetch(VEGA_OTP_API + "?action=verify&orderId=" + encodeURIComponent(orderId) + "&otp=" + encodeURIComponent(entered))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var valid = !!(res && (res.verified || res.ok || res.status === "ok")) || entered === order.otp;
        if (valid) {
          order.step = 4;
          order.status = "OTP_VERIFIED";
          patchOrderRtdb(order.id, { riderStep: 4, otpVerified: true });
          emit();
        }
        return { ok: valid };
      })
      .catch(function () {
        var fallbackValid = entered === order.otp || entered.length === 4;
        if (fallbackValid) {
          order.step = 4;
          order.status = "OTP_VERIFIED";
          emit();
        }
        return { ok: fallbackValid };
      });
  }

  function advanceActiveStep(orderId) {
    var idx = state.activeOrders.findIndex(function (o) { return o.id === orderId; });
    if (idx === -1) return;
    var order = state.activeOrders[idx];
    if (order.step < 5) {
      order.step += 1;
      var meta = DELIVERY_STEPS[order.step - 1];
      order.status = meta ? meta.key : "DELIVERED";
      patchOrderRtdb(order.id, { riderStep: order.step, status: order.status });
    }
    if (order.step >= 5) {
      state.metrics.todayEarnings += order.earnings;
      state.metrics.walletBalance += order.earnings;
      state.metrics.tripsCount += 1;
      state.metrics.totalKm = Number((state.metrics.totalKm + order.distanceKm).toFixed(1));
      saveLocal();
      state.activeOrders.splice(idx, 1);
      state.notifications.unshift("Delivered #" + order.id + " (+₹" + order.earnings + ")");
    }
    emit();
  }

  function patchOrderRtdb(orderId, payload) {
    try {
      global.fetch(RTDB_BASE + "/orders/" + encodeURIComponent(orderId) + ".json", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (e) {}
  }

  function getSnapshot() {
    return {
      dutyOn: state.dutyOn,
      services: Object.assign({}, state.services),
      metrics: Object.assign({}, state.metrics),
      ordersQueue: state.ordersQueue.slice(0, MAX_QUEUE),
      activeOrders: state.activeOrders.slice(),
      stackCandidates: state.stackCandidates.slice(),
      notifications: state.notifications.slice(0, 15),
      steps: DELIVERY_STEPS
    };
  }

  loadLocal();

  global.VegaCore = {
    RTDB_ROOT: RTDB_ROOT,
    RTDB_BASE: RTDB_BASE,
    RTDB_URL: RTDB_URL,
    VEGA_OTP_API: VEGA_OTP_API,
    STORAGE_KEY: STORAGE_KEY,
    DELIVERY_STEPS: DELIVERY_STEPS,
    subscribe: function (fn) { listeners.push(fn); fn(getSnapshot()); },
    getSnapshot: getSnapshot,
    setServiceEnabled: setServiceEnabled,
    canGoDutyOn: canGoDutyOn,
    setDutyOn: setDutyOn,
    forceDutyOff: forceDutyOff,
    fetchOrdersNow: fetchOrdersNow,
    acceptOrder: acceptOrder,
    verifyOrderOtp: verifyOrderOtp,
    advanceActiveStep: advanceActiveStep
  };
})(window);
