<!DOCTYPE html>
<html lang="te">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Vega Drop - Wallet & Payment Settings</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 16px; color: #1e293b; }
    .card { max-width: 780px; margin: 0 auto 16px; background: #fff; padding: 18px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
    h2, h3 { margin-top: 0; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 12px; }
    input, select { width: 100%; box-sizing: border-box; padding: 9px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; }
    label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 4px; color: #475569; }
    button { padding: 9px 14px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px; }
    .btn-blue { background: #2563eb; color: #fff; }
    .btn-green { background: #16a34a; color: #fff; }
    .btn-red { background: #dc2626; color: #fff; }
    .btn-gray { background: #e2e8f0; color: #0f172a; }
    .balance-box { background: #eff6ff; border: 1px solid #bfdbfe; padding: 14px; border-radius: 8px; margin-bottom: 14px; }
    .balance-amount { font-size: 24px; font-weight: 700; color: #1d4ed8; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px; text-align: left; }
    .badge { padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .credit { background: #dcfce7; color: #166534; }
    .debit, .deduction { background: #fee2e2; color: #991b1b; }
    .muted { font-size: 12px; color: #64748b; }
  </style>
</head>
<body>

  <!-- Role Switcher (మీ యాప్‌లో లాగిన్ యూజర్ రోల్ బట్టి ఆటోమేటిక్‌గా సెట్ చేయండి) -->
  <div class="card">
    <div class="row">
      <div style="flex:1; min-width:200px;">
        <label for="roleSelect">యాప్ రోల్ (Demo Switcher)</label>
        <select id="roleSelect" onchange="switchRole()">
          <option value="customer">Customer App</option>
          <option value="rider">Rider App</option>
          <option value="restaurant">Restaurant App</option>
          <option value="admin">Admin App (Full Control)</option>
          <option value="support">Support App (Read-Only)</option>
        </select>
      </div>
      <div style="flex:1; min-width:200px;">
        <label for="targetUserSelect">టార్గెట్ వాలెట్ / యూజర్</label>
        <select id="targetUserSelect" onchange="renderAll()">
          <option value="CUST_101">Customer - Ravi (CUST_101)</option>
          <option value="RIDER_201">Rider - Kiran (RIDER_201)</option>
          <option value="REST_301">Restaurant - Abhi Kitchen (REST_301)</option>
        </select>
      </div>
    </div>
    <div id="roleNote" class="muted"></div>
  </div>

  <!-- Wallet Balance & UPI / Account Transfer -->
  <div class="card">
    <div class="balance-box">
      <div class="muted">ప్రస్తుత వాలెట్ బ్యాలెన్స్ (<span id="activeUserLabel"></span>)</div>
      <div class="balance-amount" id="walletBalance">₹0.00</div>
    </div>

    <!-- User / Rider / Restaurant: Add Money via UPI & Withdraw to Account -->
    <div id="userPaymentControls">
      <h3>UPI (PhonePe / GPay) & Wallet ↔ Account</h3>
      <div class="grid">
        <div>
          <label for="txnAmount">అమౌంట్ (₹)</label>
          <input type="number" id="txnAmount" min="1" placeholder="ఉదా: 250" />
        </div>
        <div>
          <label for="accountRef">బ్యాంక్ అకౌంట్ / UPI ID (Withdraw కోసం)</label>
          <input type="text" id="accountRef" placeholder="ఉదా: kiran@okaxis లేదా A/C 1234" />
        </div>
        <div>
          <label for="utrInput">UPI UTR / Ref No (పే చేసిన తర్వాత)</label>
          <input type="text" id="utrInput" placeholder="ఉదా: 635198234112" />
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn-blue" onclick="openUpiIntent()">Pay via UPI / PhonePe / GPay</button>
        <button type="button" class="btn-green" onclick="confirmUpiAddMoney()">UTR తో వాలెట్‌లో వేయండి</button>
        <button type="button" class="btn-gray" onclick="requestWalletToAccount()">Wallet → Account విత్‌డ్రా రిక్వెస్ట్</button>
      </div>
      <div id="upiLinkBox" class="muted"></div>
    </div>

    <!-- Admin Only: Payment Settings + Add / Deduct / Withdraw Approval -->
    <div id="adminPaymentControls" style="display:none; margin-top:16px; border-top:1px solid #e2e8f0; padding-top:14px;">
      <h3>Admin Master Payment & Wallet Control</h3>
      <div class="grid">
        <div>
          <label for="masterUpiId">మాస్టర్ UPI ID (PhonePe / GPay / UPI)</label>
          <input type="text" id="masterUpiId" value="vegadrop@okaxis" />
        </div>
        <div>
          <label for="adminActionType">అడ్మిన్ యాక్షన్</label>
          <select id="adminActionType">
            <option value="CREDIT">అమౌంట్ వేయడం (Add / Bonus / Refund)</option>
            <option value="DEDUCTION">డిడక్షన్ (Penalty / Cash Adjustment)</option>
            <option value="DEBIT">అమౌంట్ తీయడం (Debit / Payout)</option>
          </select>
        </div>
        <div>
          <label for="adminAmount">అమౌంట్ (₹)</label>
          <input type="number" id="adminAmount" min="1" placeholder="ఉదా: 100" />
        </div>
        <div>
          <label for="adminReason">కారణం (Reason - తప్పనిసరి)</label>
          <input type="text" id="adminReason" placeholder="ఉదా: డెలివరీ బోనస్ లేదా క్యాష్ డిడక్షన్" />
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn-green" onclick="applyAdminWalletAction()">అడ్మిన్ యాక్షన్ అమలు చేయండి</button>
      </div>
    </div>
  </div>

  <!-- Ledger / Transaction History -->
  <div class="card">
    <h3>ట్రాన్సాక్షన్ లెడ్జర్ (Audit Log)</h3>
    <table>
      <thead>
        <tr>
          <th>సమయం</th>
          <th>టైప్</th>
          <th>అమౌంట్</th>
          <th>వివరాలు / కారణం</th>
          <th>స్టేటస్</th>
        </tr>
      </thead>
      <tbody id="ledgerBody"></tbody>
    </table>
  </div>

  <script>
    // Demo State (మీ Google Apps Script / Backend తో సులభంగా కనెక్ట్ చేయవచ్చు)
    const state = {
      wallets: {
        CUST_101: 500,
        RIDER_201: 1200,
        REST_301: 3500
      },
      ledger: {
        CUST_101: [{ time: "Today", type: "CREDIT", amount: 500, note: "Initial Wallet Top-up", status: "VERIFIED" }],
        RIDER_201: [{ time: "Today", type: "CREDIT", amount: 1200, note: "Delivery Earnings", status: "VERIFIED" }],
        REST_301: [{ time: "Today", type: "CREDIT", amount: 3500, note: "Order Settlements", status: "VERIFIED" }]
      }
    };

    function getRole() { return document.getElementById("roleSelect").value; }
    function getUser() { return document.getElementById("targetUserSelect").value; }

    function switchRole() {
      const role = getRole();
      const isAdmin = role === "admin";
      const isSupport = role === "support";

      document.getElementById("adminPaymentControls").style.display = isAdmin ? "block" : "none";
      document.getElementById("userPaymentControls").style.display = isSupport ? "none" : "block";

      const notes = {
        customer: "కస్టమర్ వ్యూ: UPI (PhonePe/GPay) ద్వారా వాలెట్ టాప్-అప్ మరియు Wallet → Account విత్‌డ్రా రిక్వెస్ట్.",
        rider: "రైడర్ వ్యూ: ఎర్నింగ్స్ / వాలెట్ బ్యాలెన్స్, డిడక్షన్ వివరాలు మరియు Wallet → Account విత్‌డ్రా.",
        restaurant: "రెస్టారెంట్ వ్యూ: సెటిల్‌మెంట్ బ్యాలెన్స్, కమిషన్/డిడక్షన్ మరియు బ్యాంక్/UPI విత్‌డ్రా.",
        admin: "అడ్మిన్ వ్యూ: మాస్టర్ UPI సెట్టింగ్, ఏ వాలెట్‌లోనైనా Credit / Deduction / Debit చేసే పూర్తి అధికారం.",
        support: "సపోర్ట్ వ్యూ: Read-Only యాక్సెస్ మాత్రమే (అమౌంట్ మార్చే లేదా డిడక్షన్ చేసే పర్మిషన్ లేదు)."
      };
      document.getElementById("roleNote").textContent = notes[role];
      renderAll();
    }

    function openUpiIntent() {
      const upiId = document.getElementById("masterUpiId").value.trim() || "vegadrop@okaxis";
      const amt = Number(document.getElementById("txnAmount").value);
      const user = getUser();
      if (!amt || amt <= 0) {
        alert("దయచేసి సరైన అమౌంట్ ఎంటర్ చేయండి.");
        return;
      }
      const note = encodeURIComponent(`${user} Wallet Topup`);
      const payee = encodeURIComponent("VEGA DROP");
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${payee}&am=${amt}&cu=INR&tn=${note}`;

      document.getElementById("upiLinkBox").innerHTML =
        `UPI Link సిద్ధమైంది: <a href="${upiUrl}">PhonePe / GPay / UPI యాప్ ఓపెన్ చేయండి</a> (మొబైల్‌లో పే చేసిన తర్వాత UTR నంబర్ ఎంటర్ చేసి కన్ఫర్మ్ చేయండి).`;

      // మొబైల్ బ్రౌజర్ అయితే నేరుగా UPI intent ట్రిగ్గర్ అవుతుంది
      window.location.href = upiUrl;
    }

    function addLedgerEntry(user, type, amount, note, status) {
      const time = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      state.ledger[user].unshift({ time, type, amount, note, status });
    }

    function confirmUpiAddMoney() {
      const user = getUser();
      const amt = Number(document.getElementById("txnAmount").value);
      const utr = document.getElementById("utrInput").value.trim();
      if (!amt || amt <= 0) return alert("సరైన అమౌంట్ ఎంటర్ చేయండి.");
      if (!utr) return alert("పేమెంట్ నిర్ధారణ కోసం UTR / Reference Number ఎంటర్ చేయండి.");

      state.wallets[user] += amt;
      addLedgerEntry(user, "CREDIT", amt, `UPI Top-up (UTR: ${utr})`, "PENDING_VERIFY");
      document.getElementById("txnAmount").value = "";
      document.getElementById("utrInput").value = "";
      renderAll();
    }

    function requestWalletToAccount() {
      const user = getUser();
      const amt = Number(document.getElementById("txnAmount").value);
      const acc = document.getElementById("accountRef").value.trim();
      if (!amt || amt <= 0) return alert("విత్‌డ్రా అమౌంట్ ఎంటర్ చేయండి.");
      if (!acc) return alert("మీ UPI ID లేదా బ్యాంక్ అకౌంట్ వివరాలు ఎంటర్ చేయండి.");
      if (amt > state.wallets[user]) return alert("వాలెట్‌లో సరిపడా బ్యాలెన్స్ లేదు.");

      state.wallets[user] -= amt;
      addLedgerEntry(user, "DEBIT", amt, `Wallet → Account (${acc})`, "WITHDRAW_PENDING");
      document.getElementById("txnAmount").value = "";
      renderAll();
    }

    function applyAdminWalletAction() {
      if (getRole() !== "admin") return alert("ఈ చర్యకు అడ్మిన్ పర్మిషన్ అవసరం.");
      const user = getUser();
      const actionType = document.getElementById("adminActionType").value;
      const amt = Number(document.getElementById("adminAmount").value);
      const reason = document.getElementById("adminReason").value.trim();

      if (!amt || amt <= 0) return alert("సరైన అమౌంట్ ఎంటర్ చేయండి.");
      if (!reason) return alert("డిడక్షన్ లేదా మార్పుకు కారణం తప్పనిసరిగా రాయండి.");

      if (actionType === "CREDIT") {
        state.wallets[user] += amt;
        addLedgerEntry(user, "CREDIT", amt, `Admin Add: ${reason}`, "ADMIN_APPROVED");
      } else {
        if (amt > state.wallets[user]) {
          return alert("వాలెట్ బ్యాలెన్స్ కంటే ఎక్కువ అమౌంట్ తీయలేరు / డిడక్ట్ చేయలేరు.");
        }
        state.wallets[user] -= amt;
        addLedgerEntry(user, actionType, amt, `Admin ${actionType}: ${reason}`, "ADMIN_APPROVED");
      }

      document.getElementById("adminAmount").value = "";
      document.getElementById("adminReason").value = "";
      renderAll();
    }

    function renderAll() {
      const user = getUser();
      const bal = state.wallets[user] || 0;
      document.getElementById("activeUserLabel").textContent = user;
      document.getElementById("walletBalance").textContent = `₹${bal.toFixed(2)}`;

      const tbody = document.getElementById("ledgerBody");
      const rows = state.ledger[user] || [];
      tbody.innerHTML = rows.map(r => {
        const cls = r.type === "CREDIT" ? "credit" : (r.type === "DEDUCTION" ? "deduction" : "debit");
        const sign = r.type === "CREDIT" ? "+" : "-";
        return `
          <tr>
            <td>${escapeHtml(r.time)}</td>
            <td><span class="badge ${cls}">${escapeHtml(r.type)}</span></td>
            <td><b>${sign}₹${Number(r.amount).toFixed(2)}</b></td>
            <td>${escapeHtml(r.note)}</td>
            <td>${escapeHtml(r.status)}</td>
          </tr>
        `;
      }).join("");
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, m => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[m]));
    }

    switchRole();
  </script>
</body>
</html>
