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
        return apis.firebaseRtdbUrl || ('https://vega-drop-e5448-default-rtdb.' + 'firebaseio.com');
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
            } else if (!subtitle || subtitle.indexOf('\u0C35\u0C1C\u0C2F\u0C35\u0C3E\u0C21') !== -1) {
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

    // 4. Real 6-Digit OTP Engine (WhatsApp Cloud API + GAS Relay)
    function generateReal6DigitOTP() {
        return String(Math.floor(100000 + Math.random() * 900000));
    }

    async function sendRealOTP(phoneInput, role = 'customer') {
        const phone = String(phoneInput || '').replace(/\D/g, '').slice(-10);
        if (phone.length !== 10) return { ok: false, error: 'Invalid 10-digit phone number' };

        const otp = generateReal6DigitOTP();
        const record = {
            phone,
            role,
            otp,
            createdAt: Date.now(),
            expiresAt: Date.now() + 5 * 60 * 1000
        };

        localStorage.setItem(STORAGE_KEYS.OTP_PENDING, JSON.stringify(record));

        const apis = await syncPartnerAPIs();
        let channel = 'GAS';
        if (apis.whatsappToken && apis.whatsappPhoneId) {
            try {
                const waBaseUrl = (apis.whatsappApiUrl && !/graph\.facebook\.com\/v\d+\.\d+/.test(apis.whatsappApiUrl))
                    ? apis.whatsappApiUrl.replace(/\/+$/, '')
                    : 'https://graph.facebook.com/v21.0';
                const waRes = await fetch(`${waBaseUrl}/${apis.whatsappPhoneId}/messages`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${apis.whatsappToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        messaging_product: 'whatsapp',
                        to: `91${phone}`,
                        type: 'template',
                        template: {
                            name: apis.whatsappTemplateName || 'vegadrop_otp',
                            language: { code: apis.whatsappTemplateLang || 'en_US' },
                            components: [
                                {
                                    type: 'body',
                                    parameters: [{ type: 'text', text: String(otp) }]
                                },
                                {
                                    type: 'button',
                                    sub_type: 'url',
                                    index: '0',
                                    parameters: [{ type: 'text', text: String(otp) }]
                                }
                            ]
                        }
                    })
                });
                if (!waRes.ok) {
                    let apiMsg = `WhatsApp Cloud API error (${waRes.status})`;
                    try {
                        const errData = await waRes.json();
                        if (errData && errData.error && errData.error.message) {
                            apiMsg = errData.error.message;
                        }
                    } catch (_) {}
                    return { ok: false, error: apiMsg, message: apiMsg, channel: 'WhatsApp Cloud API', phone };
                }
                channel = 'WhatsApp Cloud API';
            } catch (e) {
                const apiMsg = (e && e.message) ? e.message : 'WhatsApp Cloud API request failed';
                return { ok: false, error: apiMsg, message: apiMsg, channel: 'WhatsApp Cloud API', phone };
            }
        }

        if (channel === 'GAS') {
            const gasUrl = getGasOtpUrl();
            if (gasUrl) {
                try {
                    await fetch(gasUrl, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'send_otp', phone, otp, role })
                    });
                } catch (e) {}
            }
        }

        await rtdbFetch(`vega_otp_logs/${phone}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...record, channel })
        });

        return { ok: true, channel, phone };
    }

    async function verifyRealOTP(phoneInput, enteredOtp, role = 'customer') {
        const phone = String(phoneInput || '').replace(/\D/g, '').slice(-10);
        const code = String(enteredOtp || '').trim();
        let pending = null;
        try { pending = JSON.parse(localStorage.getItem(STORAGE_KEYS.OTP_PENDING) || 'null'); } catch (e) {}

        if (!pending || pending.phone !== phone) {
            pending = await rtdbFetch(`vega_otp_logs/${phone}`);
        }
        if (!pending || pending.phone !== phone) {
            return { ok: false, error: 'No OTP found for this number. Please request a new OTP.' };
        }
        if (Date.now() > Number(pending.expiresAt || 0)) {
            return { ok: false, error: 'OTP expired. Please request a new OTP.' };
        }
        if (String(pending.otp) !== code) {
            return { ok: false, error: 'Invalid OTP. Please check and try again.' };
        }

        localStorage.removeItem(STORAGE_KEYS.OTP_PENDING);
        const user = await saveUserProfile(phone, role, { lastLoginAt: Date.now() });
        return { ok: true, user };
    }

    // 5. Real User Persistence (Firebase RTDB + Local Cache)
    async function saveUserProfile(phoneInput, role, profile = {}) {
        const phone = String(phoneInput || '').replace(/\D/g, '').slice(-10);
        const key = `${role}_${phone}`;
        const existing = (await rtdbFetch(`vega_users/${key}`)) || {};
        const merged = {
            id: key,
            phone,
            role,
            name: profile.name || existing.name || `${role.toUpperCase()} ${phone.slice(-4)}`,
            email: profile.email || existing.email || '',
            addresses: profile.addresses || existing.addresses || [],
            vehicleType: profile.vehicleType || existing.vehicleType || '',
            vehicleNo: profile.vehicleNo || existing.vehicleNo || '',
            shopName: profile.shopName || existing.shopName || '',
            shopCategory: profile.shopCategory || existing.shopCategory || '',
            upiId: profile.upiId || existing.upiId || '',
            kycStatus: profile.kycStatus || existing.kycStatus || (role === 'customer' ? 'Verified' : 'Pending'),
            updatedAt: Date.now()
        };
        let cache = {};
        try { cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_CACHE) || '{}'); } catch (e) {}
        cache[key] = merged;
        localStorage.setItem(STORAGE_KEYS.USERS_CACHE, JSON.stringify(cache));
        localStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(merged));
        await rtdbFetch(`vega_users/${key}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(merged)
        });
        return merged;
    }

    function getSessionUser() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION_USER) || 'null'); } catch (e) { return null; }
    }

    function logoutSession() {
        localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    }

    // 6. Orders, Rides & Shops Sync
    async function getOrders() {
        const remote = await rtdbFetch('vega_orders');
        if (remote && typeof remote === 'object') {
            const list = Object.values(remote).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
            return list;
        }
        try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]'); } catch (e) { return []; }
    }

    async function saveOrder(order) {
        const id = order.id || `VD${Date.now()}`;
        const fullOrder = { ...order, id, updatedAt: Date.now(), createdAt: order.createdAt || Date.now() };
        let orders = [];
        try { orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]'); } catch (e) {}
        const idx = orders.findIndex(o => o.id === id);
        if (idx >= 0) orders[idx] = fullOrder; else orders.unshift(fullOrder);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
        await rtdbFetch(`vega_orders/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fullOrder)
        });
        return fullOrder;
    }

    async function getRides() {
        const remote = await rtdbFetch('vega_rides');
        if (remote && typeof remote === 'object') {
            const list = Object.values(remote).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            localStorage.setItem(STORAGE_KEYS.RIDES, JSON.stringify(list));
            return list;
        }
        try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.RIDES) || '[]'); } catch (e) { return []; }
    }

    async function saveRide(ride) {
        const id = ride.id || `RIDE${Date.now()}`;
        const fullRide = { ...ride, id, updatedAt: Date.now(), createdAt: ride.createdAt || Date.now() };
        let rides = [];
        try { rides = JSON.parse(localStorage.getItem(STORAGE_KEYS.RIDES) || '[]'); } catch (e) {}
        const idx = rides.findIndex(r => r.id === id);
        if (idx >= 0) rides[idx] = fullRide; else rides.unshift(fullRide);
        localStorage.setItem(STORAGE_KEYS.RIDES, JSON.stringify(rides));
        await rtdbFetch(`vega_rides/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fullRide)
        });
        return fullRide;
    }

    async function getShopsAndMenu() {
        const remote = await rtdbFetch('vega_shops_menu');
        if (remote && Array.isArray(remote)) {
            localStorage.setItem(STORAGE_KEYS.SHOPS_MENU, JSON.stringify(remote));
            return remote;
        }
        try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPS_MENU) || '[]'); } catch (e) { return []; }
    }

    async function saveShopsAndMenu(shops) {
        localStorage.setItem(STORAGE_KEYS.SHOPS_MENU, JSON.stringify(shops));
        await rtdbFetch('vega_shops_menu', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(shops)
        });
        return shops;
    }

    // 7. Real 1-Minute System Pulse Monitor
    async function logSystemPulse(portalName, status = 'ONLINE', details = {}) {
        const pulse = {
            portal: portalName,
            status,
            timestamp: Date.now(),
            iso: new Date().toISOString(),
            online: navigator.onLine,
            ...details
        };
        localStorage.setItem(STORAGE_KEYS.PULSE_LOG, JSON.stringify(pulse));
        await rtdbFetch(`vega_system_pulse/${portalName.toLowerCase().replace(/\s+/g, '_')}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pulse)
        });
        return pulse;
    }

    function startHeartbeatMonitor(portalName) {
        logSystemPulse(portalName, 'ONLINE');
        return setInterval(() => logSystemPulse(portalName, 'ONLINE'), CONFIG.PULSE_INTERVAL_MS);
    }

    function init(portalTitle, subtitle, portalKey) {
        injectBrandLogos();
        showSplashScreen(portalTitle, subtitle);
        syncPartnerAPIs();
        if (global.VegaSyncBridge && typeof global.VegaSyncBridge.startCloudSync === 'function') {
            global.VegaSyncBridge.startCloudSync();
        }
        if (portalKey) startHeartbeatMonitor(portalKey);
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
        generateReal6DigitOTP,
        sendRealOTP,
        verifyRealOTP,
        saveUserProfile,
        getSessionUser,
        logoutSession,
        getOrders,
        saveOrder,
        getRides,
        saveRide,
        getShopsAndMenu,
        saveShopsAndMenu,
        logSystemPulse,
        startHeartbeatMonitor,
        init
    };
})(window);
