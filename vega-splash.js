(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__vegaSplashInit) return;
  window.__vegaSplashInit = true;

  const path = (location.pathname || '').toLowerCase();
  const mode =
    path.includes('customer') ? 'customer' :
    path.includes('rider')    ? 'rider' :
    path.includes('shop')     ? 'shop' :
    path.includes('admin')    ? 'admin' :
    path.includes('support')  ? 'support' : 'main';

  const COPY = {
    main: {
      badge: 'SUPER APP SUITE',
      te: 'మీరు మాతో ఉన్నందుకు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు!',
      en: 'Every ride, meal, parcel, and store — united in one effortless experience.'
    },
    customer: {
      badge: 'CUSTOMER SUPER APP',
      te: 'మీరు మాతో ఉన్నందుకు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు!',
      en: 'Hot meals, fresh groceries, instant parcels, and fast rides — right at your door.'
    },
    rider: {
      badge: 'DELIVERY PARTNER',
      te: 'మా గౌరవనీయ డెలివరీ పార్ట్‌నర్‌కు హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు!',
      en: 'Safe roads, steady earnings, and pride in every mile you deliver.'
    },
    shop: {
      badge: 'MERCHANT PARTNER',
      te: 'మా వ్యాపార భాగస్వామికి హృదయపూర్వక ధన్యవాదాలు & శుభాకాంక్షలు!',
      en: 'Grow your storefront and reach thousands of local customers every day.'
    },
    admin: {
      badge: 'COMMAND CENTER',
      te: 'VEGA DROP కమాండ్ సెంటర్‌కు స్వాగతం — మాతో ఉన్నందుకు ధన్యవాదాలు!',
      en: 'Precision operations across orders, riders, partners, and platform security.'
    },
    support: {
      badge: 'CARE & SUPPORT',
      te: 'మీరు మాతో ఉన్నందుకు ధన్యవాదాలు! మేము ఎల్లప్పుడూ మీ వెంటే.',
      en: 'Fast resolutions and human care whenever you need assistance.'
    }
  }[mode];

  const style = document.createElement('style');
  style.id = 'vega-splash-styles';
  style.textContent = `
    #vega-splash {
      position: fixed; inset: 0; z-index: 999999;
      display: flex; align-items: center; justify-content: center;
      padding: 28px;
      background:
        radial-gradient(circle at 50% 42%, rgba(255, 115, 0, 0.24), transparent 58%),
        linear-gradient(160deg, #070b14 0%, #0f172a 58%, #060911 100%);
      color: #f8fafc;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.55s ease;
      cursor: pointer;
    }
    #vega-splash.vega-hide { opacity: 0; visibility: hidden; pointer-events: none; }
    .vega-splash-inner {
      max-width: 460px; width: 100%; text-align: center;
      animation: vegaWordRise 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .vega-wordmark {
      position: relative;
      z-index: 2;
      margin: 0;
      font-size: clamp(38px, 8.5vw, 56px);
      font-weight: 900;
      letter-spacing: 0.14em;
      line-height: 1.05;
      color: #ffffff;
      text-shadow: 0 4px 20px rgba(0, 0, 0, 0.85);
      text-indent: 0.14em;
    }
    .vega-wordmark .vega-drop-accent {
      color: #ff8a00;
    }
    .vega-rule {
      width: 72px; height: 3px; border-radius: 999px;
      margin: 14px auto 12px;
      background: linear-gradient(90deg, transparent, #ff7a00, #ffd166, transparent);
    }
    .vega-brand-sub {
      margin: 0 0 18px;
      font-size: 12px; font-weight: 700;
      letter-spacing: 0.34em; text-transform: uppercase;
      color: #e2e8f0;
      text-indent: 0.34em;
    }
    .vega-pill {
      display: inline-block; padding: 5px 14px; border-radius: 999px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.14em;
      background: rgba(255, 122, 0, 0.16); border: 1px solid rgba(255, 184, 77, 0.35);
      color: #ffd166; margin-bottom: 14px;
    }
    .vega-greet-te { margin: 0 0 6px; font-size: 15px; font-weight: 600; color: #f8fafc; line-height: 1.55; }
    .vega-greet-en { margin: 0; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
    .vega-bar {
      width: 180px; height: 3px; border-radius: 999px; margin: 26px auto 0;
      background: rgba(255,255,255,0.12); overflow: hidden;
    }
    .vega-bar > i {
      display: block; height: 100%; width: 100%;
      background: linear-gradient(90deg, #ff6b00, #ffd166);
      transform-origin: left; animation: vegaLoad 2.3s ease forwards;
    }
    #vega-welcome-banner {
      margin: 12px auto; max-width: 1120px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 16px; border-radius: 14px;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: #f8fafc; border: 1px solid rgba(255, 184, 77, 0.28);
      box-shadow: 0 10px 26px rgba(15, 23, 42, 0.14);
      font-family: system-ui, -apple-system, sans-serif;
    }
    #vega-welcome-banner strong { display: block; font-size: 13.5px; color: #ffd166; letter-spacing: 0.06em; }
    #vega-welcome-banner span { display: block; font-size: 12px; color: #cbd5e1; margin-top: 2px; }
    #vega-welcome-close {
      background: rgba(255,255,255,0.1); color: #fff; border: 0;
      border-radius: 8px; padding: 6px 10px; cursor: pointer; font-size: 12px;
    }
    @keyframes vegaWordRise {
      from { opacity: 0; transform: translateY(16px) scale(0.96); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes vegaLoad {
      from { transform: scaleX(0); }
      to   { transform: scaleX(1); }
    }
  `;

  function mount() {
    if (!document.getElementById('vega-splash-styles')) {
      document.head.appendChild(style);
    }

    if (!document.getElementById('vega-splash')) {
      const splash = document.createElement('div');
      splash.id = 'vega-splash';
      splash.innerHTML = `
        <div class="vega-splash-inner">
          <h1 class="vega-wordmark">VEGA <span class="vega-drop-accent">DROP</span></h1>
          <div class="vega-rule"></div>
          <div class="vega-brand-sub">MADDINENI TECHNOLOGIES</div>
          <div class="vega-pill">${COPY.badge}</div>
          <p class="vega-greet-te">${COPY.te}</p>
          <p class="vega-greet-en">${COPY.en}</p>
          <div class="vega-bar"><i></i></div>
        </div>
      `;
      const dismiss = () => splash.classList.add('vega-hide');
      splash.addEventListener('click', dismiss);
      document.body.appendChild(splash);
      setTimeout(dismiss, 2400);
      setTimeout(() => splash.remove(), 3100);
    }

    if (!document.getElementById('vega-welcome-banner')) {
      const banner = document.createElement('div');
      banner.id = 'vega-welcome-banner';
      banner.innerHTML = `
        <div>
          <strong>VEGA DROP • MADDINENI TECHNOLOGIES</strong>
          <span>${COPY.te}</span>
        </div>
        <button id="vega-welcome-close" type="button" aria-label="Dismiss">✕</button>
      `;
      banner.querySelector('#vega-welcome-close').addEventListener('click', () => banner.remove());
      document.body.insertBefore(banner, document.body.firstChild);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
