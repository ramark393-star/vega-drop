/**
 * Vega Drop - Safe Storage & Locker System (vega-locker-system.js)
 * Provides resilient, namespaced storage with in-memory fallback for WebView,
 * Private Browsing, and Google Play Store compliance.
 */
(function (global) {
  'use strict';

  var PREFIX = 'vega_locker_';
  var memoryStore = Object.create(null);

  function isStorageAvailable(type) {
    try {
      var storage = global[type];
      var testKey = '__vega_test__';
      storage.setItem(testKey, '1');
      storage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  var hasLocal = isStorageAvailable('localStorage');
  var hasSession = isStorageAvailable('sessionStorage');

  var VegaLocker = {
    version: '1.0.0',

    setItem: function (key, value, useSession) {
      var fullKey = PREFIX + String(key);
      var serialized = typeof value === 'string' ? value : JSON.stringify(value);
      memoryStore[fullKey] = serialized;
      try {
        if (useSession && hasSession) {
          global.sessionStorage.setItem(fullKey, serialized);
        } else if (hasLocal) {
          global.localStorage.setItem(fullKey, serialized);
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    getItem: function (key, useSession) {
      var fullKey = PREFIX + String(key);
      try {
        if (useSession && hasSession) {
          var sVal = global.sessionStorage.getItem(fullKey);
          if (sVal !== null) return sVal;
        } else if (hasLocal) {
          var lVal = global.localStorage.getItem(fullKey);
          if (lVal !== null) return lVal;
        }
      } catch (e) {
        // Fallback to memoryStore
      }
      return Object.prototype.hasOwnProperty.call(memoryStore, fullKey)
        ? memoryStore[fullKey]
        : null;
    },

    getJSON: function (key, fallback, useSession) {
      var raw = this.getItem(key, useSession);
      if (raw === null) return fallback !== undefined ? fallback : null;
      try {
        return JSON.parse(raw);
      } catch (e) {
        return fallback !== undefined ? fallback : raw;
      }
    },

    setJSON: function (key, obj, useSession) {
      try {
        return this.setItem(key, JSON.stringify(obj), useSession);
      } catch (e) {
        return false;
      }
    },

    removeItem: function (key, useSession) {
      var fullKey = PREFIX + String(key);
      delete memoryStore[fullKey];
      try {
        if (useSession && hasSession) {
          global.sessionStorage.removeItem(fullKey);
        } else if (hasLocal) {
          global.localStorage.removeItem(fullKey);
        }
      } catch (e) {
        // Ignore storage errors
      }
    },

    hasItem: function (key, useSession) {
      return this.getItem(key, useSession) !== null;
    },

    clear: function (useSession) {
      var keys = Object.keys(memoryStore);
      for (var i = 0; i < keys.length; i++) {
        delete memoryStore[keys[i]];
      }
      try {
        var store = useSession && hasSession ? global.sessionStorage : (hasLocal ? global.localStorage : null);
        if (store) {
          for (var j = store.length - 1; j >= 0; j--) {
            var k = store.key(j);
            if (k && k.indexOf(PREFIX) === 0) {
              store.removeItem(k);
            }
          }
        }
      } catch (e) {
        // Ignore storage errors
      }
    }
  };

  global.VegaLocker = VegaLocker;
})(typeof window !== 'undefined' ? window : this);
