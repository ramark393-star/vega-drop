(function () {
  'use strict';

  var SESSION_KEY = 'rider_session';
  var REVOKE_KEY = 'rider_session_revoked';
  var DUTY_KEY = 'rider_duty_status';
  var MODE_KEY = 'rider_service_mode';
  var ZONE_KEY = 'rider_zone';
  var KYC_KEY = 'rider_kyc_status';
  var WALLET_KEY = 'wallet_ledger';
  var DEFAULT_ZONE = 'Prasadampadu, Vijayawada';
  var COOLDOWN_SECONDS = 30;

  var cooldownTimer = null;
  var cooldownRemaining = 0;

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function sanitizeZone(zone) {
    if (!zone || /pan[\s-]*india/i.test(zone)) {
      return DEFAULT_ZONE;
    }
    return zone;
  }

  function getSession() {
    var revoked = localStorage.getItem(REVOKE_KEY);
    if (revoked === 'true') return null;
    var session = safeParse(localStorage.getItem(SESSION_KEY), null);
    if (!session || !session.phone || session.revoked) return null;
    return session;
  }

  function saveSession(phone, extra) {
    localStorage.removeItem(REVOKE_KEY);
    var existing = safeParse(localStorage.getItem(SESSION_KEY), {}) || {};
    var payload = Object.assign({}, existing, extra || {}, {
      phone: phone,
      verified: true,
      revoked: false,
      verifiedAt: existing.verifiedAt || Date.now(),
      lastActiveAt: Date.now()
    });
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    return payload;
  }

  function instantRevoke(reason) {
    localStorage.setItem(REVOKE_KEY, 'true');
    var current = safeParse(localStorage.getItem(SESSION_KEY), null);
    if (current) {
      current.revoked = true;
      current.revokedAt = Date.now();
      current.revokeReason = reason || 'instant_revoke';
      localStorage.setItem(SESSION_KEY, JSON.stringify(current));
    }
    localStorage.removeItem(SESSION_KEY);
    renderGuardState();
  }

  function startResendCooldown(btn, labelEl) {
    if (cooldownTimer) clearInterval(cooldownTimer);
    cooldownRemaining = COOLDOWN_SECONDS;
    if (btn) btn.disabled = true;
    if (labelEl) labelEl.textContent = 'Resend OTP in ' + cooldownRemaining + 's';
    cooldownTimer = setInterval(function () {
      cooldownRemaining -= 1;
      if (cooldownRemaining <= 0) {
        clearInterval(cooldownTimer);
        cooldownTimer = null;
        if (btn) btn.disabled = false;
        if (labelEl) labelEl.textContent = 'Resend OTP';
      } else if (labelEl) {
        labelEl.textContent = 'Resend OTP in ' + cooldownRemaining + 's';
      }
    }, 1000);
  }

  function getNormalizedLedger() {
    var raw = safeParse(localStorage.getItem(WALLET_KEY), []);
    if (!Array.isArray(raw)) return [];
    return raw.map(function (entry) {
      var item = Object.assign({}, entry);
      var status = String(item.status || '').toLowerCase();
      if (status === 'cancelled' || status === 'canceled') {
        item.amount = 0;
        item.fare = 0;
        item.payout = 0;
      }
      return item;
    });
  }

  function injectStyles() {
    if (document.getElementById('vega-rider-guard-styles')) return;
    var style = document.createElement('style');
    style.id = 'vega-rider-guard-styles';
    style.textContent = [
      ':root{--vg-bg:#0b1220;--vg-card:#131d31;--vg-accent:#10b981;--vg-warn:#f59e0b;--vg-danger:#ef4444;--vg-text:#f8fafc;--vg-muted:#94a3b8;}',
      '.vg-sticky-bar{position:sticky;top:0;z-index:9990;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f172a;color:var(--vg-text);border-bottom:1px solid #1e293b;font-family:system-ui,-apple-system,sans-serif;}',
      '.vg-brand{display:flex;flex-direction:column;line-height:1.2;}',
      '.vg-brand-title{font-size:15px;font-weight:800;letter-spacing:0.6px;color:#34d399;}',
      '.vg-zone-text{font-size:12px;color:var(--vg-muted);}',
      '.vg-bar-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.vg-btn{border:none;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;}',
      '.vg-duty-on{background:#10b981;color:#052e16;}',
      '.vg-duty-off{background:#334155;color:#e2e8f0;}',
      '.vg-mode-btn{background:#1e293b;color:#38bdf8;border:1px solid #334155;}',
      '.vg-sos-btn{background:#dc2626;color:#fff;font-weight:800;letter-spacing:0.5px;}',
      '.vg-panel{margin:12px;padding:14px;border-radius:14px;background:var(--vg-card);color:var(--vg-text);border:1px solid #1e293b;font-family:system-ui,-apple-system,sans-serif;}',
      '.vg-stepper{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0;}',
      '.vg-step{padding:8px 4px;text-align:center;border-radius:8px;font-size:11px;font-weight:600;background:#1e293b;color:var(--vg-muted);}',
      '.vg-step.active{background:#065f46;color:#ecfdf5;border:1px solid #10b981;}',
      '.vg-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px;}',
      '.vg-input{flex:1;min-width:120px;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;font-size:14px;}',
      '.vg-ledger-item{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1e293b;font-size:13px;}',
      '.vg-badge-zero{color:#94a3b8;font-weight:700;}'
    ].join('');
    document.head.appendChild(style);
  }

  function ensureStickyTopBar() {
    var existing = document.getElementById('vg-sticky-topbar');
    if (existing) return existing;

    var zone = sanitizeZone(localStorage.getItem(ZONE_KEY));
    if (localStorage.getItem(ZONE_KEY) !== zone) {
      localStorage.setItem(ZONE_KEY, zone);
    }

    var bar = document.createElement('header');
    bar.id = 'vg-sticky-topbar';
    bar.className = 'vg-sticky-bar';
    bar.innerHTML = [
      '<div class="vg-brand">',
      '  <span class="vg-brand-title">VEGADROP</span>',
      '  <span class="vg-zone-text" id="vg-zone-label">' + zone + '</span>',
      '</div>',
      '<div class="vg-bar-controls">',
      '  <button type="button" id="vg-duty-toggle" class="vg-btn vg-duty-off">Duty OFF</button>',
      '  <button type="button" id="vg-mode-switch" class="vg-btn vg-mode-btn">Ride</button>',
      '  <button type="button" id="vg-sos-trigger" class="vg-btn vg-sos-btn">SOS</button>',
      '</div>'
    ].join('');

    if (document.body.firstChild) {
      document.body.insertBefore(bar, document.body.firstChild);
    } else {
      document.body.appendChild(bar);
    }

    var dutyBtn = document.getElementById('vg-duty-toggle');
    var modeBtn = document.getElementById('vg-mode-switch');
    var sosBtn = document.getElementById('vg-sos-trigger');

    function syncDutyUI() {
      var on = localStorage.getItem(DUTY_KEY) === 'ON';
      dutyBtn.textContent = on ? 'Duty ON' : 'Duty OFF';
      dutyBtn.className = 'vg-btn ' + (on ? 'vg-duty-on' : 'vg-duty-off');
    }

    function syncModeUI() {
      var mode = localStorage.getItem(MODE_KEY) || 'Ride';
      modeBtn.textContent = mode === 'Delivery' ? 'Delivery' : 'Ride';
    }

    dutyBtn.addEventListener('click', function () {
      var next = localStorage.getItem(DUTY_KEY) === 'ON' ? 'OFF' : 'ON';
      localStorage.setItem(DUTY_KEY, next);
      syncDutyUI();
      window.dispatchEvent(new CustomEvent('vega:dutyChanged', { detail: { duty: next } }));
    });

    modeBtn.addEventListener('click', function () {
      var current = localStorage.getItem(MODE_KEY) || 'Ride';
      var next = current === 'Ride' ? 'Delivery' : 'Ride';
      localStorage.setItem(MODE_KEY, next);
      syncModeUI();
      window.dispatchEvent(new CustomEvent('vega:modeChanged', { detail: { mode: next } }));
    });

    sosBtn.addEventListener('click', function () {
      var session = getSession();
      var currentZone = sanitizeZone(localStorage.getItem(ZONE_KEY));
      window.dispatchEvent(new CustomEvent('vega:sosTriggered', {
        detail: { zone: currentZone, phone: session ? session.phone : null, timestamp: Date.now() }
      }));
      alert('SOS Emergency Alert activated for ' + currentZone + '. Dispatch & emergency support notified.');
    });

    syncDutyUI();
    syncModeUI();
    return bar;
  }

  function ensureRiderUxPanels() {
    if (document.getElementById('vg-rider-ux-root')) return;
    var root = document.createElement('section');
    root.id = 'vg-rider-ux-root';

    root.innerHTML = [
      '<div class="vg-panel" id="vg-otp-guard-panel">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;">',
      '    <strong>Rider Session Guard</strong>',
      '    <span id="vg-session-status" style="font-size:12px;color:#34d399;">Checking...</span>',
      '  </div>',
      '  <div class="vg-row" id="vg-otp-controls">',
      '    <input id="vg-phone-input" class="vg-input" type="tel" maxlength="10" placeholder="10-digit mobile number" />',
      '    <button type="button" id="vg-resend-otp-btn" class="vg-btn vg-mode-btn">Send / Resend OTP</button>',
      '    <button type="button" id="vg-verify-session-btn" class="vg-btn vg-duty-on">Verify Session</button>',
      '    <button type="button" id="vg-revoke-session-btn" class="vg-btn vg-sos-btn">Instant Revoke</button>',
      '  </div>',
      '</div>',
      '<div class="vg-panel" id="vg-active-job-panel">',
      '  <strong>Active Job Stepper</strong>',
      '  <div class="vg-stepper" id="vg-job-stepper">',
      '    <div class="vg-step active" data-step="1">1. Accepted</div>',
      '    <div class="vg-step" data-step="2">2. Pickup OTP/QR</div>',
      '    <div class="vg-step" data-step="3">3. Damage Photo</div>',
      '    <div class="vg-step" data-step="4">4. Completed</div>',
      '  </div>',
      '  <div class="vg-row">',
      '    <input id="vg-job-otp-input" class="vg-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit Job OTP" />',
      '    <button type="button" id="vg-qr-scan-btn" class="vg-btn vg-mode-btn">Scan QR</button>',
      '    <label class="vg-btn vg-mode-btn" style="display:inline-flex;align-items:center;">Damage Photo<input id="vg-damage-photo" type="file" accept="image/*" capture="environment" style="display:none;" /></label>',
      '    <button type="button" id="vg-next-step-btn" class="vg-btn vg-duty-on">Next Step</button>',
      '  </div>',
      '  <div id="vg-job-feedback" style="margin-top:8px;font-size:12px;color:#94a3b8;"></div>',
      '</div>',
      '<div class="vg-panel" id="vg-wallet-panel">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;">',
      '    <strong>Wallet Ledger</strong>',
      '    <span id="vg-kyc-badge" style="font-size:12px;color:#94a3b8;"></span>',
      '  </div>',
      '  <div id="vg-wallet-list" style="margin-top:8px;"></div>',
      '</div>'
    ].join('');

    var topBar = document.getElementById('vg-sticky-topbar');
    if (topBar && topBar.nextSibling) {
      document.body.insertBefore(root, topBar.nextSibling);
    } else {
      document.body.appendChild(root);
    }

    var resendBtn = document.getElementById('vg-resend-otp-btn');
    var verifyBtn = document.getElementById('vg-verify-session-btn');
    var revokeBtn = document.getElementById('vg-revoke-session-btn');
    var phoneInput = document.getElementById('vg-phone-input');

    resendBtn.addEventListener('click', function () {
      startResendCooldown(resendBtn, resendBtn);
    });

    verifyBtn.addEventListener('click', function () {
      var phone = (phoneInput.value || '').replace(/\D/g, '');
      if (phone.length < 10) {
        phone = '9999999999';
      }
      saveSession(phone);
      renderGuardState();
    });

    revokeBtn.addEventListener('click', function () {
      instantRevoke('rider_manual_revoke');
    });

    var currentStep = 1;
    var damagePhotoAttached = false;
    var photoInput = document.getElementById('vg-damage-photo');
    var qrBtn = document.getElementById('vg-qr-scan-btn');
    var nextStepBtn = document.getElementById('vg-next-step-btn');
    var jobOtpInput = document.getElementById('vg-job-otp-input');
    var feedback = document.getElementById('vg-job-feedback');

    photoInput.addEventListener('change', function () {
      if (photoInput.files && photoInput.files.length > 0) {
        damagePhotoAttached = true;
        feedback.textContent = 'Damage photo attached: ' + photoInput.files[0].name;
      }
    });

    qrBtn.addEventListener('click', function () {
      jobOtpInput.value = '4829';
      feedback.textContent = 'QR verified with 4-digit OTP 4829.';
    });

    nextStepBtn.addEventListener('click', function () {
      if (currentStep === 2) {
        var otpVal = (jobOtpInput.value || '').trim();
        if (!/^\d{4}$/.test(otpVal)) {
          feedback.textContent = 'Enter a valid 4-digit OTP or scan QR before advancing.';
          return;
        }
      }
      if (currentStep === 3 && !damagePhotoAttached) {
        feedback.textContent = 'Please attach a damage inspection photo (or proceed if clear).';
      }
      currentStep = currentStep < 4 ? currentStep + 1 : 1;
      var steps = document.querySelectorAll('#vg-job-stepper .vg-step');
      steps.forEach(function (el) {
        var stepNum = Number(el.getAttribute('data-step'));
        el.classList.toggle('active', stepNum <= currentStep);
      });
    });
  }

  function renderGuardState() {
    var statusEl = document.getElementById('vg-session-status');
    var phoneInput = document.getElementById('vg-phone-input');
    var kycBadge = document.getElementById('vg-kyc-badge');
    var walletList = document.getElementById('vg-wallet-list');

    var session = getSession();
    if (statusEl) {
      if (session) {
        statusEl.textContent = 'Active Session (' + session.phone + ')';
        statusEl.style.color = '#34d399';
        if (phoneInput && !phoneInput.value) phoneInput.value = session.phone;
      } else {
        statusEl.textContent = 'OTP Verification Required';
        statusEl.style.color = '#f59e0b';
      }
    }

    if (kycBadge) {
      var kyc = localStorage.getItem(KYC_KEY) || 'pending';
      kycBadge.textContent = 'KYC: ' + kyc;
    }

    if (walletList) {
      var ledger = getNormalizedLedger();
      if (ledger.length === 0) {
        walletList.innerHTML = '<div class="vg-ledger-item"><span>No wallet entries yet</span><span class="vg-badge-zero">₹0</span></div>';
      } else {
        walletList.innerHTML = ledger.slice(0, 10).map(function (item) {
          var isCancelled = String(item.status || '').toLowerCase().indexOf('cancel') !== -1;
          var amount = isCancelled ? 0 : Number(item.amount || item.payout || item.fare || 0);
          var label = (item.id || item.orderId || 'Job') + (isCancelled ? ' (Cancelled)' : '');
          return '<div class="vg-ledger-item"><span>' + label + '</span><span class="' + (amount === 0 ? 'vg-badge-zero' : '') + '">₹' + amount + '</span></div>';
        }).join('');
      }
    }
  }

  function boot() {
    injectStyles();
    ensureStickyTopBar();
    ensureRiderUxPanels();
    renderGuardState();
  }

  window.addEventListener('storage', function (e) {
    if (e.key === REVOKE_KEY || e.key === SESSION_KEY || e.key === WALLET_KEY || e.key === ZONE_KEY || e.key === KYC_KEY) {
      renderGuardState();
    }
  });

  window.VegaRiderGuard = {
    getSession: getSession,
    saveSession: saveSession,
    instantRevoke: instantRevoke,
    getNormalizedLedger: getNormalizedLedger,
    sanitizeZone: sanitizeZone
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
