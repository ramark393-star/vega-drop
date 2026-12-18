(function () {
  const DB_URL = window.VEGA_FIREBASE_URL || "https://vegadrop-default-rtdb.asia-southeast1.firebasedatabase.app";
  const OTP_LIMIT = 3;

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  async function syncToFirebase(path, data) {
    try {
      const cleanPath = String(path).replace(/^\/+/, "");
      const res = await fetch(`${DB_URL}/${cleanPath}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function pullFromFirebase(path) {
    try {
      const cleanPath = String(path).replace(/^\/+/, "");
      const res = await fetch(`${DB_URL}/${cleanPath}.json`, { cache: "no-store" });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function getOtpRadar(phone, role) {
    const clean = String(phone || "").replace(/\D/g, "").slice(-10) || "guest";
    const key = `vega_otp_${role || "user"}_${clean}_${todayKey()}`;
    const used = Number(localStorage.getItem(key) || "0");
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, midnight - now);
    return {
      key,
      used,
      remaining: Math.max(0, OTP_LIMIT - used),
      allowed: used < OTP_LIMIT,
      hours: Math.floor(diff / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      resetTime: midnight.toLocaleTimeString("te-IN", { hour: "2-digit", minute: "2-digit" })
    };
  }

  function consumeOtpQuota(phone, role) {
    const info = getOtpRadar(phone, role);
    if (!info.allowed) return info;
    const next = info.used + 1;
    localStorage.setItem(info.key, String(next));
    syncToFirebase(`vega_otp_limits/${role || "user"}_${info.key.split("_")[3]}_${todayKey()}`, {
      used: next,
      limit: OTP_LIMIT,
      updatedAt: new Date().toISOString()
    });
    return Object.assign({}, info, { used: next, remaining: OTP_LIMIT - next, allowed: true });
  }

  function maskActor(role, id) {
    const tail = String(id || "0000").replace(/[^a-zA-Z0-9]/g, "").slice(-4) || "0000";
    return `${String(role || "user").toUpperCase()}-***${tail}`;
  }

  async function requestWalletTxn({ role, userId, type, amount }) {
    const amt = Number(amount || 0);
    if (!["LOAD", "WITHDRAW"].includes(type) || amt <= 0) return { ok: false, error: "సరైన మొత్తం ఇవ్వండి." };
    const txn = {
      txnId: "TXN-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase(),
      role,
      actorRef: maskActor(role, userId),
      type,
      amount: amt,
      status: "PENDING_ADMIN",
      createdAt: new Date().toISOString()
    };
    const txns = JSON.parse(localStorage.getItem("vega_wallet_txns") || "[]");
    txns.unshift(txn);
    localStorage.setItem("vega_wallet_txns", JSON.stringify(txns));
    await syncToFirebase(`vega_wallet_txns/${txn.txnId}`, txn);
    await syncToFirebase(`vega_admin_wallet_queue/${txn.txnId}`, txn);
    return { ok: true, txn };
  }

  async function adminReviewWalletTxn(txnId, decision) {
    if (!sessionStorage.getItem("vega_admin_session")) return { ok: false, error: "Admin auth required." };
    const txns = JSON.parse(localStorage.getItem("vega_wallet_txns") || "[]");
    const idx = txns.findIndex(t => t.txnId === txnId);
    if (idx === -1) return { ok: false, error: "Txn not found." };
    const txn = txns[idx];
    if (txn.status === "APPROVED" && decision === "APPROVED") return { ok: false, error: "Already approved." };

    txn.status = decision;
    txn.reviewedAt = new Date().toISOString();
    txns[idx] = txn;
    localStorage.setItem("vega_wallet_txns", JSON.stringify(txns));

    const wKey = `vega_wallet_${txn.role}_${txn.actorRef}`;
    const wallet = JSON.parse(localStorage.getItem(wKey) || '{"balance":0}');
    if (decision === "APPROVED") {
      wallet.balance = txn.type === "LOAD"
        ? Number(wallet.balance || 0) + Number(txn.amount)
        : Math.max(0, Number(wallet.balance || 0) - Number(txn.amount));
      localStorage.setItem(wKey, JSON.stringify(wallet));
      await syncToFirebase(`vega_wallets/${txn.role}/${txn.actorRef}`, wallet);
    }
    await syncToFirebase(`vega_wallet_txns/${txnId}`, txn);
    await syncToFirebase(`vega_admin_wallet_queue/${txnId}`, txn);
    return { ok: true, txn, balance: wallet.balance };
  }

  async function syncAllCollections() {
    const [remoteProds, remoteOrders, remoteRiders, remoteTxns] = await Promise.all([
      pullFromFirebase("vega_products"),
      pullFromFirebase("vega_orders"),
      pullFromFirebase("vega_riders"),
      pullFromFirebase("vega_wallet_txns")
    ]);
    if (Array.isArray(remoteProds)) localStorage.setItem("vega_products", JSON.stringify(remoteProds));
    if (remoteOrders && typeof remoteOrders === "object") {
      const list = Array.isArray(remoteOrders) ? remoteOrders : Object.values(remoteOrders);
      localStorage.setItem("vega_orders", JSON.stringify(list));
    }
    if (remoteRiders && typeof remoteRiders === "object") {
      localStorage.setItem("vega_riders_map", JSON.stringify(remoteRiders));
    }
    if (remoteTxns && typeof remoteTxns === "object") {
      const tList = Array.isArray(remoteTxns) ? remoteTxns : Object.values(remoteTxns);
      localStorage.setItem("vega_wallet_txns", JSON.stringify(tList));
    }
  }

  window.VegaSync = {
    DB_URL,
    OTP_LIMIT,
    syncToFirebase,
    pullFromFirebase,
    getOtpRadar,
    consumeOtpQuota,
    maskActor,
    requestWalletTxn,
    adminReviewWalletTxn,
    syncAllCollections
  };
})();
