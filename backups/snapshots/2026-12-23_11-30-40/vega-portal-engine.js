/**
 * VEGA DROP - Unified Portal Engine v2026.5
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
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="vdGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF6B00"/>
          <stop offset="100%" stop-color="#FFB800"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#0B0F19" stroke="url(#vdGrad)" stroke-width="2.5"/>
      <path d="M32 11C32 11 16 27.5 16 39C16 47.8366 23.1634 55 32 55C40.8366 55 48 47.8366 48 39C48 27.5 32 11 32 11Z" fill="url(#vdGrad)" fill-opacity="0.16" stroke="url(#vdGrad)" stroke-width="2.5"/>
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

  // 2. 1.8s Premium Splash Screen with dynamic GPS & saved storage city/area detection
  function showSplashScreen(portalTitle = 'VEGA DROP', subtitle = 'Hyperlocal Super App \u2022 India') {
    if (document.getElementById('vega-splash-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'vega-splash-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#1a2236 0%,#0B0F19 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Inter,system-ui,sans-serif;transition:opacity 0.35s ease;';
    try {
      let detectedArea = localStorage.getItem('vega_customer_area') || localStorage.getItem('vega_detected_city') || '';
      if (!detectedArea) {
        const su = getSessionUser();
        if (su && su.addresses && su.addresses.length) detectedArea = su.addresses[0].area || su.addresses[0].city || '';
        else if (su && (su.area || su.city)) detectedArea = su.area || su.city;
      }
      if (detectedArea) {
        subtitle = 'Hyperlocal Super App \u2022 ' + detectedArea;
      } else if (!subtitle || subtitle.indexOf('\u0C35\u0C3F\u0C1C\u0C2F\u0C35\u0C3E\u0C21') !== -1) {
        subtitle = 'Hyperlocal Super App \u2022 India';
      }
      if (navigator.geolocation && !detectedArea) {
        navigator.geolocation.getCurrentPosition(async (pos) => {
          try {
            const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + pos.coords.latitude + '&lon=' + pos.coords.longitude);
            const d = await r.json();
            const addr = d.address || {};
            const area = addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.state_district || '';
            if (area) {
              localStorage.setItem('vega_customer_area', area);
              const p = overlay.querySelector('p');
              if (p) p.textContent = 'Hyperlocal Super App \u2022 ' + area;
            }
          } catch (_) {}
        }, () => {}, { timeout: 2500 });
      }
    } catch (_) {}
    overlay.innerHTML = `
      <div style="animation:vdPulse 1.2s ease-in-out infinite alternate;">${getBrandLogoSVG(84)}</div>
      <h1 style="margin:18px 0 4px;font-size:24px;font-weight:800;letter-spacing:1.2px;background:linear-gradient(90deg,#FF6B00,#FFB800);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${portalTitle}</h1>
      <p style="margin:0 0 22px;font-size:13px;color:#94A3B8;">${subtitle}</p>
      <div style="width:180px;height:4px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;">
        <div id="vd-splash-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#FF6B00,#FFB800);transition:width 1.5s cubic-bezier(.4,0,.2,1);"></div>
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

  // 3. Firebase RTDB & Partner API Helpers
  async function rtdbFetch(path, options = {}) {
    const base = getRtdbBase();
    if (!base) return null;
    const cleanBase = base.replace(/\/+$/, '');
    const cleanPath = path.replace(/^\/+/, '');
    const url = `${cleanBase}/${cleanPath}.json`;
    try {
      const res = await fetch(url, options);
      if (!res.ok) throw new Error(`RTDB HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('VEGA RTDB fetch error:', path, err);
      return null;
    }
  }

  function getPartnerAPIs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PARTNER_APIS) || '{}');
    } catch (e) {
      return {};
    }
  }

  async function syncPartnerAPIs() {
    const remote = await rtdbFetch('vega_partner_apis');
    if (remote && typeof remote === 'object') {
      const merged = { ...getPartnerAPIs(), ...remote };
      localStorage.setItem(STORAGE_KEYS.PARTNER_APIS, JSON.stringify(merged));
      return merged;
    }
    return getPartnerAPIs();
  }

  async function savePartnerAPIs(apis) {
    const merged = { ...getPartnerAPIs(), ...apis, updatedAt: Date.now() };
    localStorage.setItem(STORAGE_KEYS.PARTNER_APIS, JSON.stringify(merged));
    await rtdbFetch('vega_partner_apis', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    });
    return merged;
  }

  async function getPlatformSettings() {
    const defaults = {
      serviceOpen: true,
      bannerMessage: 'Welcome to VEGA DROP India!',
      surgeMultiplier: 1.0,
      baseDeliveryFee: 25,
      perKmFee: 8,
      commissionPct: 15,
      gstPct: 5,
      codEnabled: true
    };
    let local = {};
    try { local = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLATFORM_CFG) || '{}'); } catch (e) {}
    const remote = await rtdbFetch('vega_platform_settings');
    const merged = { ...defaults, ...local, ...(remote || {}) };
    localStorage.setItem(STORAGE_KEYS.PLATFORM_CFG, JSON.stringify(merged));
    return merged;
  }

  async function savePlatformSettings(settings) {
    const merged = { ...(await getPlatformSettings()), ...settings, updatedAt: Date.now() };
    localStorage.setItem(STORAGE_KEYS.PLATFORM_CFG, JSON.stringify(merged));
    await rtdbFetch('vega_platform_settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    });
    return merged;
  }

  // 4. Zero Dummy OTP - Real 6-Digit OTP via WhatsApp Cloud API or Google Apps Script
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
    if (phone.length !== 10) throw new Error('Please enter a valid 10-digit mobile number');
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
    const cleanOtp = String(enteredOtp || '').trim();
    if (cleanOtp.length !== 6) return { ok: false, error: 'Please enter the 6-digit OTP' };

    let record = null;
    try { record = JSON.parse(localStorage.getItem(STORAGE_KEYS.OTP_PENDING) || 'null'); } catch (e) {}
    if (!record || record.phone !== phone || record.role !== role) {
      record = await rtdbFetch(`vega_otps/${role}_${phone}`);
    }
    if (!record) return { ok: false, error: 'OTP not found. Please request a new OTP.' };
    if (Date.now() > record.expiresAt) return { ok: false, error: 'OTP expired. Please request a new OTP.' };
    if (String(record.otp) !== cleanOtp) return { ok: false, error: 'Invalid OTP. Please check and try again.' };

    localStorage.removeItem(STORAGE_KEYS.OTP_PENDING);
    await rtdbFetch(`vega_otps/${role}_${phone}`, { method: 'DELETE' });
    return { ok: true, phone };
  }

  // 5. Zero-Repeat Profile & Session Persistence
  async function getUserProfile(rawPhone, role) {
    const phone = normalizePhone(rawPhone);
    const key = `${role}_${phone}`;
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_CACHE) || '{}'); } catch (e) {}
    const remote = await rtdbFetch(`vega_users/${key}`);
    if (remote && typeof remote === 'object') {
      cache[key] = remote;
      localStorage.setItem(STORAGE_KEYS.USERS_CACHE, JSON.stringify(cache));
      return remote;
    }
    return cache[key] || null;
  }

  async function saveUserProfile(profile) {
    const phone = normalizePhone(profile.phone);
    const role = profile.role || 'customer';
    const key = `${role}_${phone}`;
    const existing = (await getUserProfile(phone, role)) || {};
    const vegaId = existing.vegaId || profile.vegaId || `VD-${role.slice(0, 3).toUpperCase()}-${phone.slice(-4)}-${Math.floor(100 + Math.random() * 900)}`;
    const merged = {
      ...existing,
      ...profile,
      phone,
      role,
      vegaId,
      kycStatus: profile.kycStatus || existing.kycStatus || (role === 'customer' ? 'Verified' : 'Pending'),
      updatedAt: Date.now()
    };
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_CACHE) || '{}'); } catch (e) {}
    cache[key] = merged;
    localStorage.setItem(STORAGE_KEYS.USERS_CACHE, JSON.stringify(cache));
    setSessionUser(merged);
    await rtdbFetch(`vega_users/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    });
    return merged;
  }

  function getSessionUser() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION_USER) || 'null');
    } catch (e) {
      return null;
    }
  }

  function setSessionUser(user) {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
      return;
    }
    localStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(user));
  }

  // 6. Digital ID Card Renderer
  function renderDigitalID(containerId, profile) {
    const el = document.getElementById(containerId);
    if (!el || !profile) return;
    const statusColor = profile.kycStatus === 'Verified' || profile.kycStatus === 'Approved' ? '#10B981' : '#F59E0B';
    el.innerHTML = `
      <div style="background:linear-gradient(135deg,#0F172A 0%,#1E293B 100%);border:1px solid rgba(255,107,0,0.4);border-radius:18px;padding:16px;color:#fff;position:relative;overflow:hidden;box-shadow:0 12px 28px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${getBrandLogoSVG(34)}
            <div>
              <div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#FFB800;">VEGA DROP DIGITAL ID</div>
              <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;">${profile.role || 'PARTNER'} PORTAL</div>
            </div>
          </div>
          <span style="background:${statusColor}22;color:${statusColor};border:1px solid ${statusColor}55;padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700;">${profile.kycStatus || 'Verified'}</span>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <img src="${profile.photo || 'https://ui-avatars.com/api/?background=FF6B00&color=fff&name=' + encodeURIComponent(profile.name || 'Vega')}" alt="ID Photo" style="width:58px;height:58px;border-radius:14px;object-fit:cover;border:2px solid #FF6B00;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${profile.name || 'Vega Member'}</div>
            <div style="font-size:12px;color:#CBD5E1;margin-top:2px;">ID: <strong style="color:#fff;">${profile.vegaId || 'VD-USER'}</strong></div>
            <div style="font-size:12px;color:#94A3B8;margin-top:2px;">+91 ${profile.phone || ''} ${profile.vehicleNo ? '\u2022 ' + profile.vehicleNo : ''} ${profile.shopName ? '\u2022 ' + profile.shopName : ''}</div>
          </div>
        </div>
      </div>
    `;
  }

  // 7. Live Razorpay Checkout Trigger (using Admin-saved Key ID)
  async function initRazorpayPayment({ amountInRupees, name, description, phone, onSuccess, onFailure }) {
    const apis = await syncPartnerAPIs();
    const keyId = apis.razorpayKeyId;
    if (!keyId) {
      if (onFailure) onFailure(new Error('Razorpay Key ID not configured by Admin.'));
      return;
    }
    if (typeof global.Razorpay === 'undefined') {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
        document.head.appendChild(s);
      }).catch(err => {
        if (onFailure) onFailure(err);
      });
    }
    if (typeof global.Razorpay === 'undefined') return;
    const rzp = new global.Razorpay({
      key: keyId,
      amount: Math.round(Number(amountInRupees) * 100),
      currency: 'INR',
      name: 'VEGA DROP',
      description: description || 'Vega Drop Order Payment',
      prefill: { name: name || '', contact: normalizePhone(phone) },
      theme: { color: '#FF6B00' },
      handler: function (response) {
        if (onSuccess) onSuccess(response);
      },
      modal: {
        ondismiss: function () {
          if (onFailure) onFailure(new Error('Payment cancelled by user'));
        }
      }
    });
    rzp.open();
  }

  // 8. 60-Second Self-Healing System Pulse
  function startSystemPulse(portalName, onSyncCallback) {
    const runPulse = async () => {
      try {
        const apis = await syncPartnerAPIs();
        const settings = await getPlatformSettings();
        const pulseEntry = {
          portal: portalName,
          timestamp: Date.now(),
          rtdbConnected: Boolean(getRtdbBase()),
          serviceOpen: settings.serviceOpen,
          apiKeysLoaded: Boolean(apis.razorpayKeyId || apis.whatsappToken || apis.gasOtpUrl)
        };
        localStorage.setItem(STORAGE_KEYS.PULSE_LOG, JSON.stringify(pulseEntry));
        if (typeof onSyncCallback === 'function') onSyncCallback({ apis, settings, pulse: pulseEntry });
      } catch (err) {
        console.warn('Pulse recovery warning:', err);
      }
    };
    runPulse();
    return setInterval(runPulse, CONFIG.PULSE_INTERVAL_MS);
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
