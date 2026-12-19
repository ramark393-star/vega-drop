/* Vega Drop Real-Time Sync Bridge */
(function (global) {
  const ORDER_STEPS = ["Placed", "Accepted", "Rider Assigned", "Out for Delivery", "Delivered"];
  const CHAIN_LINKS = {
    home: "index.html", customer: "customer.html", shop: "shop.html",
    rider: "rider.html", support: "support.html", admin: "admin.html"
  };

  function init(portalName, onUpdate) {
    if (!global.VegaCore) return;
    global.VegaCore.injectStyles();
    global.VegaCore.subscribe((state, status) => {
      const badge = document.getElementById("vd-sync-badge");
      if (badge) {
        badge.innerHTML = status === "live"
          ? '<span class="vd-dot"></span> Live Sync'
          : '<span class="vd-dot off"></span> Syncing...';
      }
      if (typeof onUpdate === "function") onUpdate(state, status);
    });
    global.VegaCore.startSync(2500);
  }

  async function reportIssue(orderId, role, summary, detail) {
    const id = "CMP-" + Math.floor(100000 + Math.random() * 900000);
    const ticket = {
      id, orderId: orderId || "GENERAL", role: role || "customer",
      summary: summary || "Order / Delivery Issue", detail: detail || "",
      status: "Open", agentNote: "", createdAt: Date.now()
    };
    await global.VegaCore.patchPath("tickets/" + id, ticket);
    return id;
  }

  global.VegaBridge = { init, ORDER_STEPS, CHAIN_LINKS, reportIssue };
})(window);
