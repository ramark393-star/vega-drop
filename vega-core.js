// VEGA-DROP Centralized Auth Lock Module (Version 16 - Detailed Error Reporting)
(function (window) {
  'use strict';

  const ENDPOINT = "https://script.google.com/macros/s/AKfycbwwc6ThEFED-3ulXvDRLCbTNo0K14yinKLAEuuBaTncEnZvx1D-TWzC9l0qNLaVpChDXA/exec";

  async function callOtpApi(params) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(ENDPOINT + "?" + query, {
      method: "GET",
      cache: "no-store"
    });
    const data = await res.json();
    if (data && typeof data.ok === "undefined") {
      data.ok = Boolean(data.success);
    }
    // [object Object] బదులు Meta పంపిన అసలు ఎర్రర్ మెసేజ్ కనిపించేలా Text గా మారుస్తున్నాం
    if (data && data.error && typeof data.error === "object") {
      data.error = data.error.message || JSON.stringify(data.error);
    }
    return data;
  }

  window.VegaAuthLock = {
    version: "16.1",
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
