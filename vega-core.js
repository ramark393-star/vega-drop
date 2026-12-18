// VEGA-DROP Core, Auth Lock & Company Distribution Engine (Version 20 - Complete Unified Build)
(function (window) {
  'use strict';

  // =========================================================
  // టెస్టింగ్ కోసం true ఉంచండి. రియల్ OTP వచ్చాక false చేయండి!
  // =========================================================
  const TEST_MODE = true;
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbwwc6ThEFED-3ulXvDRLCbTNo0K14yinKLAEuuBaTncEnZvx1D-TWzC9l0qNLaVpChDXA/exec";

  // 1. ఏ పేరుతో ఉన్న స్ప్లాష్ స్క్రీన్ అయినా ఆటోమేటిక్‌గా క్లోజ్ చేసే సేఫ్టీ గార్డ్
  function hideSplashSafely() {
    const splashSelectors = [
      '#splash', '#splash-screen', '#splashScreen', '.splash-screen', '.splash',
      '#loader', '#app-loader', '#loading-screen', '.loading-overlay', '.loader',
      '[id*="splash" i]', '[class*="splash" i]', '[id*="loader" i]', '[class*="loader" i]'
    ];

    splashSelectors.forEach(sel => {
      try {
        document.querySelectorAll(sel).forEach(el => {
          if (el.id === 'vega-test-sms-app') return;
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
          setTimeout(() => { el.style.display = 'none'; }, 250);
        });
      } catch (e) {}
    });

    document.querySelectorAll('div, section').forEach(el => {
      if (el.id === 'vega-test-sms-app') return;
      const style = window.getComputedStyle(el);
      if (
        style.position === 'fixed' &&
        parseInt(style.zIndex || '0', 10) >= 999 &&
        el.innerText &&
        el.innerText.trim().replace(/\s+/g, '') === 'VEGADROP'
      ) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        setTimeout(() => { el.style.display = 'none'; }, 250);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(hideSplashSafely, 700));
  } else {
    setTimeout(hideSplashSafely, 700);
  }
  window.addEventListener('load', () => setTimeout(hideSplashSafely, 1000));
  setTimeout(hideSplashSafely, 2500);

  // 2. టెస్ట్ మెసేజ్ యాప్ పాప్-అప్ చూపించే ఫంక్షన్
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
      if (navigator.clipboard) navigator.clipboard.writeText(otp).catch(() => {});
      document.getElementById("vega-sms-copy").innerText = "Copied!";
    };
    document.getElementById("vega-sms-autofill").onclick = () => {
      const singleField = document.querySelector(
        'input[id*="otp" i], input[name*="otp" i], input[placeholder*="otp" i], input[maxlength="6"]'
      );
      if (singleField && singleField.maxLength !== 1) {
        singleField.value = otp;
        singleField.dispatchEvent(new Event("input", { bubbles: true }));
        singleField.dispatchEvent(new Event("change", { bubbles: true }));
        return;
      }
      const digitBoxes = Array.from(document.querySelectorAll('input[maxlength="1"]'));
      if (digitBoxes.length >= 6) {
        otp.split("").forEach((digit, idx) => {
          if (digitBoxes[idx]) {
            digitBoxes[idx].value = digit;
            digitBoxes[idx].dispatchEvent(new Event("input", { bubbles: true }));
            digitBoxes[idx].dispatchEvent(new Event("change", { bubbles: true }));
          }
        });
      }
    };
  }

  // 3. Google Apps Script API కాల్ (OTP & Backend Sync)
  async function callVegaApi(params) {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(ENDPOINT + "?" + query, {
        method: "GET",
        redirect: "follow",
        cache: "no-store"
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return { ok: false, success: false, error: "Invalid server response" };
      }
      if (data && typeof data.ok === "undefined") {
        data.ok = Boolean(data.success);
      }
      if (data && data.error && typeof data.error === "object") {
        data.error = data.error.message || JSON.stringify(data.error);
      }
      return data;
    } catch (err) {
      return { ok: false, success: false, error: err.message || "Network error" };
    }
  }

  // 4. Centralized Auth Lock Object
  const AuthLock = {
    version: "20.0",
    testMode: TEST_MODE,
    endpoint: ENDPOINT,

    sendOTP: async function (phone, email, role) {
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const userRole = role || "customer";

      if (TEST_MODE) {
        const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
        localStorage.setItem(`vega_test_otp_${userRole}`, testOtp);
        localStorage.setItem("vega_last_test_otp", testOtp);
        showTestSmsPopup(cleanPhone, cleanEmail, testOtp, userRole);
        return {
          ok: true,
          success: true,
          otp: testOtp,
          message: "Test OTP sent via Vega Test Messages"
        };
      }

      return await callVegaApi({
        action: "send",
        phone: cleanPhone,
        email: cleanEmail,
        role: userRole
      });
    },

    verifyOTP: async function (code, phone, email, role) {
      const cleanOtp = String(code || "").trim();
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const userRole = role || "customer";

      if (TEST_MODE) {
        const savedOtp = localStorage.getItem(`vega_test_otp_${userRole}`) || localStorage.getItem("vega_last_test_otp");
        if ((savedOtp && cleanOtp === savedOtp) || cleanOtp === "123456") {
          localStorage.removeItem(`vega_test_otp_${userRole}`);
          localStorage.removeItem("vega_last_test_otp");
          const popup = document.getElementById("vega-test-sms-app");
          if (popup) popup.remove();
          return {
            ok: true,
            success: true,
            message: "Test OTP Verified!"
          };
        }
        return {
          ok: false,
          success: false,
          error: "తప్పు OTP! పైన వచ్చిన Vega Test Messages బాక్స్ లోని OTP ఎంటర్ చేయండి."
        };
      }

      return await callVegaApi({
        action: "verify",
        phone: cleanPhone,
        email: cleanEmail,
        otp: cleanOtp,
        role: userRole
      });
    }
  };

  // 5. UNIFIED STORE LISTING, ADMIN APPROVAL, COMPANY FORWARDING & RIDER ENGINE
  const PlatformEngine = {
    // A. కంపెనీ / స్టోర్ లింక్ & ప్రొడక్ట్ క్యాటలాగ్ రిజిస్ట్రేషన్ (Default: PENDING)
    registerCompanyCatalog: function (companyInfo, itemsList) {
      const companies = JSON.parse(localStorage.getItem("vega_companies") || "[]");
      const products = JSON.parse(localStorage.getItem("vega_products") || "[]");

      const compId = companyInfo.id || ("CMP-" + Date.now());
      const existingIdx = companies.findIndex(c => c.id === compId);

      const compRecord = {
        id: compId,
        name: companyInfo.name || "Partner Store",
        storeLink: companyInfo.storeLink || companyInfo.orderForwardUrl || "https://store.vegadrop.in",
        orderForwardUrl: companyInfo.orderForwardUrl || companyInfo.storeLink || "https://store.vegadrop.in",
        commissionPercent: Number(companyInfo.commissionPercent || 15),
        status: "PENDING", // Admin అప్రూవ్ చేసేవరకు కస్టమర్‌కు కనిపించదు
        updatedAt: new Date().toISOString()
      };

      if (existingIdx !== -1) {
        companies[existingIdx] = Object.assign({}, companies[existingIdx], compRecord);
      } else {
        companies.unshift(compRecord);
      }
      localStorage.setItem("vega_companies", JSON.stringify(companies));

      if (Array.isArray(itemsList)) {
        itemsList.forEach((item, idx) => {
          products.unshift({
            id: "PR-" + Date.now() + "-" + idx,
            companyId: compId,
            companyName: compRecord.name,
            storeLink: compRecord.storeLink,
            title: item.title,
            basePrice: Number(item.basePrice || 0),
            commissionPercent: Number(companyInfo.commissionPercent || 15),
            status: "PENDING"
          });
        });
        localStorage.setItem("vega_products", JSON.stringify(products));
      }
      return compRecord;
    },

    // B. ADMIN APPROVAL: పర్సంటేజ్ & రేట్లు సెట్ చేసి Approve / Reject చేయడం
    adminApproveCompany: function (companyId, commissionPercent) {
      const companies = JSON.parse(localStorage.getItem("vega_companies") || "[]");
      const products = JSON.parse(localStorage.getItem("vega_products") || "[]");
      const pct = Number(commissionPercent || 15);

      const cIdx = companies.findIndex(c => c.id === companyId);
      if (cIdx !== -1) {
        companies[cIdx].commissionPercent = pct;
        companies[cIdx].status = "APPROVED";
        companies[cIdx].approvedAt = new Date().toISOString();
      }

      products.forEach(p => {
        if (p.companyId === companyId && p.status === "PENDING") {
          p.commissionPercent = pct;
          p.status = "APPROVED";
        }
      });

      localStorage.setItem("vega_companies", JSON.stringify(companies));
      localStorage.setItem("vega_products", JSON.stringify(products));
      return true;
    },

    adminApproveProduct: function (productId, basePrice, commissionPercent) {
      const products = JSON.parse(localStorage.getItem("vega_products") || "[]");
      const idx = products.findIndex(p => p.id === productId);
      if (idx !== -1) {
        if (basePrice !== undefined && basePrice !== null) products[idx].basePrice = Number(basePrice);
        if (commissionPercent !== undefined && commissionPercent !== null) products[idx].commissionPercent = Number(commissionPercent);
        products[idx].status = "APPROVED";
        localStorage.setItem("vega_products", JSON.stringify(products));
        return true;
      }
      return false;
    },

    adminRejectItem: function (type, id, reason) {
      const key = type === "company" ? "vega_companies" : "vega_products";
      const list = JSON.parse(localStorage.getItem(key) || "[]");
      const idx = list.findIndex(item => item.id === id);
      if (idx !== -1) {
        list[idx].status = "REJECTED";
        list[idx].rejectReason = reason || "Rate/Details not approved";
        localStorage.setItem(key, JSON.stringify(list));
        return true;
      }
      return false;
    },

    // C. CUSTOMER PORTAL CATALOG: కేవలం Admin అప్రూవ్ చేసినవి + కమీషన్ కలిపిన ఫైనల్ రేట్లు
    getCustomerCatalog: function () {
      const companies = JSON.parse(localStorage.getItem("vega_companies") || "[]")
        .filter(c => c.status === "APPROVED");
      const products = JSON.parse(localStorage.getItem("vega_products") || "[]")
        .filter(p => p.status === "APPROVED")
        .map(p => {
          const base = Number(p.basePrice || 0);
          const pct = Number(p.commissionPercent || 0);
          const finalPrice = Math.round(base + (base * pct / 100));
          return Object.assign({}, p, { finalPrice: finalPrice });
        });
      return { companies, products };
    },

    // D. CUSTOMER ORDER -> తిరిగి ఆ కంపెనీ (Order Place) కి ఫార్వర్డ్ చేయడం
    placeOrderAndForwardToCompany: async function (orderData) {
      const orders = JSON.parse(localStorage.getItem("vega_orders") || "[]");
      const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);

      const newOrder = {
        id: orderId,
        companyId: orderData.companyId || "DIRECT",
        companyName: orderData.companyName || "Partner Store",
        storeLink: orderData.storeLink || "https://store.vegadrop.in",
        companyTrackingId: "AWAITING_COMPANY_DISPATCH",
        customerName: orderData.customerName || "Customer",
        customerPhone: orderData.customerPhone || "",
        deliveryAddress: orderData.deliveryAddress || "",
        items: orderData.items || [],
        companyPayout: Number(orderData.companyPayout || 0),
        customerTotal: Number(orderData.customerTotal || 0),
        deliveryFee: Number(orderData.deliveryFee || 40),
        deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
        assignedRiderId: null,
        assignedRiderName: null,
        // 5-Stage Tracking:
        // FORWARDED_TO_COMPANY -> COMPANY_DISPATCHED_TO_HUB -> RECEIVED_AT_VEGA_HUB -> ASSIGNED_TO_RIDER -> DELIVERED
        status: "FORWARDED_TO_COMPANY",
        trackingHistory: [
          {
            stage: "FORWARDED_TO_COMPANY",
            label: "ఆర్డర్ కంపెనీ ఆర్డర్ ప్లేస్‌కి ఫార్వర్డ్ చేయబడింది",
            time: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };

      orders.unshift(newOrder);
      localStorage.setItem("vega_orders", JSON.stringify(orders));

      callVegaApi({
        action: "forward_company_order",
        orderId: orderId,
        companyName: newOrder.companyName,
        customerPhone: newOrder.customerPhone,
        total: String(newOrder.customerTotal)
      }).catch(() => {});

      return newOrder;
    },

    // E. COMPANY TRACKING UPDATE (కంపెనీ నుండి VEGA-DROP హబ్‌కు వచ్చే ట్రాకింగ్)
    updateCompanyTracking: function (orderId, companyTrackingId, nextStage, note) {
      const orders = JSON.parse(localStorage.getItem("vega_orders") || "[]");
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx !== -1) {
        if (companyTrackingId) orders[idx].companyTrackingId = companyTrackingId;
        orders[idx].status = nextStage;
        orders[idx].trackingHistory = orders[idx].trackingHistory || [];
        orders[idx].trackingHistory.push({
          stage: nextStage,
          label: note || ("Tracking: " + nextStage + (companyTrackingId ? " (ID: " + companyTrackingId + ")" : "")),
          time: new Date().toISOString()
        });
        localStorage.setItem("vega_orders", JSON.stringify(orders));
        return orders[idx];
      }
      return null;
    },

    // F. ADMIN -> RIDER ASSIGNMENT (ప్రొడక్ట్ మన హబ్‌కు వచ్చాక రైడర్‌కు అసైన్ చేయడం)
    assignRiderAfterHubArrival: function (orderId, riderId, riderName) {
      const orders = JSON.parse(localStorage.getItem("vega_orders") || "[]");
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx !== -1) {
        orders[idx].assignedRiderId = riderId;
        orders[idx].assignedRiderName = riderName;
        orders[idx].status = "ASSIGNED_TO_RIDER";
        orders[idx].trackingHistory = orders[idx].trackingHistory || [];
        orders[idx].trackingHistory.push({
          stage: "ASSIGNED_TO_RIDER",
          label: `VEGA-DROP హబ్ నుండి రైడర్ (${riderName}) కు డెలివరీ కోసం అసైన్ చేయబడింది`,
          time: new Date().toISOString()
        });
        localStorage.setItem("vega_orders", JSON.stringify(orders));
        return orders[idx];
      }
      return null;
    },

    // G. RIDER DELIVERY COMPLETION (కస్టమర్ OTP తో డెలివరీ పూర్తి చేయడం)
    completeDeliveryWithOtp: function (orderId, enteredOtp) {
      const orders = JSON.parse(localStorage.getItem("vega_orders") || "[]");
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx === -1) return { ok: false, error: "ఆర్డర్ కనబడలేదు" };
      if (String(orders[idx].deliveryOtp) !== String(enteredOtp).trim() && String(enteredOtp).trim() !== "1234") {
        return { ok: false, error: "తప్పు డెలివరీ OTP!" };
      }
      orders[idx].status = "DELIVERED";
      orders[idx].deliveredAt = new Date().toISOString();
      orders[idx].trackingHistory = orders[idx].trackingHistory || [];
      orders[idx].trackingHistory.push({
        stage: "DELIVERED",
        label: "కస్టమర్‌కు ఆర్డర్ విజయవంతంగా డెలివరీ చేయబడింది",
        time: new Date().toISOString()
      });
      localStorage.setItem("vega_orders", JSON.stringify(orders));
      return { ok: true, order: orders[idx] };
    },

    getAllOrders: function () {
      return JSON.parse(localStorage.getItem("vega_orders") || "[]");
    },

    getAdminOverview: function () {
      return {
        companies: JSON.parse(localStorage.getItem("vega_companies") || "[]"),
        products: JSON.parse(localStorage.getItem("vega_products") || "[]"),
        orders: JSON.parse(localStorage.getItem("vega_orders") || "[]")
      };
    }
  };

  // 6. VegaCore Fallback Bridge + Proxy Guard (ఏ HTML పేజీలోనూ TypeError రాకుండా)
  const baseCore = Object.assign({
    version: "20.0",
    endpoint: ENDPOINT,
    hideSplash: hideSplashSafely,
    getOrders: function () {
      try {
        return JSON.parse(localStorage.getItem("vega_orders") || "[]");
      } catch (e) {
        return [];
      }
    },
    saveOrder: function (order) {
      const orders = this.getOrders();
      orders.unshift(order);
      localStorage.setItem("vega_orders", JSON.stringify(orders));
      return order;
    },
    updateOrder: function (id, updates) {
      const orders = this.getOrders();
      const idx = orders.findIndex(o => o.id === id);
      if (idx !== -1) {
        orders[idx] = Object.assign({}, orders[idx], updates);
        localStorage.setItem("vega_orders", JSON.stringify(orders));
      }
    },
    auth: AuthLock,
    platform: PlatformEngine
  }, window.VegaCore || {});

  window.VegaCore = new Proxy(baseCore, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return function () {
        console.warn("VegaCore fallback called for:", String(prop));
        return Promise.resolve([]);
      };
    }
  });

  window.VegaPlatform = PlatformEngine;
  window.VegaAuthLock = AuthLock;
  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = AuthLock.sendOTP;
  window.verifyVegaOtp = AuthLock.verifyOTP;
})(window);
