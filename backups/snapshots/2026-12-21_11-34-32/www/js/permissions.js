(function (global) {
  "use strict";

  var state = {
    gps: { ready: false, lat: 16.5062, lng: 80.6480, accuracy: 0, ts: 0, error: null },
    camera: { ready: false, error: null },
    wakeLock: { active: false, sentinel: null, error: null },
    audio: { ready: false, ctx: null, error: null },
    notifications: { ready: false, error: null }
  };

  var watchId = null;

  function initGeolocationSilent() {
    try {
      var capGeo = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Geolocation;
      if (capGeo && typeof capGeo.watchPosition === "function") {
        capGeo.watchPosition({ enableHighAccuracy: true, timeout: 10000 }, function (pos, err) {
          if (err) {
            state.gps.error = err.message || "cap_geo_err";
            return;
          }
          if (pos && pos.coords) {
            state.gps.ready = true;
            state.gps.lat = pos.coords.latitude;
            state.gps.lng = pos.coords.longitude;
            state.gps.accuracy = pos.coords.accuracy || 0;
            state.gps.ts = Date.now();
            state.gps.error = null;
          }
        });
        return;
      }
      if (global.navigator && global.navigator.geolocation) {
        watchId = global.navigator.geolocation.watchPosition(
          function (pos) {
            state.gps.ready = true;
            state.gps.lat = pos.coords.latitude;
            state.gps.lng = pos.coords.longitude;
            state.gps.accuracy = pos.coords.accuracy || 0;
            state.gps.ts = Date.now();
            state.gps.error = null;
          },
          function (err) {
            state.gps.error = err && err.message ? err.message : "geo_fallback";
          },
          { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
        );
      }
    } catch (e) {
      state.gps.error = e.message || "geo_exception";
    }
  }

  function initCameraSilent() {
    try {
      var capCam = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Camera;
      if (capCam && typeof capCam.checkPermissions === "function") {
        capCam.checkPermissions().then(function (res) {
          state.camera.ready = !!(res && (res.camera === "granted" || res.photos === "granted"));
        }).catch(function (err) {
          state.camera.error = err && err.message ? err.message : "cap_cam_err";
        });
        return;
      }
      if (global.navigator && global.navigator.permissions && typeof global.navigator.permissions.query === "function") {
        global.navigator.permissions.query({ name: "camera" }).then(function (perm) {
          state.camera.ready = perm.state === "granted";
        }).catch(function () {
          state.camera.ready = !!(global.navigator.mediaDevices && global.navigator.mediaDevices.getUserMedia);
        });
      } else {
        state.camera.ready = !!(global.navigator && global.navigator.mediaDevices);
      }
    } catch (e) {
      state.camera.error = e.message || "camera_exception";
    }
  }

  function acquireWakeLockSilent() {
    try {
      if (global.navigator && global.navigator.wakeLock && typeof global.navigator.wakeLock.request === "function") {
        global.navigator.wakeLock.request("screen").then(function (sentinel) {
          state.wakeLock.sentinel = sentinel;
          state.wakeLock.active = true;
          state.wakeLock.error = null;
          sentinel.addEventListener("release", function () {
            state.wakeLock.active = false;
          });
        }).catch(function (err) {
          state.wakeLock.active = false;
          state.wakeLock.error = err && err.message ? err.message : "wakelock_denied";
        });
      }
    } catch (e) {
      state.wakeLock.error = e.message || "wakelock_exception";
    }
  }

  function initAudioSilent() {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audio.ctx) {
        state.audio.ctx = new AudioCtx();
      }
      if (state.audio.ctx.state === "suspended" && typeof state.audio.ctx.resume === "function") {
        state.audio.ctx.resume().catch(function () {});
      }
      state.audio.ready = true;
    } catch (e) {
      state.audio.error = e.message || "audio_exception";
    }
  }

  function playOrderChime() {
    try {
      initAudioSilent();
      var ctx = state.audio.ctx;
      if (!ctx) return;
      var now = ctx.currentTime;
      [880, 1174.66].forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.3);
      });
    } catch (e) {
      state.audio.error = e.message || "chime_err";
    }
  }

  function initNotificationsSilent() {
    try {
      var capNotif = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
      if (capNotif && typeof capNotif.checkPermissions === "function") {
        capNotif.checkPermissions().then(function (res) {
          state.notifications.ready = !!(res && res.display === "granted");
        }).catch(function () {});
        return;
      }
      if ("Notification" in global) {
        state.notifications.ready = global.Notification.permission === "granted";
      }
    } catch (e) {
      state.notifications.error = e.message || "notif_exception";
    }
  }

  function notifyOrder(title, body) {
    try {
      var capNotif = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
      if (capNotif && typeof capNotif.schedule === "function") {
        capNotif.schedule({
          notifications: [{ id: Date.now() % 100000, title: title, body: body, schedule: { at: new Date(Date.now() + 50) } }]
        }).catch(function () {});
        return;
      }
      if ("Notification" in global && global.Notification.permission === "granted") {
        new global.Notification(title, { body: body });
      }
    } catch (e) {
      state.notifications.error = e.message || "notify_err";
    }
  }

  function autoBoot() {
    initGeolocationSilent();
    initCameraSilent();
    acquireWakeLockSilent();
    initAudioSilent();
    initNotificationsSilent();
    return state;
  }

  if (global.document) {
    global.document.addEventListener("visibilitychange", function () {
      if (global.document.visibilityState === "visible") {
        acquireWakeLockSilent();
      }
    });
    global.document.addEventListener("pointerdown", function unlockOnce() {
      initAudioSilent();
      acquireWakeLockSilent();
      global.document.removeEventListener("pointerdown", unlockOnce);
    }, { passive: true });
    global.document.addEventListener("DOMContentLoaded", autoBoot);
  }
  global.addEventListener("deviceready", autoBoot);

  global.VegaPermissions = {
    autoBoot: autoBoot,
    getState: function () { return state; },
    getCoords: function () { return { lat: state.gps.lat, lng: state.gps.lng }; },
    playOrderChime: playOrderChime,
    notifyOrder: notifyOrder
  };
})(window);
