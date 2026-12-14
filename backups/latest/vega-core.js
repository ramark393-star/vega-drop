// VEGA-DROP Production Core Engine - Maddineni Technologies
(function(global) {
  'use strict';

  const STORAGE_KEYS = {
    WALLET_CAP: 'vega_admin_wallet_cap_pool',
    KYC_LIST: 'vega_kyc_submissions',
    AUTH_USER: 'vega_auth_session',
    PAYOUTS: 'vega_payout_settlements',
    ORDERS: 'vega_customer_orders',
    SHOP_MENU: 'vega_shop_menu_items',
    RIDER_DELIVERIES: 'vega_rider_deliveries',
    BACKUPS: 'vega_auto_backups',
    TELEMETRY: 'vega_telemetry_logs',
    ADMIN_AUTH: 'vega_admin_auth_session'
  };

  function getRole() {
    const p = (location.pathname || '').toLowerCase();
    if (p.includes('rider')) return 'rider';
    if (p.includes('shop')) return 'shop';
    if (p.includes('admin')) return 'admin';
    return 'customer';
  }

  // 1. Admin Wallet Cap Pool (₹10,000 initial cap pool)
  const AdminWalletCap = {
    getPool() {
      const saved = localStorage.getItem(STORAGE_KEYS.WALLET_CAP);
      if (saved) return JSON.parse(saved);
      const initial = { totalCap: 10000, usedCap: 0, remainingCap: 10000, lastUpdated: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEYS.WALLET_CAP, JSON.stringify(initial));
      return initial;
    },
    deduct(amount, reason) {
      const pool = this.getPool();
      const amt = Number(amount) || 0;
      if (amt <= 0) return { ok: false, error: 'Invalid amount' };
      if (pool.remainingCap < amt) return { ok: false, error: 'Admin Wallet Cap Limit (₹10,000) exceeded!' };
      pool.usedCap += amt;
      pool.remainingCap = Math.max(0, pool.totalCap - pool.usedCap);
      pool.lastUpdated = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.WALLET_CAP, JSON.stringify(pool));
      Telemetry.log('CAP_DEDUCT', { amount: amt, reason, remainingCap: pool.remainingCap });
      BackupEngine.createSnapshot('CAP_DEDUCT');
      return { ok: true, pool };
    },
    topUp(amount) {
      const pool = this.getPool();
      const amt = Number(amount) || 0;
      pool.totalCap += amt;
      pool.remainingCap += amt;
      pool.lastUpdated = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.WALLET_CAP, JSON.stringify(pool));
      BackupEngine.createSnapshot('CAP_TOPUP');
      return pool;
    }
  };

  // 2. KYC Engine (100% Free, Auto-Approved for instant onboarding)
  const KYCEngine = {
    list() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.KYC_LIST) || '[]'); } catch { return []; }
    },
    submit(data) {
      const list = this.list();
      const entry = {
        id: 'KYC_' + Date.now(),
        role: data.role || getRole(),
        name: data.name || 'Partner',
        phone: data.phone || '',
        aadhaarLast4: data.aadhaarLast4 || 'XXXX',
        pan: data.pan || 'XXXXX0000X',
        upiId: data.upiId || '',
        vehicleNo: data.vehicleNo || '',
        status: 'APPROVED',
        feeCharged: 0,
        submittedAt: new Date().toISOString()
      };
      list.unshift(entry);
      localStorage.setItem(STORAGE_KEYS.KYC_LIST, JSON.stringify(list));
      Telemetry.log('KYC_APPROVED', { id: entry.id, role: entry.role, fee: 0 });
      BackupEngine.createSnapshot('KYC_SUBMIT');
      return { ok: true, entry };
    },
    isApproved(phone) {
      if (!phone) return false;
      return this.list().some(k => k.phone === phone && k.status === 'APPROVED');
    }
  };

  // 3. Direct WhatsApp OTP via Backend (No SMS, No Demo OTP, No wa.me redirect)
  const WhatsAppAuth = {
    pendingPhone: null,
    pendingOtp: null,
    requestOTP(phone) {
      const clean = String(phone || '').replace(/\D/g, '');
      if (clean.length < 10) {
        return { ok: false, error: 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.' };
      }
      this.pendingPhone = clean.slice(-10);
      this.pendingOtp = null;
      const apiUrl = global.VEGA_OTP_API || localStorage.getItem('VEGA_OTP_API') ||
        'https://script.google.com/macros/s/AKfycbwtmkGZNLxkF-VFu-O32hcOH1yBuv0YR1wkv9BYT3i7HMopH-roKEvVl_fboSq_3NwBKw/exec';
      if (apiUrl) {
        try {
          fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'GEN_OTP', phone: '91' + this.pendingPhone, channel: 'whatsapp', role: getRole() })
          })
            .then((res) => res.json())
            .then((data) => {
              if (data && data.otp) {
                this.pendingOtp = String(data.otp).trim();
              }
            })
            .catch(() => {});
        } catch (e) {}
      }
      return {
        ok: true,
        phone: this.pendingPhone,
        message: 'మీ మొబైల్ నంబర్ (+91 ' + this.pendingPhone + ') కు OTP పంపబడింది. దయచేసి మీ WhatsApp లో వచ్చిన 6 అంకెల OTP ని నమోదు చేయండి.'
      };
    },
    verifyOTP(otpInput) {
      const code = String(otpInput || '').trim();
      if (!/^\d{6}$/.test(code)) {
        return { ok: false, error: 'దయచేసి సరైన 6 అంకెల OTP ని నమోదు చేయండి.' };
      }
      if (!this.pendingPhone) {
        return { ok: false, error: 'ముందుగా OTP ను అభ్యర్థించండి.' };
      }
      if (!this.pendingOtp) {
        return { ok: false, error: 'సర్వర్ నుండి OTP ఇంకా రాలేదు లేదా OTP గడువు ముగిసింది. దయచేసి కొద్ది క్షణాల్లో మళ్ళీ ప్రయత్నించండి.' };
      }
      if (code !== this.pendingOtp) {
        return { ok: false, error: 'మీరు నమోదు చేసిన OTP తప్పుగా ఉంది. దయచేసి మీ WhatsApp లో వచ్చిన సరైన 6 అంకెల OTP ని నమోదు చేయండి.' };
      }
      const session = { phone: this.pendingPhone, role: getRole(), verifiedVia: 'WHATSAPP_ONLY', loggedInAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(session));
      this.pendingOtp = null;
      BackupEngine.createSnapshot('AUTH_LOGIN');
      return { ok: true, session };
    },
    getSession() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH_USER) || 'null'); } catch { return null; }
    },
    logout() {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
      this.pendingPhone = null;
      this.pendingOtp = null;
    }
  };

  // 4. Payout Ledger & Settlement Engine (Admin Cap Pool -> Rider/Shop UPI)
  const PayoutLedger = {
    list() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYOUTS) || '[]'); } catch { return []; }
    },
    settle(partnerPhone, upiId, amount, role) {
      const deduct = AdminWalletCap.deduct(amount, 'Payout to ${role} (${partnerPhone})');
      if (!deduct.ok) return deduct;
      const list = this.list();
      const tx = {
        txId: 'TXN_' + Date.now(),
        partnerPhone,
        upiId,
        amount: Number(amount),
        role,
        status: 'SETTLED_FROM_CAP_POOL',
        settledAt: new Date().toISOString()
      };
      list.unshift(tx);
      localStorage.setItem(STORAGE_KEYS.PAYOUTS, JSON.stringify(list));
      BackupEngine.createSnapshot('PAYOUT_SETTLED');
      return { ok: true, tx, pool: deduct.pool };
    }
  };

  // 5. Order Engine
  const OrderEngine = {
    list() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]'); } catch { return []; }
    },
    placeOrder(orderData) {
      const list = this.list();
      const order = {
        orderId: 'ORD_' + Math.floor(100000 + Math.random() * 900000),
        customerPhone: orderData.customerPhone || '',
        shopName: orderData.shopName || 'Local Store',
        items: orderData.items || [],
        totalAmount: Number(orderData.totalAmount) || 0,
        deliveryAddress: orderData.deliveryAddress || '',
        status: 'PLACED',
        paymentMethod: orderData.paymentMethod || 'UPI',
        createdAt: new Date().toISOString()
      };
      list.unshift(order);
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
      Telemetry.log('ORDER_PLACED', { orderId: order.orderId, amount: order.totalAmount });
      BackupEngine.createSnapshot('ORDER_PLACED');
      return { ok: true, order };
    },
    updateStatus(orderId, status) {
      const list = this.list();
      const idx = list.findIndex(o => o.orderId === orderId);
      if (idx === -1) return { ok: false, error: 'Order not found' };
      list[idx].status = status;
      list[idx].updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
      BackupEngine.createSnapshot('ORDER_STATUS');
      return { ok: true, order: list[idx] };
    }
  };

  // 6. Auto Backup & Restore Engine
  const BackupEngine = {
    createSnapshot(trigger) {
      try {
        const backups = JSON.parse(localStorage.getItem(STORAGE_KEYS.BACKUPS) || '[]');
        const snap = {
          id: 'BKP_' + Date.now(),
          trigger,
          timestamp: new Date().toISOString(),
          data: {
            walletCap: localStorage.getItem(STORAGE_KEYS.WALLET_CAP),
            kycList: localStorage.getItem(STORAGE_KEYS.KYC_LIST),
            payouts: localStorage.getItem(STORAGE_KEYS.PAYOUTS),
            orders: localStorage.getItem(STORAGE_KEYS.ORDERS)
          }
        };
        backups.unshift(snap);
        if (backups.length > 10) backups.length = 10;
        localStorage.setItem(STORAGE_KEYS.BACKUPS, JSON.stringify(backups));
      } catch (e) {}
    },
    listSnapshots() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.BACKUPS) || '[]'); } catch { return []; }
    },
    restoreLatest() {
      const snaps = this.listSnapshots();
      if (!snaps.length) return { ok: false, error: 'No backups found' };
      const d = snaps[0].data;
      if (d.walletCap) localStorage.setItem(STORAGE_KEYS.WALLET_CAP, d.walletCap);
      if (d.kycList) localStorage.setItem(STORAGE_KEYS.KYC_LIST, d.kycList);
      if (d.payouts) localStorage.setItem(STORAGE_KEYS.PAYOUTS, d.payouts);
      if (d.orders) localStorage.setItem(STORAGE_KEYS.ORDERS, d.orders);
      return { ok: true, restoredFrom: snaps[0].timestamp };
    }
  };

  // 7. Shop Menu Engine
  const ShopMenuEngine = {
    list() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOP_MENU) || '[]'); } catch { return []; }
    },
    addItem(item) {
      const list = this.list();
      const entry = {
        id: 'ITEM_' + Date.now(),
        name: item.name || 'Product',
        price: Number(item.price) || 0,
        category: item.category || 'General',
        inStock: item.inStock !== false,
        addedAt: new Date().toISOString()
      };
      list.unshift(entry);
      localStorage.setItem(STORAGE_KEYS.SHOP_MENU, JSON.stringify(list));
      return { ok: true, item: entry };
    },
    toggleStock(id) {
      const list = this.list();
      const idx = list.findIndex(i => i.id === id);
      if (idx > -1) {
        list[idx].inStock = !list[idx].inStock;
        localStorage.setItem(STORAGE_KEYS.SHOP_MENU, JSON.stringify(list));
      }
      return list;
    }
  };

  // 8. Rider Delivery Engine
  const RiderEngine = {
    list() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.RIDER_DELIVERIES) || '[]'); } catch { return []; }
    },
    acceptDelivery(orderId, riderPhone) {
      const list = this.list();
      const entry = {
        deliveryId: 'DEL_' + Date.now(),
        orderId,
        riderPhone,
        status: 'ACCEPTED',
        acceptedAt: new Date().toISOString()
      };
      list.unshift(entry);
      localStorage.setItem(STORAGE_KEYS.RIDER_DELIVERIES, JSON.stringify(list));
      OrderEngine.updateStatus(orderId, 'OUT_FOR_DELIVERY');
      return { ok: true, delivery: entry };
    },
    completeDelivery(deliveryId) {
      const list = this.list();
      const idx = list.findIndex(d => d.deliveryId === deliveryId);
      if (idx === -1) return { ok: false, error: 'Delivery not found' };
      list[idx].status = 'DELIVERED';
      list[idx].completedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.RIDER_DELIVERIES, JSON.stringify(list));
      OrderEngine.updateStatus(list[idx].orderId, 'DELIVERED');
      return { ok: true, delivery: list[idx] };
    }
  };

  // 9. Telemetry & Error Self-Heal
  const Telemetry = {
    log(event, meta) {
      try {
        const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.TELEMETRY) || '[]');
        logs.unshift({ event, meta, role: getRole(), ts: new Date().toISOString() });
        if (logs.length > 50) logs.length = 50;
        localStorage.setItem(STORAGE_KEYS.TELEMETRY, JSON.stringify(logs));
      } catch (e) {}
    },
    getLogs() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.TELEMETRY) || '[]'); } catch { return []; }
    }
  };

  // 10. Admin Auth (Passcode protected)
  const AdminAuth = {
    verifyPasscode(code) {
      if (String(code) === '393939' || String(code) === 'VEGA393') {
        const s = { role: 'admin', loggedInAt: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, JSON.stringify(s));
        return { ok: true, session: s };
      }
      return { ok: false, error: 'Invalid Admin Passcode' };
    },
    isAuthenticated() {
      return !!localStorage.getItem(STORAGE_KEYS.ADMIN_AUTH);
    },
    logout() {
      localStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
    }
  };

  // 11. Live Sync BroadcastChannel
  const LiveSync = {
    channel: typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vega_drop_live_sync') : null,
    emit(type, payload) {
      if (this.channel) {
        try { this.channel.postMessage({ type, payload, ts: Date.now() }); } catch (e) {}
      }
    },
    on(handler) {
      if (this.channel && typeof handler === 'function') {
        this.channel.onmessage = (e) => handler(e.data);
      }
    }
  };

  global.VegaCore = {
    auth: WhatsAppAuth,
    AdminWalletCap,
    KYCEngine,
    WhatsAppAuth,
    PayoutLedger,
    OrderEngine,
    BackupEngine,
    ShopMenuEngine,
    RiderEngine,
    Telemetry,
    AdminAuth,
    LiveSync
  };
})(window);
