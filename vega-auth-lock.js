// VEGA-DROP Universal Auth & OTP Module (Version 16 - Never Expire Token)
(function (window) {
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbwwc6ThEFED-3ulXvDRLCbTNo0K14yinKLAEuuBaTncEnZvx1D-TWzC9l0qNLaVpChDXA/exec";

  window.VEGA_OTP_ENDPOINT = ENDPOINT;
  window.LOCKED_OTP_ENDPOINT = ENDPOINT;
  window.APPS_SCRIPT_URL = ENDPOINT;
  window.VEGA_AUTH_CONFIG = { otpUrl: ENDPOINT, endpoint: ENDPOINT, version: "16", ready: true };

  async function requestApi(params) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${ENDPOINT}?${query}`);
    return await res.json();
  }

  async function sendOtp(phoneOrObj, email, role) {
    let phone = phoneOrObj;
    if (typeof phoneOrObj === "object" && phoneOrObj !== null) {
      phone = phoneOrObj.phone || phoneOrObj.mobile || "";
      email = phoneOrObj.email || email || "";
      role = phoneOrObj.role || role || "customer";
    }
    const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
    const cleanEmail = String(email || "").trim().toLowerCase();
    return await requestApi({
      action: "send",
      phone: cleanPhone,
      email: cleanEmail,
      role: role || "customer"
    });
  }

  async function verifyOtp(phoneOrObj, email, otp) {
    let phone = phoneOrObj;
    if (typeof phoneOrObj === "object" && phoneOrObj !== null) {
      phone = phoneOrObj.phone || phoneOrObj.mobile || "";
      email = phoneOrObj.email || email || "";
      otp = phoneOrObj.otp || phoneOrObj.code || otp || "";
    }
    const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
    const cleanEmail = String(email || "").trim().toLowerCase();
    return await requestApi({
      action: "verify",
      phone: cleanPhone,
      email: cleanEmail,
      otp: String(otp || "").trim()
    });
  }

  // పోర్టల్స్ ఏ పేరుతో పిలిచినా పనిచేసేలా అన్ని Aliases
  window.sendVegaOtp = sendOtp;
  window.verifyVegaOtp = verifyOtp;
  window.sendOTP = sendOtp;
  window.verifyOTP = verifyOtp;
  window.VegaAuth = { sendOtp, verifyOtp, endpoint: ENDPOINT, ready: true };
  window.VegaAuthLock = { sendOtp, verifyOtp, init: () => true, endpoint: ENDPOINT, ready: true };
  window.AuthLock = window.VegaAuthLock;

  document.dispatchEvent(new Event("vega-auth-ready"));
})(window);
