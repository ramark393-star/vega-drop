(function (global) {
  'use strict';

  const VEGA_OTP_API = 'https://script.google.com/macros/s/AKfycbzQHDqBwnq_o4aT1m0dUmhaSsiKFmRVujPmWm8WoORhUoOWFBLjXp7y0HlTz8y18pWp0g/exec';

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCEmEDS73bc13Aee961KkGGFQNQ2UwINsc",
    authDomain: "vegadrop-785f1.firebaseapp.com",
    databaseURL: "https://vegadrop-785f1-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "vegadrop-785f1",
    storageBucket: "vegadrop-785f1.firebasestorage.app",
    messagingSenderId: "1017680951001",
    appId: "1:1017680951001:web:f71e5eb276fd8907f6f0c8"
  };

  if (global.firebase && !global.firebase.apps.length) {
    global.firebase.initializeApp(FIREBASE_CONFIG);
  }

  const KEYS = {
    USERS: 'VEGA_USERS_V1',
    ORDERS: 'VEGA_ORDERS_V1',
    KYC: 'VEGA_KYC_V1',
    PARTNERS: 'VEGA_PARTNERS_V1',
    PROMOS: 'VEGA_PROMOS_V1',
    CONFIG: 'VEGA_CONFIG_V1',
    SESSION: 'VEGA_SESSION_V1',
    OTP_LOG: 'VEGA_OTP_LOG_V1',
    SETTLEMENTS: 'VEGA_SETTLEMENTS_V1',
    SNAPSHOTS: 'VEGA_SNAPSHOTS_V1'
  };

  const DEFAULT_CONFIG = {
    walletMaxCapPercent: 30,
    referralRewardAmount: 25,
    baseDeliveryFee: 20,
    perKmFee: 8,
    minOrderForFreeDelivery: 299,
    gstPercent: 5,
    adminPhones: ['8886081409']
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
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function cleanPhone(p) {
    return String(p || '').replace(/\D/g, '').slice(-10);
  }

  function dbRef(path) {
    if (!global.firebase || !global.firebase.database) return null;
    return global.firebase.database().ref(path);
  }

  function getRole() {
    const path = (location.pathname || '').toLowerCase();
    if (path.includes('admin')) return 'admin';
    if (path.includes('rider') || path.includes('partner')) return 'partner';
    if (path.includes('shop') || path.includes('vendor')) return 'vendor';
    return 'customer';
  }

  function getConfig() {
    const cfg = read(KEYS.CONFIG, {});
    return Object.assign({}, DEFAULT_CONFIG, cfg);
  }

  function saveConfig(partial) {
    const next = Object.assign(getConfig(), partial);
    write(KEYS.CONFIG, next);
    const r = dbRef('config');
    if (r) r.set(next).catch(() => {});
    return next;
  }

  function isAdminPhone(phone) {
    const p = cleanPhone(phone);
    const admins = (getConfig().adminPhones || []).map(cleanPhone);
    return admins.includes(p);
  }

  async function ensureFirebaseAuth() {
    if (!global.firebase || !global.firebase.auth) return;
    if (!global.firebase.auth().currentUser) {
      await global.firebase.auth().signInAnonymously();
    }
  }

  async function syncFromCloud(phone, role) {
    if (!global.firebase || !global.firebase.database) return;
    const db = global.firebase.database();
    const p = cleanPhone(phone);
    const isAdmin = role === 'admin' || isAdminPhone(phone);

    try {
      await ensureFirebaseAuth();
      const cfgSnap = await db.ref('config').once('value');
      if (cfgSnap.exists()) {
        write(KEYS.CONFIG, Object.assign({}, DEFAULT_CONFIG, cfgSnap.val()));
      }

      if (isAdmin) {
        const [uSnap, kSnap] = await Promise.all([
          db.ref('users').once('value'),
          db.ref('kyc').once('value')
        ]);
        if (uSnap.exists()) write(KEYS.USERS, uSnap.val() || {});
        if (kSnap.exists()) write(KEYS.KYC, kSnap.val() || {});
      } else if (p.length === 10) {
        const [uSnap, kSnap] = await Promise.all([
          db.ref('users/' + p).once('value'),
          db.ref('kyc/' + p).once('value')
        ]);
        if (uSnap.exists()) {
          const users = read(KEYS.USERS, {});
          users[p] = uSnap.val();
          write(KEYS.USERS, users);
        }
        if (kSnap.exists()) {
          const kycList = read(KEYS.KYC, {});
          kycList[p] = kSnap.val();
          write(KEYS.KYC, kycList);
        }
      }

      const oSnap = await db.ref('orders').once('value');
      if (oSnap.exists()) {
        const val = oSnap.val();
        const arr = Array.isArray(val) ? val : Object.values(val || {});
        arr.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        write(KEYS.ORDERS, arr);
      }
    } catch (e) {
      console.warn('Cloud sync warning:', e);
    }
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
          {
            id: uid('TXN'),
            type: 'CREDIT',
            amount: 50,
            reason: 'Welcome Bonus',
            at: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      write(KEYS.USERS, users);
      const r = dbRef('users/' + p);
      if (r) r.set(users[p]).catch(() => {});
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
    const r = dbRef('users/' + p);
    if (r) r.set(users[p]).catch(() => {});
    return users[p];
  }

  const auth = {
    pendingPhone: null,

    async requestOTP(phone, email) {
      const p = cleanPhone(phone);
      const em = String(email || '').trim();
      if (p.length !== 10 && !em) return { ok: false, error: 'సరైన 10 అంకెల నంబర్ లేదా Email ఇవ్వండి' };

      if (getRole() === 'admin' && p.length === 10 && !isAdminPhone(p)) {
        return { ok: false, error: 'ఈ నంబర్‌కు Admin యాక్సెస్ లేదు.' };
      }

      try {
        const params = new URLSearchParams({
          action: 'send',
          phone: p,
          email: em,
          role: getRole()
        });
        const res = await fetch(`${VEGA_OTP_API}?${params.toString()}`, { method: 'GET', redirect: 'follow' });
        const data = await res.json();
        const isOk = !!(data && (data.success || data.ok));
        if (!isOk) {
          const errMsg = data && data.error
            ? (typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error)))
            : (data && data.message || 'WhatsApp OTP పంపడం విఫలమైంది');
          return { ok: false, error: errMsg };
        }
        this.pendingPhone = p || em;
        return { ok: true, message: 'OTP విజయవంతంగా పంపబడింది!', waSent: !!data.waSent, emailSent: !!data.emailSent };
      } catch (err) {
        return { ok: false, error: 'OTP సర్వర్ లోపం: ' + (err.message || 'మళ్ళీ ప్రయత్నించండి') };
      }
    },

    async verifyOTP(code, role, explicitPhoneOrEmail) {
      const c = String(code || '').trim();
      const target = explicitPhoneOrEmail ? (cleanPhone(explicitPhoneOrEmail) || String(explicitPhoneOrEmail).trim()) : this.pendingPhone;
      if (!target) {
        return { ok: false, error: 'ముందు OTP రిక్వెస్ట్ చేయండి' };
      }
      if (c.length !== 6) {
        return { ok: false, error: '6 అంకెల OTP ఎంటర్ చేయండి' };
      }

      const finalRole = role || getRole();
      if (finalRole === 'admin' && target.length === 10 && !isAdminPhone(target)) {
        return { ok: false, error: 'Admin యాక్సెస్ అనుమతి లేదు.' };
      }

      try {
        const params = new URLSearchParams({
          action: 'verify',
          phone: target.includes('@') ? '' : target,
          email: target.includes('@') ? target : '',
          otp: c
        });
        const res = await fetch(`${VEGA_OTP_API}?${params.toString()}`, { method: 'GET', redirect: 'follow' });
        const data = await res.json();
        const isOk = !!(data && (data.success || data.ok));
        if (!isOk) {
          return { ok: false, error: (data && (data.message || data.error)) || 'తప్పు OTP. మళ్ళీ ప్రయత్నించండి.' };
        }

        if (!target.includes('@')) {
          await syncFromCloud(target, finalRole);
          const user = ensureUser(target, finalRole);
          const session = {
            phone: user.phone,
            role: finalRole,
            loggedInAt: new Date().toISOString()
          };
          write(KEYS.SESSION, session);
          return { ok: true, user, session };
        } else {
          const cleanId = target.replace(/[^a-zA-Z0-9]/g, '_');
          const session = { phone: cleanId, email: target, role: finalRole, loggedInAt: new Date().toISOString() };
          write(KEYS.SESSION, session);
          return { ok: true, user: session, session };
        }
      } catch (err) {
        return { ok: false, error: 'వెరిఫికేషన్ లోపం. మళ్ళీ ప్రయత్నించండి.' };
      }
    },

    getSession() {
      return read(KEYS.SESSION, null);
    },

    logout() {
      localStorage.removeItem(KEYS.SESSION);
      if (global.firebase && global.firebase.auth) {
        global.firebase.auth().signOut().catch(() => {});
      }
    }
  };

  const wallet = {
    getBalance(phone) {
      const u = getUser(phone);
      return u ? u.walletBalance : 0;
    },
    getMaxCapPercent() {
      return getConfig().walletMaxCapPercent;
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
        u.walletTxns.unshift({
          id: uid('TXN'),
          type: 'CREDIT',
          amount: amt,
          reason: reason || 'Credit',
          at: new Date().toISOString()
        });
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
        cur.walletTxns.unshift({
          id: uid('TXN'),
          type: 'DEBIT',
          amount: amt,
          reason: reason || 'Order Payment',
          at: new Date().toISOString()
        });
        return cur;
      });
      return { ok: true, user: updated };
    },
    setMaxCapPercent(pct) {
      const val = Math.min(100, Math.max(0, Number(pct || 0)));
      return saveConfig({ walletMaxCapPercent: val });
    },
    settleToBankOrUPI(phone, amount, destination) {
      const deb = this.debit(phone, amount, 'Settlement to ' + (destination || 'Bank/UPI'));
      if (!deb.ok) return deb;
      const list = read(KEYS.SETTLEMENTS, []);
      const entry = {
        id: uid('STL'),
        phone: cleanPhone(phone),
        amount: Number(amount),
        destination: destination || 'UPI',
        status: 'REQUESTED',
        at: new Date().toISOString()
      };
      list.unshift(entry);
      write(KEYS.SETTLEMENTS, list);
      return { ok: true, settlement: entry, user: deb.user };
    },
    getSettlements(phone) {
      const p = cleanPhone(phone);
      const list = read(KEYS.SETTLEMENTS, []);
      return p ? list.filter(s => s.phone === p) : list;
    },
    getPayouts() {
      return read(KEYS.SETTLEMENTS, []);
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
    submit(phoneOrObj, data) {
      let p = '';
      let payload = {};
      if (typeof phoneOrObj === 'object' && phoneOrObj !== null) {
        p = cleanPhone(phoneOrObj.phone);
        payload = phoneOrObj;
      } else {
        p = cleanPhone(phoneOrObj);
        payload = data || {};
      }
      if (p.length !== 10) return { ok: false, error: 'Invalid phone' };
      const list = read(KEYS.KYC, {});
      list[p] = Object.assign(
        { phone: p, status: 'PENDING', submittedAt: new Date().toISOString() },
        payload
      );
      write(KEYS.KYC, list);
      const r = dbRef('kyc/' + p);
      if (r) r.set(list[p]).catch(() => {});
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
    getAll() {
      return this.listAll();
    },
    review(phone, status, note) {
      const p = cleanPhone(phone);
      const list = read(KEYS.KYC, {});
      if (!list[p]) return { ok: false, error: 'Not found' };
      list[p].status = status;
      list[p].note = note || '';
      list[p].reviewedAt = new Date().toISOString();
      write(KEYS.KYC, list);
      const r = dbRef('kyc/' + p);
      if (r) r.set(list[p]).catch(() => {});
      return { ok: true, kyc: list[p] };
    }
  };

  const orders = {
    create(payload) {
      const list = read(KEYS.ORDERS, []);
      const rand = Math.floor(10 + Math.random() * 90);
      const order = Object.assign(
        {
          id: 'VG' + Date.now().toString().slice(-6) + rand,
          status: 'PLACED',
          createdAt: new Date().toISOString(),
          timeline: [{ status: 'PLACED', at: new Date().toISOString() }]
        },
        payload
      );
      list.unshift(order);
      write(KEYS.ORDERS, list);
      const r = dbRef('orders/' + order.id);
      if (r) r.set(order).catch(() => {});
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
      const r = dbRef('orders/' + orderId);
      if (r) r.set(list[idx]).catch(() => {});
      return list[idx];
    }
  };

  const backup = {
    exportAll() {
      const dump = {};
      Object.values(KEYS).forEach(k => {
        if (k !== KEYS.SNAPSHOTS) dump[k] = read(k, null);
      });
      return dump;
    },
    createSnapshot(tag) {
      const snaps = read(KEYS.SNAPSHOTS, []);
      const snap = {
        id: uid('SNAP'),
        tag: tag || 'AUTO',
        at: new Date().toISOString(),
        data: this.exportAll()
      };
      snaps.unshift(snap);
      write(KEYS.SNAPSHOTS, snaps.slice(0, 20));
      return { ok: true, snapshot: snap };
    },
    restoreSnapshot(jsonStr) {
      const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
      const dataObj = parsed && parsed.data ? parsed.data : parsed;
      let count = 0;
      Object.keys(dataObj || {}).forEach(k => {
        if (dataObj[k] !== null) {
          write(k, dataObj[k]);
          count++;
        }
      });
      return { ok: true, restoredKeysCount: count };
    },
    getStatus() {
      const snaps = read(KEYS.SNAPSHOTS, []);
      return {
        status: 'ACTIVE',
        totalSnapshots: snaps.length,
        lastBackupAt: snaps.length ? snaps[0].at : null
      };
    },
    download() {
      const blob = new Blob([JSON.stringify(this.exportAll(), null, 2)], {
        type: 'application/json'
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'vegadrop-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
    },
    downloadBackup() {
      this.download();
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
    backup,
    syncFromCloud
  };
})(window);
