/* Vega Drop - Root Compatibility Wrapper -> assets/vega-core.js */
(function (global) {
  'use strict';
  if (global.VegaCore) return;
  if (typeof document !== 'undefined') {
    var head = document.head || document.documentElement;
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'vega-consumer-ui.css';
    head.appendChild(css);
    var s = document.createElement('script');
    s.src = './assets/vega-core.js';
    head.appendChild(s);
    var lc = document.createElement('script');
    lc.src = 'vega-live-catalog.js';
    lc.defer = true;
    head.appendChild(lc);
  }
  global.VegaCore = new Proxy({}, {
    get: function (_t, prop) {
      return global.__VegaCoreImpl ? global.__VegaCoreImpl[prop] : undefined;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
