(function (global) {
  "use strict";

  function $(id) { return global.document.getElementById(id); }

  function renderMetrics(metrics) {
    $("metricTodayEarnings").textContent = "₹" + Math.round(metrics.todayEarnings || 0);
    $("metricWalletBalance").textContent = "₹" + Math.round(metrics.walletBalance || 0);
    $("metricTripsHistory").textContent = String(metrics.tripsCount || 0);
    $("metricTotalKm").textContent = (metrics.totalKm || 0) + " km";
  }

  function renderServices(services) {
    var names = { BIKE: "Bike", FOOD: "Food", GROCERY: "Grocery", PARCEL: "Parcel" };
    var active = [];
    global.document.querySelectorAll(".service-checkbox").forEach(function (cb) {
      var svc = cb.getAttribute("data-service");
      cb.checked = !!services[svc];
      if (cb.checked) active.push(names[svc] || svc);
    });
    $("activeServiceSummary").textContent = active.length ? active.join(" • ") : "None Selected";
  }

  function renderRadarAndTicker(snap) {
    var radar = $("tacticalRadar");
    var tag = $("radarStatusTag");
    var blips = $("radarBlips");
    var ticker = $("liveOrderTicker");

    if (snap.dutyOn) {
      radar.classList.add("active");
      tag.textContent = "SCANNING • " + snap.ordersQueue.length + " TARGETS";
      blips.innerHTML = "";
      snap.ordersQueue.slice(0, 8).forEach(function (o, idx) {
        var blip = global.document.createElement("div");
        blip.className = "radar-blip";
        var angle = ((idx * 47) % 360) * (Math.PI / 180);
        var dist = 22 + ((idx * 17) % 58);
        blip.style.left = (50 + Math.cos(angle) * (dist / 2)) + "%";
        blip.style.top = (50 + Math.sin(angle) * (dist / 2)) + "%";
        blip.title = o.vendor + " ₹" + o.earnings;
        blips.appendChild(blip);
      });
      if (snap.ordersQueue.length > 0) {
        ticker.textContent = snap.ordersQueue.map(function (o) {
          return "🍽️ " + o.vendor + " (" + o.service + ") • ₹" + o.earnings + " • " + o.distanceKm + "km • " + o.paymentMode;
        }).join("   |   ");
      } else {
        ticker.textContent = "LIVE RADAR ACTIVE • Listening for nearby Bike, Food, Grocery & Parcel orders...";
      }
    } else {
      radar.classList.remove("active");
      tag.textContent = "STANDBY • DUTY OFF";
      blips.innerHTML = "";
      ticker.textContent = "Go DUTY ON to scan nearby restaurant, grocery & parcel dispatches...";
    }
  }

  function renderOrdersQueue(snap) {
    var section = $("ordersQueueSection");
    var list = $("ordersQueueList");
    var count = $("ordersQueueCount");

    if (!snap.dutyOn) {
      section.classList.add("hidden");
      list.innerHTML = "";
      count.textContent = "0 / 10";
      return;
    }

    section.classList.remove("hidden");
    count.textContent = snap.ordersQueue.length + " / 10";
    list.innerHTML = "";

    if (!snap.ordersQueue.length) {
      list.innerHTML = "<div class='order-route'>Searching nearby outlets for active services...</div>";
      return;
    }

    snap.ordersQueue.forEach(function (o) {
      var card = global.document.createElement("div");
      card.className = "order-card";
      card.innerHTML =
        "<div class='order-card-top'>" +
          "<span class='order-service-tag'>" + o.service + " • " + o.vendor + "</span>" +
          "<span class='pay-badge'>" + o.paymentMode + "</span>" +
        "</div>" +
        "<div class='order-earnings'>₹" + o.earnings + " <small style='font-size:12px;color:#94a3b8'>(" + o.distanceKm + " km)</small></div>" +
        "<div class='order-route'>Pickup: " + o.pickup + "<br/>Drop: " + o.drop + "</div>" +
        "<button class='btn-primary btn-full' type='button'>Accept Order</button>";
      card.querySelector("button").addEventListener("click", function () {
        global.VegaCore.acceptOrder(o.id);
      });
      list.appendChild(card);
    });
  }

  function renderActiveDelivery(snap) {
    var section = $("activeDeliverySection");
    if (!snap.dutyOn || !snap.activeOrders.length) {
      section.classList.add("hidden");
      return;
    }

    var active = snap.activeOrders[0];
    section.classList.remove("hidden");
    $("activeOrderTitle").textContent = "Active Order #" + active.id;
    $("activeOrderPayBadge").textContent = active.paymentMode;
    $("activeOrderMeta").textContent = active.vendor + " • Pickup: " + active.pickup + " → Drop: " + active.drop + " • ₹" + active.earnings;

    var items = $("deliveryStepper").querySelectorAll(".step-item");
    items.forEach(function (li) {
      var s = Number(li.getAttribute("data-step"));
      li.classList.remove("done", "current");
      if (s < active.step) li.classList.add("done");
      else if (s === active.step) li.classList.add("current");
    });

    var otpBox = $("otpVerifyBox");
    var advBtn = $("btnAdvanceStep");
    if (active.step === 3) {
      otpBox.classList.remove("hidden");
      advBtn.classList.add("hidden");
    } else {
      otpBox.classList.add("hidden");
      advBtn.classList.remove("hidden");
      var nextMeta = snap.steps[active.step];
      advBtn.textContent = nextMeta ? ("Confirm: " + nextMeta.label) : "Complete Delivery";
    }

    var stackSec = $("stackingSection");
    var stackCards = $("stackingCards");
    if (snap.stackCandidates.length) {
      stackSec.classList.remove("hidden");
      stackCards.innerHTML = "";
      snap.stackCandidates.forEach(function (st) {
        var row = global.document.createElement("div");
        row.className = "stack-card";
        row.innerHTML =
          "<div><strong>" + st.vendor + "</strong><div style='font-size:11px;color:#94a3b8'>+₹" + st.earnings + " • " + st.distanceKm + "km • " + st.paymentMode + "</div></div>" +
          "<button class='btn-primary' type='button'>Stack</button>";
        row.querySelector("button").addEventListener("click", function () {
          global.VegaCore.acceptOrder(st.id);
        });
        stackCards.appendChild(row);
      });
    } else {
      stackSec.classList.add("hidden");
      stackCards.innerHTML = "";
    }
  }

  function renderAll(snap) {
    var toggle = $("dutyToggle");
    var label = $("dutyStatusLabel");
    toggle.checked = !!snap.dutyOn;
    label.textContent = snap.dutyOn ? "DUTY ON" : "DUTY OFF";

    renderMetrics(snap.metrics);
    renderServices(snap.services);
    renderRadarAndTicker(snap);
    renderOrdersQueue(snap);
    renderActiveDelivery(snap);

    var badge = $("bellBadge");
    if (snap.notifications.length) {
      badge.classList.remove("hidden");
      badge.textContent = String(snap.notifications.length);
    } else {
      badge.classList.add("hidden");
    }
  }

  function openDrawer(title, html) {
    $("drawerTitle").textContent = title;
    $("drawerBody").innerHTML = html;
    $("sideDrawerModal").classList.remove("hidden");
  }

  function bindEvents() {
    $("allServiceToggle").addEventListener("click", function () {
      var panel = $("serviceDropdownPanel");
      var isHidden = panel.classList.toggle("hidden");
      this.setAttribute("aria-expanded", String(!isHidden));
    });

    global.document.querySelectorAll(".service-checkbox").forEach(function (cb) {
      cb.addEventListener("change", function () {
        global.VegaCore.setServiceEnabled(this.getAttribute("data-service"), this.checked);
        $("serviceWarningToast").classList.add("hidden");
      });
    });

    $("dutyToggle").addEventListener("change", function () {
      if (this.checked) {
        var res = global.VegaCore.setDutyOn();
        if (!res.ok) {
          this.checked = false;
          $("serviceWarningToast").classList.remove("hidden");
          $("serviceDropdownPanel").classList.remove("hidden");
        } else {
          $("serviceWarningToast").classList.add("hidden");
        }
      } else {
        this.checked = true;
        $("dutyOffModal").classList.remove("hidden");
      }
    });

    $("btnDutyOffCancel").addEventListener("click", function () {
      $("dutyOffModal").classList.add("hidden");
      $("dutyToggle").checked = true;
    });

    $("btnDutyOffContinue").addEventListener("click", function () {
      $("dutyOffModal").classList.add("hidden");
      global.VegaCore.forceDutyOff();
    });

    $("btnVerifyOtp").addEventListener("click", function () {
      var snap = global.VegaCore.getSnapshot();
      if (!snap.activeOrders.length) return;
      var code = $("otpInput").value;
      global.VegaCore.verifyOrderOtp(snap.activeOrders[0].id, code).then(function (res) {
        if (res.ok) {
          $("otpInput").value = "";
        } else {
          $("otpInput").focus();
        }
      });
    });

    $("btnAdvanceStep").addEventListener("click", function () {
      var snap = global.VegaCore.getSnapshot();
      if (snap.activeOrders.length) {
        global.VegaCore.advanceActiveStep(snap.activeOrders[0].id);
      }
    });

    $("btnMenu").addEventListener("click", function () {
      var perms = global.VegaPermissions ? global.VegaPermissions.getState() : {};
      openDrawer("Rider Menu", "<p><strong>GPS:</strong> " + (perms.gps && perms.gps.ready ? "Active" : "Standby") + "</p><p><strong>WakeLock:</strong> " + (perms.wakeLock && perms.wakeLock.active ? "Locked" : "Auto") + "</p><p><strong>Bundle:</strong> Capacitor v2.0</p>");
    });

    $("btnBell").addEventListener("click", function () {
      var notifs = global.VegaCore.getSnapshot().notifications;
      openDrawer("Notifications", notifs.length ? notifs.map(function (n) { return "<p>• " + n + "</p>"; }).join("") : "<p>No new alerts.</p>");
    });

    $("btnHelp").addEventListener("click", function () {
      openDrawer("Rider Help", "<p>Turn ON at least one service under <strong>All Service</strong> before switching <strong>DUTY ON</strong>.</p><p>Complete all 5 delivery steps including 4-digit Customer OTP verification.</p>");
    });

    $("btnCloseDrawer").addEventListener("click", function () {
      $("sideDrawerModal").classList.add("hidden");
    });
  }

  global.document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    global.VegaCore.subscribe(renderAll);
  });
})(window);
