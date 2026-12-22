/**
 * Vega Drop - Modular Portal UI Engine
 * Supports: customer, shop, admin, support
 * Made in India, Andhra Pradesh
 */
(function (global) {
  'use strict';

  const PORTALS = {
    customer: {
      title: 'Vega Drop Customer | కస్టమర్ పోర్టల్',
      badge: 'Customer / కస్టమర్',
      otpCap: Infinity,
      sections: [
        { key: 'browse', label: 'Browse & Order / ఆర్డర్ చేయండి' },
        { key: 'orders', label: 'My Orders / నా ఆర్డర్లు' }
      ]
    },
    shop: {
      title: 'Vega Drop Shop | దుకాణం పోర్టల్',
      badge: 'Shop Partner / దుకాణం',
      otpCap: 3,
      sections: [
        { key: 'incoming', label: 'Incoming Orders / కొత్త ఆర్డర్లు' },
        { key: 'catalog', label: 'Menu & Stock / మెనూ & స్టాక్' }
      ]
    },
    admin: {
      title: 'Vega Drop Admin | అడ్మిన్ పోర్టల్',
      badge: 'Admin / అడ్మిన్',
      otpCap: 3,
      sections: [
        { key: 'overview', label: 'Live Operations / లైవ్ ఆపరేషన్స్' },
        { key: 'splits', label: 'Order Splits / చెల్లింపు విభజన' }
      ]
    },
    support: {
      title: 'Vega Drop Support | సహాయ పోర్టల్',
      badge: 'Support / సహాయం',
      otpCap: 3,
      sections: [
        { key: 'tickets', label: 'Active Tickets / టికెట్లు' },
        { key: 'lookup', label: 'Order Lookup / ఆర్డర్ శోధన' }
      ]
    }
  };

  function getTodayKey(portalId) {
    const d = new Date().toISOString().slice(0, 10);
    return 'vega_otp_count_' + portalId + '_' + d;
  }

  function getOtpCount(portalId) {
    return parseInt(localStorage.getItem(getTodayKey(portalId)) || '0', 10);
  }

  function incrementOtpCount(portalId) {
    const next = getOtpCount(portalId) + 1;
    localStorage.setItem(getTodayKey(portalId), String(next));
    return next;
  }

  function getSessionKey(portalId) {
    return 'vega_session_' + portalId;
  }

  function initVegaPortal(portalId) {
    const pid = PORTALS[portalId] ? portalId : 'customer';
    const cfg = PORTALS[pid];
    const root = document.getElementById('app') || document.body;

    function getSession() {
      try {
        return JSON.parse(localStorage.getItem(getSessionKey(pid)) || 'null');
      } catch (e) {
        return null;
      }
    }

    function setSession(data) {
      if (data) {
        localStorage.setItem(getSessionKey(pid), JSON.stringify(data));
      } else {
        localStorage.removeItem(getSessionKey(pid));
      }
      render();
    }

    function toggleDrawer(open) {
      const drawer = document.getElementById('sideDrawer');
      const backdrop = document.getElementById('drawerBackdrop');
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
    }

    async function handleSendOtp() {
      const phoneEl = document.getElementById('vegaPhone');
      const statusEl = document.getElementById('vegaAuthStatus');
      const phone = phoneEl ? phoneEl.value.trim() : '';

      if (pid !== 'customer' && getOtpCount(pid) >= cfg.otpCap) {
        statusEl.textContent = 'Daily 3-OTP limit reached for ' + pid + ' portal. / రోజువారీ 3-OTP పరిమితి పూర్తయింది.';
        return;
      }

      try {
        statusEl.textContent = 'Sending WhatsApp OTP... / OTP పంపబడుతోంది...';
        await global.VegaBridge.sendWhatsAppOtp(phone, pid);
        if (pid !== 'customer') incrementOtpCount(pid);
        const otpRow = document.getElementById('vegaOtpRow');
        if (otpRow) otpRow.style.display = 'block';
        statusEl.textContent = 'OTP sent via WhatsApp! / WhatsApp ద్వారా OTP పంపబడింది!';
      } catch (err) {
        statusEl.textContent = err.message || 'Failed to send OTP';
      }
    }

    async function handleVerifyOtp() {
      const phoneEl = document.getElementById('vegaPhone');
      const otpEl = document.getElementById('vegaOtp');
      const statusEl = document.getElementById('vegaAuthStatus');
      const phone = phoneEl ? phoneEl.value.trim() : '';
      const otp = otpEl ? otpEl.value.trim() : '';

      try {
        statusEl.textContent = 'Verifying... / నిర్ధారిస్తోంది...';
        const res = await global.VegaBridge.verifyWhatsAppOtp(phone, otp, pid);
        if (res && (res.verified || res.ok || res.success)) {
          setSession({ phone, portal: pid, loginAt: Date.now() });
        } else {
          statusEl.textContent = 'Invalid OTP / చెల్లని OTP';
        }
      } catch (err) {
        statusEl.textContent = err.message || 'Verification failed';
      }
    }

    async function loadPortalData(session) {
      const box = document.getElementById('vegaPortalContent');
      if (!box || !global.VegaBridge) return;
      try {
        const path = pid === 'customer' ? 'orders' : pid === 'shop' ? 'shops' : pid === 'admin' ? 'summary' : 'tickets';
        const data = await global.VegaBridge.dbGet(path);
        const count = data && typeof data === 'object' ? Object.keys(data).length : 0;
        const splitSample = global.VegaBridge.calculateOrderSplits(250, 3.5);
        box.innerHTML =
          '<div class="vega-card">' +
          '<div class="vega-badge">' + cfg.badge + '</div>' +
          '<h2 class="vega-title" style="margin-top:8px;">Welcome / స్వాగతం (' + session.phone + ')</h2>' +
          '<p class="vega-subtitle">Live RTDB records in <b>' + path + '</b>: ' + count + '</p>' +
          '<p class="vega-subtitle">Sample Split (₹250, 3.5km): Grand Total ₹' + splitSample.grandTotal + ' | Shop ₹' + splitSample.shopPayout + ' | Rider ₹' + splitSample.riderPayout + '</p>' +
          '</div>';
      } catch (e) {
        box.innerHTML = '<div class="vega-card"><p class="vega-subtitle">Ready / సిద్ధంగా ఉంది (' + pid + ')</p></div>';
      }
    }

    function render() {
      const session = getSession();
      document.body.classList.toggle('is-logged-out', !session);

      const remaining = pid === 'customer' ? 'Unlimited' : Math.max(0, cfg.otpCap - getOtpCount(pid)) + ' / ' + cfg.otpCap;

      root.innerHTML =
        '<header class="vega-header">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<button id="menuBtn" class="vega-btn vega-btn-ghost" type="button">☰</button>' +
            '<div class="vega-brand"><span class="vega-brand-dot"></span><span>' + cfg.title + '</span></div>' +
          '</div>' +
          '<button id="logoutBtn" class="vega-btn vega-btn-ghost" type="button">Logout / లాగ్అవుట్</button>' +
        '</header>' +
        '<div id="drawerBackdrop"></div>' +
        '<aside id="sideDrawer">' +
          '<h3 class="vega-title">' + cfg.badge + '</h3>' +
          cfg.sections.map(function (s) {
            return '<div style="padding:10px 0;border-bottom:1px solid var(--border-subtle);">' + s.label + '</div>';
          }).join('') +
        '</aside>' +
        '<main class="vega-container">' +
          (!session
            ? '<section class="vega-card">' +
                '<span class="vega-badge vega-badge-orange">' + cfg.badge + '</span>' +
                '<h1 class="vega-title" style="margin-top:10px;">WhatsApp Login / వాట్సాప్ లాగిన్</h1>' +
                '<p class="vega-subtitle">Daily OTPs left / నేటి OTPలు: ' + remaining + '</p>' +
                '<input id="vegaPhone" class="vega-input" type="tel" maxlength="10" placeholder="10-digit mobile / 10 అంకెల మొబైల్ నంబర్" />' +
                '<button id="vegaSendOtpBtn" class="vega-btn vega-btn-primary" type="button">Send WhatsApp OTP / OTP పంపండి</button>' +
                '<div id="vegaOtpRow" style="display:none;margin-top:12px;">' +
                  '<input id="vegaOtp" class="vega-input" type="text" maxlength="6" placeholder="Enter OTP / OTP నమోదు చేయండి" />' +
                  '<button id="vegaVerifyOtpBtn" class="vega-btn vega-btn-success" style="width:100%;" type="button">Verify &amp; Login / నిర్ధారించండి</button>' +
                '</div>' +
                '<p id="vegaAuthStatus" class="vega-subtitle" style="margin-top:10px;"></p>' +
              '</section>'
            : '<div id="vegaPortalContent"><div class="vega-card">Loading... / లోడ్ అవుతోంది...</div></div>') +
        '</main>' +
        '<footer class="vega-footer">Vega Drop &bull; Made in India, Andhra Pradesh &bull; ఆంధ్రప్రదేశ్, భారతదేశం</footer>';

      const menuBtn = document.getElementById('menuBtn');
      const backdrop = document.getElementById('drawerBackdrop');
      const logoutBtn = document.getElementById('logoutBtn');
      const sendBtn = document.getElementById('vegaSendOtpBtn');
      const verifyBtn = document.getElementById('vegaVerifyOtpBtn');

      if (menuBtn) menuBtn.onclick = function () { toggleDrawer(true); };
      if (backdrop) backdrop.onclick = function () { toggleDrawer(false); };
      if (logoutBtn) logoutBtn.onclick = function () { setSession(null); };
      if (sendBtn) sendBtn.onclick = handleSendOtp;
      if (verifyBtn) verifyBtn.onclick = handleVerifyOtp;

      if (session) loadPortalData(session);
    }

    render();
  }

  global.initVegaPortal = initVegaPortal;
})(window);
