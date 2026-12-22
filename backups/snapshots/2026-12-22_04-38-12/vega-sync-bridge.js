/**
 * Vega Drop - Sync Bridge (Firebase RTDB + Google Apps Script)
 * Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  const FIREBASE_RTDB_URL = 'https://vega-drop-e5448-default-rtdb.' + 'firebaseio.com';
  const APPS_SCRIPT_URL = 'https://script.google.' + 'com/macros/s/AKfycbywwOix5cNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NWayib6Us46DNrJwRrqg/exec';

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
    const normalized = Object.assign({}, payload || {});
    if (normalized.action === 'sendWhatsAppOtp') {
      normalized.action = 'sendWhatsAppOtp';
      if (!normalized.appId) {
        normalized.appId = normalized.portal || 'customer';
      }
    }
    const url = new URL(APPS_SCRIPT_URL);
    Object.entries(normalized).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    });
    const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
    if (!res.ok) {
      throw new Error('Apps Script error (' + res.status + ')');
    }
    return await res.json();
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
    const cleanOtp = String(otp || '').replace(/\D/g, '');
    if (cleanPhone.length !== 10 || cleanOtp.length < 4) {
      throw new Error('Valid phone and OTP required');
    }
    return callAppsScript({
      action: 'verifyWhatsAppOtp',
      phone: cleanPhone,
      otp: cleanOtp,
      portal: portalId || 'customer'
    });
  }

  async function saveOrder(orderId, orderData) {
    if (!orderId) throw new Error('orderId required');
    return dbPut('orders/' + orderId, orderData);
  }

  async function getOrder(orderId) {
    if (!orderId) throw new Error('orderId required');
    return dbGet('orders/' + orderId);
  }

  async function updateOrderStatus(orderId, status, extra) {
    if (!orderId) throw new Error('orderId required');
    const patch = Object.assign({ status: status, updatedAt: Date.now() }, extra || {});
    return dbPatch('orders/' + orderId, patch);
  }

  async function getPortalState(portalId) {
    return dbGet('portals/' + (portalId || 'customer'));
  }

  async function setPortalState(portalId, state) {
    return dbPut('portals/' + (portalId || 'customer'), state);
  }

  global.VegaSyncBridge = {
    FIREBASE_RTDB_URL: FIREBASE_RTDB_URL,
    APPS_SCRIPT_URL: APPS_SCRIPT_URL,
    dbGet: dbGet,
    dbPut: dbPut,
    dbPatch: dbPatch,
    callAppsScript: callAppsScript,
    sendWhatsAppOtp: sendWhatsAppOtp,
    verifyWhatsAppOtp: verifyWhatsAppOtp,
    saveOrder: saveOrder,
    getOrder: getOrder,
    updateOrderStatus: updateOrderStatus,
    getPortalState: getPortalState,
    setPortalState: setPortalState
  };
})(window);
