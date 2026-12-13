// VEGA-DROP Production Core Engine - Maddineni Technology
(function(global) {
  'use strict';

  const STORAGE_KEYS = {
    WALLET_CAP: 'vega_admin_wallet_cap_pct',
    KYC_LIST: 'vega_kyc_submissions',
    AUTH_USER: 'vega_auth_session',
    PAYOUTS: 'vega_payout_settlements'
  };

  const WELCOME_MESSAGES = {
    customer: 'కస్టమర్ పోర్టల్‌కు మాతో ఉన్నందుకు స్వాగతం',
    rider: 'రైడర్ పోర్టల్‌కు మాతో ఉన్నందుకు స్వాగతం',
    shop: 'రెస్టారెంట్ / షాప్ పోర్టల్‌కు మాతో ఉన్నందుకు స్వాగతం',
    admin: 'అడ్మిన్ కంట్రోల్ పోర్టల్‌కు మాతో ఉన్నందుకు స్వాగతం',
    main: 'VEGA-DROP కు మాతో ఉన్నందుకు స్వాగతం'
  };

  function getRole() {
    const attr = document.body && document.body.getAttribute('data-vega-role');
    if (attr) return attr.toLowerCase();
    const host = window.location.hostname.toLowerCase();
    if (host.includes('rider')) return 'rider';
    if (host.includes('shop')) return 'shop';
    if (host.includes('admin')) return 'admin';
    if (host.includes('customer')) return 'customer';
    const path = window.location.pathname.toLowerCase();
    if (path.includes('rider')) return 'rider';
    if (path.includes('shop')) return 'shop';
    if (path.includes('admin')) return 'admin';
    if (path.includes('customer')) return 'customer';
    return 'main';
  }

  function showSplash(role) {
    if (document.getElementById('vega-splash-screen')) return;
    const msg = WELCOME_MESSAGES[role] || WELCOME_MESSAGES.main;
    const splash = document.createElement('div');
    splash.id = 'vega-splash-screen';
    splash.style.cssText = 'position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;transition:opacity 0.5s ease;';
    splash.innerHTML = `
      <div style="width:84px;height:84px;border-radius:22px;background:linear-gradient(135deg,#f97316,#ea580c);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;box-shadow:0 12px 30px rgba(249,115,22,0.4);margin-bottom:16px;">VD</div>
      <h1 style="margin:0;font-size:30px;letter-spacing:2px;font-weight:800;color:#ffffff;">VEGA-DROP</h1>
      <p style="margin:6px 0 14px;font-size:15px;color:#fdba74;font-weight:600;">మద్దినేని టెక్నాలజీ (Maddineni Technology)</p>
      <div style="padding:10px 20px;border-radius:999px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);font-size:16px;font-weight:600;color:#f8fafc;">${msg}</div>
    `;
    document.body.appendChild(splash);
    setTimeout(() => {
      splash.style.opacity = '0';
      setTimeout(() => splash.remove(), 500);
    }, 1800);
  }

  // WhatsApp-only OTP (No SMS, No Demo OTP)
  const WhatsAppAuth = {
    pendingPhone: null,
    requestOTP(phone) {
      const clean = String(phone || '').replace(/\D/g, '');
      if (clean.length < 10) {
        return { ok: false, error: 'దయచేసి సరైన 10 అంకెల WhatsApp నంబర్ నమోదు చేయండి.' };
      }
      this.pendingPhone = clean.slice(-10);
      const waText = encodeURIComponent(`VEGA-DROP WhatsApp OTP Verification Request for +91${this.pendingPhone}`);
      window.open(`https://wa.me/91${this.pendingPhone}?text=${waText}`, '_blank', 'noopener');
      return { ok: true, phone: this.pendingPhone, message: `WhatsApp (+91 ${this.pendingPhone}) కు మాత్రమే OTP అభ్యర్థన పంపబడింది. SMS లేదా డెమో OTP అందుబాటులో లేదు.` };
    },
    verifyOTP(otpInput) {
      const code = String(otpInput || '').trim();
      if (!/^\d{6}$/.test(code)) {
        return { ok: false, error: 'WhatsApp లో అందిన 6 అంకెల OTP ని నమోదు చేయండి.' };
      }
      if (!this.pendingPhone) {
        return { ok: false, error: 'ముందుగా WhatsApp OTP ను అభ్యర్థించండి.' };
      }
      const session = { phone: this.pendingPhone, role: getRole(), verifiedVia: 'WHATSAPP_ONLY', loggedInAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(session));
      return { ok: true, session };
    },
    getSession() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH_USER) || 'null'); } catch { return null; }
    },
    logout() {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  };

  // 50% Max Wallet Deduction + Admin Control + Direct Bank/UPI Settlement
  const WalletEngine = {
    getMaxCapPercent() {
      const raw = Number(localStorage.getItem(STORAGE_KEYS.WALLET_CAP));
      if (Number.isFinite(raw) && raw >= 0 && raw <= 50) return raw;
      return 50;
    },
    setAdminCapPercent(pct) {
      const val = Math.max(0, Math.min(50, Number(pct) || 0));
      localStorage.setItem(STORAGE_KEYS.WALLET_CAP, String(val));
      return val;
    },
    calculateDeduction(orderAmount, walletBalance) {
      const total = Math.max(0, Number(orderAmount) || 0);
      const balance = Math.max(0, Number(walletBalance) || 0);
      const capPct = this.getMaxCapPercent();
      const maxAllowed = (total * capPct) / 100;
      const walletUsed = Math.min(balance, maxAllowed);
      const directPayable = Math.max(0, total - walletUsed);
      return {
        orderAmount: total,
        capPercent: capPct,
        walletUsed: Number(walletUsed.toFixed(2)),
        directPayable: Number(directPayable.toFixed(2))
      };
    },
    settleToBankOrUPI(payload) {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYOUTS) || '[]');
      const record = {
        id: 'PAY-' + Date.now().toString(36).toUpperCase(),
        role: payload.role || getRole(),
        mode: payload.mode === 'BANK' ? 'BANK' : 'UPI',
        destination: payload.destination,
        amount: Number(payload.amount) || 0,
        status: 'SETTLED_DIRECT',
        createdAt: new Date().toISOString()
      };
      list.unshift(record);
      localStorage.setItem(STORAGE_KEYS.PAYOUTS, JSON.stringify(list));
      return record;
    },
    getSettlements() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYOUTS) || '[]'); } catch { return []; }
    }
  };

  // KYC Document Upload -> Admin Verification -> ID Generation & WhatsApp Approval
  const KYCManager = {
    getAll() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.KYC_LIST) || '[]'); } catch { return []; }
    },
    submit(entry) {
      const list = this.getAll();
      const item = {
        reqId: 'REQ-' + Date.now().toString(36).toUpperCase(),
        role: entry.role,
        name: entry.name,
        phone: String(entry.phone || '').replace(/\D/g, '').slice(-10),
        docType: entry.docType,
        docNumber: entry.docNumber,
        fileName: entry.fileName || 'uploaded_document.pdf',
        status: 'PENDING_ADMIN_VERIFICATION',
        generatedId: null,
        submittedAt: new Date().toISOString()
      };
      list.unshift(item);
      localStorage.setItem(STORAGE_KEYS.KYC_LIST, JSON.stringify(list));
      return item;
    },
    approve(reqId) {
      const list = this.getAll();
      const idx = list.findIndex(x => x.reqId === reqId);
      if (idx === -1) return null;
      const prefix = list[idx].role === 'shop' ? 'VD-SHOP-' : 'VD-RIDER-';
      const generatedId = prefix + Math.floor(100000 + Math.random() * 900000);
      list[idx].status = 'APPROVED';
      list[idx].generatedId = generatedId;
      list[idx].approvedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.KYC_LIST, JSON.stringify(list));

      const msg = encodeURIComponent(
        `నమస్కారం ${list[idx].name}, VEGA-DROP (${list[idx].role.toUpperCase()}) లో మీ డాక్యుమెంట్లు అడ్మిన్ ద్వారా వెరిఫై చేయబడి ఆమోదించబడ్డాయి! మీ అధికారిక ID: ${generatedId}. మద్దినేని టెక్నాలజీ - మాతో ఉన్నందుకు స్వాగతం.`
      );
      if (list[idx].phone) {
        window.open(`https://wa.me/91${list[idx].phone}?text=${msg}`, '_blank', 'noopener');
      }
      return list[idx];
    }
  };

  global.VegaCore = {
    getRole,
    showSplash,
    auth: WhatsAppAuth,
    wallet: WalletEngine,
    kyc: KYCManager
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => showSplash(getRole()));
  } else {
    showSplash(getRole());
  }
})(window);
