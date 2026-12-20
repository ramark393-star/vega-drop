(function () {
  'use strict';

  var LEGAL_HTML =
    '<footer class="vega-legal-footer" data-vega-legal="1">' +
    '<div><strong>Maddineni Technologies</strong> · Prasadampadu, Andhra Pradesh, India</div>' +
    '<div>MSME UDYAM: <strong>UDYAM-AP-20-0124693</strong> · Mail-Only Support: <a href="mailto:support@vegadrop.in">support@vegadrop.in</a></div>' +
    '</footer>';

  var SVGS = {
    explore: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 8H7"/></svg>',
    track: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    account: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>',
    radar: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6-6"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5"/></svg>',
    orders: '<svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>',
    bike: '<svg viewBox="0 0 24 24"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h4l3 8M10 9l-2-3h3"/></svg>',
    ride: '<svg viewBox="0 0 24 24"><path d="M5 14l2-5h10l2 5"/><rect x="3" y="14" width="18" height="5" rx="1.5"/><circle cx="7" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>',
    parcel: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
    food: '<svg viewBox="0 0 24 24"><path d="M4 11h16a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z"/><path d="M12 4v3M8 5v2M16 5v2"/></svg>',
    grocery: '<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    delivery: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="13" height="10" rx="1.5"/><path d="M15 10h4l3 3v4h-7v-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>'
  };

  function ensureTopBar() {
    if (document.querySelector('.vega-topbar')) return;
    var bar = document.createElement('header');
    bar.className = 'vega-topbar';
    bar.innerHTML =
      '<div class="vega-topbar-inner">' +
        '<div class="vega-brand-wrap">' +
          '<div class="vega-brand-title">వేగా డ్రాప్ · Vega Drop</div>' +
          '<div class="vega-marquee-wrap"><span class="vega-marquee-track">మద్దినేని టెక్నాలజీస్ · Maddineni Technologies</span></div>' +
        '</div>' +
        '<div class="vega-topbar-actions">' +
          '<span class="vega-status-pill" id="vega-live-pill"><span class="vega-status-dot"></span>LIVE</span>' +
          '<a class="vega-help-btn" href="./support.html" title="LGN Support">Help · LGN</a>' +
        '</div>' +
      '</div>';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function ensureSheet() {
    if (document.getElementById('vega-bottom-sheet')) return;
    var bd = document.createElement('div');
    bd.id = 'vega-sheet-backdrop';
    bd.className = 'vega-sheet-backdrop';
    var sh = document.createElement('div');
    sh.id = 'vega-bottom-sheet';
    sh.className = 'vega-bottom-sheet';
    sh.innerHTML =
      '<div class="vega-sheet-handle"></div>' +
      '<div class="vega-sheet-header">' +
        '<strong id="vega-sheet-title" style="font-size:15px;">Details</strong>' +
        '<button type="button" class="vd-btn vd-btn-sec" id="vega-sheet-close" style="padding:6px 10px;font-size:12px;">Close</button>' +
      '</div>' +
      '<div id="vega-sheet-body"></div>';
    document.body.appendChild(bd);
    document.body.appendChild(sh);
    bd.addEventListener('click', closeSheet);
    document.getElementById('vega-sheet-close').addEventListener('click', closeSheet);
  }

  function openSheet(title, html) {
    ensureSheet();
    document.getElementById('vega-sheet-title').textContent = title || 'Details';
    var body = document.getElementById('vega-sheet-body');
    if (typeof html === 'string') { body.innerHTML = html; }
    else if (html && html.nodeType) { body.innerHTML = ''; body.appendChild(html); }
    document.getElementById('vega-sheet-backdrop').classList.add('is-open');
    document.getElementById('vega-bottom-sheet').classList.add('is-open');
  }

  function closeSheet() {
    var bd = document.getElementById('vega-sheet-backdrop');
    var sh = document.getElementById('vega-bottom-sheet');
    if (bd) bd.classList.remove('is-open');
    if (sh) sh.classList.remove('is-open');
  }

  function mountBottomNav(tabs, onSwitch) {
    var existing = document.querySelector('.vega-bottom-nav');
    if (existing) existing.remove();
    var nav = document.createElement('nav');
    nav.className = 'vega-bottom-nav';
    nav.setAttribute('aria-label', 'App Navigation');
    tabs.forEach(function (t, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vega-nav-btn' + (idx === 0 ? ' is-active' : '');
      btn.setAttribute('data-vega-tab', t.id);
      btn.innerHTML = (SVGS[t.icon] || SVGS.explore) + '<span>' + t.label + '</span>';
      btn.addEventListener('click', function () {
        nav.querySelectorAll('.vega-nav-btn').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        onSwitch(t.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      nav.appendChild(btn);
    });
    document.body.appendChild(nav);
  }

  function buildStepperHTML(steps, activeIdx) {
    return '<div class="vega-stepper">' + steps.map(function (s, i) {
      var cls = i < activeIdx ? 'is-done' : (i === activeIdx ? 'is-active' : '');
      return '<div class="vega-step ' + cls + '"><span class="vega-step-dot"></span><span>' + s + '</span></div>';
    }).join('') + '</div>';
  }

  function initCustomerShell() {
    var shell = document.getElementById('customer-portal-shell');
    if (!shell) return;

    var panels = {};
    ['explore', 'book', 'track', 'account'].forEach(function (id, idx) {
      var p = document.createElement('section');
      p.className = 'vega-tab-panel' + (idx === 0 ? ' is-active' : '');
      p.setAttribute('data-vega-panel', id);
      panels[id] = p;
    });

    function switchTab(id) {
      Object.keys(panels).forEach(function (k) {
        panels[k].classList.toggle('is-active', k === id);
      });
      var btn = document.querySelector('.vega-nav-btn[data-vega-tab="' + id + '"]');
      if (btn) {
        document.querySelectorAll('.vega-nav-btn').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
      }
    }

    var gridCard = document.createElement('div');
    gridCard.className = 'vega-card';
    gridCard.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<strong style="font-size:15px;">Select Service</strong>' +
        '<span class="vega-pill">Pan-India Live</span>' +
      '</div>' +
      '<div class="vega-service-grid">' +
        ['Bike', 'Ride', 'Parcel', 'Food', 'Grocery', 'Delivery'].map(function (svc) {
          var key = svc.toLowerCase();
          return '<button type="button" class="vega-service-tile" data-svc="' + key + '">' +
            '<span class="vega-service-icon">' + (SVGS[key] || SVGS.parcel) + '</span>' +
            '<span>' + svc + '</span></button>';
        }).join('') +
      '</div>';
    panels.explore.appendChild(gridCard);

    var banners = document.getElementById('admin-offer-banners');
    if (banners) panels.explore.appendChild(banners);
    var catalog = document.getElementById('catalog-section');
    if (catalog) panels.explore.appendChild(catalog);

    var kyc = document.getElementById('kyc-gate-card');
    if (kyc) panels.account.appendChild(kyc);
    var legalBox = document.createElement('div');
    legalBox.innerHTML = LEGAL_HTML;
    panels.account.appendChild(legalBox);

    var children = Array.prototype.slice.call(shell.children);
    children.forEach(function (el) {
      if (el === banners || el === catalog || el === kyc) return;
      var txt = (el.textContent || '').toLowerCase();
      if (el.querySelector('#orders-list') || txt.indexOf('real-time order tracker') !== -1 || txt.indexOf('active orders') !== -1) {
        panels.track.appendChild(el);
      } else {
        panels.book.appendChild(el);
      }
    });

    var stepperHost = document.createElement('div');
    stepperHost.className = 'vega-card';
    stepperHost.innerHTML = '<strong style="font-size:13px;">Live Delivery Progress</strong>' +
      buildStepperHTML(['Pickup', 'Waiting', 'Dropping', 'Delivered'], 0);
    panels.track.insertBefore(stepperHost, panels.track.firstChild);

    shell.innerHTML = '';
    ['explore', 'book', 'track', 'account'].forEach(function (k) { shell.appendChild(panels[k]); });

    gridCard.querySelectorAll('.vega-service-tile').forEach(function (tile) {
      tile.addEventListener('click', function () {
        var svc = tile.getAttribute('data-svc');
        gridCard.querySelectorAll('.vega-service-tile').forEach(function (t) { t.classList.remove('is-selected'); });
        tile.classList.add('is-selected');
        var origTabs = document.querySelectorAll('.vd-tab-btn');
        origTabs.forEach(function (ob) {
          if ((ob.textContent || '').toLowerCase().indexOf(svc) !== -1) ob.click();
        });
        switchTab('book');
      });
    });

    mountBottomNav([
      { id: 'explore', label: 'Explore', icon: 'explore' },
      { id: 'book', label: 'Book/Cart', icon: 'cart' },
      { id: 'track', label: 'Live Track', icon: 'track' },
      { id: 'account', label: 'Account', icon: 'account' }
    ], switchTab);
  }

  function initRiderShell() {
    var dash = document.getElementById('rider-dashboard');
    var kycSec = document.getElementById('rider-kyc-section');
    if (!dash && !kycSec) return;

    var container = (dash && dash.parentElement) || (kycSec && kycSec.parentElement);
    var panels = {};
    ['radar', 'trip', 'earnings', 'kyc'].forEach(function (id, idx) {
      var p = document.createElement('section');
      p.className = 'vega-tab-panel' + (idx === 0 ? ' is-active' : '');
      p.setAttribute('data-vega-panel', id);
      panels[id] = p;
    });

    if (dash) {
      var cards = Array.prototype.slice.call(dash.children);
      cards.forEach(function (c) {
        var txt = (c.textContent || '').toLowerCase();
        if (c.querySelector('#rider-wallet-box') || txt.indexOf('wallet') !== -1 || txt.indexOf('earnings') !== -1) {
          panels.earnings.appendChild(c);
        } else if (txt.indexOf('active trip') !== -1 || txt.indexOf('reached shop') !== -1 || txt.indexOf('waiting timer') !== -1) {
          panels.trip.appendChild(c);
        } else {
          panels.radar.appendChild(c);
        }
      });
      dash.innerHTML = '';
      ['radar', 'trip', 'earnings', 'kyc'].forEach(function (k) { dash.appendChild(panels[k]); });
    }

    if (kycSec) panels.kyc.appendChild(kycSec);
    var tripStepper = document.createElement('div');
    tripStepper.className = 'vega-card';
    tripStepper.innerHTML = '<strong style="font-size:13px;">Active Trip Stepper</strong>' +
      buildStepperHTML(['Pickup', 'Waiting', 'Dropping', 'Delivered'], 0);
    panels.trip.insertBefore(tripStepper, panels.trip.firstChild);

    var legal = document.createElement('div');
    legal.innerHTML = LEGAL_HTML;
    panels.kyc.appendChild(legal);

    if (container && !dash) {
      ['radar', 'trip', 'earnings', 'kyc'].forEach(function (k) { container.appendChild(panels[k]); });
    }

    mountBottomNav([
      { id: 'radar', label: 'Radar', icon: 'radar' },
      { id: 'trip', label: 'Active Trip', icon: 'track' },
      { id: 'earnings', label: 'Earnings', icon: 'wallet' },
      { id: 'kyc', label: 'KYC / ID', icon: 'account' }
    ], function (id) {
      Object.keys(panels).forEach(function (k) { panels[k].classList.toggle('is-active', k === id); });
    });
  }

  function initShopOrFleetShell(isFleet) {
    var mapIds = isFleet
      ? [{ id: 'orders', label: 'Live Orders', icon: 'orders' }, { id: 'roster', label: 'Roster', icon: 'explore' }, { id: 'wallet', label: 'Wallet', icon: 'wallet' }, { id: 'kyc', label: 'KYC / ID', icon: 'account' }]
      : [{ id: 'orders', label: 'Live Orders', icon: 'orders' }, { id: 'catalog', label: 'Catalog', icon: 'explore' }, { id: 'wallet', label: 'Wallet', icon: 'wallet' }, { id: 'kyc', label: 'KYC / ID', icon: 'account' }];

    var secOrders = document.getElementById('tab-orders');
    var secCatalog = document.getElementById('tab-catalog');
    var secWallet = document.getElementById('tab-wallet');
    var secKyc = document.getElementById('tab-kyc');

    if (secOrders || secCatalog || secWallet || secKyc) {
      var list = [secOrders, secCatalog, secWallet, secKyc];
      list.forEach(function (s, i) {
        if (!s) return;
        s.classList.add('vega-tab-panel');
        if (i === 0) s.classList.add('is-active');
      });
      mountBottomNav(mapIds, function (id) {
        var idx = mapIds.findIndex(function (m) { return m.id === id; });
        list.forEach(function (s, i) {
          if (!s) return;
          s.classList.toggle('is-active', i === idx);
          s.classList.toggle('vd-hidden', i !== idx);
        });
      });
    } else {
      var main = document.querySelector('main') || document.body;
      var legal = document.createElement('div');
      legal.innerHTML = LEGAL_HTML;
      main.appendChild(legal);
      mountBottomNav(mapIds, function () {});
    }
  }

  function initIndexLauncher() {
    document.querySelectorAll('a[href*="admin.html"], a[href*="support-admin.html"]').forEach(function (a) {
      a.style.display = 'none';
    });
    var deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      var btn = document.getElementById('vega-pwa-install-btn');
      if (btn) btn.classList.remove('vd-hidden');
    });
    var wrap = document.querySelector('main') || document.querySelector('.gw-wrap') || document.body;
    if (wrap && !document.getElementById('vega-pwa-install-btn')) {
      var pwaBtn = document.createElement('button');
      pwaBtn.id = 'vega-pwa-install-btn';
      pwaBtn.type = 'button';
      pwaBtn.className = 'vd-btn vd-hidden';
      pwaBtn.style.cssText = 'width:100%;margin-bottom:12px;';
      pwaBtn.textContent = 'Install App (PWA)';
      pwaBtn.addEventListener('click', function () {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt = null;
        }
      });
      wrap.insertBefore(pwaBtn, wrap.firstChild);
    }
    if (!document.querySelector('.vega-legal-footer')) {
      var legal = document.createElement('div');
      legal.innerHTML = LEGAL_HTML;
      wrap.appendChild(legal);
    }
  }

  function boot() {
    document.body.classList.add('vega-app-shell');
    ensureTopBar();
    ensureSheet();
    var path = (window.location.pathname || '').toLowerCase();
    if (path.indexOf('customer') !== -1) initCustomerShell();
    else if (path.indexOf('rider') !== -1) initRiderShell();
    else if (path.indexOf('shop') !== -1) initShopOrFleetShell(false);
    else if (path.indexOf('fleet') !== -1) initShopOrFleetShell(true);
    else initIndexLauncher();
  }

  window.VegaShell = { openSheet: openSheet, closeSheet: closeSheet };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
