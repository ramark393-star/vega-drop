/* Vega Drop - Root Compatibility Wrapper -> assets/vega-core.js */
(function (global) {
  'use strict';
  if (global.VegaCore) return;
  if (typeof document !== 'undefined') {
    var s = document.createElement('script');
    s.src = './assets/vega-core.js';
    (document.head || document.documentElement).appendChild(s);
    var lc = document.createElement('script');
    lc.src = 'vega-live-catalog.js';
    lc.defer = true;
    (document.head || document.documentElement).appendChild(lc);
  }
  global.VegaCore = new Proxy({}, {
    get: function (_t, prop) {
      return global.__VegaCoreImpl ? global.__VegaCoreImpl[prop] : undefined;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
