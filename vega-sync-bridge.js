/**
 * Vega Drop - Sync Bridge (Firebase RTDB + Google Apps Script)
 * Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  const FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.firebaseio.com';
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbywwOixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec';

  function normalizePath(path) {
    const clean = String(path || '').replace(/^\/+|\/+$/g, '');
    return clean ? '/' + clean + '.json' : '/.json';
  }

  async function dbRequest(method, path, data) {
    const url = FIREBASE_RTDB_URL + normalizePath(path);
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (data !== undefined && method !== 'GET') {
      opts.body = JSON.stringify(data);
    }
    const res = await fetch(url, opts);
    if (!res.ok) {
      throw new Error('RTDB ' + method + ' failed (' + res.status + ')');
    }
    return res.json();
  }

  async function dbGet(path) {
    return dbRequest('GET', path);
  }

  async function dbPut(path, data) {
    return dbRequest('PUT', path, data);
  }

  async function dbPatch(path, data) {
    return dbRequest('PATCH', path, data);
  }

  async function callAppsScript(payload) {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error('Apps Script error (' + res.status + ')');
    }
    return res.json();
  }

  async function sendWhatsAppOtp(phone, portalId) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      throw new Error('Valid 10-digit mobile number required');
    }
    return callAppsScript({
      action: 'sendWhatsAppOtp',
      phone: cleanPhone,
      portal: portalId || 'customer'
    });
  }

  async function verifyWhatsAppOtp(phone, otp, portalId) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    const cleanOtp = String(otp || '').trim();
    if (cleanPhone.length !== 10 || !cleanOtp) {
      throw new Error('Phone and OTP are required');
    }
    return callAppsScript({
      action: 'verifyWhatsAppOtp',
      phone: cleanPhone,
      otp: cleanOtp,
      portal: portalId || 'customer'
    });
  }

  function calculateOrderSplits(subtotal, distanceKm, options) {
    const opts = options || {};
    const itemsTotal = Math.max(0, Number(subtotal) || 0);
    const dist = Math.max(0, Number(distanceKm) || 0);
    const baseDelivery = opts.baseDelivery != null ? Number(opts.baseDelivery) : 20;
    const perKmRate = opts.perKmRate != null ? Number(opts.perKmRate) : 8;
    const commissionRate = opts.commissionRate != null ? Number(opts.commissionRate) : 0.10;
    const platformFee = opts.platformFee != null ? Number(opts.platformFee) : 5;

    const deliveryFee = Math.round(baseDelivery + Math.max(0, dist - 2) * perKmRate);
    const platformCommission = Math.round(itemsTotal * commissionRate);
    const shopPayout = Math.max(0, itemsTotal - platformCommission);
    const riderPayout = Math.round(deliveryFee * 0.85);
    const vegaRevenue = platformCommission + platformFee + (deliveryFee - riderPayout);
    const grandTotal = itemsTotal + deliveryFee + platformFee;

    return {
      itemsTotal,
      deliveryFee,
      platformFee,
      platformCommission,
      shopPayout,
      riderPayout,
      vegaRevenue,
      grandTotal
    };
  }

  global.VegaBridge = {
    FIREBASE_RTDB_URL,
    APPS_SCRIPT_URL,
    dbGet,
    dbPut,
    dbPatch,
    sendWhatsAppOtp,
    verifyWhatsAppOtp,
    calculateOrderSplits
  };
})(window);
