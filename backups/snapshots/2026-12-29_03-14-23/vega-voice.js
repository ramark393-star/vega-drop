(function (global) {
  'use strict';

  var ROUTES = {
    customer: 'customer.html',
    order: 'customer.html',
    rider: 'rider.html',
    delivery: 'rider.html',
    shop: 'shop.html',
    store: 'shop.html',
    admin: 'admin.html',
    support: 'support.html',
    help: 'support.html',
    hiring: 'hiring.html',
    job: 'hiring.html',
    ads: 'ads-auto.html',
    promo: 'ads-auto.html',
    home: 'index.html'
  };

  var recognition = null;
  var listening = false;

  function getSpeechLang() {
    var lang = (global.VegaI18n && global.VegaI18n.getLang && global.VegaI18n.getLang()) || 'en';
    if (lang === 'te') return 'te-IN';
    if (lang === 'hi') return 'hi-IN';
    return 'en-IN';
  }

  function speak(text) {
    if (!('speechSynthesis' in global) || !text) return;
    try {
      global.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = getSpeechLang();
      utter.rate = 1.0;
      global.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function handleTranscript(rawText) {
    var text = String(rawText || '').trim().toLowerCase();
    if (!text) return { handled: false, transcript: '' };

    if (typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('vega:voice-command', {
        detail: { transcript: text, channel: text.indexOf('ondc') !== -1 ? 'ONDC' : 'VEGA_APP' }
      }));
    }

    var keys = Object.keys(ROUTES);
    for (var i = 0; i < keys.length; i++) {
      if (text.indexOf(keys[i]) !== -1) {
        var dest = ROUTES[keys[i]];
        if (keys[i] === 'admin' && !localStorage.getItem('vega_admin_session')) {
          speak('Admin verification required before opening admin portal.');
          return { handled: false, blocked: true, transcript: text };
        }
        speak('Opening ' + keys[i]);
        global.location.href = dest;
        return { handled: true, destination: dest, transcript: text };
      }
    }
    return { handled: false, transcript: text };
  }

  function startListening(onResult, onError) {
    var SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (onError) onError('Speech recognition not supported in this browser.');
      return false;
    }
    if (listening && recognition) {
      stopListening();
    }
    recognition = new SpeechRec();
    recognition.lang = getSpeechLang();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    listening = true;

    recognition.onresult = function (evt) {
      var transcript = (evt.results && evt.results[0] && evt.results[0][0] && evt.results[0][0].transcript) || '';
      var outcome = handleTranscript(transcript);
      if (onResult) onResult(outcome);
    };
    recognition.onerror = function (evt) {
      listening = false;
      if (onError) onError((evt && evt.error) || 'Voice error');
    };
    recognition.onend = function () {
      listening = false;
    };
    recognition.start();
    return true;
  }

  function stopListening() {
    listening = false;
    if (recognition) {
      try { recognition.stop(); } catch (e) {}
    }
  }

  function mountMicButton(containerId) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Voice';
    btn.style.cssText = 'background:rgb(19,26,43);color:rgb(255,107,0);border:1px solid rgba(255,107,0,0.4);border-radius:10px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;';
    btn.onclick = function () {
      if (listening) {
        stopListening();
        btn.textContent = 'Voice';
        return;
      }
      btn.textContent = 'Listening...';
      startListening(function () {
        btn.textContent = 'Voice';
      }, function () {
        btn.textContent = 'Voice';
      });
    };
    el.appendChild(btn);
  }

  global.VegaVoice = {
    ROUTES: ROUTES,
    speak: speak,
    handleTranscript: handleTranscript,
    startListening: startListening,
    stopListening: stopListening,
    mountMicButton: mountMicButton
  };
})(window);
