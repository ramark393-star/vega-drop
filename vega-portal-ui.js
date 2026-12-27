(function (global) {
  'use strict';

  var PORTALS = {
    customer: {
      title: 'Vega Drop Customer • కస్టమర్ పోర్టల్',
      subtitle: 'Fast local delivery in Vijayawada • విజయవాడలో వేగవంతమైన డెలివరీ',
      roleLabel: 'Customer / కస్టమర్'
    },
    shop: {
      title: 'Vega Drop Shop • షాప్ పోర్టల్',
      subtitle: 'Manage store orders & dispatch • షాప్ ఆర్డర్లు & డిస్పాచ్ నిర్వహణ',
      roleLabel: 'Shop Partner / షాప్ భాగస్వామి'
    },
    admin: {
      title: 'Vega Drop Admin • అడ్మిన్ పోర్టల్',
      subtitle: 'Operations & zone control • ఆపరేషన్స్ & జోన్ నియంత్రణ',
      roleLabel: 'Admin / అడ్మిన్'
    },
    support: {
      title: 'Vega Drop Support • సపోర్ట్ పోర్టల్',
      subtitle: 'Customer & partner helpdesk • కస్టమర్ & పార్ట్‌నర్ సహాయ కేంద్రం',
      roleLabel: 'Support / సపోర్ట్'
    }
  };

  var VIJAYAWADA_ZONES = [
    { id: 'benz-circle', label: 'Benz Circle • బెంజ్ సర్కిల్' },
    { id: 'patamata', label: 'Patamata • పటమట' },
    { id: 'moghalrajpuram', label: 'Moghalrajpuram • మొగల్రాజపురం' },
    { id: 'gandhinagar', label: 'Gandhi Nagar • గాంధీ నగర్' },
    { id: 'gunadala', label: 'Gunadala • గుణదల' },
    { id: 'autonagar', label: 'Auto Nagar • ఆటో నగర్' }
  ];

  var state = {
    portal: 'customer',
    phone: '',
    otpSent: false,
    authenticated: false,
    zone: 'benz-circle',
    statusMsg: '',
    statusType: 'info',
    orders: []
  };

  function injectStyles() {
    if (document.getElementById('vega-portal-styles')) return;
    var style = document.createElement('style');
    style.id = 'vega-portal-styles';
    style.textContent =
      '*{box-sizing:border-box}' +
      'body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0B0F19;color:#F8FAFC;line-height:1.45}' +
      '.vega-wrap{max-width:480px;margin:0 auto;padding:16px;min-height:100vh}' +
      '.vega-card{background:#111827;border:1px solid #1F2937;border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 8px 24px rgba(0,0,0,0.35)}' +
      '.vega-badge{display:inline-block;background:rgba(255,107,0,0.16);color:#FF6B00;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;margin-bottom:8px}' +
      '.vega-title{margin:0 0 4px;font-size:20px;font-weight:800;color:#FFFFFF}' +
      '.vega-sub{margin:0 0 14px;font-size:13px;color:#9CA3AF}' +
      '.vega-label{display:block;font-size:13px;font-weight:600;color:#D1D5DB;margin:10px 0 6px}' +
      '.vega-input,.vega-select,.vega-textarea{width:100%;padding:12px 14px;border-radius:10px;border:1px solid #374151;background:#0B0F19;color:#F9FAFB;font-size:15px;outline:none}' +
      '.vega-input:focus,.vega-select:focus,.vega-textarea:focus{border-color:#FF6B00}' +
      '.vega-btn{width:100%;padding:13px 16px;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;margin-top:12px;transition:opacity .15s}' +
      '.vega-btn:disabled{opacity:0.55;cursor:not-allowed}' +
      '#vega-send-otp,.vega-btn-primary{background:#FF6B00;color:#0B0F19}' +
      '.vega-btn-secondary{background:#1F2937;color:#F9FAFC;border:1px solid #374151}' +
      '.vega-status{margin-top:12px;padding:10px 12px;border-radius:10px;font-size:13px;background:#1F2937;color:#E5E7EB}' +
      '.vega-status.error{background:rgba(239,68,68,0.18);color:#FCA5A5;border:1px solid rgba(239,68,68,0.35)}' +
      '.vega-status.ok{background:rgba(16,185,129,0.18);color:#6EE7B7;border:1px solid rgba(16,185,129,0.35)}' +
      '.vega-row{display:flex;justify-content:space-between;align-items:center;gap:8px}' +
      '.vega-order{padding:12px;border-radius:12px;background:#0B0F19;border:1px solid #1F2937;margin-top:10px;font-size:13px}';
    document.head.appendChild(style);
  }

  function getBridge() {
    var syncBridge = global.VegaSync || global.VegaSyncBridge || global.vegaSyncBridge;
    if (syncBridge) {
      return Object.assign({}, syncBridge, {
        sendOtp: function (phone, role) {
          return syncBridge.sendWhatsAppOtp
            ? syncBridge.sendWhatsAppOtp(phone, role)
            : Promise.resolve({ ok: false, error: 'OTP service unavailable.' });
        },
        verifyOtp: function (phone, otp, role) {
          return syncBridge.verifyWhatsAppOtp
            ? syncBridge.verifyWhatsAppOtp(phone, otp, role)
            : Promise.resolve({ ok: false, error: 'OTP service unavailable.' });
        }
      });
    }
    return {
      sendOtp: function () {
        return Promise.resolve({ ok: false, error: 'OTP service unavailable.' });
      },
      verifyOtp: function () {
        return Promise.resolve({ ok: false, error: 'OTP service unavailable.' });
      },
      createOrder: function (payload) {
        return Promise.resolve({ ok: true, id: 'VD-' + Date.now().toString().slice(-5), data: payload });
      },
      listOrders: function () {
        return Promise.resolve({ ok: true, orders: state.orders });
      },
      updateOrderStatus: function (id, status) {
        return Promise.resolve({ ok: true, id: id, status: status });
      }
    };
  }

  function setStatus(msg, type) {
    state.statusMsg = msg || '';
    state.statusType = type || 'info';
    var box = document.getElementById('vega-status');
    if (box) {
      box.textContent = state.statusMsg;
      box.className = 'vega-status ' + state.statusType;
      box.style.display = state.statusMsg ? 'block' : 'none';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderAuthCard(cfg) {
    var otpSection = state.otpSent
      ? '<label class="vega-label" for="vega-otp">Enter OTP / ఓటీపీ నమోదు చేయండి</label>' +
        '<input id="vega-otp" class="vega-input" type="tel" inputmode="numeric" maxlength="6" placeholder="6-digit OTP" />' +
        '<button id="vega-verify-otp" class="vega-btn vega-btn-primary" type="button">Verify & Login / లాగిన్ చేయండి</button>'
      : '';
    return (
      '<div class="vega-card">' +
        '<span class="vega-badge">' + escapeHtml(cfg.roleLabel) + '</span>' +
        '<h1 class="vega-title">' + escapeHtml(cfg.title) + '</h1>' +
        '<p class="vega-sub">' + escapeHtml(cfg.subtitle) + '</p>' +
        '<label class="vega-label" for="vega-phone">Mobile Number / మొబైల్ నంబర్</label>' +
        '<input id="vega-phone" class="vega-input" type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile / 10 అంకెల నంబర్" value="' + escapeHtml(state.phone) + '" />' +
        '<button id="vega-send-otp" class="vega-btn" type="button">' + (state.otpSent ? 'Resend OTP / మళ్లీ ఓటీపీ పంపండి' : 'Send OTP / ఓటీపీ పంపండి') + '</button>' +
        otpSection +
        '<div id="vega-status" class="vega-status ' + escapeHtml(state.statusType) + '" style="display:' + (state.statusMsg ? 'block' : 'none') + '">' + escapeHtml(state.statusMsg) + '</div>' +
      '</div>'
    );
  }

  function renderZoneOptions() {
    return VIJAYAWADA_ZONES.map(function (z) {
      var sel = z.id === state.zone ? ' selected' : '';
      return '<option value="' + escapeHtml(z.id) + '"' + sel + '>' + escapeHtml(z.label) + '</option>';
    }).join('');
  }

  function renderFlowCard() {
    if (state.portal === 'customer') {
      return (
        '<div class="vega-card">' +
          '<div class="vega-row"><h2 class="vega-title" style="font-size:17px">New Drop Order / కొత్త ఆర్డర్</h2><button id="vega-logout" class="vega-btn-secondary" style="padding:6px 10px;border-radius:8px;font-size:12px" type="button">Logout</button></div>' +
          '<label class="vega-label" for="vega-zone">Vijayawada Zone / జోన్</label>' +
          '<select id="vega-zone" class="vega-select">' + renderZoneOptions() + '</select>' +
          '<label class="vega-label" for="vega-item">Items / వస్తువులు</label>' +
          '<textarea id="vega-item" class="vega-textarea" rows="3" placeholder="Groceries, parcel, medicine... / కిరాణా, పార్శిల్..."></textarea>' +
          '<button id="vega-place-order" class="vega-btn vega-btn-primary" type="button">Place Order / ఆర్డర్ చేయండి</button>' +
        '</div>'
      );
    }
    if (state.portal === 'shop') {
      return (
        '<div class="vega-card">' +
          '<div class="vega-row"><h2 class="vega-title" style="font-size:17px">Shop Orders / షాప్ ఆర్డర్లు</h2><button id="vega-logout" class="vega-btn-secondary" style="padding:6px 10px;border-radius:8px;font-size:12px" type="button">Logout</button></div>' +
          '<p class="vega-sub">Accept & dispatch active orders • ఆర్డర్లను అంగీకరించి పంపండి</p>' +
          '<button id="vega-refresh-orders" class="vega-btn vega-btn-primary" type="button">Refresh Orders / ఆర్డర్లు రిఫ్రెష్ చేయండి</button>' +
        '</div>'
      );
    }
    if (state.portal === 'admin') {
      return (
        '<div class="vega-card">' +
          '<div class="vega-row"><h2 class="vega-title" style="font-size:17px">Admin Control / అడ్మిన్ నియంత్రణ</h2><button id="vega-logout" class="vega-btn-secondary" style="padding:6px 10px;border-radius:8px;font-size:12px" type="button">Logout</button></div>' +
          '<label class="vega-label" for="vega-zone">Filter Zone / జోన్</label>' +
          '<select id="vega-zone" class="vega-select">' + renderZoneOptions() + '</select>' +
          '<button id="vega-refresh-orders" class="vega-btn vega-btn-primary" type="button">Load Live Metrics / లైవ్ వివరాలు</button>' +
        '</div>'
      );
    }
    return (
      '<div class="vega-card">' +
        '<div class="vega-row"><h2 class="vega-title" style="font-size:17px">Support Desk / సపోర్ట్ డెస్క్</h2><button id="vega-logout" class="vega-btn-secondary" style="padding:6px 10px;border-radius:8px;font-size:12px" type="button">Logout</button></div>' +
        '<label class="vega-label" for="vega-ticket">Order ID or Issue / ఆర్డర్ ఐడీ లేదా సమస్య</label>' +
        '<input id="vega-ticket" class="vega-input" type="text" placeholder="VD-12345" />' +
        '<button id="vega-create-ticket" class="vega-btn vega-btn-primary" type="button">Log Support Ticket / టికెట్ నమోదు చేయండి</button>' +
      '</div>'
    );
  }

  function bindAuthEvents() {
    var bridge = getBridge();
    var phoneEl = document.getElementById('vega-phone');
    var sendBtn = document.getElementById('vega-send-otp');
    var verifyBtn = document.getElementById('vega-verify-otp');

    if (phoneEl) {
      phoneEl.addEventListener('input', function () {
        state.phone = phoneEl.value.replace(/\D/g, '').slice(0, 10);
        phoneEl.value = state.phone;
      });
    }

    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        var phone = (phoneEl ? phoneEl.value : state.phone).replace(/\D/g, '');
        if (phone.length < 10) {
          setStatus('Enter a valid 10-digit mobile number / సరైన 10 అంకెల నంబర్ ఇవ్వండి', 'error');
          return;
        }
        state.phone = phone;
        sendBtn.disabled = true;
        setStatus('Sending OTP... / ఓటీపీ పంపుతున్నాము...', 'info');
        Promise.resolve(bridge.sendOtp(phone, state.portal))
          .then(function (res) {
            sendBtn.disabled = false;
            if (res && res.ok === true) {
              state.otpSent = true;
              setStatus('OTP sent! Please enter it below / ఓటీపీ పంపబడింది!', 'ok');
              syncUI();
            } else {
              setStatus((res && res.message) || 'Failed to send OTP / ఓటీపీ పంపడం విఫలమైంది', 'error');
            }
          })
          .catch(function () {
            sendBtn.disabled = false;
            setStatus('Network error sending OTP / నెట్‌వర్క్ లోపం', 'error');
          });
      });
    }

    if (verifyBtn) {
      verifyBtn.addEventListener('click', function () {
        var otpEl = document.getElementById('vega-otp');
        var otp = otpEl ? otpEl.value.trim() : '';
        if (otp.length !== 6) {
          setStatus('Enter the 6-digit OTP / 6 అంకెల ఓటీపీ నమోదు చేయండి', 'error');
          return;
        }
        verifyBtn.disabled = true;
        setStatus('Verifying OTP... / ధృవీకరిస్తున్నాము...', 'info');
        Promise.resolve(bridge.verifyOtp(state.phone, otp, state.portal))
          .then(function (res) {
            verifyBtn.disabled = false;
            if (res && res.ok === true) {
              state.authenticated = true;
              setStatus('Login successful / లాగిన్ విజయవంతమైంది', 'ok');
              syncUI();
            } else {
              setStatus((res && res.message) || 'Invalid OTP / తప్పు ఓటీపీ', 'error');
            }
          })
          .catch(function () {
            verifyBtn.disabled = false;
            setStatus('Verification failed / ధృవీకరణ విఫలమైంది', 'error');
          });
      });
    }
  }

  function bindFlowEvents() {
    var bridge = getBridge();
    var logoutBtn = document.getElementById('vega-logout');
    var zoneEl = document.getElementById('vega-zone');
    var placeBtn = document.getElementById('vega-place-order');
    var refreshBtn = document.getElementById('vega-refresh-orders');
    var ticketBtn = document.getElementById('vega-create-ticket');

    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        state.authenticated = false;
        state.otpSent = false;
        setStatus('Logged out / లాగౌట్ అయ్యారు', 'info');
        syncUI();
      });
    }

    if (zoneEl) {
      zoneEl.addEventListener('change', function () {
        state.zone = zoneEl.value;
      });
    }

    if (placeBtn) {
      placeBtn.addEventListener('click', function () {
        var itemEl = document.getElementById('vega-item');
        var itemText = itemEl ? itemEl.value.trim() : '';
        if (!itemText) {
          setStatus('Please enter items / దయచేసి వస్తువులు నమోదు చేయండి', 'error');
          return;
        }
        placeBtn.disabled = true;
        Promise.resolve(bridge.createOrder ? bridge.createOrder({ phone: state.phone, zone: state.zone, items: itemText }) : { ok: true, id: 'VD-NEW' })
          .then(function (res) {
            placeBtn.disabled = false;
            if (res && res.ok === true) {
              state.orders.unshift({ id: res.id || 'VD-NEW', zone: state.zone, items: itemText, status: 'Placed' });
              if (itemEl) itemEl.value = '';
              setStatus('Order placed! / ఆర్డర్ నమోదైంది!', 'ok');
              syncUI();
            } else {
              setStatus((res && res.message) || 'Order failed / ఆర్డర్ విఫలమైంది', 'error');
            }
          });
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        Promise.resolve(bridge.listOrders ? bridge.listOrders(state.zone) : { ok: true, orders: state.orders })
          .then(function (res) {
            if (res && res.ok === true && Array.isArray(res.orders)) {
              state.orders = res.orders;
              setStatus('Orders updated / ఆర్డర్లు అప్‌డేట్ అయ్యాయి', 'ok');
              syncUI();
            }
          });
      });
    }

    if (ticketBtn) {
      ticketBtn.addEventListener('click', function () {
        var ticketEl = document.getElementById('vega-ticket');
        var note = ticketEl ? ticketEl.value.trim() : '';
        if (!note) {
          setStatus('Enter order ID or issue / ఆర్డర్ ఐడీ నమోదు చేయండి', 'error');
          return;
        }
        setStatus('Support ticket logged for ' + note + ' / టికెట్ నమోదైంది', 'ok');
        if (ticketEl) ticketEl.value = '';
      });
    }
  }

  function syncUI() {
    var root = document.getElementById('vega-portal-root') || document.getElementById('app') || document.body;
    if (!root) return;
    var cfg = PORTALS[state.portal] || PORTALS.customer;
    var html = '<div class="vega-wrap">';
    if (!state.authenticated) {
      html += renderAuthCard(cfg);
    } else {
      html += '<div class="vega-card"><span class="vega-badge">' + escapeHtml(cfg.roleLabel) + '</span><h1 class="vega-title">' + escapeHtml(cfg.title) + '</h1><div id="vega-status" class="vega-status ' + escapeHtml(state.statusType) + '" style="display:' + (state.statusMsg ? 'block' : 'none') + '">' + escapeHtml(state.statusMsg) + '</div></div>';
      html += renderFlowCard();
      if (state.orders.length) {
        html += '<div class="vega-card"><h3 class="vega-title" style="font-size:15px">Recent Orders / ఇటీవలి ఆర్డర్లు</h3>' +
          state.orders.map(function (o) {
            return '<div class="vega-order"><strong>' + escapeHtml(o.id) + '</strong> • ' + escapeHtml(o.zone) + '<br/>' + escapeHtml(o.items || '') + ' (' + escapeHtml(o.status || 'Active') + ')</div>';
          }).join('') +
        '</div>';
      }
    }
    html += '</div>';
    root.innerHTML = html;

    if (!state.authenticated) {
      bindAuthEvents();
    } else {
      bindFlowEvents();
    }
  }

  function initVegaPortal(portalType) {
    if (portalType && PORTALS[portalType]) {
      state.portal = portalType;
    } else {
      var path = (global.location && global.location.pathname || '').toLowerCase();
      if (path.indexOf('shop') !== -1) state.portal = 'shop';
      else if (path.indexOf('admin') !== -1) state.portal = 'admin';
      else if (path.indexOf('support') !== -1) state.portal = 'support';
      else state.portal = 'customer';
    }
    injectStyles();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncUI);
    } else {
      syncUI();
    }
  }

  global.initVegaPortal = initVegaPortal;
})(window);
