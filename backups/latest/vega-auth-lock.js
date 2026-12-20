// VEGA-DROP Centralized Auth Lock Module (Version 18 - Test SMS App + Live Switch)
(function (window) {
  'use strict';

  // =========================================================
  // టెస్టింగ్ కోసం true ఉంచండి. రియల్ OTP వచ్చాక false చేయండి!
  // =========================================================
  const TEST_MODE = true;
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbyww0ixScNRRnPjva__9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";

  // టెస్ట్ మెసేజ్ యాప్ పాప్-అప్ చూపించే ఫంక్షన్
  function showTestSmsPopup(phone, email, otp, role) {
    const oldPopup = document.getElementById("vega-test-sms-app");
    if (oldPopup) oldPopup.remove();

    const targetLabel = phone ? `+91 ${phone}` : (email || "Test User");
    const popup = document.createElement("div");
    popup.id = "vega-test-sms-app";
    popup.style.cssText = `
      position: fixed; top: 16px; right: 16px; width: 330px; max-width: 92vw;
      background: #0f172a; color: #f8fafc; border: 2px solid #22c55e;
      border-radius: 14px; box-shadow: 0 12px 30px rgba(0,0,0,0.45);
      z-index: 999999; font-family: system-ui, sans-serif; overflow: hidden;
    `;
    popup.innerHTML = `
      <div style="background:#22c55e; color:#052e16; padding:10px 14px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">
        <span>📩 Vega Test Messages</span>
        <button type="button" id="vega-sms-close" style="background:none; border:none; font-size:16px; font-weight:bold; cursor:pointer; color:#052e16;">✖</button>
      </div>
      <div style="padding:14px; font-size:14px;">
        <div style="display:flex; justify-content:space-between; color:#94a3b8; font-size:12px; margin-bottom:6px;">
          <span>To: ${targetLabel}</span>
          <span>Role: ${String(role || "customer").toUpperCase()}</span>
        </div>
        <p style="margin:6px 0 12px 0; line-height:1.4;">
          మీ <strong>VEGA-DROP</strong> లాగిన్ టెస్ట్ OTP:
          <span style="display:inline-block; background:#1e293b; color:#4ade80; font-size:18px; font-weight:bold; padding:2px 8px; border-radius:6px; letter-spacing:2px;">${otp}</span>
        </p>
        <div style="display:flex; gap:8px;">
          <button type="button" id="vega-sms-copy" style="flex:1; padding:8px; border-radius:8px; border:1px solid #334155; background:#1e293b; color:#fff; cursor:pointer; font-size:12px;">
            Copy OTP
          </button>
          <button type="button" id="vega-sms-autofill" style="flex:1; padding:8px; border-radius:8px; border:none; background:#22c55e; color:#052e16; font-weight:bold; cursor:pointer; font-size:12px;">
            Auto-Fill OTP
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(popup);

    document.getElementById("vega-sms-close").onclick = () => popup.remove();
    document.getElementById("vega-sms-copy").onclick = () => {
      navigator.clipboard.writeText(otp);
      document.getElementById("vega-sms-copy").innerText = "Copied!";
    };
    document.getElementById("vega-sms-autofill").onclick = () => {
      const otpField = document.querySelector(
        'input[id*="otp" i], input[name*="otp" i], input[placeholder*="otp" i], input[maxlength="6"]'
      );
      if (otpField) {
        otpField.value = otp;
        otpField.dispatchEvent(new Event("input", { bubbles: true }));
        otpField.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };
  }

  async function callOtpApi(params) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(ENDPOINT + "?" + query + "&_t=" + Date.now(), {
      method: "GET",
      cache: "no-store"
    });
    const data = await res.json();
    if (data && typeof data.ok === "undefined") {
      data.ok = Boolean(data.success);
    }
    if (data && data.error && typeof data.error === "object") {
      data.error = data.error.message || JSON.stringify(data.error);
    }
    return data;
  }

  window.VegaAuthLock = {
    version: "18.0",
    testMode: TEST_MODE,
    endpoint: ENDPOINT,
    sendOTP: async function (phone, email, role) {
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const userRole = role || "customer";

      if (TEST_MODE) {
        const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
        localStorage.setItem(`vega_test_otp_${userRole}`, testOtp);
        showTestSmsPopup(cleanPhone, cleanEmail, testOtp, userRole);
        return { ok: true, success: true, message: "Test OTP sent via Vega Test Messages" };
      }
      return await callOtpApi({ action: "send", phone: cleanPhone, email: cleanEmail, role: userRole });
    },
    verifyOTP: async function (code, phone, email, role) {
      const cleanOtp = String(code || "").trim();
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const userRole = role || "customer";

      if (TEST_MODE) {
        const savedOtp = localStorage.getItem(`vega_test_otp_${userRole}`);
        if ((savedOtp && cleanOtp === savedOtp) || cleanOtp === "123456") {
          localStorage.removeItem(`vega_test_otp_${userRole}`);
          const popup = document.getElementById("vega-test-sms-app");
          if (popup) popup.remove();
          return { ok: true, success: true, message: "Test OTP Verified!" };
        }
        return { ok: false, success: false, error: "తప్పు OTP! పైన వచ్చిన Vega Test Messages బాక్స్ లోని OTP ఎంటర్ చేయండి." };
      }
      return await callOtpApi({ action: "verify", phone: cleanPhone, email: cleanEmail, otp: cleanOtp, role: userRole });
    }
  };

  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = window.VegaAuthLock.sendOTP;
  window.verifyVegaOtp = window.VegaAuthLock.verifyOTP;
})(window);

/* === VegaDrop Universal Wallet, Withdrawal Account & Admin Master Control === */
(function () {
  const path = location.pathname.toLowerCase();
  const role = path.includes('admin')
    ? 'admin'
    : path.includes('shop')
    ? 'shop'
    : path.includes('rider')
    ? 'rider'
    : 'customer';

  const STORE_KEY = 'vd_master_wallet_system_v3';

  function loadSystem() {
    try {
      return JSON.parse(
        localStorage.getItem(STORE_KEY) ||
          JSON.stringify({
            balances: { admin: 0, shop: 0, rider: 0, customer: 0 },
            payoutAccounts: {
              shop: { upi: '8500198088@ybl', bankName: '', accNo: '', ifsc: '' },
              rider: { upi: '', bankName: '', accNo: '', ifsc: '' },
              customer: { upi: '', bankName: '', accNo: '', ifsc: '' }
            },
            withdrawals: [],
            ledger: []
          })
      );
    } catch (e) {
      return { balances: { admin: 0, shop: 0, rider: 0, customer: 0 }, payoutAccounts: {}, withdrawals: [], ledger: [] };
    }
  }

  function saveSystem(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    if (window.firebase && firebase.database) {
      firebase.database().ref('vegadropWalletSystem').set(data);
    }
    renderWalletWidget();
  }

  window.vdOnOrderComplete = function (orderId, itemTotal, deliveryFee) {
    const db = loadSystem();
    const total = Number(itemTotal) || 0;
    const del = Number(deliveryFee) || 40;
    const adminCut = Math.round(total * 0.12) + 10;
    const shopNet = Math.max(0, total - adminCut);
    const riderNet = Math.max(20, Math.round(del * 0.7));

    db.balances.admin = (Number(db.balances.admin) || 0) + adminCut + (del - riderNet);
    db.balances.shop = (Number(db.balances.shop) || 0) + shopNet;
    db.balances.rider = (Number(db.balances.rider) || 0) + riderNet;
    db.ledger.unshift({ orderId: orderId || 'ORD-' + Date.now(), total, shopNet, riderNet, adminCut, time: new Date().toLocaleString() });
    saveSystem(db);
  };

  function injectUI() {
    if (document.getElementById('vd-wallet-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'vd-wallet-fab';
    fab.type = 'button';
    fab.style.cssText =
      'position:fixed;bottom:76px;right:14px;z-index:9999;background:#0f172a;color:#f8fafc;border:1.5px solid #10b981;border-radius:99px;padding:9px 14px;font-weight:800;font-size:0.82rem;box-shadow:0 6px 18px rgba(0,0,0,0.45);cursor:pointer;';
    fab.onclick = function () {
      const modal = document.getElementById('vd-wallet-modal');
      modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
      renderWalletWidget();
    };
    document.body.appendChild(fab);

    const modal = document.createElement('div');
    modal.id = 'vd-wallet-modal';
    modal.style.cssText =
      'display:none;position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,0.82);align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif;';
    modal.innerHTML = `
      <div style="background:#0f172a;border:1px solid #334155;border-radius:16px;width:100%;max-width:460px;max-height:88vh;overflow-y:auto;padding:16px;color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:1rem;color:#38bdf8;">👛 VegaDrop Wallet (${role.toUpperCase()})</strong>
          <button type="button" onclick="document.getElementById('vd-wallet-modal').style.display='none'" style="background:#1e293b;color:#fff;border:none;border-radius:8px;padding:5px 10px;cursor:pointer;">✕</button>
        </div>
        <div id="vd-wallet-body"></div>
      </div>
    `;
    document.body.appendChild(modal);
    renderWalletWidget();
  }

  function renderWalletWidget() {
    const db = loadSystem();
    const bal = Number(db.balances[role] || 0).toFixed(2);
    const fab = document.getElementById('vd-wallet-fab');
    if (fab) fab.textContent = `👛 ₹${bal} • Withdraw`;
    const body = document.getElementById('vd-wallet-body');
    if (!body) return;

    if (role === 'admin') {
      const reqRows = (db.withdrawals || [])
        .map(
          (w, i) => `
          <div style="background:#1e293b;padding:10px;border-radius:10px;margin-bottom:8px;font-size:0.8rem;">
            <div><strong>${w.role.toUpperCase()}</strong> • ₹${w.amount} • <span style="color:#f59e0b;">${w.status}</span></div>
            <div style="color:#94a3b8;margin:3px 0;">UPI: ${w.upi || '-'} | Bank: ${w.accNo || '-'} (${w.ifsc || '-'})</div>
            ${w.status === 'PENDING' ? `<div style="display:flex;gap:6px;margin-top:6px;">
              <button onclick="vdAdminSettleWd(${i},'PAID')" style="background:#10b981;color:#042419;border:none;padding:5px 9px;border-radius:6px;font-weight:700;cursor:pointer;">Approve & Mark Paid</button>
              <button onclick="vdAdminSettleWd(${i},'REJECTED')" style="background:#ef4444;color:#fff;border:none;padding:5px 9px;border-radius:6px;font-weight:700;cursor:pointer;">Reject</button>
            </div>` : ''}
          </div>`
        )
        .join('');

      body.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;font-size:0.82rem;">
          <div style="background:#1e293b;padding:9px;border-radius:10px;">Admin: <strong style="color:#38bdf8;">₹${db.balances.admin}</strong></div>
          <div style="background:#1e293b;padding:9px;border-radius:10px;">Shop: <strong style="color:#10b981;">₹${db.balances.shop}</strong></div>
          <div style="background:#1e293b;padding:9px;border-radius:10px;">Rider: <strong style="color:#f59e0b;">₹${db.balances.rider}</strong></div>
          <div style="background:#1e293b;padding:9px;border-radius:10px;">Customer: <strong style="color:#e879f9;">₹${db.balances.customer}</strong></div>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <select id="vd-adm-target" style="background:#1e293b;color:#fff;border:1px solid #334155;padding:7px;border-radius:8px;">
            <option value="shop">Shop</option><option value="rider">Rider</option><option value="customer">Customer</option><option value="admin">Admin</option>
          </select>
          <input id="vd-adm-val" type="number" placeholder="₹ Amount" style="width:95px;background:#1e293b;color:#fff;border:1px solid #334155;padding:7px;border-radius:8px;" />
          <button onclick="vdAdmBal(1)" style="background:#10b981;color:#042419;border:none;padding:7px 10px;border-radius:8px;font-weight:800;">+Add</button>
          <button onclick="vdAdmBal(-1)" style="background:#ef4444;color:#fff;border:none;padding:7px 10px;border-radius:8px;font-weight:800;">-Cut</button>
        </div>
        <div style="font-weight:700;margin-bottom:6px;color:#38bdf8;">Withdrawal Requests (${(db.withdrawals || []).length})</div>
        ${reqRows || '<div style="font-size:0.8rem;color:#94a3b8;">No withdrawal requests yet.</div>'}
      `;
    } else {
      const acc = (db.payoutAccounts && db.payoutAccounts[role]) || { upi: '', bankName: '', accNo: '', ifsc: '' };
      const myWds = (db.withdrawals || [])
        .filter((w) => w.role === role)
        .map((w) => `<div style="font-size:0.78rem;padding:6px 0;border-bottom:1px solid #1e293b;">₹${w.amount} • ${w.upi || w.accNo} • <strong>${w.status}</strong></div>`)
        .join('');

      body.innerHTML = `
        <div style="background:#1e293b;padding:12px;border-radius:12px;margin-bottom:12px;">
          <div style="font-size:0.78rem;color:#94a3b8;">Available Wallet Balance</div>
          <div style="font-size:1.5rem;font-weight:800;color:#10b981;">₹${bal}</div>
        </div>
        <div style="font-weight:700;font-size:0.85rem;margin-bottom:6px;color:#f59e0b;">🏦 Withdrawal Account Details</div>
        <input id="vd-upi" value="${acc.upi || ''}" placeholder="UPI ID (ఉదా: name@ybl)" style="width:100%;margin-bottom:7px;background:#1e293b;color:#fff;border:1px solid #334155;padding:8px;border-radius:8px;" />
        <input id="vd-bank" value="${acc.bankName || ''}" placeholder="Bank Name" style="width:100%;margin-bottom:7px;background:#1e293b;color:#fff;border:1px solid #334155;padding:8px;border-radius:8px;" />
        <div style="display:flex;gap:7px;margin-bottom:8px;">
          <input id="vd-accno" value="${acc.accNo || ''}" placeholder="Account Number" style="width:60%;background:#1e293b;color:#fff;border:1px solid #334155;padding:8px;border-radius:8px;" />
          <input id="vd-ifsc" value="${acc.ifsc || ''}" placeholder="IFSC Code" style="width:40%;background:#1e293b;color:#fff;border:1px solid #334155;padding:8px;border-radius:8px;" />
        </div>
        <button onclick="vdSavePayoutAcc()" style="width:100%;background:#38bdf8;color:#062033;border:none;padding:9px;border-radius:8px;font-weight:800;margin-bottom:12px;cursor:pointer;">Save Withdrawal Account</button>
        <div style="font-weight:700;font-size:0.85rem;margin-bottom:6px;color:#10b981;">💸 Request Withdrawal</div>
        <div style="display:flex;gap:7px;margin-bottom:10px;">
          <input id="vd-wd-amt" type="number" placeholder="Enter Amount (₹)" style="flex:1;background:#1e293b;color:#fff;border:1px solid #334155;padding:8px;border-radius:8px;" />
          <button onclick="vdRequestWithdraw()" style="background:#10b981;color:#042419;border:none;padding:8px 14px;border-radius:8px;font-weight:800;cursor:pointer;">Withdraw</button>
        </div>
        <div id="vd-wd-msg" style="font-size:0.78rem;color:#10b981;margin-bottom:8px;"></div>
        <div>${myWds}</div>
      `;
    }
  }

  window.vdSavePayoutAcc = function () {
    const db = loadSystem();
    db.payoutAccounts = db.payoutAccounts || {};
    db.payoutAccounts[role] = {
      upi: document.getElementById('vd-upi').value.trim(),
      bankName: document.getElementById('vd-bank').value.trim(),
      accNo: document.getElementById('vd-accno').value.trim(),
      ifsc: document.getElementById('vd-ifsc').value.trim().toUpperCase()
    };
    saveSystem(db);
    document.getElementById('vd-wd-msg').textContent = '✅ Withdrawal Account Saved!';
  };

  window.vdRequestWithdraw = function () {
    const db = loadSystem();
    const amt = Number(document.getElementById('vd-wd-amt').value) || 0;
    const acc = (db.payoutAccounts && db.payoutAccounts[role]) || {};
    if (amt <= 0 || amt > Number(db.balances[role] || 0)) {
      document.getElementById('vd-wd-msg').textContent = '⚠️ సరైన విత్‌డ్రాయల్ మొత్తం ఎంటర్ చేయండి.';
      return;
    }
    if (!acc.upi && !acc.accNo) {
      document.getElementById('vd-wd-msg').textContent = '⚠️ ముందుగా UPI ID లేదా Bank Account సేవ్ చేయండి.';
      return;
    }
    db.balances[role] = Number(db.balances[role]) - amt;
    db.withdrawals.unshift({ role, amount: amt, upi: acc.upi, accNo: acc.accNo, ifsc: acc.ifsc, status: 'PENDING', time: new Date().toLocaleString() });
    saveSystem(db);
    document.getElementById('vd-wd-msg').textContent = '✅ Withdrawal Request Sent to Admin!';
  };

  window.vdAdmBal = function (sign) {
    const db = loadSystem();
    const t = document.getElementById('vd-adm-target').value;
    const v = Number(document.getElementById('vd-adm-val').value) || 0;
    if (v <= 0) return;
    db.balances[t] = Math.max(0, (Number(db.balances[t]) || 0) + sign * v);
    saveSystem(db);
  };

  window.vdAdminSettleWd = function (idx, status) {
    const db = loadSystem();
    const item = db.withdrawals[idx];
    if (!item) return;
    if (status === 'REJECTED' && item.status === 'PENDING') {
      db.balances[item.role] = (Number(db.balances[item.role]) || 0) + Number(item.amount);
    }
    item.status = status;
    saveSystem(db);
  };

  if (window.firebase && firebase.database) {
    firebase.database().ref('vegadropWalletSystem').on('value', (snap) => {
      if (snap.val()) { localStorage.setItem(STORE_KEY, JSON.stringify(snap.val())); renderWalletWidget(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();
})();

/* === VegaDrop India-Wide Postal PIN, Verified Store Sync & Order Date/Time Engine === */
(function () {
  const path = location.pathname.toLowerCase();
  const role = path.includes('admin') ? 'admin' : path.includes('shop') ? 'shop' : path.includes('rider') ? 'rider' : 'customer';
  const CATALOG_KEY = 'vd_india_verified_catalog_v1';
  const ORDERS_KEY = 'vd_india_orders_v1';
  const PIN_KEY = 'vd_customer_pin_info_v1';

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch (e) { return fallback; }
  }

  function writeJSON(key, val, fbPath) {
    localStorage.setItem(key, JSON.stringify(val));
    if (window.firebase && firebase.database && fbPath) firebase.database().ref(fbPath).set(val);
  }

  function getISTDateTime(addDays = 0) {
    const d = new Date(Date.now() + addDays * 86400000);
    return {
      date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    };
  }

  window.vdLookupIndiaPin = async function (pinInput) {
    const pin = String(pinInput || '').replace(/\D/g, '').slice(0, 6);
    const statusEl = document.getElementById('vd-pin-status');
    if (pin.length !== 6) {
      if (statusEl) statusEl.innerHTML = '<span style="color:#f59e0b;">6-అంకెల Postal PIN Code ఎంటర్ చేయండి.</span>';
      return null;
    }
    if (statusEl) statusEl.innerHTML = '<span style="color:#38bdf8;">⏳ PIN వివరాలు చెక్ చేస్తోంది...</span>';
    try {
      const res = await fetch('https://api.postalpincode.in/pincode/' + pin);
      const data = await res.json();
      if (data && data[0] && data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length) {
        const po = data[0].PostOffice[0];
        const isAP = po.State === 'Andhra Pradesh';
        const eta = getISTDateTime(isAP ? 2 : 4);
        const pinInfo = {
          pin,
          area: po.Name,
          district: po.District,
          state: po.State,
          etaDate: eta.date,
          etaSlot: isAP ? '10:00 AM – 06:00 PM' : '11:00 AM – 07:00 PM',
          serviceable: true
        };
        writeJSON(PIN_KEY, pinInfo);
        if (statusEl) {
          statusEl.innerHTML = `
            <div style="color:#10b981;font-weight:700;">✅ Delivery Available: ${pinInfo.area}, ${pinInfo.district}, ${pinInfo.state} (${pin})</div>
            <div style="color:#e2e8f0;font-size:0.78rem;margin-top:2px;">📅 Expected Delivery: <strong>${pinInfo.etaDate}</strong> • ⏰ ${pinInfo.etaSlot}</div>
          `;
        }
        return pinInfo;
      }
      if (statusEl) statusEl.innerHTML = '<span style="color:#ef4444;">❌ చెల్లని PIN Code. సరైన India PIN ఎంటర్ చేయండి.</span>';
      return null;
    } catch (err) {
      const eta = getISTDateTime(3);
      const pinInfo = { pin, area: 'India Zone', district: 'All-India Courier', state: 'India', etaDate: eta.date, etaSlot: '10:00 AM – 07:00 PM', serviceable: true };
      writeJSON(PIN_KEY, pinInfo);
      if (statusEl) statusEl.innerHTML = `<span style="color:#10b981;">✅ All-India Delivery (${pin}) • Expected: ${pinInfo.etaDate} (${pinInfo.etaSlot})</span>`;
      return pinInfo;
    }
  };

  window.vdSubmitShopCatalogItem = function (title, price, imageUrl, category) {
    const items = readJSON(CATALOG_KEY, []);
    items.unshift({
      id: 'ITM-' + Date.now(),
      title: title || 'VegaDrop Store Item',
      price: Number(price) || 0,
      imageUrl: imageUrl || '',
      category: category || 'All-India Store',
      storeUrl: 'https://store.vegadrop.in',
      indiaWide: true,
      status: 'PENDING_VERIFY',
      createdAt: getISTDateTime(0)
    });
    writeJSON(CATALOG_KEY, items, 'indiaCatalog');
    renderPortalBox();
  };

  window.vdAdminApproveCatalogItem = function (id) {
    const items = readJSON(CATALOG_KEY, []);
    const target = items.find((x) => x.id === id);
    if (target) {
      target.status = 'VERIFIED';
      target.verifiedAt = getISTDateTime(0);
      writeJSON(CATALOG_KEY, items, 'indiaCatalog');
      renderPortalBox();
    }
  };

  window.vdPlaceIndiaOrder = function (itemId) {
    const items = readJSON(CATALOG_KEY, []);
    const item = items.find((x) => x.id === itemId);
    const pinInfo = readJSON(PIN_KEY, null);
    if (!item) return;
    if (!pinInfo || !pinInfo.pin) {
      alert('దయచేసి ముందుగా మీ 6-అంకెల Postal PIN Code ఎంటర్ చేయండి.');
      return;
    }
    const now = getISTDateTime(0);
    const orders = readJSON(ORDERS_KEY, []);
    const order = {
      orderId: 'VD-' + Math.floor(100000 + Math.random() * 900000),
      itemTitle: item.title,
      price: item.price,
      pin: pinInfo.pin,
      location: `${pinInfo.area}, ${pinInfo.district}, ${pinInfo.state} - ${pinInfo.pin}`,
      orderDate: now.date,
      orderTime: now.time,
      deliveryDate: pinInfo.etaDate,
      deliveryTime: pinInfo.etaSlot,
      status: 'CONFIRMED',
      updatedAt: `${now.date} ${now.time}`
    };
    orders.unshift(order);
    writeJSON(ORDERS_KEY, orders, 'indiaOrders');
    renderPortalBox();
    alert(`✅ Order Placed!\nOrder ID: ${order.orderId}\nDate & Time: ${order.orderDate}, ${order.orderTime}\nLocation: ${order.location}\nDelivery by: ${order.deliveryDate} (${order.deliveryTime})`);
  };

  window.vdUpdateOrderTracking = function (orderId, newStatus, newDelDate, newDelTime) {
    const orders = readJSON(ORDERS_KEY, []);
    const ord = orders.find((o) => o.orderId === orderId);
    if (!ord) return;
    const now = getISTDateTime(0);
    if (newStatus) ord.status = newStatus;
    if (newDelDate) ord.deliveryDate = newDelDate;
    if (newDelTime) ord.deliveryTime = newDelTime;
    ord.updatedAt = `${now.date} ${now.time}`;
    writeJSON(ORDERS_KEY, orders, 'indiaOrders');
    if (newStatus === 'DELIVERED' && typeof window.vdOnOrderComplete === 'function') {
      window.vdOnOrderComplete(ord.orderId, ord.price, 40);
    }
    renderPortalBox();
  };

  function injectIndiaBox() {
    if (document.getElementById('vd-india-box')) return;
    const box = document.createElement('div');
    box.id = 'vd-india-box';
    box.style.cssText = 'max-width:920px;margin:16px auto 95px;padding:16px;background:#0f172a;border:1px solid #38bdf8;border-radius:16px;color:#f8fafc;font-family:system-ui,sans-serif;';
    document.body.appendChild(box);
    renderPortalBox();
  }

  function renderPortalBox() {
    const box = document.getElementById('vd-india-box');
    if (!box) return;
    const items = readJSON(CATALOG_KEY, []);
    const orders = readJSON(ORDERS_KEY, []);
    const savedPin = readJSON(PIN_KEY, {});

    if (role === 'shop') {
      box.innerHTML = `
        <h3 style="margin:0 0 8px;color:#38bdf8;">🇮🇳 All-India Store Listing (Submit for Admin Verify)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:8px;">
          <input id="vd-sh-title" placeholder="Product Name" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;" />
          <input id="vd-sh-price" type="number" placeholder="Price (₹)" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;" />
          <input id="vd-sh-img" type="url" placeholder="Product Image URL" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;" />
        </div>
        <button type="button" onclick="vdSubmitShopCatalogItem(document.getElementById('vd-sh-title').value,document.getElementById('vd-sh-price').value,document.getElementById('vd-sh-img').value,'All-India Store')" style="background:#10b981;color:#042419;border:none;padding:9px 14px;border-radius:8px;font-weight:800;cursor:pointer;">Submit to Admin Verify</button>
        <div style="margin-top:10px;font-size:0.8rem;color:#94a3b8;">Submitted Items: ${items.length} (Verified: ${items.filter((i) => i.status === 'VERIFIED').length})</div>
      `;
    } else if (role === 'admin') {
      const pendingHtml = items
        .filter((i) => i.status !== 'VERIFIED')
        .map(
          (i) => `<div style="background:#1e293b;padding:9px;border-radius:9px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
            <span><strong>${i.title}</strong> — ₹${i.price}</span>
            <button type="button" onclick="vdAdminApproveCatalogItem('${i.id}')" style="background:#10b981;color:#042419;border:none;padding:6px 10px;border-radius:7px;font-weight:800;cursor:pointer;">Verify & Publish to Customer</button>
          </div>`
        )
        .join('');

      const ordHtml = orders
        .map(
          (o) => `<div style="background:#1e293b;padding:10px;border-radius:9px;margin-bottom:8px;font-size:0.8rem;">
            <div><strong>${o.orderId}</strong> • ${o.itemTitle} (₹${o.price}) • <span style="color:#38bdf8;">${o.status}</span></div>
            <div style="color:#cbd5e1;">📍 ${o.location}</div>
            <div style="color:#94a3b8;">🕒 Ordered: ${o.orderDate}, ${o.orderTime} | 🚚 Delivery: ${o.deliveryDate} (${o.deliveryTime})</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <input id="dt-${o.orderId}" value="${o.deliveryDate}" placeholder="Delivery Date" style="background:#0f172a;border:1px solid #334155;color:#fff;padding:5px;border-radius:6px;width:115px;" />
              <input id="tm-${o.orderId}" value="${o.deliveryTime}" placeholder="Delivery Time" style="background:#0f172a;border:1px solid #334155;color:#fff;padding:5px;border-radius:6px;width:130px;" />
              <select id="st-${o.orderId}" style="background:#0f172a;border:1px solid #334155;color:#fff;padding:5px;border-radius:6px;">
                <option value="CONFIRMED" ${o.status === 'CONFIRMED' ? 'selected' : ''}>CONFIRMED</option>
                <option value="SHIPPED" ${o.status === 'SHIPPED' ? 'selected' : ''}>SHIPPED</option>
                <option value="OUT_FOR_DELIVERY" ${o.status === 'OUT_FOR_DELIVERY' ? 'selected' : ''}>OUT FOR DELIVERY</option>
                <option value="DELIVERED" ${o.status === 'DELIVERED' ? 'selected' : ''}>DELIVERED</option>
              </select>
              <button type="button" onclick="vdUpdateOrderTracking('${o.orderId}',document.getElementById('st-${o.orderId}').value,document.getElementById('dt-${o.orderId}').value,document.getElementById('tm-${o.orderId}').value)" style="background:#38bdf8;color:#062033;border:none;padding:5px 10px;border-radius:6px;font-weight:800;cursor:pointer;">Update Date/Time</button>
            </div>
          </div>`
        )
        .join('');

      box.innerHTML = `
        <h3 style="margin:0 0 8px;color:#38bdf8;">🛡️ Admin: All-India Catalog Verify & Order Date/Time Control</h3>
        ${pendingHtml || '<div style="font-size:0.8rem;color:#94a3b8;margin-bottom:10px;">No pending store items to verify.</div>'}
        <h4 style="margin:10px 0 6px;color:#f59e0b;">📦 Live India Orders (${orders.length})</h4>
        ${ordHtml || '<div style="font-size:0.8rem;color:#94a3b8;">No orders placed yet.</div>'}
      `;
    } else {
      const verifiedItems = items.filter((i) => i.status === 'VERIFIED');
      const cardsHtml = verifiedItems
        .map(
          (i) => `<div style="background:#1e293b;padding:10px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div>
              <strong>${i.title}</strong>
              <div style="font-size:0.8rem;color:#10b981;">₹${i.price} • All-India Delivery</div>
            </div>
            <button type="button" onclick="vdPlaceIndiaOrder('${i.id}')" style="background:#10b981;color:#042419;border:none;padding:8px 12px;border-radius:8px;font-weight:800;cursor:pointer;">Order Now</button>
          </div>`
        )
        .join('');

      const myOrdersHtml = orders
        .map(
          (o) => `<div style="background:#1e293b;padding:9px;border-radius:9px;margin-top:6px;font-size:0.8rem;">
            <div><strong>${o.orderId}</strong> • ${o.itemTitle} — <span style="color:#10b981;">${o.status}</span></div>
            <div style="color:#cbd5e1;">📍 ${o.location}</div>
            <div style="color:#94a3b8;">🕒 Ordered: ${o.orderDate}, ${o.orderTime} | 🚚 Delivery: <strong>${o.deliveryDate} (${o.deliveryTime})</strong></div>
          </div>`
        )
        .join('');

      box.innerHTML = `
        <h3 style="margin:0 0 8px;color:#38bdf8;">🇮🇳 Check India Postal PIN & Delivery Date/Time</h3>
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <input id="vd-cust-pin" maxlength="6" value="${savedPin.pin || ''}" oninput="if(this.value.length===6) vdLookupIndiaPin(this.value)" placeholder="Enter 6-Digit PIN (ఉదా: 520001)" style="flex:1;background:#1e293b;border:1px solid #334155;color:#fff;padding:9px;border-radius:8px;" />
          <button type="button" onclick="vdLookupIndiaPin(document.getElementById('vd-cust-pin').value)" style="background:#38bdf8;color:#062033;border:none;padding:9px 14px;border-radius:8px;font-weight:800;cursor:pointer;">Check PIN</button>
        </div>
        <div id="vd-pin-status" style="margin-bottom:12px;font-size:0.82rem;">
          ${savedPin.pin ? `<span style="color:#10b981;">✅ ${savedPin.area}, ${savedPin.district}, ${savedPin.state} (${savedPin.pin}) • Delivery: ${savedPin.etaDate} (${savedPin.etaSlot})</span>` : ''}
        </div>
        <h4 style="margin:0 0 8px;color:#f59e0b;">🛍️ Verified VegaDrop India Store (${verifiedItems.length})</h4>
        ${cardsHtml || '<div style="font-size:0.8rem;color:#94a3b8;">Admin Verify చేసిన ఉత్పత్తులు ఇక్కడ కనిపిస్తాయి.</div>'}
        <h4 style="margin:12px 0 6px;color:#38bdf8;">📋 Your Order Date, Time & Live Status</h4>
        ${myOrdersHtml || '<div style="font-size:0.8rem;color:#94a3b8;">ఇంకా ఆర్డర్లు లేవు.</div>'}
      `;
    }
  }

  if (window.firebase && firebase.database) {
    firebase.database().ref('indiaCatalog').on('value', (s) => {
      if (s.val()) { localStorage.setItem(CATALOG_KEY, JSON.stringify(s.val())); renderPortalBox(); }
    });
    firebase.database().ref('indiaOrders').on('value', (s) => {
      if (s.val()) { localStorage.setItem(ORDERS_KEY, JSON.stringify(s.val())); renderPortalBox(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectIndiaBox);
  else injectIndiaBox();
})();
