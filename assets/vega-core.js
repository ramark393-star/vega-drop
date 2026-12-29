(function (global) {
  "use strict";

  var RTDB_ROOT = ((typeof window !== 'undefined' && ((window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || window.FIREBASE_RTDB_URL)) || 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  var RTDB_BASE = RTDB_ROOT + "/pilotState";
  var RTDB_URL = RTDB_BASE + ".json";
  var VEGA_OTP_API = "https://" + "script.google." + "com/macros/s/AKfycbywwOixScNRRnPjva_9z4wv66Liv7u4Lsv2NILdXMf1RXHE3NwAyib6Us46DNrJwRrqg/exec";
  var STORAGE_KEY = "vega_drop_pilot_state_v1";
  var SCHEMA_KEY = "vega_drop_schema_ver";
  var VEGA_SCHEMA_VERSION = "2026.21";
  var SESSION_PREFIX = "vega_active_session_";

  var PORTAL_ROLES = ["customer", "rider", "shop", "support", "support-admin", "fleet", "admin"];
  var RIDER_SERVICES = ["BIKE", "PARCEL", "FOOD", "GROCERY", "DELIVERY"];
  var LOCKED_STAGES = ["PACKED", "PICKED_UP", "WAITING", "DROPPING", "DELIVERED"];

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtINR(val) {
    var num = Number(val) || 0;
    return "Rs. " + num.toFixed(2);
  }

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function monthKey() {
    return new Date().toISOString().slice(0, 7);
  }

  function cleanMobile(m) {
    var digits = String(m || "").replace(/\D/g, "");
    if (digits.length > 10 && digits.slice(0, 2) === "91") {
      digits = digits.slice(2);
    }
    return digits.slice(-10);
  }

  function makeVegaId(prefix) {
    var p = (prefix || "VG").toUpperCase();
    var ts = Date.now().toString(36).toUpperCase().slice(-5);
    var rnd = Math.floor(1000 + Math.random() * 9000);
    return p + "-" + ts + rnd;
  }

  function makeOtp4() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function hashIdentifier(val) {
    var s = String(val || "").trim().toUpperCase();
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
    }
    return "H" + (h >>> 0).toString(16).toUpperCase();
  }

  function defaultState() {
    return {
      schemaVersion: VEGA_SCHEMA_VERSION,
      companyConfig: {
        supportEmail: "support@vegadrop.in",
        companyName: "Maddineni Technologies",
        address: "Prasadampadu, Andhra Pradesh, India",
        udyam: "UDYAM-AP-20-0124693"
      },
      adminAllowlist: {},
      adminControls: {
        riderSelfie: {
          enabled: false,
          mode: "duty_on",
          intervalHours: 4
        },
        offerBanners: [],
        manualPromos: {}
      },
      users: {},
      riders: {},
      shops: {},
      orders: {},
      orderTelemetry: {},
      wallets: {},
      tickets: {},
      cancellationReports: [],
      companyLedger: [],
      ledgerBatches: {},
      otpRecords: {},
      otpLimits: {}
    };
  }

  function normalizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== "object") return base;
    var out = Object.assign({}, base, raw);
    out.companyConfig = Object.assign({}, base.companyConfig, raw.companyConfig || {});
    out.adminAllowlist = raw.adminAllowlist || {};
    out.adminControls = Object.assign({}, base.adminControls, raw.adminControls || {});
    out.adminControls.riderSelfie = Object.assign(
      {},
      base.adminControls.riderSelfie,
      (raw.adminControls && raw.adminControls.riderSelfie) || {}
    );
    out.users = raw.users || {};
    out.riders = raw.riders || {};
    out.shops = raw.shops || {};
    out.orders = raw.orders || {};
    out.orderTelemetry = raw.orderTelemetry || {};
    out.wallets = raw.wallets || {};
    out.tickets = raw.tickets || {};
    out.cancellationReports = Array.isArray(raw.cancellationReports) ? raw.cancellationReports : [];
    out.companyLedger = Array.isArray(raw.companyLedger) ? raw.companyLedger : [];
    out.ledgerBatches = raw.ledgerBatches || {};
    out.otpRecords = raw.otpRecords || {};
    out.otpLimits = raw.otpLimits || {};
    return out;
  }

  function getState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(nextState, syncRemote) {
    var norm = normalizeState(nextState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
      localStorage.setItem(SCHEMA_KEY, VEGA_SCHEMA_VERSION);
    } catch (e) {}
    if (syncRemote !== false && typeof fetch === "function") {
      fetch(RTDB_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(norm)
      }).catch(function () {});
    }
    return norm;
  }

  function updateState(mutator, syncRemote) {
    var current = getState();
    var updated = mutator(current) || current;
    return saveState(updated, syncRemote);
  }

  function pullFromRtdb() {
    if (typeof fetch !== "function") return Promise.resolve(getState());
    return fetch(RTDB_URL + "?_t=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("RTDB read failed");
        return res.json();
      })
      .then(function (data) {
        if (data && typeof data === "object") {
          var norm = normalizeState(data);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
          } catch (e) {}
          return norm;
        }
        return getState();
      })
      .catch(function () {
        return getState();
      });
  }

  function startLiveSync(onUpdate, intervalMs) {
    var ms = Math.max(4000, Number(intervalMs) || 8000);
    pullFromRtdb().then(function (st) {
      if (typeof onUpdate === "function") onUpdate(st);
    });
    var timer = setInterval(function () {
      pullFromRtdb().then(function (st) {
        if (typeof onUpdate === "function") onUpdate(st);
      });
    }, ms);
    return function stopSync() {
      clearInterval(timer);
    };
  }

  function getSession(role) {
    try {
      var raw = localStorage.getItem(SESSION_PREFIX + String(role || "customer"));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(role, sessionObj) {
    try {
      localStorage.setItem(SESSION_PREFIX + String(role || "customer"), JSON.stringify(sessionObj || {}));
    } catch (e) {}
  }

  function clearSession(role) {
    try {
      localStorage.removeItem(SESSION_PREFIX + String(role || "customer"));
    } catch (e) {}
  }

  /* 1. Unified Brand Header & 2. Company-Favourable Legal Footer */
  function renderBrandHeader(opts) {
    var o = opts || {};
    var role = o.role || "portal";
    var session = getSession(role);
    var actions = "";
    actions += '<span class="vega-role-pill">' + esc(role) + "</span>";
    actions += '<button type="button" class="vega-btn vega-btn-ghost" data-vega-help="1">Help</button>';
    if (session) {
      actions += '<button type="button" class="vega-btn vega-btn-ghost" data-vega-logout="1">Logout</button>';
    }
    return [
      '<header class="vega-brand-header">',
      '  <div class="vega-brand-banner">',
      '    <div class="vega-brand-title-wrap">',
      '      <span class="vega-brand-logo-mark">V</span>',
      '      <h1 class="vega-brand-title">&#3125;&#3143;&#3095;&#3134; &#3105;&#3149;&#3120;&#3134;&#3114;&#3149; &middot; Vega Drop</h1>',
      "    </div>",
      '    <div class="vega-topbar-actions">' + actions + "</div>",
      "  </div>",
      '  <div class="vega-marquee-wrap" aria-label="Maddineni Technologies">',
      '    <div class="vega-marquee-track">',
      '      <span class="vega-marquee-item">&#3118;&#3110;&#3149;&#3110;&#3135;&#3112;&#3143;&#3112;&#3135; &#3103;&#3142;&#3093;&#3149;&#3112;&#3134;&#3122;&#3100;&#3136;&#3128;&#3149; &middot; Maddineni Technologies</span>',
      '      <span class="vega-marquee-item">&#3118;&#3110;&#3149;&#3110;&#3135;&#3112;&#3143;&#3112;&#3135; &#3103;&#3142;&#3093;&#3149;&#3112;&#3134;&#3122;&#3100;&#3136;&#3128;&#3149; &middot; Maddineni Technologies</span>',
      "    </div>",
      "  </div>",
      "</header>"
    ].join("\n");
  }

  function renderLegalFooter() {
    var st = getState();
    var cfg = st.companyConfig || {};
    var supportEmail = cfg.supportEmail || "support@vegadrop.in";
    return [
      '<footer class="vega-legal-footer">',
      '  <div class="vega-legal-inner">',
      '    <div class="vega-legal-grid">',
      "      <div>",
      "        <h4>Maddineni Technologies &middot; Vega Drop</h4>",
      "        <div>Registered Office: Prasadampadu, Andhra Pradesh, India</div>",
      "        <div>Udyam Registration: UDYAM-AP-20-0124693</div>",
      '        <div>Support Mail: <a href="mailto:' + esc(supportEmail) + '" style="color:#99f6e4;">' + esc(supportEmail) + "</a></div>",
      "      </div>",
      "      <div>",
      "        <h4>Jurisdiction &amp; Live Tracking Consent</h4>",
      "        <div>Governed exclusively by the laws of India under the exclusive jurisdiction of courts in Vijayawada, Andhra Pradesh.</div>",
      "        <div>By accessing this portal, all users, riders, shops, and fleet partners consent to live GPS telemetry, timestamped activity logging, and audit verification.</div>",
      "      </div>",
      "      <div>",
      "        <h4>Compliance &amp; Violation Terms</h4>",
      "        <div>Strict zero-tolerance policy for duplicate/fake KYC, order tampering, or COD misappropriation. Maddineni Technologies reserves the right to suspend accounts, withhold settlements, and recover losses under applicable Indian law.</div>",
      "      </div>",
      "    </div>",
      '    <div class="vega-legal-bottom">',
      "      <span>&copy; " + new Date().getFullYear() + " Maddineni Technologies. All rights reserved.</span>",
      "      <span>Email-only partner &amp; customer support</span>",
      "    </div>",
      "  </div>",
      "</footer>"
    ].join("\n");
  }

  function mountChrome(opts) {
    var o = opts || {};
    var role = o.role || "customer";
    var headerHost = o.headerEl || document.getElementById("vegaHeaderHost");
    if (!headerHost) {
      headerHost = document.createElement("div");
      headerHost.id = "vegaHeaderHost";
      document.body.insertBefore(headerHost, document.body.firstChild);
    }
    headerHost.innerHTML = renderBrandHeader({ role: role });

    var footerHost = o.footerEl || document.getElementById("vegaFooterHost");
    if (!footerHost) {
      footerHost = document.createElement("div");
      footerHost.id = "vegaFooterHost";
      document.body.appendChild(footerHost);
    }
    footerHost.innerHTML = renderLegalFooter();

    var helpBtn = headerHost.querySelector("[data-vega-help]");
    if (helpBtn) {
      helpBtn.addEventListener("click", function () {
        openHelpPopup(role);
      });
    }
    var logoutBtn = headerHost.querySelector("[data-vega-logout]");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        clearSession(role);
        if (typeof o.onLogout === "function") {
          o.onLogout();
        } else {
          window.location.reload();
        }
      });
    }
    if (role !== "admin") {
      initChatWidget(role);
    }
  }

  /* 3. Auth Gate, 24h Reusable OTP (max 2/day), Admin Direct Entry, Help LGN-... */
  function lookupUserByMobile(role, mobile) {
    var m = cleanMobile(mobile);
    var st = getState();
    var users = st.users || {};
    var keys = Object.keys(users);
    for (var i = 0; i < keys.length; i++) {
      var u = users[keys[i]];
      if (u && cleanMobile(u.mobile) === m && (!role || u.role === role)) {
        return { exists: true, user: u };
      }
    }
    return { exists: false, user: null };
  }

  function requestOtp(role, mobile, email) {
    var m = cleanMobile(mobile);
    if (m.length !== 10) {
      return Promise.resolve({ ok: false, error: "Enter a valid 10-digit mobile number." });
    }
    if (role === "admin") {
      return Promise.resolve({ ok: false, error: "Admin does not use OTP." });
    }
    var st = getState();
    var now = Date.now();
    var day = todayKey();
    var limitKey = role + "_" + m + "_" + day;
    var usedToday = Number((st.otpLimits && st.otpLimits[limitKey]) || 0);
    var recKey = role + "_" + m;
    var existing = st.otpRecords && st.otpRecords[recKey];

    if (existing && existing.expiresAt > now) {
      return Promise.resolve({
        ok: true,
        reused: true,
        expiresAt: existing.expiresAt,
        remainingToday: Math.max(0, 2 - usedToday),
        message: "Active 24-hour OTP is still valid. Enter your existing OTP."
      });
    }

    if (usedToday >= 2) {
      return Promise.resolve({
        ok: false,
        error: "Daily limit reached: maximum 2 OTP generations per day. Use your active 24h OTP or username/password."
      });
    }

    var otpCode = makeOtp4();
    var expiresAt = now + 24 * 60 * 60 * 1000;
    updateState(function (s) {
      s.otpRecords[recKey] = {
        otp: otpCode,
        mobile: m,
        role: role,
        email: email || "",
        createdAt: now,
        expiresAt: expiresAt
      };
      s.otpLimits[limitKey] = usedToday + 1;
      return s;
    });

    if (typeof fetch === "function") {
      var query = new URLSearchParams({
        action: "send",
        phone: m,
        email: email || "",
        role: role,
        otp: otpCode
      }).toString();
      return fetch(VEGA_OTP_API + "?" + query + "&_t=" + Date.now(), {
        method: "GET",
        cache: "no-store"
      })
        .then(function () {
          return {
            ok: true,
            reused: false,
            expiresAt: expiresAt,
            remainingToday: Math.max(0, 2 - (usedToday + 1)),
            message: "OTP sent (valid for 24 hours)."
          };
        })
        .catch(function () {
          return {
            ok: true,
            reused: false,
            expiresAt: expiresAt,
            remainingToday: Math.max(0, 2 - (usedToday + 1)),
            message: "OTP generated (valid for 24 hours)."
          };
        });
    }

    return Promise.resolve({
      ok: true,
      reused: false,
      expiresAt: expiresAt,
      remainingToday: Math.max(0, 2 - (usedToday + 1))
    });
  }

  function verifyOtp(role, mobile, otpInput) {
    var m = cleanMobile(mobile);
    var code = String(otpInput || "").trim();
    if (!m || !code) return Promise.resolve({ ok: false, error: "Mobile and OTP are required." });

    var st = getState();
    var rec = st.otpRecords && st.otpRecords[role + "_" + m];
    if (rec && rec.expiresAt > Date.now() && String(rec.otp) === code) {
      var found = lookupUserByMobile(role, m);
      var user = found.user;
      if (!user) {
        var uid = makeVegaId(role.slice(0, 3));
        user = {
          id: uid,
          role: role,
          mobile: m,
          kycStatus: "pending",
          codEligible: true,
          createdAt: Date.now()
        };
        updateState(function (s) {
          s.users[uid] = user;
          return s;
        });
      }
      setSession(role, { userId: user.id, role: role, mobile: m, loggedInAt: Date.now() });
      return Promise.resolve({ ok: true, user: user, isNew: !found.exists });
    }

    if (typeof fetch === "function") {
      var query = new URLSearchParams({
        action: "verify",
        phone: m,
        role: role,
        otp: code
      }).toString();
      return fetch(VEGA_OTP_API + "?" + query + "&_t=" + Date.now(), {
        method: "GET",
        cache: "no-store"
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && (res.ok || res.valid || res.status === "ok")) {
            var found2 = lookupUserByMobile(role, m);
            var user2 = found2.user || {
              id: makeVegaId(role.slice(0, 3)),
              role: role,
              mobile: m,
              kycStatus: "pending",
              codEligible: true,
              createdAt: Date.now()
            };
            updateState(function (s) {
              s.users[user2.id] = user2;
              return s;
            });
            setSession(role, { userId: user2.id, role: role, mobile: m, loggedInAt: Date.now() });
            return { ok: true, user: user2, isNew: !found2.exists };
          }
          return { ok: false, error: "Invalid or expired OTP." };
        })
        .catch(function () {
          return { ok: false, error: "Invalid or expired OTP." };
        });
    }

    return Promise.resolve({ ok: false, error: "Invalid or expired OTP." });
  }

  function loginWithPassword(role, username, password) {
    var uname = String(username || "").trim().toLowerCase();
    var pwd = String(password || "");
    if (!uname || !pwd) return { ok: false, error: "Username and password required." };
    var st = getState();
    var users = st.users || {};
    var keys = Object.keys(users);
    for (var i = 0; i < keys.length; i++) {
      var u = users[keys[i]];
      if (u && u.role === role && String(u.username || "").toLowerCase() === uname && u.passwordHash === hashIdentifier(pwd)) {
        setSession(role, { userId: u.id, role: role, mobile: u.mobile, loggedInAt: Date.now() });
        return { ok: true, user: u };
      }
    }
    return { ok: false, error: "Invalid credentials." };
  }

  function verifyAdminEntry(mobile, username, password) {
    var m = cleanMobile(mobile);
    if (m.length !== 10) return Promise.resolve({ ok: false, error: "Enter valid 10-digit Admin mobile." });

    function checkAllowlist(allowlist) {
      var list = allowlist || {};
      var entry = list[m] || list["+91" + m];
      if (!entry) return null;
      if (entry === true) return { mobile: m, role: "admin" };
      if (typeof entry === "object") {
        if (entry.passwordHash && password) {
          if (hashIdentifier(password) !== entry.passwordHash) return false;
        }
        if (entry.username && username) {
          if (String(entry.username).toLowerCase() !== String(username).trim().toLowerCase()) return false;
        }
        return Object.assign({ mobile: m, role: "admin" }, entry);
      }
      return null;
    }

    return pullFromRtdb().then(function (st) {
      var res = checkAllowlist(st.adminAllowlist);
      if (res === false) return { ok: false, error: "Invalid Admin username/password." };
      if (res) {
        setSession("admin", { userId: "ADMIN-" + m, role: "admin", mobile: m, loggedInAt: Date.now() });
        return { ok: true, admin: res };
      }
      if (typeof fetch === "function") {
        return fetch(RTDB_ROOT + "/adminAllowlist.json?_t=" + Date.now(), { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .then(function (rootList) {
            var res2 = checkAllowlist(rootList);
            if (res2 && res2 !== false) {
              setSession("admin", { userId: "ADMIN-" + m, role: "admin", mobile: m, loggedInAt: Date.now() });
              return { ok: true, admin: res2 };
            }
            return { ok: false, error: "Mobile number is not authorized in adminAllowlist." };
          })
          .catch(function () {
            return { ok: false, error: "Unable to verify Admin allowlist." };
          });
      }
      return { ok: false, error: "Mobile number is not authorized in adminAllowlist." };
    });
  }

  function setAdminPreviewRole(targetRole) {
    try {
      localStorage.setItem("vega_admin_preview_role", String(targetRole || "customer"));
    } catch (e) {}
  }

  function getAdminPreviewRole() {
    try {
      return localStorage.getItem("vega_admin_preview_role") || "admin";
    } catch (e) {
      return "admin";
    }
  }

  function isPortalUnlocked(role) {
    var session = getSession(role);
    if (!session) return { unlocked: false, reason: "auth_required", session: null, user: null };
    if (role === "admin") return { unlocked: true, reason: "admin_direct", session: session, user: session };
    var st = getState();
    var user = st.users && st.users[session.userId];
    if (!user) return { unlocked: false, reason: "auth_required", session: null, user: null };
    if (user.kycStatus !== "approved") {
      return { unlocked: false, reason: "kyc_under_review", session: session, user: user };
    }
    return { unlocked: true, reason: "approved", session: session, user: user };
  }

  function initAuthGate(role, opts) {
    if (role && typeof role === "object") {
      opts = role;
      role = opts.role || "customer";
    }
    role = String(role || "customer");
    var o = opts || {};
    var dashboardEl = o.dashboardEl
      || document.getElementById("vd-portal-shell")
      || document.getElementById(role + "-portal-shell")
      || document.getElementById("vegaDashboard");
    var gateHost = o.gateEl
      || (o.containerId && document.getElementById(o.containerId))
      || document.getElementById("vd-auth-gate")
      || document.getElementById("vd-auth-root")
      || document.getElementById(role + "-auth-gate")
      || document.getElementById("vegaAuthGateHost");
    if (!gateHost) {
      gateHost = document.createElement("div");
      gateHost.id = "vegaAuthGateHost";
      if (dashboardEl && dashboardEl.parentNode) {
        dashboardEl.parentNode.insertBefore(gateHost, dashboardEl);
      } else {
        document.body.appendChild(gateHost);
      }
    }

    var status = isPortalUnlocked(role);
    if (status.unlocked) {
      if (!o.optional) {
        gateHost.classList.add("vd-hidden", "vega-hidden");
      }
      if (dashboardEl) dashboardEl.classList.remove("vd-hidden", "vega-hidden");
      if (typeof o.onAuthenticated === "function") o.onAuthenticated(status.user, status.session);
      if (typeof o.onReady === "function") o.onReady(status.user, status.session);
      return status;
    }

    if (dashboardEl && !o.optional) dashboardEl.classList.add("vd-hidden", "vega-hidden");
    gateHost.classList.remove("vd-hidden", "vega-hidden");

    if (status.reason === "kyc_under_review") {
      gateHost.innerHTML = [
        '<div class="vega-kyc-lock">',
        '  <span class="vega-badge vega-badge-warn">KYC Under Review</span>',
        '  <h2 style="margin:12px 0 8px;">Account Verification Pending</h2>',
        '  <p style="color:#475569;margin:0 0 14px;">Your profile (' + esc(status.user.mobile) + ') is locked until KYC status is approved by Maddineni Technologies compliance.</p>',
        '  <button type="button" class="vega-btn vega-btn-primary" id="vegaRefreshKycBtn">Refresh Verification Status</button>',
        "</div>"
      ].join("\n");
      var refBtn = document.getElementById("vegaRefreshKycBtn");
      if (refBtn) {
        refBtn.addEventListener("click", function () {
          pullFromRtdb().then(function () {
            initAuthGate(role, o);
          });
        });
      }
      return status;
    }

    if (role === "admin") {
      gateHost.innerHTML = [
        '<div class="vega-auth-gate">',
        '  <div class="vega-auth-card">',
        '    <h2 style="margin:0 0 6px;">Admin Direct Access</h2>',
        '    <p style="color:#64748b;font-size:13px;margin:0 0 16px;">Enter authorized mobile from Firebase adminAllowlist. No OTP or KYC required.</p>',
        '    <div class="vega-field"><label class="vega-label">Authorized Mobile</label><input class="vega-input" id="vegaAdminMob" maxlength="10" placeholder="10-digit mobile"></div>',
        '    <div class="vega-field"><label class="vega-label">Admin Username (optional)</label><input class="vega-input" id="vegaAdminUser" placeholder="Username"></div>',
        '    <div class="vega-field"><label class="vega-label">Password (optional)</label><input class="vega-input" type="password" id="vegaAdminPass" placeholder="Password"></div>',
        '    <div id="vegaAuthErr" style="color:#dc2626;font-size:13px;margin-bottom:10px;"></div>',
        '    <button type="button" class="vega-btn vega-btn-primary" style="width:100%;" id="vegaAdminGoBtn">Enter Admin Portal</button>',
        "  </div>",
        "</div>"
      ].join("\n");
      document.getElementById("vegaAdminGoBtn").addEventListener("click", function () {
        var mob = document.getElementById("vegaAdminMob").value;
        var usr = document.getElementById("vegaAdminUser").value;
        var pwd = document.getElementById("vegaAdminPass").value;
        verifyAdminEntry(mob, usr, pwd).then(function (res) {
          if (!res.ok) {
            document.getElementById("vegaAuthErr").textContent = res.error;
            return;
          }
          initAuthGate(role, o);
        });
      });
      return status;
    }

    gateHost.innerHTML = [
      '<div class="vega-auth-gate">',
      '  <div class="vega-auth-card">',
      '    <h2 style="margin:0 0 6px;">' + esc(role.toUpperCase()) + " Portal Sign In</h2>",
      '    <p style="color:#64748b;font-size:13px;margin:0 0 14px;">24-hour reusable OTP (max 2/day) or username/password.</p>',
      '    <div class="vega-field"><label class="vega-label">Mobile Number</label><input class="vega-input" id="vegaMobIn" maxlength="10" placeholder="10-digit mobile"></div>',
      '    <div id="vegaUserTypeNote" style="font-size:12px;color:#0f766e;margin-bottom:10px;"></div>',
      '    <div class="vega-field"><label class="vega-label">Email (for OTP delivery)</label><input class="vega-input" id="vegaEmailIn" type="email" placeholder="name@example.com"></div>',
      '    <div style="display:flex;gap:8px;margin-bottom:12px;">',
      '      <button type="button" class="vega-btn" id="vegaSendOtpBtn" style="flex:1;">Send / Reuse OTP</button>',
      "    </div>",
      '    <div class="vega-field"><label class="vega-label">4-Digit OTP</label><input class="vega-input" id="vegaOtpIn" maxlength="4" placeholder="Enter 4-digit OTP"></div>',
      '    <button type="button" class="vega-btn vega-btn-primary" style="width:100%;margin-bottom:14px;" id="vegaVerifyOtpBtn">Verify OTP &amp; Continue</button>',
      '    <hr style="border:none;border-top:1px solid #e2e8f0;margin:12px 0;">',
      '    <div class="vega-field"><label class="vega-label">Username (Fallback)</label><input class="vega-input" id="vegaUnameIn" placeholder="Username"></div>',
      '    <div class="vega-field"><label class="vega-label">Password</label><input class="vega-input" type="password" id="vegaPwdIn" placeholder="Password"></div>',
      '    <button type="button" class="vega-btn" style="width:100%;" id="vegaPwdLoginBtn">Sign In with Password</button>',
      '    <div id="vegaAuthErr" style="color:#dc2626;font-size:13px;margin-top:10px;"></div>',
      "  </div>",
      "</div>"
    ].join("\n");

    var mobEl = document.getElementById("vegaMobIn");
    mobEl.addEventListener("input", function () {
      var m = cleanMobile(mobEl.value);
      var noteEl = document.getElementById("vegaUserTypeNote");
      if (m.length === 10) {
        var found = lookupUserByMobile(role, m);
        noteEl.textContent = found.exists ? "Existing user detected." : "New user registration via OTP.";
      } else {
        noteEl.textContent = "";
      }
    });

    document.getElementById("vegaSendOtpBtn").addEventListener("click", function () {
      var m = mobEl.value;
      var em = document.getElementById("vegaEmailIn").value;
      requestOtp(role, m, em).then(function (res) {
        document.getElementById("vegaAuthErr").textContent = res.ok ? res.message : res.error;
      });
    });

    document.getElementById("vegaVerifyOtpBtn").addEventListener("click", function () {
      verifyOtp(role, mobEl.value, document.getElementById("vegaOtpIn").value).then(function (res) {
        if (!res.ok) {
          document.getElementById("vegaAuthErr").textContent = res.error;
          return;
        }
        initAuthGate(role, o);
      });
    });

    document.getElementById("vegaPwdLoginBtn").addEventListener("click", function () {
      var res = loginWithPassword(role, document.getElementById("vegaUnameIn").value, document.getElementById("vegaPwdIn").value);
      if (!res.ok) {
        document.getElementById("vegaAuthErr").textContent = res.error;
        return;
      }
      initAuthGate(role, o);
    });

    return status;
  }

  function submitHelpTicket(role, subject, details) {
    var refId = makeVegaId("LGN");
    var session = getSession(role);
    var ticket = {
      id: refId,
      type: "login_help",
      sourceRole: role,
      userId: session ? session.userId : "guest",
      subject: String(subject || "Login / Portal Help"),
      details: String(details || ""),
      chainStage: "support",
      chainHistory: [{ stage: "support", at: Date.now(), note: "Created via Help popup" }],
      status: "open",
      createdAt: Date.now()
    };
    updateState(function (s) {
      s.tickets[refId] = ticket;
      return s;
    });
    return ticket;
  }

  function openHelpPopup(role) {
    var refPreview = makeVegaId("LGN");
    var html = [
      '<h3 style="margin:0 0 8px;">Portal Help &amp; Escalation</h3>',
      '<p style="font-size:13px;color:#475569;margin:0 0 12px;">Reference: <strong>' + esc(refPreview) + "</strong> &middot; Routed via Support &rarr; Support Admin &rarr; Admin.</p>",
      '<div class="vega-field"><label class="vega-label">Issue Summary</label><input class="vega-input" id="vegaHelpSubj" placeholder="e.g., OTP or KYC verification help"></div>',
      '<div class="vega-field"><label class="vega-label">Details</label><textarea class="vega-textarea" id="vegaHelpDesc" rows="3" placeholder="Describe your issue"></textarea></div>',
      '<div style="display:flex;gap:8px;justify-content:flex-end;">',
      '  <button type="button" class="vega-btn" id="vegaHelpCancelBtn">Close</button>',
      '  <button type="button" class="vega-btn vega-btn-primary" id="vegaHelpSendBtn">Submit Help Request</button>',
      "</div>"
    ].join("\n");
    openSheet(html);
    document.getElementById("vegaHelpCancelBtn").addEventListener("click", closeSheet);
    document.getElementById("vegaHelpSendBtn").addEventListener("click", function () {
      var subj = document.getElementById("vegaHelpSubj").value;
      var desc = document.getElementById("vegaHelpDesc").value;
      var t = submitHelpTicket(role, subj, desc);
      openSheet(
        '<h3>Help Ticket Logged</h3><p>Reference: <strong>' + esc(t.id) + '</strong></p><p>Routed to Support &rarr; Support Admin &rarr; Admin.</p><button type="button" class="vega-btn vega-btn-primary" onclick="VegaCore.closeSheet()">Done</button>'
      );
    });
  }

  /* 4. Silent Inbuilt "Chat" / "Vega Assist" Engine (Zero AI Branding) */
  function createChainedTicket(role, summary, details) {
    var tid = makeVegaId("TKT");
    var session = getSession(role);
    var ticket = {
      id: tid,
      type: "assist_escalation",
      sourceRole: role,
      userId: session ? session.userId : "guest",
      subject: String(summary || "Escalated Request"),
      details: String(details || ""),
      chainStage: "support",
      chainHistory: [{ stage: "support", at: Date.now(), note: "Auto-escalated from Vega Assist" }],
      status: "open",
      createdAt: Date.now()
    };
    updateState(function (s) {
      s.tickets[tid] = ticket;
      return s;
    });
    return ticket;
  }

  function advanceTicketChain(ticketId, nextStage, note) {
    var allowed = ["support", "support-admin", "admin", "resolved"];
    if (allowed.indexOf(nextStage) === -1) return null;
    var updatedTicket = null;
    updateState(function (s) {
      var t = s.tickets && s.tickets[ticketId];
      if (!t) return s;
      t.chainStage = nextStage;
      t.status = nextStage === "resolved" ? "resolved" : "escalated";
      t.chainHistory = t.chainHistory || [];
      t.chainHistory.push({ stage: nextStage, at: Date.now(), note: note || "" });
      updatedTicket = t;
      return s;
    });
    return updatedTicket;
  }

  function processAssistMessage(role, rawText) {
    var text = String(rawText || "").trim();
    var lower = text.toLowerCase();
    var session = getSession(role);

    if (!text) return { reply: "Please type your question or update request.", autoFixed: false };

    if (lower.indexOf("otp") !== -1) {
      return {
        reply: "Your OTP remains valid for 24 hours (maximum 2 new OTPs per day). If you already generated one today, reuse the same 4-digit code or sign in with your password.",
        autoFixed: true
      };
    }

    if (lower.indexOf("cod") !== -1) {
      return {
        reply: "COD eligibility depends on active cash-in-hand limits for riders and order history for customers. When a rider exceeds the COD limit, Prepaid orders stay active while COD balance is recovered automatically.",
        autoFixed: true
      };
    }

    if (lower.indexOf("email:") !== -1 && session && session.userId) {
      var newEmail = text.split(/email:/i)[1].trim().split(/\s+/)[0];
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        updateState(function (s) {
          if (s.users && s.users[session.userId]) {
            s.users[session.userId].email = newEmail;
          }
          return s;
        });
        return { reply: "Updated your profile email to " + newEmail + ".", autoFixed: true };
      }
      return { reply: "Invalid email format. Please use format: email: name@domain.com", autoFixed: false };
    }

    if (lower.indexOf("address:") !== -1 && session && session.userId) {
      var formattedAddr = text.split(/address:/i)[1].trim().replace(/\s+/g, " ");
      if (formattedAddr.length >= 6) {
        updateState(function (s) {
          if (s.users && s.users[session.userId]) {
            s.users[session.userId].address = formattedAddr;
          }
          return s;
        });
        return { reply: "Formatted and saved your address: " + formattedAddr, autoFixed: true };
      }
      return { reply: "Address looks too short. Include street, area, and city.", autoFixed: false };
    }

    if (lower.indexOf("kyc") !== -1) {
      return {
        reply: "KYC requires valid ID details, Bank Account, IFSC, UPI ID, and (for riders) Owned with RC or Rented vehicle proof. Duplicates are automatically flagged.",
        autoFixed: true
      };
    }

    var ticket = createChainedTicket(role, text.slice(0, 60), text);
    return {
      reply: "Ticket " + ticket.id + " has been created and routed to Support -> Support Admin -> Admin for review.",
      autoFixed: false,
      ticket: ticket
    };
  }

  function initChatWidget(role) {
    if (role === "admin") return;
    if (document.getElementById("vegaChatFab")) return;

    var fab = document.createElement("button");
    fab.id = "vegaChatFab";
    fab.type = "button";
    fab.className = "vega-chat-fab";
    fab.textContent = "Chat";

    var panel = document.createElement("div");
    panel.id = "vegaChatPanel";
    panel.className = "vega-chat-panel vega-hidden";
    panel.innerHTML = [
      '<div class="vega-chat-header">',
      "  <span>Vega Assist</span>",
      '  <button type="button" id="vegaChatClose" style="background:none;border:none;color:#fff;font-size:16px;cursor:pointer;">&times;</button>',
      "</div>",
      '<div class="vega-chat-messages" id="vegaChatMsgs">',
      '  <div class="vega-chat-msg vega-chat-msg-assist">Welcome to Vega Assist. Ask about OTP, COD, KYC, or type "email: ..." / "address: ..." to update details.</div>',
      "</div>",
      '<div class="vega-chat-input-row">',
      '  <input class="vega-input" id="vegaChatInput" placeholder="Type a message...">',
      '  <button type="button" class="vega-btn vega-btn-primary" id="vegaChatSend">Send</button>',
      "</div>"
    ].join("\n");

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    fab.addEventListener("click", function () {
      panel.classList.toggle("vega-hidden");
    });
    document.getElementById("vegaChatClose").addEventListener("click", function () {
      panel.classList.add("vega-hidden");
    });

    function handleSend() {
      var inp = document.getElementById("vegaChatInput");
      var val = inp.value.trim();
      if (!val) return;
      inp.value = "";
      var msgs = document.getElementById("vegaChatMsgs");
      var uDiv = document.createElement("div");
      uDiv.className = "vega-chat-msg vega-chat-msg-user";
      uDiv.textContent = val;
      msgs.appendChild(uDiv);

      var res = processAssistMessage(role, val);
      var aDiv = document.createElement("div");
      aDiv.className = "vega-chat-msg vega-chat-msg-assist";
      aDiv.textContent = res.reply;
      msgs.appendChild(aDiv);
      msgs.scrollTop = msgs.scrollHeight;
    }

    document.getElementById("vegaChatSend").addEventListener("click", handleSend);
    document.getElementById("vegaChatInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter") handleSend();
    });
  }

  /* 5. Role-Wise KYC, Vehicle Rule & Admin Selfie Toggle */
  function checkDuplicateKyc(userId, payload) {
    var st = getState();
    var users = st.users || {};
    var mobH = hashIdentifier(cleanMobile(payload.mobile));
    var idH = payload.idNumber ? hashIdentifier(payload.idNumber) : "";
    var bankH = payload.bankAccount ? hashIdentifier(payload.bankAccount + "|" + (payload.ifsc || "")) : "";
    var upiH = payload.upiId ? hashIdentifier(payload.upiId) : "";

    var keys = Object.keys(users);
    for (var i = 0; i < keys.length; i++) {
      var u = users[keys[i]];
      if (!u || u.id === userId || !u.kycHashes) continue;
      if (mobH && u.kycHashes.mobile === mobH) return { duplicate: true, field: "mobile" };
      if (idH && u.kycHashes.idNumber === idH) return { duplicate: true, field: "idNumber" };
      if (bankH && u.kycHashes.bank === bankH) return { duplicate: true, field: "bankAccount" };
      if (upiH && u.kycHashes.upi === upiH) return { duplicate: true, field: "upiId" };
    }
    return { duplicate: false, hashes: { mobile: mobH, idNumber: idH, bank: bankH, upi: upiH } };
  }

  function submitRoleKyc(role, userId, payload) {
    var p = payload || {};
    if (!p.bankAccount || !p.ifsc || !p.upiId) {
      return { ok: false, error: "Bank Account, IFSC, and UPI ID are mandatory." };
    }
    if (role === "rider") {
      var vType = String(p.vehicleOwnership || "").toUpperCase();
      if (vType !== "OWNED" && vType !== "RENTED") {
        return { ok: false, error: "Rider vehicle must be OWNED (RC required) or RENTED." };
      }
      if (vType === "OWNED" && !p.rcNumber) {
        return { ok: false, error: "RC number/document is required for Owned vehicles." };
      }
    }
    var dup = checkDuplicateKyc(userId, p);
    if (dup.duplicate) {
      return { ok: false, error: "Duplicate/flagged KYC detected on field: " + dup.field };
    }
    updateState(function (s) {
      var existing = s.users[userId] || { id: userId, role: role, createdAt: Date.now() };
      s.users[userId] = Object.assign({}, existing, {
        role: role,
        mobile: cleanMobile(p.mobile || existing.mobile),
        fullName: p.fullName || "",
        idNumberMasked: p.idNumber ? "XXXX" + String(p.idNumber).slice(-4) : "",
        bankAccountMasked: "XXXX" + String(p.bankAccount).slice(-4),
        ifsc: String(p.ifsc).toUpperCase(),
        upiId: String(p.upiId).trim(),
        vehicleOwnership: role === "rider" ? String(p.vehicleOwnership).toUpperCase() : undefined,
        rcNumber: role === "rider" && String(p.vehicleOwnership).toUpperCase() === "OWNED" ? p.rcNumber : "",
        kycHashes: dup.hashes,
        kycStatus: "under_review",
        kycSubmittedAt: Date.now()
      });
      return s;
    });
    return { ok: true, kycStatus: "under_review" };
  }

  function approveKyc(userId, status) {
    var nextStatus = status === "rejected" ? "rejected" : "approved";
    updateState(function (s) {
      if (s.users && s.users[userId]) {
        s.users[userId].kycStatus = nextStatus;
        s.users[userId].kycReviewedAt = Date.now();
      }
      return s;
    });
    return nextStatus;
  }

  function getRiderSelfieConfig() {
    var st = getState();
    return (st.adminControls && st.adminControls.riderSelfie) || { enabled: false, mode: "duty_on", intervalHours: 4 };
  }

  function updateRiderSelfieConfig(cfg) {
    var c = cfg || {};
    var next = {
      enabled: Boolean(c.enabled),
      mode: c.mode === "timer_interval" ? "timer_interval" : "duty_on",
      intervalHours: Math.max(1, Number(c.intervalHours) || 4)
    };
    updateState(function (s) {
      s.adminControls.riderSelfie = next;
      return s;
    });
    return next;
  }

  function isRiderSelfieRequired(riderObj) {
    var cfg = getRiderSelfieConfig();
    if (!cfg.enabled) return false;
    if (!riderObj || !riderObj.lastSelfieAt) return true;
    if (cfg.mode === "duty_on") return !riderObj.dutyOn;
    var elapsedHrs = (Date.now() - Number(riderObj.lastSelfieAt)) / (1000 * 60 * 60);
    return elapsedHrs >= cfg.intervalHours;
  }

  /* 6. Pan-India Rider Service Selection, COD Guard & Strict Penalties */
  function canRiderAcceptOrder(riderId, order) {
    var st = getState();
    var r = (st.riders && st.riders[riderId]) || {};
    if (r.accountHold) return { allowed: false, reason: "Account on hold due to monthly mistake limit." };
    if (!r.dutyOn) return { allowed: false, reason: "Duty is OFF." };
    var svcs = Array.isArray(r.services) ? r.services : [];
    if (svcs.length === 0) return { allowed: false, reason: "Select at least one service." };
    var orderSvc = String((order && order.serviceType) || "DELIVERY").toUpperCase();
    if (svcs.indexOf("ALL") === -1 && svcs.indexOf(orderSvc) === -1) {
      return { allowed: false, reason: "Order service " + orderSvc + " not selected." };
    }
    var codGuard = evaluateRiderCodGuard(riderId);
    if (codGuard.prepaidOnly && order && String(order.paymentMode || "").toUpperCase() === "COD") {
      return { allowed: false, reason: codGuard.bannerText };
    }
    return { allowed: true, panIndia: true };
  }

  function setRiderServices(riderId, services) {
    var list = Array.isArray(services) ? services.map(function (x) { return String(x).toUpperCase(); }) : [];
    if (list.indexOf("ALL") !== -1) {
      list = ["ALL"];
    } else {
      list = list.filter(function (x) { return RIDER_SERVICES.indexOf(x) !== -1; });
    }
    updateState(function (s) {
      s.riders[riderId] = Object.assign({ id: riderId, dutyOn: false, codCashInHand: 0, codLimit: 2000 }, s.riders[riderId] || {}, {
        services: list
      });
      return s;
    });
    return list;
  }

  function toggleRiderDuty(riderId, turnOn) {
    var st = getState();
    var r = (st.riders && st.riders[riderId]) || {};
    if (turnOn) {
      if (r.accountHold) return { ok: false, error: "Account on hold due to cancellation/mistake cap." };
      if (r.dutyLockedByCancel) return { ok: false, error: "Duty locked due to order cancellation. Contact Support Admin." };
      var svcs = Array.isArray(r.services) ? r.services : [];
      if (svcs.length === 0) return { ok: false, error: "Select one or more services (or ALL) before turning Duty ON." };
      if (isRiderSelfieRequired(r)) return { ok: false, error: "Live selfie verification required before Duty ON." };
    }
    updateState(function (s) {
      s.riders[riderId] = Object.assign({ id: riderId }, s.riders[riderId] || {}, { dutyOn: Boolean(turnOn) });
      return s;
    });
    return { ok: true, dutyOn: Boolean(turnOn) };
  }

  function evaluateRiderCodGuard(riderId) {
    var st = getState();
    var r = (st.riders && st.riders[riderId]) || {};
    var cash = Number(r.codCashInHand) || 0;
    var limit = Number(r.codLimit) || 2000;
    var exceeded = cash >= limit;
    return {
      prepaidOnly: exceeded,
      codCashInHand: cash,
      codLimit: limit,
      bannerText: exceeded ? "Prepaid Orders: Eligible / COD Orders: Not Eligible" : ""
    };
  }

  function settlePrepaidWithCodRecovery(riderId, prepaidEarning) {
    var earn = Math.max(0, Number(prepaidEarning) || 0);
    var deducted = 0;
    updateState(function (s) {
      var r = s.riders[riderId] || { id: riderId, codCashInHand: 0 };
      var pendingCod = Math.max(0, Number(r.codCashInHand) || 0);
      deducted = Math.min(earn, pendingCod);
      r.codCashInHand = Number((pendingCod - deducted).toFixed(2));
      s.riders[riderId] = r;
      return s;
    });
    var netToWallet = Number((earn - deducted).toFixed(2));
    if (netToWallet > 0) {
      applyWalletTx("rider", riderId, netToWallet, "Prepaid earning after COD auto-recovery");
    }
    return { earning: earn, codDeducted: deducted, netWalletCredit: netToWallet };
  }

  function penalizeRiderCancellation(riderId, orderId, orderValue) {
    var val = Math.max(0, Number(orderValue) || 0);
    applyWalletTx("rider", riderId, -val, "walletMinus: Rider cancelled order " + orderId);
    var mKey = monthKey();
    var result = null;
    updateState(function (s) {
      var r = s.riders[riderId] || { id: riderId };
      var mistakes = (r.monthlyMistakes && r.monthlyMistakes[mKey]) || 0;
      mistakes += 1;
      r.monthlyMistakes = r.monthlyMistakes || {};
      r.monthlyMistakes[mKey] = mistakes;
      r.dutyOn = false;
      r.dutyLockedByCancel = true;
      if (mistakes > 2) {
        r.accountHold = true;
      }
      s.riders[riderId] = r;
      result = {
        walletDeducted: val,
        dutyOn: false,
        dutyLockedByCancel: true,
        monthlyMistakes: mistakes,
        accountHold: Boolean(r.accountHold)
      };
      return s;
    });
    return result;
  }

  /* 7. Customer, Order, Telemetry & Ledger Sync */
  function applyManualPromo(promoCode, orderSubtotal) {
    var code = String(promoCode || "").trim().toUpperCase();
    if (!code) return { applied: false, discount: 0, reason: "No promo code entered." };
    var st = getState();
    var promo = st.adminControls && st.adminControls.manualPromos && st.adminControls.manualPromos[code];
    if (!promo || !promo.active) return { applied: false, discount: 0, reason: "Promo code invalid or inactive." };
    var disc = Math.min(Number(orderSubtotal) || 0, Number(promo.amount) || 0);
    return { applied: true, code: code, discount: disc };
  }

  function isOrderCancelLocked(order) {
    if (!order) return false;
    var stage = String(order.stage || "").toUpperCase();
    return LOCKED_STAGES.indexOf(stage) !== -1;
  }

  function requestCustomerCancel(orderId, customerId, supportApprovedBy, reason) {
    var st = getState();
    var order = st.orders && st.orders[orderId];
    if (!order) return { ok: false, error: "Order not found." };
    if (isOrderCancelLocked(order)) {
      return { ok: false, error: "Cancellation locked from PACKED stage through delivery." };
    }
    if (!supportApprovedBy) {
      return { ok: false, error: "Customer cannot cancel directly; Support agreement is required." };
    }
    updateState(function (s) {
      s.orders[orderId].stage = "CANCELLED";
      s.orders[orderId].refundAmount = 0;
      s.orders[orderId].cancelledBySupport = supportApprovedBy;
      s.cancellationReports.push({
        orderId: orderId,
        customerId: customerId,
        supportApprovedBy: supportApprovedBy,
        reason: reason || "Support-agreed cancellation",
        refundIssued: 0,
        date: todayKey(),
        at: Date.now()
      });
      return s;
    });
    recordCustomerRefusalOrCancel(customerId);
    return { ok: true, refundAmount: 0 };
  }

  function recordCustomerRefusalOrCancel(customerId) {
    var count = 0;
    var codEligible = true;
    updateState(function (s) {
      var u = s.users[customerId] || { id: customerId, role: "customer" };
      count = (Number(u.cancelOrRefusalCount) || 0) + 1;
      u.cancelOrRefusalCount = count;
      if (count >= 2) {
        u.codEligible = false;
        codEligible = false;
      }
      s.users[customerId] = u;
      return s;
    });
    return { cancelOrRefusalCount: count, codEligible: codEligible };
  }

  function validateParcelOrder(payload) {
    var p = payload || {};
    if (!p.parcelPhoto) return { ok: false, error: "Mandatory parcel photo upload is required." };
    if (!p.prohibitedItemsDeclared) {
      return { ok: false, error: "You must declare that the parcel contains no prohibited or illegal items." };
    }
    return { ok: true };
  }

  function calcDistanceKm(fromCoords, toCoords) {
    if (!fromCoords || !toCoords) return 0;
    var lat1 = Number(fromCoords.lat);
    var lon1 = Number(fromCoords.lng);
    var lat2 = Number(toCoords.lat);
    var lon2 = Number(toCoords.lng);
    if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return 0;
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
  }

  function calcDeliveryFee(distanceKm, serviceType) {
    var km = Math.max(0, Number(distanceKm) || 0);
    var base = String(serviceType || "").toUpperCase() === "PARCEL" ? 30 : 25;
    return Number((base + km * 8).toFixed(2));
  }

  function calcRiderPay(distanceKm, tipAmount) {
    var km = Math.max(0, Number(distanceKm) || 0);
    var tip = Math.max(0, Number(tipAmount) || 0);
    return Number((20 + km * 6.5 + tip).toFixed(2));
  }

  function syncOrderTelemetry(orderId, patch) {
    var p = patch || {};
    var next = null;
    updateState(function (s) {
      var prev = s.orderTelemetry[orderId] || {
        orderId: orderId,
        riderGps: null,
        etaMinutes: null,
        shopReached: false,
        waitingStartedAt: null,
        waitingDurationSec: 0,
        timestamps: { pickup: null, waiting: null, dropping: null }
      };
      next = Object.assign({}, prev, p);
      if (p.shopReached && !prev.waitingStartedAt) {
        next.waitingStartedAt = Date.now();
        next.timestamps.waiting = next.waitingStartedAt;
      }
      if (next.waitingStartedAt && !next.timestamps.dropping) {
        next.waitingDurationSec = Math.max(0, Math.floor((Date.now() - next.waitingStartedAt) / 1000));
      }
      s.orderTelemetry[orderId] = next;
      return s;
    });
    return next;
  }

  function computeSettlementLedger(gross, deductions, complaintHolds, extraCharges, transferAmount) {
    var g = Number(gross) || 0;
    var d = Number(deductions) || 0;
    var h = Number(complaintHolds) || 0;
    var e = Number(extraCharges) || 0;
    var netPool = Number((g - d - h - e).toFixed(2));
    var bankTransfer = Math.max(0, Math.min(netPool, Number(transferAmount !== undefined ? transferAmount : netPool)));
    var remainingWallet = Number((netPool - bankTransfer).toFixed(2));
    return {
      gross: g,
      deductions: d,
      complaintHolds: h,
      extraCharges: e,
      netPool: netPool,
      netBankUpiTransfer: bankTransfer,
      remainingWallet: remainingWallet
    };
  }

  function transitionLedgerBatch(batchId, targetStage, actorId) {
    var order = ["VERIFY", "FINALIZE", "BATCH_TRANSFER"];
    var target = String(targetStage || "").toUpperCase();
    if (order.indexOf(target) === -1) return { ok: false, error: "Invalid ledger stage." };
    var out = null;
    updateState(function (s) {
      var b = s.ledgerBatches[batchId] || { id: batchId, stage: "DRAFT", history: [] };
      b.stage = target;
      b.history.push({ stage: target, actorId: actorId || "admin", at: Date.now() });
      s.ledgerBatches[batchId] = b;
      out = b;
      return s;
    });
    return { ok: true, batch: out };
  }

  function exportDailyJsonSnapshot() {
    var st = getState();
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      schemaVersion: VEGA_SCHEMA_VERSION,
      state: st
    }, null, 2);
  }

  /* Legacy Wallet, Payment, UPI, QR & Sheet Helpers */
  function getWalletKey(role, id) {
    return String(role || "user") + "_" + String(id || "default");
  }

  function getWallet(role, id) {
    var st = getState();
    var k = getWalletKey(role, id);
    return (st.wallets && st.wallets[k]) || { balance: 0, transactions: [] };
  }

  function applyWalletTx(role, id, amount, note) {
    var amt = Number(amount) || 0;
    var k = getWalletKey(role, id);
    var updated = null;
    updateState(function (s) {
      var w = s.wallets[k] || { balance: 0, transactions: [] };
      w.balance = Number((Number(w.balance || 0) + amt).toFixed(2));
      w.transactions.unshift({ amount: amt, note: note || "", at: Date.now() });
      if (w.transactions.length > 100) w.transactions.length = 100;
      s.wallets[k] = w;
      updated = w;
      return s;
    });
    return updated;
  }

  function creditCompanyLedger(entry) {
    updateState(function (s) {
      s.companyLedger.unshift(Object.assign({ at: Date.now() }, entry || {}));
      return s;
    });
  }

  function settleCompletedOrder(order) {
    if (!order) return null;
    var riderPay = calcRiderPay(order.distanceKm || 0, order.tipAmount || 0);
    if (order.riderId) {
      if (String(order.paymentMode || "").toUpperCase() === "PREPAID") {
        settlePrepaidWithCodRecovery(order.riderId, riderPay);
      } else {
        applyWalletTx("rider", order.riderId, riderPay, "Order completed: " + order.id);
      }
    }
    creditCompanyLedger({ orderId: order.id, amount: Number(order.total || 0), riderPay: riderPay });
    return { orderId: order.id, riderPay: riderPay };
  }

  function buildUpiLink(upiId, name, amount, note) {
    var params = new URLSearchParams({
      pa: String(upiId || ""),
      pn: String(name || "Vega Drop"),
      am: String(Number(amount || 0).toFixed(2)),
      cu: "INR",
      tn: String(note || "Vega Drop Payment")
    });
    return "upi://pay?" + params.toString();
  }

  function makeQrSvg(text) {
    var safe = esc(text || "");
    return '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="' + safe + '"><rect width="120" height="120" fill="#ffffff" stroke="#0f172a" stroke-width="2"/><rect x="14" y="14" width="28" height="28" fill="#0f172a"/><rect x="78" y="14" width="28" height="28" fill="#0f172a"/><rect x="14" y="78" width="28" height="28" fill="#0f172a"/><rect x="52" y="52" width="16" height="16" fill="#0f766e"/></svg>';
  }

  function openSheet(htmlContent) {
    closeSheet();
    var backdrop = document.createElement("div");
    backdrop.id = "vegaSheetBackdrop";
    backdrop.className = "vega-sheet-backdrop";
    var sheet = document.createElement("div");
    sheet.className = "vega-sheet";
    sheet.innerHTML = htmlContent || "";
    backdrop.appendChild(sheet);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeSheet();
    });
    document.body.appendChild(backdrop);
  }

  function closeSheet() {
    var el = document.getElementById("vegaSheetBackdrop");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function openPaymentSheet(opts) {
    var o = opts || {};
    var link = buildUpiLink(o.upiId, o.name, o.amount, o.note);
    openSheet(
      '<h3>UPI Payment</h3><p>Amount: <strong>' + fmtINR(o.amount) + '</strong></p><div style="margin:12px 0;">' + makeQrSvg(link) + '</div><a class="vega-btn vega-btn-primary" href="' + esc(link) + '">Pay via UPI App</a> <button type="button" class="vega-btn" onclick="VegaCore.closeSheet()">Close</button>'
    );
  }

  function renderWalletHtml(role, id) {
    var w = getWallet(role, id);
    return '<div class="vega-card"><h3 class="vega-card-title">Wallet Balance: ' + fmtINR(w.balance) + "</h3></div>";
  }

  function openDigitalIdSheet(user) {
    var u = user || {};
    openSheet(
      '<h3>Vega Drop Digital ID</h3><p><strong>ID:</strong> ' + esc(u.id || "") + '</p><p><strong>Role:</strong> ' + esc(u.role || "") + '</p><p><strong>Mobile:</strong> ' + esc(u.mobile || "") + '</p><button type="button" class="vega-btn vega-btn-primary" onclick="VegaCore.closeSheet()">Close</button>'
    );
  }

  global.VegaCore = {
    RTDB_URL: RTDB_URL,
    RTDB_BASE: RTDB_BASE,
    RTDB_ROOT: RTDB_ROOT,
    VEGA_OTP_API: VEGA_OTP_API,
    STORAGE_KEY: STORAGE_KEY,
    PORTAL_ROLES: PORTAL_ROLES,
    RIDER_SERVICES: RIDER_SERVICES,
    getState: getState,
    saveState: saveState,
    updateState: updateState,
    normalizeState: normalizeState,
    pullFromRtdb: pullFromRtdb,
    startLiveSync: startLiveSync,
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,
    renderBrandHeader: renderBrandHeader,
    renderLegalFooter: renderLegalFooter,
    mountChrome: mountChrome,
    initAuthGate: initAuthGate,
    isPortalUnlocked: isPortalUnlocked,
    lookupUserByMobile: lookupUserByMobile,
    requestOtp: requestOtp,
    verifyOtp: verifyOtp,
    loginWithPassword: loginWithPassword,
    verifyAdminEntry: verifyAdminEntry,
    setAdminPreviewRole: setAdminPreviewRole,
    getAdminPreviewRole: getAdminPreviewRole,
    openHelpPopup: openHelpPopup,
    submitHelpTicket: submitHelpTicket,
    initChatWidget: initChatWidget,
    processAssistMessage: processAssistMessage,
    createChainedTicket: createChainedTicket,
    advanceTicketChain: advanceTicketChain,
    hashIdentifier: hashIdentifier,
    checkDuplicateKyc: checkDuplicateKyc,
    submitRoleKyc: submitRoleKyc,
    approveKyc: approveKyc,
    getRiderSelfieConfig: getRiderSelfieConfig,
    updateRiderSelfieConfig: updateRiderSelfieConfig,
    isRiderSelfieRequired: isRiderSelfieRequired,
    canRiderAcceptOrder: canRiderAcceptOrder,
    setRiderServices: setRiderServices,
    toggleRiderDuty: toggleRiderDuty,
    evaluateRiderCodGuard: evaluateRiderCodGuard,
    settlePrepaidWithCodRecovery: settlePrepaidWithCodRecovery,
    penalizeRiderCancellation: penalizeRiderCancellation,
    applyManualPromo: applyManualPromo,
    isOrderCancelLocked: isOrderCancelLocked,
    requestCustomerCancel: requestCustomerCancel,
    recordCustomerRefusalOrCancel: recordCustomerRefusalOrCancel,
    validateParcelOrder: validateParcelOrder,
    calcDistanceKm: calcDistanceKm,
    calcDeliveryFee: calcDeliveryFee,
    calcRiderPay: calcRiderPay,
    syncOrderTelemetry: syncOrderTelemetry,
    computeSettlementLedger: computeSettlementLedger,
    transitionLedgerBatch: transitionLedgerBatch,
    exportDailyJsonSnapshot: exportDailyJsonSnapshot,
    makeVegaId: makeVegaId,
    makeOtp4: makeOtp4,
    getWalletKey: getWalletKey,
    getWallet: getWallet,
    applyWalletTx: applyWalletTx,
    creditCompanyLedger: creditCompanyLedger,
    settleCompletedOrder: settleCompletedOrder,
    buildUpiLink: buildUpiLink,
    openPaymentSheet: openPaymentSheet,
    renderWalletHtml: renderWalletHtml,
    makeQrSvg: makeQrSvg,
    openSheet: openSheet,
    closeSheet: closeSheet,
    openDigitalIdSheet: openDigitalIdSheet,
    esc: esc,
    fmtINR: fmtINR
  };

  (function ensureCoreFallbackAuthGate() {
    function mountFallback() {
      var gate = document.getElementById("vd-auth-gate")
        || document.getElementById("vd-auth-root")
        || document.querySelector('[id$="-auth-gate"]');
      var shell = document.getElementById("vd-portal-shell")
        || document.querySelector('[id$="-portal-shell"]');
      if (!gate || (shell && !shell.classList.contains("vd-hidden") && !shell.classList.contains("vega-hidden"))) return;
      if (gate.children.length > 0) return;

      gate.classList.remove("vd-hidden", "vega-hidden");
      gate.innerHTML = [
        '<section class="vega-card" style="padding:16px;margin:12px 0;">',
        '  <h2 style="margin:0 0 6px;">Sign in to Vega Drop</h2>',
        '  <p class="vega-muted" style="margin:0 0 12px;">Mobile lookup &middot; 24h OTP (max 2/day) or password fallback</p>',
        '  <label style="display:block;margin-bottom:10px;">Mobile Number ',
        '    <input id="vd-core-fb-mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile" style="width:100%;margin-top:4px;">',
        "  </label>",
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;">',
        '    <button type="button" id="vd-core-fb-otp" class="vega-btn">Send / Reuse OTP</button>',
        '    <button type="button" id="vd-core-fb-pass" class="vega-btn vega-btn-secondary">Password Login</button>',
        "  </div>",
        '  <div id="vd-core-fb-diag" style="margin-top:10px;font-size:12px;opacity:.85;"></div>',
        "</section>"
      ].join("\n");

      var diag = document.getElementById("vd-core-fb-diag");
      if (diag) {
        diag.textContent = "Diagnostic: VegaCore loaded=" + Boolean(global.VegaCore)
          + " · online=" + navigator.onLine + " · path=" + location.pathname;
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountFallback, { once: true });
    } else {
      mountFallback();
    }
    setTimeout(mountFallback, 900);
  })();
})(window);
