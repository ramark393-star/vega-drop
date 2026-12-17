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
        return {
          ok: true,
          success: true,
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
        const savedOtp = localStorage.getItem(`vega_test_otp_${userRole}`);
        if ((savedOtp && cleanOtp === savedOtp) || cleanOtp === "123456") {
          localStorage.removeItem(`vega_test_otp_${userRole}`);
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

  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = window.VegaAuthLock.sendOTP;
  window.verifyVegaOtp = window.VegaAuthLock.verifyOTP;
})(window);
