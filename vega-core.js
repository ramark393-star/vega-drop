/* ==========================================================================
   VEGA-DROP Production Core (vega-core.js)
   Maddineni Technologies • Live Chain-Link Engine (Zero Demo/Test Mode)
   ========================================================================== */
(function (global) {
  "use strict";

  const ENV = "PRODUCTION";
  const PLATFORM_BRAND = "VEGA-DROP";
  const DEFAULT_SHOP_NAME = "Vega Drops Shop";
  const OTP_DAILY_LIMIT = 3;

  const DB_URL =
    global.VEGA_FIREBASE_URL ||
    "https://vegadrop-default-rtdb.asia-southeast1.firebasedatabase.app";

  const OTP_API_URL =
    global.VEGA_OTP_API ||
    "https://script.google.com/macros/s/AKfycbwQFg0qmYjrY_fCavD5g5N_9e7gdqNJ17wlcODQqwiDFiI8MdpEiDq5_iVbG4wNsYkSXQ/exec";

  // Live Payment Gateway Configuration (Set your verified Merchant Key ID in production)
  const PAYMENT_CONFIG = {
    gatewayActive: Boolean(global.VEGA_PAYMENT_KEY_ID),
    keyId: global.VEGA_PAYMENT_KEY_ID || "",
    currency: "INR",
    codEnabled: false
  };

  function safeParse(raw, fallback) {
    try {
      const val = JSON.parse(raw);
      return val !== null && val !== undefined ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function cleanPhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(-10);
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function maskActor(role, id) {
    const tail = String(id || "0000").replace(/[^a-zA-Z0-9]/g, "").slice(-4) || "0000";
    return `${String(role || "user").toUpperCase()}-***${tail}`;
  }

  function normalizePath(path) {
    return String(path || "").replace(/^\/+/, "").replace(/\.json$/i, "");
  }

  async function dbPut(path, data) {
    const res = await fetch(`${DB_URL}/${normalizePath(path)}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Database write failed");
    return true;
  }

  async function dbPatch(path, data) {
    const res = await fetch(`${DB_URL}/${normalizePath(path)}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Database update failed");
    return true;
  }

  async function dbGet(path) {
    const res = await fetch(`${DB_URL}/${normalizePath(path)}.json`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  }

  /* ------------------------------------------------------------------------
     1. Production WhatsApp OTP (Max 3/Day + Time Radar)
     ------------------------------------------------------------------------ */
  function getOtpQuota(phone, role) {
    const id = cleanPhone(phone);
    const key = `vega_otp_${role || "customer"}_${id}_${todayStr()}`;
    const used = Number(localStorage.getItem(key) || "0");
    const now = new Date();
    const reset = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, reset - now);

    return {
      key,
      used,
      limit: OTP_DAILY_LIMIT,
      allowed: used < OTP_DAILY_LIMIT,
      hours: Math.floor(diff / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      resetTime: reset.toLocaleTimeString("te-IN", { hour: "2-digit", minute: "2-digit" })
    };
  }

  async function sendLiveOtp(phone, role) {
    const id = cleanPhone(phone);
    if (id.length < 10) return { ok: false, error: "సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి." };

    const q = getOtpQuota(id, role);
    if (!q.allowed) {
      return {
        ok: false,
        limitReached: true,
        error: `ఈరోజు WhatsApp OTP పరిమితి (${OTP_DAILY_LIMIT}/${OTP_DAILY_LIMIT}) పూర్తయింది. ${q.hours}గం ${q.minutes}ని తర్వాత (${q.resetTime}) మళ్లీ ప్రయత్నించండి లేదా Username/Password తో లాగిన్ అవ్వండి.`
      };
    }

    const url = `${OTP_API_URL}?action=send&channel=whatsapp_otp_only&phone=${encodeURIComponent(id)}&role=${encodeURIComponent(role || "customer")}`;
    const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || data.error) {
      return { ok: false, error: data.error || "OTP సర్వీస్ అందుబాటులో లేదు." };
    }

    const nextUsed = q.used + 1;
    localStorage.setItem(q.key, String(nextUsed));
    await dbPut(`vega_otp_limits/${role || "customer"}_${id}_${todayStr()}`, {
      used: nextUsed,
      limit: OTP_DAILY_LIMIT,
      updatedAt: new Date().toISOString()
    }).catch(() => {});

    return { ok: true, used: nextUsed, limit: OTP_DAILY_LIMIT };
  }

  async function verifyLiveOtp(phone, code, role) {
    const id = cleanPhone(phone);
    const otp = String(code || "").trim();
    if (id.length < 10 || otp.length < 4) return { ok: false, error: "సరైన OTP ఎంటర్ చేయండి." };

    const url = `${OTP_API_URL}?action=verify&phone=${encodeURIComponent(id)}&code=${encodeURIComponent(otp)}&role=${encodeURIComponent(role || "customer")}`;
    const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
    const data = await res.json().catch(() => ({}));

    if (data && (data.ok || data.success)) return { ok: true };
    return { ok: false, error: data.error || "తప్పు OTP లేదా గడువు ముగిసింది." };
  }

  /* ------------------------------------------------------------------------
     2. Live GPS Helper (High Accuracy Browser Geolocation)
     ------------------------------------------------------------------------ */
  function getLiveGpsPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("ఈ డివైస్‌లో GPS సపోర్ట్ లేదు."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy || 0),
            capturedAt: new Date().toISOString()
          }),
        (err) => reject(new Error(err.message || "GPS permission నిరాకరించబడింది.")),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  }

  /* ------------------------------------------------------------------------
     3. Live Chain-Linked Orders, Catalog, Riders & Support
     ------------------------------------------------------------------------ */
  async function createLiveOrder(payload) {
    const orderId = "VD-" + Date.now();
    const order = {
      id: orderId,
      platformBrand: PLATFORM_BRAND,
      shopId: payload.shopId || "SH-VDS-01",
      shopName: String(payload.shopName || DEFAULT_SHOP_NAME).trim() || DEFAULT_SHOP_NAME,
      serviceType: String(payload.serviceType || "BIKE").toUpperCase(),
      items: Array.isArray(payload.items) ? payload.items : [],
      amount: Number(payload.amount || 0),
      paymentMode: payload.paymentMode || "PREPAID_WALLET",
      paymentRef: payload.paymentRef || null,
      customerRef: maskActor("customer", payload.customerPhone),
      customerName: String(payload.customerName || "").trim(),
      pickup: String(payload.pickup || "").trim(),
      drop: String(payload.drop || "").trim(),
      customerGps: payload.customerGps || null,
      status: "REQUESTED",
      riderId: null,
      riderName: null,
      riderGps: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await dbPut(`vega_orders/${orderId}`, order);
    const list = safeParse(localStorage.getItem("vega_orders"), []);
    list.unshift(order);
    localStorage.setItem("vega_orders", JSON.stringify(list));
    return order;
  }

  async function raiseSupportTicket({ role, userId, orderId, message }) {
    const ticketId = "SUP-" + Date.now();
    const ticket = {
      ticketId,
      role: role || "customer",
      actorRef: maskActor(role || "customer", userId),
      orderId: orderId || "GENERAL",
      message: String(message || "").trim(),
      status: "OPEN",
      createdAt: new Date().toISOString()
    };
    await dbPut(`vega_support_tickets/${ticketId}`, ticket);
    return ticket;
  }

  async function submitWalletRequest({ role, userId, type, amount, gatewayPaymentId }) {
    const amt = Number(amount || 0);
    if (!["LOAD", "WITHDRAW"].includes(type) || amt <= 0) {
      return { ok: false, error: "సరైన మొత్తం ఎంటర్ చేయండి." };
    }
    const txnId = "TXN-" + Date.now();
    const txn = {
      txnId,
      role: role || "customer",
      actorRef: maskActor(role || "customer", userId),
      type,
      amount: amt,
      gatewayPaymentId: gatewayPaymentId || null,
      status: "PENDING_ADMIN",
      createdAt: new Date().toISOString()
    };
    await dbPut(`vega_wallet_txns/${txnId}`, txn);
    await dbPut(`vega_admin_wallet_queue/${txnId}`, txn);
    return { ok: true, txn };
  }

  async function syncProductionState() {
    const [products, orders, riders, txns] = await Promise.all([
      dbGet("vega_products"),
      dbGet("vega_orders"),
      dbGet("vega_riders"),
      dbGet("vega_wallet_txns")
    ]);

    const prodList = Array.isArray(products)
      ? products
      : products && typeof products === "object"
      ? Object.values(products)
      : [];
    const approvedProducts = prodList.filter(
      (p) => p && String(p.status || "").toUpperCase() === "APPROVED"
    );
    localStorage.setItem("vega_products", JSON.stringify(approvedProducts));

    const orderList = Array.isArray(orders)
      ? orders
      : orders && typeof orders === "object"
      ? Object.values(orders)
      : [];
    orderList.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    localStorage.setItem("vega_orders", JSON.stringify(orderList));

    const riderMap = riders && typeof riders === "object" ? riders : {};
    localStorage.setItem("vega_riders_map", JSON.stringify(riderMap));

    const txnList = Array.isArray(txns)
      ? txns
      : txns && typeof txns === "object"
      ? Object.values(txns)
      : [];
    localStorage.setItem("vega_wallet_txns", JSON.stringify(txnList));

    return { approvedProducts, orderList, riderMap, txnList };
  }

  global.VegaLive = {
    ENV,
    PLATFORM_BRAND,
    DEFAULT_SHOP_NAME,
    PAYMENT_CONFIG,
    dbPut,
    dbPatch,
    dbGet,
    maskActor,
    sendLiveOtp,
    verifyLiveOtp,
    getLiveGpsPosition,
    createLiveOrder,
    raiseSupportTicket,
    submitWalletRequest,
    syncProductionState
  };
})(window);
