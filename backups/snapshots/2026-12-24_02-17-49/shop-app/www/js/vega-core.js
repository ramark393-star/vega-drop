(function (global) {
  "use strict";

  var RTDB_ROOT = "https://" + "vega-drop-e5448-default-rtdb." + "firebaseio." + "com";
  var RTDB_URL = RTDB_ROOT + "/.json";
  var VEGA_OTP_API = "https://" + "script." + "google." + "com/macros/s/AKfycbwwOixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";
  var MAX_OTP_PER_DAY = 3;

  var state = {
    shopId: localStorage.getItem("vega_shop_id") || "",
    shopName: localStorage.getItem("vega_shop_name") || "Vega Partner Store",
    loggedIn: localStorage.getItem("vega_shop_logged_in") === "1",
    isOpen: false,
    categories: ["food"],
    orders: [],
    products: [],
    metrics: { sales: 0, wallet: 0, activeOrders: 0, payout: 0 },
    lastSync: null
  };

  function todayKey() {
    var d = new Date();
    return "vega_shop_otp_" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function getOtpUsedToday() {
    return parseInt(localStorage.getItem(todayKey()) || "0", 10);
  }

  function getRemainingOtps() {
    return Math.max(0, MAX_OTP_PER_DAY - getOtpUsedToday());
  }

  function incrementOtpUsed() {
    localStorage.setItem(todayKey(), String(getOtpUsedToday() + 1));
  }

  async function rtdbFetch(path, method, body) {
    var url = path ? (RTDB_ROOT + "/" + path + ".json") : RTDB_URL;
    var opts = { method: method || "GET", headers: { "Content-Type": "application/json" } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error("RTDB HTTP " + res.status);
    return res.json();
  }

  async function sendOtp(identifier) {
    if (!identifier || !identifier.trim()) {
      return { ok: false, error: "Enter registered phone or email." };
    }
    if (getRemainingOtps() <= 0) {
      return { ok: false, error: "Daily limit of 3 OTPs reached. Use Username / Password login." };
    }
    try {
      var res = await fetch(VEGA_OTP_API, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "send_otp", app: "shop", identifier: identifier.trim() })
      });
      var data = await res.json();
      if (data && (data.ok || data.status === "sent" || data.success)) {
        incrementOtpUsed();
        return { ok: true, remaining: getRemainingOtps(), message: "OTP sent via Vega Drop Auth." };
      }
      return { ok: false, error: (data && data.error) || "Unable to send OTP." };
    } catch (e) {
      return { ok: false, error: "OTP service unreachable: " + e.message };
    }
  }

  async function verifyOtp(identifier, code) {
    if (!identifier || !code) return { ok: false, error: "Enter identifier and 6-digit OTP." };
    try {
      var res = await fetch(VEGA_OTP_API, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "verify_otp", app: "shop", identifier: identifier.trim(), otp: code.trim() })
      });
      var data = await res.json();
      if (data && (data.ok || data.verified || data.success)) {
        completeLogin(identifier.trim());
        return { ok: true };
      }
      return { ok: false, error: (data && data.error) || "Invalid or expired OTP." };
    } catch (e) {
      return { ok: false, error: "Verification failed: " + e.message };
    }
  }

  async function loginWithPassword(username, password) {
    if (!username || !password) return { ok: false, error: "Enter username and password." };
    try {
      var shops = await rtdbFetch("shops", "GET");
      if (shops) {
        var keys = Object.keys(shops);
        for (var i = 0; i < keys.length; i++) {
          var s = shops[keys[i]];
          if (s && (s.username === username || s.phone === username || keys[i] === username)) {
            if (s.password === password) {
              state.shopId = keys[i];
              state.shopName = s.name || s.shopName || keys[i];
              completeLogin(keys[i]);
              return { ok: true };
            }
            return { ok: false, error: "Incorrect password." };
          }
        }
      }
      return { ok: false, error: "Shop account not found in Vega Drop registry." };
    } catch (e) {
      return { ok: false, error: "Login error: " + e.message };
    }
  }

  function completeLogin(id) {
    state.loggedIn = true;
    state.shopId = state.shopId || id.replace(/[^a-zA-Z0-9_-]/g, "_");
    localStorage.setItem("vega_shop_logged_in", "1");
    localStorage.setItem("vega_shop_id", state.shopId);
    localStorage.setItem("vega_shop_name", state.shopName);
  }

  function logout() {
    state.loggedIn = false;
    state.isOpen = false;
    localStorage.removeItem("vega_shop_logged_in");
  }

  function setCategories(cats) {
    state.categories = Array.isArray(cats) ? cats : [];
    if (state.categories.length === 0 && state.isOpen) {
      state.isOpen = false;
    }
    if (state.shopId) {
      rtdbFetch("shops/" + state.shopId, "PATCH", {
        categories: state.categories,
        isOpen: state.isOpen,
        updatedAt: Date.now()
      }).catch(function () {});
    }
    return state.categories;
  }

  function canGoOpen() {
    return state.categories && state.categories.length >= 1;
  }

  async function setShopOpen(open) {
    if (open && !canGoOpen()) {
      return { ok: false, error: "Activate at least 1 service category before opening your shop." };
    }
    state.isOpen = !!open;
    if (state.shopId) {
      await rtdbFetch("shops/" + state.shopId, "PATCH", {
        isOpen: state.isOpen,
        categories: state.categories,
        updatedAt: Date.now()
      });
    }
    return { ok: true, isOpen: state.isOpen };
  }

  async function syncFromFirebase() {
    var db = await rtdbFetch("", "GET");
    if (!db) db = {};
    var ordersObj = db.orders || {};
    var allOrders = Object.keys(ordersObj).map(function (k) {
      var o = ordersObj[k] || {};
      o.id = o.id || k;
      return o;
    });

    var shopOrders = allOrders.filter(function (o) {
      return !state.shopId || !o.shopId || o.shopId === state.shopId;
    });

    shopOrders.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    state.orders = shopOrders;

    var productsObj = db.products || {};
    state.products = Object.keys(productsObj).map(function (k) {
      var p = productsObj[k] || {};
      p.id = p.id || k;
      return p;
    }).filter(function (p) {
      return !state.shopId || !p.shopId || p.shopId === state.shopId;
    });

    var shopData = (db.shops && state.shopId && db.shops[state.shopId]) ? db.shops[state.shopId] : null;
    if (shopData) {
      if (Array.isArray(shopData.categories)) state.categories = shopData.categories;
      state.isOpen = !!shopData.isOpen && canGoOpen();
      state.shopName = shopData.name || shopData.shopName || state.shopName;
    }

    var sales = 0;
    var activeCount = 0;
    shopOrders.forEach(function (o) {
      var amt = parseFloat(o.total || o.amount || 0) || 0;
      if (o.status === "Handed Over" || o.status === "Delivered" || o.status === "Completed") {
        sales += amt;
      }
      if (["pending", "placed", "new", "Accepted", "Preparing", "Ready for Rider Pickup"].indexOf(o.status) !== -1) {
        activeCount++;
      }
    });

    state.metrics = {
      sales: sales,
      wallet: shopData && typeof shopData.wallet === "number" ? shopData.wallet : sales,
      activeOrders: activeCount,
      payout: shopData && typeof shopData.pendingPayout === "number" ? shopData.pendingPayout : Math.round(sales * 0.85)
    };
    state.lastSync = Date.now();
    return state;
  }

  async function acceptOrder(orderId) {
    var otp = String(Math.floor(1000 + Math.random() * 9000));
    await rtdbFetch("orders/" + orderId, "PATCH", {
      status: "Accepted",
      shopId: state.shopId,
      riderOtp: otp,
      acceptedAt: Date.now()
    });
    return syncFromFirebase();
  }

  async function rejectOrder(orderId, reason) {
    await rtdbFetch("orders/" + orderId, "PATCH", {
      status: "Rejected",
      rejectReason: reason || "Rejected by shop",
      rejectedAt: Date.now()
    });
    return syncFromFirebase();
  }

  async function advanceOrderStatus(orderId, nextStatus, riderOtpInput) {
    var order = state.orders.find(function (o) { return o.id === orderId; });
    if (!order) throw new Error("Order not found");
    if (nextStatus === "Handed Over") {
      var expected = String(order.riderOtp || "").trim();
      if (expected && String(riderOtpInput || "").trim() !== expected) {
        return { ok: false, error: "Invalid Rider Pickup OTP." };
      }
    }
    await rtdbFetch("orders/" + orderId, "PATCH", {
      status: nextStatus,
      updatedAt: Date.now()
    });
    await syncFromFirebase();
    return { ok: true };
  }

  async function addProduct(name, price, category) {
    if (!name || !price) return { ok: false, error: "Product name and price required." };
    var id = "PRD-" + Date.now();
    var item = {
      id: id,
      shopId: state.shopId,
      name: name.trim(),
      price: parseFloat(price),
      category: category || "food",
      available: true,
      createdAt: Date.now()
    };
    await rtdbFetch("products/" + id, "PUT", item);
    await syncFromFirebase();
    return { ok: true, item: item };
  }

  async function toggleProduct(prodId, available) {
    await rtdbFetch("products/" + prodId, "PATCH", { available: !!available });
    return syncFromFirebase();
  }

  async function deleteProduct(prodId) {
    await rtdbFetch("products/" + prodId, "DELETE");
    return syncFromFirebase();
  }

  global.VegaShopCore = {
    state: state,
    getRemainingOtps: getRemainingOtps,
    sendOtp: sendOtp,
    verifyOtp: verifyOtp,
    loginWithPassword: loginWithPassword,
    logout: logout,
    setCategories: setCategories,
    canGoOpen: canGoOpen,
    setShopOpen: setShopOpen,
    syncFromFirebase: syncFromFirebase,
    acceptOrder: acceptOrder,
    rejectOrder: rejectOrder,
    advanceOrderStatus: advanceOrderStatus,
    addProduct: addProduct,
    toggleProduct: toggleProduct,
    deleteProduct: deleteProduct
  };
})(window);
