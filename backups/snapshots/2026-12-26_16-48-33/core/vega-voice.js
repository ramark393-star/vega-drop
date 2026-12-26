(function (global) {
  'use strict';

  var state = {
    role: 'customer',
    lang: 'en-IN',
    listening: false,
    recognition: null,
    initialized: false
  };

  var RESTRICTED_KEYWORDS = [
    'place order', 'confirm order', 'buy now', 'checkout', 'pay now', 'make payment',
    'send payment', 'withdraw', 'withdrawal', 'payout', 'transfer money', 'upi pay',
    'ఆర్డర్ చేయండి', 'ఆర్డర్ పెట్టు', 'చెల్లించండి', 'పేమెంట్', 'విత్‌డ్రా', 'డబ్బులు తీయండి'
  ];

  function isTeluguText(text) {
    return /[\u0C00-\u0C7F]/.test(String(text || ''));
  }

  function requiresManualConfirmation(transcript) {
    var t = String(transcript || '').toLowerCase();
    for (var i = 0; i < RESTRICTED_KEYWORDS.length; i++) {
      if (t.indexOf(RESTRICTED_KEYWORDS[i]) !== -1) return true;
    }
    return false;
  }

  function ensureBar() {
    if (document.getElementById('vd-voice-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'vd-voice-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Vega Voice Assistant');
    bar.style.cssText = 'position:sticky;top:0;z-index:9990;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;background:linear-gradient(90deg,#0f172a,#1e293b);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;font-size:12px;border-bottom:1px solid rgba(56,189,248,0.35);';
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
        '<span id="vd-voice-pulse" style="width:9px;height:9px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;flex-shrink:0;"></span>' +
        '<span id="vd-voice-status" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Hi Vega Drop / హాయ్ వేగా డ్రాప్</span>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
        '<button type="button" id="vd-voice-lang" style="background:#334155;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:3px 7px;font-size:11px;cursor:pointer;">EN/తె</button>' +
        '<button type="button" id="vd-voice-mic" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-size:11px;font-weight:600;cursor:pointer;">Mic</button>' +
      '</div>';

    if (document.body.firstChild) {
      document.body.insertBefore(bar, document.body.firstChild);
    } else {
      document.body.appendChild(bar);
    }

    var micBtn = document.getElementById('vd-voice-mic');
    var langBtn = document.getElementById('vd-voice-lang');
    if (micBtn) {
      micBtn.addEventListener('click', function () {
        VegaVoice.listen();
      });
    }
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        state.lang = state.lang === 'en-IN' ? 'te-IN' : 'en-IN';
        setStatus(state.lang === 'te-IN' ? 'భాష: తెలుగు (హాయ్ వేగా డ్రాప్)' : 'Lang: English (Hi Vega Drop)');
      });
    }
  }

  function setStatus(msg, active) {
    var el = document.getElementById('vd-voice-status');
    var pulse = document.getElementById('vd-voice-pulse');
    if (el) el.textContent = msg;
    if (pulse) {
      pulse.style.background = active ? '#22c55e' : '#38bdf8';
      pulse.style.boxShadow = active ? '0 0 12px #22c55e' : '0 0 8px #38bdf8';
    }
  }

  function tryNavigateSection(keywords) {
    var candidates = document.querySelectorAll('button, a, [data-tab], [data-nav]');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      var label = (el.textContent || el.getAttribute('aria-label') || '').toLowerCase();
      for (var k = 0; k < keywords.length; k++) {
        if (label.indexOf(keywords[k]) !== -1) {
          el.click();
          return true;
        }
      }
    }
    return false;
  }

  var VegaVoice = {
    init: function (role) {
      state.role = role || state.role || 'customer';
      state.initialized = true;
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ensureBar);
      } else {
        ensureBar();
      }
      return VegaVoice;
    },

    speak: function (text, lang) {
      if (!text) return false;
      var targetLang = lang || (isTeluguText(text) ? 'te-IN' : state.lang || 'en-IN');
      try {
        if (!global.speechSynthesis) return false;
        global.speechSynthesis.cancel();
        var utter = new global.SpeechSynthesisUtterance(String(text));
        utter.lang = targetLang;
        utter.rate = 1.0;
        global.speechSynthesis.speak(utter);
        return true;
      } catch (e) {
        return false;
      }
    },

    listen: function () {
      ensureBar();
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) {
        setStatus('Voice not supported on this browser / ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు', false);
        return false;
      }
      if (state.listening && state.recognition) {
        try { state.recognition.stop(); } catch (e) {}
        state.listening = false;
        setStatus('Hi Vega Drop / హాయ్ వేగా డ్రాప్', false);
        return false;
      }
      var rec = new SR();
      rec.lang = state.lang || 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      state.recognition = rec;
      state.listening = true;
      setStatus(state.lang === 'te-IN' ? 'వింటోంది... "హాయ్ వేగా డ్రాప్"' : 'Listening... "Hi Vega Drop"', true);

      rec.onresult = function (evt) {
        state.listening = false;
        var transcript = evt && evt.results && evt.results[0] && evt.results[0][0] ? evt.results[0][0].transcript : '';
        VegaVoice.routeCommand(transcript);
      };
      rec.onerror = function () {
        state.listening = false;
        setStatus('Mic error. Tap Mic to retry / మళ్లీ ప్రయత్నించండి', false);
      };
      rec.onend = function () {
        state.listening = false;
      };
      try {
        rec.start();
        return true;
      } catch (e) {
        state.listening = false;
        return false;
      }
    },

    routeCommand: function (transcript) {
      var raw = String(transcript || '').trim();
      if (!raw) return { handled: false, reason: 'empty' };
      var lower = raw.toLowerCase();

      if (requiresManualConfirmation(raw)) {
        var warnMsg = 'Security: Tap manually to confirm any order, payment, or withdrawal. / భద్రత: ఆర్డర్, చెల్లింపు లేదా విత్‌డ్రా కోసం దయచేసి స్వయంగా ట్యాప్ చేయండి.';
        setStatus(warnMsg, false);
        VegaVoice.speak(isTeluguText(raw) ? 'భద్రత కోసం దయచేసి స్వయంగా ట్యాప్ చేసి నిర్ధారించండి.' : 'For security, please tap manually to confirm any order, payment, or withdrawal.');
        return { handled: false, blocked: true, reason: 'manual_confirmation_required' };
      }

      if (lower.indexOf('hi vega drop') !== -1 || raw.indexOf('హాయ్ వేగా డ్రాప్') !== -1) {
        var greet = isTeluguText(raw) ? 'నమస్కారం! వేగా డ్రాప్ సహాయం సిద్ధంగా ఉంది.' : 'Hi! Vega Drop voice navigation is ready.';
        setStatus(greet, false);
        VegaVoice.speak(greet);
        return { handled: true, action: 'wake' };
      }

      var routes = [
        { keys: ['order', 'orders', 'ఆర్డర్', 'ఆర్డర్లు'], label: 'Orders' },
        { keys: ['wallet', 'earnings', 'వాలెట్', 'ఆదాయం'], label: 'Wallet' },
        { keys: ['support', 'help', 'సహాయం', 'సపోర్ట్'], label: 'Support' },
        { keys: ['menu', 'items', 'products', 'మెనూ'], label: 'Menu' },
        { keys: ['profile', 'account', 'ప్రొఫైల్'], label: 'Profile' },
        { keys: ['home', 'dashboard', 'హోమ్'], label: 'Home' }
      ];

      for (var i = 0; i < routes.length; i++) {
        var r = routes[i];
        for (var j = 0; j < r.keys.length; j++) {
          if (lower.indexOf(r.keys[j]) !== -1 || raw.indexOf(r.keys[j]) !== -1) {
            var navigated = tryNavigateSection(r.keys);
            var msg = navigated
              ? ('Opening ' + r.label + ' (' + state.role + ')')
              : (r.label + ' section not found on this screen');
            setStatus(msg, false);
            return { handled: navigated, action: 'navigate', target: r.label };
          }
        }
      }

      setStatus('Heard: ' + raw, false);
      return { handled: false, transcript: raw };
    },

    requiresManualConfirmation: requiresManualConfirmation
  };

  global.VegaVoice = VegaVoice;
})(window);
