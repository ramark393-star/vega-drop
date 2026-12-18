// vega-core.js — VegaDrop 3-App Pilot Core (vegadrop.in)
// Rules: Verify-only terminology, CMP-... auto-serial chain, 1-ID Hard Lock, 3-OTP/day cap.

export const VEGA_CONFIG = {
  brand: "VegaDrop",
  domain: "vegadrop.in",
  pilotZones: ["Vijayawada", "Kanuru", "Gudavalli"],
  paymentStatus: "COMING_SOON", // Personal UPI details kept private; gateway pending
  otpDailyLimit: 3,
  otpCooldownSec: 60,
  // Replace with your Firebase Realtime Database config when ready
  firebase: {
    apiKey: "",
    authDomain: "",
    databaseURL: "",
    projectId: "",
    storageBucket: "",
    appId: ""
  },
  defaults: {
    commissionPct: 12,
    payrollReservePct: 5,
    maintenanceReservePct: 3,
    promoCapPct: 5
  }
};

const STORAGE_KEY = "vegadrop_pilot_state_v1";
const SESSION_KEY = "vegadrop_pilot_session_v1";

function createInitialState() {
  return {
    policies: { ...VEGA_CONFIG.defaults },
    users: {}, // key: normalizedId -> { id, role, name, phone, status: 'ACTIVE'|'WARNING'|'BLOCKED'|'BANNED', pin2faHash }
    catalog: [], // { id, shopId, title, category, price, sealPhoto, verifyStatus: 'PENDING_VERIFY'|'VERIFIED'|'QUARANTINE', updatedAt }
    quarantineQueue: [], // External website bridge items before Verify
    orders: [], // { id, zone, service, shopId, customerId, amount, otpPin, deliveryVerifyStatus, verifyStatus, createdAt }
    complaints: {}, // key: CMP-... -> { serial, createdByRole, createdById, zone, orderId, status: 'OPEN'|'PENDING_VERIFY'|'VERIFIED', entries: [] }
    ledger: [], // { id, orderId, gross, commission, payrollReserve, maintenanceReserve, netShop, payoutVerifyStatus, createdAt }
    auditLog: [] // { id, actorRole, actorId, action, refId, at }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      saveState(init);
      return init;
    }
    return { ...createInitialState(), ...JSON.parse(raw) };
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("vega:state-updated", { detail: state }));
}

export function appendAudit(state, actorRole, actorId, action, refId = "") {
  state.auditLog.unshift({
    id: "AUD-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    actorRole,
    actorId,
    action,
    refId,
    at: new Date().toISOString()
  });
}

// 1-Person = 1-ID Hard Lock
export function registerHardLockUser({ phone, role, name, password, pin2fa = "" }) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  if (cleanPhone.length !== 10) {
    return { ok: false, error: "10-digit mobile number required." };
  }
  const state = loadState();
  const existing = state.users[cleanPhone];
  if (existing && existing.role !== role) {
    return {
      ok: false,
      error: `1-ID Hard Lock: This number is already locked to ${existing.role}.`
    };
  }
  if (existing && ["BLOCKED", "BANNED"].includes(existing.status)) {
    return { ok: false, error: `Account status: ${existing.status}.` };
  }
  const user = existing || {
    id: "USR-" + cleanPhone,
    phone: cleanPhone,
    role,
    name: (name || "Pilot User").trim(),
    passwordHash: btoa(password || "vega123"),
    pin2faHash: pin2fa ? btoa(pin2fa) : "",
    status: "ACTIVE",
    otpLog: [],
    createdAt: new Date().toISOString()
  };
  if (name) user.name = name.trim();
  if (password) user.passwordHash = btoa(password);
  if (pin2fa) user.pin2faHash = btoa(pin2fa);

  state.users[cleanPhone] = user;
  appendAudit(state, role, user.id, "HARD_LOCK_REGISTER_VERIFY", user.id);
  saveState(state);
  return { ok: true, user };
}

