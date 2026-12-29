(function () {
  "use strict";

  var Core = window.VegaAdminCore;
  var activeOpsTab = "orders";
  function $(id) { return document.getElementById(id); }

  function openModal(title, html) {
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
  }
  function closeModal() { $("modal-backdrop").classList.add("hidden"); }

  function updateAuthUI() {
    var logged = Core.state.loggedIn;
    $("auth-view").classList.toggle("hidden", logged);
    $("main-view").classList.toggle("hidden", !logged);
    if ($("otp-remaining")) $("otp-remaining").textContent = "OTPs remaining today: " + Core.getRemainingOtps() + " / 3";
    if (logged) refreshDashboard();
  }

  function renderHeaderStatus() {
    var live = Core.state.systemLive;
    var btn = $("btn-sys-toggle");
    if ($("sys-status-lbl")) $("sys-status-lbl").textContent = live ? "LIVE" : "MAINTENANCE";
    if (btn) {
      btn.classList.toggle("is-live", live);
      btn.classList.toggle("is-maint", !live);
    }
  }

  function renderMetrics() {
    var m = Core.state.metrics;
    $("m-revenue").textContent = "₹" + m.revenue;
    $("m-riders").textContent = String(m.activeRiders);
    $("m-orders").textContent = String(m.liveOrders);
    $("m-shops").textContent = String(m.totalShops);
  }

  function renderOpsList() {
    var listEl = $("ops-list");
    var items = Core.state[activeOpsTab] || [];
    if (items.length === 0) {
      listEl.innerHTML = '<div class="empty-state">No ' + activeOpsTab + ' records found in Firebase RTDB.</div>';
      return;
    }
    listEl.innerHTML = items.slice(0, 20).map(function (it) {
      var title = it.name || it.shopName || it.customerName || it.id;
      var sub = activeOpsTab === "orders"
        ? ("Status: " + (it.status || "pending") + " • ₹" + (it.total || it.amount || 0))
        : ("Wallet: ₹" + (it.wallet || 0) + " • KYC: " + (it.kycStatus || (it.approved ? "approved" : "pending")));
      return '<div class="list-item"><div class="item-top"><strong>' + title + '</strong><span>' + it.id + '</span></div><div>' + sub + '</div></div>';
    }).join("");
  }

  function renderKycList() {
    var kycEl = $("kyc-list");
    var pending = [];
    Core.state.riders.forEach(function (r) {
      if (r.kycStatus !== "approved" && !r.approved) pending.push({ role: "riders", label: "Rider", item: r });
    });
    Core.state.shops.forEach(function (s) {
      if (s.kycStatus !== "approved" && !s.approved) pending.push({ role: "shops", label: "Shop", item: s });
    });
    if (pending.length === 0) {
      kycEl.innerHTML = '<div class="empty-state">All Rider &amp; Shop KYC applications are up to date.</div>';
      return;
    }
    kycEl.innerHTML = pending.map(function (p) {
      return '<div class="list-item"><div class="item-top"><strong>' + (p.item.name || p.item.shopName || p.item.id) + '</strong><span>' + p.label + '</span></div>' +
        '<div class="item-actions">' +
          '<button class="btn-ok" data-kyc="approved" data-role="' + p.role + '" data-uid="' + p.item.id + '">Approve</button>' +
          '<button class="btn-danger" data-kyc="rejected" data-role="' + p.role + '" data-uid="' + p.item.id + '">Reject</button>' +
        '</div></div>';
    }).join("");
  }

  function renderSettingsInputs() {
    var s = Core.state.settings;
    if ($("cfg-commission")) $("cfg-commission").value = s.commissionPct;
    if ($("cfg-base-fee")) $("cfg-base-fee").value = s.baseFee;
    if ($("cfg-per-km")) $("cfg-per-km").value = s.perKm;
    if ($("ref-bonus")) $("ref-bonus").value = s.referralBonus;
    if ($("ref-min-order")) $("ref-min-order").value = s.referralMinOrder;
    if ($("ref-terms")) $("ref-terms").value = s.referralTerms || "";
  }

  async function refreshDashboard() {
    try { await Core.syncFromFirebase(); } catch (e) {}
    renderHeaderStatus();
    renderMetrics();
    renderOpsList();
    renderKycList();
    renderSettingsInputs();
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-auth");
        document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        $("auth-otp-box").classList.toggle("hidden", mode !== "otp");
        $("auth-pass-box").classList.toggle("hidden", mode !== "pass");
      });
    });

    $("btn-send-otp").addEventListener("click", async function () {
      $("auth-status").textContent = "Sending OTP...";
      var res = await Core.sendOtp($("otp-identifier").value);
      $("otp-remaining").textContent = "OTPs remaining today: " + Core.getRemainingOtps() + " / 3";
      if (res.ok) {
        $("otp-verify-row").classList.remove("hidden");
        $("auth-status").textContent = res.message;
      } else {
        $("auth-status").textContent = res.error;
      }
    });

    $("btn-verify-otp").addEventListener("click", async function () {
      var res = await Core.verifyOtp($("otp-identifier").value, $("otp-code").value);
      $("auth-status").textContent = res.ok ? "Verified!" : res.error;
      if (res.ok) updateAuthUI();
    });

    $("btn-login-pass").addEventListener("click", async function () {
      $("auth-status").textContent = "Signing in...";
      var res = await Core.loginWithPassword($("login-user").value.trim(), $("login-pass").value);
      $("auth-status").textContent = res.ok ? "Signed in!" : res.error;
      if (res.ok) updateAuthUI();
    });

    $("btn-sys-toggle").addEventListener("click", async function () {
      if (!Core.state.loggedIn) return;
      await Core.toggleSystemMode();
      renderHeaderStatus();
    });

    $("btn-sync").addEventListener("click", refreshDashboard);

    $("ops-tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".ops-tab");
      if (!b) return;
      activeOpsTab = b.getAttribute("data-ops");
      document.querySelectorAll(".ops-tab").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      renderOpsList();
    });

    $("kyc-list").addEventListener("click", async function (e) {
      var b = e.target.closest("button[data-kyc]");
      if (!b) return;
      await Core.setKycStatus(b.getAttribute("data-role"), b.getAttribute("data-uid"), b.getAttribute("data-kyc"));
      refreshDashboard();
    });

    $("btn-save-fees").addEventListener("click", async function () {
      await Core.saveFeeSettings($("cfg-commission").value, $("cfg-base-fee").value, $("cfg-per-km").value);
      openModal("Saved", "<p>Commission &amp; Delivery Fee settings synced to Firebase RTDB.</p>");
    });

    $("btn-wal-apply").addEventListener("click", async function () {
      var res = await Core.adjustWallet($("wal-role").value, $("wal-uid").value.trim(), $("wal-type").value, $("wal-amount").value, $("wal-note").value);
      if (res.ok) {
        openModal("Wallet Updated", "<p>New wallet balance: ₹" + res.balance + "</p>");
        refreshDashboard();
      } else {
        openModal("Wallet Error", "<p>" + res.error + "</p>");
      }
    });

    $("btn-save-ref").addEventListener("click", async function () {
      await Core.saveReferralTerms($("ref-bonus").value, $("ref-min-order").value, $("ref-terms").value);
      openModal("Saved", "<p>Referral terms synced to Firebase RTDB.</p>");
    });

    $("btn-menu").addEventListener("click", function () {
      openModal("Vega Drop Admin", "<p>Maddineni Technologies • Made in India, Andhra Pradesh</p>" +
        (Core.state.loggedIn ? '<button id="m-logout" class="btn-danger">Sign Out</button>' : ""));
      if ($("m-logout")) $("m-logout").onclick = function () { Core.logout(); closeModal(); updateAuthUI(); };
    });

    $("btn-bell").addEventListener("click", function () {
      openModal("Platform Alerts", "<p>Live Orders: " + Core.state.metrics.liveOrders + " | Active Riders: " + Core.state.metrics.activeRiders + "</p>");
    });

    $("btn-help").addEventListener("click", function () {
      openModal("Admin Help", "<p>Use System LIVE/MAINTENANCE toggle for platform-wide control. All fee, wallet, KYC, and referral updates sync directly to Firebase RTDB.</p>");
    });

    $("btn-modal-close").addEventListener("click", closeModal);
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    updateAuthUI();
  });
})();
