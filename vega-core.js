(function (global) {
  'use strict';

  try { localStorage.removeItem('VEGA_OTP_API'); } catch (e) {}

  const KEYS = {
    USERS: 'VEGA_USERS_V1',
    ORDERS: 'VEGA_ORDERS_V1',
    KYC: 'VEGA_KYC_V1',
    PARTNERS: 'VEGA_PARTNERS_V1',
    PROMOS: 'VEGA_PROMOS_V1',
    CONFIG: 'VEGA_CONFIG_V1',
    SESSION: 'VEGA_SESSION_V1',
    OTP_LOG: 'VEGA_OTP_LOG_V1'
  };

  const DEFAULT_CONFIG = {
    walletMaxCapPercent: 30,
    referralRewardAmount: 25,
    baseDeliveryFee: 20,
    perKmFee: 8,
    minOrderForFreeDelivery: 299,
    gstPercent: 5,
    adminPhones: ['9999999999', '9848012345', '8885554444']
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function cleanPhone(p) {
    return String(p || '').replace(/\D/g, '').slice(-10);
  }

  function getConfig() {
    const cfg = read(KEYS.CONFIG, {});
    return Object.assign({}, DEFAULT_CONFIG, cfg);
  }

  function saveConfig(partial) {
    const next = Object.assign(getConfig(), partial);
    write(KEYS.CONFIG, next);
    return next;
  }

  function ensureUser(phone, role) {
    const p = cleanPhone(phone);
    if (p.length !== 10) return null;
    const users = read(KEYS.USERS, {});
    if (!users[p]) {
      users[p] = {
        phone: p,
        name: 'Vega User ' + p.slice(-4),
        role: role || 'customer',
        walletBalance: 50,
        referralCode: 'VEGA' + p.slice(-4),
        referredBy: null,
        walletTxns: [
          { id: uid('TXN'), type: 'CREDIT', amount: 50, reason: 'Welcome Bonus', at: new Date().toISOString() }
        ],
        createdAt: new Date().toISOString()
      };
      write(KEYS.USERS, users);
    }
    return users[p];
  }

  function getUser(phone) {
    const p = cleanPhone(phone);
    const users = read(KEYS.USERS, {});
    return users[p] || null;
  }

  function updateUser(phone, updater) {
    const p = cleanPhone(phone);
    const users = read(KEYS.USERS, {});
    if (!users[p]) return null;
    users[p] = updater(users[p]);
    write(KEYS.USERS, users);
    return users[p];
  }

  function getRole() {
    const path = (location.pathname || '').toLowerCase();
    if (path.includes('admin')) return 'admin';
    if (path.includes('partner')) return 'partner';
    if (path.includes('vendor')) return 'vendor';
    return 'customer';
  }

  const auth = {
    pendingOtp: null,
    pendingPhone: null,

    requestOTP(phone) {
      const p = cleanPhone(phone);
      if (p.length !== 10) return { ok: false, error: 'సరైన 10 అంకెల నంబర్ ఇవ్వండి' };
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      this.pendingOtp = otp;
      this.pendingPhone = p;

      const log = read(KEYS.OTP_LOG, []);
      log.unshift({ phone: p, otp, role: getRole(), at: new Date().toISOString() });
      write(KEYS.OTP_LOG, log.slice(0, 20));

      const apiUrl = global.VEGA_OTP_API ||
        ''https://script.google.com/macros/s/AKfycbzpHhpYbVdDQmyQnFi_hEjweGYRjTzK4KE5PfHOAR-DSUgw3fBXC9_a88E7v-S6L4vv6g/exec';';
      if (apiUrl) {
        try {
          fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'GEN_OTP', phone: '91' + this.pendingPhone, channel: 'whatsapp', role: getRole() })
          })
          .then(res => res.json())
          .then(data => {
            if (data && data.otp) {
              this.pendingOtp = String(data.otp);
            }
          })
          .catch(() => {});
        } catch (e) {}
      }

      return { ok: true, otp, message: 'WhatsApp ద్వారా OTP పంపబడింది.' };
    },

    verifyOTP(code, role) {
      const c = String(code || '').trim();
      if (!this.pendingPhone) return { ok: false, error: 'ముందు OTP రిక్వెస్ట్ చేయండి' };
      if (c !== this.pendingOtp) return { ok: false, error: 'తప్పు OTP. మళ్లీ ప్రయత్నించండి' };
      const finalRole = role || getRole();
      const user = ensureUser(this.pendingPhone, finalRole);
      const session = { phone: user.phone, role: finalRole, loggedInAt: new Date().toISOString() };
      write(KEYS.SESSION, session);
      this.pendingOtp = null;
      return { ok: true, user, session };
    },

    getSession() {
      return read(KEYS.SESSION, null);
    },

    logout() {
      localStorage.removeItem(KEYS.SESSION);
    }
  };

  const wallet = {
    getBalance(phone) {
      const u = getUser(phone);
      return u ? u.walletBalance : 0;
    },

    getMaxUsable(orderAmount, phone) {
      const cfg = getConfig();
      const bal = this.getBalance(phone);
      const cap = Math.floor((Number(orderAmount || 0) * cfg.walletMaxCapPercent) / 100);
      return Math.max(0, Math.min(bal, cap));
    },

    credit(phone, amount, reason) {
      const amt = Math.max(0, Number(amount || 0));
      if (!amt) return null;
      return updateUser(phone, u => {
        u.walletBalance = Number((u.walletBalance + amt).toFixed(2));
        u.walletTxns.unshift({ id: uid('TXN'), type: 'CREDIT', amount: amt, reason: reason || 'Credit', at: new Date().toISOString() });
        return u;
      });
    },

    debit(phone, amount, reason) {
      const amt = Math.max(0, Number(amount || 0));
      if (!amt) return { ok: false, error: 'Invalid amount' };
      const u = getUser(phone);
      if (!u || u.walletBalance < amt) return { ok: false, error: 'Insufficient wallet balance' };
      const updated = updateUser(phone, cur => {
        cur.walletBalance = Number((cur.walletBalance - amt).toFixed(2));
        cur.walletTxns.unshift({ id: uid('TXN'), type: 'DEBIT', amount: amt, reason: reason || 'Order Payment', at: new Date().toISOString() });
        return cur;
      });
      return { ok: true, user: updated };
    },

    setMaxCapPercent(pct) {
      const val = Math.min(100, Math.max(0, Number(pct || 0)));
      return saveConfig({ walletMaxCapPercent: val });
    }
  };

  const referral = {
    applyCode(phone, code) {
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode) return { ok: false, error: 'కోడ్ ఇవ్వండి' };
      const users = read(KEYS.USERS, {});
      const me = ensureUser(phone);
      if (!me) return { ok: false, error: 'Invalid user' };
      if (me.referredBy) return { ok: false, error: 'రిఫరల్ కోడ్ ఇప్పటికే వాడబడింది' };
      if (me.referralCode === cleanCode) return { ok: false, error: 'మీ స్వంత కోడ్ వాడలేరు' };
      const referrer = Object.values(users).find(u => u.referralCode === cleanCode);
      if (!referrer) return { ok: false, error: 'చెల్లని రిఫరల్ కోడ్' };

      const reward = getConfig().referralRewardAmount;
      updateUser(me.phone, u => {
        u.referredBy = referrer.phone;
        return u;
      });
      wallet.credit(me.phone, reward, 'Referral Signup Bonus');
      wallet.credit(referrer.phone, reward, 'Referral Reward (' + me.phone.slice(-4) + ')');
      return { ok: true, reward };
    }
  };

  const kyc = {
    submit(phone, data) {
      const p = cleanPhone(phone);
      if (p.length !== 10) return { ok: false, error: 'Invalid phone' };
      const list = read(KEYS.KYC, {});
      list[p] = Object.assign({ phone: p, status: 'PENDING', submittedAt: new Date().toISOString() }, data);
      write(KEYS.KYC, list);
      return { ok: true, kyc: list[p] };
    },

    get(phone) {
      const p = cleanPhone(phone);
      const list = read(KEYS.KYC, {});
      return list[p] || null;
    },

    listAll() {
      return Object.values(read(KEYS.KYC, {}));
    },

    review(phone, status, note) {
      const p = cleanPhone(phone);
      const list = read(KEYS.KYC, {});
      if (!list[p]) return { ok: false, error: 'Not found' };
      list[p].status = status;
      list[p].note = note || '';
      list[p].reviewedAt = new Date().toISOString();
      write(KEYS.KYC, list);
      return { ok: true, kyc: list[p] };
    }
  };

  const orders = {
    create(payload) {
      const list = read(KEYS.ORDERS, []);
      const order = Object.assign({
        id: 'VG' + Date.now().toString().slice(-6),
        status: 'PLACED',
        createdAt: new Date().toISOString(),
        timeline: [{ status: 'PLACED', at: new Date().toISOString() }]
      }, payload);
      list.unshift(order);
      write(KEYS.ORDERS, list);
      return order;
    },

    listAll() {
      return read(KEYS.ORDERS, []);
    },

    updateStatus(orderId, status) {
      const list = read(KEYS.ORDERS, []);
      const idx = list.findIndex(o => o.id === orderId);
      if (idx === -1) return null;
      list[idx].status = status;
      list[idx].timeline = list[idx].timeline || [];
      list[idx].timeline.push({ status, at: new Date().toISOString() });
      write(KEYS.ORDERS, list);
      return list[idx];
    }
  };

  const backup = {
    exportAll() {
      const dump = {};
      Object.values(KEYS).forEach(k => { dump[k] = read(k, null); });
      return dump;
    },

    download() {
      const blob = new Blob([JSON.stringify(this.exportAll(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'vegadrop-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
    }
  };

  global.VegaCore = {
    KEYS,
    getConfig,
    saveConfig,
    ensureUser,
    getUser,
    auth,
    wallet,
    referral,
    kyc,
    orders,
    backup
  };
})(window);
