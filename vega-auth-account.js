/* Vega Drop — Unified Account, 6-Digit WhatsApp OTP Login, Logout, Delete Account & Admin Catalog Feed Importer
 * Brand: Vega Drop / Maddineni Technologies
 */
(function () {
  'use strict';

  var SESSION_KEY = 'vega_auth_session';
  var DELETIONS_KEY = 'vega_account_deletions';
  var PRODUCTS_KEY = 'vega_partner_products';
  var APP_FILES = [
    'customer.html', 'shop.html', 'vendor.html', 'rider.html',
    'support.html', 'hiring.html', 'index.html', 'admin.html',
    'store.html', 'ads-auto.html', 'finance.html'
  ];

  function getPageName() {
    var path = (window.location.pathname || '').split('/').pop().toLowerCase();
    return path || 'index.html';
  }

  function detectRole(page) {
    if (page.indexOf('finance') !== -1) return 'Finance & CA';
    if (page.indexOf('shop') !== -1 || page.indexOf('vendor') !== -1 || page.indexOf('store') !== -1) return 'Partner / Store';
    if (page.indexOf('rider') !== -1) return 'Delivery Partner';
    if (page.indexOf('support') !== -1) return 'Support Agent';
    if (page.indexOf('hiring') !== -1) return 'Applicant';
    if (page.indexOf('admin') !== -1 || page === 'index.html' || page === '') return 'Admin';
    if (page.indexOf('ads-auto') !== -1) return 'Ads Manager';
    return 'Customer';
  }

  function maskMobile(num) {
    var clean = String(num || '').replace(/\D/g, '');
    if (clean.length < 4) return clean || 'User';
    return '******' + clean.slice(-4);
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveSession(session) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      if (window.VegaSyncBridge && typeof window.VegaSyncBridge.syncAll === 'function') {
        window.VegaSyncBridge.syncAll();
      }
      window.dispatchEvent(new CustomEvent('vega:auth-login', { detail: session }));
    } catch (e) {}
  }

  function logoutSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      var otpService = window.VegaOTP || window.VegaDropOTP || window.VEGA_OTP || window.VegaOtp;
      if (otpService && typeof otpService.logout === 'function') {
        otpService.logout(detectRole(getPageName()).toLowerCase());
      }
      window.dispatchEvent(new CustomEvent('vega:auth-logout'));
    } catch (e) {}
    renderBar();
  }

  function injectStyles() {
    if (document.getElementById('vega-auth-account-styles')) return;
    var style = document.createElement('style');
    style.id = 'vega-auth-account-styles';
    style.textContent = [
      '.vega-auth-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;background:linear-gradient(90deg,var(--vega-orange,#ff6b00),var(--vega-orange-dark,#e65100));color:#fff;font-family:var(--vega-font,system-ui,-apple-system,sans-serif);font-size:13px;border-bottom:1px solid rgba(255,255,255,.2);z-index:9990;position:relative;}',
      '.vega-auth-brand{display:flex;align-items:center;gap:8px;font-weight:700;letter-spacing:.2px;}',
      '.vega-auth-pill{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;}',
      '.vega-auth-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}',
      '.vega-auth-btn{border:none;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;transition:opacity .15s;}',
      '.vega-auth-btn:hover{opacity:.9;}',
      '.vega-auth-btn:disabled{opacity:.55;cursor:not-allowed;}',
      '.vega-auth-btn-primary{background:#fff;color:var(--vega-orange-dark,#e65100);}',
      '.vega-auth-btn-secondary{background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.4);}',
      '.vega-auth-btn-danger{background:#b71c1c;color:#fff;}',
      '.vega-auth-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;z-index:99999;padding:16px;}',
      '.vega-auth-modal-backdrop.open{display:flex;}',
      '.vega-auth-modal{background:var(--vega-surface,#fff);color:var(--vega-text,#1f2937);width:100%;max-width:420px;border-radius:14px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);border:1px solid var(--vega-border,#e5e7eb);}',
      '.vega-auth-modal h3{margin:0 0 6px;font-size:18px;color:var(--vega-orange-dark,#e65100);}',
      '.vega-auth-modal p{margin:0 0 12px;font-size:13px;color:#4b5563;line-height:1.45;}',
      '.vega-auth-field{margin-bottom:12px;}',
      '.vega-auth-field label{display:block;font-size:12px;font-weight:600;margin-bottom:4px;}',
      '.vega-auth-field input,.vega-auth-field select,.vega-auth-field textarea{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #d1d5db;border-radius:8px;font-size:13px;}',
      '.vega-auth-status{font-size:12px;margin:8px 0;min-height:16px;font-weight:600;}',
      '.vega-feed-card{max-width:960px;margin:18px auto;padding:18px;background:var(--vega-surface,#fff);border:2px solid var(--vega-orange,#ff6b00);border-radius:14px;box-shadow:0 6px 20px rgba(255,107,0,.1);font-family:var(--vega-font,system-ui,-apple-system,sans-serif);color:var(--vega-text,#1f2937);}',
      '.vega-feed-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;}',
      '.vega-feed-preview{max-height:180px;overflow:auto;border:1px solid #e5e7eb;border-radius:8px;padding:8px;font-size:12px;background:#f9fafb;margin:10px 0;}'
    ].join('');
    document.head.appendChild(style);
  }

  var activeMode = 'login';
  var otpRequested = false;

  function createModal() {
    if (document.getElementById('vega-auth-modal-backdrop')) return;
    var wrap = document.createElement('div');
    wrap.id = 'vega-auth-modal-backdrop';
    wrap.className = 'vega-auth-modal-backdrop';
    wrap.innerHTML = [
      '<div class="vega-auth-modal" role="dialog" aria-modal="true">',
      '  <h3 id="vega-auth-modal-title">Sign In with WhatsApp OTP</h3>',
      '  <p id="vega-auth-modal-desc">Verify your 10-digit Indian mobile number using a 6-digit Meta WhatsApp OTP.</p>',
      '  <div class="vega-auth-field">',
      '    <label for="vega-auth-mobile">Mobile Number (+91)</label>',
      '    <input id="vega-auth-mobile" type="tel" maxlength="10" placeholder="e.g. 9876543210" />',
      '  </div>',
      '  <div class="vega-auth-field" id="vega-auth-otp-row" style="display:none;">',
      '    <label for="vega-auth-otp">6-Digit WhatsApp OTP</label>',
      '    <input id="vega-auth-otp" type="text" maxlength="6" placeholder="Enter 6-digit OTP" />',
      '  </div>',
      '  <div id="vega-auth-modal-status" class="vega-auth-status"></div>',
      '  <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">',
      '    <button type="button" id="vega-auth-cancel" class="vega-auth-btn" style="background:#e5e7eb;color:#111827;">Cancel</button>',
      '    <button type="button" id="vega-auth-send-otp" class="vega-auth-btn" style="background:var(--vega-orange,#ff6b00);color:#fff;">Send WhatsApp OTP</button>',
      '    <button type="button" id="vega-auth-verify-otp" class="vega-auth-btn" style="display:none;background:#16a34a;color:#fff;">Verify &amp; Continue</button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);

    document.getElementById('vega-auth-cancel').onclick = closeModal;
    document.getElementById('vega-auth-send-otp').onclick = handleSendOtp;
    document.getElementById('vega-auth-verify-otp').onclick = handleVerifyOtp;
  }

  function openModal(mode) {
    createModal();
    activeMode = mode;
    otpRequested = false;
    var session = getSession();
    var title = document.getElementById('vega-auth-modal-title');
    var desc = document.getElementById('vega-auth-modal-desc');
    var mobileInput = document.getElementById('vega-auth-mobile');
    var otpRow = document.getElementById('vega-auth-otp-row');
    var otpInput = document.getElementById('vega-auth-otp');
    var verifyBtn = document.getElementById('vega-auth-verify-otp');
    var status = document.getElementById('vega-auth-modal-status');

    otpRow.style.display = 'none';
    verifyBtn.style.display = 'none';
    otpInput.value = '';
    status.textContent = '';
    mobileInput.value = (session && session.mobile) ? session.mobile : '';

    if (mode === 'delete') {
      title.textContent = 'Delete Vega Drop Account';
      title.style.color = '#b71c1c';
      desc.textContent = 'Permanent data deletion: confirms via 6-digit WhatsApp OTP, wipes local profile, orders, and session data, and logs your deletion request.';
      verifyBtn.textContent = 'Confirm Permanent Delete';
      verifyBtn.style.background = '#b71c1c';
    } else {
      title.textContent = 'Sign In with WhatsApp OTP • Vega Drop';
      title.style.color = 'var(--vega-orange-dark,#e65100)';
      desc.textContent = 'Maddineni Technologies • Verify your mobile number with a 6-digit WhatsApp OTP.';
      verifyBtn.textContent = 'Verify & Sign In';
      verifyBtn.style.background = '#16a34a';
    }
    document.getElementById('vega-auth-modal-backdrop').classList.add('open');
  }

  function closeModal() {
    var el = document.getElementById('vega-auth-modal-backdrop');
    if (el) el.classList.remove('open');
  }

  async function handleSendOtp() {
    var mobile = (document.getElementById('vega-auth-mobile').value || '').replace(/\D/g, '');
    var status = document.getElementById('vega-auth-modal-status');
    var sendBtn = document.getElementById('vega-auth-send-otp');

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      status.style.color = '#b71c1c';
      status.textContent = 'Please enter a valid 10-digit Indian mobile number.';
      return;
    }

    var otpService = window.VegaOTP || window.VegaDropOTP || window.VEGA_OTP || window.VegaOtp;
    if (!otpService || typeof otpService.sendWhatsAppOtp !== 'function') {
      status.style.color = '#b71c1c';
      status.textContent = 'WhatsApp OTP service not loaded. Ensure vega-otp.js is included.';
      return;
    }

    sendBtn.disabled = true;
    status.style.color = '#1d4ed8';
    status.textContent = 'Sending 6-digit WhatsApp OTP via Meta Cloud API...';

    try {
      var role = detectRole(getPageName()).toLowerCase();
      var res = await otpService.sendWhatsAppOtp(mobile, role);
      if (res && res.ok) {
        otpRequested = true;
        document.getElementById('vega-auth-otp-row').style.display = 'block';
        document.getElementById('vega-auth-verify-otp').style.display = 'inline-block';
        status.style.color = '#15803d';
        status.textContent = 'OTP sent to WhatsApp +91 ' + mobile + '. Please enter the 6-digit code.';
      } else {
        status.style.color = '#b71c1c';
        status.textContent = (res && (res.error || res.message)) || 'Failed to send WhatsApp OTP. Check GAS token/template.';
      }
    } catch (err) {
      status.style.color = '#b71c1c';
      status.textContent = 'OTP request error: ' + (err && err.message ? err.message : String(err));
    } finally {
      sendBtn.disabled = false;
    }
  }

  async function handleVerifyOtp() {
    var mobile = (document.getElementById('vega-auth-mobile').value || '').replace(/\D/g, '');
    var otp = (document.getElementById('vega-auth-otp').value || '').replace(/\D/g, '');
    var status = document.getElementById('vega-auth-modal-status');
    var verifyBtn = document.getElementById('vega-auth-verify-otp');

    if (!otpRequested) {
      status.style.color = '#b71c1c';
      status.textContent = 'Please click Send WhatsApp OTP first.';
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      status.style.color = '#b71c1c';
      status.textContent = 'Enter the exact 6-digit OTP received on WhatsApp.';
      return;
    }

    var otpService = window.VegaOTP || window.VegaDropOTP || window.VEGA_OTP || window.VegaOtp;
    if (!otpService || typeof otpService.verifyOtp !== 'function') {
      status.style.color = '#b71c1c';
      status.textContent = 'WhatsApp OTP verifier unavailable.';
      return;
    }

    verifyBtn.disabled = true;
    status.style.color = '#1d4ed8';
    status.textContent = 'Verifying 6-digit OTP...';

    try {
      var role = detectRole(getPageName());
      var res = await otpService.verifyOtp(mobile, otp, role.toLowerCase());
      if (!res || !res.ok) {
        status.style.color = '#b71c1c';
        status.textContent = (res && (res.error || res.message)) || 'Invalid or expired OTP.';
        return;
      }

      if (activeMode === 'delete') {
        executePermanentDeletion(mobile);
        status.style.color = '#15803d';
        status.textContent = 'Account deleted permanently. All local session & order data wiped.';
        setTimeout(function () {
          closeModal();
          renderBar();
        }, 900);
      } else {
        saveSession({
          mobile: mobile,
          maskedMobile: maskMobile(mobile),
          role: role,
          loggedInAt: new Date().toISOString(),
          verifiedVia: 'whatsapp_otp'
        });
        status.style.color = '#15803d';
        status.textContent = 'Verified! Signed in as ' + maskMobile(mobile) + '.';
        setTimeout(function () {
          closeModal();
          renderBar();
        }, 700);
      }
    } catch (err) {
      status.style.color = '#b71c1c';
      status.textContent = 'Verification error: ' + (err && err.message ? err.message : String(err));
    } finally {
      verifyBtn.disabled = false;
    }
  }

  function executePermanentDeletion(mobile) {
    try {
      var history = [];
      try {
        history = JSON.parse(localStorage.getItem(DELETIONS_KEY) || '[]');
      } catch (e) { history = []; }
      history.push({
        mobileMasked: maskMobile(mobile),
        deletedAt: new Date().toISOString(),
        app: getPageName(),
        status: 'deleted_locally'
      });

      var keysToWipe = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k !== DELETIONS_KEY && (k.indexOf('vega') !== -1 || k.indexOf('cart') !== -1 || k.indexOf('order') !== -1)) {
          keysToWipe.push(k);
        }
      }
      keysToWipe.forEach(function (k) { localStorage.removeItem(k); });
      localStorage.setItem(DELETIONS_KEY, JSON.stringify(history));
      window.dispatchEvent(new CustomEvent('vega:account-deleted', { detail: { mobileMasked: maskMobile(mobile) } }));
    } catch (e) {}
  }

  function renderBar() {
    var page = getPageName();
    if (APP_FILES.indexOf(page) === -1) return;
    injectStyles();

    var existing = document.getElementById('vega-auth-security-bar');
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'vega-auth-security-bar';
      existing.className = 'vega-auth-bar';
      if (document.body.firstChild) {
        document.body.insertBefore(existing, document.body.firstChild);
      } else {
        document.body.appendChild(existing);
      }
    }

    var session = getSession();
    var role = detectRole(page);

    if (session && session.mobile) {
      existing.innerHTML = [
        '<div class="vega-auth-brand">',
        '  <span>Vega Drop • ' + role + '</span>',
        '  <span class="vega-auth-pill">Signed in: ' + (session.maskedMobile || maskMobile(session.mobile)) + '</span>',
        '</div>',
        '<div class="vega-auth-actions">',
        '  <button type="button" id="vega-bar-logout" class="vega-auth-btn vega-auth-btn-secondary">Logout</button>',
        '  <button type="button" id="vega-bar-delete" class="vega-auth-btn vega-auth-btn-danger">Delete Account</button>',
        '</div>'
      ].join('');
      document.getElementById('vega-bar-logout').onclick = logoutSession;
      document.getElementById('vega-bar-delete').onclick = function () { openModal('delete'); };
    } else {
      existing.innerHTML = [
        '<div class="vega-auth-brand">',
        '  <span>Vega Drop • Account &amp; Security</span>',
        '  <span class="vega-auth-pill">Guest • ' + role + '</span>',
        '</div>',
        '<div class="vega-auth-actions">',
        '  <button type="button" id="vega-bar-login" class="vega-auth-btn vega-auth-btn-primary">Sign In with WhatsApp OTP</button>',
        '  <button type="button" id="vega-bar-delete" class="vega-auth-btn vega-auth-btn-danger">Delete Account</button>',
        '</div>'
      ].join('');
      document.getElementById('vega-bar-login').onclick = function () { openModal('login'); };
      document.getElementById('vega-bar-delete').onclick = function () { openModal('delete'); };
    }
  }

  function parseCsv(text) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) return [];
    var headers = lines[0].split(',').map(function (h) { return h.trim().toLowerCase(); });
    return lines.slice(1).map(function (line, idx) {
      var cols = line.split(',').map(function (c) { return c.trim(); });
      var obj = { id: 'vega-feed-' + Date.now() + '-' + idx };
      headers.forEach(function (h, i) { obj[h] = cols[i] || ''; });
      return obj;
    });
  }

  function mountAdminCatalogImporter() {
    var page = getPageName();
    if (page !== 'index.html' && page !== 'admin.html' && page !== '') return;
    if (document.getElementById('vega-admin-feed-importer')) return;

    var card = document.createElement('section');
    card.id = 'vega-admin-feed-importer';
    card.className = 'vega-feed-card';
    card.innerHTML = [
      '<h3 style="margin:0 0 6px;color:var(--vega-orange-dark,#e65100);">Vega Drop • Admin Catalog Feed URL Importer</h3>',
      '<p style="margin:0 0 12px;font-size:13px;color:#4b5563;">Maddineni Technologies • Import partner products from a CSV / JSON / Google Sheet CSV export URL or raw payload and publish live to Customer &amp; Store apps.</p>',
      '<div class="vega-feed-grid">',
      '  <div class="vega-auth-field"><label>Catalog Feed URL (CSV / JSON)</label><input id="vega-feed-url" type="url" placeholder="https://example.com/catalog.csv" /></div>',
      '  <div class="vega-auth-field"><label>Default Category</label><input id="vega-feed-cat" type="text" value="Groceries" /></div>',
      '  <div class="vega-auth-field"><label>Admin Commission (%)</label><input id="vega-feed-comm" type="number" min="0" max="100" value="10" /></div>',
      '</div>',
      '<div class="vega-auth-field"><label>Or Paste Raw CSV / JSON Payload</label><textarea id="vega-feed-raw" rows="4" placeholder="name,price,category,image\nFresh Apples,120,Fruits,https://..."></textarea></div>',
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">',
      '  <button type="button" id="vega-feed-preview-btn" class="vega-auth-btn" style="background:var(--vega-orange,#ff6b00);color:#fff;">Preview Feed Items</button>',
      '  <button type="button" id="vega-feed-publish-btn" class="vega-auth-btn" style="background:#16a34a;color:#fff;">Import &amp; Publish to Customer App</button>',
      '</div>',
      '<div id="vega-feed-status" class="vega-auth-status"></div>',
      '<div id="vega-feed-preview" class="vega-feed-preview" style="display:none;"></div>'
    ].join('');

    var bar = document.getElementById('vega-auth-security-bar');
    if (bar && bar.parentNode) {
      bar.parentNode.insertBefore(card, bar.nextSibling);
    } else {
      document.body.appendChild(card);
    }

    var parsedItems = [];

    function normalizeItems(rawList) {
      var defCat = (document.getElementById('vega-feed-cat').value || 'Groceries').trim();
      var comm = Number(document.getElementById('vega-feed-comm').value || 10);
      return rawList.map(function (item, idx) {
        var basePrice = Number(item.price || item.mrp || item.rate || 0);
        var finalPrice = Math.round(basePrice * (1 + (isNaN(comm) ? 0 : comm) / 100));
        return {
          id: item.id || ('feed-' + Date.now() + '-' + idx),
          name: item.name || item.title || item.product || ('Product ' + (idx + 1)),
          price: finalPrice > 0 ? finalPrice : basePrice,
          basePrice: basePrice,
          commissionPct: comm,
          category: item.category || defCat,
          image: item.image || item.img || item.photo || '',
          inStock: item.inStock !== false,
          source: 'admin_feed'
        };
      }).filter(function (x) { return x.name && x.price > 0; });
    }

    function loadFeed(callback) {
      var rawText = (document.getElementById('vega-feed-raw').value || '').trim();
      var feedUrl = (document.getElementById('vega-feed-url').value || '').trim();
      var status = document.getElementById('vega-feed-status');

      function processText(txt) {
        try {
          var arr = txt.trim().startsWith('[') || txt.trim().startsWith('{')
            ? (function () { var j = JSON.parse(txt); return Array.isArray(j) ? j : (j.items || j.products || []); })()
            : parseCsv(txt);
          parsedItems = normalizeItems(arr);
          if (!parsedItems.length) {
            status.style.color = '#b71c1c';
            status.textContent = 'No valid products found (require name & price > 0).';
            return;
          }
          status.style.color = '#15803d';
          status.textContent = 'Loaded ' + parsedItems.length + ' products ready to publish.';
          callback(parsedItems);
        } catch (e) {
          status.style.color = '#b71c1c';
          status.textContent = 'Feed parse error: ' + e.message;
        }
      }

      if (rawText) {
        processText(rawText);
      } else if (feedUrl) {
        status.style.color = '#1d4ed8';
        status.textContent = 'Fetching feed URL...';
        fetch(feedUrl)
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
          .then(processText)
          .catch(function (err) {
            status.style.color = '#b71c1c';
            status.textContent = 'Fetch failed (CORS or invalid URL): ' + err.message + '. Try pasting CSV/JSON directly.';
          });
      } else {
        status.style.color = '#b71c1c';
        status.textContent = 'Enter a Feed URL or paste CSV/JSON payload.';
      }
    }

    document.getElementById('vega-feed-preview-btn').onclick = function () {
      loadFeed(function (items) {
        var box = document.getElementById('vega-feed-preview');
        box.style.display = 'block';
        box.innerHTML = items.slice(0, 25).map(function (it) {
          return '<div>• <strong>' + it.name + '</strong> — ₹' + it.price + ' (' + it.category + ')</div>';
        }).join('') + (items.length > 25 ? '<div>...and ' + (items.length - 25) + ' more.</div>' : '');
      });
    };

    document.getElementById('vega-feed-publish-btn').onclick = function () {
      var publish = function (items) {
        var existing = [];
        try { existing = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]'); } catch (e) { existing = []; }
        var merged = existing.concat(items);
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(merged));
        if (window.VegaSyncBridge && typeof window.VegaSyncBridge.syncAll === 'function') {
          window.VegaSyncBridge.syncAll();
        }
        window.dispatchEvent(new CustomEvent('vega:catalog-updated', { detail: { count: items.length } }));
        var status = document.getElementById('vega-feed-status');
        status.style.color = '#15803d';
        status.textContent = 'Published ' + items.length + ' products live to Customer & Store apps! (Total synced: ' + merged.length + ')';
      };
      if (parsedItems.length) publish(parsedItems);
      else loadFeed(publish);
    };
  }

  function init() {
    renderBar();
    mountAdminCatalogImporter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.VegaAuthAccount = {
    openLogin: function () { openModal('login'); },
    openDeleteAccount: function () { openModal('delete'); },
    getSession: getSession,
    logout: logoutSession
  };
})();
