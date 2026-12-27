(function (global) {
  "use strict";

  var RTDB_ROOT = "https://" + "vega-drop-e5448-default-rtdb." + "firebaseio." + "com";
  var RTDB_URL = RTDB_ROOT + "/.json";
  var VEGA_OTP_API = "https://" + "script." + "google." + "com/macros/s/AKfycbwwOixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";
  var MAX_OTP_PER_DAY = 3;

  var state = {
    adminId: localStorage.getItem("vega_admin_id") || "",
    loggedIn: localStorage.getItem("vega_admin_logged_in") === "1",
    systemLive: true,
    orders: [],
    riders: [],
    shops: [],
    customers: [],
    settings: { commissionPct: 15, baseFee: 25, perKm: 8, referralBonus: 50, referralMinOrder: 199, referralTerms: "" },
    metrics: { revenue: 0, activeRiders: 0, liveOrders: 0, totalShops: 0 }
  };

  function todayKey() {
    var d = new Date();
    return "vega_admin_otp_" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function getOtpUsedToday() { return parseInt(localStorage.getItem(todayKey()) || "0", 10); }
  function getRemainingOtps() { return Math.max(0, MAX_OTP_PER_DAY - getOtpUsedToday()); }
  function incrementOtpUsed() { localStorage.setItem(todayKey(), String(getOtpUsedToday() + 1)); }

  async function rtdbFetch(path, method, body) {
    var url = path ? (RTDB_ROOT + "/" + path + ".json") : RTDB_URL;
    var opts = { method: method || "GET", headers: { "Content-Type": "application/json" } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error("RTDB HTTP " + res.status);
    return res.json();
  }

  async function sendOtp(identifier) {
    if (!identifier || !identifier.trim()) return { ok: false, error: "Enter admin phone or email." };
    if (getRemainingOtps() <= 0) return { ok: false, error: "Daily limit of 3 OTPs reached. Use Password login." };
    try {
      var res = await fetch(VEGA_OTP_API, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "send_otp", app: "admin", identifier: identifier.trim() })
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
        body: JSON.stringify({ action: "verify_otp", app: "admin", identifier: identifier.trim(), otp: code.trim() })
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
      var admins = await rtdbFetch("admins", "GET");
      if (admins) {
        var keys = Object.keys(admins);
        for (var i = 0; i < keys.length; i++) {
          var a = admins[keys[i]];
          if (a && (a.username === username || a.phone === username || keys[i] === username)) {
            if (a.password === password) {
              completeLogin(keys[i]);
              return { ok: true };
            }
            return { ok: false, error: "Incorrect password." };
          }
        }
      }
      return { ok: false, error: "Admin account not found in Vega Drop registry." };
    } catch (e) {
      return { ok: false, error: "Login error: " + e.message };
    }
  }

  function completeLogin(id) {
    state.loggedIn = true;
    state.adminId = id;
    localStorage.setItem("vega_admin_logged_in", "1");
    localStorage.setItem("vega_admin_id", id);
  }

  function logout() {
    state.loggedIn = false;
    localStorage.removeItem("vega_admin_logged_in");
  }

  function mapObj(obj) {
    if (!obj) return [];
    return Object.keys(obj).map(function (k) {
      var v = obj[k] || {};
      v.id = v.id || k;
      return v;
    });
  }

  async function syncFromFirebase() {
    var db = (await rtdbFetch("", "GET")) || {};
    state.orders = mapObj(db.orders);
    state.riders = mapObj(db.riders);
    state.shops = mapObj(db.shops);
    state.customers = mapObj(db.customers);
    if (db.settings) {
      state.systemLive = db.settings.systemMode !== "MAINTENANCE";
      state.settings = Object.assign({}, state.settings, db.settings);
    }

    var rev = 0;
    var liveOrd = 0;
    state.orders.forEach(function (o) {
      rev += parseFloat(o.total || o.amount || 0) || 0;
      if (["Delivered", "Completed", "Cancelled", "Rejected"].indexOf(o.status) === -1) liveOrd++;
    });
    var activeRiders = state.riders.filter(function (r) { return r.online || r.isOnline || r.status === "ONLINE"; }).length;

    state.metrics = {
      revenue: Math.round(rev),
      activeRiders: activeRiders,
      liveOrders: liveOrd,
      totalShops: state.shops.length
    };
    return state;
  }

  async function toggleSystemMode() {
    state.systemLive = !state.systemLive;
    await rtdbFetch("settings", "PATCH", {
      systemMode: state.systemLive ? "LIVE" : "MAINTENANCE",
      updatedAt: Date.now()
    });
    return state.systemLive;
  }

  async function setKycStatus(role, uid, status) {
    await rtdbFetch(role + "/" + uid, "PATCH", {
      kycStatus: status,
      approved: status === "approved",
      updatedAt: Date.now()
    });
    return syncFromFirebase();
  }

  async function saveFeeSettings(commissionPct, baseFee, perKm) {
    var payload = {
      commissionPct: parseFloat(commissionPct) || 0,
      baseFee: parseFloat(baseFee) || 0,
      perKm: parseFloat(perKm) || 0,
      updatedAt: Date.now()
    };
    await rtdbFetch("settings", "PATCH", payload);
    return syncFromFirebase();
  }

  async function adjustWallet(role, uid, type, amount, note) {
    var amt = parseFloat(amount);
    if (!uid || !amt || amt <= 0) return { ok: false, error: "Valid Account ID and positive amount required." };
    var current = await rtdbFetch(role + "/" + uid, "GET");
    if (!current) return { ok: false, error: "Account not found." };
    var curBal = parseFloat(current.wallet || 0) || 0;
    var nextBal = type === "debit" ? Math.max(0, curBal - amt) : (curBal + amt);
    await rtdbFetch(role + "/" + uid, "PATCH", { wallet: nextBal, lastWalletNote: note || "", updatedAt: Date.now() });
    await rtdbFetch("walletLogs/WAL-" + Date.now(), "PUT", {
      role: role, uid: uid, type: type, amount: amt, note: note || "", balanceAfter: nextBal, at: Date.now(), by: state.adminId
    });
    await syncFromFirebase();
    return { ok: true, balance: nextBal };
  }

  async function saveReferralTerms(bonus, minOrder, terms) {
    await rtdbFetch("settings", "PATCH", {
      referralBonus: parseFloat(bonus) || 0,
      referralMinOrder: parseFloat(minOrder) || 0,
      referralTerms: terms || "",
      updatedAt: Date.now()
    });
    return syncFromFirebase();
  }

  global.VegaAdminCore = {
    state: state,
    getRemainingOtps: getRemainingOtps,
    sendOtp: sendOtp,
    verifyOtp: verifyOtp,
    loginWithPassword: loginWithPassword,
    logout: logout,
    syncFromFirebase: syncFromFirebase,
    toggleSystemMode: toggleSystemMode,
    setKycStatus: setKycStatus,
    saveFeeSettings: saveFeeSettings,
    adjustWallet: adjustWallet,
    saveReferralTerms: saveReferralTerms
  };
})(window);
