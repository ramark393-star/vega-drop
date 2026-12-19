import fs from 'fs';

const customerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Order Food, Grocery, Shops, Rides &amp; Porter</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row" style="flex-wrap:wrap">
      <a href="index.html" class="vd-brand">🚀 Vega Drop <span class="vd-brand-badge">Made in India</span></a>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <button id="lang-btn" class="vd-btn vd-btn-outline vd-btn-sm" onclick="toggleLang()">EN / తెలుగు</button>
        <button class="vd-btn vd-btn-primary vd-btn-sm" onclick="topUpWallet()">💳 <span id="wallet-bal">₹0</span></button>
        <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live</div>
      </div>
    </div>
    <div class="vd-topbar-row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
      <div style="display:flex;gap:6px;flex:1;min-width:220px">
        <input id="cust-addr" class="vd-input" style="padding:7px 10px;font-size:.84rem" placeholder="Delivery Address or PIN (e.g. 520001)" value="Vijayawada - 520001" />
        <button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="detectGPS()">📍 GPS</button>
      </div>
      <input id="cust-search" class="vd-input" style="flex:1;min-width:180px;padding:7px 10px;font-size:.84rem" placeholder="Search food, grocery, shops..." oninput="render(VegaCore.getState())" />
    </div>
  </header>

  <main class="vd-container">
    <div class="vd-tabs" id="svc-tabs">
      <button class="vd-tab active" onclick="setService('Food & Restaurants',this)">🍛 <span data-i18n="food">Food &amp; Restaurants</span></button>
      <button class="vd-tab" onclick="setService('Grocery & Mart',this)">🥬 <span data-i18n="grocery">Grocery &amp; Mart</span></button>
      <button class="vd-tab" onclick="setService('Local Shops',this)">🛍️ <span data-i18n="shops">Local Shops</span></button>
      <button class="vd-tab" onclick="setService('Bike/Auto/Cab Ride',this)">🚕 <span data-i18n="ride">Bike/Auto/Cab Ride</span></button>
      <button class="vd-tab" onclick="setService('Porter Parcel Pickup/Drop',this)">📦 <span data-i18n="porter">Porter Parcel Pickup/Drop</span></button>
    </div>

    <section id="view-explore">
      <div id="catalog-area"></div>
      <div id="booking-area" style="display:none"></div>
    </section>

    <section id="view-orders" style="display:none">
      <h2 style="margin-top:0" data-i18n="ordersTitle">Live Orders &amp; Order History</h2>
      <div id="orders-list"></div>
    </section>
  </main>

  <div id="cart-drawer-bg" class="vd-drawer-bg" onclick="if(event.target===this)toggleCart(false)">
    <div class="vd-drawer">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">🛒 Your Cart</h3>
        <button class="vd-btn vd-btn-outline vd-btn-sm" onclick="toggleCart(false)">✕ Close</button>
      </div>
      <div id="cart-body"></div>
    </div>
  </div>

  <nav class="vd-bottom-nav">
    <button class="vd-nav-item active" onclick="switchView('explore',this)"><span>🧭</span>Explore</button>
    <button class="vd-nav-item" onclick="toggleCart(true)"><span>🛒</span>Cart (<span id="cart-count">0</span>)</button>
    <button class="vd-nav-item" onclick="switchView('orders',this)"><span>📦</span>Orders</button>
    <a class="vd-nav-item" href="support.html"><span>🎧</span>Support</a>
  </nav>

  <script>
    const FALLBACK_IMG = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="%23e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%230f172a" font-family="sans-serif" font-size="22" font-weight="bold">Vega Drop</text></svg>';
    let curService = "Food & Restaurants";
    let curView = "explore";
    let lang = "en";
    let cart = JSON.parse(localStorage.getItem("vd_cust_cart") || "[]");
    let wallet = Number(localStorage.getItem("vd_cust_wallet") || "0");
    const CUST_ID = localStorage.getItem("vd_cust_id") || (() => {
      const id = VegaCore.uid("CUST");
      localStorage.setItem("vd_cust_id", id);
      return id;
    })();

    const I18N = {
      en: { food: "Food & Restaurants", grocery: "Grocery & Mart", shops: "Local Shops", ride: "Bike/Auto/Cab Ride", porter: "Porter Parcel Pickup/Drop", ordersTitle: "Live Orders & Order History" },
      te: { food: "ఆహారం & రెస్టారెంట్లు", grocery: "కిరాణా & మార్ట్", shops: "స్థానిక దుకాణాలు", ride: "బైక్ / ఆటో / క్యాబ్", porter: "పోర్టర్ పార్సెల్", ordersTitle: "లైవ్ ఆర్డర్లు & చరిత్ర" }
    };

    function toggleLang() {
      lang = lang === "en" ? "te" : "en";
      document.querySelectorAll("[data-i18n]").forEach(el => {
        const k = el.getAttribute("data-i18n");
        if (I18N[lang][k]) el.textContent = I18N[lang][k];
      });
      VegaCore.toast(lang === "te" ? "తెలుగు భాష ఎంచుకోబడింది" : "Switched to English");
    }

    function updateWalletUI() {
      document.getElementById("wallet-bal").textContent = VegaCore.fmtINR(wallet);
      document.getElementById("cart-count").textContent = cart.reduce((s, c) => s + c.qty, 0);
    }

    function topUpWallet() {
      const amt = Number(prompt("Add money to Vega Wallet (₹):", "500"));
      if (amt > 0) {
        wallet += amt;
        localStorage.setItem("vd_cust_wallet", String(wallet));
        updateWalletUI();
        VegaCore.toast("Added " + VegaCore.fmtINR(amt) + " to Vega Wallet");
      }
    }

    function detectGPS() {
      if (!navigator.geolocation) { VegaCore.toast("GPS not supported, enter PIN manually", true); return; }
      navigator.geolocation.getCurrentPosition(pos => {
        document.getElementById("cust-addr").value = "GPS (" + pos.coords.latitude.toFixed(4) + ", " + pos.coords.longitude.toFixed(4) + ")";
        VegaCore.toast("GPS location updated");
      }, () => VegaCore.toast("Unable to read GPS, please type address/PIN", true));
    }

    function switchView(v, btn) {
      curView = v;
      document.getElementById("view-explore").style.display = v === "explore" ? "block" : "none";
      document.getElementById("view-orders").style.display = v === "orders" ? "block" : "none";
      document.querySelectorAll(".vd-bottom-nav .vd-nav-item").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      render(VegaCore.getState());
    }

    function setService(svc, btn) {
      curService = svc;
      document.querySelectorAll("#svc-tabs .vd-tab").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      switchView("explore");
    }

    function addToCart(itemId) {
      const state = VegaCore.getState();
      const it = (state.items || {})[itemId];
      if (!it) return;
      const ex = cart.find(c => c.itemId === itemId);
      if (ex) ex.qty += 1;
      else cart.push({ itemId, shopId: it.shopId, name: it.name, basePrice: Number(it.basePrice), qty: 1 });
      localStorage.setItem("vd_cust_cart", JSON.stringify(cart));
      updateWalletUI();
      VegaCore.toast("Added " + it.name + " to cart");
    }

    function chgQty(idx, delta) {
      cart[idx].qty += delta;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
      localStorage.setItem("vd_cust_cart", JSON.stringify(cart));
      updateWalletUI();
      renderCart();
    }

    function toggleCart(open) {
      document.getElementById("cart-drawer-bg").classList.toggle("open", open);
      if (open) renderCart();
    }

    function renderCart() {
      const body = document.getElementById("cart-body");
      if (!cart.length) { body.innerHTML = '<div class="vd-empty">Your cart is empty. Add items from live stores!</div>'; return; }
      const km = Number((document.getElementById("cart-km") && document.getElementById("cart-km").value) || 3);
      const fee = VegaCore.calcDeliveryBreakdown(km);
      let itemTotal = 0;
      let baseTotal = 0;
      const rows = cart.map((c, idx) => {
        const custUnit = VegaCore.applyHiddenMarkup(c.basePrice);
        itemTotal += custUnit * c.qty;
        baseTotal += Number(c.basePrice) * c.qty;
        return \`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--vd-border)">
          <div><strong>\${VegaCore.esc(c.name)}</strong><br><small>\${VegaCore.fmtINR(custUnit)} × \${c.qty}</small></div>
          <div style="display:flex;gap:6px;align-items:center">
            <button class="vd-btn vd-btn-outline vd-btn-sm" onclick="chgQty(\${idx},-1)">-</button>
            <strong>\${c.qty}</strong>
            <button class="vd-btn vd-btn-outline vd-btn-sm" onclick="chgQty(\${idx},1)">+</button>
          </div>
        </div>\`;
      }).join("");
      const grandTotal = itemTotal + fee.totalDeliveryFee;
      body.innerHTML = rows + \`
        <label class="vd-label">Estimated Distance (km)</label>
        <input id="cart-km" type="number" min="1" max="40" class="vd-input" value="\${km}" onchange="renderCart()" />
        <div class="vd-fare-box">
          <div>Items Subtotal: <strong>\${VegaCore.fmtINR(itemTotal)}</strong></div>
          <div>Base Delivery Fee: <strong>\${VegaCore.fmtINR(fee.baseFee)}</strong></div>
          <div>Distance Fare (\${fee.km} km × \${VegaCore.fmtINR(fee.perKm)}/km): <strong>\${VegaCore.fmtINR(fee.distanceFee)}</strong></div>
          <div style="margin-top:6px;font-size:.98rem;border-top:1px solid #cbd5e1;padding-top:6px">Grand Total: <strong>\${VegaCore.fmtINR(grandTotal)}</strong></div>
        </div>
        <label class="vd-label">Payment Method</label>
        <select id="cart-pay" class="vd-select">
          <option value="UPI">UPI Instant</option>
          <option value="COD">Cash on Delivery</option>
          <option value="Wallet">Vega Wallet (\${VegaCore.fmtINR(wallet)})</option>
        </select>
        <button class="vd-btn vd-btn-primary" style="width:100%;margin-top:12px" onclick="placeCartOrder(\${itemTotal},\${baseTotal},\${km})">Place Order • \${VegaCore.fmtINR(grandTotal)}</button>\`;
    }

    async function placeCartOrder(itemTotal, baseTotal, km) {
      const pay = document.getElementById("cart-pay").value;
      const fee = VegaCore.calcDeliveryBreakdown(km);
      const total = itemTotal + fee.totalDeliveryFee;
      if (pay === "Wallet") {
        if (wallet < total) { VegaCore.toast("Insufficient Wallet balance", true); return; }
        wallet -= total;
        localStorage.setItem("vd_cust_wallet", String(wallet));
      }
      const id = VegaCore.uid("ORD");
      const otp = VegaCore.genOtp4();
      const firstShopId = cart[0].shopId;
      const shop = (VegaCore.getState().shops || {})[firstShopId] || {};
      const order = {
        id, customerId: CUST_ID, customerName: "Customer " + CUST_ID.slice(-4),
        shopId: firstShopId, shopName: shop.shopName || "Partner Store",
        pickupAddress: shop.address || "Store Location",
        dropAddress: document.getElementById("cust-addr").value.trim() || "Customer Location",
        serviceType: curService, items: cart.slice(), distanceKm: km,
        itemTotal, shopPayout: baseTotal,
        platformCommission: Math.max(0, itemTotal - baseTotal),
        deliveryFee: fee.totalDeliveryFee, riderPayout: fee.riderPayout,
        platformDeliveryShare: fee.platformBase, total, paymentMethod: pay,
        otp, status: "Placed", createdAt: Date.now()
      };
      await VegaCore.patchPath("orders/" + id, order);
      cart = [];
      localStorage.setItem("vd_cust_cart", "[]");
      updateWalletUI();
      toggleCart(false);
      switchView("orders");
      VegaCore.toast("Order " + id + " placed! OTP: " + otp);
    }

    async function bookMobilityOrder() {
      const pickup = document.getElementById("mob-pickup").value.trim();
      const drop = document.getElementById("mob-drop").value.trim();
      const km = Math.max(1, Number(document.getElementById("mob-km").value || 4));
      const vtype = document.getElementById("mob-type").value;
      if (!pickup || !drop) { VegaCore.toast("Enter pickup and drop addresses", true); return; }
      const fee = VegaCore.calcDeliveryBreakdown(km);
      const id = VegaCore.uid("ORD");
      const otp = VegaCore.genOtp4();
      const order = {
        id, customerId: CUST_ID, customerName: "Customer " + CUST_ID.slice(-4),
        shopId: "MOBILITY", shopName: curService + " (" + vtype + ")",
        pickupAddress: pickup, dropAddress: drop,
        serviceType: curService + " • " + vtype,
        items: [{ name: vtype + " Trip (" + km + " km)", qty: 1 }],
        distanceKm: km, itemTotal: 0, shopPayout: 0, platformCommission: 0,
        deliveryFee: fee.totalDeliveryFee, riderPayout: fee.riderPayout,
        platformDeliveryShare: fee.platformBase, total: fee.totalDeliveryFee,
        paymentMethod: "UPI / Cash", otp, status: "Placed", createdAt: Date.now()
      };
      await VegaCore.patchPath("orders/" + id, order);
      switchView("orders");
      VegaCore.toast("Booked " + id + "! Share OTP " + otp + " with Captain");
    }

    async function raiseTicket(orderId) {
      const summary = prompt("Describe your issue for " + orderId + ":", "Delivery / Item Support Needed");
      if (!summary) return;
      const tid = await VegaBridge.reportIssue(orderId, "customer", summary, "");
      VegaCore.toast("Ticket " + tid + " created!");
      if (confirm("Ticket " + tid + " created. Open Support Center now?")) {
        location.href = "support.html?ticket=" + encodeURIComponent(tid);
      }
    }

    function render(state) {
      updateWalletUI();
      const isMobility = curService.includes("Ride") || curService.includes("Porter");
      const catArea = document.getElementById("catalog-area");
      const bookArea = document.getElementById("booking-area");

      if (isMobility) {
        catArea.style.display = "none";
        bookArea.style.display = "block";
        const cfg = VegaCore.getConfig();
        const fee = VegaCore.calcDeliveryBreakdown(4);
        bookArea.innerHTML = \`<div class="vd-card" style="max-width:560px">
          <h2 style="margin-top:0">\${VegaCore.esc(curService)}</h2>
          <label class="vd-label">Pickup Address</label>
          <input id="mob-pickup" class="vd-input" value="\${VegaCore.esc(document.getElementById('cust-addr').value)}" />
          <label class="vd-label">Drop Address</label>
          <input id="mob-drop" class="vd-input" placeholder="Enter destination address" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div><label class="vd-label">Distance (km)</label><input id="mob-km" type="number" min="1" value="4" class="vd-input" oninput="document.getElementById('mob-est').textContent=VegaCore.fmtINR(VegaCore.calcDeliveryBreakdown(this.value).totalDeliveryFee)" /></div>
            <div><label class="vd-label">Vehicle / Parcel</label><select id="mob-type" class="vd-select">\${curService.includes('Ride') ? '<option>Bike</option><option>Auto</option><option>Cab</option>' : '<option>2-Wheeler Parcel</option><option>Mini Truck</option>'}</select></div>
          </div>
          <div class="vd-fare-box">
            Base Fare: \${VegaCore.fmtINR(cfg.baseDeliveryFee)} + \${VegaCore.fmtINR(cfg.perKmRate)}/km<br>
            Estimated Total: <strong id="mob-est">\${VegaCore.fmtINR(fee.totalDeliveryFee)}</strong>
          </div>
          <button class="vd-btn vd-btn-primary" style="width:100%" onclick="bookMobilityOrder()">Book Now</button>
        </div>\`;
      } else {
        bookArea.style.display = "none";
        catArea.style.display = "block";
        const q = (document.getElementById("cust-search").value || "").toLowerCase();
        const shops = state.shops || {};
        const items = Object.values(state.items || {}).filter(it => {
          const sh = shops[it.shopId];
          if (!sh || sh.status !== "approved" || !it.approved || it.inStock === false) return false;
          if (sh.category !== curService) return false;
          if (q && !(it.name + " " + sh.shopName).toLowerCase().includes(q)) return false;
          return true;
        });
        const cfg = VegaCore.getConfig();
        if (!items.length) {
          catArea.innerHTML = '<div class="vd-empty"><h3>No live stores or items in ' + VegaCore.esc(curService) + ' yet</h3><p>Approved partners and menu items appear here in real time.</p></div>';
        } else {
          catArea.innerHTML = '<div class="vd-grid">' + items.map(it => {
            const sh = shops[it.shopId] || {};
            const price = VegaCore.applyHiddenMarkup(it.basePrice);
            return \`<div class="vd-card vd-card-hover">
              <img class="vd-prod-img" src="\${VegaCore.esc(it.imageUrl || FALLBACK_IMG)}" alt="\${VegaCore.esc(it.name)}" />
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span class="vd-badge vd-badge-green">4.8 ★</span>
                <span class="vd-badge vd-badge-amber">20–30 min</span>
              </div>
              <h3 style="margin:4px 0;font-size:1rem">\${VegaCore.esc(it.name)}</h3>
              <div style="color:var(--vd-muted);font-size:.82rem;margin-bottom:6px">\${VegaCore.esc(sh.shopName)} • \${VegaCore.esc(it.category || curService)}</div>
              <div style="font-size:.76rem;color:var(--vd-muted);margin-bottom:8px">Delivery: \${VegaCore.fmtINR(cfg.baseDeliveryFee)} base + \${VegaCore.fmtINR(cfg.perKmRate)}/km</div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="font-size:1.1rem">\${VegaCore.fmtINR(price)}</strong>
                <button class="vd-btn vd-btn-primary vd-btn-sm" onclick="addToCart('\${VegaCore.esc(it.id)}')">+ Add</button>
              </div>
            </div>\`;
          }).join("") + '</div>';
        }
      }

      const myOrders = Object.values(state.orders || {}).filter(o => o.customerId === CUST_ID).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const ordBox = document.getElementById("orders-list");
      if (!myOrders.length) {
        ordBox.innerHTML = '<div class="vd-empty">No orders yet. Place an order or book a ride from Explore!</div>';
      } else {
        const steps = VegaBridge.ORDER_STEPS;
        ordBox.innerHTML = myOrders.map(o => {
          const idx = steps.indexOf(o.status);
          return \`<div class="vd-card" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
              <strong>\${VegaCore.esc(o.id)} — \${VegaCore.esc(o.shopName)}</strong>
              <span class="vd-badge vd-badge-blue">\${VegaCore.esc(o.status)}</span>
            </div>
            <div style="margin:8px 0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <span>Total: <strong>\${VegaCore.fmtINR(o.total)}</strong> (\${VegaCore.esc(o.paymentMethod)})</span>
              <span>Delivery OTP: <span class="vd-otp-box">\${VegaCore.esc(o.otp)}</span></span>
            </div>
            <div class="vd-steps">
              \${steps.map((st, i) => '<div class="vd-step ' + (i < idx ? 'done' : (i === idx ? 'active' : '')) + '">' + st + '</div>').join("")}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
              <small style="color:var(--vd-muted)">\${VegaCore.esc(o.dropAddress)}</small>
              <button class="vd-btn vd-btn-outline vd-btn-sm" onclick="raiseTicket('\${VegaCore.esc(o.id)}')">⚠️ Report Issue (CMP)</button>
            </div>
          </div>\`;
        }).join("");
      }
    }

    VegaBridge.init("customer", render);
  </script>
</body>
</html>
`;

const shopHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Restaurant &amp; Store Partner</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row">
      <a href="index.html" class="vd-brand">🏪 Vega Drop Partner <span class="vd-brand-badge">Made in India</span></a>
      <div style="display:flex;gap:8px;align-items:center">
        <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live</div>
        <button id="shop-logout" class="vd-btn vd-btn-outline vd-btn-sm" style="display:none" onclick="shopLogout()">Logout</button>
      </div>
    </div>
  </header>

  <main class="vd-container">
    <section id="shop-auth" class="vd-card" style="max-width:480px;margin:16px auto">
      <div class="vd-tabs">
        <button class="vd-tab active" onclick="setAuthTab('login',this)">Partner Login</button>
        <button class="vd-tab" onclick="setAuthTab('kyc',this)">New Partner &amp; Full KYC</button>
      </div>
      <div id="auth-login">
        <label class="vd-label">Registered Phone or Partner ID</label>
        <input id="sl-key" class="vd-input" placeholder="e.g. 9876543210 or SHOP-..." />
        <button class="vd-btn vd-btn-navy" style="width:100%;margin-top:12px" onclick="loginShop()">Login to Partner Desk</button>
      </div>
      <div id="auth-kyc" style="display:none">
        <label class="vd-label">Store / Restaurant Name</label>
        <input id="sk-name" class="vd-input" placeholder="e.g. Sri Sai Tiffins" />
        <label class="vd-label">Owner Full Name</label>
        <input id="sk-owner" class="vd-input" placeholder="Owner name" />
        <label class="vd-label">Phone Number</label>
        <input id="sk-phone" class="vd-input" placeholder="10-digit mobile" />
        <label class="vd-label">Category</label>
        <select id="sk-cat" class="vd-select">
          <option>Food &amp; Restaurants</option>
          <option>Grocery &amp; Mart</option>
          <option>Local Shops</option>
        </select>
        <label class="vd-label">Full Store Address &amp; PIN</label>
        <input id="sk-addr" class="vd-input" placeholder="Shop address, City, PIN" />
        <label class="vd-label">KYC Document (FSSAI / GST / PAN)</label>
        <input id="sk-kyc" class="vd-input" placeholder="Document reference number" />
        <label class="vd-label">Bank / UPI ID for Payouts</label>
        <input id="sk-upi" class="vd-input" placeholder="merchant@upi" />
        <button class="vd-btn vd-btn-primary" style="width:100%;margin-top:14px" onclick="registerShop()">Submit Partner KYC</button>
      </div>
    </section>

    <section id="shop-pending" class="vd-card" style="display:none;max-width:520px;margin:20px auto;text-align:center">
      <h2>⏳ Pending Admin Approval</h2>
      <p style="color:var(--vd-muted)">Your KYC has been submitted. Your dashboard will unlock automatically the instant Admin approves your store.</p>
      <div id="pending-info" style="font-weight:700"></div>
    </section>

    <section id="shop-dash" style="display:none">
      <div class="vd-tabs">
        <button class="vd-tab active" onclick="setDashTab('orders',this)">Live Orders</button>
        <button class="vd-tab" onclick="setDashTab('catalog',this)">Catalog / Menu</button>
        <button class="vd-tab" onclick="setDashTab('wallet',this)">Earnings &amp; Wallet</button>
        <button class="vd-tab" onclick="setDashTab('profile',this)">KYC Profile</button>
      </div>
      <div id="shop-body"></div>
    </section>
  </main>

  <nav class="vd-bottom-nav" id="shop-bnav" style="display:none">
    <button class="vd-nav-item active" onclick="setDashTab('orders')"><span>🔔</span>Orders</button>
    <button class="vd-nav-item" onclick="setDashTab('catalog')"><span>📋</span>Catalog</button>
    <button class="vd-nav-item" onclick="setDashTab('wallet')"><span>💰</span>Wallet</button>
    <button class="vd-nav-item" onclick="setDashTab('profile')"><span>🏪</span>Profile</button>
  </nav>

  <script>
    const SHOP_KEY = "vd_shop_session";
    let dashTab = "orders";
    function getShopId() { return localStorage.getItem(SHOP_KEY) || ""; }
    function setAuthTab(t, btn) {
      document.getElementById("auth-login").style.display = t === "login" ? "block" : "none";
      document.getElementById("auth-kyc").style.display = t === "kyc" ? "block" : "none";
      btn.parentElement.querySelectorAll(".vd-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    }
    function setDashTab(t, btn) {
      dashTab = t;
      document.querySelectorAll("#shop-dash .vd-tab").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      render(VegaCore.getState());
    }
    function loginShop() {
      const k = document.getElementById("sl-key").value.trim();
      const shops = Object.values(VegaCore.getState().shops || {});
      const found = shops.find(s => s.id === k || s.phone === k);
      if (!found) { VegaCore.toast("Partner not found. Please register via KYC tab.", true); return; }
      localStorage.setItem(SHOP_KEY, found.id);
      render(VegaCore.getState());
    }
    async function registerShop() {
      const shopName = document.getElementById("sk-name").value.trim();
      const owner = document.getElementById("sk-owner").value.trim();
      const phone = document.getElementById("sk-phone").value.trim();
      const category = document.getElementById("sk-cat").value;
      const address = document.getElementById("sk-addr").value.trim();
      const kycDoc = document.getElementById("sk-kyc").value.trim();
      const upi = document.getElementById("sk-upi").value.trim();
      if (!shopName || !phone || !kycDoc) { VegaCore.toast("Fill required store, phone, and KYC fields", true); return; }
      const id = VegaCore.uid("SHOP");
      await VegaCore.patchPath("shops/" + id, { id, shopName, owner, phone, category, address, kycDoc, upi, status: "pending", createdAt: Date.now() });
      localStorage.setItem(SHOP_KEY, id);
      VegaCore.toast("Partner KYC submitted! ID: " + id);
      render(VegaCore.getState());
    }
    function shopLogout() {
      localStorage.removeItem(SHOP_KEY);
      render(VegaCore.getState());
    }
    async function updateOrderStatus(oid, status) {
      await VegaCore.patchPath("orders/" + oid, { status, updatedAt: Date.now() });
      VegaCore.toast("Order " + oid + " → " + status);
    }
    async function addMenuItem() {
      const sid = getShopId();
      const shop = (VegaCore.getState().shops || {})[sid];
      const name = document.getElementById("it-name").value.trim();
      const basePrice = Number(document.getElementById("it-price").value || 0);
      const category = document.getElementById("it-cat").value.trim() || shop.category;
      const imageUrl = document.getElementById("it-img").value.trim();
      if (!name || basePrice <= 0) { VegaCore.toast("Enter item name and valid price", true); return; }
      const id = VegaCore.uid("ITEM");
      await VegaCore.patchPath("items/" + id, { id, shopId: sid, shopName: shop.shopName, name, basePrice, category, imageUrl, inStock: true, approved: false, createdAt: Date.now() });
      VegaCore.toast("Item submitted for Admin approval");
    }
    async function toggleStock(id, cur) {
      await VegaCore.patchPath("items/" + id, { inStock: !cur });
    }
    function render(state) {
      const sid = getShopId();
      const shop = sid ? (state.shops || {})[sid] : null;
      document.getElementById("shop-auth").style.display = shop ? "none" : "block";
      document.getElementById("shop-logout").style.display = shop ? "inline-flex" : "none";
      document.getElementById("shop-pending").style.display = (shop && shop.status !== "approved") ? "block" : "none";
      document.getElementById("shop-dash").style.display = (shop && shop.status === "approved") ? "block" : "none";
      document.getElementById("shop-bnav").style.display = (shop && shop.status === "approved") ? "flex" : "none";
      if (!shop) return;
      if (shop.status !== "approved") {
        document.getElementById("pending-info").textContent = shop.shopName + " (" + shop.id + ") • Status: " + (shop.status || "pending");
        return;
      }
      const box = document.getElementById("shop-body");
      const orders = Object.values(state.orders || {}).filter(o => o.shopId === sid).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const items = Object.values(state.items || {}).filter(it => it.shopId === sid);

      if (dashTab === "orders") {
        box.innerHTML = orders.length ? orders.map(o => \`<div class="vd-card" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between"><strong>\${VegaCore.esc(o.id)}</strong><span class="vd-badge vd-badge-blue">\${VegaCore.esc(o.status)}</span></div>
          <p style="margin:6px 0">\${(o.items || []).map(x => VegaCore.esc(x.name) + ' × ' + x.qty).join(", ")}</p>
          <p style="margin:0 0 10px;color:var(--vd-muted);font-size:.86rem">Your Payout: <strong>\${VegaCore.fmtINR(o.shopPayout)}</strong> • Drop: \${VegaCore.esc(o.dropAddress)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            \${o.status === 'Placed' ? '<button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="updateOrderStatus(\\'' + o.id + '\\',\\'Accepted\\')">Accept</button><button class="vd-btn vd-btn-danger vd-btn-sm" onclick="updateOrderStatus(\\'' + o.id + '\\',\\'Rejected\\')">Reject</button>' : ''}
            \${o.status === 'Accepted' ? '<button class="vd-btn vd-btn-primary vd-btn-sm" onclick="updateOrderStatus(\\'' + o.id + '\\',\\'Preparing\\')">Mark Preparing</button>' : ''}
            \${o.status === 'Preparing' ? '<button class="vd-btn vd-btn-navy vd-btn-sm" onclick="updateOrderStatus(\\'' + o.id + '\\',\\'Ready for Pickup\\')">Ready for Pickup</button>' : ''}
          </div>
        </div>\`).join("") : '<div class="vd-empty">No incoming orders yet.</div>';
      } else if (dashTab === "catalog") {
        box.innerHTML = \`<div class="vd-card" style="margin-bottom:14px">
          <h3 style="margin-top:0">Add Catalog / Menu Item</h3>
          <div class="vd-grid-2">
            <div><label class="vd-label">Item Name</label><input id="it-name" class="vd-input" placeholder="e.g. Masala Dosa" /></div>
            <div><label class="vd-label">Base Price (₹)</label><input id="it-price" type="number" class="vd-input" placeholder="80" /></div>
            <div><label class="vd-label">Category</label><input id="it-cat" class="vd-input" value="\${VegaCore.esc(shop.category)}" /></div>
            <div><label class="vd-label">Image URL</label><input id="it-img" class="vd-input" placeholder="https://..." /></div>
          </div>
          <button class="vd-btn vd-btn-primary" style="margin-top:12px" onclick="addMenuItem()">Add Item (Requires Admin Approval)</button>
        </div>
        <div class="vd-grid">\${items.length ? items.map(it => \`<div class="vd-card">
          <strong>\${VegaCore.esc(it.name)}</strong> — \${VegaCore.fmtINR(it.basePrice)}
          <div style="margin:6px 0"><span class="vd-badge \${it.approved ? 'vd-badge-green' : 'vd-badge-amber'}">\${it.approved ? 'Live on Customer App' : 'Pending Approval'}</span></div>
          <button class="vd-btn vd-btn-outline vd-btn-sm" onclick="toggleStock('\${it.id}',\${!!it.inStock})">\${it.inStock !== false ? '✓ In Stock (Toggle)' : '✕ Out of Stock'}</button>
        </div>\`).join("") : '<div class="vd-empty">No items in catalog yet.</div>'}</div>\`;
      } else if (dashTab === "wallet") {
        const earned = orders.filter(o => o.status === "Delivered").reduce((s, o) => s + Number(o.shopPayout || 0), 0);
        box.innerHTML = \`<div class="vd-card"><h3>Total Delivered Earnings: <span style="color:var(--vd-emerald)">\${VegaCore.fmtINR(earned)}</span></h3><p style="color:var(--vd-muted)">Settlement UPI: \${VegaCore.esc(shop.upi || 'N/A')}</p></div>\`;
      } else if (dashTab === "profile") {
        box.innerHTML = \`<div class="vd-card"><h3>\${VegaCore.esc(shop.shopName)}</h3><p>ID: \${VegaCore.esc(shop.id)}<br>Owner: \${VegaCore.esc(shop.owner)}<br>Phone: \${VegaCore.esc(shop.phone)}<br>KYC: \${VegaCore.esc(shop.kycDoc)}</p></div>\`;
      }
    }

    VegaBridge.init("shop", render);
  </script>
</body>
</html>
`;

const riderHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Vega Drop — Delivery &amp; Ride Captain</title>
  <script src="vega-core.js"></script>
  <script src="vega-sync-bridge.js"></script>
</head>
<body>
  <header class="vd-topbar">
    <div class="vd-topbar-row">
      <a href="index.html" class="vd-brand">🛵 Vega Drop Captain <span class="vd-brand-badge">Made in India</span></a>
      <div style="display:flex;gap:8px;align-items:center">
        <div id="vd-sync-badge" class="vd-sync-pill"><span class="vd-dot"></span> Live</div>
        <button id="rider-logout" class="vd-btn vd-btn-outline vd-btn-sm" style="display:none" onclick="riderLogout()">Logout</button>
      </div>
    </div>
  </header>

  <main class="vd-container">
    <section id="rider-auth" class="vd-card" style="max-width:480px;margin:16px auto">
      <div class="vd-tabs">
        <button class="vd-tab active" onclick="setRAuth('login',this)">Captain Login</button>
        <button class="vd-tab" onclick="setRAuth('kyc',this)">New Rider KYC</button>
      </div>
      <div id="ra-login">
        <label class="vd-label">Phone or Captain ID</label>
        <input id="rl-key" class="vd-input" placeholder="e.g. 9876543210 or RDR-..." />
        <button class="vd-btn vd-btn-emerald" style="width:100%;margin-top:12px" onclick="loginRider()">Login</button>
      </div>
      <div id="ra-kyc" style="display:none">
        <label class="vd-label">Captain Full Name</label>
        <input id="rk-name" class="vd-input" placeholder="Full name" />
        <label class="vd-label">Phone Number</label>
        <input id="rk-phone" class="vd-input" placeholder="10-digit mobile" />
        <label class="vd-label">Vehicle Type</label>
        <select id="rk-vtype" class="vd-select"><option>Bike</option><option>Auto</option><option>Cab</option><option>Mini Truck</option></select>
        <label class="vd-label">Vehicle Number</label>
        <input id="rk-vno" class="vd-input" placeholder="AP16..." />
        <label class="vd-label">DL / Aadhaar KYC Ref</label>
        <input id="rk-kyc" class="vd-input" placeholder="DL / Aadhaar number" />
        <label class="vd-label">UPI ID for Payouts</label>
        <input id="rk-upi" class="vd-input" placeholder="captain@upi" />
        <button class="vd-btn vd-btn-primary" style="width:100%;margin-top:14px" onclick="registerRider()">Submit Rider KYC</button>
      </div>
    </section>

    <section id="rider-dash" style="display:none">
      <div class="vd-card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div>
          <strong id="rd-name">Captain</strong> <span id="rd-status-badge" class="vd-badge vd-badge-amber">Pending</span><br>
          <small id="rd-duty-label" style="color:var(--vd-muted)">Off-Duty (Toggle to receive radar trips)</small>
        </div>
        <label class="vd-switch">
          <input id="duty-toggle" type="checkbox" onchange="toggleDuty(this.checked)" />
          <span class="vd-slider"></span>
        </label>
      </div>

      <div class="vd-tabs">
        <button class="vd-tab active" onclick="setRTab('radar',this)">Live Radar</button>
        <button class="vd-tab" onclick="setRTab('active',this)">Active Trip</button>
        <button class="vd-tab" onclick="setRTab('earnings',this)">Wallet &amp; Earnings</button>
        <button class="vd-tab" onclick="setRTab('profile',this)">Profile</button>
      </div>
      <div id="rider-body"></div>
    </section>
  </main>

  <nav class="vd-bottom-nav" id="rider-bnav" style="display:none">
    <button class="vd-nav-item active" onclick="setRTab('radar')"><span>📡</span>Radar</button>
    <button class="vd-nav-item" onclick="setRTab('active')"><span>🧭</span>Active</button>
    <button class="vd-nav-item" onclick="setRTab('earnings')"><span>💰</span>Earnings</button>
    <button class="vd-nav-item" onclick="setRTab('profile')"><span>👤</span>Profile</button>
  </nav>

  <script>
    const RIDER_KEY = "vd_rider_session";
    let rTab = "radar";
    let sessionDuty = false;

    function getRiderId() { return localStorage.getItem(RIDER_KEY) || ""; }
    function setRAuth(t, btn) {
      document.getElementById("ra-login").style.display = t === "login" ? "block" : "none";
      document.getElementById("ra-kyc").style.display = t === "kyc" ? "block" : "none";
      btn.parentElement.querySelectorAll(".vd-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    }
    function setRTab(t, btn) {
      rTab = t;
      document.querySelectorAll("#rider-dash .vd-tab").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      render(VegaCore.getState());
    }
    async function loginRider() {
      const k = document.getElementById("rl-key").value.trim();
      const found = Object.values(VegaCore.getState().riders || {}).find(r => r.id === k || r.phone === k);
      if (!found) { VegaCore.toast("Captain not found", true); return; }
      localStorage.setItem(RIDER_KEY, found.id);
      sessionDuty = false;
      await VegaCore.patchPath("riders/" + found.id, { isOnDuty: false });
      render(VegaCore.getState());
    }
    async function registerRider() {
      const name = document.getElementById("rk-name").value.trim();
      const phone = document.getElementById("rk-phone").value.trim();
      const vehicleType = document.getElementById("rk-vtype").value;
      const vehicleNo = document.getElementById("rk-vno").value.trim();
      const kycDoc = document.getElementById("rk-kyc").value.trim();
      const upi = document.getElementById("rk-upi").value.trim();
      if (!name || !phone || !kycDoc) { VegaCore.toast("Fill name, phone, and KYC", true); return; }
      const id = VegaCore.uid("RDR");
      await VegaCore.patchPath("riders/" + id, { id, name, phone, vehicleType, vehicleNo, kycDoc, upi, status: "pending", isOnDuty: false, createdAt: Date.now() });
      localStorage.setItem(RIDER_KEY, id);
      sessionDuty = false;
      VegaCore.toast("Captain KYC submitted! ID: " + id);
      render(VegaCore.getState());
    }
    async function riderLogout() {
      const rid = getRiderId();
      if (rid) await VegaCore.patchPath("riders/" + rid, { isOnDuty: false });
      localStorage.removeItem(RIDER_KEY);
      render(VegaCore.getState());
    }
    async function toggleDuty(on) {
      const rid = getRiderId();
      const r = (VegaCore.getState().riders || {})[rid];
      if (on && (!r || r.status !== "approved")) {
        document.getElementById("duty-toggle").checked = false;
        VegaCore.toast("Admin approval required before going On-Duty", true);
        return;
      }
      sessionDuty = on;
      await VegaCore.patchPath("riders/" + rid, { isOnDuty: on });
      VegaCore.toast(on ? "You are now ON-DUTY" : "You are OFF-DUTY");
    }
    async function acceptTrip(oid) {
      const rid = getRiderId();
      const r = (VegaCore.getState().riders || {})[rid];
      await VegaCore.patchPath("orders/" + oid, { riderId: rid, riderName: r.name, status: "Rider Assigned", updatedAt: Date.now() });
      rTab = "active";
      VegaCore.toast("Trip " + oid + " accepted!");
    }
    async function markOutForDelivery(oid) {
      await VegaCore.patchPath("orders/" + oid, { status: "Out for Delivery", updatedAt: Date.now() });
      VegaCore.toast("Marked Out for Delivery");
    }
    async function verifyOtpComplete(oid, expectedOtp) {
      const entered = (document.getElementById("otp-in-" + oid).value || "").trim();
      if (entered !== String(expectedOtp)) { VegaCore.toast("Invalid 4-digit Customer OTP!", true); return; }
      await VegaCore.patchPath("orders/" + oid, { status: "Delivered", deliveredAt: Date.now() });
      VegaCore.toast("Delivery Completed! Payout credited.");
    }

    function render(state) {
      const rid = getRiderId();
      const rider = rid ? (state.riders || {})[rid] : null;
      document.getElementById("rider-auth").style.display = rider ? "none" : "block";
      document.getElementById("rider-dash").style.display = rider ? "block" : "none";
      document.getElementById("rider-bnav").style.display = rider ? "flex" : "none";
      document.getElementById("rider-logout").style.display = rider ? "inline-flex" : "none";
      if (!rider) return;

      document.getElementById("rd-name").textContent = rider.name + " (" + rider.vehicleType + ")";
      const sb = document.getElementById("rd-status-badge");
      sb.textContent = rider.status || "pending";
      sb.className = "vd-badge " + (rider.status === "approved" ? "vd-badge-green" : "vd-badge-amber");
      document.getElementById("duty-toggle").checked = sessionDuty;
      document.getElementById("rd-duty-label").textContent = sessionDuty ? "🟢 ON-DUTY • Receiving live trips" : "⚪ OFF-DUTY (Toggle On-Duty to accept trips)";

      const box = document.getElementById("rider-body");
      const allOrders = Object.values(state.orders || {}).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      if (rTab === "radar") {
        if (rider.status !== "approved") { box.innerHTML = '<div class="vd-empty">Awaiting Admin approval before accessing Live Radar.</div>'; return; }
        if (!sessionDuty) { box.innerHTML = '<div class="vd-empty">You are currently <strong>Off-Duty</strong>. Toggle On-Duty above to view live radar trips.</div>'; return; }
        const open = allOrders.filter(o => !o.riderId && ["Placed", "Accepted", "Preparing", "Ready for Pickup"].includes(o.status));
        box.innerHTML = open.length ? open.map(o => {
          const pay = VegaCore.calcDeliveryBreakdown(o.distanceKm || 3);
          return \`<div class="vd-card" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between"><strong>\${VegaCore.esc(o.id)} • \${VegaCore.esc(o.serviceType)}</strong><span class="vd-badge vd-badge-green">Earn \${VegaCore.fmtINR(o.riderPayout || pay.riderPayout)}</span></div>
            <p style="margin:6px 0;font-size:.88rem">Pickup: \${VegaCore.esc(o.pickupAddress)}<br>Drop: \${VegaCore.esc(o.dropAddress)} (\${o.distanceKm || 3} km)</p>
            <button class="vd-btn vd-btn-emerald" onclick="acceptTrip('\${o.id}')">1-Tap Accept Trip</button>
          </div>\`;
        }).join("") : '<div class="vd-empty">No open trips on radar right now.</div>';
      } else if (rTab === "active") {
        const active = allOrders.filter(o => o.riderId === rid && o.status !== "Delivered" && o.status !== "Rejected");
        box.innerHTML = active.length ? active.map(o => \`<div class="vd-card" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between"><strong>\${VegaCore.esc(o.id)}</strong><span class="vd-badge vd-badge-blue">\${VegaCore.esc(o.status)}</span></div>
          <p style="margin:6px 0">Pickup: \${VegaCore.esc(o.pickupAddress)}<br>Drop: \${VegaCore.esc(o.dropAddress)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <a class="vd-btn vd-btn-navy vd-btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=\${encodeURIComponent(o.dropAddress || '')}">🗺️ Google Maps Nav</a>
            \${o.status !== 'Out for Delivery' ? '<button class="vd-btn vd-btn-primary vd-btn-sm" onclick="markOutForDelivery(\\'' + o.id + '\\')">Start / Out for Delivery</button>' : ''}
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="otp-in-\${o.id}" class="vd-input" style="max-width:160px" placeholder="4-Digit OTP" maxlength="4" />
            <button class="vd-btn vd-btn-emerald vd-btn-sm" onclick="verifyOtpComplete('\${o.id}','\${o.otp}')">Verify OTP &amp; Complete</button>
          </div>
        </div>\`).join("") : '<div class="vd-empty">No active trip assigned.</div>';
      } else if (rTab === "earnings") {
        const done = allOrders.filter(o => o.riderId === rid && o.status === "Delivered");
        const total = done.reduce((s, o) => s + Number(o.riderPayout || 0), 0);
        box.innerHTML = \`<div class="vd-card" style="margin-bottom:12px"><h3 style="margin:0">Wallet Balance: <span style="color:var(--vd-emerald)">\${VegaCore.fmtINR(total)}</span></h3><small style="color:var(--vd-muted)">Completed Trips: \${done.length} • UPI: \${VegaCore.esc(rider.upi || 'N/A')}</small></div>\` + done.map(o => \`<div class="vd-card" style="margin-bottom:8px">\${VegaCore.esc(o.id)} — +\${VegaCore.fmtINR(o.riderPayout)}</div>\`).join("");
      } else if (rTab === "profile") {
        box.innerHTML = \`<div class="vd-card"><h3>\${VegaCore.esc(rider.name)}</h3><p>ID: \${VegaCore.esc(rider.id)}<br>Vehicle: \${VegaCore.esc(rider.vehicleType)} (\${VegaCore.esc(rider.vehicleNo)})<br>Phone: \${VegaCore.esc(rider.phone)}<br>KYC: \${VegaCore.esc(rider.kycDoc)}</p></div>\`;
      }
    }

    VegaBridge.init("rider", render);
  </script>
</body>
</html>
`;

fs.writeFileSync('customer.html', customerHtml);
fs.writeFileSync('shop.html', shopHtml);
fs.writeFileSync('rider.html', riderHtml);
console.log('Part 2 generated');
