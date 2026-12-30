(function (w, d) {
  'use strict';

  var CFG = w.VEGA_CONFIG || {};
  var RTDB_URL = String(CFG.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
  var GAS_URL = String(CFG.GAS_OTP_URL || '');

  w.VEGADROP_OTP_CONFIG = {
    firebaseRtdbUrl: RTDB_URL,
    gasOtpUrl: GAS_URL,
    otpLength: 6,
    otpTtlMs: 300000
  };

  function normPhone(v) {
    var digits = String(v || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length > 10) digits = digits.slice(-10);
    return digits;
  }

  function isTe() {
    var lang = (localStorage.getItem('vega_lang') || localStorage.getItem('vegadrop_lang') || d.documentElement.lang || 'en').toLowerCase();
    return lang.indexOf('te') === 0;
  }

  function txt(en, te) {
    return isTe() ? te : en;
  }

  var KYC_MAP = {
    vega_customers: 'customers',
    vegadrop_riders: 'riders',
    vegadrop_shops: 'shops',
    vegadrop_support_kyc: 'support'
  };

  var _rawSetItem = Storage.prototype.setItem;
  var _syncingFromCloud = false;

  function itemKey(item) {
    if (!item || typeof item !== 'object') return '';
    return normPhone(item.mobile || item.phone || item.id || '') || String(item.id || item.name || '');
  }

  function mergeLists(localArr, remoteObj) {
    var map = {};
    var i, k, item;
    if (Array.isArray(localArr)) {
      for (i = 0; i < localArr.length; i++) {
        item = localArr[i];
        k = itemKey(item);
        if (k) map[k] = item;
      }
    }
    if (remoteObj && typeof remoteObj === 'object') {
      var list = Array.isArray(remoteObj) ? remoteObj : Object.keys(remoteObj).map(function (key) { return remoteObj[key]; });
      for (i = 0; i < list.length; i++) {
        item = list[i];
        if (!item || typeof item !== 'object') continue;
        k = itemKey(item);
        if (!k) continue;
        if (!map[k]) {
          map[k] = item;
        } else {
          var lTime = Number(map[k].updatedAt || map[k].createdAt || 0);
          var rTime = Number(item.updatedAt || item.createdAt || 0);
          if (rTime >= lTime || (item.status && item.status !== map[k].status && rTime >= lTime)) {
            map[k] = Object.assign({}, map[k], item);
          }
        }
      }
    }
    return Object.keys(map).map(function (key) { return map[key]; });
  }

  async function pushKeyToFirebase(storageKey, rawVal) {
    var node = KYC_MAP[storageKey];
    if (!node || !RTDB_URL) return;
    try {
      var arr = JSON.parse(rawVal || '[]');
      if (!Array.isArray(arr)) return;
      var payload = {};
      arr.forEach(function (item, idx) {
        var k = itemKey(item) || ('item_' + idx);
        payload[k] = Object.assign({}, item, { updatedAt: item.updatedAt || Date.now() });
      });
      await fetch(RTDB_URL + '/kyc/' + node + '.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      console.warn('Firebase KYC push failed for ' + node + ':', e);
    }
  }

  async function pullAllFromFirebase() {
    if (!RTDB_URL) return;
    var keys = Object.keys(KYC_MAP);
    var changed = false;
    for (var i = 0; i < keys.length; i++) {
      var sk = keys[i];
      var node = KYC_MAP[sk];
      try {
        var res = await fetch(RTDB_URL + '/kyc/' + node + '.json', { cache: 'no-store' });
        if (!res.ok) continue;
        var remoteData = await res.json();
        if (!remoteData) continue;
        var localArr = [];
        try { localArr = JSON.parse(localStorage.getItem(sk) || '[]'); } catch (_) {}
        var merged = mergeLists(localArr, remoteData);
        var mergedStr = JSON.stringify(merged);
        if (mergedStr !== JSON.stringify(localArr)) {
          _syncingFromCloud = true;
          _rawSetItem.call(localStorage, sk, mergedStr);
          _syncingFromCloud = false;
          changed = true;
        }
      } catch (e) {
        console.warn('Firebase KYC pull failed for ' + node + ':', e);
      }
    }
    if (changed) {
      w.dispatchEvent(new CustomEvent('vega:kyc-synced'));
      if (typeof w.renderCustomers === 'function') try { w.renderCustomers(); } catch (_) {}
      if (typeof w.renderRiders === 'function') try { w.renderRiders(); } catch (_) {}
      if (typeof w.renderUserState === 'function') try { w.renderUserState(); } catch (_) {}
    }
  }

  Storage.prototype.setItem = function (key, value) {
    _rawSetItem.call(this, key, value);
    if (this === w.localStorage && !_syncingFromCloud && KYC_MAP[key]) {
      pushKeyToFirebase(key, value);
    }
  };

  w.VegaKycSync = {
    pullAll: pullAllFromFirebase,
    pushKey: pushKeyToFirebase,
    upsertRecord: function (storageKey, record) {
      var arr = [];
      try { arr = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (_) {}
      if (!Array.isArray(arr)) arr = [];
      var k = itemKey(record);
      var idx = arr.findIndex(function (x) { return itemKey(x) === k; });
      var rec = Object.assign({ status: 'Pending', createdAt: Date.now() }, record, { updatedAt: Date.now() });
      if (idx >= 0) arr[idx] = Object.assign({}, arr[idx], rec);
      else arr.push(rec);
      localStorage.setItem(storageKey, JSON.stringify(arr));
      return rec;
    }
  };

  async function sendRealOtp(phone, role) {
    var p = normPhone(phone);
    if (!/^[6-9]\d{9}$/.test(p)) {
      return { ok: false, error: txt('Enter valid 10-digit +91 mobile number', 'సరైన 10-అంకెల +91 మొబైల్ నంబర్ నమోదు చేయండి') };
    }
    if (!w.VegaOTP || typeof w.VegaOTP.sendWhatsAppOtp !== 'function') {
      return { ok: false, error: txt('OTP service unavailable. Check network.', 'OTP సర్వీస్ అందుబాటులో లేదు. నెట్‌వర్క్ తనిఖీ చేయండి.') };
    }
    try {
      return await w.VegaOTP.sendWhatsAppOtp({ phone: p, role: role || 'user', channel: 'whatsapp' });
    } catch (e) {
      return { ok: false, error: txt('Network/API error sending OTP.', 'OTP పంపడంలో నెట్‌వర్క్/API లోపం.') };
    }
  }

  async function verifyRealOtp(phone, otp, role) {
    var p = normPhone(phone);
    var code = String(otp || '').replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(p)) {
      return { ok: false, error: txt('Invalid +91 mobile number', 'సరైన +91 మొబైల్ నంబర్ కాదు') };
    }
    if (!/^\d{6}$/.test(code)) {
      return { ok: false, error: txt('Enter 6-digit OTP', '6-అంకెల OTP నమోదు చేయండి') };
    }
    if (!w.VegaOTP || typeof w.VegaOTP.verifyOtp !== 'function') {
      return { ok: false, error: txt('OTP verification service unavailable.', 'OTP వెరిఫికేషన్ సర్వీస్ అందుబాటులో లేదు.') };
    }
    try {
      return await w.VegaOTP.verifyOtp({ phone: p, otp: code, role: role || 'user' });
    } catch (e) {
      return { ok: false, error: txt('Network/API error verifying OTP.', 'OTP వెరిఫై చేయడంలో నెట్‌వర్క్/API లోపం.') };
    }
  }

  function createOtpWidget(opts) {
    var state = { verifiedPhone: null };
    var wrap = d.createElement('div');
    wrap.className = 'vega-otp-widget';
    wrap.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;';

    var row1 = d.createElement('div');
    row1.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;';

    var prefix = d.createElement('span');
    prefix.textContent = '+91';
    prefix.style.cssText = 'font-weight:700;color:#0f172a;padding:6px 10px;background:#e2e8f0;border-radius:6px;font-size:13px;';

    var sendBtn = d.createElement('button');
    sendBtn.type = 'button';
    sendBtn.textContent = 'Send OTP / ఓటిపి పంపండి';
    sendBtn.style.cssText = 'padding:8px 12px;border:none;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;font-size:13px;';

    var otpInput = d.createElement('input');
    otpInput.type = 'tel';
    otpInput.maxLength = 6;
    otpInput.placeholder = '6-digit OTP';
    otpInput.style.cssText = 'width:120px;padding:8px 10px;border:1px solid #94a3b8;border-radius:8px;font-size:14px;letter-spacing:2px;text-align:center;';

    var verifyBtn = d.createElement('button');
    verifyBtn.type = 'button';
    verifyBtn.textContent = 'Verify OTP / ఓటిపి నిర్ధారించండి';
    verifyBtn.style.cssText = 'padding:8px 12px;border:none;border-radius:8px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;font-size:13px;';

    var statusEl = d.createElement('div');
    statusEl.style.cssText = 'margin-top:6px;font-size:12px;font-weight:600;color:#475569;';

    row1.appendChild(prefix);
    row1.appendChild(sendBtn);
    row1.appendChild(otpInput);
    row1.appendChild(verifyBtn);
    wrap.appendChild(row1);
    wrap.appendChild(statusEl);

    sendBtn.addEventListener('click', async function () {
      var phone = normPhone(opts.getPhone());
      state.verifiedPhone = null;
      sendBtn.disabled = true;
      statusEl.style.color = '#0284c7';
      statusEl.textContent = txt('Sending 6-digit WhatsApp OTP...', '6-అంకెల WhatsApp OTP పంపుతున్నాము...');
      var res = await sendRealOtp(phone, opts.role);
      sendBtn.disabled = false;
      if (res && res.ok) {
        statusEl.style.color = '#15803d';
        statusEl.textContent = txt('OTP sent to +91 ' + phone + ' via WhatsApp.', '+91 ' + phone + ' కి WhatsApp OTP పంపబడింది.');
      } else {
        statusEl.style.color = '#dc2626';
        statusEl.textContent = (res && res.error) || txt('Failed to send OTP.', 'OTP పంపడం విఫలమైంది.');
      }
    });

    verifyBtn.addEventListener('click', async function () {
      var phone = normPhone(opts.getPhone());
      var otp = otpInput.value.trim();
      verifyBtn.disabled = true;
      statusEl.style.color = '#0284c7';
      statusEl.textContent = txt('Verifying OTP...', 'OTP నిర్ధారిస్తున్నాము...');
      var res = await verifyRealOtp(phone, otp, opts.role);
      verifyBtn.disabled = false;
      if (res && res.ok) {
        state.verifiedPhone = phone;
        statusEl.style.color = '#15803d';
        statusEl.textContent = txt('OTP Verified (+91 ' + phone + ')', 'OTP నిర్ధారించబడింది (+91 ' + phone + ')');
        if (typeof opts.onVerified === 'function') opts.onVerified(phone);
      } else {
        state.verifiedPhone = null;
        statusEl.style.color = '#dc2626';
        statusEl.textContent = (res && res.error) || txt('Invalid OTP.', 'తప్పు OTP.');
      }
    });

    return {
      el: wrap,
      isVerified: function () {
        var p = normPhone(opts.getPhone());
        return Boolean(p && state.verifiedPhone === p);
      }
    };
  }

  function wireCustomerApp() {
    var loginForm = d.getElementById('login-form');
    var loginMob = d.getElementById('login-mobile');
    if (loginForm && loginMob && !loginForm.dataset.vegaOtpWired) {
      loginForm.dataset.vegaOtpWired = '1';
      var loginOtp = createOtpWidget({ role: 'customer', getPhone: function () { return loginMob.value; } });
      loginMob.insertAdjacentElement('afterend', loginOtp.el);
      loginForm.addEventListener('submit', function (e) {
        if (!loginOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please send and verify 6-digit WhatsApp OTP first.', 'దయచేసి ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
        }
      }, true);
    }

    var signupForm = d.getElementById('signup-form');
    var custMob = d.getElementById('cust-mobile');
    if (signupForm && custMob && !signupForm.dataset.vegaOtpWired) {
      signupForm.dataset.vegaOtpWired = '1';
      var signupOtp = createOtpWidget({ role: 'customer', getPhone: function () { return custMob.value; } });
      custMob.insertAdjacentElement('afterend', signupOtp.el);
      signupForm.addEventListener('submit', function (e) {
        if (!signupOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please send and verify 6-digit WhatsApp OTP before KYC signup.', 'KYC సైన్ అప్ ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
        }
      }, true);
    }
  }

  function wireRiderApp() {
    var loginMob = d.getElementById('loginMob');
    var loginOtpInput = d.getElementById('loginOtp');
    var lblOtp = d.getElementById('lblOtp');
    if (loginMob && loginOtpInput) {
      loginOtpInput.maxLength = 6;
      loginOtpInput.placeholder = '6-digit OTP';
      if (lblOtp) lblOtp.textContent = 'Enter 6-Digit WhatsApp OTP / 6-అంకెల ఓటిపి';

      w.sendOtp = async function () {
        var phone = normPhone(loginMob.value);
        if (!/^[6-9]\d{9}$/.test(phone)) {
          alert(txt('Enter valid 10-digit +91 mobile number.', 'సరైన 10-అంకెల +91 మొబైల్ నంబర్ నమోదు చేయండి.'));
          return;
        }
        var btn = d.getElementById('btnSendOtp');
        if (btn) btn.disabled = true;
        var res = await sendRealOtp(phone, 'rider');
        if (btn) btn.disabled = false;
        if (res && res.ok) {
          var box = d.getElementById('otpBox');
          if (box) box.style.display = 'block';
          alert(txt('6-digit OTP sent to WhatsApp (+91 ' + phone + ').', '+91 ' + phone + ' కి 6-అంకెల WhatsApp OTP పంపబడింది.'));
        } else {
          alert((res && res.error) || txt('Failed to send OTP.', 'OTP పంపడం విఫలమైంది.'));
        }
      };

      var origVerifyLogin = w.verifyLogin;
      w.verifyLogin = async function () {
        var phone = normPhone(loginMob.value);
        var code = String(loginOtpInput.value || '').trim();
        var res = await verifyRealOtp(phone, code, 'rider');
        if (!res || !res.ok) {
          alert((res && res.error) || txt('Invalid 6-digit OTP.', 'తప్పు 6-అంకెల OTP.'));
          return;
        }
        try {
          var riders = JSON.parse(localStorage.getItem('vegadrop_riders') || '[]');
          var found = riders.find(function (r) { return normPhone(r.mobile || r.phone) === phone; });
          if (!found) {
            alert(txt('Rider not registered yet. Please complete KYC Sign Up.', 'రైడర్ ఇంకా నమోదు కాలేదు. దయచేసి KYC సైన్ అప్ పూర్తి చేయండి.'));
            return;
          }
          localStorage.setItem('vegadrop_current_rider', phone);
          if (typeof w.loadRiderDashboard === 'function') w.loadRiderDashboard(found);
          else location.reload();
        } catch (err) {
          if (typeof origVerifyLogin === 'function') origVerifyLogin();
        }
      };
    }

    var regMob = d.getElementById('regMob');
    if (regMob && !regMob.dataset.vegaOtpWired) {
      regMob.dataset.vegaOtpWired = '1';
      var riderRegOtp = createOtpWidget({ role: 'rider', getPhone: function () { return regMob.value; } });
      regMob.insertAdjacentElement('afterend', riderRegOtp.el);
      var origSubmitReg = w.submitReg;
      if (typeof origSubmitReg === 'function') {
        w.submitReg = function () {
          if (!riderRegOtp.isVerified()) {
            alert(txt('Please send and verify 6-digit WhatsApp OTP first.', 'దయచేసి ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
            return;
          }
          return origSubmitReg.apply(this, arguments);
        };
      }
    }
  }

  function wireShopApp() {
    var gate = d.getElementById('shopKycGate');
    var phoneInput = d.getElementById('shopPhoneInput');
    var otpInput = d.getElementById('shopOtpInput');
    var unlockBtn = d.getElementById('unlockShopBtn');
    if (!gate || !phoneInput || !otpInput || !unlockBtn || gate.dataset.vegaOtpWired) return;
    gate.dataset.vegaOtpWired = '1';

    var verifiedPhone = null;
    var bar = d.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center;';

    var sendBtn = d.createElement('button');
    sendBtn.type = 'button';
    sendBtn.textContent = 'Send OTP / ఓటిపి పంపండి';
    sendBtn.style.cssText = 'padding:8px 12px;border:none;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;';

    var verifyBtn = d.createElement('button');
    verifyBtn.type = 'button';
    verifyBtn.textContent = 'Verify OTP / ఓటిపి నిర్ధారించండి';
    verifyBtn.style.cssText = 'padding:8px 12px;border:none;border-radius:8px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;';

    var statusEl = d.createElement('div');
    statusEl.style.cssText = 'width:100%;font-size:12px;font-weight:600;color:#475569;';

    bar.appendChild(sendBtn);
    bar.appendChild(verifyBtn);
    bar.appendChild(statusEl);
    otpInput.insertAdjacentElement('afterend', bar);

    sendBtn.addEventListener('click', async function () {
      var p = normPhone(phoneInput.value);
      verifiedPhone = null;
      sendBtn.disabled = true;
      statusEl.style.color = '#0284c7';
      statusEl.textContent = txt('Sending WhatsApp OTP...', 'WhatsApp OTP పంపుతున్నాము...');
      var res = await sendRealOtp(p, 'shop');
      sendBtn.disabled = false;
      if (res && res.ok) {
        statusEl.style.color = '#15803d';
        statusEl.textContent = txt('6-digit OTP sent to +91 ' + p, '+91 ' + p + ' కి 6-అంకెల OTP పంపబడింది');
      } else {
        statusEl.style.color = '#dc2626';
        statusEl.textContent = (res && res.error) || txt('Failed to send OTP.', 'OTP పంపడం విఫలమైంది.');
      }
    });

    verifyBtn.addEventListener('click', async function () {
      var p = normPhone(phoneInput.value);
      var code = otpInput.value.trim();
      verifyBtn.disabled = true;
      var res = await verifyRealOtp(p, code, 'shop');
      verifyBtn.disabled = false;
      if (res && res.ok) {
        verifiedPhone = p;
        statusEl.style.color = '#15803d';
        statusEl.textContent = txt('OTP Verified (+91 ' + p + ')', 'OTP నిర్ధారించబడింది (+91 ' + p + ')');
      } else {
        verifiedPhone = null;
        statusEl.style.color = '#dc2626';
        statusEl.textContent = (res && res.error) || txt('Invalid OTP.', 'తప్పు OTP.');
      }
    });

    unlockBtn.addEventListener('click', function (e) {
      var p = normPhone(phoneInput.value);
      if (verifiedPhone !== p) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert(txt('Please send and verify 6-digit WhatsApp OTP first.', 'దయచేసి ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
        return;
      }
      var nameEl = d.getElementById('shopNameInput');
      var kycEl = d.getElementById('shopKycInput');
      w.VegaKycSync.upsertRecord('vegadrop_shops', {
        id: 'SHOP_' + p,
        name: nameEl ? nameEl.value.trim() : '',
        kycId: kycEl ? kycEl.value.trim() : '',
        mobile: p,
        role: 'shop',
        status: 'Pending'
      });
    }, true);
  }

  function wireSupportApp() {
    var tForm = d.getElementById('ticketForm');
    var tPhone = d.getElementById('tPhone');
    if (tForm && tPhone && !tForm.dataset.vegaOtpWired) {
      tForm.dataset.vegaOtpWired = '1';
      var tOtp = createOtpWidget({ role: 'support', getPhone: function () { return tPhone.value; } });
      tPhone.insertAdjacentElement('afterend', tOtp.el);
      tForm.addEventListener('submit', function (e) {
        if (!tOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please send and verify 6-digit WhatsApp OTP first.', 'దయచేసి ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
          return;
        }
        var p = normPhone(tPhone.value);
        w.VegaKycSync.upsertRecord('vegadrop_support_kyc', {
          id: 'SUP_' + p,
          mobile: p,
          role: 'support',
          status: 'Verified'
        });
      }, true);
    }

    var hForm = d.getElementById('helpForm');
    var hPhone = d.getElementById('hPhone');
    if (hForm && hPhone && !hForm.dataset.vegaOtpWired) {
      hForm.dataset.vegaOtpWired = '1';
      var hOtp = createOtpWidget({ role: 'support', getPhone: function () { return hPhone.value; } });
      hPhone.insertAdjacentElement('afterend', hOtp.el);
      hForm.addEventListener('submit', function (e) {
        if (!hOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please send and verify 6-digit WhatsApp OTP first.', 'దయచేసి ముందుగా 6-అంకెల WhatsApp OTP పంపి నిర్ధారించండి.'));
        }
      }, true);
    }
  }

  function initAll() {
    pullAllFromFirebase();
    wireCustomerApp();
    wireRiderApp();
    wireShopApp();
    wireSupportApp();
  }

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})(window, document);
