(function (global) {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function showModal(title, html) {
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
  }

  function hideModal() {
    $("modal-backdrop").classList.add("hidden");
  }

  function updateDutyUI(on) {
    const lbl = $("duty-status-lbl");
    const btn = $("btn-duty-toggle");
    if (lbl) lbl.textContent = on ? "ON" : "OFF";
    if (btn) btn.classList.toggle("active", !!on);
  }

  function updateOtpQuotaUI() {
    const left = global.VegaSupportCore.getRemainingOtps();
    const el = $("otp-remaining");
    if (el) el.textContent = `Daily OTPs left: ${left}/3`;
  }

  function renderMetrics() {
    const core = global.VegaSupportCore;
    $("m-open").textContent = String(core.tickets.length);
    $("m-resolved").textContent = String(core.history.length);
    $("m-escalations").textContent = String(core.tickets.filter((t) => t.escalated).length);
    $("m-avg-resp").textContent = core.tickets.length ? "2m" : "0m";
    $("ticket-count").textContent = `${core.tickets.length}/10`;
  }

  function renderQueue() {
    const core = global.VegaSupportCore;
    const container = $("ticket-queue");
    if (!container) return;
    if (!core.tickets.length) {
      container.innerHTML = "<div class='empty-state'>No open tickets in queue.</div>";
      return;
    }
    container.innerHTML = core.tickets.slice(0, 10).map((t) => `
      <div class="ticket-item" data-id="${t.id}" data-order="${t.orderId || ""}">
        <div class="ticket-top">
          <strong>${t.id}</strong>
          <span class="badge">${t.role || "User"}${t.escalated ? " • ESCALATED" : ""}</span>
        </div>
        <div class="ticket-sub">${t.name || ""} • ${t.orderId || ""}</div>
        <div class="ticket-issue">${t.issue || ""}</div>
      </div>
    `).join("");

    container.querySelectorAll(".ticket-item").forEach((el) => {
      el.addEventListener("click", () => {
        $("res-ticket-id").value = el.getAttribute("data-id") || "";
        const ord = el.getAttribute("data-order");
        if (ord) $("lookup-id").value = ord;
      });
    });
  }

  function renderHistory() {
    const core = global.VegaSupportCore;
    const container = $("ticket-history");
    if (!container) return;
    if (!core.history.length) {
      container.innerHTML = "<div class='empty-state'>No resolved tickets yet.</div>";
      return;
    }
    container.innerHTML = core.history.slice(0, 15).map((t) => `
      <div class="history-item">
        <div><strong>${t.id}</strong> — ${t.note || "Resolved"}</div>
        <div class="muted">Refund: ₹${t.refund || 0}</div>
      </div>
    `).join("");
  }

  async function refreshDashboard() {
    await global.VegaSupportCore.syncTickets();
    renderMetrics();
    renderQueue();
    renderHistory();
  }

  function enterMainView() {
    $("auth-view").classList.add("hidden");
    $("main-view").classList.remove("hidden");
    updateDutyUI(global.VegaSupportCore.dutyOn);
    refreshDashboard();
  }

  function bindAuth() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.getAttribute("data-auth");
        $("auth-otp-box").classList.toggle("hidden", mode !== "otp");
        $("auth-pass-box").classList.toggle("hidden", mode !== "pass");
      });
    });

    $("btn-send-otp").addEventListener("click", async () => {
      const id = $("otp-identifier").value.trim();
      if (!id) {
        $("auth-status").textContent = "Enter mobile number or email.";
        return;
      }
      const res = await global.VegaSupportCore.sendOtp(id);
      updateOtpQuotaUI();
      if (res.ok) {
        $("otp-verify-row").classList.remove("hidden");
        $("auth-status").textContent = res.message || `OTP sent (${res.remaining} left today).`;
      } else {
        $("auth-status").textContent = res.error;
      }
    });

    $("btn-verify-otp").addEventListener("click", async () => {
      const id = $("otp-identifier").value.trim();
      const code = $("otp-code").value.trim();
      const res = await global.VegaSupportCore.verifyOtp(id, code);
      if (res.ok) {
        enterMainView();
      } else {
        $("auth-status").textContent = res.error;
      }
    });

    $("btn-login-pass").addEventListener("click", async () => {
      const u = $("login-user").value.trim();
      const p = $("login-pass").value;
      const res = await global.VegaSupportCore.loginWithPassword(u, p);
      if (res.ok) {
        enterMainView();
      } else {
        $("auth-status").textContent = res.error;
      }
    });
  }

  function bindHeaderAndActions() {
    $("btn-modal-close").addEventListener("click", hideModal);

    $("btn-menu").addEventListener("click", () => {
      const core = global.VegaSupportCore;
      const user = core.session ? core.session.name : "Guest";
      showModal("Support Menu", `
        <p><strong>Agent:</strong> ${user}</p>
        <p><strong>Brand:</strong> ${core.meta.brand}</p>
        <p><strong>Origin:</strong> ${core.meta.origin}</p>
        <button id="btn-logout-modal" class="btn-secondary">Sign Out</button>
      `);
      const out = $("btn-logout-modal");
      if (out) {
        out.addEventListener("click", () => {
          core.clearSession();
          hideModal();
          $("main-view").classList.add("hidden");
          $("auth-view").classList.remove("hidden");
        });
      }
    });

    $("btn-duty-toggle").addEventListener("click", async () => {
      const next = !global.VegaSupportCore.dutyOn;
      await global.VegaSupportCore.setDutyStatus(next);
      updateDutyUI(next);
    });

    $("btn-bell").addEventListener("click", () => {
      const count = global.VegaSupportCore.tickets.filter((t) => t.escalated).length;
      showModal("Alerts", `<p>${count} escalated ticket(s) require immediate attention.</p>`);
    });

    $("btn-help").addEventListener("click", () => {
      showModal("Support Desk Help", `
        <p>1. Tap any CMP-... ticket to load it into Resolution.</p>
        <p>2. Use Live Order/Trip Lookup for ORD-... or TRP-... IDs.</p>
        <p>3. Vega Drop • Maddineni Technologies • Made in India, Andhra Pradesh.</p>
      `);
    });

    $("btn-sync").addEventListener("click", refreshDashboard);

    $("btn-lookup").addEventListener("click", async () => {
      const q = $("lookup-id").value.trim();
      if (!q) return;
      const data = await global.VegaSupportCore.lookupOrderOrTrip(q);
      const box = $("lookup-result");
      box.classList.remove("hidden");
      box.innerHTML = data
        ? `<strong>${data.id}</strong> (${data.type}) — Status: ${data.status || "Active"} • ${data.city || "AP"} • ₹${data.amount || 0}`
        : "No record found.";
    });

    $("btn-resolve-ticket").addEventListener("click", async () => {
      const tid = $("res-ticket-id").value.trim();
      if (!tid) return;
      const refund = $("res-refund").value || 0;
      const note = $("res-note").value.trim();
      await global.VegaSupportCore.resolveTicket(tid, refund, note);
      $("res-ticket-id").value = "";
      $("res-refund").value = "";
      $("res-note").value = "";
      renderMetrics();
      renderQueue();
      renderHistory();
    });

    $("btn-escalate-ticket").addEventListener("click", async () => {
      const tid = $("res-ticket-id").value.trim();
      if (!tid) return;
      const note = $("res-note").value.trim();
      await global.VegaSupportCore.escalateTicket(tid, note);
      renderMetrics();
      renderQueue();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (global.VegaPermissions) {
      global.VegaPermissions.initSilent();
    }
    updateOtpQuotaUI();
    bindAuth();
    bindHeaderAndActions();
    if (global.VegaSupportCore.loadSession()) {
      enterMainView();
    }
  });
})(window);
