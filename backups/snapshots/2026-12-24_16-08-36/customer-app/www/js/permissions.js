(function (global) {
  "use strict";

  var state = {
    gps: { ready: false, lat: 16.5062, lng: 80.6480, accuracy: null, error: null },
    camera: { ready: false, error: null },
    wakeLock: { active: false, sentinel: null },
    audio: { ready: false, ctx: null },
    notifications: { ready: false, error: null }
  };

  function requestGps() {
    if (!navigator.geolocation) {
      state.gps.error = "Geolocation unsupported";
      return Promise.resolve(state.gps);
    }
    return new Promise(function (resolve) {
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          state.gps.ready = true;
          state.gps.lat = pos.coords.latitude;
          state.gps.lng = pos.coords.longitude;
          state.gps.accuracy = pos.coords.accuracy;
          resolve(state.gps);
        },
        function (err) {
          state.gps.error = err && err.message ? err.message : "GPS denied";
          resolve(state.gps);
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
      );
    });
  }

  function requestNotifications() {
    if (!("Notification" in global)) return Promise.resolve(state.notifications);
    if (Notification.permission === "granted") {
      state.notifications.ready = true;
      return Promise.resolve(state.notifications);
    }
    if (Notification.permission === "denied") {
      state.notifications.error = "Denied";
      return Promise.resolve(state.notifications);
    }
    return Notification.requestPermission().then(function (perm) {
      state.notifications.ready = perm === "granted";
      return state.notifications;
    }).catch(function () { return state.notifications; });
  }

  function requestWakeLock() {
    if (!navigator.wakeLock || !navigator.wakeLock.request) return Promise.resolve(state.wakeLock);
    return navigator.wakeLock.request("screen").then(function (sentinel) {
      state.wakeLock.active = true;
      state.wakeLock.sentinel = sentinel;
      return state.wakeLock;
    }).catch(function () { return state.wakeLock; });
  }

  function playChime() {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audio.ctx) state.audio.ctx = new AudioCtx();
      var ctx = state.audio.ctx;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
      state.audio.ready = true;
    } catch (e) {}
  }

  function initAll() {
    return Promise.all([requestGps(), requestNotifications(), requestWakeLock()]).then(function () {
      return state;
    });
  }

  global.VegaPermissions = {
    initAll: initAll,
    requestGps: requestGps,
    requestNotifications: requestNotifications,
    playChime: playChime,
    getState: function () { return state; }
  };
})(window);
