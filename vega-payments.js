// =========================================================
// VEGA-DROP CENTRALIZED WALLET & PAYMENTS ENGINE (vega-payments.js)
// Works across Customer, Rider, Shop, Admin & Support Portals
// =========================================================
(function (window) {
  'use strict';

  const DEFAULT_MASTER_UPI = "vegadrop@okaxis";
  const STORAGE_WALLETS = "vega_central_wallets";
  const STORAGE_LEDGER = "vega_central_ledger";

  function loadWallets() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_WALLETS) || "{}");
    } catch {
      return {};
    }
  }

  function saveWallets(wallets) {
    localStorage.setItem(STORAGE_WALLETS, JSON.stringify(wallets));
  }

  function loadLedger() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_LEDGER) || "[]");
    } catch {
      return [];
    }
  }

  function saveLedger(ledger) {
    localStorage.setItem(STORAGE_LEDGER, JSON.stringify(ledger.slice(0, 200)));
  }

  window.VegaPayments = {
    version: "2.0",
    masterUpi: DEFAULT_MASTER_UPI,

    // 1. PhonePe / GPay / UPI Intent Link తయారు చేయడం
    buildUpiLink: function (amount, userId, customUpi) {
      const amt = Number(amount);
      if (!amt || amt <= 0) return null;
      const upiId = (customUpi || this.masterUpi).trim();
      const note = encodeURIComponent(`VEGADROP ${userId || "Wallet"} Topup`);
      const payee = encodeURIComponent("VEGA DROP");
      return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${payee}&am=${amt.toFixed(2)}&cu=INR&tn=${note}`;
    },

    // 2. యూజర్ ప్రస్తుత వాలెట్ బ్యాలెన్స్ చూడటం
    getBalance: function (userId) {
      const wallets = loadWallets();
      return Number(wallets[userId] || 0);
    },

    // 3. వాలెట్‌లోకి మనీ జమ చేయడం (UPI Top-up / Order Earning / Refund)
    creditWallet: function (userId, role, amount, reason, status = "VERIFIED") {
      const amt = Number(amount);
      if (!userId || !amt || amt <= 0) {
        return { ok: false, error: "సరైన అమౌంట్ మరియు యూజర్ వివరాలు అవసరం." };
      }

      const wallets = loadWallets();
      const newBalance = Number((Number(wallets[userId] || 0) + amt).toFixed(2));
      wallets[userId] = newBalance;
      saveWallets(wallets);

      const entry = {
        txnId: "TXN" + Date.now(),
        userId,
        userRole: String(role || "CUSTOMER").toUpperCase(),
        type: "CREDIT",
        amount: amt,
        reason: reason || "Wallet Top-up",
        status,
        newBalance,
        timestamp: new Date().toLocaleString()
      };

      const ledger = loadLedger();
      ledger.unshift(entry);
      saveLedger(ledger);

      if (window.firebase && firebase.apps && firebase.apps.length) {
        firebase.database().ref("wallet_logs").push(entry).catch(() => {});
      }

      return { ok: true, balance: newBalance, entry };
    },

    // 4. వాలెట్ నుండి విత్‌డ్రా రిక్వెస్ట్ (Wallet -> Bank / UPI)
    requestWithdraw: function (userId, role, amount, accountRef) {
      const amt = Number(amount);
      if (!userId || !amt || amt <= 0) {
        return { ok: false, error: "విత్‌డ్రా అమౌంట్ ఎంటర్ చేయండి." };
      }
      if (!accountRef || !String(accountRef).trim()) {
        return { ok: false, error: "మీ UPI ID లేదా బ్యాంక్ అకౌంట్ వివరాలు ఎంటర్ చేయండి." };
      }

      const currentBal = this.getBalance(userId);
      if (amt > currentBal) {
        return { ok: false, error: `వాలెట్‌లో సరిపడా బ్యాలెన్స్ లేదు (బ్యాలెన్స్: ₹${currentBal}).` };
      }

      const wallets = loadWallets();
      const newBalance = Number((currentBal - amt).toFixed(2));
      wallets[userId] = newBalance;
      saveWallets(wallets);

      const entry = {
        txnId: "WD" + Date.now(),
        userId,
        userRole: String(role || "CUSTOMER").toUpperCase(),
        type: "DEBIT",
        amount: amt,
        reason: `Wallet → Account (${accountRef})`,
        status: "WITHDRAW_PENDING",
        newBalance,
        timestamp: new Date().toLocaleString()
      };

      const ledger = loadLedger();
      ledger.unshift(entry);
      saveLedger(ledger);

      if (window.firebase && firebase.apps && firebase.apps.length) {
        firebase.database().ref("wallet_logs").push(entry).catch(() => {});
      }

      return { ok: true, balance: newBalance, entry };
    },

    // 5. అడ్మిన్ మాస్టర్ కంట్రోల్ (Add / Deduction / Debit)
    adminAdjustWallet: function (adminRole, targetUserId, targetRole, actionType, amount, reason) {
      if (String(adminRole).toLowerCase() !== "admin") {
        return { ok: false, error: "ఈ చర్యకు అడ్మిన్ పర్మిషన్ అవసరం." };
      }
      const amt = Number(amount);
      if (!amt || amt <= 0) return { ok: false, error: "సరైన అమౌంట్ ఎంటర్ చేయండి." };
      if (!reason || !reason.trim()) return { ok: false, error: "కారణం (Reason) తప్పనిసరిగా రాయండి." };

      if (actionType === "CREDIT") {
        return this.creditWallet(targetUserId, targetRole, amt, `Admin Add: ${reason}`, "ADMIN_APPROVED");
      }

      const currentBal = this.getBalance(targetUserId);
      if (amt > currentBal) {
        return { ok: false, error: "వాలెట్ బ్యాలెన్స్ కంటే ఎక్కువ అమౌంట్ డిడక్ట్ చేయలేరు." };
      }

      const wallets = loadWallets();
      const newBalance = Number((currentBal - amt).toFixed(2));
      wallets[targetUserId] = newBalance;
      saveWallets(wallets);

      const entry = {
        txnId: "ADM" + Date.now(),
        userId: targetUserId,
        userRole: String(targetRole || "USER").toUpperCase(),
        type: actionType, // DEDUCTION or DEBIT
        amount: amt,
        reason: `Admin ${actionType}: ${reason}`,
        status: "ADMIN_APPROVED",
        newBalance,
        timestamp: new Date().toLocaleString()
      };

      const ledger = loadLedger();
      ledger.unshift(entry);
      saveLedger(ledger);

      if (window.firebase && firebase.apps && firebase.apps.length) {
        firebase.database().ref("wallet_logs").push(entry).catch(() => {});
      }

      return { ok: true, balance: newBalance, entry };
    },

    // 6. యూజర్ ట్రాన్సాక్షన్ హిస్టరీ (Audit Log)
    getLedger: function (userId = null) {
      const ledger = loadLedger();
      if (!userId) return ledger;
      return ledger.filter(item => item.userId === userId);
    }
  };
})(window);
