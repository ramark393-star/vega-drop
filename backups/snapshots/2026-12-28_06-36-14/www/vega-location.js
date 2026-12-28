/* VegaDrop Location & GPS Distance Utility (Pan-India) */
(function (global) {
  'use strict';
  function toRad(deg) { return (Number(deg) || 0) * Math.PI / 180; }
  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
  }
  function getCurrentPosition(opts) {
    return new Promise(function (resolve, reject) {
      if (!global.navigator || !global.navigator.geolocation) {
        return reject(new Error('Geolocation not supported'));
      }
      global.navigator.geolocation.getCurrentPosition(resolve, reject, opts || {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000
      });
    });
  }
  global.VegaLocation = {
    haversineKm: haversineKm,
    getCurrentPosition: getCurrentPosition
  };
})(typeof window !== 'undefined' ? window : globalThis);
