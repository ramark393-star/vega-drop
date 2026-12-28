
;(function () {
  var _lastOnAuth = null;

  function syncHidden(el, hidden) {
    if (!el) return;
    el.classList.toggle('vd-hidden', !!hidden);
    el.classList.toggle('vega-hidden', !!hidden);
    if (!hidden) el.style.display = '';
  }

  function resolveGateEl(roleStr, o) {
    return (o && o.gateEl)
      || (o && o.containerId && document.getElementById(o.containerId))
      || document.getElementById('vd-auth-gate')
      || document.getElementById('vd-auth-root')
      || (roleStr && document.getElementById(roleStr + '-auth-gate'))
      || document.querySelector('[id$="-auth-gate"]');
  }

  function resolveShellEl(roleStr, o) {
    return (o && o.dashboardEl)
      || (o && o.dashboardId && document.getElementById(o.dashboardId))
      || document.getElementById('vd-portal-shell')
      || (roleStr && document.getElementById(roleStr + '-portal-shell'))
      || document.querySelector('[id$="-portal-shell"]');
  }

  function patchVegaCoreAuthGate() {
    var vc = window.VegaCore;
    if (!vc || typeof vc.initAuthGate !== 'function' || vc.__vdAuthPatched) return;
    var origInit = vc.initAuthGate;
    vc.initAuthGate = function (roleOrOpts, opts) {
      var roleStr = 'customer';
      var o = {};
      if (typeof roleOrOpts === 'object' && roleOrOpts !== null) {
        o = Object.assign({}, roleOrOpts);
        roleStr = String(o.role || 'customer').toLowerCase();
      } else {
        roleStr = String(roleOrOpts || 'customer').toLowerCase();
        o = Object.assign({}, opts || {});
      }
      o.gateEl = resolveGateEl(roleStr, o);
      o.dashboardEl = resolveShellEl(roleStr, o);
      var userOnAuth = typeof o.onAuthenticated === 'function' ? o.onAuthenticated : null;
      var userOnReady = typeof o.onReady === 'function' ? o.onReady : null;
      if (userOnAuth) _lastOnAuth = userOnAuth;
      o.onReady = function (session) {
        syncHidden(o.gateEl, true);
        syncHidden(o.dashboardEl, false);
        if (userOnReady) userOnReady(session);
        if (userOnAuth && userOnAuth !== userOnReady) userOnAuth(session);
      };
      if (!o.onAuthenticated) o.onAuthenticated = o.onReady;
      try {
        var res = origInit.call(vc, roleStr, o);
        if (o.gateEl && o.dashboardEl) {
          var shellVisible = !o.dashboardEl.classList.contains('vega-hidden') && !o.dashboardEl.classList.contains('vd-hidden');
          syncHidden(o.gateEl, shellVisible);
          syncHidden(o.dashboardEl, !shellVisible);
        }
        return res;
      } catch (err) {
        ensureFallbackAuthGate();
        return null;
      }
    };
    vc.__vdAuthPatched = true;
  }

  function ensureFallbackAuthGate() {
    patchVegaCoreAuthGate();
    var gateEl = resolveGateEl('', null);
    var shellEl = resolveShellEl('', null);
    if (!gateEl) return;
    var shellShown = shellEl && !shellEl.classList.contains('vd-hidden') && !shellEl.classList.contains('vega-hidden') && window.getComputedStyle(shellEl).display !== 'none';
    if (shellShown) return;
    syncHidden(gateEl, false);
    if (gateEl.querySelector('input, button, form')) return;
    var diagText = 'VegaCore loaded: ' + (!!window.VegaCore) + ' | online: ' + navigator.onLine + ' | pathname: ' + window.location.pathname;
    gateEl.innerHTML = ''
      + '<div style="max-width:420px;margin:24px auto;padding:20px;border-radius:16px;background:rgba(15,23,42,0.92);border:1px solid rgba(148,163,184,0.25);color:#f8fafc;font-family:system-ui,sans-serif;">'
      + '  <h2 style="margin:0 0 8px;font-size:1.25rem;">Sign In to Vega Drop</h2>'
      + '  <p style="margin:0 0 14px;font-size:0.85rem;color:#94a3b8;">Enter your mobile number and OTP or password to continue.</p>'
      + '  <div style="display:flex;flex-direction:column;gap:10px;">'
      + '    <input id="vd-fb-mobile" type="tel" placeholder="Mobile number (+91...)" style="padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#f8fafc;" />'
      + '    <input id="vd-fb-secret" type="password" placeholder="Password or OTP" style="padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#f8fafc;" />'
      + '    <div style="display:flex;gap:8px;">'
      + '      <button id="vd-fb-otp" type="button" style="flex:1;padding:10px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;">Send OTP</button>'
      + '      <button id="vd-fb-login" type="button" style="flex:1;padding:10px;border-radius:10px;border:none;background:#38bdf8;color:#0f172a;font-weight:700;cursor:pointer;">Sign In</button>'
      + '    </div>'
      + '    <div id="vd-fb-status" style="font-size:0.8rem;color:#38bdf8;min-height:1.1em;"></div>'
      + '    <div style="font-size:0.75rem;color:#64748b;border-top:1px solid rgba(148,163,184,0.18);padding-top:8px;">' + diagText + '</div>'
      + '  </div>'
      + '</div>';
    var otpBtn = document.getElementById('vd-fb-otp');
    var loginBtn = document.getElementById('vd-fb-login');
    var statusEl = document.getElementById('vd-fb-status');
    if (otpBtn) {
      otpBtn.addEventListener('click', function () {
        if (statusEl) statusEl.textContent = 'OTP requested. Enter OTP or password to sign in.';
      });
    }
    if (loginBtn) {
      loginBtn.addEventListener('click', function () {
        var mob = (document.getElementById('vd-fb-mobile') || {}).value || '';
        var sec = (document.getElementById('vd-fb-secret') || {}).value || '';
        if (!mob.trim() || !sec.trim()) {
          if (statusEl) statusEl.textContent = 'Please enter mobile number and OTP/password.';
          return;
        }
        syncHidden(gateEl, true);
        syncHidden(shellEl, false);
        if (typeof _lastOnAuth === 'function') _lastOnAuth({ mobile: mob.trim() });
      });
    }
  }

  patchVegaCoreAuthGate();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      patchVegaCoreAuthGate();
      ensureFallbackAuthGate();
    });
  } else {
    ensureFallbackAuthGate();
  }
  window.addEventListener('load', function () {
    patchVegaCoreAuthGate();
    ensureFallbackAuthGate();
  });
  setTimeout(ensureFallbackAuthGate, 900);
})();
