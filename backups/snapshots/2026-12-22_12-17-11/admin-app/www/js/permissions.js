(function () {
  "use strict";

  function requestSilentPermissions() {
    try {
      if (window.Capacitor && window.Capacitor.Plugins) {
        var P = window.Capacitor.Plugins;
        if (P.PushNotifications && P.PushNotifications.requestPermissions) {
          P.PushNotifications.requestPermissions().catch(function () {});
        }
        if (P.LocalNotifications && P.LocalNotifications.requestPermissions) {
          P.LocalNotifications.requestPermissions().catch(function () {});
        }
      }
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(function () {});
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", requestSilentPermissions);
  } else {
    requestSilentPermissions();
  }
})();
