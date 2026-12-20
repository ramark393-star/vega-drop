/* Vega Drop Firebase RTDB Live Sync Bridge v2026.15 */
(function (global) {
  'use strict';

  const RTDB_URL = 'https://vega-drop-e5448-default-rtdb.firebaseio.com/pilotState.json';
  const RTDB_BASE = 'https://vega-drop-e5448-default-rtdb.firebaseio.com/pilotState';
  let pushing = false;
  let lastHash = '';

  async function pull() {
    try {
      const res = await fetch(RTDB_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || typeof data !== 'object') return null;
      const str = JSON.stringify(data);
      if (str !== lastHash && global.VegaCore) {
        lastHash = str;
        const norm = global.VegaCore.normalizeState(data);
        localStorage.setItem(global.VegaCore.STORAGE_KEY, JSON.stringify(norm));
        window.dispatchEvent(new CustomEvent('vega:state', { detail: norm }));
        return norm;
      }
    } catch (_) {}
    return null;
  }

  async function push(state) {
    if (pushing) return;
    pushing = true;
    try {
      const payload = global.VegaCore ? global.VegaCore.normalizeState(state) : state;
      lastHash = JSON.stringify(payload);
      await fetch(RTDB_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: lastHash
      });
    } catch (_) {}
    pushing = false;
  }

  function watchOrderPayment(orderId, onPaid) {
    let active = true;
    const check = async () => {
      if (!active) return;
      try {
        const res = await fetch(RTDB_BASE + '/orders.json?t=' + Date.now(), { cache: 'no-store' });
        if (res.ok) {
          const orders = await res.json();
          const list = Array.isArray(orders) ? orders : (orders && typeof orders === 'object' ? Object.values(orders) : []);
          const found = list.find((o) => o && o.id === orderId);
          if (found && String(found.paymentStatus || '').toUpperCase() === 'PAID') {
            active = false;
            onPaid(found);
            return;
          }
        }
        const direct = await fetch(RTDB_BASE + '/orders/' + encodeURIComponent(orderId) + '/paymentStatus.json?t=' + Date.now(), { cache: 'no-store' });
        if (direct.ok) {
          const st = await direct.json();
          if (String(st || '').toUpperCase() === 'PAID') {
            active = false;
            onPaid({ id: orderId, paymentStatus: 'PAID' });
            return;
          }
        }
      } catch (_) {}
      if (active) setTimeout(check, 2500);
    };
    check();
    return () => { active = false; };
  }

  setInterval(pull, 4000);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pull);
  } else {
    pull();
  }

  global.VegaSyncBridge = { pull, push, watchOrderPayment };
})(window);
