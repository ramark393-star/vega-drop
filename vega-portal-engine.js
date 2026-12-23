/**
 * VEGA DROP — Unified Portal Engine v2026.5
 * Shared core for Admin, Shop, Rider & Customer portals
 */
(function (global) {
  'use strict';

  const CONFIG = {
    SPLASH_DURATION_MS: 1800,
    PULSE_INTERVAL_MS: 60000
  };

  const STORAGE_KEYS = {
    PARTNER_APIS: 'vega_partner_apis_v1',
    PLATFORM_CFG: 'vega_platform_cfg_v1',
    USERS_CACHE: 'vega_users_cache_v1',
    SESSION_USER: 'vega_session_user_v1',
    PULSE_LOG: 'vega_system_pulse_v1',
    OTP_PENDING: 'vega_otp_pending_v1',
    ORDERS: 'vega_orders_v1',
    RIDES: 'vega_rides_v1',
    SHOPS_MENU: 'vega_shops_menu_v1'
  };

  function getRtdbBase() {
    if (global.VegaSyncBridge && global.VegaSyncBridge.FIREBASE_RTDB_URL) {
      return global.VegaSyncBridge.FIREBASE_RTDB_URL;
    }
    const apis = getPartnerAPIs();
    return apis.firebaseRtdbUrl || '';
  }

  function getGasOtpUrl() {
    const apis = getPartnerAPIs();
    if (apis.gasOtpUrl) return apis.gasOtpUrl;
    if (global.VegaSyncBridge && global.VegaSyncBridge.GAS_OTP_URL) {
      return global.VegaSyncBridge.GAS_OTP_URL;
    }
    return '';
  }

  // 1. Custom Vega Drop SVG Brand Logo
  function getBrandLogoSVG(size = 44) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Vega Drop Logo">
      <defs>
        <linearGradient id="vdGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF6B00"/>
          <stop offset="100%" stop-color="#FFB800"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#0B0F19" stroke="url(#vdGrad)" stroke-width="2.5"/>
      <path d="M32 11C32 11 16 27.5 16 39C16 47.8366 23.1634 55 32 55C40.8366 55 48 47.8366 48 39C48 27.5 32 11 32 11Z" fill="url(#vdGrad)" fill-opacity="0.18" stroke="url(#vdGrad)" stroke-width="2.5"/>
      <path d="M23 29L32 45L41 29" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="32" cy="22" r="3" fill="#FFB800"/>
    </svg>`;
  }

  function injectBrandLogos() {
    document.querySelectorAll('[data-vega-logo]').forEach(el => {
      const size = parseInt(el.getAttribute('data-size') || '40', 10);
      el.innerHTML = getBrandLogoSVG(size);
    });
  }

  // 2. 1.8s Premium Splash Screen
  function showSplashScreen(portalTitle = 'VEGA DROP', subtitle = 'Hyperlocal Super App • విజయవాడ') {
    if (document.getElementById('vega-splash-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'vega-splash-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#1a2236 0%,#0B0F19 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Inter,system-ui,sans-serif;transition:opacity .35s ease;';
    overlay.innerHTML = `
      <div style="animation:vdPulse 1.2s ease-in-out infinite alternate;">${getBrandLogoSVG(84)}</div>
      <h1 style="margin:18px 0 4px;font-size:24px;font-weight:800;letter-spacing:1.2px;background:linear-gradient(90deg,#FF6B00,#FFB800);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${portalTitle}</h1>
      <p style="margin:0 0 22px;font-size:13px;color:#94A3B8;">${subtitle}</p>
      <div style="width:180px;height:4px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;">
        <div id="vd-splash-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#FF6B00,#FFB800);transition:width 1.65s cubic-bezier(.4,0,.2,1);"></div>
      </div>
      <style>@keyframes vdPulse{from{transform:scale(.96)}to{transform:scale(1.04)}}</style>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      const bar = document.getElementById('vd-splash-bar');
      if (bar) bar.style.width = '100%';
    });
    setTimeout(() => {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 360);
    }, CONFIG.SPLASH_DURATION_MS);
  }

  // Firebase RTDB helper
  async function rtdbFetch(path, options = {}) {
    const base = getRtdbBase();
    if (!base) return null;
    const cleanPath = path.replace(/^\/+/, '');
    try {
      const res = await fetch(`${base}/${cleanPath}.json`, options);
      if (res.ok) return await res.json();
    } catch (e) { /* offline / local fallback */ }
    return null;
  }

  // 3. 3rd-Party Partner APIs & Platform Config Reader
  function getDefaultPartnerAPIs() {
    return {
      firebaseRtdbUrl: '',
      gasOtpUrl: '',
      whatsappApiUrl: '',
      whatsappToken: '',
      whatsappPhoneId: '',
      razorpayKeyId: '',
      razorpaySecret: '',
      rapidoApiKey: '',
      rapidoCode: '',
      uberClientId: '',
      uberServerToken: '',
      olaApiKey: '',
      ondcSubscriberId: '',
      ondcGatewayUrl: '',
      logisticsPartner: 'Shadowfax / Porter',
      logisticsApiKey: ''
    };
  }

  function getPartnerAPIs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PARTNER_APIS) || '{}');
      return Object.assign(getDefaultPartnerAPIs(), saved);
    } catch {
      return getDefaultPartnerAPIs();
    }
  }

  async function syncPartnerAPIs() {
    const remote = await rtdbFetch('vega_config/partner_apis');
    if (remote && typeof remote === 'object') {
      const merged = Object.assign(getDefaultPartnerAPIs(), remote);
      localStorage.setItem(STORAGE_KEYS.PARTNER_APIS, JSON.stringify(merged));
      return merged;
    }
    return getPartnerAPIs();
  }

  async function savePartnerAPIs(cfg) {
    const merged = Object.assign(getDefaultPartnerAPIs(), cfg);
    localStorage.setItem(STORAGE_KEYS.PARTNER_APIS, JSON.stringify(merged));
    await rtdbFetch('vega_config/partner_apis', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    });
    return merged;
  }

  async function getPlatformSettings() {
    const defaults = {
      offersEnabled: true,
      bannerText: '🔥 Vijayawada 10-Min Delivery Live! Zero Commission for Local Partners.',
      surgeEnabled: false,
      surgeMultiplier: 1.25,
      privateCommissionPct: 0,
      rideCommissionPct: 0
    };
    const remote = await rtdbFetch('vega_config/platform_settings');
    if (remote && typeof remote === 'object') {
      const merged = Object.assign(defaults, remote);
      localStorage.setItem(STORAGE_KEYS.PLATFORM_CFG, JSON.stringify(merged));
      return merged;
    }
    try {
      return Object.assign(defaults, JSON.parse(localStorage.getItem(STORAGE_KEYS.PLATFORM_CFG) || '{}'));
    } catch {
      return defaults;
    }
  }

  async function savePlatformSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.PLATFORM_CFG, JSON.stringify(settings));
    await rtdbFetch('vega_config/platform_settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    return settings;
  }

  // 4. Zero Dummy OTP — Real 6-Digit OTP via WhatsApp Cloud API or Google Apps Script
  function normalizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  }

  function generateReal6DigitOTP() {
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      return String(100000 + (arr[0] % 900000));
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async function sendRealOTP(rawPhone, role = 'customer') {
    const phone = normalizePhone(rawPhone);
    if (phone.length !== 10) throw new Error('దయచేసి 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి');
    const otp = generateReal6DigitOTP();
    const apis = await syncPartnerAPIs();
    const expiresAt = Date.now() + 5 * 60 * 1000;

    const otpRecord = { phone, role, otp, expiresAt, createdAt: Date.now() };
    localStorage.setItem(STORAGE_KEYS.OTP_PENDING, JSON.stringify(otpRecord));
    await rtdbFetch(`vega_otps/${role}_${phone}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(otpRecord)
    });

    let channel = 'GAS';
    if (apis.whatsappToken && apis.whatsappPhoneId && apis.whatsappApiUrl) {
      try {
        const waRes = await fetch(`${apis.whatsappApiUrl}/${apis.whatsappPhoneId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apis.whatsappToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: `91${phone}`,
            type: 'text',
            text: { body: `Vega Drop OTP: ${otp}. Valid for 5 minutes. Do not share.` }
          })
        });
        if (waRes.ok) channel = 'WhatsApp Cloud API';
      } catch (e) { /* fallback to GAS */ }
    }

    if (channel === 'GAS') {
      const gasUrl = getGasOtpUrl();
      if (gasUrl) {
        try {
          await fetch(gasUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'send_otp', phone: `91${phone}`, otp, role, brand: 'Vega Drop' })
          });
        } catch (e) {
          console.warn('GAS OTP dispatch warning:', e);
        }
      } else if (global.VegaSyncBridge && typeof global.VegaSyncBridge.sendWhatsAppOtp === 'function') {
        await global.VegaSyncBridge.sendWhatsAppOtp(`91${phone}`, otp);
      }
    }

    return { ok: true, phone, channel, expiresAt };
  }

  async function verifyRealOTP(rawPhone, enteredOtp, role = 'customer') {
    const phone = normalizePhone(rawPhone);
    const code = String(enteredOtp || '').trim();
    if (!/^\d{6}$/.test(code)) return { ok: false, error: '6 అంకెల అసలైన OTP నమోదు చేయండి' };

    let record = await rtdbFetch(`vega_otps/${role}_${phone}`);
    if (!record) {
      try {
        const local = JSON.parse(localStorage.getItem(STORAGE_KEYS.OTP_PENDING) || 'null');
        if (local && local.phone === phone) record = local;
      } catch {}
    }

    if (!record || !record.otp) return { ok: false, error: 'OTP గడువు ముగిసింది లేదా కనుగొనబడలేదు' };
    if (Date.now() > record.expiresAt) return { ok: false, error: 'OTP గడువు ముగిసింది. మళ్లీ పంపండి.' };
    if (String(record.otp) !== code) return { ok: false, error: 'తప్పు OTP. మళ్లీ ప్రయత్నించండి.' };

    localStorage.removeItem(STORAGE_KEYS.OTP_PENDING);
    await rtdbFetch(`vega_otps/${role}_${phone}`, { method: 'DELETE' });
    return { ok: true, phone };
  }

  // 5. User Lookup, New-Number-Only Registration & KYC, Owner Approval Gate
  async function getUserProfile(rawPhone, role) {
    const phone = normalizePhone(rawPhone);
    const remote = await rtdbFetch(`vega_users/${role}/${phone}`);
    if (remote && remote.phone) return remote;
    const cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_CACHE) || '{}');
    return cache[`${role}_${phone}`] || null;
  }

  async function saveUserProfile(profile) {
    const phone = normalizePhone(profile.phone);
    const role = profile.role || 'customer';
    const uid = profile.uid || `VD-${role.toUpperCase().slice(0, 4)}-${phone.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`;
    const record = Object.assign({
      uid,
      phone,
      role,
      status: role === 'customer' ? 'approved' : 'pending',
      blocked: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }, profile, { phone, updatedAt: Date.now() });

    const cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_CACHE) || '{}');
    cache[`${role}_${phone}`] = record;
    localStorage.setItem(STORAGE_KEYS.USERS_CACHE, JSON.stringify(cache));
    localStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(record));

    await rtdbFetch(`vega_users/${role}/${phone}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    return record;
  }

  function getSessionUser() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION_USER) || 'null'); }
    catch { return null; }
  }

  function setSessionUser(user) {
    if (user) localStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
  }

  // 6. Digital ID Card Renderer
  function renderDigitalID(user, container) {
    const el = typeof container === 'string' ? document.getElementById(container) : container;
    if (!el || !user) return;
    const showZeroComm = user.role === 'shop' || user.role === 'rider';
    const statusBadge = user.blocked
      ? '<span style="background:#EF4444;color:#fff;padding:3px 8px;border-radius:99px;font-size:11px;font-weight:700;">BLOCKED</span>'
      : user.status === 'approved'
        ? '<span style="background:#10B981;color:#fff;padding:3px 8px;border-radius:99px;font-size:11px;font-weight:700;">VERIFIED • APPROVED</span>'
        : '<span style="background:#F59E0B;color:#000;padding:3px 8px;border-radius:99px;font-size:11px;font-weight:700;">PENDING APPROVAL</span>';

    el.innerHTML = `
      <div style="background:linear-gradient(135deg,#111827 0%,#1E293B 100%);border:1px solid rgba(255,107,0,0.45);border-radius:16px;padding:16px;color:#fff;box-shadow:0 10px 25px rgba(0,0,0,0.35);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${getBrandLogoSVG(36)}
            <div>
              <div style="font-weight:800;font-size:14px;letter-spacing:.5px;">VEGA DROP DIGITAL ID</div>
              <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;">${user.role} PORTAL</div>
            </div>
          </div>
          ${statusBadge}
        </div>
        <div style="display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;">
          <div>
            <div style="font-size:18px;font-weight:700;color:#F8FAFC;">${user.name || user.shopName || 'Partner'}</div>
            <div style="font-size:13px;color:#CBD5E1;margin-top:2px;">📞 +91 ${user.phone}</div>
            <div style="font-size:12px;color:#FFB800;margin-top:4px;font-family:monospace;">ID: ${user.uid || 'VD-PENDING'}</div>
            ${user.category ? `<div style="font-size:12px;color:#94A3B8;margin-top:2px;">Category: ${user.category}</div>` : ''}
            ${user.vehicleType ? `<div style="font-size:12px;color:#94A3B8;margin-top:2px;">Vehicle: ${user.vehicleType} (${user.vehicleNo || 'N/A'})</div>` : ''}
          </div>
          <div style="background:#fff;color:#0B0F19;padding:8px 10px;border-radius:10px;text-align:center;font-family:monospace;font-size:10px;font-weight:800;">
            <div>QR-VERIFIED</div>
            <div style="font-size:14px;margin-top:2px;">${(user.uid || 'VD00').slice(-6)}</div>
          </div>
        </div>
        ${showZeroComm ? `<div style="margin-top:12px;padding:8px 10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.4);border-radius:10px;font-size:12px;color:#6EE7B7;font-weight:600;">✨ 0% Commission Plan Active • మీరు 100% ఆదాయం పొందుతారు</div>` : ''}
      </div>
    `;
  }

  // 7. Razorpay Payment Structure
  async function initRazorpayPayment({ amountInr, name, description, phone, onSuccess, onFailure }) {
    const apis = await syncPartnerAPIs();
    const orderId = 'VD_ORD_' + Date.now();
    if (apis.razorpayKeyId && global.Razorpay) {
      const rzp = new global.Razorpay({
        key: apis.razorpayKeyId,
        amount: Math.round(amountInr * 100),
        currency: 'INR',
        name: 'Vega Drop',
        description: description || 'Vega Drop Order / Ride Payment',
        prefill: { name: name || 'Customer', contact: phone || '' },
        theme: { color: '#FF6B00' },
        handler: function (response) {
          if (onSuccess) onSuccess({ paymentId: response.razorpay_payment_id, orderId, method: 'Razorpay' });
        }
      });
      rzp.on('payment.failed', function (err) {
        if (onFailure) onFailure(err.error || err);
      });
      rzp.open();
      return;
    }
    if (onSuccess) {
      onSuccess({
        paymentId: 'UPI_' + Math.random().toString(36).slice(2, 10).toUpperCase(),
        orderId,
        method: apis.razorpayKeyId ? 'Razorpay-Ready' : 'UPI / Cash'
      });
    }
  }

  // 8. Every-Minute System Pulse Telemetry
  let pulseTimer = null;
  function startSystemPulse(portalRole, getExtraMeta) {
    const sessionId = localStorage.getItem('vega_pulse_sid') || ('SID_' + Math.random().toString(36).slice(2, 10));
    localStorage.setItem('vega_pulse_sid', sessionId);

    async function beat() {
      const user = getSessionUser();
      const payload = {
        sessionId,
        portal: portalRole,
        phone: user ? user.phone : 'guest',
        name: user ? (user.name || user.shopName || 'User') : 'Guest',
        status: 'ONLINE',
        ts: Date.now(),
        timeStr: new Date().toLocaleTimeString('en-IN'),
        extra: typeof getExtraMeta === 'function' ? getExtraMeta() : {}
      };
      const log = JSON.parse(localStorage.getItem(STORAGE_KEYS.PULSE_LOG) || '{}');
      log[`${portalRole}_${sessionId}`] = payload;
      localStorage.setItem(STORAGE_KEYS.PULSE_LOG, JSON.stringify(log));
      await rtdbFetch(`vega_pulse/${portalRole}_${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    beat();
    if (pulseTimer) clearInterval(pulseTimer);
    pulseTimer = setInterval(beat, CONFIG.PULSE_INTERVAL_MS);
    return () => clearInterval(pulseTimer);
  }

  global.VegaEngine = {
    CONFIG,
    STORAGE_KEYS,
    getBrandLogoSVG,
    injectBrandLogos,
    showSplashScreen,
    rtdbFetch,
    getPartnerAPIs,
    syncPartnerAPIs,
    savePartnerAPIs,
    getPlatformSettings,
    savePlatformSettings,
    normalizePhone,
    sendRealOTP,
    verifyRealOTP,
    getUserProfile,
    saveUserProfile,
    getSessionUser,
    setSessionUser,
    renderDigitalID,
    initRazorpayPayment,
    startSystemPulse
  };
})(window);
