/* === VEGA DROP ADMIN KYC & CUSTOMER DRAWER MODULE === */
(function () {
  'use strict';
  function getRtdb() {
    var u = (window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || (window.VEGADROP_OTP_CONFIG && window.VEGADROP_OTP_CONFIG.firebaseRdbUrl) || '';
    return String(u).replace(/\/+$/, '');
  }
  function isTeLang() {
    var l = (localStorage.getItem('vega_lang') || document.documentElement.lang || 'en').toLowerCase();
    return l.indexOf('te') === 0;
  }
  function t(en, te) { return isTeLang() ? te : en; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function normPh(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    return d.length > 10 ? d.slice(-10) : d;
  }

  function initAdminEnhancements() {
    if (!document.getElementById('admin-login-card') && !document.getElementById('admin-dashboard')) return;
    var loginCard = document.getElementById('admin-login-card');
    var loginForm = document.getElementById('admin-login-form');
    var flashStyle = document.getElementById('vega-hide-login-flash');
    if (flashStyle && flashStyle.parentNode) flashStyle.parentNode.removeChild(flashStyle);

    function applyAdminLoginUI() {
      if (!loginCard || !loginForm) return;
      var nameInp = document.getElementById('admin-name');
      if (nameInp) {
        nameInp.value = '';
        nameInp.removeAttribute('value');
        nameInp.removeAttribute('placeholder');
        nameInp.required = false;
        var nameGrp = nameInp.closest('.form-group');
        if (nameGrp) nameGrp.style.display = 'none';
      }
      var pinInp = document.getElementById('admin-pin');
      var pinLbl = document.getElementById('lbl-admin-pin');
      if (pinLbl) pinLbl.textContent = t('Secret Password', 'సీక్రెట్ పాస్‌వర్డ్');
      if (pinInp) {
        pinInp.value = '';
        pinInp.removeAttribute('value');
        pinInp.placeholder = t('Enter Secret Password', 'సీక్రెట్ పాస్‌వర్డ్ నమోదు చేయండి');
        pinInp.autocomplete = 'off';
      }
      var titleEl = loginCard.querySelector('h2, .card-title');
      if (titleEl) titleEl.textContent = t('Admin Secret Login', 'అడ్మిన్ సీక్రెట్ లాగిన్');
      loginCard.querySelectorAll('p, small, .hint, .sub').forEach(function (el) {
        if (/1234|ABHIRAM|default|PIN/i.test(el.textContent || '')) el.style.display = 'none';
      });
    }

    if (loginCard && loginForm) {
      applyAdminLoginUI();
      var errEl = document.getElementById('vega-admin-login-err');
      if (!errEl) {
        errEl = document.createElement('div');
        errEl.id = 'vega-admin-login-err';
        errEl.style.cssText = 'color:#f87171;font-size:13px;margin-bottom:10px;display:none;font-weight:600;';
        loginForm.insertBefore(errEl, loginForm.querySelector('button[type="submit"]'));
      }
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var entered = (document.getElementById('admin-pin') || {}).value || '';
        var expected = (window.VEGA_CONFIG && window.VEGA_CONFIG.ADMIN_PIN) || localStorage.getItem('vega_admin_pin') || '1234';
        if (entered.trim() !== String(expected)) {
          errEl.textContent = t('Invalid secret password.', 'తప్పు సీక్రెట్ పాస్‌వర్డ్.');
          errEl.style.display = 'block';
          return;
        }
        errEl.style.display = 'none';
        localStorage.setItem('vega_admin_session', 'ADMIN');
        loginCard.classList.add('hidden');
        var dash = document.getElementById('admin-dashboard');
        if (dash) dash.classList.remove('hidden');
        var outBtn = document.getElementById('btn-admin-logout');
        if (outBtn) outBtn.classList.remove('hidden');
        if (typeof window.renderAll === 'function') window.renderAll();
      }, true);
    }

    var zoomModal = document.getElementById('vega-kyc-zoom-modal');
    if (!zoomModal) {
      zoomModal = document.createElement('div');
      zoomModal.id = 'vega-kyc-zoom-modal';
      zoomModal.style.cssText = 'display:none;position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.94);flex-direction:column;align-items:center;justify-content:center;padding:16px;';
      zoomModal.innerHTML =
        '<div style="width:100%;max-width:820px;background:#131c31;color:#f1f5f9;border:1px solid #334155;border-radius:16px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.6);display:flex;flex-direction:column;max-height:94vh;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#0b1120;border-bottom:1px solid #1e293b;">' +
            '<div id="vkz-title" style="font-weight:700;font-size:15px;color:#38bdf8;">Document Preview</div>' +
            '<button type="button" id="vkz-close" style="background:#334155;color:#fff;border:none;border-radius:8px;padding:6px 12px;cursor:pointer;font-weight:700;">✕</button>' +
          '</div>' +
          '<div id="vkz-meta" style="padding:10px 16px;background:#1a2540;border-bottom:1px solid #334155;font-size:13px;color:#cbd5e1;"></div>' +
          '<div style="flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;background:#020617;padding:14px;">' +
            '<img id="vkz-img" src="" alt="Document" style="max-width:100%;max-height:66vh;object-fit:contain;border-radius:8px;" />' +
          '</div>' +
          '<div id="vkz-actions" style="display:flex;gap:10px;justify-content:flex-end;padding:12px 16px;background:#0b1120;border-top:1px solid #1e293b;">' +
            '<button type="button" id="vkz-approve" style="background:#16a34a;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;">✓ Approve</button>' +
            '<button type="button" id="vkz-reject" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;">✕ Reject</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(zoomModal);
      document.getElementById('vkz-close').onclick = function () { zoomModal.style.display = 'none'; };
      zoomModal.addEventListener('click', function (e) { if (e.target === zoomModal) zoomModal.style.display = 'none'; });
    }

    var currentZoomCtx = null;
    window.vegaOpenKycZoom = function (src, docLabel, roleKey, fbFolder, phone, name) {
      currentZoomCtx = { roleKey: roleKey, fbFolder: fbFolder, phone: phone };
      document.getElementById('vkz-img').src = src;
      document.getElementById('vkz-title').textContent = docLabel + ' — ' + (name || phone);
      document.getElementById('vkz-meta').textContent = t('Applicant: ', 'దరఖాస్తుదారు: ') + (name || '-') + ' | ' + t('Mobile: ', 'మొబైల్: ') + (phone || '-');
      document.getElementById('vkz-approve').textContent = '✓ ' + t('Approve', 'ఆమోదించు');
      document.getElementById('vkz-reject').textContent = '✕ ' + t('Reject', 'తిరస్కరించు');
      zoomModal.style.display = 'flex';
    };

    async function updateKycStatus(roleKey, fbFolder, phone, newStatus) {
      var list = [];
      try { list = JSON.parse(localStorage.getItem(roleKey) || '[]'); } catch (_) {}
      if (!Array.isArray(list)) list = [];
      var targetPh = normPh(phone);
      list = list.map(function (it) {
        if (normPh(it.mobile || it.phone || it.id) === targetPh) {
          it.status = newStatus;
          it.kycStatus = newStatus;
          it.updatedAt = Date.now();
        }
        return it;
      });
      localStorage.setItem(roleKey, JSON.stringify(list));
      var rtdb = getRtdb();
      if (rtdb && targetPh) {
        try {
          await fetch(rtdb + '/kyc/' + fbFolder + '/' + targetPh + '.json', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus, kycStatus: newStatus, updatedAt: Date.now() })
          });
        } catch (_) {}
      }
      zoomModal.style.display = 'none';
      loadAndRenderAllKyc();
    }

    document.getElementById('vkz-approve').onclick = function () {
      if (currentZoomCtx) updateKycStatus(currentZoomCtx.roleKey, currentZoomCtx.fbFolder, currentZoomCtx.phone, 'Approved');
    };
    document.getElementById('vkz-reject').onclick = function () {
      if (currentZoomCtx) updateKycStatus(currentZoomCtx.roleKey, currentZoomCtx.fbFolder, currentZoomCtx.phone, 'Rejected');
    };

    function buildDocThumbs(item, roleKey, fbFolder, phone, name) {
      var docs = [
        { k: ['aadhaarFront', 'kycDocFront', 'idFront', 'docFront'], l: 'Aadhaar Front' },
        { k: ['aadhaarBack', 'kycDocBack', 'idBack', 'docBack'], l: 'Aadhaar Back' },
        { k: ['panFront', 'panImg', 'panImage'], l: 'PAN Front' },
        { k: ['dlFront', 'dlImg', 'dlImage'], l: 'DL Front' },
        { k: ['dlBack'], l: 'DL Back' },
        { k: ['rcFront', 'rcImg', 'rcImage'], l: 'Vehicle RC Front' },
        { k: ['rcBack'], l: 'Vehicle RC Back' },
        { k: ['selfie', 'liveSelfie', 'selfieImg', 'photo'], l: 'Live Selfie' }
      ];
      var html = '';
      docs.forEach(function (d) {
        var src = '';
        for (var i = 0; i < d.k.length; i++) {
          if (item[d.k[i]] && String(item[d.k[i]]).length > 10) { src = item[d.k[i]]; break; }
        }
        if (src) {
          html += '<div class="vega-doc-thumb" data-src="' + esc(src) + '" data-label="' + esc(d.l) + '" data-rk="' + esc(roleKey) + '" data-fb="' + esc(fbFolder) + '" data-ph="' + esc(phone) + '" data-nm="' + esc(name) + '" style="cursor:pointer;border:1px solid #334155;border-radius:10px;padding:5px;background:#0b1120;width:100px;text-align:center;">' +
            '<img src="' + esc(src) + '" style="width:88px;height:64px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;" />' +
            '<div style="font-size:11px;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(d.l) + '</div>' +
          '</div>';
        }
      });
      return html || '<span style="font-size:12px;color:#94a3b8;">' + t('No document images uploaded', 'డాక్యుమెంట్ ఇమేజ్‌లు అప్‌లోడ్ కాలేదు') + '</span>';
    }

    function renderKycList(containerId, items, roleKey, fbFolder) {
      var box = document.getElementById(containerId);
      if (!box) return;
      if (!items.length) {
        box.innerHTML = '<div style="padding:16px;color:#94a3b8;text-align:center;">' + t('No KYC records found.', 'KYC వివరాలు లేవు.') + '</div>';
        return;
      }
      box.innerHTML = items.map(function (it) {
        var ph = normPh(it.mobile || it.phone || it.id || '');
        var nm = it.name || it.fullName || it.shopName || '-';
        var st = it.status || it.kycStatus || 'Pending';
        var stColor = st === 'Approved' ? '#16a34a' : (st === 'Rejected' ? '#dc2626' : '#d97706');
        var addr = [it.address, it.city, it.pincode].filter(Boolean).join(', ') || '-';
        return '<div class="card" style="margin-bottom:14px;padding:14px;border:1px solid #334155;border-radius:12px;background:#1a2540;color:#f1f5f9;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
            '<div style="font-weight:700;font-size:16px;color:#fff;">' + esc(nm) + ' <span style="font-size:13px;color:#94a3b8;">(' + esc(ph || '-') + ')</span></div>' +
            '<span style="background:' + stColor + ';color:#fff;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">' + esc(st) + '</span>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px 12px;font-size:13px;color:#cbd5e1;margin-bottom:12px;background:#0b1120;padding:10px;border-radius:8px;border:1px solid #1e293b;">' +
            '<div><b>Aadhaar:</b> ' + esc(it.aadhaar || it.aadhaarNumber || it.kycId || '-') + '</div>' +
            '<div><b>PAN:</b> ' + esc(it.pan || it.panNumber || '-') + '</div>' +
            '<div><b>DL:</b> ' + esc(it.dl || it.dlNumber || it.drivingLicense || '-') + '</div>' +
            '<div><b>RC:</b> ' + esc(it.rc || it.rcNumber || it.vehicleRc || '-') + '</div>' +
            '<div><b>DOB:</b> ' + esc(it.dob || it.dateOfBirth || '-') + '</div>' +
            '<div><b>Address/PIN:</b> ' + esc(addr) + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' + buildDocThumbs(it, roleKey, fbFolder, ph, nm) + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="vega-card-approve" data-rk="' + esc(roleKey) + '" data-fb="' + esc(fbFolder) + '" data-ph="' + esc(ph) + '" style="background:#16a34a;color:#fff;border:none;border-radius:8px;padding:7px 14px;font-weight:700;cursor:pointer;">✓ ' + t('Approve', 'ఆమోదించు') + '</button>' +
            '<button type="button" class="vega-card-reject" data-rk="' + esc(roleKey) + '" data-fb="' + esc(fbFolder) + '" data-ph="' + esc(ph) + '" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:7px 14px;font-weight:700;cursor:pointer;">✕ ' + t('Reject', 'తిరస్కరించు') + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      box.querySelectorAll('.vega-doc-thumb').forEach(function (el) {
        el.onclick = function () {
          window.vegaOpenKycZoom(el.dataset.src, el.dataset.label, el.dataset.rk, el.dataset.fb, el.dataset.ph, el.dataset.nm);
        };
      });
      box.querySelectorAll('.vega-card-approve').forEach(function (el) {
        el.onclick = function () { updateKycStatus(el.dataset.rk, el.dataset.fb, el.dataset.ph, 'Approved'); };
      });
      box.querySelectorAll('.vega-card-reject').forEach(function (el) {
        el.onclick = function () { updateKycStatus(el.dataset.rk, el.dataset.fb, el.dataset.ph, 'Rejected'); };
      });
    }

    async function loadRoleData(roleKey, fbFolder) {
      var map = {};
      try {
        var localArr = JSON.parse(localStorage.getItem(roleKey) || '[]');
        if (Array.isArray(localArr)) localArr.forEach(function (x) {
          var p = normPh(x.mobile || x.phone || x.id);
          if (p) map[p] = x;
        });
      } catch (_) {}
      var rtdb = getRtdb();
      if (rtdb) {
        try {
          var res = await fetch(rtdb + '/kyc/' + fbFolder + '.json');
          if (res.ok) {
            var data = await res.json();
            if (data && typeof data === 'object') {
              Object.keys(data).forEach(function (k) {
                var item = data[k];
                if (item && typeof item === 'object') {
                  var p = normPh(item.mobile || item.phone || k);
                  if (p) map[p] = Object.assign({}, map[p] || {}, item, { mobile: p });
                }
              });
            }
          }
        } catch (_) {}
      }
      var merged = Object.values(map);
      try { localStorage.setItem(roleKey, JSON.stringify(merged)); } catch (_) {}
      return merged;
    }

    async function loadAndRenderAllKyc() {
      var roles = [
        { id: 'customers-list', rk: 'vega_customers', fb: 'customers' },
        { id: 'riders-list', rk: 'vegadrop_riders', fb: 'riders' },
        { id: 'shops-list', rk: 'vegadrop_shops', fb: 'shops' },
        { id: 'support-list', rk: 'vegadrop_support_kyc', fb: 'support' }
      ];
      for (var i = 0; i < roles.length; i++) {
        var r = roles[i];
        var list = await loadRoleData(r.rk, r.fb);
        renderKycList(r.id, list, r.rk, r.fb);
      }
    }

    var origRenderAll = window.renderAll;
    window.renderAll = function () {
      if (typeof origRenderAll === 'function') { try { origRenderAll(); } catch (_) {} }
      loadAndRenderAllKyc();
    };
    if (localStorage.getItem('vega_admin_session')) {
      loadAndRenderAllKyc();
    }
    document.addEventListener('click', function (e) {
      if (e.target && (e.target.id === 'btn-en' || e.target.id === 'btn-te')) {
        setTimeout(applyAdminLoginUI, 40);
      }
    });
  }

  function initCustomerDrawer() {
    if (!document.getElementById('dashboard-section') || !document.getElementById('auth-section')) return;
    if (document.getElementById('vega-drawer-btn')) return;

    var topbar = document.querySelector('.topbar');
    if (topbar) {
      var btn = document.createElement('button');
      btn.id = 'vega-drawer-btn';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Menu');
      btn.innerHTML = '☰';
      btn.style.cssText = 'background:#1a2540;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 12px;font-size:20px;cursor:pointer;margin-right:10px;line-height:1;';
      topbar.insertBefore(btn, topbar.firstChild);
    }

    var backdrop = document.createElement('div');
    backdrop.id = 'vega-drawer-backdrop';
    backdrop.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(2,6,23,0.65);z-index:99990;';

    var drawer = document.createElement('aside');
    drawer.id = 'vega-drawer-menu';
    drawer.style.cssText = 'position:fixed;top:0;left:-300px;width:280px;max-width:85vw;height:100vh;background:#0b1120;color:#f1f5f9;z-index:99995;transition:left 0.25s ease;display:flex;flex-direction:column;border-right:1px solid #1e293b;box-shadow:6px 0 24px rgba(0,0,0,0.45);';

    function renderDrawerItems() {
      var items = [
        { id: 'home', num: '1', en: 'Home / Order Food & Grocery', te: 'హోమ్ / ఫుడ్ & గ్రోసరీ ఆర్డర్' },
        { id: 'ride', num: '2', en: 'Ride / Bike & Auto Booking', te: 'రైడ్ / బైక్ & ఆటో బుకింగ్' },
        { id: 'parcel', num: '3', en: 'Parcel / Courier Delivery', te: 'పార్శిల్ / కొరియర్ డెలివరీ' },
        { id: 'orders', num: '4', en: 'My Orders & Live Tracking', te: 'నా ఆర్డర్లు & లైవ్ ట్రాకింగ్' },
        { id: 'kyc', num: '5', en: 'KYC & Profile', te: 'KYC & ప్రొఫైల్' },
        { id: 'support', num: '6', en: 'Support / Help', te: 'సపోర్ట్ / సహాయం' },
        { id: 'logout', num: '7', en: 'Logout', te: 'లాగ్ అవుట్' }
      ];
      drawer.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:16px;border-bottom:1px solid #1e293b;">' +
          '<div style="font-weight:800;font-size:16px;color:#38bdf8;">VEGA DROP</div>' +
          '<button type="button" id="vega-drawer-close" style="background:#1a2540;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 10px;cursor:pointer;font-weight:700;">✕</button>' +
        '</div>' +
        '<nav style="flex:1;overflow-y:auto;padding:10px;">' +
          items.map(function (it) {
            return '<button type="button" class="vega-nav-item" data-view="' + it.id + '" style="width:100%;text-align:left;background:#131c31;color:#f1f5f9;border:1px solid #1e293b;border-radius:10px;padding:12px 12px;margin-bottom:8px;cursor:pointer;font-size:14px;font-weight:600;display:flex;align-items:center;gap:10px;">' +
              '<span style="background:#1a2540;color:#38bdf8;min-width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;">' + it.num + '</span>' +
              '<span>' + esc(t(it.en, it.te)) + '</span>' +
            '</button>';
          }).join('') +
        '</nav>';

      document.getElementById('vega-drawer-close').onclick = closeDrawer;
      drawer.querySelectorAll('.vega-nav-item').forEach(function (el) {
        el.onclick = function () {
          closeDrawer();
          openCustomerView(el.dataset.view);
        };
      });
    }

    function openDrawer() {
      renderDrawerItems();
      backdrop.style.display = 'block';
      drawer.style.left = '0';
    }
    function closeDrawer() {
      drawer.style.left = '-300px';
      backdrop.style.display = 'none';
    }

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    backdrop.onclick = closeDrawer;
    var dBtn = document.getElementById('vega-drawer-btn');
    if (dBtn) dBtn.onclick = openDrawer;

    var container = document.querySelector('main.container') || document.body;
    var viewBox = document.createElement('section');
    viewBox.id = 'vega-customer-feature-view';
    viewBox.className = 'card hidden';
    viewBox.style.cssText = 'margin-top:14px;';
    container.appendChild(viewBox);

    function saveCustomerOrder(order) {
      var list = [];
      try { list = JSON.parse(localStorage.getItem('vega_customer_orders') || '[]'); } catch (_) {}
      list.unshift(order);
      localStorage.setItem('vega_customer_orders', JSON.stringify(list));
      var rtdb = getRtdb();
      if (rtdb) {
        try {
          fetch(rtdb + '/orders/' + order.id + '.json', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order)
          });
        } catch (_) {}
      }
    }

    function openCustomerView(view) {
      var authSec = document.getElementById('auth-section');
      var pendSec = document.getElementById('pending-section');
      var dashSec = document.getElementById('dashboard-section');

      if (view === 'support') {
        var helpBtn = document.getElementById('btn-help') || document.getElementById('btn-open-help');
        var helpModal = document.getElementById('help-modal');
        if (helpBtn) helpBtn.click();
        else if (helpModal) helpModal.classList.remove('hidden');
        return;
      }
      if (view === 'logout') {
        var outBtn = document.getElementById('btn-logout-dash') || document.getElementById('btn-logout-pending');
        if (outBtn) outBtn.click();
        else {
          localStorage.removeItem('vega_customer_session');
          viewBox.classList.add('hidden');
          if (dashSec) dashSec.classList.add('hidden');
          if (authSec) authSec.classList.remove('hidden');
        }
        return;
      }
      if (view === 'kyc') {
        viewBox.classList.add('hidden');
        if (localStorage.getItem('vega_customer_session')) {
          if (dashSec) dashSec.classList.remove('hidden');
          if (authSec) authSec.classList.add('hidden');
        } else {
          if (authSec) authSec.classList.remove('hidden');
        }
        return;
      }

      if (authSec) authSec.classList.add('hidden');
      if (pendSec) pendSec.classList.add('hidden');
      if (dashSec) dashSec.classList.add('hidden');
      viewBox.classList.remove('hidden');

      if (view === 'home') {
        viewBox.innerHTML =
          '<h2 style="margin-bottom:8px;">1. ' + t('Home / Order Food & Grocery', 'హోమ్ / ఫుడ్ & గ్రోసరీ ఆర్డర్') + '</h2>' +
          '<p style="color:#94a3b8;font-size:13px;margin-bottom:12px;">' + t('Select items to order fast delivery.', 'త్వరిత డెలివరీ కోసం ఐటమ్స్ ఎంచుకోండి.') + '</p>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;">' +
            '<div style="border:1px solid #334155;background:#1a2540;padding:12px;border-radius:10px;"><b>Veg Biryani</b><div style="color:#22c55e;font-weight:700;">₹160</div><button type="button" class="btn vega-quick-order" data-item="Veg Biryani (₹160)" style="margin-top:8px;">' + t('Order Now', 'ఆర్డర్ చేయండి') + '</button></div>' +
            '<div style="border:1px solid #334155;background:#1a2540;padding:12px;border-radius:10px;"><b>Fresh Groceries Pack</b><div style="color:#22c55e;font-weight:700;">₹299</div><button type="button" class="btn vega-quick-order" data-item="Fresh Groceries Pack (₹299)" style="margin-top:8px;">' + t('Order Now', 'ఆర్డర్ చేయండి') + '</button></div>' +
          '</div>';
        viewBox.querySelectorAll('.vega-quick-order').forEach(function (b) {
          b.onclick = function () {
            saveCustomerOrder({ id: 'ORD' + Date.now(), type: 'Food/Grocery', item: b.dataset.item, status: 'Confirmed', createdAt: new Date().toLocaleString() });
            alert(t('Order placed!', 'ఆర్డర్ పూర్తయింది!'));
            openCustomerView('orders');
          };
        });
      } else if (view === 'ride') {
        viewBox.innerHTML =
          '<h2 style="margin-bottom:10px;">2. ' + t('Ride / Bike & Auto Booking', 'రైడ్ / బైక్ & ఆటో బుకింగ్') + '</h2>' +
          '<div class="form-group"><label>' + t('Pickup Location', 'పికప్ లొకేషన్') + '</label><input id="vr-pick" class="form-control" placeholder="' + t('Enter pickup point', 'పికప్ స్థలం') + '"></div>' +
          '<div class="form-group"><label>' + t('Drop Location', 'డ్రాప్ లొకేషన్') + '</label><input id="vr-drop" class="form-control" placeholder="' + t('Enter drop point', 'డ్రాప్ స్థలం') + '"></div>' +
          '<div class="form-group"><label>' + t('Vehicle', 'వాహనం') + '</label><select id="vr-veh" class="form-control"><option value="Bike">Bike (₹35)</option><option value="Auto">Auto (₹65)</option></select></div>' +
          '<button type="button" id="vr-book" class="btn">' + t('Book Ride', 'రైడ్ బుక్ చేయండి') + '</button>';
        document.getElementById('vr-book').onclick = function () {
          var p = document.getElementById('vr-pick').value.trim(), d = document.getElementById('vr-drop').value.trim(), v = document.getElementById('vr-veh').value;
          if (!p || !d) return alert(t('Enter pickup and drop', 'పికప్ మరియు డ్రాప్ నమోదు చేయండి'));
          saveCustomerOrder({ id: 'RIDE' + Date.now(), type: 'Ride (' + v + ')', item: p + ' → ' + d, status: 'Driver Assigned', createdAt: new Date().toLocaleString() });
          alert(t('Ride booked!', 'రైడ్ బుక్ అయింది!'));
          openCustomerView('orders');
        };
      } else if (view === 'parcel') {
        viewBox.innerHTML =
          '<h2 style="margin-bottom:10px;">3. ' + t('Parcel / Courier Delivery', 'పార్శిల్ / కొరియర్ డెలివరీ') + '</h2>' +
          '<div class="form-group"><label>' + t('Pickup Address', 'పికప్ చిరునామా') + '</label><input id="vp-pick" class="form-control"></div>' +
          '<div class="form-group"><label>' + t('Delivery Address', 'డెలివరీ చిరునామా') + '</label><input id="vp-drop" class="form-control"></div>' +
          '<div class="form-group"><label>' + t('Package Details', 'పార్శిల్ వివరాలు') + '</label><input id="vp-desc" class="form-control" placeholder="e.g. Documents / Box"></div>' +
          '<button type="button" id="vp-send" class="btn">' + t('Send Parcel', 'పార్శిల్ పంపండి') + '</button>';
        document.getElementById('vp-send').onclick = function () {
          var p = document.getElementById('vp-pick').value.trim(), d = document.getElementById('vp-drop').value.trim(), desc = document.getElementById('vp-desc').value.trim();
          if (!p || !d) return alert(t('Enter both addresses', 'రెండు చిరునామాలు నమోదు చేయండి'));
          saveCustomerOrder({ id: 'PCL' + Date.now(), type: 'Parcel', item: (desc || 'Parcel') + ' (' + p + ' → ' + d + ')', status: 'Pickup Scheduled', createdAt: new Date().toLocaleString() });
          alert(t('Parcel booked!', 'పార్శిల్ బుక్ అయింది!'));
          openCustomerView('orders');
        };
      } else if (view === 'orders') {
        var orders = [];
        try { orders = JSON.parse(localStorage.getItem('vega_customer_orders') || '[]'); } catch (_) {}
        viewBox.innerHTML =
          '<h2 style="margin-bottom:10px;">4. ' + t('My Orders & Live Tracking', 'నా ఆర్డర్లు & లైవ్ ట్రాకింగ్') + '</h2>' +
          (orders.length ? orders.map(function (o) {
            return '<div style="border:1px solid #334155;background:#1a2540;padding:10px;border-radius:10px;margin-bottom:8px;">' +
              '<div><b>' + esc(o.id) + '</b> — ' + esc(o.type) + ' <span style="color:#22c55e;font-weight:700;">[' + esc(o.status) + ']</span></div>' +
              '<div style="font-size:13px;color:#cbd5e1;">' + esc(o.item) + '</div>' +
              '<div style="font-size:11px;color:#94a3b8;">' + esc(o.createdAt || '') + '</div>' +
            '</div>';
          }).join('') : '<p style="color:#94a3b8;">' + t('No orders yet.', 'ఇంకా ఆర్డర్లు లేవు.') + '</p>');
      }
    }
    renderDrawerItems();
  }

  function boot() {
    initAdminEnhancements();
    initCustomerDrawer();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
