// VEGA-DROP Centralized Auth Lock Module (Version 17 - Correct Phone Number ID)
(function (window) {
  'use strict';

  const ENDPOINT = "https://script.google.com/macros/s/AKfycbyww0ixScNRRnPjva__9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";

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
    version: "17.0",
    endpoint: ENDPOINT,

    sendOTP: async function (phone, email, role) {
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      return await callOtpApi({
        action: "send",
        phone: cleanPhone,
        email: cleanEmail,
        role: role || "customer"
      });
    },

    verifyOTP: async function (code, phone, email, role) {
      const cleanOtp = String(code || "").trim();
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      return await callOtpApi({
        action: "verify",
        phone: cleanPhone,
        email: cleanEmail,
        otp: cleanOtp,
        role: role || "customer"
      });
    }
  };

  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = window.VegaAuthLock.sendOTP;
  window.verifyVegaOtp = window.VegaAuthLock.verifyOTP;
})(window);
