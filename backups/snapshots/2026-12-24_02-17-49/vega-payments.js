(function (global) {
  'use strict';

  const COMPANY_NAME = 'VEGA DROP';
  const RAZORPAY_ME_BASE = 'https://razorpay.me/@vegadrop';
  const RTDB_BASE = 'https://vega-drop-e5448-default-rtdb.firebaseio.com';
  const DEFAULT_ADMIN_KEYWORD = 'VEGAADMIN';

  let _activeSession = null;

  function setSession(session) {
    _activeSession = session && typeof session === 'object' ? { ...session } : null;
    try {
      if (typeof localStorage !== 'undefined') {
        if (_activeSession) {
          localStorage.setItem('vega_session', JSON.stringify(_activeSession));
        } else {
          localStorage.removeItem('vega_session');
        }
      }
    } catch (_) {}
    return _activeSession;
  }

  function getSession() {
    if (_activeSession && _activeSession.role) return _activeSession;
    if (global.VegaSession && global.VegaSession.role) return global.VegaSession;
    if (global.currentUser && global.currentUser.role) return global.currentUser;
    if (global.vegaUser && global.vegaUser.role) return global.vegaUser;
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('vega_session') || localStorage.getItem('vega_user');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.role) return parsed;
        }
        const roleOnly = localStorage.getItem('vega_role');
        if (roleOnly) return { role: roleOnly };
      }
    } catch (_) {}
    return null;
  }

  function requireRole(expectedRole, explicitRole) {
    const session = getSession();
    const role = (explicitRole || (session && session.role) || '').toLowerCase();
    if (role !== expectedRole.toLowerCase()) {
      throw new Error(`Unauthorized: Active session with role '${expectedRole}' is required.`);
    }
    return role;
  }

  async function rtdbRequest(path, method = 'GET', body = null) {
    const cleanPath = String(path).replace(/^\/+|\/+$/g, '');
    const url = `${RTDB_BASE}/${cleanPath}.json`;
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body !== null && method !== 'GET') {
      options.body = JSON.stringify(body);
    }
    const res = await fetch(url, options);
    if (!res.ok) {
      throw new Error(`Firebase RTDB error (${res.status}) on ${cleanPath}`);
    }
    return res.json();
  }

  async function getPartnerApiConfig() {
    try {
      const data = await rtdbRequest('vega_partner_apis', 'GET');
      return data && typeof data === 'object' ? data : {};
    } catch (_) {
      return {};
    }
  }

  function generateOrderId() {
    return `VD${Date.now()}`;
  }

  function generateTicketId() {
    return `VDTKT${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
  }

  function generatePayoutId() {
    return `VDPAY${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
  }

  function buildPayableLink({ amountInRupees, orderId, merchantUpiId }) {
    const amount = Number(amountInRupees);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid amountInRupees');
    }
    const amtStr = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    if (merchantUpiId && String(merchantUpiId).trim()) {
      const upi = encodeURIComponent(String(merchantUpiId).trim());
      const pn = encodeURIComponent(COMPANY_NAME);
      const tr = encodeURIComponent(orderId);
      return `upi://pay?pa=${upi}&pn=${pn}&am=${encodeURIComponent(amtStr)}&cu=INR&tr=${tr}`;
    }
    return `${RAZORPAY_ME_BASE}/${amtStr}`;
  }

  function buildQrCodeUrl(paymentUrl) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(paymentUrl)}`;
  }

  async function logIncomingPayment({
    orderId,
    amountInRupees,
    status = 'INITIATED',
    phone = '',
    customerName = '',
    paymentUrl = '',
    paymentMethod = 'ONLINE',
  }) {
    const allowed = ['INITIATED', 'PAID', 'COD_CONFIRMED'];
    if (!allowed.includes(status)) {
      throw new Error(`Invalid incoming payment status: ${status}`);
    }
    const id = orderId || generateOrderId();
    const existing = await rtdbRequest(`vega_payments/${id}`, 'GET');
    const now = Date.now();
    const payload = {
      ...(existing || {}),
      orderId: id,
      company: COMPANY_NAME,
      amountInRupees: Number(amountInRupees),
      phone: phone || (existing && existing.phone) || '',
      customerName: customerName || (existing && existing.customerName) || '',
      paymentUrl: paymentUrl || (existing && existing.paymentUrl) || '',
      paymentMethod: paymentMethod || (existing && existing.paymentMethod) || 'ONLINE',
      status,
      updatedAt: now,
    };
    if (!existing) {
      payload.createdAt = now;
    }
    if (status === 'PAID') {
      payload.paidAt = now;
    } else if (status === 'COD_CONFIRMED') {
      payload.codConfirmedAt = now;
    }
    await rtdbRequest(`vega_payments/${id}`, 'PUT', payload);
    return payload;
  }

  async function renderAutoPaymentBox(containerOrId, options = {}) {
    const {
      amountInRupees,
      orderId: providedOrderId,
      phone = '',
      customerName = '',
      onComplete,
    } = options;

    const container =
      typeof containerOrId === 'string'
        ? document.getElementById(containerOrId)
        : containerOrId;

    if (!container) {
      throw new Error('Payment container element not found.');
    }

    const orderId = providedOrderId || generateOrderId();
    const partnerConfig = await getPartnerApiConfig();
    const merchantUpiId = partnerConfig.merchantUpiId || '';
    const razorpayKeyId = partnerConfig.razorpayKeyId || '';

    const paymentUrl = buildPayableLink({ amountInRupees, orderId, merchantUpiId });
    const qrCodeUrl = buildQrCodeUrl(paymentUrl);

    await logIncomingPayment({
      orderId,
      amountInRupees,
      status: 'INITIATED',
      phone,
      customerName,
      paymentUrl,
      paymentMethod: merchantUpiId ? 'UPI' : 'RAZORPAY_ME',
    });

    container.innerHTML = `
      <div class="vega-payment-card" style="max-width:360px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;font-family:system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,0.06);">
        <div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#0f172a;text-transform:uppercase;">${COMPANY_NAME}</div>
        <div style="font-size:26px;font-weight:800;color:#16a34a;margin:6px 0;">₹${Number(amountInRupees).toFixed(2)}</div>
        <div style="font-size:12px;color:#64748b;margin-bottom:14px;">Order ID: <strong>${orderId}</strong></div>
        <div style="background:#f8fafc;padding:12px;border-radius:10px;display:inline-block;margin-bottom:14px;">
          <img src="${qrCodeUrl}" alt="VEGA DROP Payment QR" width="240" height="240" style="display:block;border-radius:6px;" />
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <a href="${paymentUrl}" target="_blank" rel="noopener noreferrer" data-vega-pay-now="true" style="display:block;padding:12px 16px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">Pay Now</a>
          <button type="button" data-vega-confirm-pay="true" style="padding:12px 16px;background:#16a34a;color:#ffffff;border:none;border-radius:8px;font-weight:600;font-size:14px;cursor:pointer;">Confirm Payment</button>
        </div>
        <div data-vega-pay-status="true" style="margin-top:10px;font-size:12px;color:#475569;">Collection-only checkout${razorpayKeyId ? ' • Verified' : ''}</div>
      </div>
    `;

    const confirmBtn = container.querySelector('[data-vega-confirm-pay="true"]');
    const statusEl = container.querySelector('[data-vega-pay-status="true"]');

    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Confirming...';
        try {
          const record = await logIncomingPayment({
            orderId,
            amountInRupees,
            status: 'PAID',
            phone,
            customerName,
            paymentUrl,
            paymentMethod: merchantUpiId ? 'UPI' : 'RAZORPAY_ME',
          });
          if (statusEl) {
            statusEl.textContent = `Payment confirmed (${orderId})`;
            statusEl.style.color = '#16a34a';
          }
          confirmBtn.textContent = 'Payment Confirmed';
          if (typeof onComplete === 'function') {
            onComplete(record);
          }
        } catch (err) {
          confirmBtn.disabled = false;
          confirmBtn.textContent = 'Confirm Payment';
          if (statusEl) {
            statusEl.textContent = err.message || 'Failed to confirm payment';
            statusEl.style.color = '#dc2626';
          }
        }
      });
    }

    return { orderId, paymentUrl, qrCodeUrl };
  }

  async function saveBeneficiaryAccount({
    role,
    phone,
    holderName,
    payoutMethod,
    upiId = '',
    bankAccountNo = '',
    ifscCode = '',
    bankName = '',
  }) {
    const normalizedRole = String(role || '').toLowerCase().trim();
    if (!['staff', 'rider', 'shop'].includes(normalizedRole)) {
      throw new Error("Beneficiary role must be 'staff', 'rider', or 'shop'.");
    }
    const cleanPhone = String(phone || '').trim();
    if (!cleanPhone) {
      throw new Error('Phone number is required.');
    }
    const method = String(payoutMethod || (upiId ? 'UPI' : 'BANK')).toUpperCase();
    if (method === 'UPI' && !String(upiId).trim()) {
      throw new Error('UPI ID is required for UPI payout method.');
    }
    if (method === 'BANK' && (!String(bankAccountNo).trim() || !String(ifscCode).trim())) {
      throw new Error('Bank account number and IFSC code are required for BANK payout method.');
    }

    const accountKey = `${normalizedRole}_${cleanPhone}`;
    const record = {
      accountKey,
      role: normalizedRole,
      phone: cleanPhone,
      holderName: String(holderName || '').trim(),
      payoutMethod: method,
      upiId: String(upiId || '').trim(),
      bankAccountNo: String(bankAccountNo || '').trim(),
      ifscCode: String(ifscCode || '').trim().toUpperCase(),
      bankName: String(bankName || '').trim(),
      status: 'PENDING_SUPPORT_REVIEW',
      submittedAt: Date.now(),
    };

    await rtdbRequest(`vega_payout_accounts/${accountKey}`, 'PUT', record);
    return record;
  }

  async function raisePaymentTicket({
    type,
    orderId = '',
    targetRole = '',
    targetPhone = '',
    amountInRupees = 0,
    customerNote = '',
  }) {
    const ticketId = generateTicketId();
    const ticket = {
      ticketId,
      type: String(type || 'COMPLAINT').toUpperCase(),
      orderId: String(orderId || '').trim(),
      targetRole: String(targetRole || '').toLowerCase().trim(),
      targetPhone: String(targetPhone || '').trim(),
      amountInRupees: Number(amountInRupees) || 0,
      customerNote: String(customerNote || '').trim(),
      status: 'OPEN_FOR_SUPPORT',
      createdAt: Date.now(),
    };

    await rtdbRequest(`vega_payment_tickets/${ticketId}`, 'PUT', ticket);
    return ticket;
  }

  async function getSupportQueue(options = {}) {
    requireRole('support', options.sessionRole);
    const [payments, payoutAccounts, paymentTickets] = await Promise.all([
      rtdbRequest('vega_payments', 'GET'),
      rtdbRequest('vega_payout_accounts', 'GET'),
      rtdbRequest('vega_payment_tickets', 'GET'),
    ]);
    return {
      payments: payments || {},
      payoutAccounts: payoutAccounts || {},
      paymentTickets: paymentTickets || {},
    };
  }

  async function supportReviewAndForward({
    ticketId,
    issueCategory = '',
    supportNotes = '',
    verifiedOk = false,
    sessionRole,
  }) {
    requireRole('support', sessionRole);
    if (!ticketId) throw new Error('ticketId is required.');

    const ticket = await rtdbRequest(`vega_payment_tickets/${ticketId}`, 'GET');
    if (!ticket) {
      throw new Error(`Ticket ${ticketId} not found.`);
    }

    const updated = {
      ...ticket,
      issueCategory: String(issueCategory || '').trim(),
      supportNotes: String(supportNotes || '').trim(),
      verifiedOk: Boolean(verifiedOk),
      status: 'FORWARDED_TO_ADMIN',
      forwardedBySupportAt: Date.now(),
    };

    await rtdbRequest(`vega_payment_tickets/${ticketId}`, 'PUT', updated);
    return updated;
  }

  async function supportVerifyAccountAndForward({
    role,
    phone,
    supportNotes = '',
    sessionRole,
  }) {
    requireRole('support', sessionRole);
    const accountKey = `${String(role || '').toLowerCase().trim()}_${String(phone || '').trim()}`;
    const account = await rtdbRequest(`vega_payout_accounts/${accountKey}`, 'GET');
    if (!account) {
      throw new Error(`Beneficiary account ${accountKey} not found.`);
    }

    const updated = {
      ...account,
      supportNotes: String(supportNotes || '').trim(),
      status: 'FORWARDED_TO_ADMIN',
      forwardedBySupportAt: Date.now(),
    };

    await rtdbRequest(`vega_payout_accounts/${accountKey}`, 'PUT', updated);
    return updated;
  }

  async function getAdminActionQueue(options = {}) {
    requireRole('admin', options.sessionRole);
    const [payoutAccounts, paymentTickets] = await Promise.all([
      rtdbRequest('vega_payout_accounts', 'GET'),
      rtdbRequest('vega_payment_tickets', 'GET'),
    ]);

    const forwardedAccounts = {};
    Object.entries(payoutAccounts || {}).forEach(([k, v]) => {
      if (v && v.status === 'FORWARDED_TO_ADMIN') {
        forwardedAccounts[k] = v;
      }
    });

    const forwardedTickets = {};
    Object.entries(paymentTickets || {}).forEach(([k, v]) => {
      if (v && v.status === 'FORWARDED_TO_ADMIN') {
        forwardedTickets[k] = v;
      }
    });

    return {
      payoutAccounts: forwardedAccounts,
      paymentTickets: forwardedTickets,
    };
  }

  async function verifyAdminKeyword(adminKeyword) {
    let expected = DEFAULT_ADMIN_KEYWORD;
    try {
      const stored = await rtdbRequest('vega_platform_settings/adminRefundKeyword', 'GET');
      if (stored && typeof stored === 'string' && stored.trim()) {
        expected = stored.trim();
      }
    } catch (_) {}

    if (String(adminKeyword || '').trim() !== expected) {
      throw new Error('Invalid adminKeyword.');
    }
    return true;
  }

  async function adminCompleteRefund({
    ticketId,
    orderId,
    adminKeyword,
    adminNotes = '',
    sessionRole,
  }) {
    requireRole('admin', sessionRole);
    await verifyAdminKeyword(adminKeyword);

    if (!ticketId || !orderId) {
      throw new Error('ticketId and orderId are required.');
    }

    const [ticket, payment] = await Promise.all([
      rtdbRequest(`vega_payment_tickets/${ticketId}`, 'GET'),
      rtdbRequest(`vega_payments/${orderId}`, 'GET'),
    ]);

    if (!ticket) {
      throw new Error(`Ticket ${ticketId} not found.`);
    }
    if (ticket.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error("Refund blocked: Ticket must be 'FORWARDED_TO_ADMIN' by Support first.");
    }
    if (!payment) {
      throw new Error(`Payment ${orderId} not found.`);
    }
    if (payment.status !== 'PAID') {
      throw new Error("Refund blocked: Incoming payment must have status 'PAID'.");
    }

    const now = Date.now();
    const updatedTicket = {
      ...ticket,
      adminNotes: String(adminNotes || '').trim(),
      status: 'COMPLETED_BY_ADMIN',
      completedByAdminAt: now,
    };
    const updatedPayment = {
      ...payment,
      status: 'REFUND_COMPLETED_BY_ADMIN',
      refundTicketId: ticketId,
      refundedByAdminAt: now,
      adminNotes: String(adminNotes || '').trim(),
    };

    await Promise.all([
      rtdbRequest(`vega_payment_tickets/${ticketId}`, 'PUT', updatedTicket),
      rtdbRequest(`vega_payments/${orderId}`, 'PUT', updatedPayment),
    ]);

    return { ticket: updatedTicket, payment: updatedPayment };
  }

  function buildPayoutLink(account, amountInRupees, payoutId) {
    const amount = Number(amountInRupees);
    const amtStr = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    if (account.payoutMethod === 'UPI' || account.upiId) {
      return `upi://pay?pa=${encodeURIComponent(account.upiId)}&pn=${encodeURIComponent(account.holderName || COMPANY_NAME)}&am=${encodeURIComponent(amtStr)}&cu=INR&tr=${encodeURIComponent(payoutId)}`;
    }
    return `bank://transfer?acc=${encodeURIComponent(account.bankAccountNo || '')}&ifsc=${encodeURIComponent(account.ifscCode || '')}&name=${encodeURIComponent(account.holderName || '')}&am=${encodeURIComponent(amtStr)}&tr=${encodeURIComponent(payoutId)}`;
  }

  async function adminApproveAccountAndPayout({
    ticketId,
    role,
    phone,
    amountInRupees,
    orderId = '',
    adminKeyword,
    adminNotes = '',
    sessionRole,
  }) {
    requireRole('admin', sessionRole);
    await verifyAdminKeyword(adminKeyword);

    const accountKey = `${String(role || '').toLowerCase().trim()}_${String(phone || '').trim()}`;
    const [account, ticket] = await Promise.all([
      rtdbRequest(`vega_payout_accounts/${accountKey}`, 'GET'),
      rtdbRequest(`vega_payment_tickets/${ticketId}`, 'GET'),
    ]);

    if (!account) {
      throw new Error(`Beneficiary account ${accountKey} not found.`);
    }
    if (account.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error("Payout blocked: Beneficiary account must be 'FORWARDED_TO_ADMIN' by Support first.");
    }
    if (!ticket) {
      throw new Error(`Ticket ${ticketId} not found.`);
    }
    if (ticket.status !== 'FORWARDED_TO_ADMIN') {
      throw new Error("Payout blocked: Ticket must be 'FORWARDED_TO_ADMIN' by Support first.");
    }

    if (orderId && String(orderId).trim()) {
      const payment = await rtdbRequest(`vega_payments/${String(orderId).trim()}`, 'GET');
      if (!payment || !['PAID', 'COD_CONFIRMED'].includes(payment.status)) {
        throw new Error("Payout blocked: Linked order payment must be 'PAID' or 'COD_CONFIRMED'.");
      }
    }

    const payoutAmount = Number(amountInRupees);
    if (!Number.isFinite(payoutAmount) || payoutAmount <= 0) {
      throw new Error('Invalid amountInRupees for payout.');
    }

    const now = Date.now();
    const payoutId = generatePayoutId();
    const payoutLink = buildPayoutLink(account, payoutAmount, payoutId);

    const updatedAccount = {
      ...account,
      status: 'ADMIN_VERIFIED',
      adminVerifiedAt: now,
      adminNotes: String(adminNotes || '').trim(),
    };

    const payoutRecord = {
      payoutId,
      ticketId,
      accountKey,
      role: account.role,
      phone: account.phone,
      holderName: account.holderName,
      payoutMethod: account.payoutMethod,
      amountInRupees: payoutAmount,
      orderId: String(orderId || '').trim(),
      payoutLink,
      adminNotes: String(adminNotes || '').trim(),
      status: 'COMPLETED_BY_ADMIN',
      createdAt: now,
    };

    const updatedTicket = {
      ...ticket,
      status: 'COMPLETED_BY_ADMIN',
      payoutId,
      payoutLink,
      adminNotes: String(adminNotes || '').trim(),
      completedByAdminAt: now,
    };

    await Promise.all([
      rtdbRequest(`vega_payout_accounts/${accountKey}`, 'PUT', updatedAccount),
      rtdbRequest(`vega_payouts/${payoutId}`, 'PUT', payoutRecord),
      rtdbRequest(`vega_payment_tickets/${ticketId}`, 'PUT', updatedTicket),
    ]);

    return {
      account: updatedAccount,
      payout: payoutRecord,
      ticket: updatedTicket,
    };
  }

  const VegaPayments = {
    COMPANY_NAME,
    RAZORPAY_ME_BASE,
    RTDB_BASE,
    setSession,
    getSession,
    generateOrderId,
    buildPayableLink,
    buildQrCodeUrl,
    logIncomingPayment,
    renderAutoPaymentBox,
    saveBeneficiaryAccount,
    raisePaymentTicket,
    getSupportQueue,
    supportReviewAndForward,
    supportVerifyAccountAndForward,
    getAdminActionQueue,
    adminCompleteRefund,
    adminApproveAccountAndPayout,
  };

  global.VegaPayments = VegaPayments;
})(typeof window !== 'undefined' ? window : globalThis);
