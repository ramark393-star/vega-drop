(function (global) {
  'use strict';

  const COMPANY_NAME = 'VEGA DROP';
  const RAZORPAY_ME_BASE = 'https://razorpay.me/@vegadrop';
  const RTDB_BASE = ((typeof window !== 'undefined' && ((window.VEGA_CONFIG && window.VEGA_CONFIG.FIREBASE_RTDB_URL) || window.FIREBASE_RTDB_URL)) || 'https://vega-drop-e5448-default-rtdb.asia-southeast1.firebasedatabase.app');
  const DEFAULT_ADMIN_KEYWORD = '';

  // --- Internal Helpers ---

  function normalizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getActiveSession() {
    const keys = [
      'vega_session',
      'vega_current_user',
      'vega_admin_session',
      'vega_support_session',
      'vega_user'
    ];
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.role) return parsed;
        }
      } catch (e) {}
    }
    if (global.VegaCurrentUser && global.VegaCurrentUser.role) {
      return global.VegaCurrentUser;
    }
    return null;
  }

  async function rtdbGet(path) {
    const res = await fetch(`${RTDB_BASE}/${path}.json`);
    if (!res.ok) throw new Error(`RTDB GET failed (${res.status}) for ${path}`);
    return res.json();
  }

  async function rtdbPut(path, data) {
    const res = await fetch(`${RTDB_BASE}/${path}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`RTDB PUT failed (${res.status}) for ${path}`);
    return res.json();
  }

  async function rtdbPatch(path, data) {
    const res = await fetch(`${RTDB_BASE}/${path}.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`RTDB PATCH failed (${res.status}) for ${path}`);
    return res.json();
  }

  async function getPartnerPaymentConfig() {
    try {
      const data = await rtdbGet('vega_partner_apis');
      return {
        razorpayKeyId: (data && data.razorpayKeyId) || '',
        merchantUpiId: (data && data.merchantUpiId) || ''
      };
    } catch (e) {
      return { razorpayKeyId: '', merchantUpiId: '' };
    }
  }

  async function getAdminRefundKeyword() {
    try {
      const kw = await rtdbGet('vega_platform_settings/adminRefundKeyword');
      return kw ? String(kw).trim() : DEFAULT_ADMIN_KEYWORD;
    } catch (e) {
      return DEFAULT_ADMIN_KEYWORD;
    }
  }

  /**
   * ప్రతి ట్రాన్సాక్షన్ ఈవెంట్‌ను ఆటోమేటిక్‌గా vega_admin_tx_history లో లాగ్ చేస్తుంది
   */
  async function logAdminHistoryEvent(eventData) {
    const eventId = 'TXLOG_' + Date.now() + '_' + Math.floor(100 + Math.random() * 900);
    const payload = {
      eventId,
      category: eventData.category || 'TRANSACTION', // INCOMING_PAYMENT | REFUND | PAYOUT | TICKET_ESCALATION | ACCOUNT_VERIFICATION
      orderId: eventData.orderId || '',
      ticketId: eventData.ticketId || '',
      role: eventData.role || '',
      phone: eventData.phone || '',
      actorName: eventData.actorName || '',
      amountInRupees: Number(eventData.amountInRupees || 0),
      status: eventData.status || '',
      note: eventData.note || '',
      timestamp: Date.now()
    };

    try {
      await rtdbPut(`vega_admin_tx_history/${eventId}`, payload);
    } catch (e) {
      console.warn('Admin tx history log warning:', e);
    }
    return payload;
  }

  function buildPaymentUrl(amountInRupees, orderId, merchantUpiId) {
    const amount = Number(amountInRupees || 0).toFixed(2).replace(/\.00$/, '');
    if (merchantUpiId) {
      return `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(COMPANY_NAME)}&am=${encodeURIComponent(amount)}&cu=INR&tr=${encodeURIComponent(orderId)}`;
    }
    return `${RAZORPAY_ME_BASE}/${encodeURIComponent(amount)}`;
  }

  // --- 1. Incoming Customer Payments (Collection-Only, Zero Manual Setup) ---

  async function createCustomerPayment({ amountInRupees, orderId, phone, customerName, status }) {
    const finalOrderId = orderId || ('VD' + Date.now());
    const cleanPhone = normalizePhone(phone);
    const amount = Number(amountInRupees || 0);
    if (!amount || amount <= 0) {
      throw new Error('Valid amountInRupees is required.');
    }

    const cfg = await getPartnerPaymentConfig();
    const paymentUrl = buildPaymentUrl(amount, finalOrderId, cfg.merchantUpiId);
    const txStatus = status || 'INITIATED';
    const now = Date.now();

    const record = {
      orderId: finalOrderId,
      companyName: COMPANY_NAME,
      amountInRupees: amount,
      phone: cleanPhone,
      customerName: customerName || 'Customer',
      paymentUrl,
      method: cfg.merchantUpiId ? 'UPI_DIRECT' : 'RAZORPAY_ME',
      status: txStatus,
      createdAt: now,
      updatedAt: now
    };

    await rtdbPut(`vega_payments/${finalOrderId}`, record);
    await logAdminHistoryEvent({
      category: 'INCOMING_PAYMENT',
      orderId: finalOrderId,
      role: 'customer',
      phone: cleanPhone,
      actorName: record.customerName,
      amountInRupees: amount,
      status: txStatus,
      note: `Customer payment ${txStatus} (${record.method})`
    });

    return record;
  }

  async function updateCustomerPaymentStatus(orderId, status, extra = {}) {
    const allowed = ['INITIATED', 'PAID', 'COD_CONFIRMED'];
    if (!allowed.includes(status)) {
      throw new Error('Customers/Riders/Shops can only set INITIATED, PAID, or COD_CONFIRMED.');
    }
    const existing = await rtdbGet(`vega_payments/${orderId}`);
    if (!existing) throw new Error(`Order ${orderId} not found.`);

    const now = Date.now();
    const updates = Object.assign({}, extra, {
      status,
      updatedAt: now
    });
    await rtdbPatch(`vega_payments/${orderId}`, updates);

    await logAdminHistoryEvent({
      category: 'INCOMING_PAYMENT',
      orderId,
      role: extra.updatedByRole || 'customer',
      phone: existing.phone || '',
      actorName: existing.customerName || 'Customer',
      amountInRupees: existing.amountInRupees || 0,
      status,
      note: `Payment marked ${status}`
    });

    return Object.assign({}, existing, updates);
  }

  async function renderAutoPaymentBox(containerOrId, options = {}) {
    const container = typeof containerOrId === 'string'
      ? document.getElementById(containerOrId)
      : containerOrId;
    if (!container) throw new Error('Payment container not found.');

    const record = await createCustomerPayment({
      amountInRupees: options.amountInRupees,
      orderId: options.orderId,
      phone: options.phone,
      customerName: options.customerName,
      status: 'INITIATED'
    });

    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(record.paymentUrl)}`;

    container.innerHTML = `
      <div style="border:1px solid #e2e8f0;border-radius:14px;padding:18px;max-width:360px;background:#ffffff;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.06);text-align:center;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;color:#0f172a;text-transform:uppercase;">${COMPANY_NAME}</div>
        <div style="font-size:13px;color:#64748b;margin-top:2px;">Order ID: <strong>${escapeHtml(record.orderId)}</strong></div>
        <div style="font-size:28px;font-weight:800;color:#16a34a;margin:10px 0;">₹${escapeHtml(record.amountInRupees)}</div>
        <div style="background:#f8fafc;padding:12px;border-radius:12px;display:inline-block;margin:6px 0 12px;">
          <img src="${qrSrc}" alt="VEGA DROP Payment QR" width="220" height="220" style="display:block;border-radius:8px;" />
        </div>
        <div style="font-size:12px;color:#475569;margin-bottom:14px;">Scan QR with any UPI App or tap Pay Now</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <a href="${escapeHtml(record.paymentUrl)}" target="_blank" rel="noopener noreferrer"
             style="flex:1;min-width:130px;background:#2563eb;color:#ffffff;text-decoration:none;padding:11px 14px;border-radius:10px;font-weight:700;font-size:14px;">
            Pay Now
          </a>
          <button type="button" id="vdConfirmPayBtn_${escapeHtml(record.orderId)}"
             style="flex:1;min-width:130px;background:#16a34a;color:#ffffff;border:none;padding:11px 14px;border-radius:10px;font-weight:700;font-size:14px;cursor:pointer;">
            Confirm Payment
          </button>
        </div>
        <div id="vdPayStatus_${escapeHtml(record.orderId)}" style="margin-top:10px;font-size:12px;color:#0f172a;"></div>
      </div>
    `;

    const confirmBtn = document.getElementById(`vdConfirmPayBtn_${record.orderId}`);
    const statusEl = document.getElementById(`vdPayStatus_${record.orderId}`);
    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Confirming...';
        try {
          const updated = await updateCustomerPaymentStatus(record.orderId, 'PAID');
          if (statusEl) {
            statusEl.innerHTML = `<span style="color:#16a34a;font-weight:700;">Payment Recorded (PAID) — ${escapeHtml(record.orderId)}</span>`;
          }
          confirmBtn.textContent = 'Confirmed ✓';
          if (typeof options.onComplete === 'function') {
            options.onComplete(updated);
          }
        } catch (err) {
          confirmBtn.disabled = false;
          confirmBtn.textContent = 'Confirm Payment';
          if (statusEl) statusEl.textContent = err.message;
        }
      });
    }

    return record;
  }

  // --- 2. Beneficiary Account Submission & Payment Tickets ---

  async function saveBeneficiaryAccount({ role, phone, holderName, payoutMethod, upiId, bankAccountNo, ifscCode, bankName }) {
    const allowedRoles = ['staff', 'rider', 'shop'];
    if (!allowedRoles.includes(role)) {
      throw new Error('Beneficiary role must be staff, rider, or shop.');
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || !holderName) {
      throw new Error('Valid phone and holderName are required.');
    }

    const accountKey = `${role}_${cleanPhone}`;
    const now = Date.now();
    const record = {
      accountKey,
      role,
      phone: cleanPhone,
      holderName: String(holderName).trim(),
      payoutMethod: payoutMethod || (upiId ? 'UPI' : 'BANK'),
      upiId: upiId ? String(upiId).trim() : '',
      bankAccountNo: bankAccountNo ? String(bankAccountNo).trim() : '',
      ifscCode: ifscCode ? String(ifscCode).trim().toUpperCase() : '',
      bankName: bankName ? String(bankName).trim() : '',
      status: 'PENDING_SUPPORT_REVIEW',
      createdAt: now,
      updatedAt: now
    };

    await rtdbPut(`vega_payout_accounts/${accountKey}`, record);
    await logAdminHistoryEvent({
      category: 'ACCOUNT_VERIFICATION',
      role,
      phone: cleanPhone,
      actorName: record.holderName,
      status: 'PENDING_SUPPORT_REVIEW',
      note: `Beneficiary ${record.payoutMethod} account submitted`
    });

    return record;
  }

  async function raisePaymentTicket({ type, orderId, targetRole, targetPhone, amountInRupees, customerNote }) {
    const ticketId = 'TKT' + Date.now() + Math.floor(10 + Math.random() * 90);
    const cleanPhone = normalizePhone(targetPhone);
    const amount = Number(amountInRupees || 0);
    const now = Date.now();

    const ticket = {
      ticketId,
      type: type || 'REFUND_REQUEST', // REFUND_REQUEST | PAYOUT_REQUEST | COMPLAINT
      orderId: orderId || '',
      targetRole: targetRole || 'customer',
      targetPhone: cleanPhone,
      amountInRupees: amount,
      customerNote: customerNote || '',
      status: 'OPEN_FOR_SUPPORT',
      createdAt: now,
      updatedAt: now
    };

    await rtdbPut(`vega_payment_tickets/${ticketId}`, ticket);
    await logAdminHistoryEvent({
      category: 'TICKET_ESCALATION',
      orderId: ticket.orderId,
      ticketId,
      role: ticket.targetRole,
      phone: cleanPhone,
      amountInRupees: amount,
      status: 'OPEN_FOR_SUPPORT',
      note: `Ticket raised (${ticket.type}): ${ticket.customerNote}`
    });

    return ticket;
  }

  // --- 3. Tier 1 — Support Team Inspection & Escalation (View & Tag Only) ---

  function assertSupportSession() {
    const session = getActiveSession();
    if (!session || session.role !== 'support') {
      throw new Error('Access Denied: Active Support session (role === "support") required.');
    }
    return session;
  }

  async function getSupportQueue() {
    assertSupportSession();
    const [payments, payoutAccounts, tickets] = await Promise.all([
      rtdbGet('vega_payments').catch(() => ({})),
      rtdbGet('vega_payout_accounts').catch(() => ({})),
      rtdbGet('vega_payment_tickets').catch(() => ({}))
    ]);
    return {
      payments: payments || {},
      payoutAccounts: payoutAccounts || {},
      tickets: tickets || {}
    };
  }

  async function supportReviewAndForward({ ticketId, issueCategory, supportNotes, verifiedOk }) {
    const session = assertSupportSession();
    if (!ticketId) throw new Error('ticketId is required.');

    const ticket = await rtdbGet(`vega_payment_tickets/${ticketId}`);
    if (!ticket) throw new Error(`Ticket ${ticketId} not found.`);

    const now = Date.now();
    const updates = {
      issueCategory: issueCategory || 'GENERAL_PAYMENT_ISSUE',
      supportNotes: supportNotes || '',
      verifiedOk: Boolean(verifiedOk),
      status: 'FORWARDED_TO_ADMIN',
      forwardedBySupportAt: now,
      forwardedBySupportPhone: session.phone || '',
      updatedAt: now
    };

    await rtdbPatch(`vega_payment_tickets/${ticketId}`, updates);
    await logAdminHistoryEvent({
      category: 'TICKET_ESCALATION',
      orderId: ticket.orderId || '',
      ticketId,
      role: 'support',
      phone: session.phone || '',
      actorName: session.name || 'Support',
      amountInRupees: ticket.amountInRupees || 0,
      status: 'FORWARDED_TO_ADMIN',
      note: `Support verified (${updates.issueCategory}): ${updates.supportNotes}`
    });

    return Object.assign({}, ticket, updates);
  }

  async function supportVerifyAccountAndForward({ role, phone, supportNotes }) {
    const session = assertSupportSession();
    const cleanPhone = normalizePhone(phone);
    const accountKey = `${role}_${cleanPhone}`;

    const account = await rtdbGet(`vega_payout_accounts/${accountKey}`);
    if (!account) throw new Error(`Beneficiary account ${accountKey} not found.`);

    const now = Date.now();
    const updates = {
      supportNotes: supportNotes || 'Verified by Support',
      status: 'FORWARDED_TO_ADMIN',
      forwardedBySupportAt: now,
      forwardedBySupportPhone: session.phone || '',
      updatedAt: now
    };

    await rtdbPatch(`vega_payout_accounts/${accountKey}`, updates);
    await logAdminHistoryEvent({
      category: 'ACCOUNT_VERIFICATION',
      role: 'support',
      phone: cleanPhone,
      actorName: account.holderName || '',
      status: 'FORWARDED_TO_ADMIN',
      note: `Account (${accountKey}) verified & forwarded by Support: ${updates.supportNotes}`
    });

    return Object.assign({}, account, updates);
  }

  // --- 4. Tier 2 — Admin Final Verification, Execution & Full History ---

  async function assertAdminSessionAndKeyword(adminKeyword) {
    const session = getActiveSession();
    if (!session || session.role !== 'admin') {
      throw new Error('Access Denied: Active Admin session (role === "admin") required.');
    }
    const expectedKeyword = await getAdminRefundKeyword();
    if (!adminKeyword || String(adminKeyword).trim() !== expectedKeyword) {
      throw new Error('Invalid Admin Keyword. Action blocked.');
    }
    return session;
  }

  async function getAdminActionQueue() {
    const session = getActiveSession();
    if (!session || session.role !== 'admin') {
      throw new Error('Access Denied: Active Admin session (role === "admin") required.');
    }

    const [tickets, accounts] = await Promise.all([
      rtdbGet('vega_payment_tickets').catch(() => ({})),
      rtdbGet('vega_payout_accounts').catch(() => ({}))
    ]);

    const forwardedTickets = Object.values(tickets || {}).filter(
      t => t && t.status === 'FORWARDED_TO_ADMIN'
    );
    const forwardedAccounts = Object.values(accounts || {}).filter(
      a => a && a.status === 'FORWARDED_TO_ADMIN'
    );

    return {
      tickets: forwardedTickets,
      payoutAccounts: forwardedAccounts
    };
  }

  async function adminCompleteRefund({ ticketId, orderId, adminKeyword, adminNotes }) {
    const session = await assertAdminSessionAndKeyword(adminKeyword);
    if (!ticketId || !orderId) {
      throw new Error('ticketId and orderId are required.');
    }

    const [ticket, payment] = await Promise.all([
      rtdbGet(`vega_payment_tickets/${ticketId}`),
      rtdbGet(`vega_payments/${orderId}`)
    ]);

    if (!ticket) throw new Error(`Ticket ${ticketId} not found.`);
    if (ticket.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error('Blocked: Ticket must be reviewed and FORWARDED_TO_ADMIN by Support first.');
    }

    if (!payment) throw new Error(`Payment ${orderId} not found.`);
    if (payment.status !== 'PAID') {
      throw new Error(`Blocked: Order ${orderId} status is "${payment.status}". Only PAID orders can be refunded.`);
    }

    const now = Date.now();
    await Promise.all([
      rtdbPatch(`vega_payment_tickets/${ticketId}`, {
        status: 'COMPLETED_BY_ADMIN',
        adminNotes: adminNotes || '',
        completedByAdminAt: now,
        updatedAt: now
      }),
      rtdbPatch(`vega_payments/${orderId}`, {
        status: 'REFUND_COMPLETED_BY_ADMIN',
        refundTicketId: ticketId,
        adminNotes: adminNotes || '',
        refundedAt: now,
        updatedAt: now
      })
    ]);

    await logAdminHistoryEvent({
      category: 'REFUND',
      orderId,
      ticketId,
      role: 'admin',
      phone: payment.phone || '',
      actorName: payment.customerName || session.name || 'Admin',
      amountInRupees: payment.amountInRupees || ticket.amountInRupees || 0,
      status: 'REFUND_COMPLETED_BY_ADMIN',
      note: adminNotes || `Refund completed by Admin for ${orderId}`
    });

    return {
      ok: true,
      ticketId,
      orderId,
      status: 'REFUND_COMPLETED_BY_ADMIN',
      completedAt: now
    };
  }

  async function adminApproveAccountAndPayout({ ticketId, role, phone, amountInRupees, orderId, adminKeyword, adminNotes }) {
    const session = await assertAdminSessionAndKeyword(adminKeyword);
    const cleanPhone = normalizePhone(phone);
    const accountKey = `${role}_${cleanPhone}`;
    const amount = Number(amountInRupees || 0);

    if (!ticketId || !role || !cleanPhone || amount <= 0) {
      throw new Error('ticketId, role, phone, and positive amountInRupees are required.');
    }

    const [ticket, account, payment] = await Promise.all([
      rtdbGet(`vega_payment_tickets/${ticketId}`),
      rtdbGet(`vega_payout_accounts/${accountKey}`),
      orderId ? rtdbGet(`vega_payments/${orderId}`) : Promise.resolve(null)
    ]);

    if (!ticket || ticket.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error('Blocked: Payout ticket must be FORWARDED_TO_ADMIN by Support first.');
    }
    if (!account || account.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error('Blocked: Beneficiary account must be FORWARDED_TO_ADMIN by Support first.');
    }
    if (orderId) {
      if (!payment || (payment.status !== 'PAID' && payment.status !== 'COD_CONFIRMED')) {
        throw new Error(`Blocked: Linked order ${orderId} must be PAID or COD_CONFIRMED before payout.`);
      }
    }

    const now = Date.now();
    const payoutId = 'PO' + now;
    const payoutLink = account.upiId
      ? `upi://pay?pa=${encodeURIComponent(account.upiId)}&pn=${encodeURIComponent(account.holderName)}&am=${encodeURIComponent(amount)}&cu=INR&tr=${encodeURIComponent(payoutId)}`
      : `bank://transfer?acc=${encodeURIComponent(account.bankAccountNo)}&ifsc=${encodeURIComponent(account.ifscCode)}&name=${encodeURIComponent(account.holderName)}&am=${encodeURIComponent(amount)}&ref=${encodeURIComponent(payoutId)}`;

    const payoutRecord = {
      payoutId,
      ticketId,
      orderId: orderId || '',
      accountKey,
      role,
      phone: cleanPhone,
      holderName: account.holderName,
      payoutMethod: account.payoutMethod,
      upiId: account.upiId || '',
      bankAccountNo: account.bankAccountNo || '',
      ifscCode: account.ifscCode || '',
      bankName: account.bankName || '',
      amountInRupees: amount,
      payoutLink,
      status: 'PAID_BY_ADMIN',
      adminNotes: adminNotes || '',
      paidAt: now,
      createdAt: now
    };

    await Promise.all([
      rtdbPatch(`vega_payout_accounts/${accountKey}`, {
        status: 'ADMIN_VERIFIED',
        verifiedByAdminAt: now,
        updatedAt: now
      }),
      rtdbPut(`vega_payouts/${payoutId}`, payoutRecord),
      rtdbPatch(`vega_payment_tickets/${ticketId}`, {
        status: 'COMPLETED_BY_ADMIN',
        payoutId,
        adminNotes: adminNotes || '',
        completedByAdminAt: now,
        updatedAt: now
      })
    ]);

    await logAdminHistoryEvent({
      category: 'PAYOUT',
      orderId: orderId || '',
      ticketId,
      role,
      phone: cleanPhone,
      actorName: account.holderName || session.name || 'Admin',
      amountInRupees: amount,
      status: 'PAID_BY_ADMIN',
      note: adminNotes || `Payout ${payoutId} (${account.payoutMethod}) approved by Admin`
    });

    return payoutRecord;
  }

  /**
   * ప్రతి ట్రాన్సాక్షన్‌ను అడ్మిన్ హిస్టరీ కోసం యూనిఫైడ్ లిస్ట్‌గా అందిస్తుంది
   */
  async function getAdminTransactionHistory(filters = {}) {
    const session = getActiveSession();
    if (!session || session.role !== 'admin') {
      throw new Error('Access Denied: Active Admin session (role === "admin") required.');
    }

    const [payments, payouts, tickets, auditLogs] = await Promise.all([
      rtdbGet('vega_payments').catch(() => ({})),
      rtdbGet('vega_payouts').catch(() => ({})),
      rtdbGet('vega_payment_tickets').catch(() => ({})),
      rtdbGet('vega_admin_tx_history').catch(() => ({}))
    ]);

    const history = [];

    if (payments) {
      Object.entries(payments).forEach(([orderId, tx]) => {
        if (!tx) return;
        history.push({
          txId: orderId,
          category: tx.status === 'REFUND_COMPLETED_BY_ADMIN' ? 'REFUND' : 'INCOMING_PAYMENT',
          orderId,
          ticketId: tx.refundTicketId || '-',
          role: 'customer',
          phone: tx.phone || '-',
          name: tx.customerName || 'Customer',
          amountInRupees: Number(tx.amountInRupees || 0),
          status: tx.status || 'INITIATED',
          note: tx.adminNotes || tx.method || '',
          timestamp: tx.updatedAt || tx.createdAt || 0
        });
      });
    }

    if (payouts) {
      Object.entries(payouts).forEach(([payoutId, po]) => {
        if (!po) return;
        history.push({
          txId: payoutId,
          category: 'PAYOUT',
          orderId: po.orderId || '-',
          ticketId: po.ticketId || '-',
          role: po.role || 'beneficiary',
          phone: po.phone || '-',
          name: po.holderName || '-',
          amountInRupees: Number(po.amountInRupees || 0),
          status: po.status || 'PAID_BY_ADMIN',
          note: po.adminNotes || `${po.payoutMethod || ''} (${po.upiId || po.bankAccountNo || ''})`,
          timestamp: po.paidAt || po.createdAt || 0
        });
      });
    }

    if (tickets) {
      Object.entries(tickets).forEach(([ticketId, tkt]) => {
        if (!tkt) return;
        history.push({
          txId: ticketId,
          category: 'TICKET',
          orderId: tkt.orderId || '-',
          ticketId,
          role: tkt.targetRole || '-',
          phone: tkt.targetPhone || '-',
          name: tkt.type || 'TICKET',
          amountInRupees: Number(tkt.amountInRupees || 0),
          status: tkt.status || 'OPEN_FOR_SUPPORT',
          note: tkt.adminNotes || tkt.supportNotes || tkt.customerNote || '',
          timestamp: tkt.updatedAt || tkt.createdAt || 0
        });
      });
    }

    if (auditLogs) {
      Object.entries(auditLogs).forEach(([eventId, log]) => {
        if (!log) return;
        history.push({
          txId: eventId,
          category: 'AUDIT_LOG_' + (log.category || 'EVENT'),
          orderId: log.orderId || '-',
          ticketId: log.ticketId || '-',
          role: log.role || '-',
          phone: log.phone || '-',
          name: log.actorName || '-',
          amountInRupees: Number(log.amountInRupees || 0),
          status: log.status || '-',
          note: log.note || '',
          timestamp: log.timestamp || 0
        });
      });
    }

    let results = history;
    if (filters.category && filters.category !== 'ALL') {
      results = results.filter(item => item.category === filters.category);
    }
    if (filters.status && filters.status !== 'ALL') {
      results = results.filter(item => item.status === filters.status);
    }
    if (filters.search) {
      const q = String(filters.search).toLowerCase().trim();
      results = results.filter(item =>
        String(item.txId).toLowerCase().includes(q) ||
        String(item.orderId).toLowerCase().includes(q) ||
        String(item.ticketId).toLowerCase().includes(q) ||
        String(item.phone).toLowerCase().includes(q) ||
        String(item.name).toLowerCase().includes(q) ||
        String(item.note).toLowerCase().includes(q)
      );
    }

    return results.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  /**
   * అడ్మిన్ పోర్టల్‌లో పూర్తి ట్రాన్సాక్షన్ హిస్టరీ టేబుల్‌ను రెండర్ చేస్తుంది
   */
  async function renderAdminTransactionHistory(containerOrId) {
    const container = typeof containerOrId === 'string'
      ? document.getElementById(containerOrId)
      : containerOrId;
    if (!container) throw new Error('Admin history container not found.');

    container.innerHTML = `<div style="padding:16px;font-family:system-ui,sans-serif;color:#475569;">Loading VEGA DROP Admin Transaction History...</div>`;

    let allItems = [];
    try {
      allItems = await getAdminTransactionHistory();
    } catch (err) {
      container.innerHTML = `<div style="padding:16px;color:#dc2626;font-family:system-ui,sans-serif;">${escapeHtml(err.message)}</div>`;
      return [];
    }

    const renderRows = (items) => {
      if (!items.length) {
        return `<tr><td colspan="8" style="padding:16px;text-align:center;color:#64748b;">No transactions found.</td></tr>`;
      }
      return items.map(item => {
        const dt = item.timestamp ? new Date(item.timestamp).toLocaleString('en-IN') : '-';
        return `
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:10px;font-size:12px;color:#334155;">${escapeHtml(dt)}</td>
            <td style="padding:10px;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(item.txId)}</td>
            <td style="padding:10px;font-size:12px;">${escapeHtml(item.category)}</td>
            <td style="padding:10px;font-size:12px;">${escapeHtml(item.orderId)}</td>
            <td style="padding:10px;font-size:12px;">${escapeHtml(item.role)} (${escapeHtml(item.phone)})</td>
            <td style="padding:10px;font-size:13px;font-weight:700;color:#16a34a;">₹${escapeHtml(item.amountInRupees)}</td>
            <td style="padding:10px;font-size:12px;"><span style="background:#f1f5f9;padding:3px 8px;border-radius:6px;font-weight:600;">${escapeHtml(item.status)}</span></td>
            <td style="padding:10px;font-size:12px;color:#475569;">${escapeHtml(item.note)}</td>
          </tr>
        `;
      }).join('');
    };

    container.innerHTML = `
      <div style="font-family:system-ui,-apple-system,sans-serif;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h3 style="margin:0;font-size:16px;color:#0f172a;">${COMPANY_NAME} — Complete Admin Transaction History (${allItems.length})</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select id="vdAdminHistCat" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;">
              <option value="ALL">All Categories</option>
              <option value="INCOMING_PAYMENT">Incoming Payments</option>
              <option value="REFUND">Refunds</option>
              <option value="PAYOUT">Payouts</option>
              <option value="TICKET">Tickets</option>
            </select>
            <input id="vdAdminHistSearch" type="text" placeholder="Search Order ID, Phone, Status..." style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;text-align:left;">
            <thead>
              <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;font-size:12px;color:#475569;">
                <th style="padding:10px;">Date & Time</th>
                <th style="padding:10px;">Tx / Event ID</th>
                <th style="padding:10px;">Category</th>
                <th style="padding:10px;">Order ID</th>
                <th style="padding:10px;">Role & Phone</th>
                <th style="padding:10px;">Amount</th>
                <th style="padding:10px;">Status</th>
                <th style="padding:10px;">Notes</th>
              </tr>
            </thead>
            <tbody id="vdAdminHistBody">
              ${renderRows(allItems)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const catEl = document.getElementById('vdAdminHistCat');
    const searchEl = document.getElementById('vdAdminHistSearch');
    const bodyEl = document.getElementById('vdAdminHistBody');

    const applyFilter = () => {
      const cat = catEl ? catEl.value : 'ALL';
      const q = searchEl ? searchEl.value.toLowerCase().trim() : '';
      const filtered = allItems.filter(item => {
        const matchCat = cat === 'ALL' || item.category === cat;
        const matchQ = !q ||
          String(item.txId).toLowerCase().includes(q) ||
          String(item.orderId).toLowerCase().includes(q) ||
          String(item.phone).toLowerCase().includes(q) ||
          String(item.status).toLowerCase().includes(q) ||
          String(item.note).toLowerCase().includes(q);
        return matchCat && matchQ;
      });
      if (bodyEl) bodyEl.innerHTML = renderRows(filtered);
    };

    if (catEl) catEl.addEventListener('change', applyFilter);
    if (searchEl) searchEl.addEventListener('input', applyFilter);

    return allItems;
  }

  const VegaPayments = {
    COMPANY_NAME,
    RAZORPAY_ME_BASE,
    RTDB_BASE,
    createCustomerPayment,
    updateCustomerPaymentStatus,
    renderAutoPaymentBox,
    saveBeneficiaryAccount,
    raisePaymentTicket,
    getSupportQueue,
    supportReviewAndForward,
    supportVerifyAccountAndForward,
    getAdminActionQueue,
    adminCompleteRefund,
    adminApproveAccountAndPayout,
    getAdminTransactionHistory,
    renderAdminTransactionHistory
  };

  global.VegaPayments = VegaPayments;
})(typeof window !== 'undefined' ? window : globalThis);
