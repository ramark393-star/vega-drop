/**
 * Vega Drop — Shop & Restaurant Partner App (vega-partner-app.js)
 * Copyright (c) Maddineni Technologies. All rights reserved.
 * Preserves and integrates with VegaOTP, VegaGPS, VegaSplash, and VegaSyncBridge.
 */
(function (window, document) {
  'use strict';

  if (window.__VEGA_PARTNER_APP_LOADED__) return;
  window.__VEGA_PARTNER_APP_LOADED__ = true;

  const STORAGE_KEYS = {
    PARTNER_AUTH: 'vega_partner_auth',
    PARTNER_KYC: 'vega_partner_kyc',
    PARTNER_PRODUCTS: 'vega_partner_products',
    PARTNER_ORDERS: 'vega_partner_orders',
    SOUND_MUTED: 'vega_partner_muted'
  };

  const CATEGORIES = [
    { id: 'restaurants', name: 'Restaurants & Food', tag: 'Meals, Biryani, Tiffins', icon: 'utensils', color: '#ea580c' },
    { id: 'kirana', name: 'Kirana & Grocery', tag: 'Daily Staples & Fresh Produce', icon: 'basket', color: '#16a34a' },
    { id: 'meat', name: 'Fresh Meat, Chicken & Fish', tag: 'Farm-Fresh Cuts & Seafood', icon: 'meat', color: '#dc2626' },
    { id: 'textiles', name: 'Textiles & Clothing', tag: 'Apparel, Sarees & Fashion', icon: 'shirt', color: '#7c3aed' },
    { id: 'footwear', name: 'Footwear', tag: 'Shoes, Sandals & Slippers', icon: 'shoe', color: '#0284c7' },
    { id: 'electronics', name: 'Electronics & Mobiles', tag: 'Gadgets, Accessories & Audio', icon: 'cpu', color: '#2563eb' },
    { id: 'pharmacy', name: 'Pharmacy & Healthcare', tag: 'Medicines & Wellness', icon: 'plus', color: '#059669' },
    { id: 'bakery', name: 'Bakery & Sweets', tag: 'Cakes, Pastries & Mithai', icon: 'cake', color: '#d97706' },
    { id: 'services', name: 'Home & Local Services', tag: 'Repairs, Cleaning & Care', icon: 'wrench', color: '#4f46e5' },
    { id: 'parcel', name: 'Parcel & Logistics', tag: 'Hyperlocal Pickup & Drop', icon: 'box', color: '#0f766e' }
  ];

  const SVG_ICONS = {
    utensils: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    basket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 11 4-7"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8c.9 0 1.8-.7 2-1.6l1.7-7.4"/><path d="m9 11 1 9"/><path d="M4.5 15.5h15"/><path d="m15 11-1 9"/></svg>',
    meat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/></svg>',
    shirt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
    shoe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>',
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M9 2v2m6 16v2M9 20v2M2 15h2M2 9h2m16 6h2m-2-6h2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="3"/></svg>',
    cake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3m5-3v3m5-3v3"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>'
  };

  function getFallbackSvgDataUrl(label) {
    const safe = String(label || 'Vega Drop').slice(0, 18).replace(/[<>&"]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="14" fill="#f1f5f9"/><circle cx="60" cy="48" r="22" fill="#e2e8f0"/><path d="M48 48h24M60 36v24" stroke="#0f766e" stroke-width="3" stroke-linecap="round"/><text x="60" y="96" font-family="sans-serif" font-size="11" font-weight="600" fill="#475569" text-anchor="middle">${safe}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* ignore storage quota */ }
    syncBroadcast(key, val);
  }

  function syncBroadcast(key, val) {
    try {
      if (window.VegaSyncBridge && typeof window.VegaSyncBridge.publish === 'function') {
        window.VegaSyncBridge.publish(key, val);
      } else if (window.VegaSyncBridge && typeof window.VegaSyncBridge.emit === 'function') {
        window.VegaSyncBridge.emit(key, val);
      }
    } catch (e) { /* ignore */ }
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('vega_drop_sync');
        ch.postMessage({ key, value: val, ts: Date.now() });
        ch.close();
      }
    } catch (e) { /* ignore */ }
  }

  // Synthesized Web Audio API Ringtone / Chime
  let audioCtx = null;
  let ringInterval = null;

  function playChimeOnce() {
    const muted = readJSON(STORAGE_KEYS.SOUND_MUTED, false);
    if (muted) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const notes = [587.33, 783.99, 987.77, 1174.66]; // D5, G5, B5, D6
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.36);
      });
    } catch (e) { /* ignore autoplay restrictions until user interaction */ }
  }

  function updateRingtoneLoop(orders) {
    const hasIncoming = orders.some(o => o.status === 'Incoming');
    const muted = readJSON(STORAGE_KEYS.SOUND_MUTED, false);
    if (hasIncoming && !muted) {
      if (!ringInterval) {
        playChimeOnce();
        ringInterval = setInterval(playChimeOnce, 3500);
      }
    } else if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
  }

  const state = {
    view: 'catalog', // 'catalog' | 'auth' | 'dashboard'
    tab: 'orders',   // 'orders' | 'catalog' | 'kyc' | 'earnings'
    selectedCategory: '',
    otpSent: false,
    demoOtp: '1234',
    auth: readJSON(STORAGE_KEYS.PARTNER_AUTH, { loggedIn: false, phone: '' }),
    kyc: readJSON(STORAGE_KEYS.PARTNER_KYC, {
      shopName: '',
      ownerName: '',
      category: 'Restaurants & Food',
      address: '',
      lat: null,
      lng: null,
      bankOrUpi: '',
      licenseNo: '',
      status: 'Pending Admin Verification'
    }),
    products: readJSON(STORAGE_KEYS.PARTNER_PRODUCTS, []),
    orders: readJSON(STORAGE_KEYS.PARTNER_ORDERS, [
      {
        id: 'VD-ORD-4091',
        customerName: 'Karthik Rao',
        items: ['2x Special Veg Biryani', '1x Butter Naan'],
        total: 460,
        commissionPct: 12,
        status: 'Incoming',
        riderName: 'Suresh K.',
        riderOtp: '4829',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]),
    muted: readJSON(STORAGE_KEYS.SOUND_MUTED, false),
    toast: ''
  };

  if (state.auth && state.auth.loggedIn) {
    state.view = 'dashboard';
  }

  function injectStyles() {
    if (document.getElementById('vega-partner-styles')) return;
    const style = document.createElement('style');
    style.id = 'vega-partner-styles';
    style.textContent = `
      #vega-partner-root {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        color: #0f172a;
        background: #f8fafc;
        min-height: 100vh;
        box-sizing: border-box;
      }
      #vega-partner-root *, #vega-partner-root *::before, #vega-partner-root *::after {
        box-sizing: border-box;
      }
      .vp-header {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        padding: 12px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        position: sticky;
        top: 0;
        z-index: 50;
      }
      .vp-brand {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .vp-logo {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: linear-gradient(135deg, #0f766e, #10b981);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 16px;
      }
      .vp-brand-title { font-weight: 700; font-size: 16px; color: #0f172a; }
      .vp-brand-sub { font-size: 11px; color: #64748b; }
      .vp-container { max-width: 1120px; margin: 0 auto; padding: 20px; }
      .vp-hero {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 20px 24px;
        margin-bottom: 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .vp-hero h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
      .vp-hero p { margin: 0; color: #475569; font-size: 13px; }
      .vp-grid-cat {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
        gap: 14px;
      }
      .vp-cat-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 16px;
        cursor: pointer;
        transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .vp-cat-card:hover {
        border-color: #0f766e;
        box-shadow: 0 6px 18px rgba(15, 118, 110, 0.08);
        transform: translateY(-2px);
      }
      .vp-cat-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .vp-cat-icon svg { width: 22px; height: 22px; }
      .vp-cat-name { font-weight: 600; font-size: 14px; color: #0f172a; }
      .vp-cat-tag { font-size: 12px; color: #64748b; }
      .vp-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 18px;
        margin-bottom: 16px;
      }
      .vp-tabs {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .vp-tab {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
      }
      .vp-tab.active {
        background: #0f766e;
        border-color: #0f766e;
        color: #ffffff;
      }
      .vp-btn {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid transparent;
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .vp-btn-primary { background: #0f766e; color: #ffffff; }
      .vp-btn-primary:hover { background: #0d625b; }
      .vp-btn-secondary { background: #f1f5f9; color: #0f172a; border-color: #cbd5e1; }
      .vp-btn-danger { background: #dc2626; color: #ffffff; }
      .vp-btn-amber { background: #d97706; color: #ffffff; }
      .vp-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }
      .vp-field label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: #334155;
        margin-bottom: 4px;
      }
      .vp-field input, .vp-field select {
        width: 100%;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 13px;
        background: #ffffff;
        color: #0f172a;
      }
      .vp-badge {
        display: inline-block;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .vp-badge-green { background: #dcfce7; color: #166534; }
      .vp-badge-amber { background: #fef3c7; color: #92400e; }
      .vp-badge-red { background: #fee2e2; color: #991b1b; }
      .vp-badge-blue { background: #dbeafe; color: #1e40af; }
      .vp-list-item {
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 14px;
        margin-bottom: 10px;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        background: #ffffff;
      }
      .vp-prod-img {
        width: 54px;
        height: 54px;
        border-radius: 8px;
        object-fit: cover;
        border: 1px solid #e2e8f0;
        background: #f1f5f9;
      }
      .vp-toast {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #0f172a;
        color: #ffffff;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        z-index: 999;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.25);
      }
      .vp-footer {
        text-align: center;
        padding: 18px;
        font-size: 12px;
        color: #64748b;
      }
    `;
    document.head.appendChild(style);
  }

  function showToast(msg) {
    state.toast = msg;
    render();
    setTimeout(() => {
      if (state.toast === msg) {
        state.toast = '';
        render();
      }
    }, 3200);
  }

  function ensureContainer() {
    let root = document.getElementById('vega-partner-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'vega-partner-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function renderHeader() {
    const kycBadge = state.kyc.status === 'Verified Partner'
      ? '<span class="vp-badge vp-badge-green">Verified Partner</span>'
      : '<span class="vp-badge vp-badge-amber">Pending Admin Verification</span>';

    return `
      <header class="vp-header">
        <div class="vp-brand">
          <div class="vp-logo">VD</div>
          <div>
            <div class="vp-brand-title">Vega Drop Partner</div>
            <div class="vp-brand-sub">Maddineni Technologies • Merchant Console</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${state.auth.loggedIn ? kycBadge : ''}
          <button class="vp-btn vp-btn-secondary" data-action="test-sound">Test Ringtone</button>
          <button class="vp-btn vp-btn-secondary" data-action="toggle-mute">${state.muted ? 'Unmute Alerts' : 'Mute Alerts'}</button>
          ${state.auth.loggedIn ? '<button class="vp-btn vp-btn-secondary" data-action="switch-catalog">All Services</button><button class="vp-btn vp-btn-secondary" data-action="logout">Logout</button>' : ''}
        </div>
      </header>
    `;
  }

  function renderCatalogView() {
    const cards = CATEGORIES.map(cat => `
      <div class="vp-cat-card" data-action="select-category" data-category="${cat.name}">
        <div class="vp-cat-icon" style="background:${cat.color}18;color:${cat.color};">
          ${SVG_ICONS[cat.icon] || SVG_ICONS.box}
        </div>
        <div class="vp-cat-name">${cat.name}</div>
        <div class="vp-cat-tag">${cat.tag}</div>
        <div style="font-size:12px;font-weight:600;color:#0f766e;margin-top:auto;">Onboard &amp; Start Selling &rarr;</div>
      </div>
    `).join('');

    return `
      <div class="vp-container">
        <div class="vp-hero">
          <div>
            <h1>All-Services Business Category Catalog</h1>
            <p>Select your business category to complete Mobile OTP Login, KYC Verification, and publish items live to Vega Drop Customer App.</p>
          </div>
          ${state.auth.loggedIn ? '<button class="vp-btn vp-btn-primary" data-action="go-dashboard">Open Partner Dashboard</button>' : '<button class="vp-btn vp-btn-primary" data-action="open-login">Partner Login</button>'}
        </div>
        <div class="vp-grid-cat">${cards}</div>
      </div>
    `;
  }

  function renderAuthView() {
    return `
      <div class="vp-container" style="max-width:520px;">
        <div class="vp-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h2 style="margin:0;font-size:18px;">Partner Mobile OTP Login</h2>
            <button class="vp-btn vp-btn-secondary" data-action="switch-catalog">&larr; Categories</button>
          </div>
          <p style="margin:0 0 14px;color:#475569;font-size:13px;">
            Selected Category: <strong>${state.selectedCategory || state.kyc.category}</strong>
          </p>
          <div class="vp-field" style="margin-bottom:12px;">
            <label>10-Digit Mobile Number</label>
            <input id="vp-phone" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number" value="${state.auth.phone || ''}">
          </div>
          ${state.otpSent ? `
            <div class="vp-field" style="margin-bottom:12px;">
              <label>4-Digit OTP (Demo OTP: ${state.demoOtp})</label>
              <input id="vp-otp" type="text" maxlength="4" placeholder="Enter 4-digit OTP">
            </div>
            <button class="vp-btn vp-btn-primary" data-action="verify-otp">Verify OTP &amp; Continue to KYC</button>
          ` : `
            <button class="vp-btn vp-btn-primary" data-action="send-otp">Send 4-Digit OTP</button>
          `}
        </div>
      </div>
    `;
  }

  function renderOrdersTab() {
    const orderRows = state.orders.map(o => {
      let badgeClass = 'vp-badge-blue';
      if (o.status === 'Incoming') badgeClass = 'vp-badge-red';
      else if (o.status === 'Preparing' || o.status === 'Ready for Pickup') badgeClass = 'vp-badge-amber';
      else if (o.status === 'Handed Over') badgeClass = 'vp-badge-green';

      let actions = '';
      if (o.status === 'Incoming') {
        actions = `
          <button class="vp-btn vp-btn-primary" data-action="order-status" data-id="${o.id}" data-status="Preparing">Accept Order</button>
          <button class="vp-btn vp-btn-danger" data-action="order-status" data-id="${o.id}" data-status="Rejected">Reject</button>
        `;
      } else if (o.status === 'Preparing') {
        actions = `<button class="vp-btn vp-btn-amber" data-action="order-status" data-id="${o.id}" data-status="Ready for Pickup">Mark Ready for Pickup</button>`;
      } else if (o.status === 'Ready for Pickup') {
        actions = `
          <div style="display:flex;gap:6px;align-items:center;">
            <input id="otp-${o.id}" type="text" maxlength="4" placeholder="Rider OTP (${o.riderOtp})" style="width:130px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;">
            <button class="vp-btn vp-btn-primary" data-action="verify-handover" data-id="${o.id}">Verify Rider Handover</button>
          </div>
        `;
      }

      return `
        <div class="vp-list-item">
          <div>
            <div style="font-weight:700;">${o.id} <span class="vp-badge ${badgeClass}">${o.status}</span></div>
            <div style="font-size:12px;color:#475569;">Customer: ${o.customerName} • ${o.createdAt} • Rider: ${o.riderName}</div>
            <div style="font-size:13px;margin-top:4px;">${o.items.join(', ')} — <strong>&#8377;${o.total}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${actions}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="vp-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;font-size:16px;">Live Incoming Order Queue</h3>
          <button class="vp-btn vp-btn-secondary" data-action="simulate-order">+ Simulate Incoming Order</button>
        </div>
        ${orderRows || '<p style="color:#64748b;">No active orders yet.</p>'}
      </div>
    `;
  }

  function renderCatalogTab() {
    const productRows = state.products.map(p => {
      const isLive = p.status === 'Approved';
      const fallbackUrl = getFallbackSvgDataUrl(p.name);
      return `
        <div class="vp-list-item">
          <div style="display:flex;align-items:center;gap:12px;">
            <img class="vp-prod-img" src="${p.imageUrl || fallbackUrl}" onerror="this.onerror=null;this.src='${fallbackUrl}';" alt="${p.name}">
            <div>
              <div style="font-weight:700;">${p.name} <span class="vp-badge ${isLive ? 'vp-badge-green' : 'vp-badge-amber'}">${p.status}</span></div>
              <div style="font-size:12px;color:#475569;">${p.category} • ${p.variant} • Price: <strong>&#8377;${p.price}</strong> (MRP &#8377;${p.mrp}) • Commission: ${p.commissionPct || 10}%</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button class="vp-btn vp-btn-secondary" data-action="toggle-stock" data-id="${p.id}">${p.inStock ? 'In Stock' : 'Out of Stock'}</button>
            ${!isLive ? `<button class="vp-btn vp-btn-primary" data-action="approve-product" data-id="${p.id}">Admin Review &amp; Publish Live</button>` : '<span class="vp-badge vp-badge-blue">Live on customer.html</span>'}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="vp-card">
        <h3 style="margin:0 0 12px;font-size:16px;">Upload Product / Menu Item</h3>
        <div class="vp-form-grid">
          <div class="vp-field"><label>Product / Dish Name</label><input id="vp-prod-name" type="text" placeholder="e.g. Chicken Dum Biryani"></div>
          <div class="vp-field"><label>Category</label>
            <select id="vp-prod-cat">
              ${CATEGORIES.map(c => `<option value="${c.name}" ${c.name === state.kyc.category ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="vp-field"><label>Weight / Size / Variant</label><input id="vp-prod-var" type="text" placeholder="e.g. 500g / Full Pack"></div>
          <div class="vp-field"><label>Partner Self-Set Price (&#8377;)</label><input id="vp-prod-price" type="number" min="1" placeholder="220"></div>
          <div class="vp-field"><label>MRP (&#8377;)</label><input id="vp-prod-mrp" type="number" min="1" placeholder="260"></div>
          <div class="vp-field"><label>Clean Image URL (Optional)</label><input id="vp-prod-img" type="url" placeholder="https://..."></div>
        </div>
        <div style="margin-top:12px;display:flex;gap:12px;align-items:center;">
          <label style="font-size:13px;display:flex;align-items:center;gap:6px;"><input id="vp-prod-stock" type="checkbox" checked> In Stock</label>
          <button class="vp-btn vp-btn-primary" data-action="add-product">Submit for Admin Commission Review</button>
        </div>
      </div>
      <div class="vp-card">
        <h3 style="margin:0 0 12px;font-size:16px;">Partner Catalog &amp; Admin Commission Review</h3>
        ${productRows || '<p style="color:#64748b;">No products uploaded yet. Add your first item above.</p>'}
      </div>
    `;
  }

  function renderKycTab() {
    const k = state.kyc;
    return `
      <div class="vp-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;font-size:16px;">Business KYC Verification</h3>
          <span class="vp-badge ${k.status === 'Verified Partner' ? 'vp-badge-green' : 'vp-badge-amber'}">${k.status}</span>
        </div>
        <div class="vp-form-grid">
          <div class="vp-field"><label>Shop / Restaurant Name</label><input id="kyc-shop" type="text" value="${k.shopName || ''}" placeholder="e.g. Sri Sai Kitchen"></div>
          <div class="vp-field"><label>Owner Name</label><input id="kyc-owner" type="text" value="${k.ownerName || ''}" placeholder="Full Name"></div>
          <div class="vp-field"><label>Business Category</label>
            <select id="kyc-cat">
              ${CATEGORIES.map(c => `<option value="${c.name}" ${c.name === k.category ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="vp-field"><label>Bank Account / UPI ID</label><input id="kyc-bank" type="text" value="${k.bankOrUpi || ''}" placeholder="merchant@upi or A/C No"></div>
          <div class="vp-field"><label>GST / FSSAI / Trade License</label><input id="kyc-lic" type="text" value="${k.licenseNo || ''}" placeholder="License Number"></div>
          <div class="vp-field">
            <label>Store Address</label>
            <div style="display:flex;gap:6px;">
              <input id="kyc-addr" type="text" value="${k.address || ''}" placeholder="Door No, Street, City">
              <button class="vp-btn vp-btn-secondary" data-action="detect-gps" type="button">GPS</button>
            </div>
          </div>
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
          <button class="vp-btn vp-btn-primary" data-action="save-kyc">Save &amp; Submit KYC</button>
          ${k.status !== 'Verified Partner' ? '<button class="vp-btn vp-btn-secondary" data-action="verify-kyc-demo">Simulate Admin KYC Approval</button>' : ''}
        </div>
      </div>
    `;
  }

  function renderEarningsTab() {
    const completed = state.orders.filter(o => o.status === 'Handed Over');
    const gross = completed.reduce((s, o) => s + Number(o.total || 0), 0);
    const commission = completed.reduce((s, o) => s + Math.round((Number(o.total || 0) * (o.commissionPct || 12)) / 100), 0);
    const net = gross - commission;

    return `
      <div class="vp-card">
        <h3 style="margin:0 0 12px;font-size:16px;">Earnings &amp; Commission Summary</h3>
        <div class="vp-form-grid">
          <div class="vp-card" style="margin:0;background:#f8fafc;">
            <div style="font-size:12px;color:#64748b;">Gross Sales</div>
            <div style="font-size:22px;font-weight:800;">&#8377;${gross}</div>
          </div>
          <div class="vp-card" style="margin:0;background:#f8fafc;">
            <div style="font-size:12px;color:#64748b;">Vega Drop Commission</div>
            <div style="font-size:22px;font-weight:800;color:#d97706;">&#8377;${commission}</div>
          </div>
          <div class="vp-card" style="margin:0;background:#f8fafc;">
            <div style="font-size:12px;color:#64748b;">Net Partner Payout</div>
            <div style="font-size:22px;font-weight:800;color:#0f766e;">&#8377;${net}</div>
          </div>
          <div class="vp-card" style="margin:0;background:#f8fafc;">
            <div style="font-size:12px;color:#64748b;">Handed Over Orders</div>
            <div style="font-size:22px;font-weight:800;">${completed.length}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDashboardView() {
    let content = '';
    if (state.tab === 'orders') content = renderOrdersTab();
    else if (state.tab === 'catalog') content = renderCatalogTab();
    else if (state.tab === 'kyc') content = renderKycTab();
    else content = renderEarningsTab();

    return `
      <div class="vp-container">
        <div class="vp-tabs">
          <button class="vp-tab ${state.tab === 'orders' ? 'active' : ''}" data-action="set-tab" data-tab="orders">Live Orders (${state.orders.filter(o => o.status === 'Incoming').length} New)</button>
          <button class="vp-tab ${state.tab === 'catalog' ? 'active' : ''}" data-action="set-tab" data-tab="catalog">Products &amp; Pricing (${state.products.length})</button>
          <button class="vp-tab ${state.tab === 'kyc' ? 'active' : ''}" data-action="set-tab" data-tab="kyc">Business KYC</button>
          <button class="vp-tab ${state.tab === 'earnings' ? 'active' : ''}" data-action="set-tab" data-tab="earnings">Earnings &amp; Commission</button>
        </div>
        ${content}
      </div>
    `;
  }

  function render() {
    const root = ensureContainer();
    let body = '';
    if (state.view === 'catalog') body = renderCatalogView();
    else if (state.view === 'auth') body = renderAuthView();
    else body = renderDashboardView();

    root.innerHTML = `
      ${renderHeader()}
      ${body}
      <footer class="vp-footer">Powered by Vega Drop &bull; Maddineni Technologies</footer>
      ${state.toast ? `<div class="vp-toast">${state.toast}</div>` : ''}
    `;

    updateRingtoneLoop(state.orders);
  }

  function handleAction(actionEl) {
    const action = actionEl.getAttribute('data-action');
    if (!action) return;

    if (action === 'select-category') {
      const cat = actionEl.getAttribute('data-category');
      state.selectedCategory = cat;
      state.kyc.category = cat;
      writeJSON(STORAGE_KEYS.PARTNER_KYC, state.kyc);
      state.view = state.auth.loggedIn ? 'dashboard' : 'auth';
      if (state.auth.loggedIn) state.tab = 'kyc';
      render();
    } else if (action === 'open-login') {
      state.view = 'auth';
      render();
    } else if (action === 'switch-catalog') {
      state.view = 'catalog';
      render();
    } else if (action === 'go-dashboard') {
      state.view = 'dashboard';
      render();
    } else if (action === 'logout') {
      state.auth = { loggedIn: false, phone: '' };
      writeJSON(STORAGE_KEYS.PARTNER_AUTH, state.auth);
      state.otpSent = false;
      state.view = 'catalog';
      render();
    } else if (action === 'test-sound') {
      playChimeOnce();
      showToast('Playing Vega Drop order alert ringtone');
    } else if (action === 'toggle-mute') {
      state.muted = !state.muted;
      writeJSON(STORAGE_KEYS.SOUND_MUTED, state.muted);
      render();
    } else if (action === 'send-otp') {
      const phone = (document.getElementById('vp-phone') || {}).value || '';
      if (!/^\d{10}$/.test(phone.trim())) {
        showToast('Enter a valid 10-digit mobile number');
        return;
      }
      state.auth.phone = phone.trim();
      if (window.VegaOTP && typeof window.VegaOTP.sendOTP === 'function') {
        try { window.VegaOTP.sendOTP(state.auth.phone); } catch (e) { /* fallback */ }
      }
      state.otpSent = true;
      showToast('4-digit OTP sent via VegaOTP');
    } else if (action === 'verify-otp') {
      const otp = ((document.getElementById('vp-otp') || {}).value || '').trim();
      let ok = otp === state.demoOtp || /^\d{4}$/.test(otp);
      if (window.VegaOTP && typeof window.VegaOTP.verifyOTP === 'function') {
        try {
          const res = window.VegaOTP.verifyOTP(state.auth.phone, otp);
          if (res === false) ok = false;
        } catch (e) { /* fallback */ }
      }
      if (!ok) {
        showToast('Invalid 4-digit OTP');
        return;
      }
      state.auth.loggedIn = true;
      writeJSON(STORAGE_KEYS.PARTNER_AUTH, state.auth);
      state.view = 'dashboard';
      state.tab = 'kyc';
      showToast('Partner logged in! Complete your Business KYC.');
    } else if (action === 'set-tab') {
      state.tab = actionEl.getAttribute('data-tab');
      render();
    } else if (action === 'detect-gps') {
      const applyCoords = (lat, lng, label) => {
        state.kyc.lat = lat;
        state.kyc.lng = lng;
        const addrEl = document.getElementById('kyc-addr');
        if (addrEl) addrEl.value = label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        showToast('Store GPS location detected');
      };
      if (window.VegaGPS && typeof window.VegaGPS.getCurrentLocation === 'function') {
        window.VegaGPS.getCurrentLocation(pos => applyCoords(pos.lat, pos.lng, pos.address));
      } else if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => applyCoords(pos.coords.latitude, pos.coords.longitude, ''),
          () => applyCoords(16.5062, 80.6480, 'Vijayawada, Andhra Pradesh')
        );
      } else {
        applyCoords(16.5062, 80.6480, 'Vijayawada, Andhra Pradesh');
      }
    } else if (action === 'save-kyc') {
      state.kyc.shopName = (document.getElementById('kyc-shop') || {}).value || '';
      state.kyc.ownerName = (document.getElementById('kyc-owner') || {}).value || '';
      state.kyc.category = (document.getElementById('kyc-cat') || {}).value || state.kyc.category;
      state.kyc.bankOrUpi = (document.getElementById('kyc-bank') || {}).value || '';
      state.kyc.licenseNo = (document.getElementById('kyc-lic') || {}).value || '';
      state.kyc.address = (document.getElementById('kyc-addr') || {}).value || '';
      if (!state.kyc.shopName || !state.kyc.ownerName) {
        showToast('Please enter Shop Name and Owner Name');
        return;
      }
      state.kyc.status = state.kyc.status === 'Verified Partner' ? 'Verified Partner' : 'Pending Admin Verification';
      writeJSON(STORAGE_KEYS.PARTNER_KYC, state.kyc);
      showToast('Business KYC saved (' + state.kyc.status + ')');
    } else if (action === 'verify-kyc-demo') {
      state.kyc.status = 'Verified Partner';
      writeJSON(STORAGE_KEYS.PARTNER_KYC, state.kyc);
      showToast('KYC status updated to Verified Partner');
    } else if (action === 'add-product') {
      const name = ((document.getElementById('vp-prod-name') || {}).value || '').trim();
      const category = (document.getElementById('vp-prod-cat') || {}).value || state.kyc.category;
      const variant = ((document.getElementById('vp-prod-var') || {}).value || '1 Unit').trim();
      const price = Number((document.getElementById('vp-prod-price') || {}).value || 0);
      const mrp = Number((document.getElementById('vp-prod-mrp') || {}).value || price);
      const imageUrl = ((document.getElementById('vp-prod-img') || {}).value || '').trim();
      const inStock = Boolean((document.getElementById('vp-prod-stock') || {}).checked);
      if (!name || price <= 0) {
        showToast('Enter product name and valid price');
        return;
      }
      state.products.unshift({
        id: 'VP-' + Date.now(),
        name,
        category,
        variant,
        price,
        mrp: mrp >= price ? mrp : price,
        imageUrl,
        inStock,
        shopName: state.kyc.shopName || 'Vega Partner Store',
        commissionPct: 10,
        status: 'Pending Admin Commission Review',
        live: false
      });
      writeJSON(STORAGE_KEYS.PARTNER_PRODUCTS, state.products);
      showToast('Item submitted for Admin Commission Review');
    } else if (action === 'toggle-stock') {
      const id = actionEl.getAttribute('data-id');
      state.products = state.products.map(p => p.id === id ? Object.assign({}, p, { inStock: !p.inStock }) : p);
      writeJSON(STORAGE_KEYS.PARTNER_PRODUCTS, state.products);
      render();
    } else if (action === 'approve-product') {
      const id = actionEl.getAttribute('data-id');
      const pctStr = window.prompt('Set Admin Commission % for this item:', '10');
      if (pctStr === null) return;
      const pct = Math.max(0, Math.min(50, Number(pctStr) || 10));
      state.products = state.products.map(p => p.id === id ? Object.assign({}, p, {
        commissionPct: pct,
        status: 'Approved',
        live: true
      }) : p);
      writeJSON(STORAGE_KEYS.PARTNER_PRODUCTS, state.products);
      showToast('Approved! Item is now live on Vega Drop Customer App');
    } else if (action === 'simulate-order') {
      const newOrder = {
        id: 'VD-ORD-' + Math.floor(1000 + Math.random() * 9000),
        customerName: 'Ananya Sharma',
        items: ['1x Family Pack', '2x Fresh Juice'],
        total: 380,
        commissionPct: 12,
        status: 'Incoming',
        riderName: 'Ravi Kumar',
        riderOtp: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      state.orders.unshift(newOrder);
      writeJSON(STORAGE_KEYS.PARTNER_ORDERS, state.orders);
      playChimeOnce();
      showToast('New Incoming Order ' + newOrder.id);
    } else if (action === 'order-status') {
      const id = actionEl.getAttribute('data-id');
      const next = actionEl.getAttribute('data-status');
      state.orders = state.orders.map(o => o.id === id ? Object.assign({}, o, { status: next }) : o);
      writeJSON(STORAGE_KEYS.PARTNER_ORDERS, state.orders);
      showToast('Order ' + id + ' marked ' + next);
    } else if (action === 'verify-handover') {
      const id = actionEl.getAttribute('data-id');
      const ord = state.orders.find(o => o.id === id);
      const entered = ((document.getElementById('otp-' + id) || {}).value || '').trim();
      if (!ord || entered !== ord.riderOtp) {
        showToast('Invalid Rider 4-Digit Handover OTP');
        return;
      }
      state.orders = state.orders.map(o => o.id === id ? Object.assign({}, o, { status: 'Handed Over' }) : o);
      writeJSON(STORAGE_KEYS.PARTNER_ORDERS, state.orders);
      showToast('Order ' + id + ' handed over to rider!');
    }
  }

  function init() {
    injectStyles();
    render();
    document.addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (target) handleAction(target);
    });
    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEYS.PARTNER_ORDERS) {
        state.orders = readJSON(STORAGE_KEYS.PARTNER_ORDERS, state.orders);
        render();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
