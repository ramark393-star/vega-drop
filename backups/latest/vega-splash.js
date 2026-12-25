(function () {
  if (window.__vegaSplashInit) return;
  window.__vegaSplashInit = true;

  var APPS = {
    main: {
      badge: "ANDHRA PRADESH SUPER APP",
      splashMsg: "VEGA DROP కుటుంబంలోకి హృదయపూర్వక స్వాగతం! మీరు మాతో ఉన్నందుకు ధన్యవాదాలు — మీ ప్రతి అవసరాన్ని వేగంగా, నమ్మకంగా మీ ఇంటి వద్దకే చేర్చే ఆంధ్రప్రదేశ్ సూపర్ యాప్.",
      bannerTitle: "మీరు మాతో ఉన్నందుకు ధన్యవాదాలు & శుభాకాంక్షలు! 🙏",
      bannerSub: "ఆంధ్రప్రదేశ్ సూపర్ యాప్ • ఫుడ్, కిరాణా, పార్శిల్ & రైడ్స్ — అన్నీ ఒక్కటే వేదికపై!"
    },
    customer: {
      badge: "CUSTOMER SUPER APP",
      splashMsg: "మీరు మాతో ఉన్నందుకు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు! వేడి వేడి ఆహారం, తాజా కిరాణా, పార్శిల్ మరియు వేగవంతమైన రైడ్‌లు — ఒక్క క్లిక్‌తో మీ ఇంటి వద్దకే!",
      bannerTitle: "మీరు మాతో ఉన్నందుకు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు! 🎉",
      bannerSub: "తాజా ఆఫర్లు & ఫాస్ట్ డెలివరీ • వేడి ఫుడ్, కిరాణా & రైడ్‌లు మీ ఇంటి వద్దకే!"
    },
    rider: {
      badge: "DELIVERY & RIDE PARTNER",
      splashMsg: "మా గౌరవనీయ డెలివరీ పార్ట్‌నర్‌కు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు! మీ ప్రతి ప్రయాణం సురక్షితంగా, లాభదాయకంగా సాగాలని కోరుకుంటున్నాము.",
      bannerTitle: "మీరు మాతో ఉన్నందుకు ధన్యవాదాలు & శుభాకాంక్షలు! 🛵",
      bannerSub: "ప్రతి రైడ్, ప్రతి డెలివరీతో మరింత ఆదాయం • సురక్షిత ప్రయాణం, అదనపు ప్రోత్సాహకాలు!"
    },
    shop: {
      badge: "MERCHANT & SHOP PARTNER",
      splashMsg: "మా వ్యాపార భాగస్వామికి హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు! మీ వ్యాపారం వేల మంది కస్టమర్లకు చేరువై మరింత అభివృద్ధి చెందాలని ఆకాంక్షిస్తున్నాము.",
      bannerTitle: "మీరు మాతో ఉన్నందుకు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు! 🏪",
      bannerSub: "వేల మంది కస్టమర్లకు చేరువ • మీ ఆర్డర్లు & ఆదాయాన్ని వేగంగా పెంచుకోండి!"
    },
    admin: {
      badge: "COMMAND CENTER",
      splashMsg: "VEGA DROP కమాండ్ సెంటర్‌కు స్వాగతం! మీరు మాతో ఉన్నందుకు ధన్యవాదాలు — ప్రతి ఆర్డర్, రైడర్ మరియు వ్యాపార భాగస్వామిని సమర్థవంతంగా నడిపించే శక్తి కేంద్రం.",
      bannerTitle: "మీరు మాతో ఉన్నందుకు ధన్యవాదాలు & శుభాకాంక్షలు! ⚡",
      bannerSub: "Maddineni Technologies Command Center • లైవ్ ఆపరేషన్స్ & పూర్తి నియంత్రణ."
    },
    support: {
      badge: "24x7 SUPPORT DESK",
      splashMsg: "మీరు మాతో ఉన్నందుకు ధన్యవాదాలు! మీ ప్రతి సందేహానికి వేగవంతమైన పరిష్కారం అందించడానికి మేము ఎల్లప్పుడూ సిద్ధంగా ఉన్నాము.",
      bannerTitle: "మీరు మాతో ఉన్నందుకు ధన్యవాదాలు & శుభాకాంక్షలు! 💬",
      bannerSub: "వేగవంతమైన సహాయం • మీ ప్రతి సమస్యకు తక్షణ పరిష్కారం మా బాధ్యత."
    }
  };

  function detectApp() {
    var hint = (window.VEGA_APP_TYPE || "").toLowerCase();
    var path = (window.location.pathname || "").toLowerCase();
    var title = (document.title || "").toLowerCase();
    var combined = hint + " " + path + " " + title;
    if (combined.indexOf("customer") !== -1) return "customer";
    if (combined.indexOf("rider") !== -1) return "rider";
    if (combined.indexOf("shop") !== -1) return "shop";
    if (combined.indexOf("admin") !== -1) return "admin";
    if (combined.indexOf("support") !== -1) return "support";
    return "main";
  }

  function injectStyles() {
    if (document.getElementById("vega-splash-styles")) return;
    var css = [
      "#vega-splash-overlay{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;color:#fff;background:radial-gradient(circle at 20% 20%,rgba(255,152,0,0.22),transparent 45%),radial-gradient(circle at 80% 80%,rgba(0,212,255,0.18),transparent 45%),linear-gradient(150deg,#080c18 0%,#121a33 55%,#0b1324 100%);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;transition:opacity .55s ease,visibility .55s ease;overflow:hidden;}",
      "#vega-splash-overlay.vega-fade-out{opacity:0;visibility:hidden;pointer-events:none;}",
      ".vega-sp-logo-wrap{position:relative;width:96px;height:96px;border-radius:26px;background:linear-gradient(135deg,#ff7a00,#ffb300);display:flex;align-items:center;justify-content:center;box-shadow:0 14px 40px rgba(255,138,0,0.45);animation:vegaPulse 1.6s ease-in-out infinite;margin-bottom:18px;}",
      ".vega-sp-logo-wrap svg{width:54px;height:54px;fill:#fff;}",
      ".vega-sp-title{font-size:34px;font-weight:900;letter-spacing:2.5px;margin:0;background:linear-gradient(90deg,#ffffff,#ffd54f,#ffffff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}",
      ".vega-sp-company{font-size:13px;font-weight:700;letter-spacing:3.2px;color:#38bdf8;margin:6px 0 14px;text-transform:uppercase;}",
      ".vega-sp-badge{display:inline-block;padding:5px 14px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1.2px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,213,79,0.4);color:#ffd54f;margin-bottom:18px;}",
      ".vega-sp-msg{max-width:460px;font-size:15px;line-height:1.65;color:#e2e8f0;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:16px 20px;margin:0 0 22px;backdrop-filter:blur(8px);}",
      ".vega-sp-bar{width:220px;height:5px;border-radius:999px;background:rgba(255,255,255,0.15);overflow:hidden;}",
      ".vega-sp-bar-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#ff7a00,#ffd54f,#38bdf8);animation:vegaLoad 2.15s cubic-bezier(.22,.8,.36,1) forwards;}",
      "@keyframes vegaPulse{0%,100%{transform:scale(1);box-shadow:0 14px 40px rgba(255,138,0,0.42);}50%{transform:scale(1.06);box-shadow:0 18px 52px rgba(255,179,0,0.65);}}",
      "@keyframes vegaLoad{0%{width:0%;}100%{width:100%;}}",
      "#vega-welcome-banner{position:relative;z-index:9999;max-width:1160px;margin:10px auto;padding:12px 16px;border-radius:14px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 65%,#172554 100%);color:#f8fafc;border:1px solid rgba(255,193,7,0.38);box-shadow:0 8px 24px rgba(15,23,42,0.22);display:flex;align-items:center;justify-content:space-between;gap:12px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;}",
      ".vega-wb-left{display:flex;flex-direction:column;gap:3px;text-align:left;}",
      ".vega-wb-title{font-size:14px;font-weight:800;color:#ffd54f;}",
      ".vega-wb-sub{font-size:12.5px;line-height:1.45;color:#e2e8f0;}",
      ".vega-wb-close{background:rgba(255,255,255,0.12);border:none;color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:16px;line-height:28px;text-align:center;flex-shrink:0;}",
      ".vega-wb-close:hover{background:rgba(255,255,255,0.25);}"
    ].join("");
    var style = document.createElement("style");
    style.id = "vega-splash-styles";
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function mount() {
    if (!document.body) return;
    injectStyles();
    var appKey = detectApp();
    var cfg = APPS[appKey] || APPS.main;

    if (!document.getElementById("vega-splash-overlay")) {
      var overlay = document.createElement("div");
      overlay.id = "vega-splash-overlay";
      overlay.innerHTML =
        '<div class="vega-sp-logo-wrap">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>' +
        '</div>' +
        '<h1 class="vega-sp-title">VEGA DROP</h1>' +
        '<div class="vega-sp-company">MADDINENI TECHNOLOGIES</div>' +
        '<div class="vega-sp-badge">' + cfg.badge + '</div>' +
        '<p class="vega-sp-msg">' + cfg.splashMsg + '</p>' +
        '<div class="vega-sp-bar"><div class="vega-sp-bar-fill"></div></div>';
      document.body.appendChild(overlay);

      setTimeout(function () {
        overlay.classList.add("vega-fade-out");
        setTimeout(function () {
          if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 600);
      }, 2200);
    }

    if (!document.getElementById("vega-welcome-banner")) {
      var banner = document.createElement("div");
      banner.id = "vega-welcome-banner";
      banner.innerHTML =
        '<div class="vega-wb-left">' +
          '<div class="vega-wb-title">' + cfg.bannerTitle + '</div>' +
          '<div class="vega-wb-sub">' + cfg.bannerSub + '</div>' +
        '</div>' +
        '<button type="button" class="vega-wb-close" aria-label="Close welcome banner">&times;</button>';
      banner.querySelector(".vega-wb-close").onclick = function () {
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      };
      document.body.insertBefore(banner, document.body.firstChild);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
