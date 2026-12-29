(function () {
  "use strict";

  var Core = window.VegaShopCore;
  function $(id) { return document.getElementById(id); }

  function openModal(title, html) {
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("modal-backdrop").classList.add("hidden");
  }

  function updateAuthUI() {
    var logged = Core.state.loggedIn;
    $("auth-view").classList.toggle("hidden", logged);
    $("main-view").classList.toggle("hidden", !logged);
    if ($("otp-remaining")) {
      $("otp-remaining").textContent = "OTPs remaining today: " + Core.getRemainingOtps() + " / 3";
    }
    if (logged) {
      refreshDashboard();
    }
  }

  function renderHeaderStatus() {
    var open = Core.state.isOpen;
    var btn = $("btn-shop-toggle");
    var lbl = $("shop-status-lbl");
    if (lbl) lbl.textContent = open ? "OPEN" : "CLOSED";
    if (btn) {
      btn.classList.toggle("is-open", open);
      btn.classList.toggle("is-closed", !open);
    }
  }

  function renderCategories() {
    var wrap = $("shop-cats");
    if (!wrap) return;
    var boxes = wrap.querySelectorAll('input[type="checkbox"]');
    boxes.forEach(function (cb) {
      cb.checked = Core.state.categories.indexOf(cb.value) !== -1;
    });
  }

  function renderMetrics() {
    var m = Core.state.metrics;
    if ($("m-sales")) $("m-sales").textContent = "₹" + m.sales;
    if ($("m-wallet")) $("m-wallet").textContent = "₹" + m.wallet;
    if ($("m-orders")) $("m-orders").textContent = String(m.activeOrders);
    if ($("m-payout")) $("m-payout").textContent = "₹" + m.payout;
  }

  function renderIncomingQueue() {
    var qEl = $("incoming-queue");
    var cntEl = $("queue-count");
    if (!qEl) return;
    var incoming = Core.state.orders.filter(function (o) {
      return o.status === "pending" || o.status === "placed" || o.status === "new";
    }).slice(0, 10);
    if (cntEl) cntEl.textContent = String(incoming.length);
    if (incoming.length === 0) {
      qEl.innerHTML = '<div class="empty-state">No incoming customer orders right now. Sync with Firebase RTDB to check live orders.</div>';
      return;
    }
    qEl.innerHTML = incoming.map(function (o) {
      var itemsTxt = Array.isArray(o.items) ? o.items.map(function (it) { return (it.name || it) + (it.qty ? " x" + it.qty : ""); }).join(", ") : (o.summary || "Order items");
      return '<div class="order-card" data-id="' + o.id + '">' +
        '<div class="order-top"><strong>' + o.id + '</strong><span>₹' + (o.total || o.amount || 0) + '</span></div>' +
        '<div class="order-meta">' + (o.customerName || "Customer") + ' • ' + itemsTxt + '</div>' +
        '<div class="order-actions">' +
          '<button class="btn-accept" data-action="accept" data-id="' + o.id + '">Accept</button>' +
          '<button class="btn-reject" data-action="reject" data-id="' + o.id + '">Reject</button>' +
        '</div></div>';
    }).join("");
  }

  function renderPrepList() {
    var pEl = $("prep-list");
    if (!pEl) return;
    var active = Core.state.orders.filter(function (o) {
      return ["Accepted", "Preparing", "Ready for Rider Pickup", "Handed Over"].indexOf(o.status) !== -1;
    });
    if (active.length === 0) {
      pEl.innerHTML = '<div class="empty-state">No orders in preparation flow.</div>';
      return;
    }
    pEl.innerHTML = active.map(function (o) {
      var nextBtn = "";
      if (o.status === "Accepted") {
        nextBtn = '<button class="btn-step" data-next="Preparing" data-id="' + o.id + '">Start Preparing</button>';
      } else if (o.status === "Preparing") {
        nextBtn = '<button class="btn-step" data-next="Ready for Rider Pickup" data-id="' + o.id + '">Mark Ready for Rider Pickup</button>';
      } else if (o.status === "Ready for Rider Pickup") {
        nextBtn = '<div class="otp-handover"><input type="text" maxlength="4" placeholder="Rider OTP" class="rider-otp-inp" id="otp-' + o.id + '" />' +
          '<button class="btn-step" data-next="Handed Over" data-id="' + o.id + '">Confirm Handed Over</button></div>';
      }
      return '<div class="prep-card">' +
        '<div class="order-top"><strong>' + o.id + '</strong><span class="badge">' + o.status + '</span></div>' +
        '<div class="order-meta">Rider Pickup OTP: <b>' + (o.riderOtp || "----") + '</b> • ₹' + (o.total || o.amount || 0) + '</div>' +
        nextBtn + '</div>';
    }).join("");
  }

  function renderCatalog() {
    var cEl = $("catalog-items");
    if (!cEl) return;
    if (Core.state.products.length === 0) {
      cEl.innerHTML = '<div class="empty-state">No products added yet. Add your first item above.</div>';
      return;
    }
    cEl.innerHTML = Core.state.products.map(function (p) {
      return '<div class="catalog-row">' +
        '<div><strong>' + p.name + '</strong> <small>(' + p.category + ')</small> — ₹' + p.price + '</div>' +
        '<div class="cat-actions">' +
          '<button data-toggle-prod="' + p.id + '" data-avail="' + (!p.available) + '">' + (p.available ? "In Stock" : "Out") + '</button>' +
          '<button data-del-prod="' + p.id + '">Delete</button>' +
        '</div></div>';
    }).join("");
  }

  async function refreshDashboard() {
    try {
      await Core.syncFromFirebase();
    } catch (e) {}
    renderHeaderStatus();
    renderCategories();
    renderMetrics();
    renderIncomingQueue();
    renderPrepList();
    renderCatalog();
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

    if ($("btn-send-otp")) {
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
    }

    if ($("btn-verify-otp")) {
      $("btn-verify-otp").addEventListener("click", async function () {
        var res = await Core.verifyOtp($("otp-identifier").value, $("otp-code").value);
        $("auth-status").textContent = res.ok ? "Verified!" : res.error;
        if (res.ok) updateAuthUI();
      });
    }

    if ($("btn-login-pass")) {
      $("btn-login-pass").addEventListener("click", async function () {
        $("auth-status").textContent = "Signing in...";
        var res = await Core.loginWithPassword($("login-user").value.trim(), $("login-pass").value);
        $("auth-status").textContent = res.ok ? "Signed in!" : res.error;
        if (res.ok) updateAuthUI();
      });
    }

    if ($("btn-shop-toggle")) {
      $("btn-shop-toggle").addEventListener("click", async function () {
        if (!Core.state.loggedIn) return;
        if (!Core.state.isOpen) {
          var res = await Core.setShopOpen(true);
          if (!res.ok) openModal("Category Required", "<p>" + res.error + "</p>");
          renderHeaderStatus();
        } else {
          openModal("Keep Your Shop Thriving!",
            "<p>Customers in Andhra Pradesh are actively browsing Vega Drop. Stay OPEN to catch more orders, or confirm below to close your shop for now.</p>" +
            '<div class="modal-actions">' +
              '<button id="m-keep-open" class="btn-primary">Keep Shop OPEN</button>' +
              '<button id="m-confirm-close" class="btn-danger">Confirm Close</button>' +
            "</div>");
          $("m-keep-open").onclick = closeModal;
          $("m-confirm-close").onclick = async function () {
            await Core.setShopOpen(false);
            renderHeaderStatus();
            closeModal();
          };
        }
      });
    }

    if ($("shop-cats")) {
      $("shop-cats").addEventListener("change", function () {
        var selected = [];
        $("shop-cats").querySelectorAll('input[type="checkbox"]:checked').forEach(function (cb) {
          selected.push(cb.value);
        });
        Core.setCategories(selected);
        renderHeaderStatus();
      });
    }

    if ($("btn-sync")) $("btn-sync").addEventListener("click", refreshDashboard);

    if ($("incoming-queue")) {
      $("incoming-queue").addEventListener("click", async function (e) {
        var btn = e.target.closest("button[data-action]");
        if (!btn) return;
        var id = btn.getAttribute("data-id");
        var act = btn.getAttribute("data-action");
        if (act === "accept") await Core.acceptOrder(id);
        if (act === "reject") await Core.rejectOrder(id, "Shop unavailable");
        refreshDashboard();
      });
    }

    if ($("prep-list")) {
      $("prep-list").addEventListener("click", async function (e) {
        var btn = e.target.closest("button[data-next]");
        if (!btn) return;
        var id = btn.getAttribute("data-id");
        var next = btn.getAttribute("data-next");
        var otpEl = $("otp-" + id);
        var res = await Core.advanceOrderStatus(id, next, otpEl ? otpEl.value : "");
        if (!res.ok) openModal("Handover Check", "<p>" + res.error + "</p>");
        refreshDashboard();
      });
    }

    if ($("btn-add-product")) {
      $("btn-add-product").addEventListener("click", async function () {
        var res = await Core.addProduct($("prod-name").value, $("prod-price").value, $("prod-cat").value);
        if (!res.ok) {
          openModal("Catalog", "<p>" + res.error + "</p>");
        } else {
          $("prod-name").value = "";
          $("prod-price").value = "";
          refreshDashboard();
        }
      });
    }

    if ($("catalog-items")) {
      $("catalog-items").addEventListener("click", async function (e) {
        var tBtn = e.target.closest("button[data-toggle-prod]");
        if (tBtn) {
          await Core.toggleProduct(tBtn.getAttribute("data-toggle-prod"), tBtn.getAttribute("data-avail") === "true");
          refreshDashboard();
        }
        var dBtn = e.target.closest("button[data-del-prod]");
        if (dBtn) {
          await Core.deleteProduct(dBtn.getAttribute("data-del-prod"));
          refreshDashboard();
        }
      });
    }

    if ($("btn-menu")) {
      $("btn-menu").addEventListener("click", function () {
        openModal("Vega Drop Shop Menu",
          "<p><strong>" + Core.state.shopName + "</strong></p>" +
          "<p>Made in India, Andhra Pradesh • Maddineni Technologies</p>" +
          (Core.state.loggedIn ? '<button id="m-logout" class="btn-danger">Sign Out</button>' : ""));
        if ($("m-logout")) {
          $("m-logout").onclick = function () { Core.logout(); closeModal(); updateAuthUI(); };
        }
      });
    }

    if ($("btn-bell")) {
      $("btn-bell").addEventListener("click", function () {
        openModal("Live Alerts", "<p>Active incoming orders: " + Core.state.metrics.activeOrders + "</p>");
      });
    }

    if ($("btn-help")) {
      $("btn-help").addEventListener("click", function () {
        openModal("Partner Help", "<p>Ensure at least 1 category is checked before switching Shop status to OPEN. Verify the 4-digit Rider OTP before marking an order Handed Over.</p>");
      });
    }

    if ($("btn-modal-close")) $("btn-modal-close").addEventListener("click", closeModal);
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    updateAuthUI();
  });
})();
