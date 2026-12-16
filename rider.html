<!DOCTYPE html>
<html lang="te">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Rider Portal</title>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js"></script>
  <script src="vega-core.js?v=4"></script>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --card2: #26334d;
      --primary: #14b8a6;
      --primary-dark: #0d9488;
      --accent: #38bdf8;
      --warn: #f59e0b;
      --danger: #ef4444;
      --text: #f8fafc;
      --muted: #94a3b8;
      --border: rgba(255,255,255,0.12);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body { background: linear-gradient(180deg, #0b132b 0%, #172554 100%); color: var(--text); min-height: 100vh; padding-bottom: 84px; }
    .hidden { display: none !important; }

    #splash {
      position: fixed; inset: 0; z-index: 9999;
      background: linear-gradient(180deg, #0b132b 0%, #1e3a8a 100%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; padding: 24px; transition: opacity 0.35s ease;
    }
    .splash-logo {
      width: 86px; height: 86px; border-radius: 22px; background: #0b132b;
      border: 2px solid #38bdf8; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 24px rgba(56, 189, 248, 0.45); margin-bottom: 16px;
    }

    .topbar {
      position: sticky; top: 0; z-index: 50;
      background: rgba(15, 23, 42, 0.95); backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
      padding: 10px 12px; display: flex; align-items: center; justify-content: space-between; gap: 6px;
    }
    .topbar-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .icon-btn {
      position: relative; width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--border);
      background: var(--card); color: var(--text); font-size: 16px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .notif-dot {
      position: absolute; top: -4px; right: -4px; min-width: 16px; height: 16px;
      border-radius: 999px; background: var(--danger); color: #fff; font-size: 10px; font-weight: 700;
      display: flex; align-items: center; justify-content: center; padding: 0 4px;
    }
    .brand-title { font-weight: 700; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 115px; }

    .top-duty {
      display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px;
      border: 1.5px solid var(--border); background: var(--card); cursor: pointer; flex-shrink: 0;
    }
    .top-duty.online { border-color: #5eead4; background: rgba(20, 184, 166, 0.25); }
    .top-duty-txt { font-size: 11px; font-weight: 800; color: var(--muted); }
    .top-duty.online .top-duty-txt { color: #5eead4; }
    .mini-switch {
      width: 30px; height: 16px; border-radius: 999px; background: #475569; position: relative; transition: 0.2s;
    }
    .mini-switch::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px;
      border-radius: 50%; background: #fff; transition: 0.2s;
    }
    .top-duty.online .mini-switch { background: var(--primary); }
    .top-duty.online .mini-switch::after { transform: translateX(14px); }

    .topbar-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .wallet-pill {
      padding: 5px 10px; border-radius: 999px; border: 1.5px solid var(--primary);
      background: rgba(20, 184, 166, 0.15); color: #5eead4; font-weight: 700; font-size: 12px; cursor: pointer;
    }

    .container { max-width: 520px; margin: 0 auto; padding: 14px; }
    .card {
      background: rgba(30, 41, 59, 0.88); border: 1px solid var(--border);
      border-radius: 16px; padding: 15px; margin-bottom: 14px;
    }
    .auth-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
    .auth-tab {
      padding: 9px; border-radius: 10px; border: 1px solid var(--border);
      background: #0f172a; color: var(--muted); font-weight: 700; font-size: 13px; cursor: pointer; text-align: center;
    }
    .auth-tab.active { background: rgba(20,184,166,0.22); border-color: #5eead4; color: #5eead4; }

    .offline-hero {
      background: linear-gradient(135deg, rgba(20,184,166,0.22), rgba(30,58,138,0.65));
      border: 1.5px solid rgba(94, 234, 212, 0.45);
      border-radius: 18px; padding: 20px 16px; text-align: center; margin-bottom: 14px;
    }
    .offline-hero h2 { font-size: 18px; color: #5eead4; margin-bottom: 8px; line-height: 1.4; }
    .offline-hero p { font-size: 13px; color: #e2e8f0; line-height: 1.6; }

    .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .card-title { font-size: 15px; font-weight: 700; }
    .badge {
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: rgba(56, 189, 248, 0.2); color: #7dd3fc;
    }
    .badge-warn { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
    .badge-ok { background: rgba(20, 184, 166, 0.2); color: #5eead4; }

    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 5px; margin-top: 10px; }
    input, select {
      width: 100%; padding: 11px 12px; border-radius: 10px; border: 1px solid var(--border);
      background: #0f172a; color: #fff; font-size: 14px; outline: none;
    }
    input:focus, select:focus { border-color: var(--primary); }
    input[type="file"] { padding: 8px; font-size: 12px; background: rgba(15,23,42,0.7); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .btn {
      width: 100%; padding: 11px 14px; border: none; border-radius: 12px;
      font-size: 14px; font-weight: 700; cursor: pointer; margin-top: 10px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff;
      text-align: center; text-decoration: none; display: block;
    }
    .btn-secondary { background: var(--card2); border: 1px solid var(--border); color: var(--text); }
    .btn-outline { background: transparent; border: 1px solid var(--accent); color: var(--accent); }
    .btn-warn { background: rgba(245, 158, 11, 0.2); border: 1px solid var(--warn); color: #fcd34d; }
    .btn-danger { background: rgba(239, 68, 68, 0.2); border: 1px solid var(--danger); color: #fca5a5; }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .radar-wrap { display: flex; flex-direction: column; align-items: center; padding: 10px 0 4px; text-align: center; }
    .radar-circle {
      position: relative; width: 132px; height: 132px; border-radius: 50%;
      border: 2px solid rgba(20, 184, 166, 0.55);
      background: radial-gradient(circle, rgba(20,184,166,0.2) 0%, rgba(15,23,42,0.88) 70%);
      overflow: hidden; margin-bottom: 10px;
    }
    .radar-circle::before, .radar-circle::after {
      content: ""; position: absolute; inset: 20px; border-radius: 50%;
      border: 1px dashed rgba(94, 234, 212, 0.35);
    }
    .radar-circle::after { inset: 42px; }
    .radar-sweep {
      position: absolute; top: 50%; left: 50%; width: 50%; height: 2px;
      background: linear-gradient(90deg, #5eead4, transparent);
      transform-origin: 0% 50%; animation: radarSpin 2s linear infinite;
    }
    .radar-dot {
      position: absolute; width: 10px; height: 10px; border-radius: 50%;
      background: #5eead4; top: 50%; left: 50%; transform: translate(-50%, -50%);
      box-shadow: 0 0 12px #5eead4;
    }
    .radar-blip {
      position: absolute; width: 8px; height: 8px; border-radius: 50%;
      background: #f59e0b; top: 26%; left: 66%; animation: pulseBlip 1.4s infinite;
    }
    @keyframes radarSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes pulseBlip { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.3; transform: scale(1.6); } }

    .area-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 12px; border-radius: 12px; background: rgba(15,23,42,0.6);
      border: 1px solid var(--border); margin-top: 8px;
    }
    .order-box {
      border: 1.5px solid rgba(20, 184, 166, 0.45); border-radius: 14px;
      padding: 13px; background: rgba(15, 23, 42, 0.78); margin-top: 10px;
    }
    .route-line { font-size: 13px; line-height: 1.6; margin: 6px 0; }
    .qr-box { text-align: center; background: #fff; padding: 10px; border-radius: 12px; margin-top: 10px; color: #0f172a; }
    .qr-box img { width: 170px; height: 170px; display: block; margin: 6px auto; }

    .progress-bar { width: 100%; height: 8px; background: #0f172a; border-radius: 999px; overflow: hidden; margin-top: 6px; }
    .progress-fill { height: 100%; background: var(--primary); border-radius: 999px; }

    .bottom-nav {
      position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
      background: rgba(15, 23, 42, 0.96); border-top: 1px solid var(--border);
      display: flex; justify-content: space-around; padding: 8px 2px;
    }
    .nav-item {
      background: none; border: none; color: var(--muted); font-size: 10px;
      display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; padding: 4px 5px;
    }
    .nav-item.active { color: #5eead4; font-weight: 700; }
    .nav-icon { font-size: 17px; }

    .overlay {
      position: fixed; inset: 0; z-index: 80; background: rgba(0,0,0,0.65);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .drawer {
      position: fixed; top: 0; bottom: 0; left: 0; width: 280px; z-index: 90;
      background: #0f172a; border-right: 1px solid var(--border); padding: 16px;
      display: flex; flex-direction: column; gap: 8px; overflow-y: auto;
    }
    .drawer-brand-holder {
      display: flex; align-items: center; justify-content: space-between;
      padding-bottom: 10px; border-bottom: 1px solid var(--border); margin-bottom: 4px;
    }
    .modal-box {
      width: 100%; max-width: 420px; background: #1e293b; border: 1px solid var(--border);
      border-radius: 18px; padding: 16px; max-height: 85vh; overflow-y: auto;
    }
    .doc-box { border: 1px dashed var(--border); border-radius: 12px; padding: 10px; margin-top: 10px; background: rgba(15,23,42,0.4); }
    .msg { font-size: 13px; margin-top: 8px; padding: 8px 10px; border-radius: 8px; }
    .msg-err { background: rgba(239,68,68,0.2); color: #fca5a5; }
    .msg-ok { background: rgba(20,184,166,0.2); color: #5eead4; }

    .id-card {
      background: linear-gradient(135deg, #0f766e, #1e3a8a); border: 1px solid rgba(255,255,255,0.25);
      border-radius: 16px; padding: 16px; text-align: center; color: #fff;
    }
    .id-photo {
      width: 92px; height: 92px; border-radius: 50%; object-fit: cover;
      border: 3px solid #5eead4; background: #0f172a; margin: 10px auto; display: block;
    }
    .video-card {
      background: rgba(15,23,42,0.65); border: 1px solid var(--border);
      border-radius: 12px; padding: 12px; margin-top: 10px;
    }
    .video-card video, .video-card iframe { width: 100%; border-radius: 10px; margin-top: 8px; max-height: 210px; }

    /* In-App Support Chat */
    .chat-box {
      height: 240px; overflow-y: auto; background: #0f172a; border: 1px solid var(--border);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px;
    }
    .chat-msg { max-width: 85%; padding: 8px 11px; border-radius: 12px; font-size: 13px; line-height: 1.45; }
    .chat-user { align-self: flex-end; background: var(--primary-dark); color: #fff; border-bottom-right-radius: 3px; }
    .chat-ai { align-self: flex-start; background: var(--card2); color: #e2e8f0; border-bottom-left-radius: 3px; }
    .chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .chip {
      font-size: 11px; padding: 5px 9px; border-radius: 999px; border: 1px solid var(--accent);
      background: rgba(56,189,248,0.12); color: #7dd3fc; cursor: pointer;
    }
    .chat-input-row { display: flex; gap: 6px; }
  </style>
</head>
<body>

  <div id="splash" onclick="hideSplash()">
    <div class="splash-logo">
      <svg viewBox="0 0 64 64" width="60" height="60">
        <circle cx="35" cy="32" r="20" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <path d="M35 7v7M35 50v7M60 32h-7M7 23h14M5 32h14M9 41h12" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        <text x="22" y="39" fill="#7dd3fc" font-family="system-ui,sans-serif" font-weight="900" font-size="20">VD</text>
      </svg>
    </div>
    <p style="font-size:15px;opacity:0.92;">డెలివరీ రైడర్ పోర్టల్‌కు స్వాగతం!</p>
  </div>

  <!-- Top Bar (No VEGA-DROP Logo/Name here after login) -->
  <header class="topbar">
    <div class="topbar-left">
      <button id="menuBtn" class="icon-btn hidden" onclick="toggleDrawer(true)">☰</button>
      <div id="riderNameTop" class="brand-title">రైడర్ పోర్టల్</div>
    </div>

    <div id="topDutyToggle" class="top-duty hidden" onclick="toggleDuty()">
      <span id="topDutyText" class="top-duty-txt">OFF</span>
      <div class="mini-switch"></div>
    </div>

    <div class="topbar-right">
      <button class="icon-btn" title="Notifications" onclick="openNotifications()">
        🔔<span id="notifBadge" class="notif-dot hidden">0</span>
      </button>
      <button class="icon-btn" title="Help & Support Chat" onclick="openSupport()">🎧</button>
      <button id="walletPill" class="wallet-pill hidden" onclick="switchTab('earnings')">₹0</button>
    </div>
  </header>

  <main class="container">
    <!-- 1. Login Section: Sign In & Sign Up -->
    <section id="loginSection" class="card">
      <div class="card-header">
        <div class="card-title" data-i18n="loginTitle">రైడర్ అకౌంట్ (Live OTP)</div>
        <select id="loginLangSelect" onchange="changeLanguage(this.value)" style="width:auto;padding:4px 8px;font-size:12px;">
          <option value="te">🌐 తెలుగు</option>
          <option value="en">🌐 English</option>
          <option value="hi">🌐 हिन्दी</option>
        </select>
      </div>

      <div class="auth-tabs">
        <button id="tabSignInBtn" class="auth-tab active" onclick="setAuthMode('signin')" data-i18n="signInTab">సైన్ ఇన్ (Sign In)</button>
        <button id="tabSignUpBtn" class="auth-tab" onclick="setAuthMode('signup')" data-i18n="signUpTab">సైన్ అప్ (Sign Up)</button>
      </div>
      <p id="authModeHint" style="font-size:12px;color:var(--muted);margin-bottom:6px;">
        ఇప్పటికే అకౌంట్ ఉన్నవారు మీ మొబైల్ నంబర్‌తో Sign In అవ్వండి.
      </p>

      <label data-i18n="phoneLabel">మొబైల్ నంబర్ (10 అంకెలు)</label>
      <input id="loginPhone" type="tel" maxlength="10" placeholder="10 అంకెల మొబైల్ నంబర్" />
      <button id="sendOtpBtn" class="btn" onclick="handleSendOTP()" data-i18n="sendOtpBtn">WhatsApp OTP పంపండి</button>

      <div id="otpBox" class="hidden">
        <label data-i18n="otpLabel">OTP నమోదు చేయండి</label>
        <input id="loginOtp" type="number" placeholder="6-digit OTP" />
        <button id="verifyOtpBtn" class="btn" onclick="handleVerifyOTP()" data-i18n="loginBtn">లాగిన్ అవ్వండి</button>
      </div>
      <div id="loginMsg"></div>
    </section>

    <!-- 2. KYC Upload Section -->
    <section id="kycSection" class="card hidden">
      <div class="card-header">
        <div class="card-title">రైడర్ డాక్యుమెంట్ వెరిఫికేషన్</div>
        <span id="kycStatusBadge" class="badge badge-warn">PENDING</span>
      </div>
      <p id="kycNotice" style="font-size:13px;color:var(--muted);margin-bottom:8px;">
        మీ ఫోటో, పూర్తి వివరాలు మరియు డాక్యుమెంట్లు అప్‌లోడ్ చేసి Verify Now నొక్కండి.
      </p>

      <div id="kycForm">
        <div class="grid-2">
          <div>
            <label>First Name</label>
            <input id="kFirst" type="text" placeholder="ఫస్ట్ నేమ్" />
          </div>
          <div>
            <label>Last Name</label>
            <input id="kLast" type="text" placeholder="లాస్ట్ నేమ్" />
          </div>
        </div>

        <div class="doc-box">
          <label>రైడర్ ఫోటో (డిజిటల్ ఐడి కోసం సెల్ఫీ/ఫోటో)</label>
          <input id="kPhotoFile" type="file" accept="image/*" onchange="previewKycPhoto(this)" />
        </div>

        <div class="doc-box">
          <label>1. Driving License (DL) నంబర్</label>
          <input id="kDlNo" type="text" placeholder="DL నంబర్ ఇవ్వండి" />
          <label>Driving License ఫోటో అప్‌లోడ్</label>
          <input id="kDlFile" type="file" accept="image/*,.pdf" />
        </div>

        <div class="doc-box">
          <label>2. Vehicle RC నంబర్</label>
          <input id="kRcNo" type="text" placeholder="RC నంబర్ ఇవ్వండి" />
          <label>RC ఫోటో అప్‌లోడ్</label>
          <input id="kRcFile" type="file" accept="image/*,.pdf" />
        </div>

        <div class="doc-box">
          <label>3. Aadhaar Card నంబర్</label>
          <input id="kAadhaarNo" type="text" maxlength="12" placeholder="12 అంకెల ఆధార్ నంబర్" />
          <label>ఆధార్ కార్డు ఫోటో అప్‌లోడ్</label>
          <input id="kAadhaarFile" type="file" accept="image/*,.pdf" />
        </div>

        <div class="doc-box">
          <label>4. PAN Card నంబర్</label>
          <input id="kPanNo" type="text" maxlength="10" placeholder="PAN నంబర్ ఇవ్వండి" />
          <label>పాన్ కార్డు ఫోటో అప్‌లోడ్</label>
          <input id="kPanFile" type="file" accept="image/*,.pdf" />
        </div>

        <div class="doc-box">
          <label>5. బ్యాంక్ అకౌంట్ వివరాలు</label>
          <div class="grid-2">
            <input id="kBankAcc" type="text" placeholder="Account Number" />
            <input id="kBankIfsc" type="text" placeholder="IFSC Code" />
          </div>
          <label>బ్యాంక్ పాస్‌బుక్ / చెక్ ఫోటో అప్‌లోడ్</label>
          <input id="kBankFile" type="file" accept="image/*,.pdf" />
        </div>

        <button type="button" class="btn btn-outline" onclick="openConditionsModal()">📋 రైడర్ కండిషన్స్ (నిబంధనలు) చదవండి</button>
        <button class="btn" onclick="submitKYC()">Verify Now</button>
      </div>
      <div id="kycMsg"></div>
    </section>

    <!-- 3. Approved Dashboard -->
    <section id="appSection" class="hidden">
      <div id="tab-home">
        <div id="deliveryRewardBanner" class="msg msg-ok hidden" style="margin-bottom:12px;"></div>

        <div id="offlineOnlyView">
          <div class="offline-hero">
            <h2 data-i18n="offlineHeroTitle">🚀 ఎక్కువ సేపు ఆన్‌లైన్‌లో ఉండండి —<br>ఎక్కువ సంపాదించండి!</h2>
            <p data-i18n="offlineHeroBody">ప్రతి ఆర్డర్‌పై తక్షణ సంపాదన, పీక్ అవర్ బోనస్ మరియు డైలీ ఇన్సెంటివ్‌లు పొందే అవకాశం మీ కోసం వేచి ఉంది. పైన <strong>ON</strong> బటన్ నొక్కి డ్యూటీ ప్రారంభించండి!</p>
          </div>
        </div>

        <div id="onlineOnlyView" class="hidden">
          <div class="card">
            <div class="card-header" style="margin-bottom:6px;">
              <div class="card-title" data-i18n="categoryTitle">డెలివరీ కేటగిరీ</div>
              <span id="liveOrderBadge" class="badge badge-ok">Online</span>
            </div>
            <select id="catSelect" onchange="updateWalletAndOrders()">
              <option value="Food & Parcel">Food & Parcel</option>
              <option value="Quick Grocery">Quick Grocery</option>
              <option value="E-Commerce">E-Commerce</option>
            </select>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title" data-i18n="radarTitle">📡 లైవ్ ఆర్డర్ రాడార్ (1–3 ఆర్డర్లు)</div>
              <span class="badge badge-ok">Live Scanning</span>
            </div>
            <div class="radar-wrap">
              <div class="radar-circle">
                <div class="radar-sweep"></div>
                <div class="radar-dot"></div>
                <div class="radar-blip"></div>
              </div>
              <div style="font-size:12px;color:#5eead4;font-weight:700;" data-i18n="radarScanning">లైవ్ ఆర్డర్ల కోసం స్కాన్ చేస్తోంది...</div>
            </div>
            <div id="liveOrdersList" style="margin-top:8px;"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title" data-i18n="demandTitle">🔥 ఆర్డర్లు ఉన్న ఏరియాలు & రెస్టారెంట్లు</div>
            <span class="badge badge-warn">Live Demand</span>
          </div>
          <div id="highDemandList"></div>
        </div>
      </div>

      <div id="tab-promos" class="hidden">
        <div class="card">
          <div class="card-header">
            <div class="card-title" data-i18n="promoTitle">🎬 అడ్మిన్ ప్రమోషన్ వీడియోలు</div>
            <span class="badge badge-ok">Live</span>
          </div>
          <p style="font-size:12px;color:var(--muted);">అడ్మిన్ అప్‌లోడ్ చేసే కొత్త ట్రైనింగ్ & ప్రమోషన్ వీడియోలు ఇక్కడ కనిపిస్తాయి.</p>
          <div id="promoVideosList" style="margin-top:10px;">లోడ్ అవుతోంది...</div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">🎯 ఆఫర్లు & Refer & Earn</div>
            <span class="badge badge-warn">₹500 Bonus</span>
          </div>
          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:13px;">
              <span>5 ఆర్డర్లు పూర్తి చేస్తే అదనంగా ₹30</span>
              <span id="inc5Txt">0 / 5</span>
            </div>
            <div class="progress-bar"><div id="inc5Bar" class="progress-fill" style="width:0%"></div></div>
          </div>
          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:13px;">
              <span>10 ఆర్డర్లు పూర్తి చేస్తే అదనంగా ₹100</span>
              <span id="inc10Txt">0 / 10</span>
            </div>
            <div class="progress-bar"><div id="inc10Bar" class="progress-fill" style="width:0%"></div></div>
          </div>
          <button class="btn btn-outline" onclick="shareReferral()">📢 ప్రమోషన్ & రిఫరల్ లింక్ షేర్ చేయండి</button>
        </div>
      </div>

      <div id="tab-slots" class="hidden">
        <div class="card">
          <div class="card-header">
            <div class="card-title" data-i18n="slotsTitle">డెలివరీ స్లాట్స్ బుకింగ్</div>
            <span class="badge badge-ok">Today</span>
          </div>
          <div class="area-item">
            <div><div style="font-weight:700;">ఉదయం స్లాట్</div><div style="font-size:12px;color:var(--muted);">07:00 AM - 11:00 AM</div></div>
            <button class="badge badge-ok" style="border:none;cursor:pointer;" onclick="bookSlot(this)">Book</button>
          </div>
          <div class="area-item">
            <div><div style="font-weight:700;">మధ్యాహ్నం స్లాట్</div><div style="font-size:12px;color:var(--muted);">12:00 PM - 04:00 PM</div></div>
            <button class="badge badge-ok" style="border:none;cursor:pointer;" onclick="bookSlot(this)">Book</button>
          </div>
          <div class="area-item">
            <div><div style="font-weight:700;">సాయంత్రం స్లాట్ (Peak)</div><div style="font-size:12px;color:var(--muted);">06:00 PM - 11:00 PM</div></div>
            <button class="badge badge-warn" style="border:none;cursor:pointer;" onclick="bookSlot(this)">Book</button>
          </div>
        </div>
      </div>

      <div id="tab-earnings" class="hidden">
        <div class="card">
          <div class="card-header">
            <div class="card-title" data-i18n="earningsTitle">సంపాదన & విత్‌డ్రా</div>
            <span id="capBadge" class="badge">Cap: 0%</span>
          </div>
          <div style="font-size:28px;font-weight:800;color:#5eead4;margin-bottom:6px;" id="walletBig">₹0</div>
          <p id="withdrawLockMsg" style="font-size:12px;color:#fcd34d;margin-bottom:10px;"></p>

          <label data-i18n="payModeLabel">పేమెంట్ విధానం ఎంచుకోండి</label>
          <select id="payMode" onchange="togglePayMode()">
            <option value="UPI">UPI పేమెంట్</option>
            <option value="BANK">బ్యాంక్ అకౌంట్ ట్రాన్స్‌ఫర్</option>
          </select>

          <div id="upiBox">
            <label>UPI ID / UPI Link</label>
            <input id="upiIdInput" type="text" placeholder="name@ybl" />
            <button type="button" class="btn btn-outline" onclick="visitUpiLink()" data-i18n="visitUpiBtn">UPI లింక్ విజిట్ చేయండి</button>
          </div>

          <div id="bankBox" class="hidden">
            <div class="grid-2">
              <div>
                <label>బ్యాంక్ అకౌంట్ నంబర్</label>
                <input id="wBankAcc" type="text" placeholder="Account Number" />
              </div>
              <div>
                <label>IFSC కోడ్</label>
                <input id="wBankIfsc" type="text" placeholder="IFSC Code" />
              </div>
            </div>
          </div>

          <label data-i18n="withdrawAmtLabel">విత్‌డ్రా మొత్తం (₹)</label>
          <input id="withdrawAmt" type="number" placeholder="100" />
          <button id="withdrawBtn" class="btn" onclick="handleWithdraw()" data-i18n="withdrawBtn">విత్‌డ్రా చేయండి</button>
          <div id="withdrawMsg"></div>
        </div>
      </div>

      <div id="tab-history" class="hidden">
        <div class="card">
          <div class="card-header">
            <div class="card-title" data-i18n="historyTitle">డెలివరీ హిస్టరీ</div>
            <span class="badge">Completed</span>
          </div>
          <div id="historyList" style="font-size:13px;color:var(--muted);">ఇంకా పూర్తయిన ఆర్డర్లు లేవు.</div>
        </div>
      </div>
    </section>
  </main>

  <nav id="bottomNav" class="bottom-nav hidden">
    <button class="nav-item active" data-tab="home" onclick="switchTab('home')"><span class="nav-icon">🏠</span><span data-i18n="navHome">హోమ్</span></button>
    <button class="nav-item" data-tab="slots" onclick="switchTab('slots')"><span class="nav-icon">📅</span><span data-i18n="navSlots">స్లాట్స్</span></button>
    <button class="nav-item" data-tab="promos" onclick="switchTab('promos')"><span class="nav-icon">🎬</span><span data-i18n="navPromos">ప్రమోషన్స్</span></button>
    <button class="nav-item" data-tab="earnings" onclick="switchTab('earnings')"><span class="nav-icon">💰</span><span data-i18n="navEarnings">సంపాదన</span></button>
    <button class="nav-item" data-tab="history" onclick="switchTab('history')"><span class="nav-icon">📜</span><span data-i18n="navHistory">హిస్టరీ</span></button>
  </nav>

  <!-- Side Drawer (ONLY place showing VEGA-DROP Logo + Name inside app) -->
  <div id="drawerOverlay" class="overlay hidden" onclick="toggleDrawer(false)"></div>
  <aside id="sideDrawer" class="drawer hidden">
    <div class="drawer-brand-holder">
      <div style="display:flex;align-items:center;gap:8px;">
        <svg viewBox="0 0 64 64" width="32" height="32">
          <circle cx="35" cy="32" r="20" fill="none" stroke="#38bdf8" stroke-width="3.5"/>
          <path d="M35 8v6M35 50v6M59 32h-6M7 23h14M5 32h14M9 41h12" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
          <text x="22" y="39" fill="#7dd3fc" font-family="system-ui,sans-serif" font-weight="900" font-size="20">VD</text>
        </svg>
        <div>
          <strong style="font-size:15px;display:block;">VEGA-DROP</strong>
          <span style="font-size:10px;color:var(--muted);">మద్దినేని టెక్నాలజీ</span>
        </div>
      </div>
      <button class="icon-btn" onclick="toggleDrawer(false)">✕</button>
    </div>

    <div class="card" style="padding:12px;margin-bottom:4px;text-align:center;">
      <img id="drawerAvatar" class="id-photo" style="width:64px;height:64px;margin:0 auto 8px;" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%235eead4'%3E%3Cpath d='M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z'/%3E%3C/svg%3E" alt="Rider" />
      <div id="drawerName" style="font-weight:700;font-size:15px;">Rider</div>
      <div id="drawerPhone" style="font-size:12px;color:#5eead4;">--</div>
    </div>

    <label style="margin-top:2px;">🌐 భాష / Language</label>
    <select id="drawerLangSelect" onchange="changeLanguage(this.value)">
      <option value="te">తెలుగు (Telugu)</option>
      <option value="en">English</option>
      <option value="hi">हिन्दी (Hindi)</option>
    </select>

    <button class="btn btn-secondary" onclick="openDigitalIdModal()" data-i18n="menuId">🪪 డిజిటల్ ఐడి కార్డు</button>
    <button class="btn btn-secondary" onclick="openConditionsModal()" data-i18n="menuCond">📋 రైడర్ కండిషన్స్</button>
    <button class="btn btn-secondary" onclick="showRateCard()" data-i18n="menuRate">💵 Rate Card చూడండి</button>
    <button class="btn btn-secondary" onclick="showDocsModal()" data-i18n="menuDocs">📄 నా డాక్యుమెంట్లు</button>
    <button class="btn btn-secondary" onclick="openNotifications()" data-i18n="menuNotif">🔔 నోటిఫికేషన్లు</button>
    <button class="btn btn-secondary" onclick="openSupport()" data-i18n="menuSupport">🎧 హెల్ప్ & AI సపోర్ట్ చాట్</button>
    <button class="btn btn-danger" onclick="handleLogout()" data-i18n="menuLogout">🚪 లాగ్ అవుట్ (Sign Out)</button>
  </aside>

  <div id="infoModal" class="overlay hidden" onclick="if(event.target===this) closeModal()">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong id="modalTitle" style="font-size:16px;">సమాచారం</strong>
        <button class="icon-btn" onclick="closeModal()">✕</button>
      </div>
      <div id="modalBody" style="font-size:13px;line-height:1.6;"></div>
    </div>
  </div>

  <script>
    function hideSplash() {
      var s = document.getElementById('splash');
      if (s && !s.classList.contains('hidden')) {
        s.style.opacity = '0';
        setTimeout(function() { s.classList.add('hidden'); }, 350);
      }
    }
    setTimeout(hideSplash, 800);

    var currentPhone = null;
    var currentKyc = null;
    var isOnline = false;
    var authMode = 'signin';
    var kycPhotoBase64 = '';
    var adminNotifications = [];
    var adminVideos = [];
    var knownOrderIds = new Set();
    var initialOrderLoadDone = false;
    var orderPollTimer = null;
    var riderCoords = null;
    var currentLang = localStorage.getItem('VEGA_LANG') || 'te';

    var I18N = {
      te: {
        loginTitle: 'రైడర్ అకౌంట్ (Live OTP)', signInTab: 'సైన్ ఇన్ (Sign In)', signUpTab: 'సైన్ అప్ (Sign Up)',
        phoneLabel: 'మొబైల్ నంబర్ (10 అంకెలు)', sendOtpBtn: 'WhatsApp OTP పంపండి', otpLabel: 'OTP నమోదు చేయండి', loginBtn: 'లాగిన్ అవ్వండి',
        offlineHeroTitle: '🚀 ఎక్కువ సేపు ఆన్‌లైన్‌లో ఉండండి —<br>ఎక్కువ సంపాదించండి!',
        offlineHeroBody: 'ప్రతి ఆర్డర్‌పై తక్షణ సంపాదన, పీక్ అవర్ బోనస్ మరియు డైలీ ఇన్సెంటివ్‌లు పొందే అవకాశం మీ కోసం వేచి ఉంది. పైన <strong>ON</strong> బటన్ నొక్కి డ్యూటీ ప్రారంభించండి!',
        categoryTitle: 'డెలివరీ కేటగిరీ', radarTitle: '📡 లైవ్ ఆర్డర్ రాడార్ (1–3 ఆర్డర్లు)',
        radarScanning: 'లైవ్ ఆర్డర్ల కోసం స్కాన్ చేస్తోంది...', demandTitle: '🔥 ఆర్డర్లు ఉన్న ఏరియాలు & రెస్టారెంట్లు',
        promoTitle: '🎬 అడ్మిన్ ప్రమోషన్ వీడియోలు', slotsTitle: 'డెలివరీ స్లాట్స్ బుకింగ్',
        earningsTitle: 'సంపాదన & విత్‌డ్రా', payModeLabel: 'పేమెంట్ విధానం ఎంచుకోండి',
        visitUpiBtn: 'UPI లింక్ విజిట్ చేయండి', withdrawAmtLabel: 'విత్‌డ్రా మొత్తం (₹)',
        withdrawBtn: 'విత్‌డ్రా చేయండి', historyTitle: 'డెలివరీ హిస్టరీ',
        navHome: 'హోమ్', navSlots: 'స్లాట్స్', navPromos: 'ప్రమోషన్స్', navEarnings: 'సంపాదన', navHistory: 'హిస్టరీ',
        menuId: '🪪 డిజిటల్ ఐడి కార్డు', menuCond: '📋 రైడర్ కండిషన్స్', menuRate: '💵 Rate Card చూడండి',
        menuDocs: '📄 నా డాక్యుమెంట్లు', menuNotif: '🔔 నోటిఫికేషన్లు', menuSupport: '🎧 హెల్ప్ & AI సపోర్ట్ చాట్',
        menuLogout: '🚪 లాగ్ అవుట్ (Sign Out)'
      },
      en: {
        loginTitle: 'Rider Account (Live OTP)', signInTab: 'Sign In', signUpTab: 'Sign Up',
        phoneLabel: 'Mobile Number (10 digits)', sendOtpBtn: 'Send WhatsApp OTP', otpLabel: 'Enter OTP', loginBtn: 'Login Now',
        offlineHeroTitle: '🚀 Stay Online Longer —<br>Earn More Every Day!',
        offlineHeroBody: 'Instant earnings per delivery, peak-hour bonuses, and daily incentives are waiting for you. Tap <strong>ON</strong> above to start your duty!',
        categoryTitle: 'Delivery Category', radarTitle: '📡 Live Order Radar (1–3 Orders)',
        radarScanning: 'Scanning for live nearby orders...', demandTitle: '🔥 High Demand Areas & Restaurants',
        promoTitle: '🎬 Admin Promotion Videos', slotsTitle: 'Delivery Slots Booking',
        earningsTitle: 'Earnings & Withdraw', payModeLabel: 'Select Payment Mode',
        visitUpiBtn: 'Visit UPI Link', withdrawAmtLabel: 'Withdraw Amount (₹)',
        withdrawBtn: 'Withdraw Now', historyTitle: 'Delivery History',
        navHome: 'Home', navSlots: 'Slots', navPromos: 'Promos', navEarnings: 'Earnings', navHistory: 'History',
        menuId: '🪪 Digital ID Card', menuCond: '📋 Rider Conditions', menuRate: '💵 View Rate Card',
        menuDocs: '📄 My Documents', menuNotif: '🔔 Notifications', menuSupport: '🎧 Help & AI Support Chat',
        menuLogout: '🚪 Sign Out'
      },
      hi: {
        loginTitle: 'राइडर अकाउंट (Live OTP)', signInTab: 'साइन इन (Sign In)', signUpTab: 'साइन अप (Sign Up)',
        phoneLabel: 'मोबाइल नंबर (10 अंक)', sendOtpBtn: 'WhatsApp OTP भेजें', otpLabel: 'OTP दर्ज करें', loginBtn: 'लॉगिन करें',
        offlineHeroTitle: '🚀 अधिक समय ऑनलाइन रहें —<br>अधिक कमाएँ!',
        offlineHeroBody: 'हर ऑर्डर पर तुरंत कमाई, पीक आवर बोनस और डेली इंसेंटिव आपका इंतज़ार कर रहे हैं। ड्यूटी शुरू करने के लिए ऊपर <strong>ON</strong> दबाएँ!',
        categoryTitle: 'डिलीवरी कैटेगरी', radarTitle: '📡 लाइव ऑर्डर रडार (1–3 ऑर्डर)',
        radarScanning: 'लाइव ऑर्डर खोजे जा रहे हैं...', demandTitle: '🔥 हाई डिमांड एरिया और रेस्टोरेंट',
        promoTitle: '🎬 एडमिन प्रमोशन वीडियो', slotsTitle: 'डिलीवरी स्लॉट बुकिंग',
        earningsTitle: 'कमाई और निकासी', payModeLabel: 'पेमेंट का तरीका चुनें',
        visitUpiBtn: 'UPI लिंक विज़िट करें', withdrawAmtLabel: 'राशि निकालें (₹)',
        withdrawBtn: 'पैसे निकालें', historyTitle: 'डिलीवरी हिस्ट्री',
        navHome: 'होम', navSlots: 'स्लॉट्स', navPromos: 'प्रमोशन', navEarnings: 'कमाई', navHistory: 'हिस्ट्री',
        menuId: '🪪 डिजिटल आईडी कार्ड', menuCond: '📋 राइडर नियम', menuRate: '💵 रेट कार्ड देखें',
        menuDocs: '📄 मेरे दस्तावेज़', menuNotif: '🔔 नोटिफिकेशन', menuSupport: '🎧 हेल्प और AI सपोर्ट चैट',
        menuLogout: '🚪 लॉग आउट (Sign Out)'
      }
    };

    function applyLanguage(lang) {
      currentLang = I18N[lang] ? lang : 'te';
      localStorage.setItem('VEGA_LANG', currentLang);
      var dict = I18N[currentLang];
      document.querySelectorAll('[data-i18n]').forEach(function(el) {
        var key = el.getAttribute('data-i18n');
        if (dict[key]) el.innerHTML = dict[key];
      });
      var s1 = document.getElementById('loginLangSelect');
      var s2 = document.getElementById('drawerLangSelect');
      if (s1) s1.value = currentLang;
      if (s2) s2.value = currentLang;
    }

    function changeLanguage(lang) { applyLanguage(lang); }

    function setAuthMode(mode) {
      authMode = mode;
      document.getElementById('tabSignInBtn').classList.toggle('active', mode === 'signin');
      document.getElementById('tabSignUpBtn').classList.toggle('active', mode === 'signup');
      document.getElementById('authModeHint').textContent = mode === 'signin'
        ? 'ఇప్పటికే అకౌంట్ ఉన్నవారు మీ మొబైల్ నంబర్‌తో Sign In అవ్వండి.'
        : 'కొత్తగా జాయిన్ అయ్యే రైడర్లు Sign Up ద్వారా OTP వెరిఫై చేసి డాక్యుమెంట్లు అప్‌లోడ్ చేయండి.';
    }

    var DEFAULT_AVATAR = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%235eead4'%3E%3Cpath d='M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z'/%3E%3C/svg%3E";

    function unlockAudio() {
      try {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!window._vegaAudioCtx) window._vegaAudioCtx = new AudioCtx();
        if (window._vegaAudioCtx.state === 'suspended') window._vegaAudioCtx.resume();
      } catch (e) {}
    }
    document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
    document.addEventListener('click', unlockAudio, { once: true, passive: true });

    function triggerNewOrderAlert() {
      try { if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 700]); } catch (e) {}
      try {
        unlockAudio();
        var ctx = window._vegaAudioCtx;
        if (!ctx) return;
        [0, 0.35, 0.7].forEach(function(delay) {
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime + delay);
          osc.frequency.setValueAtTime(1120, ctx.currentTime + delay + 0.12);
          gain.gain.setValueAtTime(0.35, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.3);
        });
      } catch (e) {}
    }

    function showMsg(id, text, isErr) {
      var el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = text ? '<div class="msg ' + (isErr ? 'msg-err' : 'msg-ok') + '">' + text + '</div>' : '';
    }

    function compressImage(file, cb) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var c = document.createElement('canvas');
          var maxW = 240;
          var scale = maxW / img.width;
          c.width = maxW;
          c.height = img.height * scale;
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          cb(c.toDataURL('image/jpeg', 0.7));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function previewKycPhoto(input) {
      if (input.files && input.files[0]) {
        compressImage(input.files[0], function(dataUrl) { kycPhotoBase64 = dataUrl; });
      }
    }

    // Persistent Auto-Login (Never asks Sign In repeatedly)
    window.addEventListener('DOMContentLoaded', async function() {
      applyLanguage(currentLang);
      try {
        if (typeof VegaCore === 'undefined') {
          showMsg('loginMsg', 'VegaCore లోడ్ కాలేదు. దయచేసి పేజీని రిఫ్రెష్ చేయండి.', true);
          return;
        }
        var sess = (VegaCore.auth && VegaCore.auth.getSession) ? VegaCore.auth.getSession() : null;
        var savedPhone = (sess && sess.phone) ? sess.phone : localStorage.getItem('VEGA_RIDER_PERSIST_PHONE');
        if (savedPhone) {
          currentPhone = savedPhone;
          localStorage.setItem('VEGA_RIDER_PERSIST_PHONE', currentPhone);
          if (VegaCore.syncFromCloud) {
            try { await VegaCore.syncFromCloud(currentPhone); } catch (e) {}
          }
          renderPortal();
        }
      } catch (err) {
        console.error(err);
      } finally {
        hideSplash();
      }
    });

    async function handleSendOTP() {
      var phone = (document.getElementById('loginPhone').value || '').trim();
      if (!/^\d{10}$/.test(phone)) return showMsg('loginMsg', 'సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.', true);
      var btn = document.getElementById('sendOtpBtn');
      btn.disabled = true; btn.textContent = 'Sending...';
      try {
        var res = await VegaCore.auth.requestOTP(phone);
        if (res && res.ok === false) throw new Error(res.error || 'OTP Error');
        document.getElementById('otpBox').classList.remove('hidden');
        showMsg('loginMsg', 'మీ WhatsApp కు OTP పంపబడింది.', false);
      } catch (e) {
        showMsg('loginMsg', 'OTP సమస్య: ' + (e.message || e), true);
      } finally {
        btn.disabled = false; applyLanguage(currentLang);
      }
    }

    async function handleVerifyOTP() {
      var phone = (document.getElementById('loginPhone').value || '').trim();
      var otp = (document.getElementById('loginOtp').value || '').trim();
      if (!otp) return showMsg('loginMsg', 'OTP నమోదు చేయండి.', true);
      var btn = document.getElementById('verifyOtpBtn');
      btn.disabled = true; btn.textContent = 'Verifying...';
      try {
        var res = await VegaCore.auth.verifyOTP(otp);
        if (res && res.ok === false) throw new Error(res.error || 'Invalid OTP');
        var sess = (VegaCore.auth && VegaCore.auth.getSession) ? VegaCore.auth.getSession() : null;
        currentPhone = (sess && sess.phone) ? sess.phone : phone;
        localStorage.setItem('VEGA_RIDER_PERSIST_PHONE', currentPhone);
        if (VegaCore.syncFromCloud) {
          try { await VegaCore.syncFromCloud(currentPhone); } catch (e) {}
        }
        renderPortal();
      } catch (e) {
        showMsg('loginMsg', 'OTP తప్పు లేదా గడువు ముగిసింది: ' + (e.message || e), true);
      } finally {
        btn.disabled = false; applyLanguage(currentLang);
      }
    }

    function getRiderPhoto() {
      return localStorage.getItem('VEGA_PHOTO_' + currentPhone) || (currentKyc && currentKyc.photo) || DEFAULT_AVATAR;
    }

    function renderPortal() {
      document.getElementById('loginSection').classList.add('hidden');
      var kyc = (VegaCore.kyc && VegaCore.kyc.get) ? VegaCore.kyc.get(currentPhone) : null;
      if (!kyc) {
        try { kyc = JSON.parse(localStorage.getItem('VEGA_RIDER_PERSIST_KYC_' + currentPhone) || 'null'); } catch (e) {}
      } else {
        try { localStorage.setItem('VEGA_RIDER_PERSIST_KYC_' + currentPhone, JSON.stringify(kyc)); } catch (e) {}
      }
      currentKyc = kyc;

      if (!kyc || kyc.status !== 'APPROVED') {
        document.getElementById('kycSection').classList.remove('hidden');
        document.getElementById('appSection').classList.add('hidden');
        document.getElementById('bottomNav').classList.add('hidden');
        document.getElementById('menuBtn').classList.add('hidden');
        document.getElementById('walletPill').classList.add('hidden');
        document.getElementById('topDutyToggle').classList.add('hidden');

        if (kyc && kyc.status === 'PENDING') {
          document.getElementById('kycStatusBadge').textContent = 'PENDING';
          document.getElementById('kycForm').classList.add('hidden');
          document.getElementById('kycNotice').textContent = 'మీ డాక్యుమెంట్లు విజయవంతంగా సమర్పించబడ్డాయి. వెరిఫికేషన్ పూర్తయిన తర్వాత డ్యాష్‌బోర్డ్ ఓపెన్ అవుతుంది.';
        } else {
          document.getElementById('kycStatusBadge').textContent = kyc && kyc.status ? kyc.status : 'REQUIRED';
          document.getElementById('kycForm').classList.remove('hidden');
        }
        return;
      }

      document.getElementById('kycSection').classList.add('hidden');
      document.getElementById('appSection').classList.remove('hidden');
      document.getElementById('bottomNav').classList.remove('hidden');
      document.getElementById('menuBtn').classList.remove('hidden');
      document.getElementById('walletPill').classList.remove('hidden');
      document.getElementById('topDutyToggle').classList.remove('hidden');

      var fullName = ((kyc.firstName || '') + ' ' + (kyc.lastName || '')).trim() || currentPhone;
      document.getElementById('riderNameTop').textContent = fullName;
      document.getElementById('drawerName').textContent = fullName;
      document.getElementById('drawerPhone').textContent = currentPhone;
      document.getElementById('drawerAvatar').src = getRiderPhoto();

      isOnline = localStorage.getItem('VEGA_DUTY_' + currentPhone) === 'true';
      updateDutyUI();
      startGpsWatcher();
      updateWalletAndOrders();
      listenCloudPromosAndNotifs();

      if (orderPollTimer) clearInterval(orderPollTimer);
      orderPollTimer = setInterval(function() {
        updateWalletAndOrders();
      }, 4000);
    }

    async function submitKYC() {
      var firstName = document.getElementById('kFirst').value.trim();
      var lastName = document.getElementById('kLast').value.trim();
      var dlNo = document.getElementById('kDlNo').value.trim();
      var rcNo = document.getElementById('kRcNo').value.trim();
      var aadhaarNo = document.getElementById('kAadhaarNo').value.trim();
      var panNo = document.getElementById('kPanNo').value.trim();
      var bankAcc = document.getElementById('kBankAcc').value.trim();
      var bankIfsc = document.getElementById('kBankIfsc').value.trim();

      if (!firstName || !lastName || !dlNo || !rcNo || !aadhaarNo || !panNo || !bankAcc || !bankIfsc) {
        return showMsg('kycMsg', 'దయచేసి అన్ని వివరాలు మరియు డాక్యుమెంట్ నంబర్లు పూర్తిగా నింపండి.', true);
      }

      if (kycPhotoBase64) {
        try { localStorage.setItem('VEGA_PHOTO_' + currentPhone, kycPhotoBase64); } catch (e) {}
      }

      var data = {
        firstName: firstName, lastName: lastName,
        photo: kycPhotoBase64 || '',
        dlNo: dlNo, dlFile: document.getElementById('kDlFile').files[0]?.name || 'uploaded',
        rcNo: rcNo, rcFile: document.getElementById('kRcFile').files[0]?.name || 'uploaded',
        aadhaarNo: aadhaarNo, aadhaarFile: document.getElementById('kAadhaarFile').files[0]?.name || 'uploaded',
        panNo: panNo, panFile: document.getElementById('kPanFile').files[0]?.name || 'uploaded',
        bankAcc: bankAcc, bankIfsc: bankIfsc, bankFile: document.getElementById('kBankFile').files[0]?.name || 'uploaded',
        status: 'PENDING'
      };

      try {
        if (VegaCore.kyc && VegaCore.kyc.submit) await VegaCore.kyc.submit(currentPhone, data);
        localStorage.setItem('VEGA_RIDER_PERSIST_KYC_' + currentPhone, JSON.stringify(data));
        showMsg('kycMsg', 'మీ వివరాలు వెరిఫికేషన్ కోసం పంపబడ్డాయి!', false);
        renderPortal();
      } catch (e) {
        showMsg('kycMsg', 'అప్‌లోడ్ లోపం: ' + (e.message || e), true);
      }
    }

    function toggleDuty() {
      unlockAudio();
      isOnline = !isOnline;
      localStorage.setItem('VEGA_DUTY_' + currentPhone, isOnline ? 'true' : 'false');
      updateDutyUI();
      updateWalletAndOrders();
    }

    function updateDutyUI() {
      var topDuty = document.getElementById('topDutyToggle');
      var topTxt = document.getElementById('topDutyText');
      var offView = document.getElementById('offlineOnlyView');
      var onView = document.getElementById('onlineOnlyView');

      if (isOnline) {
        topDuty.classList.add('online');
        topTxt.textContent = 'ON';
        offView.classList.add('hidden');
        onView.classList.remove('hidden');
      } else {
        topDuty.classList.remove('online');
        topTxt.textContent = 'OFF';
        offView.classList.remove('hidden');
        onView.classList.add('hidden');
      }
    }

    function startGpsWatcher() {
      try {
        if (!navigator.geolocation) return;
        navigator.geolocation.watchPosition(function(pos) {
          riderCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          checkAutoProximity();
        }, function() {}, { enableHighAccuracy: true, maximumAge: 5000 });
      } catch (e) {}
    }

    function distKm(lat1, lon1, lat2, lon2) {
      var R = 6371;
      var dLat = (lat2 - lat1) * Math.PI / 180;
      var dLon = (lon2 - lon1) * Math.PI / 180;
      var a = Math.sin(dLat/2)*Math.sin(dLat/2) +
              Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)*Math.sin(dLon/2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function getOrderStep(o) {
      return localStorage.getItem('VEGA_STEP_' + o.id) || (o.riderPhone === currentPhone ? 'ACCEPTED' : 'NEW');
    }
    function setOrderStep(id, step) {
      localStorage.setItem('VEGA_STEP_' + id, step);
    }

    function checkAutoProximity() {
      if (!riderCoords || !VegaCore.orders || !VegaCore.orders.listAll) return;
      var orders = VegaCore.orders.listAll();
      var changed = false;
      orders.forEach(function(o) {
        if (o.riderPhone !== currentPhone || o.status === 'DELIVERED') return;
        var step = getOrderStep(o);
        if (step === 'ACCEPTED' && o.pickupLat && o.pickupLng) {
          if (distKm(riderCoords.lat, riderCoords.lng, Number(o.pickupLat), Number(o.pickupLng)) <= 0.15) {
            setOrderStep(o.id, 'REACHED_RESTAURANT');
            changed = true;
          }
        }
        if (step === 'PICKED_UP' && o.dropLat && o.dropLng) {
          if (distKm(riderCoords.lat, riderCoords.lng, Number(o.dropLat), Number(o.dropLng)) <= 0.15) {
            setOrderStep(o.id, 'REACHED_CUSTOMER');
            changed = true;
          }
        }
      });
      if (changed) updateWalletAndOrders();
    }

    function renderHighDemand(orders) {
      var activeOrders = orders.filter(function(o) { return o.status !== 'DELIVERED'; });
      var counts = {};
      activeOrders.forEach(function(o) {
        var name = (o.restaurant || o.pickup || 'ఎనికేపాడు') + (o.drop ? ' (' + o.drop + ')' : '');
        counts[name] = (counts[name] || 0) + 1;
      });
      var entries = Object.entries(counts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 4);
      var el = document.getElementById('highDemandList');
      if (!entries.length) {
        el.innerHTML =
          '<div class="area-item"><div><div style="font-weight:700;font-size:13px;">ఎనికేపాడు (Enikepadu) రెస్టారెంట్ జోన్</div><div style="font-size:11px;color:var(--muted);">ప్రస్తుతం 0 పెండింగ్ ఆర్డర్లు • కొత్త ఆర్డర్ల కోసం వేచి ఉంది</div></div><span class="badge badge-warn">హై డిమాండ్</span></div>' +
          '<div class="area-item"><div><div style="font-weight:700;font-size:13px;">ప్రసాదంపాడు (Prasadampadu) మెయిన్ రోడ్</div><div style="font-size:11px;color:var(--muted);">Food & Grocery హబ్</div></div><span class="badge badge-ok">యాక్టివ్</span></div>';
        return;
      }
      el.innerHTML = entries.map(function(e) {
        return '<div class="area-item"><div><div style="font-weight:700;font-size:13px;">🏪 ' + e[0] + '</div><div style="font-size:11px;color:#5eead4;">' + e[1] + ' ఆర్డర్లు సిద్ధంగా ఉన్నాయి</div></div><span class="badge badge-warn">' + e[1] + ' Orders</span></div>';
      }).join('');
    }

    function updateWalletAndOrders() {
      var orders = (VegaCore.orders && VegaCore.orders.listAll) ? VegaCore.orders.listAll() : [];
      var done = orders.filter(function(o) { return o.status === 'DELIVERED' && o.riderPhone === currentPhone; });

      var localEarned = Number(localStorage.getItem('VEGA_EARNED_' + currentPhone) || 0);
      var coreBal = (VegaCore.wallet && VegaCore.wallet.getBalance) ? Number(VegaCore.wallet.getBalance(currentPhone) || 0) : 0;
      var bal = done.length > 0 ? Math.max(coreBal, localEarned) : 0;
      var cap = (VegaCore.wallet && VegaCore.wallet.getMaxCapPercent) ? VegaCore.wallet.getMaxCapPercent() : 0;

      document.getElementById('walletPill').textContent = '₹' + bal;
      document.getElementById('walletBig').textContent = '₹' + bal;
      document.getElementById('capBadge').textContent = 'Cap: ' + cap + '%';

      var wBtn = document.getElementById('withdrawBtn');
      var wMsg = document.getElementById('withdrawLockMsg');
      if (cap < 50) {
        wBtn.disabled = true;
        wMsg.textContent = 'గమనిక: విత్‌డ్రా పర్మిషన్ కోసం కనీసం 50% క్యాప్ ఉండాలి (ప్రస్తుతం ' + cap + '% మాత్రమే ఉంది).';
      } else {
        wBtn.disabled = false;
        wMsg.textContent = 'విత్‌డ్రా పర్మిషన్ యాక్టివ్‌గా ఉంది (' + cap + '%).';
      }

      renderHighDemand(orders);

      var active = orders.filter(function(o) { return o.status !== 'DELIVERED'; });

      var hasNewOrder = false;
      active.forEach(function(o) {
        if (!knownOrderIds.has(o.id)) {
          knownOrderIds.add(o.id);
          if (initialOrderLoadDone && isOnline) hasNewOrder = true;
        }
      });
      initialOrderLoadDone = true;
      if (hasNewOrder) triggerNewOrderAlert();

      var liveEl = document.getElementById('liveOrdersList');
      if (isOnline && liveEl) {
        var myOrders = active.filter(function(o) { return o.riderPhone === currentPhone; });
        var radarOrders = active.filter(function(o) { return !o.riderPhone || o.riderPhone === ''; }).slice(0, 3);
        var displayList = myOrders.length ? myOrders : radarOrders;

        if (!displayList.length) {
          liveEl.innerHTML = '<div style="text-align:center;font-size:13px;color:var(--muted);">ప్రస్తుతం కొత్త లైవ్ ఆర్డర్లు లేవు. కొత్త ఆర్డర్ రాగానే వైబ్రేట్ & అలారం వస్తుంది.</div>';
        } else {
          liveEl.innerHTML = displayList.map(renderOrderCard).join('');
        }
      }

      var c = done.length;
      document.getElementById('inc5Txt').textContent = Math.min(c, 5) + ' / 5';
      document.getElementById('inc5Bar').style.width = Math.min((c / 5) * 100, 100) + '%';
      document.getElementById('inc10Txt').textContent = Math.min(c, 10) + ' / 10';
      document.getElementById('inc10Bar').style.width = Math.min((c / 10) * 100, 100) + '%';

      document.getElementById('historyList').innerHTML = done.length ? done.map(function(o) {
        return '<div class="area-item"><span>#' + o.id + ' (' + (o.drop || o.customerAddress || 'Delivered') + ')</span><strong style="color:#5eead4;">₹' + (o.fare || 40) + '</strong></div>';
      }).join('') : 'ఇంకా పూర్తయిన ఆర్డర్లు లేవు.';
    }

    function mapsUrl(dest) {
      return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest || 'Enikepadu, Vijayawada');
    }

    function renderOrderCard(o) {
      var step = getOrderStep(o);
      var rest = o.restaurant || o.pickup || 'రెస్టారెంట్ లొకేషన్';
      var custLoc = o.drop || o.customerAddress || 'కస్టమర్ లొకేషన్';
      var custName = o.customerName || 'కస్టమర్';
      var custPhone = o.customerPhone || o.phone || '';
      var km = o.distanceKm || o.km || '2.5';
      var orderAmt = o.amount || o.total || o.orderAmount || 180;
      var riderFare = o.fare || 40;

      if (step === 'NEW') {
        return '<div class="order-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<strong>ఆర్డర్ #' + o.id + '</strong>' +
            '<span class="badge badge-warn">' + km + ' కి.మీ • ₹' + orderAmt + '</span>' +
          '</div>' +
          '<div class="route-line">' +
            '<div>🏪 <strong>రెస్టారెంట్:</strong> ' + rest + '</div>' +
            '<div>📍 <strong>కస్టమర్ ఏరియా:</strong> ' + custLoc + '</div>' +
            '<div style="color:#5eead4;">💰 <strong>ఆర్డర్ అమౌంట్:</strong> ₹' + orderAmt + ' (మీ సంపాదన: ₹' + riderFare + ')</div>' +
          '</div>' +
          '<button class="btn" onclick="acceptOrder(\'' + o.id + '\')">✅ Accept Order</button>' +
        '</div>';
      }

      if (step === 'ACCEPTED') {
        return '<div class="order-box">' +
          '<div style="display:flex;justify-content:space-between;"><strong>#' + o.id + ' • రెస్టారెంట్‌కు వెళ్లండి</strong><span class="badge badge-ok">Step 1/4</span></div>' +
          '<div class="route-line">🏪 <strong>రెస్టారెంట్:</strong> ' + rest + '<br>📏 దూరం: ' + km + ' కి.మీ</div>' +
          '<a class="btn btn-outline" target="_blank" href="' + mapsUrl(o.pickupCoords || rest) + '">📍 రెస్టారెంట్ GPS రూట్</a>' +
          '<button class="btn" onclick="markReachedRestaurant(\'' + o.id + '\')">రెస్టారెంట్‌కు చేరుకున్నాను (Reached)</button>' +
        '</div>';
      }

      if (step === 'REACHED_RESTAURANT') {
        var readyBadge = o.foodReady ? '<span class="badge badge-ok">ఫుడ్ రెడీ ✓</span>' : '<span class="badge badge-warn">ఫుడ్ రెడీ అవుతోంది</span>';
        return '<div class="order-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>#' + o.id + ' • రెస్టారెంట్ వద్ద</strong>' + readyBadge + '</div>' +
          '<div class="route-line">🏪 ' + rest + '</div>' +
          '<button class="btn btn-warn" onclick="markFoodReady(this)">🍽️ ఫుడ్ రెడీ మార్క్ చేయండి</button>' +
          '<label>రెస్టారెంట్ ఫుడ్ OTP నమోదు చేయండి</label>' +
          '<input id="pickupOtp_' + o.id + '" type="number" placeholder="4 అంకెల ఫుడ్ OTP" />' +
          '<button class="btn" onclick="verifyPickupOtp(\'' + o.id + '\',\'' + (o.pickupOtp || '') + '\')">ఆర్డర్ తీసుకున్నాను (Pick Up)</button>' +
        '</div>';
      }

      if (step === 'PICKED_UP') {
        return '<div class="order-box">' +
          '<div style="display:flex;justify-content:space-between;"><strong>#' + o.id + ' • కస్టమర్ వద్దకు వెళ్లండి</strong><span class="badge badge-ok">Step 3/4</span></div>' +
          '<div class="route-line">' +
            '<div>👤 <strong>కస్టమర్:</strong> ' + custName + '</div>' +
            '<div>📍 <strong>పూర్తి అడ్రస్:</strong> ' + custLoc + '</div>' +
            '<div>💰 <strong>అమౌంట్:</strong> ₹' + orderAmt + '</div>' +
            '<div style="font-size:11px;color:var(--muted);">🔒 కస్టమర్ లొకేషన్‌కు రీచ్ అయిన తర్వాత ఫోన్ నెంబర్ వస్తుంది</div>' +
          '</div>' +
          '<a class="btn btn-outline" target="_blank" href="' + mapsUrl(o.dropCoords || custLoc) + '">📍 కస్టమర్ GPS రూట్</a>' +
          '<button class="btn" onclick="markReachedCustomer(\'' + o.id + '\')">కస్టమర్ లొకేషన్‌కు చేరుకున్నాను</button>' +
        '</div>';
      }

      var upiPayUri = 'upi://pay?pa=vegadrop@upi&pn=VEGA-DROP&am=' + orderAmt + '&cu=INR';
      var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent(upiPayUri);
      return '<div class="order-box">' +
        '<div style="display:flex;justify-content:space-between;"><strong>#' + o.id + ' • కస్టమర్ వద్దకు చేరుకున్నారు</strong><span class="badge badge-ok">Final Step</span></div>' +
        '<div class="route-line">' +
          '<div>👤 <strong>కస్టమర్:</strong> ' + custName + '</div>' +
          '<div>📍 ' + custLoc + '</div>' +
          '<div>📞 <strong>ఫోన్:</strong> ' + (custPhone || 'నమోదు కాలేదు') + '</div>' +
        '</div>' +
        (custPhone ? '<a class="btn btn-outline" href="tel:' + custPhone + '">📞 కస్టమర్‌కు కాల్ చేయండి</a>' : '') +
        '<label>పేమెంట్ విధానం ఎంచుకోండి (₹' + orderAmt + ')</label>' +
        '<select id="codMode_' + o.id + '" onchange="toggleOrderPay(\'' + o.id + '\')">' +
          '<option value="CASH">💵 Cash on Delivery (క్యాష్)</option>' +
          '<option value="UPI">📱 UPI పేమెంట్</option>' +
          '<option value="QR">📷 QR కోడ్ స్కాన్</option>' +
        '</select>' +
        '<div id="orderUpi_' + o.id + '" class="hidden">' +
          '<a class="btn btn-outline" href="' + upiPayUri + '">UPI యాప్ ఓపెన్ చేయండి (₹' + orderAmt + ')</a>' +
        '</div>' +
        '<div id="orderQr_' + o.id + '" class="qr-box hidden">' +
          '<strong>UPI QR • ₹' + orderAmt + '</strong>' +
          '<img src="' + qrUrl + '" alt="UPI QR" />' +
          '<div style="font-size:11px;">కస్టమర్‌ను ఏదైనా UPI యాప్‌తో స్కాన్ చేయమనండి</div>' +
        '</div>' +
        '<label>కస్టమర్ డెలివరీ OTP నమోదు చేయండి</label>' +
        '<input id="delivOtp_' + o.id + '" type="number" placeholder="4 అంకెల డెలివరీ OTP" />' +
        '<button class="btn" onclick="completeDelivery(\'' + o.id + '\',\'' + (o.deliveryOtp || o.otp || '') + '\',' + riderFare + ')">✅ డెలివరీ పూర్తి చేయండి</button>' +
      '</div>';
    }

    async function acceptOrder(id) {
      try {
        setOrderStep(id, 'ACCEPTED');
        if (VegaCore.orders && VegaCore.orders.updateStatus) {
          await VegaCore.orders.updateStatus(id, 'ASSIGNED', currentPhone);
        }
        updateWalletAndOrders();
      } catch(e) {}
    }

    function markReachedRestaurant(id) {
      setOrderStep(id, 'REACHED_RESTAURANT');
      updateWalletAndOrders();
    }

    function markFoodReady(btn) {
      btn.textContent = '✅ ఫుడ్ రెడీ అయింది';
      btn.disabled = true;
    }

    function verifyPickupOtp(id, expected) {
      var entered = (document.getElementById('pickupOtp_' + id)?.value || '').trim();
      if (!entered || (expected && entered !== String(expected))) {
        alert('సరైన ఫుడ్ OTP నమోదు చేయండి!');
        return;
      }
      setOrderStep(id, 'PICKED_UP');
      updateWalletAndOrders();
    }

    function markReachedCustomer(id) {
      setOrderStep(id, 'REACHED_CUSTOMER');
      updateWalletAndOrders();
    }

    function toggleOrderPay(id) {
      var mode = document.getElementById('codMode_' + id).value;
      document.getElementById('orderUpi_' + id).classList.toggle('hidden', mode !== 'UPI');
      document.getElementById('orderQr_' + id).classList.toggle('hidden', mode !== 'QR');
    }

    async function completeDelivery(id, expectedOtp, fare) {
      var entered = (document.getElementById('delivOtp_' + id)?.value || '').trim();
      if (!entered || (expectedOtp && entered !== String(expectedOtp))) {
        alert('సరైన కస్టమర్ డెలివరీ OTP నమోదు చేయండి!');
        return;
      }
      try {
        if (VegaCore.orders && VegaCore.orders.updateStatus) {
          await VegaCore.orders.updateStatus(id, 'DELIVERED', currentPhone);
        }
        var prevEarned = Number(localStorage.getItem('VEGA_EARNED_' + currentPhone) || 0);
        localStorage.setItem('VEGA_EARNED_' + currentPhone, prevEarned + Number(fare || 40));
        localStorage.removeItem('VEGA_STEP_' + id);

        var banner = document.getElementById('deliveryRewardBanner');
        banner.textContent = '🎉 ఆర్డర్ #' + id + ' డెలివరీ పూర్తయింది! ₹' + fare + ' మీ వాలెట్‌లో యాడ్ అయింది!';
        banner.classList.remove('hidden');
        setTimeout(function() { banner.classList.add('hidden'); }, 7000);
        updateWalletAndOrders();
      } catch(e) {}
    }

    function togglePayMode() {
      var mode = document.getElementById('payMode').value;
      document.getElementById('upiBox').classList.toggle('hidden', mode !== 'UPI');
      document.getElementById('bankBox').classList.toggle('hidden', mode !== 'BANK');
    }

    function visitUpiLink() {
      var upi = document.getElementById('upiIdInput').value.trim();
      if (!upi) return showMsg('withdrawMsg', 'ముందుగా మీ UPI ID నమోదు చేయండి.', true);
      var link = upi.startsWith('upi://') ? upi : 'upi://pay?pa=' + encodeURIComponent(upi) + '&pn=Rider&cu=INR';
      window.open(link, '_blank');
    }

    async function handleWithdraw() {
      var cap = (VegaCore.wallet && VegaCore.wallet.getMaxCapPercent) ? VegaCore.wallet.getMaxCapPercent() : 0;
      if (cap < 50) return showMsg('withdrawMsg', 'విత్‌డ్రా పర్మిషన్ లేదు (కనీసం 50% క్యాప్ అవసరం).', true);

      var amt = Number(document.getElementById('withdrawAmt').value);
      var mode = document.getElementById('payMode').value;
      if (!amt || amt <= 0) return showMsg('withdrawMsg', 'సరైన మొత్తం నమోదు చేయండి.', true);

      var dest = '';
      if (mode === 'UPI') {
        var upi = document.getElementById('upiIdInput').value.trim();
        if (!upi) return showMsg('withdrawMsg', 'UPI ID నమోదు చేయండి.', true);
        dest = 'UPI: ' + upi;
      } else {
        var bankAcc = document.getElementById('wBankAcc').value.trim();
        var ifsc = document.getElementById('wBankIfsc').value.trim();
        if (!bankAcc || !ifsc) return showMsg('withdrawMsg', 'బ్యాంక్ అకౌంట్ నంబర్ మరియు IFSC కోడ్ రెండూ ఇవ్వండి.', true);
        dest = 'BANK: ' + bankAcc + ' / IFSC: ' + ifsc;
      }

      try {
        if (VegaCore.wallet && VegaCore.wallet.settleToBankOrUPI) {
          var res = await VegaCore.wallet.settleToBankOrUPI(currentPhone, amt, dest);
          if (res && res.ok === false) throw new Error(res.error || 'విత్‌డ్రా విఫలమైంది');
        }
        showMsg('withdrawMsg', '₹' + amt + ' విత్‌డ్రా అభ్యర్థన పంపబడింది!', false);
        updateWalletAndOrders();
      } catch (e) {
        showMsg('withdrawMsg', 'విత్‌డ్రా విఫలమైంది: ' + (e.message || e), true);
      }
    }

    function listenCloudPromosAndNotifs() {
      try {
        if (typeof firebase === 'undefined' || !firebase.database) return;
        firebase.database().ref('config/promoVideos').on('value', function(snap) {
          var val = snap.val();
          adminVideos = val ? Object.values(val) : [];
          renderPromoVideos();
        });
        firebase.database().ref('config/notifications').on('value', function(snap) {
          var val = snap.val();
          adminNotifications = val ? Object.values(val) : [];
          updateNotifBadge();
        });
        firebase.database().ref('orders').on('value', function() {
          updateWalletAndOrders();
        });
      } catch (e) {
        renderPromoVideos();
        updateNotifBadge();
      }
    }

    function renderPromoVideos() {
      var el = document.getElementById('promoVideosList');
      if (!el) return;
      if (!adminVideos.length) {
        el.innerHTML = '<div style="font-size:13px;color:var(--muted);">ప్రస్తుతం అడ్మిన్ అప్‌లోడ్ చేసిన వీడియోలు లేవు. కొత్త వీడియోలు అప్‌లోడ్ అవ్వగానే ఇక్కడ కనిపిస్తాయి.</div>';
        return;
      }
      el.innerHTML = adminVideos.map(function(v) {
        var url = v.url || '';
        var title = v.title || 'ప్రమోషన్ వీడియో';
        var player = url.includes('youtube.com') || url.includes('youtu.be')
          ? '<iframe src="' + url.replace('watch?v=', 'embed/') + '" frameborder="0" allowfullscreen></iframe>'
          : '<video controls playsinline src="' + url + '"></video>';
        return '<div class="video-card"><div style="font-weight:700;font-size:14px;">' + title + '</div>' + player + '</div>';
      }).join('');
    }

    function updateNotifBadge() {
      var list = adminNotifications.length ? adminNotifications : [
        { title: 'స్వాగతం!', body: 'మీరు ఇప్పుడు లైవ్ ఆర్డర్ల కోసం సిద్ధంగా ఉన్నారు.', time: 'Today' }
      ];
      var badge = document.getElementById('notifBadge');
      if (badge) {
        badge.textContent = list.length;
        badge.classList.remove('hidden');
      }
    }

    function openNotifications() {
      toggleDrawer(false);
      var badge = document.getElementById('notifBadge');
      if (badge) badge.classList.add('hidden');
      var list = adminNotifications.length ? adminNotifications : [
        { title: 'స్వాగతం!', body: 'ఎనికేపాడు & ప్రసాదంపాడు ప్రాంతాల్లో హై డిమాండ్ ఉంది. ONLINE లో ఉండండి!', time: 'Today' }
      ];
      var html = list.map(function(n) {
        return '<div class="area-item" style="flex-direction:column;align-items:flex-start;">' +
          '<div style="font-weight:700;color:#5eead4;">' + (n.title || 'సూచన') + '</div>' +
          '<div style="margin-top:4px;">' + (n.body || n.message || '') + '</div>' +
          '<div style="font-size:11px;color:var(--muted);margin-top:4px;">' + (n.time || '') + '</div></div>';
      }).join('');
      openModal('🔔 నోటిఫికేషన్లు & మెసేజ్‌లు', html);
    }

    function openDigitalIdModal() {
      toggleDrawer(false);
      var k = currentKyc || {};
      var fullName = ((k.firstName || '') + ' ' + (k.lastName || '')).trim() || currentPhone;
      var riderId = 'VD-' + String(currentPhone || '0000').slice(-4);
      var photoSrc = getRiderPhoto();

      openModal('🪪 డిజిటల్ ఐడి కార్డు',
        '<div class="id-card">' +
          '<div style="font-size:12px;letter-spacing:1px;opacity:0.9;">VEGA-DROP • మద్దినేని టెక్నాలజీ</div>' +
          '<img id="idModalPhoto" class="id-photo" src="' + photoSrc + '" alt="Rider Photo" />' +
          '<div style="font-size:18px;font-weight:800;">' + fullName + '</div>' +
          '<div style="font-size:13px;color:#5eead4;margin-top:2px;">ID: ' + riderId + ' • VERIFIED RIDER ✓</div>' +
          '<div style="font-size:12px;margin-top:8px;opacity:0.92;">ఫోన్: ' + currentPhone + ' | DL: ' + (k.dlNo || '--') + '</div>' +
        '</div>' +
        '<label>ఫోటో అప్‌డేట్ చేయండి:</label>' +
        '<input type="file" accept="image/*" onchange="updateIdPhoto(this)" />'
      );
    }

    function updateIdPhoto(input) {
      if (input.files && input.files[0]) {
        compressImage(input.files[0], function(dataUrl) {
          try { localStorage.setItem('VEGA_PHOTO_' + currentPhone, dataUrl); } catch (e) {}
          var p1 = document.getElementById('idModalPhoto');
          var p2 = document.getElementById('drawerAvatar');
          if (p1) p1.src = dataUrl;
          if (p2) p2.src = dataUrl;
        });
      }
    }

    function openConditionsModal() {
      toggleDrawer(false);
      openModal('📋 రైడర్ కండిషన్స్ (నిబంధనలు)',
        '<ul style="padding-left:18px;line-height:1.8;">' +
        '<li><strong>హెల్మెట్ & భద్రత:</strong> డ్యూటీలో ఉన్నప్పుడు హెల్మెట్ మరియు ట్రాఫిక్ నిబంధనలు తప్పనిసరిగా పాటించాలి.</li>' +
        '<li><strong>సమయపాలన:</strong> ఆర్డర్ యాక్సెప్ట్ చేసిన తర్వాత సమయానికి కస్టమర్‌కు డెలివరీ చేయాలి.</li>' +
        '<li><strong>మర్యాదపూర్వక ప్రవర్తన:</strong> కస్టమర్లు మరియు షాప్ యజమానులతో మర్యాదగా మాట్లాడాలి.</li>' +
        '<li><strong>క్యాష్ / పేమెంట్:</strong> COD డబ్బును నిబంధనల ప్రకారం సకాలంలో సెటిల్ చేయాలి.</li>' +
        '<li><strong>విత్‌డ్రా రూల్:</strong> కనీసం 50% వాలెట్ క్యాప్ ఉంటేనే విత్‌డ్రా అనుమతి ఉంటుంది.</li>' +
        '<li><strong>నిజాయితీ:</strong> నకిలీ డాక్యుమెంట్లు లేదా తప్పుడు డెలివరీ స్టేటస్ పెడితే ఐడి బ్లాక్ చేయబడుతుంది.</li>' +
        '</ul>'
      );
    }

    // In-App Help AI Auto-Chat + Admin Complaint Sync
    function getSupportHistory() {
      var key = 'VEGA_CHAT_' + (currentPhone || 'guest');
      try {
        var arr = JSON.parse(localStorage.getItem(key) || '[]');
        if (!arr.length) {
          arr = [{ sender: 'ai', text: 'నమస్కారం! నేను మీ AI సపోర్ట్ అసిస్టెంట్‌ని. ఆర్డర్లు, వాలెట్, విత్‌డ్రా లేదా ఏదైనా కంప్లైంట్ ఉంటే ఇక్కడే మెసేజ్ చేయండి — మీ కంప్లైంట్ అడ్మిన్‌కు కూడా వెళ్తుంది.' }];
        }
        return arr;
      } catch (e) { return []; }
    }

    function saveSupportMessage(sender, text) {
      var key = 'VEGA_CHAT_' + (currentPhone || 'guest');
      var arr = getSupportHistory();
      arr.push({ sender: sender, text: text, time: new Date().toLocaleTimeString() });
      localStorage.setItem(key, JSON.stringify(arr));

      if (sender === 'user') {
        try {
          if (typeof firebase !== 'undefined' && firebase.database) {
            firebase.database().ref('supportTickets').push({
              phone: currentPhone || 'guest',
              name: (currentKyc && currentKyc.firstName) ? (currentKyc.firstName + ' ' + (currentKyc.lastName || '')) : 'Rider',
              message: text,
              status: 'OPEN',
              timestamp: Date.now()
            });
          }
        } catch (e) {}
      }
    }

    function generateAiReply(text) {
      var q = text.toLowerCase();
      if (q.includes('withdraw') || q.includes('విత్') || q.includes('wallet') || q.includes('వాలెట్') || q.includes('payment') || q.includes('డబ్బు')) {
        return '💰 మీ వాలెట్ నుండి విత్‌డ్రా చేయడానికి కనీసం 50% క్యాప్ ఉండాలి. UPI లేదా 2-కాలమ్ Bank A/C + IFSC ఇచ్చి విత్‌డ్రా చేయవచ్చు. మీ కంప్లైంట్ అడ్మిన్‌కు పంపబడింది.';
      }
      if (q.includes('order') || q.includes('ఆర్డర్') || q.includes('gps') || q.includes('otp')) {
        return '📦 మీరు ON లో ఉన్నప్పుడు లైవ్ ఆర్డర్ రాడార్‌లో ఆర్డర్లు కనిపిస్తాయి. రెస్టారెంట్/కస్టమర్ GPS బటన్ నొక్కి రూట్ చూడవచ్చు. ఈ సమస్యను అడ్మిన్‌కు కూడా ఫార్వర్డ్ చేశాము.';
      }
      if (q.includes('kyc') || q.includes('doc') || q.includes('డాక్యుమెంట్') || q.includes('verify') || q.includes('వెరిఫై')) {
        return '🪪 మీ డాక్యుమెంట్లు అప్‌లోడ్ చేసిన తర్వాత అడ్మిన్ పరిశీలించి ఆమోదిస్తారు. మీ రిక్వెస్ట్ అడ్మిన్ ప్యానెల్‌కు పంపబడింది.';
      }
      return '✅ మీ మెసేజ్ & కంప్లైంట్ నమోదు చేయబడింది! అడ్మిన్ విభాగంలో ఇది వెంటనే కనిపిస్తుంది మరియు త్వరలో పరిష్కరించబడుతుంది.';
    }

    function renderChatMessages() {
      var box = document.getElementById('supportChatBox');
      if (!box) return;
      var arr = getSupportHistory();
      box.innerHTML = arr.map(function(m) {
        return '<div class="chat-msg ' + (m.sender === 'user' ? 'chat-user' : 'chat-ai') + '">' + m.text + '</div>';
      }).join('');
      box.scrollTop = box.scrollHeight;
    }

    function sendSupportChat(quickText) {
      var inp = document.getElementById('supportChatInput');
      var txt = (quickText || (inp ? inp.value : '')).trim();
      if (!txt) return;
      if (inp && !quickText) inp.value = '';
      saveSupportMessage('user', txt);
      renderChatMessages();

      setTimeout(function() {
        var reply = generateAiReply(txt);
        saveSupportMessage('ai', reply);
        renderChatMessages();
      }, 350);
    }

    function openSupport() {
      toggleDrawer(false);
      openModal('🎧 హెల్ప్ & AI సపోర్ట్ చాట్',
        '<div class="chip-row">' +
          '<button class="chip" onclick="sendSupportChat(\'ఆర్డర్ సమస్య ఉంది\')">ఆర్డర్ సమస్య</button>' +
          '<button class="chip" onclick="sendSupportChat(\'వాలెట్ / విత్‌డ్రా కావాలి\')">వాలెట్ / విత్‌డ్రా</button>' +
          '<button class="chip" onclick="sendSupportChat(\'KYC వెరిఫికేషన్ కాలేదు\')">KYC సమస్య</button>' +
        '</div>' +
        '<div id="supportChatBox" class="chat-box"></div>' +
        '<div class="chat-input-row">' +
          '<input id="supportChatInput" type="text" placeholder="మీ సమస్య లేదా కంప్లైంట్ టైప్ చేయండి..." onkeydown="if(event.key===\'Enter\') sendSupportChat()" />' +
          '<button class="btn" style="width:auto;margin-top:0;padding:0 16px;" onclick="sendSupportChat()">పంపు</button>' +
        '</div>'
      );
      renderChatMessages();
    }

    function switchTab(tab) {
      ['home', 'slots', 'promos', 'earnings', 'history'].forEach(function(t) {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
      });
      document.querySelectorAll('.nav-item').forEach(function(btn) {
        btn.classList.toggle('active', btn.dataset.tab === tab);
      });
    }

    function toggleDrawer(open) {
      document.getElementById('sideDrawer').classList.toggle('hidden', !open);
      document.getElementById('drawerOverlay').classList.toggle('hidden', !open);
    }

    function openModal(title, html) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = html;
      document.getElementById('infoModal').classList.remove('hidden');
    }
    function closeModal() { document.getElementById('infoModal').classList.add('hidden'); }

    function showRateCard() {
      toggleDrawer(false);
      openModal('💵 Rate Card',
        '<p>• బేస్ ఫెయిర్: ₹25 (మొదటి 2 కి.మీ)<br>• అదనపు కి.మీ: ₹8 / కి.మీ<br>• పీక్ అవర్ బోనస్: +₹15 ప్రతి ఆర్డర్‌కు<br>• డైలీ ఇన్సెంటివ్: 5 ఆర్డర్లకు ₹30, 10 ఆర్డర్లకు ₹100</p>'
      );
    }

    function showDocsModal() {
      toggleDrawer(false);
      var k = currentKyc || {};
      openModal('📄 వెరిఫైడ్ డాక్యుమెంట్లు',
        '<p><strong>పేరు:</strong> ' + (k.firstName || '') + ' ' + (k.lastName || '') + '<br>' +
        '<strong>DL:</strong> ' + (k.dlNo || '--') + '<br>' +
        '<strong>RC:</strong> ' + (k.rcNo || '--') + '<br>' +
        '<strong>Aadhaar:</strong> ' + (k.aadhaarNo || '--') + '<br>' +
        '<strong>PAN:</strong> ' + (k.panNo || '--') + '<br>' +
        '<strong>Bank A/C:</strong> ' + (k.bankAcc || '--') + ' (' + (k.bankIfsc || '--') + ')</p>'
      );
    }

    function bookSlot(btn) {
      btn.textContent = 'Booked ✓';
      btn.className = 'badge badge-ok';
    }

    function shareReferral() {
      var msg = 'డెలివరీ రైడర్‌గా జాయిన్ అవ్వండి! https://vegadrop.in/rider.html';
      if (navigator.share) { navigator.share({ title: 'Rider Portal', text: msg }); }
      else { window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); }
    }

    function handleLogout() {
      toggleDrawer(false);
      localStorage.removeItem('VEGA_RIDER_PERSIST_PHONE');
      if (VegaCore.auth && VegaCore.auth.logout) VegaCore.auth.logout();
      location.reload();
    }
  </script>
</body>
</html>
