// vega-core.js — VegaDrop Cross-Portal Synced Core (vegadrop.in)
// Rules: Verify-only terminology, CMP-... auto-serial chain, 1-ID Hard Lock, 3-OTP/day cap, Firebase Sync.

export const VEGA_CONFIG = {
  brand: "VegaDrop",
  domain: "vegadrop.in",
  pilotZones: ["Vijayawada", "Kanuru", "Gudavalli"],
  paymentStatus: "COMING_SOON",
  otpDailyLimit: 3,
  otpCooldownSec: 60,
  firebase: {
    databaseURL: "https://vega-drop-e5448-default-rtdb.firebaseio.com",
    projectId: "vega-drop-e5448"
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
    users: {}, // key: normalizedId -> { id, role, name, phone, status: 'ACTIVE'|'PENDING_VERIFY'|'WARNING'|'BLOCKED'|'BANNED', verified: true|false, kyc: {}, gps: {} }
    partnerRequests: [],
    riderRequests: [],
    partners: {},
    riders: {},
    commissionPct: 10,
    markupPct: 0,
    catalog: [],
    quarantineQueue: [],
    orders: [],
    complaints: {},
    ledger: [],
    auditLog: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return { ...createInitialState(), ...JSON.parse(raw) };
  } catch {
    return createInitialState();
  }
}

// Cloud Sync: Pull latest state from Firebase Realtime Database on page load
export async function syncFromCloud() {
  if (!VEGA_CONFIG.firebase.databaseURL) return loadState();
  try {
    const res = await fetch(`${VEGA_CONFIG.firebase.databaseURL}/pilotState.json`);
    if (!res.ok) return loadState();
    const cloudData = await res.json();
    if (cloudData && typeof cloudData === "object") {
      const merged = { ...createInitialState(), ...cloudData };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent("vega:state-updated", { detail: merged }));
      return merged;
    }
  } catch (err) {
    console.warn("Cloud sync fallback to local:", err);
  }
  return loadState();
}

// Save locally AND push to Firebase Realtime Database so all browsers/portals stay synced
export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("vega:state-updated", { detail: state }));

  if (VEGA_CONFIG.firebase.databaseURL) {
    fetch(`${VEGA_CONFIG.firebase.databaseURL}/pilotState.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state)
    }).catch((err) => console.warn("Cloud push error:", err));
  }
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
export function registerHardLockUser({ phone, role, name, username = "", password, pin2fa = "", kyc = null, gps = null }) {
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
    id: (role === "SHOP" ? "PRT-" : "USR-") + cleanPhone,
    phone: cleanPhone,
    role,
    name: (name || "Pilot User").trim(),
    username: (username || cleanPhone).trim().toLowerCase(),
    passwordHash: btoa(password || "vega123"),
    pin2faHash: pin2fa ? btoa(pin2fa) : "",
    status: "ACTIVE",
    verified: false,
    kyc: kyc || {},
    gps: gps || null,
    otpLog: [],
    createdAt: new Date().toISOString()
  };

  if (name) user.name = name.trim();
  if (username) user.username = username.trim().toLowerCase();
  if (password) user.passwordHash = btoa(password);
  if (pin2fa) user.pin2faHash = btoa(pin2fa);
  if (kyc) user.kyc = { ...(user.kyc || {}), ...kyc };
  if (gps) user.gps = gps;

  state.users[cleanPhone] = user;
  appendAudit(state, role, user.id, "HARD_LOCK_REGISTER_VERIFY", user.id);
  saveState(state);
  return { ok: true, user };
}

// Verify Partner/User from Admin Portal (neutral verify-only status)
export function setUserVerifyStatus(phone, verified = true) {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const state = loadState();
  const user = state.users[cleanPhone];
  if (!user) return { ok: false, error: "ID not found." };
  user.verified = Boolean(verified);
  user.status = verified ? "ACTIVE" : "PENDING_VERIFY";
  appendAudit(state, "ADMIN", "ADMIN-ROOT", verified ? "ID_VERIFIED" : "ID_UNVERIFIED", user.id);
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

export async function loginSession({ phone, username, password, otpCode, role }) {
  await syncFromCloud(); // Always check cloud before login
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const state = loadState();
  const user = state.users[cleanPhone];
  if (!user) return { ok: false, error: "ID not registered yet. Complete registration first." };
  if (role && user.role !== role) return { ok: false, error: "Role mismatch under 1-ID Lock." };
  if (user.status === "BANNED") return { ok: false, error: "Account BANNED." };
  if (username && user.username && username.trim().toLowerCase() !== user.username) {
    return { ok: false, error: "Username mismatch." };
  }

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
    username: user.username,
    verified: Boolean(user.verified),
    status: user.status,
    loginAt: new Date().toISOString()
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  appendAudit(state, user.role, user.id, "SESSION_LOGIN", user.id);
  saveState(state);
  return { ok: true, session, user };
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
