(function (global) {
  "use strict";

  var Core = global.VegaCustomerCore;
  var Perms = global.VegaPermissions;
  function $(id) { return document.getElementById(id); }
  var IMAGE_FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220"><rect width="320" height="220" fill="#fff7ed"/><path d="M110 84h100l12 100H98z" fill="#fed7aa"/><path d="M133 87V66a27 27 0 0 1 54 0v21" fill="none" stroke="#c2410c" stroke-width="10" stroke-linecap="round"/><circle cx="160" cy="132" r="8" fill="#c2410c"/></svg>'
  );

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeImageUrl(value, baseUrl) {
    var raw = String(value || "").trim();
    if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(raw)) return raw;
    try {
      var url = new URL(raw, baseUrl || global.location.href);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (e) { return ""; }
  }

  function productImageUrl(product) {
    var values = [product.imageUrl, product.image_url, product.image, product.images, product.thumbnail];
    for (var i = 0; i < values.length; i++) {
      var value = values[i];
      if (Array.isArray(value)) value = value[0];
      if (value && typeof value === "object") value = value.url || value.src || value.href;
      var url = safeImageUrl(value, product.sourceUrl);
      if (url) return url;
    }
    return "";
  }

  function renderFeaturedPromo() {
    var banner = Core.getState().settings.customerBanner;
    var rails = document.querySelectorAll(".promo-rail");
    if (!rails.length) return;
    if (!banner || banner.active === false) {
      document.querySelectorAll(".partner-promo-card").forEach(function (card) { card.remove(); });
      return;
    }
    var imageUrl = safeImageUrl(banner.imageUrl);
    var videoUrl = safeImageUrl(banner.videoUrl);
    var media = videoUrl
      ? '<video src="' + escapeHtml(videoUrl) + '" autoplay muted playsinline loop controls></video>'
      : (imageUrl ? '<img src="' + escapeHtml(imageUrl) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + IMAGE_FALLBACK + '\'">' : "");
    Array.prototype.forEach.call(rails, function (rail, index) {
      var old = rail.querySelector(".partner-promo-card");
      if (old) old.remove();
      var card = document.createElement("div");
      card.className = "promo-card partner-promo-card";
      card.innerHTML = '<div><strong>' + escapeHtml(banner.title || banner.tag || "Partner promotion") +
        '</strong><small>' + escapeHtml(banner.subtitle || "") + '</small></div>' + media;
      rail.appendChild(card);
      var video = card.querySelector("video");
      if (video && index === 0) {
        var playback = video.play();
        if (playback && playback.catch) playback.catch(function () {});
      }
    });
  }

  function openModal(title, html) {
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("modal-backdrop").classList.add("hidden");
  }

  function renderMetrics() {
    var st = Core.getState();
    var u = st.user || {};
    var active = st.orders.filter(function (o) { return o.status !== "DELIVERED" && o.status !== "CANCELLED"; });
    $("m-wallet").textContent = "₹" + Number(u.wallet || 0);
    $("hdr-wallet-value").textContent = String(Number(u.wallet || 0));
    $("m-active").textContent = String(active.length);
    $("m-total").textContent = String(st.orders.length);
    $("m-rewards").textContent = Number(u.rewards || 0) + " pts";
  }

  function renderCatalog() {
    var st = Core.getState();
    var q = ($("catalog-search").value || "").trim().toLowerCase();
    var isRp = st.category === "bike" || st.category === "parcel";
    $("ride-parcel-panel").classList.toggle("hidden", !isRp);
    $("rp-title").textContent = st.category === "bike" ? "Book Bike Ride" : "Send Parcel";
    $("catalog-panel").classList.toggle("hidden", isRp);
    $("cart-panel").classList.toggle("hidden", isRp);
    if (isRp) return;

    var categoryAliases = { grocery: ["grocery", "mart"], shopping: ["shopping", "shop"] };
    var acceptedCategories = categoryAliases[st.category] || [st.category];
    var matchesCategory = function (category) {
      var value = String(category || "").toLowerCase();
      return !value || acceptedCategories.some(function (alias) { return value.indexOf(alias) !== -1; });
    };
    var shops = st.shops.filter(function (s) {
      var catMatch = matchesCategory(s.category);
      var qMatch = !q || String(s.name || "").toLowerCase().indexOf(q) !== -1;
      return catMatch && qMatch;
    });
    $("shop-count").textContent = shops.length + " live";
    var items = st.products.filter(function (p) {
      var catMatch = matchesCategory(p.category) && p.active !== false;
      var qMatch = !q || (String(p.name || "").toLowerCase() + " " + String(p.shopName || "").toLowerCase()).indexOf(q) !== -1;
      return catMatch && qMatch;
    });

    if (!items.length && !shops.length) {
      $("catalog-list").innerHTML = '<div class="muted">No live shops or products found in Firebase RTDB for this category.</div>';
      return;
    }

    $("catalog-list").innerHTML = items.map(function (p) {
      var image = productImageUrl(p) || IMAGE_FALLBACK;
      return '<div class="item-card catalog-product">' +
        '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(p.name || "Product") + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\'' + IMAGE_FALLBACK + '\'">' +
        '<strong>' + escapeHtml(p.name || "Item") + '</strong><div class="muted">' + escapeHtml(p.shopName || "VEGA DROP") + ' • ₹' + Number(p.price || 0) + '</div>' +
        '<button class="btn primary" data-add="' + escapeHtml(p.id) + '">+ Add</button>' +
      '</div>';
    }).join("") || shops.map(function (s) {
      return '<div class="item-card catalog-product"><strong>' + escapeHtml(s.name || s.id) + '</strong><div class="muted">' + escapeHtml(s.address || "Andhra Pradesh") + ' • ' + (s.isOpen ? "OPEN" : "CLOSED") + '</div></div>';
    }).join("");
  }

  function renderCart() {
    var cart = Core.getState().cart;
    var count = cart.reduce(function (s, c) { return s + c.qty; }, 0);
    var total = cart.reduce(function (s, c) { return s + c.price * c.qty; }, 0);
    $("cart-count").textContent = String(count);
    $("cart-total").textContent = "₹" + total;
    $("cart-items").innerHTML = cart.length ? cart.map(function (c) {
      return '<div class="item-card row-between">' +
        '<div><strong>' + c.name + '</strong><div class="muted">₹' + c.price + ' × ' + c.qty + '</div></div>' +
        '<div class="row-gap">' +
          '<button class="btn" data-dec="' + c.id + '">-</button>' +
          '<button class="btn" data-inc="' + c.id + '">+</button>' +
        '</div>' +
      '</div>';
    }).join("") : '<div class="muted">Cart is empty.</div>';
  }

  function renderTrackingAndHistory() {
    var orders = Core.getState().orders;
    var active = orders.filter(function (o) { return o.status !== "DELIVERED" && o.status !== "CANCELLED"; });
    $("live-tracking-box").innerHTML = active.length ? active.map(function (o) {
      return '<div class="item-card">' +
        '<div class="row-between"><strong>' + o.id + '</strong><span>' + o.status + '</span></div>' +
        '<div class="muted">' + (o.category || "").toUpperCase() + ' • ₹' + Number(o.amount || 0) + ' • ' + (o.paymentMode || "COD") + '</div>' +
        '<div style="margin-top:6px;">Delivery OTP: <span class="otp-pill">' + (o.otp || "----") + '</span></div>' +
      '</div>';
    }).join("") : '<div class="muted">No active orders right now.</div>';

    var hist = orders.slice(0, 10);
    $("history-count").textContent = String(hist.length);
    $("order-history-list").innerHTML = hist.length ? hist.map(function (o) {
      return '<div class="item-card row-between">' +
        '<div><strong>' + o.id + '</strong><div class="muted">' + (o.category || "") + ' • ' + o.status + '</div></div>' +
        '<strong>₹' + Number(o.amount || 0) + '</strong>' +
      '</div>';
    }).join("") : '<div class="muted">No order history yet.</div>';
  }

  function refreshAll() {
    return Core.syncRtdb().then(function () {
      renderMetrics();
      renderCatalog();
      renderCart();
      renderTrackingAndHistory();
      renderFeaturedPromo();
    });
  }

  function enterApp() {
    $("auth-view").classList.add("hidden");
    $("main-view").classList.remove("hidden");
    if (Perms && Perms.initAll) {
      Perms.initAll().then(function () {
        updateLocationLabel();
      });
    }
    refreshAll();
  }

  function updateLocationLabel() {
    var gps = Perms && Perms.getState ? Perms.getState().gps : null;
    var mode = Core.getState().mode;
    if (gps && gps.ready) {
      $("mode-label").textContent = Number(gps.lat).toFixed(4) + ", " + Number(gps.lng).toFixed(4) + " • " + mode;
    } else {
      $("mode-label").textContent = "Location unavailable • " + mode;
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-auth]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-auth]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var mode = btn.getAttribute("data-auth");
        $("auth-otp-box").classList.toggle("hidden", mode !== "otp");
        $("auth-pass-box").classList.toggle("hidden", mode !== "pass");
      });
    });

    $("btn-send-otp").addEventListener("click", function () {
      Core.sendOtp($("otp-identifier").value.trim()).then(function (res) {
        $("otp-remaining").textContent = String(Core.getOtpRemaining());
        $("otp-verify-row").classList.remove("hidden");
        $("auth-status").textContent = res.message || "OTP sent to your WhatsApp.";
      }).catch(function (e) { $("auth-status").textContent = e.message; });
    });

    $("btn-verify-otp").addEventListener("click", function () {
      Core.verifyOtp($("otp-identifier").value.trim(), $("otp-code").value.trim()).then(enterApp)
        .catch(function (e) { $("auth-status").textContent = e.message; });
    });

    $("btn-login-pass").addEventListener("click", function () {
      Core.loginWithPassword($("login-user").value.trim(), $("login-pass").value).then(enterApp)
        .catch(function (e) { $("auth-status").textContent = e.message; });
    });

    document.querySelectorAll("[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-cat]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        Core.getState().category = btn.getAttribute("data-cat");
        renderCatalog();
      });
    });

    $("catalog-search").addEventListener("input", renderCatalog);
    $("btn-refresh-rtdb").addEventListener("click", refreshAll);

    $("catalog-list").addEventListener("click", function (e) {
      var id = e.target.getAttribute("data-add");
      if (!id) return;
      var item = Core.getState().products.find(function (p) { return p.id === id; });
      if (item) { Core.addToCart(item); renderCart(); }
    });

    $("cart-items").addEventListener("click", function (e) {
      var inc = e.target.getAttribute("data-inc");
      var dec = e.target.getAttribute("data-dec");
      if (inc) { Core.updateCartQty(inc, 1); renderCart(); }
      if (dec) { Core.updateCartQty(dec, -1); renderCart(); }
    });

    $("btn-book-rp").addEventListener("click", function () {
      var pickup = $("rp-pickup").value.trim();
      var drop = $("rp-drop").value.trim();
      if (!pickup || !drop) return openModal("Missing Details", "<p>Enter both pickup and drop locations.</p>");
      Core.placeOrder("COD", { pickupAddress: pickup, dropAddress: drop, notes: $("rp-notes").value.trim() }).then(function (ord) {
        if (Perms && Perms.playChime) Perms.playChime();
        openModal("Booking Confirmed", "<p>Order <strong>" + ord.id + "</strong> placed. Delivery OTP: <strong>" + ord.otp + "</strong></p>");
        refreshAll();
      });
    });

    $("btn-checkout").addEventListener("click", function () {
      var st = Core.getState();
      if (!st.cart.length) return openModal("Cart Empty", "<p>Add items before placing an order.</p>");
      var method = $("pay-method").value;
      Core.placeOrder(method, {}).then(function (ord) {
        if (Perms && Perms.playChime) Perms.playChime();
        var qrInfo = method === "UPI_QR" ? "<p>Pay ₹" + ord.amount + " to UPI ID: <strong>" + st.settings.upiId + "</strong></p>" : "";
        if (ord.settlementError) qrInfo += "<p class='muted'>Order placed, but automatic seller settlement needs review: " + escapeHtml(ord.settlementError) + "</p>";
        openModal("Order Placed", qrInfo + "<p>Order <strong>" + ord.id + "</strong> confirmed. Delivery OTP: <strong>" + ord.otp + "</strong></p>");
        refreshAll();
      });
    });

    $("btn-mode-toggle").addEventListener("click", function () {
      var st = Core.getState();
      st.mode = st.mode === "Delivery" ? "Pickup" : "Delivery";
      if (Perms && Perms.requestGps) {
        Perms.requestGps().then(updateLocationLabel);
      } else {
        $("mode-label").textContent = "Location unavailable • " + st.mode;
      }
    });

    $("btn-wallet-header").addEventListener("click", function () {
      var user = Core.getState().user || {};
      openModal("Vega Drop Wallet", "<p>Available balance: <strong>₹" + Number(user.wallet || 0) + "</strong></p><p class='muted'>Wallet top-up options are available from Wallet / UPI.</p>");
    });
    $("btn-wallet-upi").addEventListener("click", function () {
      $("btn-wallet-header").click();
    });

    $("btn-menu").addEventListener("click", function () {
      $("drawer").classList.remove("hidden");
    });

    $("btn-drawer-close").addEventListener("click", function () { $("drawer").classList.add("hidden"); });
    $("nav-logout").addEventListener("click", function () {
      Core.logout();
      $("drawer").classList.add("hidden");
      $("main-view").classList.add("hidden");
      $("auth-view").classList.remove("hidden");
    });

    $("nav-referral").addEventListener("click", function () {
      var user = Core.getState().user || {};
      openModal("Refer & Earn", "<p>Your Vega Drop referral code: <strong>" + escapeHtml(user.phone || user.id || "VEGA") + "</strong></p>");
      $("drawer").classList.add("hidden");
    });

    $("btn-bell").addEventListener("click", function () {
      openModal("Notifications", "<p>Live Firebase RTDB order updates appear here.</p>");
    });

    $("btn-help").addEventListener("click", function () {
      openModal("Vega Drop Help", "<p>Support for Bike Rides, Food, Grocery, Parcel &amp; Shopping Store.<br/>Maddineni Technologies • Andhra Pradesh</p>");
    });

    $("btn-modal-close").addEventListener("click", closeModal);
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("otp-remaining").textContent = String(Core.getOtpRemaining());
    bindEvents();
    if (Core.restoreSession()) enterApp();
  });
})(window);
