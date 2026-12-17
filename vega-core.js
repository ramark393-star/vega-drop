// VEGA-DROP Core & Centralized Auth Lock Module (Version 19 - Complete Fix)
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
          // టెస్ట్ SMS పాప్-అప్‌ను పొరపాటున హైడ్ చేయకుండా జాగ్రత్త
          if (el.id === 'vega-test-sms-app') return;
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
          setTimeout(() => { el.style.display = 'none'; }, 250);
        });
      } catch (e) {}
    });

    // ఒకవేళ స్ప్లాష్ స్క్రీన్‌కు ID/Class లేకుండా full-screen fixed overlay గా ఉంటే దాన్ని కూడా క్లోజ్ చేస్తుంది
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
  // ఎక్స్‌ట్రా సేఫ్టీ: 2.5 సెకన్ల తర్వాత కచ్చితంగా స్ప్లాష్ క్లోజ్ అవుతుంది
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

  // 3. Google Apps Script OTP API కాల్
  async function callOtpApi(params) {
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
    version: "19.0",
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

      return await callOtpApi({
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

      return await callOtpApi({
        action: "verify",
        phone: cleanPhone,
        email: cleanEmail,
        otp: cleanOtp,
        role: userRole
      });
    }
  };

  // 5. VegaCore Fallback Bridge + Proxy Guard (ఏ HTML పేజీలోనూ TypeError రాకుండా)
  const baseCore = Object.assign({
    version: "19.0",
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
    auth: AuthLock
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

  window.VegaAuthLock = AuthLock;
  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = AuthLock.sendOTP;
  window.verifyVegaOtp = AuthLock.verifyOTP;
})(window);
