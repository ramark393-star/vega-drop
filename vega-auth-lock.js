// VEGA-DROP Centralized Auth & OTP Endpoint (Version 16 - Never Expire Token)
const VEGA_OTP_ENDPOINT = "https://script.google.com/macros/s/AKfycbwwc6ThEFED-3ulXvDRLCbTNo0K14yinKLAEuuBaTncEnZvx1D-TWzC9l0qNLaVpChDXA/exec";
const LOCKED_OTP_ENDPOINT = VEGA_OTP_ENDPOINT;
const APPS_SCRIPT_URL = VEGA_OTP_ENDPOINT;

window.VEGA_AUTH_CONFIG = {
  otpUrl: VEGA_OTP_ENDPOINT,
  version: "16"
};

async function sendVegaOtp(phone, email, role) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const url = `${VEGA_OTP_ENDPOINT}?action=send&phone=${encodeURIComponent(cleanPhone)}&email=${encodeURIComponent(cleanEmail)}&role=${encodeURIComponent(role || "customer")}`;
  const response = await fetch(url);
  return await response.json();
}

async function verifyVegaOtp(phone, email, otp) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanOtp = String(otp || "").trim();
  const url = `${VEGA_OTP_ENDPOINT}?action=verify&phone=${encodeURIComponent(cleanPhone)}&email=${encodeURIComponent(cleanEmail)}&otp=${encodeURIComponent(cleanOtp)}`;
  const response = await fetch(url);
  return await response.json();
}

