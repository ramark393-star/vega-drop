(function (global) {
  "use strict";

  const VegaPermissions = {
    state: {
      notifications: "prompt",
      network: "online",
      backgroundSync: true
    },

    async initSilent() {
      try {
        await this.requestNotificationsSilent();
        this.bindNetworkListener();
        this.requestCordovaPermissionsSilent();
      } catch (e) {
        console.warn("[VegaPermissions] Silent init warning:", e);
      }
      return this.state;
    },

    async requestNotificationsSilent() {
      try {
        const cap = global.Capacitor && global.Capacitor.Plugins;
        if (cap && cap.PushNotifications) {
          const perm = await cap.PushNotifications.checkPermissions();
          if (perm.receive === "prompt") {
            const req = await cap.PushNotifications.requestPermissions();
            this.state.notifications = req.receive || "granted";
          } else {
            this.state.notifications = perm.receive;
          }
          if (this.state.notifications === "granted") {
            await cap.PushNotifications.register();
          }
          return;
        }
        if ("Notification" in global && Notification.permission === "default") {
          Notification.requestPermission().then((res) => {
            this.state.notifications = res;
          }).catch(() => {});
        } else if ("Notification" in global) {
          this.state.notifications = Notification.permission;
        }
      } catch (_) {}
    },

    requestCordovaPermissionsSilent() {
      try {
        const perms = global.cordova && global.cordova.plugins && global.cordova.plugins.permissions;
        if (!perms) return;
        const list = [
          perms.POST_NOTIFICATIONS,
          perms.ACCESS_NETWORK_STATE,
          perms.INTERNET
        ].filter(Boolean);
        if (list.length) {
          perms.requestPermissions(list, () => {}, () => {});
        }
      } catch (_) {}
    },

    bindNetworkListener() {
      const update = () => {
        this.state.network = navigator.onLine ? "online" : "offline";
      };
      global.addEventListener("online", update);
      global.addEventListener("offline", update);
      update();
    }
  };

  global.VegaPermissions = VegaPermissions;
})(window);
