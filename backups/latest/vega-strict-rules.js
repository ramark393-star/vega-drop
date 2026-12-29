/* VEGADROP Strict Ecosystem Rules Enforcer */
(function () {
  'use strict';

  var DEFAULT_ALLOWLIST = [
    'admin@vegadrop.in',
    'founder@maddinenitech.in',
    'support@vegadrop.in',
    'hiring@vegadrop.in',
    'ads@vegadrop.in',
    'ramark393@gmail.com'
  ];

  /* 1. NO pricing badges */
  function stripPricingBadges() {
    var selectors = '.pricing-badge, .price-badge, [data-pricing-badge], .badge-price, .promo-price-badge';
    document.querySelectorAll(selectors).forEach(function (el) {
      el.style.display = 'none';
      el.setAttribute('aria-hidden', 'true');
    });
    document.querySelectorAll('[class*="badge"], [class*="tag"], [class*="pill"]').forEach(function (el) {
      var txt = (el.textContent || '').trim();
      if (/^(₹|\$|free|save\s+\d+|flat\s+₹?\d+\s*off|\d+%\s*off)$/i.test(txt)) {
        el.style.display = 'none';
      }
    });
  }

  /* 2. NO "PAN India" label */
  function stripPanIndiaLabels() {
    if (/pan[\s-]*india/i.test(document.title || '')) {
      document.title = document.title.replace(/pan[\s-]*india/gi, 'All-India Local');
    }
    if (!document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && /pan[\s-]*india/i.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/pan[\s-]*india/gi, 'All-India Local');
      }
    }
  }

  /* 3. Silent COD revocation on cancellations/abuse */
  function isCodAllowed() {
    var cancels = parseInt(localStorage.getItem('vega_cancel_count') || '0', 10) || 0;
    var abused = localStorage.getItem('vega_abuse_flagged') === 'true';
    var revoked = localStorage.getItem('vega_cod_revoked') === 'true';
    if (cancels >= 2 || abused) {
      localStorage.setItem('vega_cod_revoked', 'true');
      return false;
    }
    return !revoked;
  }

  function enforceSilentCodRevocation() {
    if (isCodAllowed()) return;
    document.querySelectorAll('input[value*="cod" i], [data-payment="cod"], [id*="cod" i], [class*="cod" i]').forEach(function (el) {
      var labelText = (el.textContent || el.value || el.name || '').toLowerCase();
      if (labelText.includes('cod') || labelText.includes('cash on delivery') || el.getAttribute('data-payment') === 'cod') {
        el.disabled = true;
        el.checked = false;
        el.style.display = 'none';
        if (el.parentElement && /cash on delivery|cod/i.test(el.parentElement.textContent || '')) {
          el.parentElement.style.display = 'none';
        }
      }
    });
  }

  function recordCancellation(reason) {
    var cancels = (parseInt(localStorage.getItem('vega_cancel_count') || '0', 10) || 0) + 1;
    localStorage.setItem('vega_cancel_count', String(cancels));
    if (reason === 'abuse' || cancels >= 2) {
      localStorage.setItem('vega_cod_revoked', 'true');
    }
    enforceSilentCodRevocation();
  }

  /* 4. Admin review before refunds */
  function getRefundQueue() {
    try { return JSON.parse(localStorage.getItem('vega_refund_queue') || '[]'); } catch (e) { return []; }
  }

  function requestRefund(orderId, reason, amount) {
    var queue = getRefundQueue();
    var entry = {
      id: 'REF-' + Date.now().toString().slice(-6),
      orderId: orderId || 'UNKNOWN',
      reason: reason || 'Customer Request',
      amount: amount || 0,
      status: 'pending_admin_review',
      adminApproved: false,
      requestedAt: new Date().toISOString()
    };
    queue.push(entry);
    localStorage.setItem('vega_refund_queue', JSON.stringify(queue));
    return entry;
  }

  function approveRefund(refundId, adminEmail) {
    if (!isAllowlisted(adminEmail)) return false;
    var queue = getRefundQueue();
    var item = queue.find(function (r) { return r.id === refundId; });
    if (!item) return false;
    item.status = 'admin_approved';
    item.adminApproved = true;
    item.approvedBy = adminEmail;
    item.approvedAt = new Date().toISOString();
    localStorage.setItem('vega_refund_queue', JSON.stringify(queue));
    return true;
  }

  function enforceAdminRefundReview() {
    document.querySelectorAll('[data-refund], [id*="refund" i], button').forEach(function (btn) {
      if (btn.dataset.vegaRefundHooked) return;
      var txt = (btn.textContent || '').toLowerCase();
      if (btn.hasAttribute('data-refund') || (btn.tagName === 'BUTTON' && txt.includes('refund') && !txt.includes('approve'))) {
        btn.dataset.vegaRefundHooked = '1';
        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          var oid = btn.getAttribute('data-order-id') || 'ORD-ACTIVE';
          var entry = requestRefund(oid, 'UI Refund Request', 0);
          alert('Refund (' + entry.id + ') queued for mandatory Admin Review before processing.');
        }, true);
      }
    });
  }

  /* 5. Allowlist-only login with Instant Revoke for Admin, Support/Hiring, and Ads apps */
  function getAllowlist() {
    try {
      var saved = JSON.parse(localStorage.getItem('vega_staff_allowlist') || 'null');
      return Array.isArray(saved) && saved.length ? saved : DEFAULT_ALLOWLIST;
    } catch (e) {
      return DEFAULT_ALLOWLIST;
    }
  }

  function getRevokedList() {
    try { return JSON.parse(localStorage.getItem('vega_revoked_staff') || '[]'); } catch (e) { return []; }
  }

  function isAllowlisted(email) {
    var e = String(email || '').trim().toLowerCase();
    if (!e) return false;
    var revoked = getRevokedList().map(function (x) { return String(x).toLowerCase(); });
    if (revoked.indexOf(e) !== -1) return false;
    var list = getAllowlist().map(function (x) { return String(x).toLowerCase(); });
    return list.indexOf(e) !== -1;
  }

  function revokeStaffAccess(email) {
    var e = String(email || '').trim().toLowerCase();
    if (!e) return;
    var revoked = getRevokedList();
    if (revoked.indexOf(e) === -1) revoked.push(e);
    localStorage.setItem('vega_revoked_staff', JSON.stringify(revoked));
    var session = null;
    try { session = JSON.parse(localStorage.getItem('vega_staff_session') || 'null'); } catch (err) {}
    if (session && String(session.email || '').toLowerCase() === e) {
      localStorage.removeItem('vega_staff_session');
    }
    enforceAllowlistGate();
  }

  function isRestrictedStaffApp() {
    var path = (window.location.pathname || '').toLowerCase();
    return path.includes('admin') || path.includes('support') || path.includes('hiring') || path.includes('ads');
  }

  function enforceAllowlistGate() {
    if (!isRestrictedStaffApp()) return;
    var session = null;
    try { session = JSON.parse(localStorage.getItem('vega_staff_session') || 'null'); } catch (e) {}
    var existing = document.getElementById('vega-allowlist-gate');

    if (session && isAllowlisted(session.email)) {
      if (existing) existing.remove();
      return;
    }

    if (session && !isAllowlisted(session.email)) {
      localStorage.removeItem('vega_staff_session');
    }

    if (existing) return;
    var overlay = document.createElement('div');
    overlay.id = 'vega-allowlist-gate';
    overlay.className = 'vega-allowlist-overlay';
    overlay.innerHTML =
      '<div class="vega-allowlist-modal">' +
        '<h3 style="margin:0 0 8px;font-size:18px;">Allowlist-Only Staff Access</h3>' +
        '<p style="margin:0 0 12px;font-size:13px;color:#9ca3af;">Admin, Support/Hiring & Ads apps require an allowlisted email. Revoked accounts are blocked instantly.</p>' +
        '<input id="vega-staff-email" class="vega-eco-input" type="email" placeholder="Enter allowlisted email (e.g. admin@vegadrop.in)" style="margin-bottom:10px;">' +
        '<button type="button" id="vega-staff-login-btn" class="vega-eco-btn" style="width:100%;">Verify Allowlist & Sign In</button>' +
        '<div id="vega-staff-gate-err" style="color:#f87171;font-size:12px;margin-top:8px;"></div>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.querySelector('#vega-staff-login-btn').addEventListener('click', function () {
      var email = (overlay.querySelector('#vega-staff-email').value || '').trim().toLowerCase();
      var err = overlay.querySelector('#vega-staff-gate-err');
      if (!isAllowlisted(email)) {
        err.textContent = 'Access Denied: Email is not on the allowlist or has been revoked.';
        return;
      }
      localStorage.setItem('vega_staff_session', JSON.stringify({
        email: email,
        signedInAt: new Date().toISOString()
      }));
      overlay.remove();
    });
  }

  function runAllRules() {
    stripPricingBadges();
    stripPanIndiaLabels();
    enforceSilentCodRevocation();
    enforceAdminRefundReview();
    enforceAllowlistGate();
  }

  window.VegaStrictRules = {
    runAllRules: runAllRules,
    isCodAllowed: isCodAllowed,
    recordCancellation: recordCancellation,
    requestRefund: requestRefund,
    approveRefund: approveRefund,
    isAllowlisted: isAllowlisted,
    revokeStaffAccess: revokeStaffAccess
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAllRules);
  } else {
    runAllRules();
  }

  if (typeof MutationObserver !== 'undefined') {
    var obs = new MutationObserver(function () {
      stripPricingBadges();
      stripPanIndiaLabels();
      enforceSilentCodRevocation();
      enforceAdminRefundReview();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  setInterval(enforceAllowlistGate, 2000);
  window.addEventListener('storage', enforceAllowlistGate);
})();
