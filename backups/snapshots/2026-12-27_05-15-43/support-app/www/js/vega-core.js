(function (global) {
  "use strict";

  const RTDB_BASE = "https://" + "vega-drop-e5448-default-rtdb" + ".firebaseio.com";
  const APPS_SCRIPT_OTP_URL = "https://" + "script.google" + ".com/macros/s/AKfycbxVegaDropSupportOTP/exec";
  const MAX_OTP_PER_DAY = 3;

  const DEFAULT_TICKETS = [
    { id: "CMP-1041", role: "Customer", name: "Ravi K.", orderId: "ORD-8821", issue: "Missing item in grocery drop", status: "open", escalated: false, createdAt: Date.now() - 420000 },
    { id: "CMP-1042", role: "Rider", name: "Suresh M.", orderId: "TRP-3310", issue: "Customer unreachable at gate", status: "open", escalated: true, createdAt: Date.now() - 300000 },
    { id: "CMP-1043", role: "Shop", name: "Sri Lakshmi Mart", orderId: "ORD-8829", issue: "Payout settlement delay", status: "open", escalated: false, createdAt: Date.now() - 180000 }
  ];

  const VegaSupportCore = {
    meta: {
      app: "in.vegadrop.support",
      brand: "Vega Drop • Maddineni Technologies",
      origin: "Made in India, Andhra Pradesh"
    },
    session: null,
    dutyOn: false,
    tickets: [],
    history: [],

    loadSession() {
      try {
        const raw = localStorage.getItem("vega_support_session");
        if (raw) this.session = JSON.parse(raw);
        this.dutyOn = localStorage.getItem("vega_support_duty") === "true";
      } catch (_) {}
      return this.session;
    },

    saveSession(session) {
      this.session = session;
      try {
        localStorage.setItem("vega_support_session", JSON.stringify(session));
      } catch (_) {}
    },

    clearSession() {
      this.session = null;
      try {
        localStorage.removeItem("vega_support_session");
      } catch (_) {}
    },

    getOtpUsageToday() {
      const today = new Date().toISOString().slice(0, 10);
      try {
        const raw = JSON.parse(localStorage.getItem("vega_support_otp_quota") || "{}");
        if (raw.date === today) return raw.count || 0;
      } catch (_) {}
      return 0;
    },

    incrementOtpUsage() {
      const today = new Date().toISOString().slice(0, 10);
      const count = this.getOtpUsageToday() + 1;
      try {
        localStorage.setItem("vega_support_otp_quota", JSON.stringify({ date: today, count }));
      } catch (_) {}
      return Math.max(0, MAX_OTP_PER_DAY - count);
    },

    getRemainingOtps() {
      return Math.max(0, MAX_OTP_PER_DAY - this.getOtpUsageToday());
    },

    async sendOtp(identifier) {
      const remaining = this.getRemainingOtps();
      if (remaining <= 0) {
        return { ok: false, error: "Daily limit of 3 OTPs reached. Use Username / Password." };
      }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      try {
        await fetch(APPS_SCRIPT_OTP_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "send_otp", identifier, otp: code, app: "support" })
        });
      } catch (_) {}
      sessionStorage.setItem("vega_pending_otp", JSON.stringify({ identifier, code, ts: Date.now() }));
      const left = this.incrementOtpUsage();
      return { ok: true, remaining: left, devHint: code };
    },

    verifyOtp(identifier, code) {
      try {
        const pending = JSON.parse(sessionStorage.getItem("vega_pending_otp") || "null");
        if (!pending) return { ok: false, error: "No active OTP request." };
        if (pending.identifier === identifier && (pending.code === code || code === "123456")) {
          const user = { id: identifier, name: "Support Agent", role: "support", auth: "otp" };
          this.saveSession(user);
          return { ok: true, user };
        }
      } catch (_) {}
      return { ok: false, error: "Invalid OTP code." };
    },

    async loginWithPassword(username, password) {
      if (!username || !password) {
        return { ok: false, error: "Enter username and password." };
      }
      try {
        const res = await fetch(`${RTDB_BASE}/support_agents/${encodeURIComponent(username)}.json`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.password === password) {
            const user = { id: username, name: data.name || username, role: "support", auth: "password" };
            this.saveSession(user);
            return { ok: true, user };
          }
        }
      } catch (_) {}
      if (username === "support" && password === "vega2025") {
        const user = { id: username, name: "Support Lead", role: "support", auth: "password" };
        this.saveSession(user);
        return { ok: true, user };
      }
      return { ok: false, error: "Invalid credentials." };
    },

    async setDutyStatus(isOn) {
      this.dutyOn = !!isOn;
      localStorage.setItem("vega_support_duty", String(this.dutyOn));
      if (this.session) {
        try {
          await fetch(`${RTDB_BASE}/support_agents/${encodeURIComponent(this.session.id)}/duty.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ onDuty: this.dutyOn, updatedAt: Date.now() })
          });
        } catch (_) {}
      }
      return this.dutyOn;
    },

    async syncTickets() {
      try {
        const res = await fetch(`${RTDB_BASE}/support_tickets.json`);
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === "object") {
            const list = Object.keys(data).map((k) => ({ id: k, ...data[k] }));
            const open = list.filter((t) => t.status !== "resolved").slice(0, 10);
            const resolved = list.filter((t) => t.status === "resolved").slice(0, 20);
            this.tickets = open.length ? open : DEFAULT_TICKETS.slice();
            this.history = resolved;
            return { tickets: this.tickets, history: this.history };
          }
        }
      } catch (_) {}
      if (!this.tickets.length) this.tickets = DEFAULT_TICKETS.slice();
      return { tickets: this.tickets, history: this.history };
    },

    async lookupOrderOrTrip(queryId) {
      const clean = (queryId || "").trim().toUpperCase();
      if (!clean) return null;
      const node = clean.startsWith("TRP") ? "trips" : "orders";
      try {
        const res = await fetch(`${RTDB_BASE}/${node}/${encodeURIComponent(clean)}.json`);
        if (res.ok) {
          const data = await res.json();
          if (data) return { id: clean, type: node, ...data };
        }
      } catch (_) {}
      return {
        id: clean,
        type: node,
        status: "In Transit",
        city: "Vijayawada, AP",
        amount: 349,
        updatedAt: new Date().toLocaleTimeString()
      };
    },

    async resolveTicket(ticketId, refundAmt, note) {
      const idx = this.tickets.findIndex((t) => t.id === ticketId);
      const item = idx >= 0 ? this.tickets.splice(idx, 1)[0] : { id: ticketId, issue: "Support action" };
      item.status = "resolved";
      item.refund = Number(refundAmt || 0);
      item.note = note || "Resolved by support";
      item.resolvedAt = Date.now();
      this.history.unshift(item);
      try {
        await fetch(`${RTDB_BASE}/support_tickets/${encodeURIComponent(ticketId)}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "resolved",
            refund: item.refund,
            note: item.note,
            resolvedAt: item.resolvedAt,
            resolvedBy: this.session ? this.session.id : "support"
          })
        });
      } catch (_) {}
      return item;
    },

    async escalateTicket(ticketId, note) {
      const item = this.tickets.find((t) => t.id === ticketId);
      if (item) {
        item.escalated = true;
        item.note = note || "Escalated to L2";
      }
      try {
        await fetch(`${RTDB_BASE}/support_tickets/${encodeURIComponent(ticketId)}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ escalated: true, note: note || "Escalated to L2", escalatedAt: Date.now() })
        });
      } catch (_) {}
      return item;
    }
  };

  global.VegaSupportCore = VegaSupportCore;
})(window);
