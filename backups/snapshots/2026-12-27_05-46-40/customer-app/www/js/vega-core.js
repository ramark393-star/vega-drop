(function (global) {
  "use strict";

  var RTDB_ROOT = "https://" + "vega-drop-e5448-default-rtdb." + "firebaseio." + "com";
  var RTDB_URL = RTDB_ROOT + "/.json";
  var VEGA_OTP_API = "https://" + "script." + "google." + "com/macros/s/AKfycbyww0ixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";
  var MAX_OTP_PER_DAY = 3;

  var state = {
    user: null,
    mode: "Delivery",
    category: "bike",
    shops: [],
    products: [],
    orders: [],
    settings: { baseDeliveryFee: 25, perKmFee: 8, upiId: "vegadrop@upi" },
    cart: [],
    notifications: []
  };

  function todayKey() {
    var d = new Date();
    return "vega_cust_otp_" + d.getFullYear() + "_" + (d.getMonth() + 1) + "_" + d.getDate();
  }

  function getOtpRemaining() {
    var used = parseInt(localStorage.getItem(todayKey()) || "0", 10);
    return Math.max(0, MAX_OTP_PER_DAY - used);
  }

  function incOtpUsage() {
    var used = parseInt(localStorage.getItem(todayKey()) || "0", 10);
    localStorage.setItem(todayKey(), String(used + 1));
  }

  function rtdbGet(path) {
    var url = path ? (RTDB_ROOT + "/" + path + ".json") : RTDB_URL;
    return global.fetch(url).then(function (r) { return r.json(); });
  }

  function rtdbPatch(path, payload) {
    return global.fetch(RTDB_ROOT + "/" + path + ".json", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }

  function sendOtp(identifier) {
    if (!identifier) return Promise.reject(new Error("Enter phone or email"));
    if (getOtpRemaining() <= 0) return Promise.reject(new Error("Daily 3 OTP limit reached. Use password login."));
    return global.fetch(VEGA_OTP_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_otp", app: "customer", identifier: identifier })
    }).then(function (r) { return r.json(); }).then(function (res) {
      incOtpUsage();
      return res;
    });
  }

  function verifyOtp(identifier, otp) {
    return global.fetch(VEGA_OTP_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_otp", app: "customer", identifier: identifier, otp: otp })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && (res.ok || res.verified || res.success)) {
        state.user = { id: identifier, name: identifier, wallet: 0, rewards: 0 };
        localStorage.setItem("vega_cust_session", JSON.stringify(state.user));
        return state.user;
      }
      throw new Error((res && res.error) || "Invalid OTP");
    });
  }

  function loginWithPassword(username, password) {
    return rtdbGet("customers").then(function (customers) {
      var list = customers ? Object.keys(customers).map(function (k) {
        var c = customers[k] || {};
        c.id = c.id || k;
        return c;
      }) : [];
      var match = list.find(function (c) {
        return (c.username === username || c.id === username || c.phone === username) && c.password === password;
      });
      if (!match) throw new Error("Invalid customer credentials in RTDB");
      state.user = match;
      localStorage.setItem("vega_cust_session", JSON.stringify(match));
      return match;
    });
  }

  function restoreSession() {
    try {
      var raw = localStorage.getItem("vega_cust_session");
      if (raw) state.user = JSON.parse(raw);
    } catch (e) {}
    return state.user;
  }

  function syncRtdb() {
    return rtdbGet("").then(function (data) {
      data = data || {};
      var shopsObj = data.shops || {};
      state.shops = Object.keys(shopsObj).map(function (k) {
        var s = shopsObj[k] || {};
        s.id = s.id || k;
        return s;
      });
      var prodObj = data.products || {};
      state.products = Object.keys(prodObj).map(function (k) {
        var p = prodObj[k] || {};
        p.id = p.id || k;
        return p;
      });
      var ordObj = data.orders || {};
      var uid = state.user ? state.user.id : "";
      state.orders = Object.keys(ordObj).map(function (k) {
        var o = ordObj[k] || {};
        o.id = o.id || k;
        return o;
      }).filter(function (o) {
        return !uid || o.customerId === uid || o.customerPhone === uid;
      }).sort(function (a, b) {
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      if (data.settings) state.settings = Object.assign(state.settings, data.settings);
      if (state.user && data.customers && data.customers[state.user.id]) {
        state.user = Object.assign(state.user, data.customers[state.user.id]);
      }
      return state;
    });
  }

  function addToCart(item) {
    var found = state.cart.find(function (c) { return c.id === item.id; });
    if (found) found.qty += 1;
    else state.cart.push({ id: item.id, name: item.name, price: Number(item.price || 0), shopId: item.shopId || "", shopName: item.shopName || "", qty: 1 });
    return state.cart;
  }

  function updateCartQty(id, delta) {
    state.cart = state.cart.map(function (c) {
      if (c.id === id) c.qty += delta;
      return c;
    }).filter(function (c) { return c.qty > 0; });
    return state.cart;
  }

  function placeOrder(paymentMode, extra) {
    var now = Date.now();
    var id = "ORD-" + now;
    var otp = String(Math.floor(1000 + Math.random() * 9000));
    var total = state.cart.reduce(function (sum, c) { return sum + c.price * c.qty; }, 0);
    var payload = Object.assign({
      id: id,
      customerId: state.user ? state.user.id : "guest",
      customerName: state.user ? (state.user.name || state.user.id) : "Customer",
      category: state.category,
      items: state.cart.slice(),
      amount: total || Number((extra && extra.fare) || state.settings.baseDeliveryFee || 25),
      paymentMode: paymentMode || "COD",
      otp: otp,
      status: "PLACED",
      createdAt: now,
      brand: "Vega Drop • Maddineni Technologies"
    }, extra || {});
    return rtdbPatch("orders/" + id, payload).then(function () {
      state.cart = [];
      return syncRtdb().then(function () { return payload; });
    });
  }

  global.VegaCustomerCore = {
    RTDB_ROOT: RTDB_ROOT,
    VEGA_OTP_API: VEGA_OTP_API,
    getState: function () { return state; },
    getOtpRemaining: getOtpRemaining,
    sendOtp: sendOtp,
    verifyOtp: verifyOtp,
    loginWithPassword: loginWithPassword,
    restoreSession: restoreSession,
    syncRtdb: syncRtdb,
    addToCart: addToCart,
    updateCartQty: updateCartQty,
    placeOrder: placeOrder,
    logout: function () { state.user = null; localStorage.removeItem("vega_cust_session"); }
  };
})(window);
