

// --- CUSTOMER APP: REMOVE AADHAAR/PAN KYC & AUTO-APPROVE AFTER OTP ---
(function () {
  var isCust = /customer\.html/i.test(location.pathname || '') ||
    !!document.getElementById('cust-kyc-front') ||
    !!document.getElementById('cust-kyc-id');
  if (!isCust) return;

  var RTDB = 'https://' + 'vegadrop-default-rtdb' + '.firebaseio.com';

  function isTelugu() {
    return localStorage.getItem('vega_lang') === 'te' || document.documentElement.lang === 'te';
  }

  function removeFieldGroup(id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
      el.removeAttribute('required');
    }
    var grp = el.closest ? el.closest('.form-group') : null;
    if (grp && grp.parentNode) {
      grp.parentNode.removeChild(grp);
    } else if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  function updateSignupLabels() {
    var te = isTelugu();
    var btn = document.getElementById('btn-signup');
    if (btn) btn.textContent = te ? 'సైన్ అప్ చేయండి' : 'Sign Up & Continue';
    var h = document.querySelector('#signup-section h2, #signup-section h3, #signup-title');
    if (h && /kyc/i.test(h.textContent || '')) {
      h.textContent = te ? 'సైన్ అప్' : 'Sign Up';
    }
  }

  function cleanCustomerForm() {
    ['cust-kyc-front', 'cust-kyc-back', 'lbl-kyc-photo', 'ocr-status', 'cust-kyc-id', 'lbl-kyc-id'].forEach(removeFieldGroup);
    var form = document.getElementById('signup-form');
    if (form) {
      var groups = form.querySelectorAll('.form-group');
      for (var i = 0; i < groups.length; i++) {
        var txt = groups[i].textContent || '';
        if (/aadhaar|pan\s*document|pan\s*number|no\s*selfie/i.test(txt)) {
          var inputs = groups[i].querySelectorAll('input,select,textarea');
          for (var j = 0; j < inputs.length; j++) inputs[j].removeAttribute('required');
          if (groups[i].parentNode) groups[i].parentNode.removeChild(groups[i]);
        }
      }
    }
    updateSignupLabels();
  }

  function patchApplyLang() {
    if (typeof window.applyLang === 'function' && !window.applyLang.__vegaPatched) {
      var orig = window.applyLang;
      var wrapped = function (lang) {
        try { orig(lang); } catch (e) {}
        cleanCustomerForm();
      };
      wrapped.__vegaPatched = true;
      window.applyLang = wrapped;
    }
  }

  function completeCustomerSignup(name, mobile, address) {
    var geo = (window.VegaGPS && typeof window.VegaGPS.getSaved === 'function') ? window.VegaGPS.getSaved() : null;
    var pinMatch = (address || '').match(/\b\d{6}\b/);
    var cust = {
      id: 'cust_' + Date.now(),
      name: name,
      mobile: mobile,
      address: address,
      pincode: pinMatch ? pinMatch[0] : (geo && geo.pincode) || '',
      geoTag: geo || null,
      lat: geo ? geo.lat : null,
      lng: geo ? geo.lng : null,
      status: 'approved',
      kycVerified: true,
      otpVerified: true,
      isDemo: false,
      submittedAt: new Date().toLocaleString()
    };
    try {
      localStorage.setItem('vega_customer', JSON.stringify(cust));
      localStorage.setItem('vega_current_customer', JSON.stringify(cust));
      var list = JSON.parse(localStorage.getItem('vega_customers') || '[]');
      if (Array.isArray(list)) {
        list = list.filter(function (c) { return c && c.mobile !== mobile; });
        list.unshift(cust);
        localStorage.setItem('vega_customers', JSON.stringify(list));
      }
    } catch (e) {}

    fetch(RTDB + '/customers/' + cust.id + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cust)
    }).catch(function () {});

    var signupSec = document.getElementById('signup-section');
    var pendingSec = document.getElementById('pending-section');
    if (signupSec) signupSec.style.display = 'none';
    if (pendingSec) pendingSec.style.display = 'none';
    var dash = document.getElementById('dashboard-section') || document.getElementById('home-section') || document.getElementById('customer-dashboard');
    if (dash) dash.style.display = 'block';
    if (typeof window.renderUserState === 'function') {
      try { window.renderUserState(); } catch (e) {}
    }
  }

  function bindCustomerSubmit() {
    var form = document.getElementById('signup-form');
    if (!form || form.__vegaCustBound) return;
    form.__vegaCustBound = true;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var nameEl = document.getElementById('cust-name');
      var mobEl = document.getElementById('cust-mobile');
      var addrEl = document.getElementById('cust-address');
      var name = nameEl ? nameEl.value.trim() : '';
      var mobile = mobEl ? mobEl.value.trim().replace(/\D/g, '').slice(-10) : '';
      var address = addrEl ? addrEl.value.trim() : '';
      if (!name) { alert(isTelugu() ? 'దయచేసి పూర్తి పేరు నమోదు చేయండి' : 'Please enter your Full Name'); return; }
      if (!/^\d{10}$/.test(mobile)) { alert(isTelugu() ? 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి' : 'Please enter a valid 10-digit Mobile Number'); return; }
      if (!address) { alert(isTelugu() ? 'దయచేసి డెలివరీ అడ్రస్ నమోదు చేయండి' : 'Please enter Delivery Address & Pincode'); return; }

      var otpVerified = !!(window.vegaOtpVerified || localStorage.getItem('vega_otp_verified_' + mobile) === 'true' || document.querySelector('[data-otp-verified="true"]'));
      var otpInput = document.querySelector('input[placeholder*="OTP" i], input[id*="otp" i]');
      if (!otpVerified && otpInput && otpInput.offsetParent !== null) {
        alert(isTelugu() ? 'దయచేసి ముందుగా WhatsApp OTP వెరిఫై చేయండి' : 'Please verify WhatsApp OTP first');
        return;
      }
      completeCustomerSignup(name, mobile, address);
    }, true);
  }

  function initCustCleanup() {
    patchApplyLang();
    cleanCustomerForm();
    bindCustomerSubmit();
    var form = document.getElementById('signup-form');
    if (form && !form.__vegaObs) {
      form.__vegaObs = new MutationObserver(function () { cleanCustomerForm(); });
      form.__vegaObs.observe(form, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustCleanup);
  } else {
    initCustCleanup();
  }
  setTimeout(initCustCleanup, 200);
  setTimeout(initCustCleanup, 800);
})();
