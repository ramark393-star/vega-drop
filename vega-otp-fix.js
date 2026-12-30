;(function () {
  var OTP_TTL_MS = 120000;
  function setTtl() {
    if (window.VEGADROP_OTP_CONFIG) {
      window.VEGADROP_OTP_CONFIG.otpTtlMs = OTP_TTL_MS;
    }
  }
  setTtl();

  function isTe(el) {
    return (el && /[\u0C00-\u0C7F]/.test(el.textContent || '')) || localStorage.getItem('vega_lang') === 'te';
  }

  function enhanceOtpWidget(otpInput) {
    var wrap = otpInput && otpInput.parentElement;
    if (!wrap || wrap.dataset.vegaOtpUx === '1') return;
    var btns = wrap.querySelectorAll('button');
    var sendBtn = null, verifyBtn = null;
    for (var i = 0; i < btns.length; i++) {
      var tx = (btns[i].textContent || '').trim();
      if (/send\s*otp|resend\s*otp|OTP\s*పంపండి|మళ్ళీ/i.test(tx)) sendBtn = btns[i];
      else if (/verify|వెరిఫై/i.test(tx)) verifyBtn = btns[i];
    }
    if (!sendBtn || !verifyBtn) return;

    wrap.dataset.vegaOtpUx = '1';
    var statusEl = wrap.querySelector('div');
    if (!statusEl) {
      statusEl = document.createElement('div');
      statusEl.style.cssText = 'width:100%;font-size:12px;color:#334155;';
      wrap.appendChild(statusEl);
    }

    var timerEl = document.createElement('div');
    timerEl.className = 'vega-otp-timer';
    timerEl.style.cssText = 'width:100%;font-size:12px;font-weight:700;color:#0284c7;display:none;';
    wrap.appendChild(timerEl);

    otpInput.style.display = 'none';
    verifyBtn.style.display = 'none';

    var timerId = null;
    var active = false;

    function clearTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function fmt(sec) {
      var m = String(Math.floor(sec / 60)).padStart(2, '0');
      var s = String(sec % 60).padStart(2, '0');
      return m + ':' + s;
    }

    function startCountdown() {
      clearTimer();
      setTtl();
      var te = isTe(sendBtn);
      var rem = 120;
      otpInput.style.display = '';
      verifyBtn.style.display = '';
      otpInput.disabled = false;
      verifyBtn.disabled = false;
      sendBtn.disabled = true;
      timerEl.style.display = 'block';
      timerEl.style.color = '#0284c7';
      timerEl.textContent = (te ? 'OTP గడువు: ' : 'OTP expires in ') + fmt(rem);

      timerId = setInterval(function () {
        rem -= 1;
        if (rem <= 0) {
          clearTimer();
          timerEl.style.color = '#dc2626';
          timerEl.textContent = te
            ? '00:00 — OTP గడువు ముగిసింది. Resend OTP నొక్కండి.'
            : '00:00 — OTP expired. Click Resend OTP.';
          sendBtn.disabled = false;
          sendBtn.textContent = te ? 'Resend OTP (మళ్ళీ పంపండి)' : 'Resend OTP';
          return;
        }
        timerEl.textContent = (te ? 'OTP గడువు: ' : 'OTP expires in ') + fmt(rem);
      }, 1000);
    }

    var obs = new MutationObserver(function () {
      var st = (statusEl.textContent || '').trim();
      var col = (statusEl.style.color || '').toLowerCase();
      var isGreen = col === '#15803d' || col.indexOf('21, 128, 61') !== -1;

      if (/verified|వెరిఫై అయింది/i.test(st)) {
        clearTimer();
        timerEl.style.display = 'none';
        return;
      }

      if (active && isGreen && /otp\s*sent|OTP\s*పంపబడింది/i.test(st)) {
        active = false;
        startCountdown();
      }
    });
    obs.observe(statusEl, { childList: true, characterData: true, subtree: true, attributes: true });

    sendBtn.addEventListener('click', function () {
      setTtl();
      active = true;
    }, true);
  }

  function scanAll() {
    setTtl();
    var inputs = document.querySelectorAll('input[maxlength="6"], input[placeholder*="OTP"]');
    for (var i = 0; i < inputs.length; i++) {
      enhanceOtpWidget(inputs[i]);
    }
  }

  function bootOtpUx() {
    scanAll();
    if (document.body) {
      var bodyObs = new MutationObserver(scanAll);
      bodyObs.observe(document.body, { childList: true, subtree: true });
    }
    setTimeout(scanAll, 300);
    setTimeout(scanAll, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootOtpUx);
  } else {
    bootOtpUx();
  }
})();
