(function (w, d) {
  'use strict';

  var CFG = w.VEGA_CONFIG || {};
  var RTDB_URL = String(CFG.FIREBASE_RTDB_URL || '').replace(/\/+$/, '');
  var GAS_URL = String(CFG.GAS_OTP_URL || '');

  w.VEGADROP_OTP_CONFIG = {
    firebaseRdbUrl: RTDB_URL,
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

  function isValidPhone(v) {
    return /^[6-9]\d{9}$/.test(normPhone(v));
  }

  function isTe() {
    var lang = String(localStorage.getItem('vega_lang') || d.documentElement.lang || '').toLowerCase();
    return lang.indexOf('te') === 0;
  }

  function txt(en, te) {
    return isTe() ? te : en;
  }

  function biTxt(te, en) {
    return te + ' / ' + en;
  }

  var KYC_MAP = {
    vega_customers: 'customers',
    vegadrop_riders: 'riders',
    vegadrop_shops: 'shops',
    vegadrop_support_kyc: 'support'
  };

  var _rawSetItem = Storage.prototype.setItem;
  var _syncingFromCloud = false;

  function safeParse(str, fallback) {
    try { return JSON.parse(str); } catch (_) { return fallback; }
  }

  function getStoredList(key) {
    var val = safeParse(localStorage.getItem(key) || '[]', []);
    return Array.isArray(val) ? val : [];
  }

  function setStoredList(key, arr) {
    _rawSetItem.call(localStorage, key, JSON.stringify(arr));
  }

  function upsertLocalRecord(key, record) {
    if (!record || typeof record !== 'object') return;
    var phone = normPhone(record.mobile || record.phone || record.id);
    if (!phone) return;
    var list = getStoredList(key);
    var idx = list.findIndex(function (x) {
      return normPhone((x && (x.mobile || x.phone || x.id)) || '') === phone;
    });
    if (idx >= 0) {
      list[idx] = Object.assign({}, list[idx], record, { mobile: phone });
    } else {
      list.push(Object.assign({}, record, { mobile: phone }));
    }
    setStoredList(key, list);
  }

  function fbUrl(path) {
    if (!RTDB_URL) return '';
    return RTDB_URL + '/' + path.replace(/^\/+/, '') + '.json';
  }

  async function fbGet(path) {
    var url = fbUrl(path);
    if (!url) return null;
    try {
      var res = await fetch(url, { method: 'GET' });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function fbPut(path, data) {
    var url = fbUrl(path);
    if (!url) return false;
    try {
      var res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function syncCollectionToFirebase(localKey, valStr) {
    var folder = KYC_MAP[localKey];
    if (!folder || !RTDB_URL) return;
    var arr = safeParse(valStr, []);
    if (!Array.isArray(arr)) return;
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      var phone = normPhone(item && (item.mobile || item.phone || item.id));
      if (phone) {
        await fbPut('kyc/' + folder + '/' + phone, Object.assign({}, item, {
          mobile: phone,
          updatedAt: item.updatedAt || Date.now()
        }));
      }
    }
  }

  Storage.prototype.setItem = function (key, value) {
    _rawSetItem.call(this, key, value);
    if (!_syncingFromCloud && this === localStorage && KYC_MAP[key]) {
      syncCollectionToFirebase(key, value);
    }
  };

  async function pullAllFromFirebase() {
    if (!RTDB_URL) return;
    _syncingFromCloud = true;
    try {
      var keys = Object.keys(KYC_MAP);
      for (var i = 0; i < keys.length; i++) {
        var localKey = keys[i];
        var folder = KYC_MAP[localKey];
        var data = await fbGet('kyc/' + folder);
        if (data && typeof data === 'object') {
          var list = getStoredList(localKey);
          Object.keys(data).forEach(function (k) {
            var rec = data[k];
            if (!rec || typeof rec !== 'object') return;
            var phone = normPhone(rec.mobile || rec.phone || k);
            if (!phone) return;
            var idx = list.findIndex(function (x) {
              return normPhone((x && (x.mobile || x.phone || x.id)) || '') === phone;
            });
            if (idx >= 0) list[idx] = Object.assign({}, list[idx], rec, { mobile: phone });
            else list.push(Object.assign({}, rec, { mobile: phone }));
          });
          _rawSetItem.call(localStorage, localKey, JSON.stringify(list));
        }
      }
    } finally {
      _syncingFromCloud = false;
    }
  }

  // Rule 2 & Rule 3: Backend Mobile Lookup across both localStorage and Firebase RTDB
  async function lookupMobileInBackend(rawPhone) {
    var phone = normPhone(rawPhone);
    if (!isValidPhone(phone)) return { phone: phone, customer: null, rider: null };

    var custList = getStoredList('vega_customers');
    var riderList = getStoredList('vegadrop_riders');

    var localCust = custList.find(function (c) {
      return normPhone(c && (c.mobile || c.phone || c.id)) === phone;
    }) || null;
    var localRider = riderList.find(function (r) {
      return normPhone(r && (r.mobile || r.phone || r.id)) === phone;
    }) || null;

    var fbCust = await fbGet('kyc/customers/' + phone);
    var fbRider = await fbGet('kyc/riders/' + phone);

    if (fbCust && typeof fbCust === 'object') {
      localCust = Object.assign({}, localCust || {}, fbCust, { mobile: phone });
      _syncingFromCloud = true;
      upsertLocalRecord('vega_customers', localCust);
      _syncingFromCloud = false;
    }
    if (fbRider && typeof fbRider === 'object') {
      localRider = Object.assign({}, localRider || {}, fbRider, { mobile: phone });
      _syncingFromCloud = true;
      upsertLocalRecord('vegadrop_riders', localRider);
      _syncingFromCloud = false;
    }

    return { phone: phone, customer: localCust, rider: localRider };
  }

  function showBanner(anchorEl, id, msg, type) {
    if (!anchorEl) return;
    var box = d.getElementById(id);
    if (!box) {
      box = d.createElement('div');
      box.id = id;
      box.style.cssText = 'margin:8px 0;padding:10px 12px;border-radius:8px;font-size:13px;font-weight:600;line-height:1.4;';
      if (anchorEl.parentNode) anchorEl.parentNode.insertBefore(box, anchorEl.nextSibling);
    }
    if (type === 'error') {
      box.style.background = '#fee2e2';
      box.style.color = '#991b1b';
      box.style.border = '1px solid #fca5a5';
    } else if (type === 'warn') {
      box.style.background = '#fef3c7';
      box.style.color = '#92400e';
      box.style.border = '1px solid #fcd34d';
    } else {
      box.style.background = '#dcfce7';
      box.style.color = '#166534';
      box.style.border = '1px solid #86efac';
    }
    box.textContent = msg;
    box.style.display = msg ? 'block' : 'none';
  }

  // Rule 3 messages
  var MSG_BLOCK_RIDER_IN_CUST = biTxt(
    'ఈ నంబర్ ఇప్పటికే రైడర్ యాప్‌లో రిజిస్టర్ అయింది, కస్టమర్ రిజిస్ట్రేషన్ అనుమతించబడదు',
    'This number is already registered in the Rider app, Customer registration is not allowed'
  );
  var MSG_BLOCK_CUST_IN_RIDER = biTxt(
    'ఈ నంబర్ ఇప్పటికే కస్టమర్ యాప్‌లో రిజిస్టర్ అయింది, రైడర్ రిజిస్ట్రేషన్ అనుమతించబడదు',
    'This number is already registered in the Customer app, Rider registration is not allowed'
  );
  var MSG_NEW_NUMBER_KYC = biTxt(
    'ఇది కొత్త నంబర్, ముందుగా KYC రిజిస్ట్రేషన్ పూర్తి చేయండి',
    'New number detected, please complete KYC registration'
  );
  var MSG_EXISTING_SKIP_KYC = biTxt(
    'రిజిస్టర్ అయిన నంబర్ గుర్తించబడింది — OTP వెరిఫికేషన్ తర్వాత నేరుగా డ్యాష్‌బోర్డ్‌లోకి వెళ్లండి',
    'Registered number found — verify OTP to enter dashboard directly'
  );
  var MSG_SELF_ORDER_BLOCK = biTxt(
    'సెల్ఫ్ ఆర్డర్ అనుమతించబడదు',
    'Self-order with same mobile number is blocked'
  );

  // OTP Engine
  var _otpMemory = {};

  async function sendRealOtp(rawPhone, role) {
    var phone = normPhone(rawPhone);
    if (!isValidPhone(phone)) {
      return { ok: false, error: txt('Enter a valid 10-digit mobile number', 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి') };
    }
    var code = String(Math.floor(100000 + Math.random() * 900000));
    var exp = Date.now() + w.VEGADROP_OTP_CONFIG.otpTtlMs;
    _otpMemory[role + ':' + phone] = { code: code, exp: exp };
    _rawSetItem.call(localStorage, 'vegadrop_otp_' + role + '_' + phone, JSON.stringify({ code: code, exp: exp }));
    await fbPut('otp/' + role + '/' + phone, { code: code, exp: exp, ts: Date.now() });

    if (GAS_URL) {
      try {
        await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'send_otp', phone: phone, role: role, otp: code })
        });
      } catch (_) {}
    }
    return { ok: true, phone: phone, code: code };
  }

  async function verifyRealOtp(rawPhone, enteredCode, role) {
    var phone = normPhone(rawPhone);
    var code = String(enteredCode || '').trim();
    if (!code) return { ok: false, error: txt('Enter OTP', 'OTP నమోదు చేయండి') };

    var rec = _otpMemory[role + ':' + phone] || safeParse(localStorage.getItem('vegadrop_otp_' + role + '_' + phone) || 'null', null);
    if (!rec) rec = await fbGet('otp/' + role + '/' + phone);
    if (!rec || !rec.code) return { ok: false, error: txt('OTP not found. Please resend.', 'OTP కనుగొనబడలేదు. మళ్లీ పంపండి.') };
    if (Date.now() > Number(rec.exp || 0)) return { ok: false, error: txt('OTP expired. Please resend.', 'OTP గడువు ముగిసింది. మళ్లీ పంపండి.') };
    if (String(rec.code) !== code) return { ok: false, error: txt('Invalid OTP', 'తప్పు OTP') };

    return { ok: true, phone: phone };
  }

  function createOtpWidget(inputEl, role, options) {
    options = options || {};
    if (!inputEl || inputEl.dataset.vegaOtpWired === '1') return null;
    inputEl.dataset.vegaOtpWired = '1';

    var wrap = d.createElement('div');
    wrap.style.cssText = 'margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center;';

    var sendBtn = d.createElement('button');
    sendBtn.type = 'button';
    sendBtn.textContent = txt('Send OTP', 'OTP పంపండి');
    sendBtn.style.cssText = 'padding:8px 12px;border-radius:6px;border:none;background:#16a34a;color:#fff;font-weight:600;cursor:pointer;';

    var otpInput = d.createElement('input');
    otpInput.type = 'tel';
    otpInput.maxLength = 6;
    otpInput.placeholder = txt('6-digit OTP', '6 అంకెల OTP');
    otpInput.style.cssText = 'padding:8px;border:1px solid #cbd5e1;border-radius:6px;width:110px;';

    var verifyBtn = d.createElement('button');
    verifyBtn.type = 'button';
    verifyBtn.textContent = txt('Verify', 'వెరిఫై');
    verifyBtn.style.cssText = 'padding:8px 12px;border-radius:6px;border:none;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;';

    var statusEl = d.createElement('div');
    statusEl.style.cssText = 'width:100%;font-size:12px;color:#334155;';

    wrap.appendChild(sendBtn);
    wrap.appendChild(otpInput);
    wrap.appendChild(verifyBtn);
    wrap.appendChild(statusEl);
    if (inputEl.parentNode) inputEl.parentNode.insertBefore(wrap, inputEl.nextSibling);

    var verifiedPhone = '';

    sendBtn.addEventListener('click', async function () {
      var phone = normPhone(inputEl.value);
      if (typeof options.beforeSend === 'function') {
        var allowed = await options.beforeSend(phone, statusEl);
        if (allowed === false) return;
      }
      sendBtn.disabled = true;
      var res = await sendRealOtp(phone, role);
      sendBtn.disabled = false;
      if (!res.ok) {
        statusEl.style.color = '#dc2626';
        statusEl.textContent = res.error;
        return;
      }
      statusEl.style.color = '#15803d';
      statusEl.textContent = txt('OTP sent to ' + res.phone, res.phone + ' కు OTP పంపబడింది') + (GAS_URL ? '' : ' (Demo OTP: ' + res.code + ')');
    });

    verifyBtn.addEventListener('click', async function () {
      var phone = normPhone(inputEl.value);
      var res = await verifyRealOtp(phone, otpInput.value, role);
      if (!res.ok) {
        verifiedPhone = '';
        statusEl.style.color = '#dc2626';
        statusEl.textContent = res.error;
        return;
      }
      verifiedPhone = res.phone;
      statusEl.style.color = '#15803d';
      statusEl.textContent = txt('OTP Verified', 'OTP వెరిఫై అయింది') + ' ✓';
      if (typeof options.onVerified === 'function') options.onVerified(verifiedPhone);
    });

    return {
      isVerified: function () { return verifiedPhone && verifiedPhone === normPhone(inputEl.value); },
      getVerifiedPhone: function () { return verifiedPhone; }
    };
  }

  // Rule 1: Persistent Session Helpers
  async function savePersistentSession(role, phone, record) {
    var p = normPhone(phone);
    if (!isValidPhone(p)) return;
    if (role === 'customer') {
      _rawSetItem.call(localStorage, 'vega_current_customer', p);
      _rawSetItem.call(localStorage, 'vega_active_customer_phone', p);
      localStorage.removeItem('vega_customer_logged_out');
      if (record) upsertLocalRecord('vega_customers', Object.assign({}, record, { mobile: p }));
      await fbPut('sessions/customers/' + p, { phone: p, active: true, ts: Date.now() });
    } else if (role === 'rider') {
      _rawSetItem.call(localStorage, 'vegadrop_current_rider', p);
      _rawSetItem.call(localStorage, 'vegadrop_active_rider', JSON.stringify(record || { mobile: p }));
      localStorage.removeItem('vegadrop_rider_logged_out');
      if (record) upsertLocalRecord('vegadrop_riders', Object.assign({}, record, { mobile: p }));
      await fbPut('sessions/riders/' + p, { phone: p, active: true, ts: Date.now() });
    }
  }

  function clearPersistentSession(role) {
    if (role === 'customer') {
      var cp = normPhone(localStorage.getItem('vega_current_customer') || localStorage.getItem('vega_active_customer_phone'));
      localStorage.removeItem('vega_current_customer');
      localStorage.removeItem('vega_active_customer_phone');
      _rawSetItem.call(localStorage, 'vega_customer_logged_out', '1');
      if (cp) fbPut('sessions/customers/' + cp, { phone: cp, active: false, ts: Date.now() });
    } else if (role === 'rider') {
      var rp = getActiveRiderPhone();
      localStorage.removeItem('vegadrop_current_rider');
      localStorage.removeItem('vegadrop_active_rider');
      _rawSetItem.call(localStorage, 'vegadrop_rider_logged_out', '1');
      if (rp) fbPut('sessions/riders/' + rp, { phone: rp, active: false, ts: Date.now() });
    }
  }

  function getActiveCustomerPhone() {
    var raw = localStorage.getItem('vega_current_customer') || localStorage.getItem('vega_active_customer_phone') || '';
    if (raw && raw.trim().charAt(0) === '{') {
      var obj = safeParse(raw, {});
      return normPhone(obj.mobile || obj.phone || obj.id);
    }
    return normPhone(raw);
  }

  function getActiveRiderPhone() {
    var raw = localStorage.getItem('vegadrop_active_rider') || localStorage.getItem('vegadrop_current_rider') || '';
    if (raw && raw.trim().charAt(0) === '{') {
      var obj = safeParse(raw, {});
      return normPhone(obj.mobile || obj.phone || obj.id);
    }
    return normPhone(raw);
  }

  function isSamePersonOrDeviceOrder(custPhone, riderPhone) {
    var cp = normPhone(custPhone || getActiveCustomerPhone());
    var rp = normPhone(riderPhone || getActiveRiderPhone());
    if (cp && rp && cp === rp) return true;
    var custList = getStoredList('vega_customers').map(function (c) { return normPhone(c && (c.mobile || c.phone)); });
    var riderList = getStoredList('vegadrop_riders').map(function (r) { return normPhone(r && (r.mobile || r.phone)); });
    if (cp && riderList.indexOf(cp) >= 0) return true;
    if (rp && custList.indexOf(rp) >= 0) return true;
    return false;
  }

  // Rule 4: Anti-Self-Order Stop
  function wireAntiSelfOrder() {
    var orderFnNames = ['placeOrder', 'submitOrder', 'createOrder', 'confirmOrder', 'checkoutOrder'];
    orderFnNames.forEach(function (fnName) {
      if (typeof w[fnName] === 'function' && !w[fnName]._vegaGuarded) {
        var orig = w[fnName];
        w[fnName] = function () {
          var cp = getActiveCustomerPhone();
          if (isSamePersonOrDeviceOrder(cp, getActiveRiderPhone())) {
            alert(MSG_SELF_ORDER_BLOCK);
            return false;
          }
          return orig.apply(this, arguments);
        };
        w[fnName]._vegaGuarded = true;
      }
    });

    var riderOrderFns = ['acceptOrder', 'takeOrder', 'claimOrder', 'startDelivery', 'deliverOrder', 'completeOrder', 'updateOrderStatus'];
    riderOrderFns.forEach(function (fnName) {
      if (typeof w[fnName] === 'function' && !w[fnName]._vegaGuarded) {
        var orig = w[fnName];
        w[fnName] = function (arg1) {
          var rp = getActiveRiderPhone();
          var orderCustPhone = '';
          if (arg1 && typeof arg1 === 'object') {
            orderCustPhone = arg1.customerMobile || arg1.customerPhone || arg1.phone || arg1.mobile || '';
          } else {
            var orders = getStoredList('vegadrop_orders').concat(getStoredList('vega_orders'));
            var foundOrder = orders.find(function (o) { return o && (o.id === arg1 || o.orderId === arg1); });
            if (foundOrder) orderCustPhone = foundOrder.customerMobile || foundOrder.customerPhone || foundOrder.phone || foundOrder.mobile || '';
          }
          if (isSamePersonOrDeviceOrder(orderCustPhone, rp)) {
            alert(MSG_SELF_ORDER_BLOCK);
            return false;
          }
          return orig.apply(this, arguments);
        };
        w[fnName]._vegaGuarded = true;
      }
    });

    d.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button, a') : null;
      if (!btn) return;
      var label = String(btn.textContent || btn.id || '').toLowerCase();
      if (label.indexOf('logout') >= 0 || label.indexOf('sign out') >= 0) {
        if (d.getElementById('login-form') || d.getElementById('cust-mobile')) clearPersistentSession('customer');
        if (d.getElementById('loginMob') || d.getElementById('regMob')) clearPersistentSession('rider');
        return;
      }
      if (label.indexOf('place order') >= 0 || label.indexOf('confirm order') >= 0 || label.indexOf('accept order') >= 0) {
        var cp = getActiveCustomerPhone();
        var rp = getActiveRiderPhone();
        var card = btn.closest('[data-customer-phone], [data-phone], .order-card');
        var cardPhone = card ? (card.getAttribute('data-customer-phone') || card.getAttribute('data-phone') || '') : '';
        if (isSamePersonOrDeviceOrder(cardPhone || cp, rp)) {
          e.preventDefault();
          e.stopPropagation();
          alert(MSG_SELF_ORDER_BLOCK);
        }
      }
    }, true);
  }

  // Customer App Wiring (Rules 1, 2, 3)
  function wireCustomerApp() {
    var loginForm = d.getElementById('login-form');
    var loginMob = d.getElementById('login-mobile');
    var signupForm = d.getElementById('signup-form');
    var signupMob = d.getElementById('cust-mobile');

    if (!loginForm && !signupForm) return;
(function(){try{var st=d.createElement('style');st.textContent='#pending-section{display:none!important}';d.head.appendChild(st);}catch(e){}function hideCustKyc(){['cust-kyc-front','cust-kyc-back','cust-kyc-id'].forEach(function(id){var el=d.getElementById(id);if(!el)return;el.removeAttribute('required');var p=el.parentElement;while(p&&p.parentElement&&p.parentElement!==signupForm&&!p.querySelector('#cust-name')&&!p.querySelector('#cust-mobile')){p=p.parentElement;}if(p&&p!==signupForm)p.style.display='none';else el.style.display='none';});if(signupForm){var sb=signupForm.querySelector('button[type="submit"]');if(sb&&/kyc/i.test(sb.textContent))sb.textContent=txt('Sign Up & Continue','సైన్ అప్ & కంటిన్యూ');}d.querySelectorAll('.tab-btn,#tab-signup').forEach(function(t){if(/kyc/i.test(t.textContent))t.textContent=t.textContent.replace(/\s*\/\s*KYC/gi,'');});}hideCustKyc();setTimeout(hideCustKyc,300);function approveCust(c){if(!c)return;c.status='approved';c.kycId=c.kycId||'WhatsApp OTP Verified';try{var a=JSON.parse(localStorage.getItem('vega_customers')||'[]');if(!Array.isArray(a))a=[];var i=a.findIndex(function(x){return x&&x.mobile===c.mobile;});if(i>=0)a[i]=c;else a.push(c);localStorage.setItem('vega_customers',JSON.stringify(a));localStorage.setItem('vega_current_customer',JSON.stringify(c));}catch(e){}var ps=d.getElementById('pending-section');if(ps)ps.style.display='none';var au=d.getElementById('auth-section');if(au)au.style.display='none';var ds=d.getElementById('dashboard-section');if(ds)ds.style.display='block';if(typeof w.loadCustomerDashboard==='function')w.loadCustomerDashboard(c);else if(typeof w.initCustomerSession==='function')w.initCustomerSession(c);else if(typeof w.renderUserState==='function')w.renderUserState();}if(typeof w.renderUserState==='function'){var _origRUS=w.renderUserState;w.renderUserState=function(){try{var cc=JSON.parse(localStorage.getItem('vega_current_customer')||'null');if(cc&&cc.status!=='approved'){cc.status='approved';localStorage.setItem('vega_current_customer',JSON.stringify(cc));}}catch(e){}var r=_origRUS.apply(this,arguments);var ps=d.getElementById('pending-section');if(ps)ps.style.display='none';return r;};}try{var cur=JSON.parse(localStorage.getItem('vega_current_customer')||'null');if(cur&&cur.status!=='approved')approveCust(cur);}catch(e){}if(signupForm){signupForm.addEventListener('submit',async function(e){e.preventDefault();e.stopImmediatePropagation();var ph=normPhone(signupMob?signupMob.value:'');if(!isValidPhone(ph)){alert(txt('Enter valid 10-digit mobile number','సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి'));return;}var info=await lookupMobileInBackend(ph);if(info&&info.rider){alert(MSG_BLOCK_RIDER_IN_CUST);return;}if(signupOtp&&typeof signupOtp.isVerified==='function'&&!signupOtp.isVerified()){alert(txt('Please verify WhatsApp OTP first','దయచేసి ముందుగా WhatsApp OTP వెరిఫై చేయండి'));return;}var nm=(d.getElementById('cust-name')&&d.getElementById('cust-name').value.trim())||('Customer '+ph.slice(-4));var ad=(d.getElementById('cust-address')&&d.getElementById('cust-address').value.trim())||'';var nc={id:'cust_'+Date.now(),name:nm,mobile:ph,kycId:'WhatsApp OTP Verified',kycDocPhoto:'',kycDocFront:'',kycDocBack:'',address:ad,status:'approved',isDemo:false,submittedAt:new Date().toLocaleString()};try{await savePersistentSession('customer',ph,nc);}catch(err){}approveCust(nc);},true);}})();
    // Rule 1: Auto-login if session exists and not explicitly logged out
    (async function tryCustomerAutoLogin() {
      if (localStorage.getItem('vega_customer_logged_out') === '1') return;
      var savedPhone = getActiveCustomerPhone();
      if (!isValidPhone(savedPhone)) return;
      var info = await lookupMobileInBackend(savedPhone);
      if (info.customer && !info.rider) {
        await savePersistentSession('customer', savedPhone, info.customer);
        if (typeof w.loadCustomerDashboard === 'function') w.loadCustomerDashboard(info.customer);
        else if (typeof w.initCustomerSession === 'function') w.initCustomerSession(info.customer);
        else {
          var authWrap = d.getElementById('auth-section') || d.getElementById('login-section') || d.getElementById('auth-modal');
          if (authWrap) authWrap.style.display = 'none';
        }
      }
    })();

    var loginOtp = loginMob ? createOtpWidget(loginMob, 'customer', {
      beforeSend: async function (phone, statusEl) {
        var info = await lookupMobileInBackend(phone);
        if (info.rider) {
          statusEl.style.color = '#dc2626';
          statusEl.textContent = MSG_BLOCK_RIDER_IN_CUST;
          alert(MSG_BLOCK_RIDER_IN_CUST);
          return false;
        }
        if (!info.customer) {
          statusEl.style.color = '#b45309';
          statusEl.textContent = MSG_NEW_NUMBER_KYC;
          if (signupMob) signupMob.value = phone;
          var signupTab = d.querySelector('[data-tab="signup"], #tab-signup, .signup-tab');
          if (signupTab) signupTab.click();
          else if (signupForm) signupForm.scrollIntoView({ behavior: 'smooth' });
          return false;
        }
        return true;
      },
      onVerified: async function (phone) {
        var info = await lookupMobileInBackend(phone);
        if (info.customer) {
          await savePersistentSession('customer', phone, info.customer);
          showBanner(loginMob, 'vega-cust-lookup-msg', MSG_EXISTING_SKIP_KYC, 'ok');
        }
      }
    }) : null;

    var signupOtp = signupMob ? createOtpWidget(signupMob, 'customer', {
      beforeSend: async function (phone, statusEl) {
        var info = await lookupMobileInBackend(phone);
        if (info.rider) {
          statusEl.style.color = '#dc2626';
          statusEl.textContent = MSG_BLOCK_RIDER_IN_CUST;
          alert(MSG_BLOCK_RIDER_IN_CUST);
          return false;
        }
        if (info.customer) {
          statusEl.style.color = '#15803d';
          statusEl.textContent = MSG_EXISTING_SKIP_KYC;
          if (loginMob) loginMob.value = phone;
          var loginTab = d.querySelector('[data-tab="login"], #tab-login, .login-tab');
          if (loginTab) loginTab.click();
          return false;
        }
        return true;
      }
    }) : null;

    if (loginMob) {
      loginMob.addEventListener('input', async function () {
        var phone = normPhone(loginMob.value);
        if (!isValidPhone(phone)) return;
        var info = await lookupMobileInBackend(phone);
        if (info.rider) {
          showBanner(loginMob, 'vega-cust-lookup-msg', MSG_BLOCK_RIDER_IN_CUST, 'error');
        } else if (info.customer) {
          showBanner(loginMob, 'vega-cust-lookup-msg', MSG_EXISTING_SKIP_KYC, 'ok');
        } else {
          showBanner(loginMob, 'vega-cust-lookup-msg', MSG_NEW_NUMBER_KYC, 'warn');
          if (signupMob) signupMob.value = phone;
          var signupTab = d.querySelector('[data-tab="signup"], #tab-signup, .signup-tab');
          if (signupTab) signupTab.click();
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        var phone = normPhone(loginMob && loginMob.value);
        var info = await lookupMobileInBackend(phone);
        if (info.rider) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(MSG_BLOCK_RIDER_IN_CUST);
          return false;
        }
        if (!info.customer) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(MSG_NEW_NUMBER_KYC);
          if (signupMob) signupMob.value = phone;
          var signupTab = d.querySelector('[data-tab="signup"], #tab-signup, .signup-tab');
          if (signupTab) signupTab.click();
          return false;
        }
        if (loginOtp && !loginOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please verify OTP first', 'దయచేసి ముందుగా OTP వెరిఫై చేయండి'));
          return false;
        }
        await savePersistentSession('customer', phone, info.customer);
      }, true);
    }

    if (signupForm) {
      signupForm.addEventListener('submit', async function (e) {
        var phone = normPhone(signupMob && signupMob.value);
        var info = await lookupMobileInBackend(phone);
        if (info.rider) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(MSG_BLOCK_RIDER_IN_CUST);
          return false;
        }
        if (signupOtp && !signupOtp.isVerified()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(txt('Please verify OTP before completing KYC', 'KYC పూర్తి చేయడానికి ముందుగా OTP వెరిఫై చేయండి'));
          return false;
        }
        await savePersistentSession('customer', phone, { mobile: phone, kycDone: true });
      }, true);
    }
  }

  // Rider App Wiring (Rules 1, 2, 3)
  function wireRiderApp() {
    var loginMob = d.getElementById('loginMob');
    var loginOtpInput = d.getElementById('loginOtp');
    var regMob = d.getElementById('regMob');
    if (!loginMob && !regMob) return;

    // Rule 1: Auto-login if session exists and not explicitly logged out
    (async function tryRiderAutoLogin() {
      if (localStorage.getItem('vegadrop_rider_logged_out') === '1') return;
      var savedPhone = getActiveRiderPhone();
      if (!isValidPhone(savedPhone)) return;
      var info = await lookupMobileInBackend(savedPhone);
      if (info.rider && !info.customer) {
        await savePersistentSession('rider', savedPhone, info.rider);
        if (typeof w.loadRiderDashboard === 'function') {
          w.loadRiderDashboard(info.rider);
        }
      }
    })();

    if (loginMob) {
      loginMob.addEventListener('input', async function () {
        var phone = normPhone(loginMob.value);
        if (!isValidPhone(phone)) return;
        var info = await lookupMobileInBackend(phone);
        if (info.customer) {
          showBanner(loginMob, 'vega-rider-lookup-msg', MSG_BLOCK_CUST_IN_RIDER, 'error');
        } else if (info.rider) {
          showBanner(loginMob, 'vega-rider-lookup-msg', MSG_EXISTING_SKIP_KYC, 'ok');
        } else {
          showBanner(loginMob, 'vega-rider-lookup-msg', MSG_NEW_NUMBER_KYC, 'warn');
          if (regMob) regMob.value = phone;
          var regTab = d.querySelector('[onclick*="reg"], [data-tab="reg"], #tabReg');
          if (regTab) regTab.click();
        }
      });
    }

    w.sendOtp = async function () {
      var phone = normPhone(loginMob && loginMob.value);
      var info = await lookupMobileInBackend(phone);
      if (info.customer) {
        showBanner(loginMob, 'vega-rider-lookup-msg', MSG_BLOCK_CUST_IN_RIDER, 'error');
        alert(MSG_BLOCK_CUST_IN_RIDER);
        return;
      }
      if (!info.rider) {
        showBanner(loginMob, 'vega-rider-lookup-msg', MSG_NEW_NUMBER_KYC, 'warn');
        alert(MSG_NEW_NUMBER_KYC);
        if (regMob) regMob.value = phone;
        var regTab = d.querySelector('[onclick*="reg"], [data-tab="reg"], #tabReg');
        if (regTab) regTab.click();
        return;
      }
      var res = await sendRealOtp(phone, 'rider');
      if (!res.ok) { alert(res.error); return; }
      var lblOtp = d.getElementById('lblOtp');
      if (lblOtp) lblOtp.textContent = txt('OTP sent' + (GAS_URL ? '' : ' (Demo: ' + res.code + ')'), 'OTP పంపబడింది' + (GAS_URL ? '' : ' (Demo: ' + res.code + ')'));
    };

    w.verifyLogin = async function () {
      var phone = normPhone(loginMob && loginMob.value);
      var info = await lookupMobileInBackend(phone);
      if (info.customer) {
        alert(MSG_BLOCK_CUST_IN_RIDER);
        return;
      }
      if (!info.rider) {
        alert(MSG_NEW_NUMBER_KYC);
        if (regMob) regMob.value = phone;
        var regTab = d.querySelector('[onclick*="reg"], [data-tab="reg"], #tabReg');
        if (regTab) regTab.click();
        return;
      }
      var code = String((loginOtpInput && loginOtpInput.value) || '').trim();
      var res = await verifyRealOtp(phone, code, 'rider');
      if (!res.ok) { alert(res.error); return; }
      await savePersistentSession('rider', phone, info.rider);
      if (typeof w.loadRiderDashboard === 'function') w.loadRiderDashboard(info.rider);
      else location.reload();
    };

    var riderRegOtp = regMob ? createOtpWidget(regMob, 'rider', {
      beforeSend: async function (phone, statusEl) {
        var info = await lookupMobileInBackend(phone);
        if (info.customer) {
          statusEl.style.color = '#dc2626';
          statusEl.textContent = MSG_BLOCK_CUST_IN_RIDER;
          alert(MSG_BLOCK_CUST_IN_RIDER);
          return false;
        }
        if (info.rider) {
          statusEl.style.color = '#15803d';
          statusEl.textContent = MSG_EXISTING_SKIP_KYC;
          if (loginMob) loginMob.value = phone;
          return false;
        }
        return true;
      }
    }) : null;

    if (typeof w.submitReg === 'function') {
      var origSubmitReg = w.submitReg;
      w.submitReg = async function () {
        var phone = normPhone(regMob && regMob.value);
        var info = await lookupMobileInBackend(phone);
        if (info.customer) {
          alert(MSG_BLOCK_CUST_IN_RIDER);
          return;
        }
        if (riderRegOtp && !riderRegOtp.isVerified()) {
          alert(txt('Please verify OTP before submitting KYC', 'KYC సమర్పించే ముందు OTP వెరిఫై చేయండి'));
          return;
        }
        var res = origSubmitReg.apply(this, arguments);
        await savePersistentSession('rider', phone, { mobile: phone, kycDone: true, status: 'pending' });
        return res;
      };
    }
  }

  function wireShopApp() {
    var gate = d.getElementById('shopKycGate');
    var phoneInput = d.getElementById('shopPhoneInput');
    var otpInput = d.getElementById('shopOtpInput');
    var unlockBtn = d.getElementById('unlockShopBtn');
    if (gate && phoneInput && unlockBtn) {
      var otpWidget = createOtpWidget(phoneInput, 'shop');
      unlockBtn.addEventListener('click', async function (e) {
        if (otpWidget && !otpWidget.isVerified() && otpInput) {
          var v = await verifyRealOtp(phoneInput.value, otpInput.value, 'shop');
          if (!v.ok) { e.preventDefault(); alert(v.error); }
        }
      });
    }
  }

  function wireSupportApp() {
    var tForm = d.getElementById('tForm');
    var tPhone = d.getElementById('tPhone');
    if (tForm && tPhone) createOtpWidget(tPhone, 'support');
    var helpForm = d.getElementById('helpForm');
    var hPhone = d.getElementById('hPhone');
    if (helpForm && hPhone) createOtpWidget(hPhone, 'support');
  }

  w.VegaKycSync = {
    pullAll: pullAllFromFirebase,
    lookupMobile: lookupMobileInBackend,
    sendOtp: sendRealOtp,
    verifyOtp: verifyRealOtp,
    saveSession: savePersistentSession,
    clearSession: clearPersistentSession,
    isSelfOrder: isSamePersonOrDeviceOrder
  };

  d.addEventListener('DOMContentLoaded', async function () {
    await pullAllFromFirebase();
    wireCustomerApp();
    wireRiderApp();
    wireShopApp();
    wireSupportApp();
    wireAntiSelfOrder();
  });
})(window, document);
