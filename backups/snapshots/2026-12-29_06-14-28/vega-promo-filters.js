(function (global) {
  'use strict';

  var STYLE_ID = 'vega-promo-filters-styles';
  var EVENT_NAME = 'vega:quick-filter';

  var DEFAULT_PROMOS = [
    {
      id: 'vd-promo-1',
      badge: 'వేగా డ్రాప్ ఆఫర్ • VEGA DROP',
      title: 'మొదటి ఆర్డర్‌పై 25% తగ్గింపు',
      subtitle: 'Vega Drop Express • Maddineni Technologies ద్వారా వేగవంతమైన డెలివరీ',
      cta: 'ఇప్పుడే ఆర్డర్ చేయండి',
      route: '#offers',
      theme: 'primary'
    },
    {
      id: 'vd-promo-2',
      badge: 'ఫాస్ట్ డెలివరీ • 20 నిమిషాల్లో',
      title: 'జీరో డెలివరీ ఫీజు — వేగా ప్లస్',
      subtitle: 'మీ దగ్గరలోని స్టోర్ల నుండి తాజా సరుకులు & ఆహారం నేరుగా ఇంటికి',
      cta: 'డీల్స్ చూడండి',
      route: '#fast-delivery',
      theme: 'amber'
    },
    {
      id: 'vd-promo-3',
      badge: 'MADDINENI TECHNOLOGIES',
      title: 'సూపర్ సేవింగ్స్ వీకెండ్ బజార్',
      subtitle: 'ప్రతి కొనుగోలుపై వేగా క్యాష్‌బ్యాక్ & ప్రత్యేక డిస్కౌంట్లు పొందండి',
      cta: 'క్యాష్‌బ్యాక్ పొందండి',
      route: '#cashback',
      theme: 'deep'
    }
  ];

  var DEFAULT_PILLS = [
    { id: 'discount', label: 'తగ్గింపు (Discount)', icon: '🏷️', type: 'toggle' },
    { id: 'fast-delivery', label: 'ఫాస్ట్ డెలివరీ (Fast Delivery)', icon: '⚡', type: 'toggle' },
    { id: 'filter', label: 'ఫిల్టర్ (Filter)', icon: '🎛️', type: 'sheet' },
    { id: 'sort', label: 'సార్ట్ (Sort)', icon: '↕️', type: 'dropdown' },
    { id: 'rating', label: 'రేటింగ్ (Rating)', icon: '⭐', type: 'toggle' }
  ];

  var SORT_OPTIONS = [
    { id: 'relevance', label: 'ప్రాధాన్యత (Relevance)' },
    { id: 'fast-delivery', label: 'వేగవంతమైన డెలివరీ (Fastest)' },
    { id: 'rating-high', label: 'అత్యధిక రేటింగ్ (Top Rated)' },
    { id: 'discount-high', label: 'ఎక్కువ తగ్గింపు (Best Discount)' },
    { id: 'price-low', label: 'తక్కువ ధర నుండి (Price: Low to High)' }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.vd-pf-wrapper{width:100%;box-sizing:border-box;font-family:var(--vd-font-sans,system-ui,-apple-system,sans-serif);}',
      '.vd-promo-section{position:relative;width:100%;margin-bottom:12px;}',
      '.vd-promo-track{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:4px 2px 10px;-ms-overflow-style:none;scrollbar-width:none;}',
      '.vd-promo-track::-webkit-scrollbar{display:none;}',
      '.vd-promo-card{flex:0 0 88%;max-width:440px;scroll-snap-align:center;border-radius:var(--vd-radius-lg,16px);padding:16px 18px;color:#fff;background:var(--vd-gradient-primary,linear-gradient(135deg,#ff6b00 0%,#ff8c1a 100%));box-shadow:var(--vd-shadow-sm,0 4px 14px rgba(255,107,0,0.22));display:flex;flex-direction:column;justify-content:space-between;min-height:132px;box-sizing:border-box;position:relative;overflow:hidden;cursor:pointer;transition:transform .2s ease;}',
      '.vd-promo-card:active{transform:scale(0.985);}',
      '.vd-promo-card[data-theme="amber"]{background:linear-gradient(135deg,#f97316 0%,#fb923c 100%);}',
      '.vd-promo-card[data-theme="deep"]{background:linear-gradient(135deg,#ea580c 0%,#c2410c 100%);}',
      '.vd-promo-badge{display:inline-flex;align-items:center;width:fit-content;font-size:11px;font-weight:700;letter-spacing:.3px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.22);color:#fff;margin-bottom:8px;backdrop-filter:blur(4px);}',
      '.vd-promo-title{margin:0 0 4px;font-size:18px;font-weight:800;line-height:1.25;color:#fff;}',
      '.vd-promo-sub{margin:0 0 12px;font-size:12.5px;line-height:1.4;color:rgba(255,255,255,0.92);}',
      '.vd-promo-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.vd-promo-cta{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:none;background:#fff;color:var(--vd-orange-500,#ff6b00);font-size:12.5px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.12);}',
      '.vd-promo-dots{display:flex;justify-content:center;align-items:center;gap:6px;margin-top:4px;}',
      '.vd-promo-dot{width:7px;height:7px;border-radius:999px;border:none;padding:0;background:rgba(255,107,0,0.28);cursor:pointer;transition:all .25s ease;}',
      '.vd-promo-dot.is-active{width:20px;background:var(--vd-orange-500,#ff6b00);}',
      '.vd-pills-bar{position:relative;width:100%;}',
      '.vd-pills-scroll{display:flex;align-items:center;gap:8px;overflow-x:auto;padding:4px 2px 8px;-ms-overflow-style:none;scrollbar-width:none;}',
      '.vd-pills-scroll::-webkit-scrollbar{display:none;}',
      '.vd-pill-btn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,107,0,0.22);background:var(--vd-bg-surface,#ffffff);color:#1f2937;font-size:13px;font-weight:600;cursor:pointer;box-shadow:var(--vd-shadow-sm,0 1px 4px rgba(0,0,0,0.06));transition:all .2s ease;white-space:nowrap;}',
      '.vd-pill-btn:hover{border-color:var(--vd-orange-500,#ff6b00);}',
      '.vd-pill-btn.is-active{background:var(--vd-gradient-primary,linear-gradient(135deg,#ff6b00 0%,#ff8c1a 100%));color:#fff;border-color:transparent;box-shadow:0 3px 10px rgba(255,107,0,0.28);}',
      '.vd-pf-popover{position:relative;margin-top:6px;background:var(--vd-bg-surface,#ffffff);border:1px solid rgba(255,107,0,0.2);border-radius:var(--vd-radius-lg,14px);box-shadow:0 10px 24px rgba(0,0,0,0.12);padding:10px;display:none;z-index:40;}',
      '.vd-pf-popover.is-open{display:block;}',
      '.vd-pf-opt-list{display:flex;flex-wrap:wrap;gap:8px;}',
      '.vd-pf-opt{padding:7px 12px;border-radius:999px;border:1px solid #e5e7eb;background:#f9fafb;color:#111827;font-size:12.5px;font-weight:600;cursor:pointer;}',
      '.vd-pf-opt.is-selected{background:rgba(255,107,0,0.12);border-color:var(--vd-orange-500,#ff6b00);color:var(--vd-orange-500,#ff6b00);}'
    ].join('');
    document.head.appendChild(style);
  }

  var state = {
    activeFilters: {},
    selectedSort: 'relevance',
    currentSlide: 0,
    autoSlideTimer: null,
    autoSlideEnabled: true,
    autoSlideInterval: 4500,
    trackEl: null,
    dotsEl: null,
    popoverEl: null,
    openMenu: null
  };

  function dispatchFilterEvent(detail) {
    var payload = Object.assign({
      activeFilters: Object.assign({}, state.activeFilters),
      sort: state.selectedSort,
      timestamp: Date.now(),
      source: 'VegaPromoFilters'
    }, detail || {});

    try {
      global.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: payload }));
    } catch (e) {
      var evt = document.createEvent('CustomEvent');
      evt.initCustomEvent(EVENT_NAME, true, true, payload);
      global.dispatchEvent(evt);
    }

    if (global.VegaSyncBridge && typeof global.VegaSyncBridge.emit === 'function') {
      try {
        global.VegaSyncBridge.emit(EVENT_NAME, payload);
      } catch (_) {}
    }
    return payload;
  }

  function updateDots(index) {
    state.currentSlide = index;
    if (!state.dotsEl) return;
    var dots = state.dotsEl.querySelectorAll('.vd-promo-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('is-active', i === index);
      dots[i].setAttribute('aria-selected', i === index ? 'true' : 'false');
    }
  }

  function goToSlide(index) {
    if (!state.trackEl) return;
    var cards = state.trackEl.querySelectorAll('.vd-promo-card');
    if (!cards.length) return;
    var safeIndex = ((index % cards.length) + cards.length) % cards.length;
    var targetCard = cards[safeIndex];
    if (targetCard) {
      state.trackEl.scrollTo({
        left: targetCard.offsetLeft - state.trackEl.offsetLeft,
        behavior: 'smooth'
      });
      updateDots(safeIndex);
    }
  }

  function stopAutoSlide() {
    if (state.autoSlideTimer) {
      clearInterval(state.autoSlideTimer);
      state.autoSlideTimer = null;
    }
  }

  function startAutoSlide(intervalMs) {
    stopAutoSlide();
    if (!state.autoSlideEnabled || !state.trackEl) return;
    var ms = intervalMs || state.autoSlideInterval;
    state.autoSlideTimer = setInterval(function () {
      if (!state.trackEl) return;
      var count = state.trackEl.querySelectorAll('.vd-promo-card').length;
      if (count > 1) {
        goToSlide((state.currentSlide + 1) % count);
      }
    }, ms);
  }

  function renderPromoCarousel(container, slides, options) {
    injectStyles();
    var opts = options || {};
    var items = Array.isArray(slides) && slides.length ? slides : DEFAULT_PROMOS;
    state.autoSlideEnabled = opts.autoSlide !== false;
    state.autoSlideInterval = opts.autoSlideInterval || 4500;

    var section = document.createElement('section');
    section.className = 'vd-promo-section';
    section.setAttribute('aria-label', 'Vega Drop Promotions');

    var track = document.createElement('div');
    track.className = 'vd-promo-track';

    var dots = document.createElement('div');
    dots.className = 'vd-promo-dots';
    dots.setAttribute('role', 'tablist');

    items.forEach(function (item, idx) {
      var card = document.createElement('article');
      card.className = 'vd-promo-card';
      card.setAttribute('data-promo-id', item.id || ('promo-' + idx));
      if (item.theme) card.setAttribute('data-theme', item.theme);

      var badge = document.createElement('span');
      badge.className = 'vd-promo-badge vd-badge';
      badge.textContent = item.badge || 'VEGA DROP';

      var title = document.createElement('h3');
      title.className = 'vd-promo-title';
      title.textContent = item.title || '';

      var sub = document.createElement('p');
      sub.className = 'vd-promo-sub';
      sub.textContent = item.subtitle || '';

      var footer = document.createElement('div');
      footer.className = 'vd-promo-footer';

      var cta = document.createElement('button');
      cta.type = 'button';
      cta.className = 'vd-promo-cta';
      cta.textContent = item.cta || 'వివరాలు చూడండి';
      cta.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof opts.onPromoClick === 'function') {
          opts.onPromoClick(item, idx);
        }
        dispatchFilterEvent({ id: item.id, action: 'promo-click', promo: item });
      });

      footer.appendChild(cta);
      card.appendChild(badge);
      card.appendChild(title);
      card.appendChild(sub);
      card.appendChild(footer);
      track.appendChild(card);

      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'vd-promo-dot' + (idx === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', 'Slide ' + (idx + 1));
      dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      dot.addEventListener('click', function () {
        goToSlide(idx);
      });
      dots.appendChild(dot);
    });

    var scrollTimer = null;
    track.addEventListener('scroll', function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        var cards = track.querySelectorAll('.vd-promo-card');
        var scrollLeft = track.scrollLeft;
        var closestIdx = 0;
        var minDist = Infinity;
        for (var i = 0; i < cards.length; i++) {
          var dist = Math.abs(cards[i].offsetLeft - track.offsetLeft - scrollLeft);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = i;
          }
        }
        updateDots(closestIdx);
      }, 60);
    }, { passive: true });

    track.addEventListener('mouseenter', stopAutoSlide);
    track.addEventListener('mouseleave', function () { startAutoSlide(); });
    track.addEventListener('touchstart', stopAutoSlide, { passive: true });
    track.addEventListener('touchend', function () { startAutoSlide(); }, { passive: true });

    section.appendChild(track);
    section.appendChild(dots);
    container.appendChild(section);

    state.trackEl = track;
    state.dotsEl = dots;
    state.currentSlide = 0;
    startAutoSlide();
    return section;
  }

  function renderPopoverContent(menuType) {
    if (!state.popoverEl) return;
    state.popoverEl.innerHTML = '';
    var list = document.createElement('div');
    list.className = 'vd-pf-opt-list';

    if (menuType === 'sort') {
      SORT_OPTIONS.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vd-pf-opt' + (state.selectedSort === opt.id ? ' is-selected' : '');
        btn.textContent = opt.label;
        btn.addEventListener('click', function () {
          state.selectedSort = opt.id;
          state.popoverEl.classList.remove('is-open');
          state.openMenu = null;
          dispatchFilterEvent({ id: 'sort', action: 'sort-change', sort: opt.id });
        });
        list.appendChild(btn);
      });
    } else if (menuType === 'filter') {
      var filterChoices = [
        { id: 'discount', label: 'తగ్గింపు (Offers)' },
        { id: 'fast-delivery', label: 'ఫాస్ట్ డెలివరీ (< 25 min)' },
        { id: 'rating', label: '4.0+ రేటింగ్' },
        { id: 'clear', label: 'అన్నీ క్లియర్ చేయండి (Reset)' }
      ];
      filterChoices.forEach(function (fc) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vd-pf-opt' + (state.activeFilters[fc.id] ? ' is-selected' : '');
        btn.textContent = fc.label;
        btn.addEventListener('click', function () {
          if (fc.id === 'clear') {
            clearFilters();
          } else {
            setActiveFilter(fc.id, !state.activeFilters[fc.id]);
          }
          state.popoverEl.classList.remove('is-open');
          state.openMenu = null;
        });
        list.appendChild(btn);
      });
    }
    state.popoverEl.appendChild(list);
  }

  function renderQuickFilters(container, pills, options) {
    injectStyles();
    var opts = options || {};
    var items = Array.isArray(pills) && pills.length ? pills : DEFAULT_PILLS;

    var bar = document.createElement('div');
    bar.className = 'vd-pills-bar';
    bar.setAttribute('aria-label', 'Quick Filters');

    var scroll = document.createElement('div');
    scroll.className = 'vd-pills-scroll';

    var popover = document.createElement('div');
    popover.className = 'vd-pf-popover';
    state.popoverEl = popover;

    items.forEach(function (pill) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vd-pill-btn' + (state.activeFilters[pill.id] ? ' is-active' : '');
      btn.setAttribute('data-filter-id', pill.id);
      btn.setAttribute('aria-pressed', state.activeFilters[pill.id] ? 'true' : 'false');
      btn.textContent = (pill.icon ? pill.icon + ' ' : '') + pill.label;

      btn.addEventListener('click', function () {
        if (pill.type === 'dropdown' || pill.type === 'sheet') {
          var willOpen = state.openMenu !== pill.id;
          state.openMenu = willOpen ? pill.id : null;
          if (willOpen) {
            renderPopoverContent(pill.id);
            popover.classList.add('is-open');
          } else {
            popover.classList.remove('is-open');
          }
          dispatchFilterEvent({ id: pill.id, action: 'menu-toggle', open: willOpen });
        } else {
          var nextActive = !state.activeFilters[pill.id];
          setActiveFilter(pill.id, nextActive);
        }
        if (typeof opts.onFilterChange === 'function') {
          opts.onFilterChange(getActiveFilters(), state.selectedSort);
        }
      });

      scroll.appendChild(btn);
    });

    bar.appendChild(scroll);
    bar.appendChild(popover);
    container.appendChild(bar);
    return bar;
  }

  function syncPillButtons() {
    var btns = document.querySelectorAll('.vd-pill-btn[data-filter-id]');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-filter-id');
      var active = !!state.activeFilters[id];
      btns[i].classList.toggle('is-active', active);
      btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function setActiveFilter(id, active) {
    if (active) {
      state.activeFilters[id] = true;
    } else {
      delete state.activeFilters[id];
    }
    syncPillButtons();
    return dispatchFilterEvent({ id: id, active: !!active, action: 'toggle' });
  }

  function clearFilters() {
    state.activeFilters = {};
    state.selectedSort = 'relevance';
    syncPillButtons();
    return dispatchFilterEvent({ id: 'all', active: false, action: 'clear' });
  }

  function getActiveFilters() {
    return Object.keys(state.activeFilters).filter(function (k) {
      return !!state.activeFilters[k];
    });
  }

  function mount(target, options) {
    injectStyles();
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return null;
    var opts = options || {};
    el.innerHTML = '';
    var wrapper = document.createElement('div');
    wrapper.className = 'vd-pf-wrapper';
    renderPromoCarousel(wrapper, opts.promos, opts);
    renderQuickFilters(wrapper, opts.pills, opts);
    el.appendChild(wrapper);
    return wrapper;
  }

  function destroy() {
    stopAutoSlide();
    state.trackEl = null;
    state.dotsEl = null;
    state.popoverEl = null;
    state.openMenu = null;
  }

  global.VegaPromoFilters = {
    mount: mount,
    renderPromoCarousel: renderPromoCarousel,
    renderQuickFilters: renderQuickFilters,
    getActiveFilters: getActiveFilters,
    setActiveFilter: setActiveFilter,
    clearFilters: clearFilters,
    goToSlide: goToSlide,
    startAutoSlide: startAutoSlide,
    stopAutoSlide: stopAutoSlide,
    destroy: destroy,
    EVENT_NAME: EVENT_NAME
  };

  document.addEventListener('DOMContentLoaded', function () {
    var autoTarget = document.querySelector('[data-vega-promo-filters]');
    if (autoTarget) {
      mount(autoTarget);
    }
  });
})(window);
