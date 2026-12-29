/* VegaDrop Third-Party Logistics Tie-Up & Overflow Order Routing Module
 * Clean Admin UI & Routing Engine - No dummy data, no pre-filled brands, no pricing badges.
 */
(function (window, document) {
  'use strict';

  var STORAGE_KEYS = {
    PARTNERS: 'vega_tp_partners',
    RULES: 'vega_tp_rules',
    LOGS: 'vega_tp_logs'
  };

  var SERVICE_TYPES = ['Bike', 'Auto', 'Cab', 'Parcel', 'Hyperlocal'];
  var LOG_STATUSES = ['Forwarded', 'Accepted', 'Dispatched', 'Delivered', 'Failed'];

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getPartners() {
    var list = readJson(STORAGE_KEYS.PARTNERS, []);
    return Array.isArray(list) ? list : [];
  }

  function savePartners(list) {
    writeJson(STORAGE_KEYS.PARTNERS, list);
  }

  function getRules() {
    var def = {
      autoRoutingEnabled: false,
      waitMinutes: 5,
      zeroRiderFallback: true,
      highDemandThreshold: 10
    };
    var saved = readJson(STORAGE_KEYS.RULES, null);
    if (!saved || typeof saved !== 'object') return def;
    return {
      autoRoutingEnabled: Boolean(saved.autoRoutingEnabled),
      waitMinutes: Math.max(1, Number(saved.waitMinutes) || 5),
      zeroRiderFallback: saved.zeroRiderFallback !== false,
      highDemandThreshold: Math.max(1, Number(saved.highDemandThreshold) || 10)
    };
  }

  function saveRules(rules) {
    writeJson(STORAGE_KEYS.RULES, rules);
  }

  function getLogs() {
    var list = readJson(STORAGE_KEYS.LOGS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveLogs(list) {
    writeJson(STORAGE_KEYS.LOGS, list);
  }

  function selectPartner(serviceType, preferredPartnerId) {
    var partners = getPartners().filter(function (p) { return p.active; });
    if (preferredPartnerId) {
      var exact = partners.find(function (p) { return p.id === preferredPartnerId; });
      if (exact) return exact;
    }
    var matching = partners.filter(function (p) {
      return !serviceType || p.serviceType === serviceType;
    });
    var pool = matching.length ? matching : partners;
    pool.sort(function (a, b) {
      return (Number(a.priority) || 99) - (Number(b.priority) || 99);
    });
    return pool[0] || null;
  }

  function dispatchWebhook(partner, payload) {
    if (!partner || !partner.webhookUrl || typeof fetch !== 'function') {
      return Promise.resolve({ ok: false, skipped: true });
    }
    var headers = { 'Content-Type': 'application/json' };
    if (partner.apiKey) {
      headers['Authorization'] = 'Bearer ' + partner.apiKey;
      headers['X-API-Key'] = partner.apiKey;
    }
    return fetch(partner.webhookUrl, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload)
    }).then(function (res) {
      return { ok: res.ok, status: res.status };
    }).catch(function () {
      return { ok: false, status: 0 };
    });
  }

  function routeOrder(order, mode, reason, preferredPartnerId) {
    var orderId = (order && (order.id || order.orderId)) ? String(order.id || order.orderId) : ('ORD-' + Date.now());
    var serviceType = (order && order.serviceType) ? order.serviceType : 'Parcel';
    var partner = selectPartner(serviceType, preferredPartnerId);
    if (!partner) {
      return { ok: false, error: 'No active tie-up partner configured for ' + serviceType };
    }

    var entry = {
      id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      orderId: orderId,
      serviceType: serviceType,
      partnerId: partner.id,
      partnerName: partner.name,
      mode: mode || 'Manual',
      reason: reason || 'Admin manual route',
      status: 'Forwarded',
      timestamp: new Date().toISOString()
    };

    var logs = getLogs();
    logs.unshift(entry);
    if (logs.length > 200) logs.length = 200;
    saveLogs(logs);

    dispatchWebhook(partner, {
      orderId: orderId,
      serviceType: serviceType,
      mode: entry.mode,
      reason: entry.reason,
      order: order || {},
      timestamp: entry.timestamp
    });

    try {
      window.dispatchEvent(new CustomEvent('vega:tp-order-routed', { detail: entry }));
    } catch (e) {}

    renderAdminUI();
    return { ok: true, entry: entry, partner: partner };
  }

  function evaluateOverflow(order, metrics) {
    var rules = getRules();
    if (!rules.autoRoutingEnabled) return { routed: false, reason: 'Auto-routing disabled' };
    var onlineRiders = metrics && typeof metrics.onlineRiders === 'number' ? metrics.onlineRiders : null;
    var waitedMinutes = metrics && typeof metrics.waitedMinutes === 'number' ? metrics.waitedMinutes : 0;
    var pendingOrders = metrics && typeof metrics.pendingOrders === 'number' ? metrics.pendingOrders : 0;

    var triggerReason = '';
    if (rules.zeroRiderFallback && onlineRiders === 0) {
      triggerReason = 'Zero online riders available';
    } else if (waitedMinutes >= rules.waitMinutes) {
      triggerReason = 'No rider accepted within ' + rules.waitMinutes + ' min';
    } else if (pendingOrders >= rules.highDemandThreshold) {
      triggerReason = 'High demand overflow (' + pendingOrders + ' pending orders)';
    }

    if (!triggerReason) return { routed: false, reason: 'Within normal capacity' };
    var res = routeOrder(order, 'Auto', triggerReason);
    return { routed: res.ok, result: res };
  }

  function isAdminPage() {
    var path = (window.location && window.location.pathname || '').toLowerCase();
    var title = (document.title || '').toLowerCase();
    return path.indexOf('admin') !== -1 || title.indexOf('admin') !== -1;
  }

  function injectStyles() {
    if (document.getElementById('vega-tp-routing-styles')) return;
    var style = document.createElement('style');
    style.id = 'vega-tp-routing-styles';
    style.textContent = [
      '#vega-tp-routing-panel{margin:24px auto;max-width:1200px;background:#0f172a;color:#e2e8f0;border:1px solid #1e293b;border-radius:14px;padding:20px;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)}',
      '#vega-tp-routing-panel h2{margin:0 0 6px;font-size:1.25rem;color:#f8fafc}',
      '#vega-tp-routing-panel p.vega-tp-sub{margin:0 0 18px;font-size:.875rem;color:#94a3b8}',
      '.vega-tp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-bottom:20px}',
      '.vega-tp-card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:16px}',
      '.vega-tp-card h3{margin:0 0 12px;font-size:1rem;color:#38bdf8}',
      '.vega-tp-field{margin-bottom:10px}',
      '.vega-tp-field label{display:block;font-size:.78rem;color:#cbd5e1;margin-bottom:4px}',
      '.vega-tp-field input,.vega-tp-field select{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:.875rem}',
      '.vega-tp-check{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:.875rem;cursor:pointer}',
      '.vega-tp-btn{background:#0284c7;color:#fff;border:none;border-radius:6px;padding:8px 14px;font-size:.85rem;font-weight:600;cursor:pointer}',
      '.vega-tp-btn:hover{background:#0369a1}',
      '.vega-tp-btn-sec{background:#334155;color:#e2e8f0}',
      '.vega-tp-btn-danger{background:#dc2626;color:#fff}',
      '.vega-tp-btn-sm{padding:4px 9px;font-size:.75rem}',
      '.vega-tp-table{width:100%;border-collapse:collapse;font-size:.82rem}',
      '.vega-tp-table th,.vega-tp-table td{padding:8px;border-bottom:1px solid #334155;text-align:left}',
      '.vega-tp-table th{color:#94a3b8;font-weight:600}',
      '.vega-tp-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.72rem;font-weight:600;background:#334155;color:#e2e8f0}',
      '.vega-tp-pill-on{background:#065f46;color:#6ee7b7}',
      '.vega-tp-pill-off{background:#7f1d1d;color:#fca5a5}',
      '.vega-tp-empty{padding:14px;text-align:center;color:#94a3b8;font-size:.85rem;border:1px dashed #334155;border-radius:8px}',
      '.vega-tp-msg{margin-top:8px;font-size:.8rem;color:#38bdf8}'
    ].join('');
    document.head.appendChild(style);
  }

  var editingPartnerId = null;

  function renderAdminUI() {
    if (!isAdminPage() || !document.body) return;
    injectStyles();

    var panel = document.getElementById('vega-tp-routing-panel');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'vega-tp-routing-panel';
      var host = document.querySelector('main') || document.querySelector('.container') || document.body;
      host.appendChild(panel);
    }

    var partners = getPartners().slice().sort(function (a, b) {
      return (Number(a.priority) || 99) - (Number(b.priority) || 99);
    });
    var rules = getRules();
    var logs = getLogs();
    var editing = editingPartnerId ? partners.find(function (p) { return p.id === editingPartnerId; }) : null;

    var partnerOptions = partners.filter(function (p) { return p.active; }).map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + esc(p.serviceType) + ', P' + esc(p.priority) + ')</option>';
    }).join('');

    var serviceOptions = SERVICE_TYPES.map(function (st) {
      var sel = editing && editing.serviceType === st ? ' selected' : '';
      return '<option value="' + st + '"' + sel + '>' + st + '</option>';
    }).join('');

    var partnersRows = partners.length ? partners.map(function (p) {
      return '<tr>' +
        '<td><strong>' + esc(p.name) + '</strong><br><small style="color:#94a3b8">' + esc(p.webhookUrl) + '</small></td>' +
        '<td>' + esc(p.serviceType) + '</td>' +
        '<td>' + esc(p.priority) + '</td>' +
        '<td><span class="vega-tp-pill ' + (p.active ? 'vega-tp-pill-on' : 'vega-tp-pill-off') + '">' + (p.active ? 'Active' : 'Inactive') + '</span></td>' +
        '<td>' +
          '<button type="button" class="vega-tp-btn vega-tp-btn-sec vega-tp-btn-sm" data-tp-toggle="' + esc(p.id) + '">' + (p.active ? 'Disable' : 'Enable') + '</button> ' +
          '<button type="button" class="vega-tp-btn vega-tp-btn-sec vega-tp-btn-sm" data-tp-edit="' + esc(p.id) + '">Edit</button> ' +
          '<button type="button" class="vega-tp-btn vega-tp-btn-danger vega-tp-btn-sm" data-tp-del="' + esc(p.id) + '">Delete</button>' +
        '</td>' +
      '</tr>';
    }).join('') : '';

    var logsRows = logs.length ? logs.slice(0, 50).map(function (l) {
      var statusOpts = LOG_STATUSES.map(function (s) {
        return '<option value="' + s + '"' + (l.status === s ? ' selected' : '') + '>' + s + '</option>';
      }).join('');
      return '<tr>' +
        '<td><strong>' + esc(l.orderId) + '</strong></td>' +
        '<td>' + esc(l.serviceType) + '</td>' +
        '<td>' + esc(l.partnerName) + '</td>' +
        '<td><span class="vega-tp-pill">' + esc(l.mode) + '</span></td>' +
        '<td>' + esc(l.reason) + '</td>' +
        '<td><select data-tp-log-status="' + esc(l.id) + '" style="padding:3px 6px;border-radius:4px;background:#0f172a;color:#f8fafc;border:1px solid #475569">' + statusOpts + '</select></td>' +
        '<td><small>' + esc((l.timestamp || '').replace('T', ' ').slice(0, 19)) + '</small></td>' +
      '</tr>';
    }).join('') : '';

    panel.innerHTML = [
      '<h2>Third-Party Logistics Tie-Up & Overflow Order Routing</h2>',
      '<p class="vega-tp-sub">Configure external delivery tie-up partners, automatic fallback rules for zero-rider or high-demand overflow, and manual partner routing.</p>',
      '<div class="vega-tp-grid">',
        '<div class="vega-tp-card">',
          '<h3>' + (editing ? 'Edit Tie-Up Partner' : 'Add Tie-Up Partner') + '</h3>',
          '<form id="vega-tp-partner-form">',
            '<div class="vega-tp-field"><label>Partner / Company Name</label><input id="tp-name" required placeholder="Enter partner company name" value="' + esc(editing ? editing.name : '') + '"></div>',
            '<div class="vega-tp-field"><label>API / Webhook URL</label><input id="tp-url" type="url" required placeholder="https://partner-endpoint.example/orders" value="' + esc(editing ? editing.webhookUrl : '') + '"></div>',
            '<div class="vega-tp-field"><label>API Key / Token</label><input id="tp-key" type="password" placeholder="Optional API key" value="' + esc(editing ? editing.apiKey : '') + '"></div>',
            '<div class="vega-tp-field"><label>Service Type</label><select id="tp-service">' + serviceOptions + '</select></div>',
            '<div class="vega-tp-field"><label>Priority Order (1 = Highest)</label><input id="tp-priority" type="number" min="1" value="' + esc(editing ? editing.priority : 1) + '"></div>',
            '<label class="vega-tp-check"><input id="tp-active" type="checkbox"' + (!editing || editing.active ? ' checked' : '') + '> Active Partner</label>',
            '<button type="submit" class="vega-tp-btn">' + (editing ? 'Update Partner' : 'Add Tie-Up Partner') + '</button> ',
            (editing ? '<button type="button" id="tp-cancel-edit" class="vega-tp-btn vega-tp-btn-sec">Cancel</button>' : ''),
          '</form>',
        '</div>',
        '<div class="vega-tp-card">',
          '<h3>Overflow & Auto-Fallback Routing Rules</h3>',
          '<form id="vega-tp-rules-form">',
            '<label class="vega-tp-check"><input id="tp-auto-enable" type="checkbox"' + (rules.autoRoutingEnabled ? ' checked' : '') + '> Enable Auto-Routing to Tie-Up Partners</label>',
            '<label class="vega-tp-check"><input id="tp-zero-rider" type="checkbox"' + (rules.zeroRiderFallback ? ' checked' : '') + '> Auto-route immediately when 0 online riders</label>',
            '<div class="vega-tp-field"><label>Fallback Wait Timeout (minutes without rider acceptance)</label><input id="tp-wait-mins" type="number" min="1" value="' + esc(rules.waitMinutes) + '"></div>',
            '<div class="vega-tp-field"><label>High-Demand Overflow Threshold (pending orders)</label><input id="tp-demand-thresh" type="number" min="1" value="' + esc(rules.highDemandThreshold) + '"></div>',
            '<button type="submit" class="vega-tp-btn">Save Routing Rules</button>',
            '<div id="tp-rules-msg" class="vega-tp-msg"></div>',
          '</form>',
          '<hr style="border:none;border-top:1px solid #334155;margin:16px 0">',
          '<h3>Manual Route to Tie-Up Partner</h3>',
          '<form id="vega-tp-manual-form">',
            '<div class="vega-tp-field"><label>Order ID</label><input id="tp-manual-order" required placeholder="Enter Order ID"></div>',
            '<div class="vega-tp-field"><label>Service Type</label><select id="tp-manual-service">' + SERVICE_TYPES.map(function (st) { return '<option value="' + st + '">' + st + '</option>'; }).join('') + '</select></div>',
            '<div class="vega-tp-field"><label>Target Tie-Up Partner</label><select id="tp-manual-partner"><option value="">Auto-select by highest priority</option>' + partnerOptions + '</select></div>',
            '<button type="submit" class="vega-tp-btn">Route to Tie-Up Partner</button>',
            '<div id="tp-manual-msg" class="vega-tp-msg"></div>',
          '</form>',
        '</div>',
      '</div>',
      '<div class="vega-tp-card" style="margin-bottom:16px">',
        '<h3>Configured Tie-Up Partners (' + partners.length + ')</h3>',
        (partners.length
          ? '<div style="overflow-x:auto"><table class="vega-tp-table"><thead><tr><th>Partner</th><th>Service</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + partnersRows + '</tbody></table></div>'
          : '<div class="vega-tp-empty">No tie-up partners configured yet. Add a third-party logistics partner above.</div>'),
      '</div>',
      '<div class="vega-tp-card">',
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Forwarded Orders Status Tracking Log (' + logs.length + ')</h3>' +
        (logs.length ? '<button type="button" id="tp-clear-logs" class="vega-tp-btn vega-tp-btn-sec vega-tp-btn-sm">Clear Log</button>' : '') + '</div>',
        (logs.length
          ? '<div style="overflow-x:auto"><table class="vega-tp-table"><thead><tr><th>Order ID</th><th>Service</th><th>Partner</th><th>Mode</th><th>Reason</th><th>Status</th><th>Timestamp</th></tr></thead><tbody>' + logsRows + '</tbody></table></div>'
          : '<div class="vega-tp-empty">No orders have been routed to tie-up partners yet.</div>'),
      '</div>'
    ].join('');

    bindAdminEvents(panel);
  }

  function bindAdminEvents(panel) {
    var partnerForm = panel.querySelector('#vega-tp-partner-form');
    if (partnerForm) {
      partnerForm.onsubmit = function (e) {
        e.preventDefault();
        var list = getPartners();
        var item = {
          id: editingPartnerId || ('TP-' + Date.now()),
          name: panel.querySelector('#tp-name').value.trim(),
          webhookUrl: panel.querySelector('#tp-url').value.trim(),
          apiKey: panel.querySelector('#tp-key').value.trim(),
          serviceType: panel.querySelector('#tp-service').value,
          priority: Math.max(1, Number(panel.querySelector('#tp-priority').value) || 1),
          active: panel.querySelector('#tp-active').checked,
          createdAt: new Date().toISOString()
        };
        if (editingPartnerId) {
          list = list.map(function (p) { return p.id === editingPartnerId ? item : p; });
          editingPartnerId = null;
        } else {
          list.push(item);
        }
        savePartners(list);
        renderAdminUI();
      };
    }

    var cancelBtn = panel.querySelector('#tp-cancel-edit');
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        editingPartnerId = null;
        renderAdminUI();
      };
    }

    var rulesForm = panel.querySelector('#vega-tp-rules-form');
    if (rulesForm) {
      rulesForm.onsubmit = function (e) {
        e.preventDefault();
        saveRules({
          autoRoutingEnabled: panel.querySelector('#tp-auto-enable').checked,
          zeroRiderFallback: panel.querySelector('#tp-zero-rider').checked,
          waitMinutes: Math.max(1, Number(panel.querySelector('#tp-wait-mins').value) || 5),
          highDemandThreshold: Math.max(1, Number(panel.querySelector('#tp-demand-thresh').value) || 10)
        });
        var msg = panel.querySelector('#tp-rules-msg');
        if (msg) msg.textContent = 'Routing rules saved.';
      };
    }

    var manualForm = panel.querySelector('#vega-tp-manual-form');
    if (manualForm) {
      manualForm.onsubmit = function (e) {
        e.preventDefault();
        var orderId = panel.querySelector('#tp-manual-order').value.trim();
        var serviceType = panel.querySelector('#tp-manual-service').value;
        var partnerId = panel.querySelector('#tp-manual-partner').value;
        var res = routeOrder({ id: orderId, serviceType: serviceType }, 'Manual', 'Admin manual route', partnerId || null);
        var msg = panel.querySelector('#tp-manual-msg');
        if (msg) msg.textContent = res.ok ? ('Order ' + orderId + ' routed to ' + res.partner.name) : res.error;
      };
    }

    panel.querySelectorAll('[data-tp-toggle]').forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-tp-toggle');
        savePartners(getPartners().map(function (p) {
          if (p.id === id) p.active = !p.active;
          return p;
        }));
        renderAdminUI();
      };
    });

    panel.querySelectorAll('[data-tp-edit]').forEach(function (btn) {
      btn.onclick = function () {
        editingPartnerId = btn.getAttribute('data-tp-edit');
        renderAdminUI();
      };
    });

    panel.querySelectorAll('[data-tp-del]').forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-tp-del');
        if (editingPartnerId === id) editingPartnerId = null;
        savePartners(getPartners().filter(function (p) { return p.id !== id; }));
        renderAdminUI();
      };
    });

    panel.querySelectorAll('[data-tp-log-status]').forEach(function (sel) {
      sel.onchange = function () {
        var id = sel.getAttribute('data-tp-log-status');
        saveLogs(getLogs().map(function (l) {
          if (l.id === id) l.status = sel.value;
          return l;
        }));
      };
    });

    var clearBtn = panel.querySelector('#tp-clear-logs');
    if (clearBtn) {
      clearBtn.onclick = function () {
        saveLogs([]);
        renderAdminUI();
      };
    }
  }

  window.VegaThirdPartyRouting = {
    getPartners: getPartners,
    getRules: getRules,
    getLogs: getLogs,
    routeOrder: routeOrder,
    evaluateOverflow: evaluateOverflow,
    renderAdminUI: renderAdminUI
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderAdminUI);
  } else {
    renderAdminUI();
  }
})(window, document);
