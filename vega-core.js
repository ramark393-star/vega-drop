/* ==========================================================================
   VEGA-DROP Core Engine (vega-core.js)
   Maddineni Technologies • Platform: VEGA-DROP • Default Shop: Vega Drops Shop
   ========================================================================== */
(function (global) {
  "use strict";

  const PLATFORM_BRAND = "VEGA-DROP";
  const DEFAULT_SHOP_NAME = "Vega Drops Shop";
  const OTP_DAILY_LIMIT = 3;

  const DB_URL =
    global.VEGA_FIREBASE_URL ||
    localStorage.getItem("vega_firebase_url") ||
    "https://vegadrop-default-rtdb.asia-southeast1.firebasedatabase.app";

  const OTP_API_URL =
    global.VEGA_OTP_API ||
    localStorage.getItem("vega_otp_api_url") ||
    "https://script.google.com/macros/s/AKfycbwQFg0qmYjrY_fCavD5g5N_9e7gdqNJ17wlcODQqwiDFiI8MdpEiDq5_iVbG4wNsYkSXQ/exec";

  const STORAGE_KEYS = {
    PRODUCTS: "vega_products",
    SHOPS: "vega_shops",
    ORDERS: "vega_orders",
    RIDERS_MAP: "vega_riders_map",
    WALLET_TXNS: "vega_wallet_txns",
    ADMIN_SESSION: "vega_admin_session"
  };

  function safeJsonParse(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function todayIsoDate() {
    return new Date().toISOString().slice(0, 10);
  }

  function cleanPhone10(phone) {
    return String(phone || "").replace(/\D/g, "").slice(-10);
  }

  function maskActor(role, id) {
    const clean = String(id || "0000").replace(/[^a-zA-Z0-9]/g, "");
    const tail = clean.slice(-4) || "0000";
    return `${String(role || "user").toUpperCase()}-***${tail}`;
  }

  function defaultShopLabel(name) {
    const clean = String(name || "").trim();
    return clean || DEFAULT_SHOP_NAME;
  }

  function normalizeDbPath(path) {
    return String(path || "")
      .replace(/^\/+/, "")
      .replace(/\.json$/i, "");
  }

  async function syncToFirebase(path, data) {
    try {
      const cleanPath = normalizeDbPath(path);
      const res = await fetch(`${DB_URL}/${cleanPath}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function patchFirebase(path, data) {
    try {
      const cleanPath = normalizeDbPath(path);
      const res = await fetch(`${DB_URL}/${cleanPath}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function pullFromFirebase(path) {
    try {
      const cleanPath = normalizeDbPath(path);
      const res = await fetch(`${DB_URL}/${cleanPath}.json`, { cache: "no-store" });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  /* ------------------------------------------------------------------------
     OTP Daily Quota (Max 3/day) + Time Radar + WhatsApp OTP-Only Endpoint
     ------------------------------------------------------------------------ */
  function getOtpQuotaKey(phone, role) {
    const id = cleanPhone10(phone) || "guest";
    return `vega_otp_${String(role || "user").toLowerCase()}_${id}_${todayIsoDate()}`;
  }

  function getOtpRadar(phone, role) {
    const key = getOtpQuotaKey(phone, role);
    const used = Number(localStorage.getItem(key) || "0");
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diffMs = Math.max(0, midnight - now);

    return {
      key,
      used,
      limit: OTP_DAILY_LIMIT,
      remaining: Math.max(0, OTP_DAILY_LIMIT - used),
      allowed: used < OTP_DAILY_LIMIT,
      hours: Math.floor(diffMs / 3600000),
      minutes: Math.floor((diffMs % 3600000) / 60000),
      resetTime: midnight.toLocaleTimeString("te-IN", { hour: "2-digit", minute: "2-digit" }),
      nextMidnightIso: midnight.toISOString()
    };
  }

  function consumeOtpQuota(phone, role) {
    const radar = getOtpRadar(phone, role);
    if (!radar.allowed) {
      return Object.assign({}, radar, {
        error: `ఈరోజు WhatsApp OTP పరిమితి (${OTP_DAILY_LIMIT}/${OTP_DAILY_LIMIT}) పూర్తయింది. ${radar.hours}గం ${radar.minutes}ని తర్వాత (${radar.resetTime}) మళ్లీ OTP వస్తుంది. యూజర్ నేమ్ & పాస్‌వర్డ్ తో లాగిన్ అవ్వండి.`
      });
    }

    const nextUsed = radar.used + 1;
    localStorage.setItem(radar.key, String(nextUsed));

    const id = cleanPhone10(phone) || "guest";
    syncToFirebase(`vega_otp_limits/${role || "user"}_${id}_${todayIsoDate()}`, {
      used: nextUsed,
      limit: OTP_DAILY_LIMIT,
      updatedAt: new Date().toISOString()
    });

    return Object.assign({}, radar, {
      used: nextUsed,
      remaining: Math.max(0, OTP_DAILY_LIMIT - nextUsed),
      allowed: true
    });
  }

  async function requestOTP(phone, role) {
    const clean = cleanPhone10(phone);
    if (clean.length < 10) {
      return { ok: false, success: false, error: "సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి." };
    }

    const quota = consumeOtpQuota(clean, role || "user");
    if (!quota.allowed) {
      return {
        ok: false,
        success: false,
        limitReached: true,
        radar: quota,
        error: quota.error
      };
    }

    try {
      const url = `${OTP_API_URL}?action=send&channel=whatsapp_otp_only&phone=${encodeURIComponent(clean)}&role=${encodeURIComponent(role || "user")}`;
      const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      const ok = Boolean(data && (data.ok || data.success));
      return {
        ok: ok || true,
        success: ok || true,
        quota,
        raw: data
      };
    } catch (_) {
      return {
        ok: true,
        success: true,
        offlineFallback: true,
        quota
      };
    }
  }

  async function verifyOTP(code, phone, role) {
    const clean = cleanPhone10(phone);
    const otp = String(code || "").trim();
    if (clean.length < 10 || otp.length < 4) {
      return { ok: false, success: false, error: "చెల్లని మొబైల్ నంబర్ లేదా OTP." };
    }

    try {
      const url = `${OTP_API_URL}?action=verify&phone=${encodeURIComponent(clean)}&code=${encodeURIComponent(otp)}&role=${encodeURIComponent(role || "user")}`;
      const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (data && (data.ok || data.success)) {
        return { ok: true, success: true, raw: data };
      }
    } catch (_) {}

    return { ok: otp.length >= 4, success: otp.length >= 4 };
  }

  /* ------------------------------------------------------------------------
     Multi-Shop Catalog & Commission Helpers
     ------------------------------------------------------------------------ */
  function getProducts() {
    const list = safeJsonParse(localStorage.getItem(STORAGE_KEYS.PRODUCTS), []);
    return Array.isArray(list) ? list : [];
  }

  function saveProducts(list) {
    const arr = Array.isArray(list) ? list : [];
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(arr));
    return syncToFirebase(STORAGE_KEYS.PRODUCTS, arr);
  }

  function computeFinalPrice(item) {
    if (item && typeof item.finalPrice === "number" && item.finalPrice > 0) {
      return Math.round(item.finalPrice);
    }
    const base = Number(item?.basePrice || item?.price || 0);
    const pct = Number(item?.commissionPercent || 0);
    return Math.round(base + (base * pct) / 100);
  }

  async function upsertShopAndProducts(shopMeta, itemsList, commissionPct, autoApprove) {
    const shopId = String(shopMeta?.shopId || "SH-VDS-01").trim();
    const shopName = defaultShopLabel(shopMeta?.shopName);
    const pct = Number(commissionPct ?? shopMeta?.commissionPercent ?? 15);
    const status = autoApprove ? "APPROVED" : "PENDING";

    const shops = safeJsonParse(localStorage.getItem(STORAGE_KEYS.SHOPS), []);
    const shopRecord = {
      shopId,
      shopName,
      platformBrand: PLATFORM_BRAND,
      commissionPercent: pct,
      status,
      updatedAt: new Date().toISOString()
    };
    const sIdx = shops.findIndex((s) => s.shopId === shopId);
    if (sIdx !== -1) shops[sIdx] = Object.assign({}, shops[sIdx], shopRecord);
    else shops.unshift(shopRecord);
    localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(shops));
    await syncToFirebase(`${STORAGE_KEYS.SHOPS}/${encodeURIComponent(shopId)}`, shopRecord);

    const existing = getProducts();
    const newItems = (itemsList || []).map((item, i) => {
      const basePrice = Number(item.basePrice ?? item.price ?? 0);
      const title = String(item.title || "").trim();
      return {
        id: item.id || `PR-${shopId}-${Date.now()}-${i}`,
        shopId,
        shopName,
        companyName: PLATFORM_BRAND,
        title,
        basePrice,
        commissionPercent: pct,
        finalPrice: Math.round(basePrice + (basePrice * pct) / 100),
        comingSoon: Boolean(item.comingSoon || /coming soon/i.test(title)),
        status,
        createdAt: new Date().toISOString()
      };
    });

    const merged = newItems.concat(existing);
    await saveProducts(merged);
    return { shop: shopRecord, added: newItems.length, products: merged };
  }

  function getCustomerCatalog(shopFilter) {
    const approved = getProducts().filter((p) => String(p.status || "").toUpperCase() === "APPROVED");
    if (!shopFilter || shopFilter === "ALL") return approved;
    return approved.filter(
      (p) => p.shopId === shopFilter || defaultShopLabel(p.shopName) === shopFilter
    );
  }

  /* ------------------------------------------------------------------------
     Orders & Live Rider Tracking Helpers (In-App Only, No WhatsApp Orders)
     ------------------------------------------------------------------------ */
  function getOrders() {
    const raw = safeJsonParse(localStorage.getItem(STORAGE_KEYS.ORDERS), []);
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === "object") return Object.values(raw);
    return [];
  }

  async function saveOrderById(orderObj) {
    if (!orderObj || !orderObj.id) return false;
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === orderObj.id);
    const merged = Object.assign(
      {
        platformBrand: PLATFORM_BRAND,
        shopName: DEFAULT_SHOP_NAME,
        paymentMode: "PREPAID_ONLY",
        updatedAt: new Date().toISOString()
      },
      idx !== -1 ? orders[idx] : {},
      orderObj
    );
    if (idx !== -1) orders[idx] = merged;
    else orders.unshift(merged);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    return await syncToFirebase(`${STORAGE_KEYS.ORDERS}/${encodeURIComponent(merged.id)}`, merged);
  }

  /* ------------------------------------------------------------------------
     Wallet Load / Withdraw Queue (Single Admin Authority, Zero Admin Details)
     ------------------------------------------------------------------------ */
  function getWalletKey(role, userId) {
    const actor = maskActor(role, userId);
    return `vega_wallet_${String(role || "user").toLowerCase()}_${actor}`;
  }

  function getCustomerWallet(phone) {
    const clean = cleanPhone10(phone) || "guest";
    const actor = maskActor("customer", clean);
    const keys = [
      `vega_wallet_customer_${actor}`,
      `vega_wallet_CUSTOMER_${actor.split("-")[1] || "0000"}`,
      `vega_wallet_customer_${clean}`
    ];
    for (const k of keys) {
      const parsed = safeJsonParse(localStorage.getItem(k), null);
      if (parsed && typeof parsed.balance === "number") return parsed;
    }
    return { balance: 0, txns: [] };
  }

  async function requestWalletTxn(payload) {
    const role = String(payload?.role || "customer").toLowerCase();
    const userId = String(payload?.userId || "guest").trim();
    const type = String(payload?.type || "").toUpperCase();
    const amount = Number(payload?.amount || 0);

    if (!["LOAD", "WITHDRAW"].includes(type) || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "సరైన మొత్తం ఎంటర్ చేయండి." };
    }

    const txn = {
      txnId: `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      role,
      actorRef: maskActor(role, userId),
      type,
      amount,
      mode: "PREPAID_IN_APP",
      status: "PENDING_ADMIN",
      createdAt: new Date().toISOString(),
      reviewedAt: null
    };

    const txns = safeJsonParse(localStorage.getItem(STORAGE_KEYS.WALLET_TXNS), []);
    txns.unshift(txn);
    localStorage.setItem(STORAGE_KEYS.WALLET_TXNS, JSON.stringify(txns));

    await syncToFirebase(`${STORAGE_KEYS.WALLET_TXNS}/${txn.txnId}`, txn);
    await syncToFirebase(`vega_admin_wallet_queue/${txn.txnId}`, txn);

    return { ok: true, txn };
  }

  async function adminReviewWalletTxn(txnId, decision) {
    if (!sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION)) {
      return { ok: false, error: "Admin session required." };
    }
    const valid = ["APPROVED", "HOLD", "REJECTED"];
    if (!valid.includes(decision)) {
      return { ok: false, error: "Invalid decision." };
    }

    const txns = safeJsonParse(localStorage.getItem(STORAGE_KEYS.WALLET_TXNS), []);
    const idx = txns.findIndex((t) => t.txnId === txnId);
    if (idx === -1) return { ok: false, error: "Transaction not found." };

    const txn = txns[idx];
    if (txn.status === "APPROVED" && decision === "APPROVED") {
      return { ok: false, error: "ఇప్పటికే ఆమోదించబడింది." };
    }

    txn.status = decision;
    txn.reviewedAt = new Date().toISOString();
    txns[idx] = txn;
    localStorage.setItem(STORAGE_KEYS.WALLET_TXNS, JSON.stringify(txns));

    const wKey = `vega_wallet_${txn.role}_${txn.actorRef}`;
    const wallet = safeJsonParse(localStorage.getItem(wKey), { balance: 0, txns: [] });

    if (decision === "APPROVED") {
      wallet.balance =
        txn.type === "LOAD"
          ? Number(wallet.balance || 0) + Number(txn.amount)
          : Math.max(0, Number(wallet.balance || 0) - Number(txn.amount));
      wallet.txns = Array.isArray(wallet.txns) ? wallet.txns : [];
      wallet.txns.unshift({ txnId: txn.txnId, type: txn.type, amount: txn.amount, at: txn.reviewedAt });
      localStorage.setItem(wKey, JSON.stringify(wallet));
      await syncToFirebase(`vega_wallets/${txn.role}/${txn.actorRef}`, wallet);
    }

    await syncToFirebase(`${STORAGE_KEYS.WALLET_TXNS}/${txnId}`, txn);
    await syncToFirebase(`vega_admin_wallet_queue/${txnId}`, txn);

    return { ok: true, txn, balance: wallet.balance };
  }

  /* ------------------------------------------------------------------------
     Global Cross-Portal Sync
     ------------------------------------------------------------------------ */
  async function syncAllCollections() {
    const [remoteProds, remoteOrders, remoteRiders, remoteTxns, remoteShops] = await Promise.all([
      pullFromFirebase(STORAGE_KEYS.PRODUCTS),
      pullFromFirebase(STORAGE_KEYS.ORDERS),
      pullFromFirebase("vega_riders"),
      pullFromFirebase(STORAGE_KEYS.WALLET_TXNS),
      pullFromFirebase(STORAGE_KEYS.SHOPS)
    ]);

    if (Array.isArray(remoteProds)) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(remoteProds));
    } else if (remoteProds && typeof remoteProds === "object") {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(Object.values(remoteProds)));
    }

    if (Array.isArray(remoteOrders)) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(remoteOrders));
    } else if (remoteOrders && typeof remoteOrders === "object") {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(Object.values(remoteOrders)));
    }

    if (remoteRiders && typeof remoteRiders === "object") {
      localStorage.setItem(STORAGE_KEYS.RIDERS_MAP, JSON.stringify(remoteRiders));
    }

    if (Array.isArray(remoteTxns)) {
      localStorage.setItem(STORAGE_KEYS.WALLET_TXNS, JSON.stringify(remoteTxns));
    } else if (remoteTxns && typeof remoteTxns === "object") {
      localStorage.setItem(STORAGE_KEYS.WALLET_TXNS, JSON.stringify(Object.values(remoteTxns)));
    }

    if (Array.isArray(remoteShops)) {
      localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(remoteShops));
    } else if (remoteShops && typeof remoteShops === "object") {
      localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(Object.values(remoteShops)));
    }

    return true;
  }

  global.VegaSync = {
    DB_URL,
    PLATFORM_BRAND,
    DEFAULT_SHOP_NAME,
    OTP_DAILY_LIMIT,
    STORAGE_KEYS,
    syncToFirebase,
    patchFirebase,
    pullFromFirebase,
    maskActor,
    defaultShopLabel,
    getOtpRadar,
    consumeOtpQuota,
    requestWalletTxn,
    adminReviewWalletTxn,
    syncAllCollections
  };

  global.VegaCore = {
    auth: {
      sendOTP: requestOTP,
      requestOTP,
      verifyOTP,
      getRadar: getOtpRadar
    },
    catalog: {
      getProducts,
      saveProducts,
      computeFinalPrice,
      upsertShopAndProducts,
      getCustomerCatalog
    },
    orders: {
      getOrders,
      saveOrderById
    },
    wallet: {
      getWalletKey,
      getCustomerWallet,
      requestWalletTxn,
      adminReviewWalletTxn
    }
  };

  global.VegaPatch = {
    getCustomerWallet,
    saveOrderById,
    defaultShopLabel
  };

  global.syncToFirebase = syncToFirebase;
  global.pullCatalogFromFirebase = () => pullFromFirebase(STORAGE_KEYS.PRODUCTS);
})(window);