// WhatsApp OTP request (max 3/day + cooldown)
export function requestOtp(phone) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const state = loadState();
  const user = state.users[cleanPhone];
  if (!user) return { ok: false, error: "Register ID first." };

  const today = new Date().toISOString().slice(0, 10);
  const todayOtps = (user.otpLog || []).filter((t) => t.startsWith(today));
  if (todayOtps.length >= VEGA_CONFIG.otpDailyLimit) {
    return { ok: false, error: "Daily OTP limit (3/day) reached. Use Username/Password fallback." };
  }

  const lastTs = user.lastOtpAt ? new Date(user.lastOtpAt).getTime() : 0;
  const elapsedSec = Math.floor((Date.now() - lastTs) / 1000);
  if (lastTs && elapsedSec < VEGA_CONFIG.otpCooldownSec) {
    return {
      ok: false,
      error: `Wait ${VEGA_CONFIG.otpCooldownSec - elapsedSec}s before next OTP.`
    };
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  user.lastOtpAt = new Date().toISOString();
  user.pendingOtp = code;
  user.otpLog = [...(user.otpLog || []), user.lastOtpAt];
  saveState(state);
  return { ok: true, demoOtp: code, remainingToday: VEGA_CONFIG.otpDailyLimit - todayOtps.length - 1 };
}

export function loginSession({ phone, password, otpCode, role }) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const state = loadState();
  const user = state.users[cleanPhone];
  if (!user) return { ok: false, error: "User not found." };
  if (role && user.role !== role) return { ok: false, error: "Role mismatch under 1-ID Lock." };
  if (user.status === "BANNED") return { ok: false, error: "Account BANNED." };

  const otpValid = otpCode && user.pendingOtp && otpCode === user.pendingOtp;
  const passValid = password && btoa(password) === user.passwordHash;
  if (!otpValid && !passValid) {
    return { ok: false, error: "Invalid OTP or Password." };
  }

  user.pendingOtp = "";
  const session = {
    phone: cleanPhone,
    userId: user.id,
    role: user.role,
    name: user.name,
    status: user.status,
    loginAt: new Date().toISOString()
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  appendAudit(state, user.role, user.id, "SESSION_LOGIN", user.id);
  saveState(state);
  return { ok: true, session };
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export function logoutSession() {
  localStorage.removeItem(SESSION_KEY);
}

// Auto-Serial Complaint Engine (CMP-YYYYMMDD-XXXX)
export function generateComplaintSerial() {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `CMP-${d}-${rand}`;
}

export function createOrAppendComplaint({ serial, actorRole, actorId, zone, orderId = "", note, photoName = "" }) {
  const state = loadState();
  const key = serial && state.complaints[serial] ? serial : generateComplaintSerial();
  if (!state.complaints[key]) {
    state.complaints[key] = {
      serial: key,
      zone: zone || "Vijayawada",
      orderId,
      verifyStatus: "PENDING_VERIFY",
      createdAt: new Date().toISOString(),
      entries: []
    };
  }
  state.complaints[key].entries.push({
    actorRole,
    actorId,
    note: String(note || "").trim(),
    photoName: photoName || "",
    at: new Date().toISOString()
  });
  appendAudit(state, actorRole, actorId, "COMPLAINT_CHAIN_APPEND", key);
  saveState(state);
  return state.complaints[key];
}

// Server-side style ledger & reserve pool calculation (hidden in Customer UI)
export function computeSettlement(amount, policies = VEGA_CONFIG.defaults) {
  const gross = Number(amount) || 0;
  const commission = +(gross * (policies.commissionPct / 100)).toFixed(2);
  const payrollReserve = +(gross * (policies.payrollReservePct / 100)).toFixed(2);
  const maintenanceReserve = +(gross * (policies.maintenanceReservePct / 100)).toFixed(2);
  const promoCap = +(gross * (policies.promoCapPct / 100)).toFixed(2);
  const netShop = +(gross - commission - payrollReserve - maintenanceReserve).toFixed(2);
  return { gross, commission, payrollReserve, maintenanceReserve, promoCap, netShop };
}
