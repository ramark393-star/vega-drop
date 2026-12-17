// VEGA-DROP Centralized Auth Lock Module (Version 16 - Never Expire Token)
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
    // customer.html 'res.ok' కోసం చూస్తుంది కాబట్టి 'ok' మరియు 'success' రెండూ ఉండేలా చూస్తున్నాం
    if (data && typeof data.ok === "undefined") {
      data.ok = Boolean(data.success);
    }
    return data;
  }

  window.VegaAuthLock = {
    version: "16.0",
    endpoint: ENDPOINT,

    // customer.html పిలిచే విధానం: sendOTP(phone, email, role)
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

    // customer.html పిలిచే విధానం: verifyOTP(code, phone, email, role)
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

  // ఇతర పోర్టల్స్ కోసం Aliases
  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.sendVegaOtp = window.VegaAuthLock.sendOTP;
  window.verifyVegaOtp = window.VegaAuthLock.verifyOTP;
})(window);
