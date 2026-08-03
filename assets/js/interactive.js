/* ==========================================================================
   TVA Motors — interactive layer
   Every widget below is opt-in via data attributes, so this file is safe to
   load on every page. Missing hooks are simply skipped.
   ========================================================================== */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function icons() { if (window.lucide) window.lucide.createIcons(); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function store(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota / private mode */ }
  }

  /* ------------------------------------------------------------------ toasts */

  var toastStack;
  function toast(message, kind) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'toast-stack';
      document.body.appendChild(toastStack);
    }
    var glyph = kind === 'ok' ? 'check' : kind === 'error' ? 'alert-triangle' : 'info';
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<span class="toast__icon"><i data-lucide="' + glyph + '" class="w-4 h-4"></i></span>' +
      '<span>' + message + '</span>';
    toastStack.appendChild(el);
    icons();
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    setTimeout(function () {
      el.classList.remove('is-in');
      setTimeout(function () { el.remove(); }, 500);
    }, 3600);
  }

  /* --------------------------------------------------- scroll progress + nav */

  function scrollChrome() {
    var bar = document.createElement('div');
    bar.id = 'scroll-progress';
    document.body.appendChild(bar);

    var top = document.createElement('button');
    top.id = 'back-to-top';
    top.type = 'button';
    top.setAttribute('aria-label', 'Back to top');
    top.innerHTML = '<i data-lucide="arrow-up" class="w-5 h-5"></i>';
    document.body.appendChild(top);
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    var nav = $('header.site-nav');
    var ticking = false;

    function update() {
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
      if (nav) nav.classList.toggle('is-stuck', y > 40);
      top.classList.toggle('is-visible', y > 600);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
    icons();
  }

  /* ------------------------------------------------------- headline reveal */

  function splitHeadlines() {
    $$('[data-split]').forEach(function (el) {
      // Each direct line is wrapped so it can slide up from behind a mask.
      var lines = el.innerHTML.split(/<br\s*\/?>/i);
      el.innerHTML = lines
        .map(function (line) { return '<span class="split-line"><span>' + line + '</span></span>'; })
        .join('');
      var delay = 0;
      $$('.split-line > span', el).forEach(function (inner) {
        inner.style.transitionDelay = delay + 'ms';
        delay += 110;
      });
      requestAnimationFrame(function () {
        setTimeout(function () { el.classList.add('split-ready'); }, 120);
      });
    });
  }

  /* ------------------------------------------------------ pointer spotlight */

  function spotlights() {
    if (reduceMotion) return;
    $$('.spotlight').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
      });
    });
  }

  /* ------------------------------------------------------------- 3D tilt */

  function tilt() {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
    $$('[data-tilt]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-tilt')) || 7;
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform =
          'perspective(900px) rotateY(' + (px * strength) + 'deg) rotateX(' +
          (-py * strength) + 'deg) translateY(-6px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* --------------------------------------------------------- magnetic pull */

  function magnetic() {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
    $$('[data-magnetic]').forEach(function (el) {
      el.classList.add('magnetic');
      var pull = parseFloat(el.getAttribute('data-magnetic')) || 10;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        el.style.transform = 'translate(' + (x * pull) + 'px,' + (y * pull * 0.6) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* -------------------------------------------------------- number counters */

  function counters() {
    var targets = $$('[data-count]');
    if (!targets.length) return;

    function run(el) {
      var end = parseFloat(el.getAttribute('data-count')) || 0;
      var prefix = el.getAttribute('data-prefix') || '';
      var suffix = el.getAttribute('data-suffix') || '';
      var group = el.getAttribute('data-group') !== 'false';
      var duration = parseInt(el.getAttribute('data-duration'), 10) || 1800;

      if (reduceMotion) {
        el.textContent = prefix + (group ? end.toLocaleString('en-US') : end) + suffix;
        return;
      }
      var start = performance.now();
      (function step(now) {
        var t = clamp((now - start) / duration, 0, 1);
        var eased = 1 - Math.pow(1 - t, 4);
        var value = Math.round(end * eased);
        el.textContent = prefix + (group ? value.toLocaleString('en-US') : value) + suffix;
        if (t < 1) requestAnimationFrame(step);
      })(start);
    }

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    targets.forEach(function (el) { obs.observe(el); });
  }

  /* ------------------------------------------------------------- meters */

  function meters() {
    var fills = $$('.meter__fill[data-value]');
    if (!fills.length) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.width = clamp(parseFloat(entry.target.getAttribute('data-value')), 0, 100) + '%';
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    fills.forEach(function (el) { obs.observe(el); });
  }

  /* -------------------------------------------------------------- marquee */

  function marquees() {
    $$('.marquee').forEach(function (el) {
      var track = $('.marquee__track', el);
      if (!track || track.dataset.cloned) return;
      var clone = track.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      el.appendChild(clone);
      track.dataset.cloned = '1';
    });
  }

  /* ------------------------------------------------------------- carousel */

  function carousels() {
    $$('[data-carousel]').forEach(function (root) {
      var track = $('.carousel__track', root);
      var slides = $$('.carousel__slide', track);
      if (slides.length < 2) return;

      var dots = $('.carousel__dots', root);
      var index = 0;
      var timer = null;
      var interval = parseInt(root.getAttribute('data-carousel-interval'), 10) || 6000;

      slides.forEach(function (_, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel__dot';
        dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
        dot.addEventListener('click', function () { go(i); restart(); });
        if (dots) dots.appendChild(dot);
      });
      var dotEls = dots ? $$('.carousel__dot', dots) : [];

      function go(i) {
        index = (i + slides.length) % slides.length;
        track.style.transform = 'translateX(' + (-index * 100) + '%)';
        dotEls.forEach(function (d, di) { d.classList.toggle('is-active', di === index); });
      }
      function restart() {
        if (timer) clearInterval(timer);
        if (reduceMotion) return;
        timer = setInterval(function () { go(index + 1); }, interval);
      }

      $$('[data-carousel-prev]', root).forEach(function (b) {
        b.addEventListener('click', function () { go(index - 1); restart(); });
      });
      $$('[data-carousel-next]', root).forEach(function (b) {
        b.addEventListener('click', function () { go(index + 1); restart(); });
      });

      // Pointer drag / swipe
      var startX = 0, delta = 0, dragging = false;
      track.addEventListener('pointerdown', function (e) {
        dragging = true; startX = e.clientX; delta = 0;
        track.classList.add('is-dragging');
        track.setPointerCapture(e.pointerId);
      });
      track.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        delta = e.clientX - startX;
        track.style.transform =
          'translateX(calc(' + (-index * 100) + '% + ' + delta + 'px))';
      });
      function endDrag() {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('is-dragging');
        if (Math.abs(delta) > 60) go(index + (delta < 0 ? 1 : -1));
        else go(index);
        restart();
      }
      track.addEventListener('pointerup', endDrag);
      track.addEventListener('pointercancel', endDrag);

      root.addEventListener('mouseenter', function () { if (timer) clearInterval(timer); });
      root.addEventListener('mouseleave', restart);

      go(0);
      restart();
    });
  }

  /* -------------------------------------------------------------- vehicles */

  function cardData(card) {
    var d = card.dataset;
    return {
      id: d.id || d.name,
      name: d.name || '',
      trim: d.trim || '',
      make: d.make || '',
      body: d.body || '',
      trans: d.trans || '',
      fuel: d.fuel || '',
      year: d.year || '',
      price: parseFloat(d.price) || 0,
      mileage: parseFloat(d.mileage) || 0,
      hp: d.hp || '—',
      zero: d.zero || '—',
      drive: d.drive || '—',
      engine: d.engine || '—',
      img: d.img || (($('img', card) || {}).src || ''),
      href: card.getAttribute('href') || card.dataset.href || 'vehicle-detail.html',
    };
  }

  function allCards() { return $$('[data-vehicle]'); }
  function findCard(id) {
    return allCards().filter(function (c) { return (c.dataset.id || c.dataset.name) === id; })[0];
  }

  /* ----------------------------------------------------- quick-view modal */

  var modal;
  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="modal__backdrop" data-modal-close></div>' +
      '<div class="modal__panel"><div id="modal-body"></div></div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-modal-close]')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  function openModal(html) {
    if (!modal) buildModal();
    $('#modal-body', modal).innerHTML = html;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    icons();
    meters();
    var closer = $('[data-modal-close]', $('#modal-body', modal));
    if (closer) closer.focus();
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function quickViewHTML(v) {
    var rows = [
      ['Engine', v.engine], ['Horsepower', v.hp], ['0–60 mph', v.zero],
      ['Drivetrain', v.drive], ['Transmission', v.trans], ['Body Style', v.body],
      ['Fuel', v.fuel], ['Mileage', v.mileage.toLocaleString('en-US') + ' mi'],
    ];
    return '' +
      '<button data-modal-close class="absolute top-4 right-4 z-10 icon-btn glass" aria-label="Close quick view">' +
        '<i data-lucide="x" class="w-4 h-4"></i>' +
      '</button>' +
      '<div class="grid md:grid-cols-2">' +
        '<div class="relative h-64 md:h-full min-h-[18rem]">' +
          '<img src="' + v.img + '" alt="' + v.name + '" class="w-full h-full object-cover">' +
          '<span class="badge badge-new absolute top-4 left-4">Quick View</span>' +
        '</div>' +
        '<div class="p-8">' +
          '<p class="text-[11px] font-bold uppercase tracking-[.2em] text-accent mb-2">' + v.make + ' · ' + v.year + '</p>' +
          '<h3 class="font-display font-bold text-3xl tracking-tight mb-1">' + v.name + '</h3>' +
          '<p class="text-sm uppercase tracking-[.18em] opacity-50 mb-5">' + v.trim + '</p>' +
          '<p class="font-display font-bold text-3xl text-gradient-gold mb-6">' + money(v.price) + '</p>' +
          '<div class="space-y-2 mb-7">' +
            rows.map(function (r) {
              return '<div class="flex justify-between text-sm py-2 border-b border-primary/5 dark:border-white/5">' +
                '<span class="opacity-55">' + r[0] + '</span>' +
                '<span class="font-semibold">' + r[1] + '</span></div>';
            }).join('') +
          '</div>' +
          '<div class="flex flex-wrap gap-3">' +
            '<a href="' + v.href + '" class="btn btn-primary btn-sm">Full Details</a>' +
            '<button type="button" class="btn btn-outline btn-sm" data-compare-add="' + v.id + '">' +
              '<i data-lucide="git-compare" class="w-4 h-4"></i> Compare</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* --------------------------------------------------------------- saved */

  var SAVED_KEY = 'tva:saved';
  function savedList() { return store(SAVED_KEY, []); }

  function paintSaved() {
    var list = savedList();
    allCards().forEach(function (card) {
      var btn = $('[data-save]', card);
      if (!btn) return;
      var on = list.indexOf(cardData(card).id) > -1;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'Remove from saved' : 'Save vehicle');
    });
    $$('[data-saved-count]').forEach(function (el) { el.textContent = list.length; });
  }

  function toggleSaved(id, name) {
    var list = savedList();
    var i = list.indexOf(id);
    if (i > -1) { list.splice(i, 1); toast(name + ' removed from saved', 'info'); }
    else { list.push(id); toast(name + ' saved to your garage', 'ok'); }
    save(SAVED_KEY, list);
    paintSaved();
  }

  /* ------------------------------------------------------------- compare */

  var COMPARE_KEY = 'tva:compare';
  var COMPARE_MAX = 2;
  var tray;

  // Full vehicle snapshots are stored, not just ids, so a shortlist built on the
  // inventory page still renders on the detail page.
  function compareList() {
    return store(COMPARE_KEY, [])
      .filter(function (v) { return v && v.id; })
      .slice(0, COMPARE_MAX);
  }
  function compareIds() { return compareList().map(function (v) { return v.id; }); }

  function buildTray() {
    tray = document.createElement('div');
    tray.className = 'compare-tray';
    tray.innerHTML =
      '<div class="flex items-center gap-3 flex-wrap sm:flex-nowrap">' +
        '<span class="text-[10px] font-bold uppercase tracking-[.18em] opacity-60 shrink-0">Compare</span>' +
        '<div class="flex gap-2 flex-1" id="compare-slots"></div>' +
        '<button type="button" class="btn btn-primary btn-sm shrink-0" id="compare-open">' +
          '<i data-lucide="git-compare" class="w-4 h-4"></i> View' +
        '</button>' +
        '<button type="button" class="icon-btn shrink-0" id="compare-clear" aria-label="Clear comparison">' +
          '<i data-lucide="trash-2" class="w-4 h-4"></i>' +
        '</button>' +
      '</div>';
    document.body.appendChild(tray);

    $('#compare-clear', tray).addEventListener('click', function () {
      save(COMPARE_KEY, []);
      paintCompare();
      toast('Comparison cleared', 'info');
    });
    $('#compare-open', tray).addEventListener('click', function () {
      var list = compareList();
      if (list.length < 2) { toast('Add at least two vehicles to compare', 'error'); return; }
      openModal(compareHTML(list));
    });
    icons();
  }

  function paintCompare() {
    if (!tray) buildTray();
    var list = compareList();
    var ids = compareIds();
    var slots = $('#compare-slots', tray);
    slots.innerHTML = '';

    for (var i = 0; i < COMPARE_MAX; i++) {
      var v = list[i];
      var slot = document.createElement('div');
      if (v) {
        slot.className = 'compare-slot';
        slot.innerHTML =
          '<img src="' + v.img + '" alt="' + v.name + '">' +
          '<button class="compare-slot__x" data-compare-remove="' + v.id + '" aria-label="Remove ' + v.name + '">✕</button>';
      } else {
        slot.className = 'compare-slot compare-slot--empty';
        slot.textContent = '+';
      }
      slots.appendChild(slot);
    }

    tray.classList.toggle('is-up', list.length > 0);
    allCards().forEach(function (card) {
      var btn = $('[data-compare]', card);
      if (!btn) return;
      var on = ids.indexOf(cardData(card).id) > -1;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    icons();
  }

  function toggleCompare(vehicle) {
    var list = compareList();
    var i = compareIds().indexOf(vehicle.id);
    if (i > -1) {
      list.splice(i, 1);
      toast(vehicle.name + ' removed from comparison', 'info');
    } else {
      if (list.length >= COMPARE_MAX) { toast('You can compare up to ' + COMPARE_MAX + ' vehicles', 'error'); return; }
      list.push(vehicle);
      toast(vehicle.name + ' added to comparison', 'ok');
    }
    save(COMPARE_KEY, list);
    paintCompare();
  }

  function compareHTML(cars) {
    var fields = [
      ['Price', function (v) { return money(v.price); }],
      ['Year', function (v) { return v.year; }],
      ['Engine', function (v) { return v.engine; }],
      ['Horsepower', function (v) { return v.hp; }],
      ['0–60 mph', function (v) { return v.zero; }],
      ['Drivetrain', function (v) { return v.drive; }],
      ['Transmission', function (v) { return v.trans; }],
      ['Body', function (v) { return v.body; }],
      ['Mileage', function (v) { return v.mileage.toLocaleString('en-US') + ' mi'; }],
    ];

    return '' +
      '<div class="p-6 md:p-8">' +
        '<div class="flex items-start justify-between gap-4 mb-7">' +
          '<div>' +
            '<h3 class="font-display font-bold text-2xl md:text-3xl tracking-tight">Side by Side</h3>' +
            '<p class="text-sm opacity-55 mt-1">Comparing ' + cars.length + ' vehicles from your shortlist.</p>' +
          '</div>' +
          '<button data-modal-close class="icon-btn shrink-0" aria-label="Close comparison">' +
            '<i data-lucide="x" class="w-4 h-4"></i></button>' +
        '</div>' +
        '<div class="overflow-x-auto">' +
          '<table class="w-full text-sm border-collapse min-w-[34rem]">' +
            '<thead><tr>' +
              '<th class="text-left p-3 w-32"></th>' +
              cars.map(function (v) {
                return '<th class="p-3 align-bottom text-left">' +
                  '<div class="h-24 rounded-md overflow-hidden mb-3">' +
                    '<img src="' + v.img + '" alt="' + v.name + '" class="w-full h-full object-cover"></div>' +
                  '<span class="font-display font-bold text-base block leading-tight">' + v.name + '</span>' +
                  '<span class="text-[10px] uppercase tracking-[.16em] opacity-50">' + v.trim + '</span>' +
                '</th>';
              }).join('') +
            '</tr></thead>' +
            '<tbody>' +
              fields.map(function (f) {
                return '<tr class="border-t border-primary/5 dark:border-white/5">' +
                  '<td class="p-3 text-[11px] font-bold uppercase tracking-[.14em] opacity-55">' + f[0] + '</td>' +
                  cars.map(function (v) {
                    return '<td class="p-3 font-semibold">' + f[1](v) + '</td>';
                  }).join('') +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';
  }

  /* ----------------------------------------------------- card interactions */

  function wireCards() {
    document.addEventListener('click', function (e) {
      var quick = e.target.closest('[data-quickview]');
      if (quick) {
        e.preventDefault();
        var card = quick.closest('[data-vehicle]');
        if (card) openModal(quickViewHTML(cardData(card)));
        return;
      }

      var saveBtn = e.target.closest('[data-save]');
      if (saveBtn) {
        e.preventDefault();
        var sc = cardData(saveBtn.closest('[data-vehicle]'));
        toggleSaved(sc.id, sc.name);
        return;
      }

      var cmpBtn = e.target.closest('[data-compare]');
      if (cmpBtn) {
        e.preventDefault();
        toggleCompare(cardData(cmpBtn.closest('[data-vehicle]')));
        return;
      }

      var addBtn = e.target.closest('[data-compare-add]');
      if (addBtn) {
        e.preventDefault();
        var addCard = findCard(addBtn.getAttribute('data-compare-add'));
        if (addCard) toggleCompare(cardData(addCard));
        return;
      }

      var rmBtn = e.target.closest('[data-compare-remove]');
      if (rmBtn) {
        e.preventDefault();
        var rmId = rmBtn.getAttribute('data-compare-remove');
        var stored = compareList().filter(function (v) { return v.id === rmId; })[0];
        if (stored) toggleCompare(stored);
      }
    });

    if (allCards().length) { paintSaved(); paintCompare(); }
    // Pages without vehicle cards still show the saved counter in the nav/drawer.
    else { $$('[data-saved-count]').forEach(function (el) { el.textContent = savedList().length; }); }
  }

  /* ---------------------------------------------------- inventory filtering */

  function inventoryFilter() {
    var grid = $('#vehicle-container');
    if (!grid) return;

    var search = $('#inv-search');
    var makeSel = $('#inv-make');
    var sortSel = $('#inv-sort');
    var price = $('#inv-price');
    var priceOut = $('#inv-price-out');
    var count = $('#inv-count');
    var empty = $('#inv-empty');
    var reset = $('#inv-reset');
    var bodyChips = $$('[data-filter-body]');
    var transChips = $$('[data-filter-trans]');

    var state = { q: '', make: 'all', body: 'all', trans: 'all', max: price ? +price.max : Infinity, sort: 'featured' };
    var cards = $$('[data-vehicle]', grid);
    var order = cards.slice();

    function matches(v) {
      if (state.make !== 'all' && v.make !== state.make) return false;
      if (state.body !== 'all' && v.body !== state.body) return false;
      if (state.trans !== 'all' && v.trans !== state.trans) return false;
      if (v.price > state.max) return false;
      if (state.q) {
        var hay = (v.name + ' ' + v.trim + ' ' + v.make + ' ' + v.body + ' ' + v.fuel).toLowerCase();
        if (hay.indexOf(state.q) === -1) return false;
      }
      return true;
    }

    var firstPass = true;

    function apply() {
      var sorted = order.slice();
      if (state.sort === 'price-asc') sorted.sort(function (a, b) { return cardData(a).price - cardData(b).price; });
      if (state.sort === 'price-desc') sorted.sort(function (a, b) { return cardData(b).price - cardData(a).price; });
      if (state.sort === 'mileage') sorted.sort(function (a, b) { return cardData(a).mileage - cardData(b).mileage; });
      if (state.sort === 'newest') sorted.sort(function (a, b) { return cardData(b).year - cardData(a).year; });
      sorted.forEach(function (card) { grid.appendChild(card); });

      var shown = 0;
      sorted.forEach(function (card) {
        var ok = matches(cardData(card));
        card.classList.toggle('is-filtered-out', !ok);
        card.classList.remove('is-refiltered');
        if (!ok) return;
        shown++;
        // On load the scroll-reveal owns the entrance; only re-animate on a
        // user-driven filter change.
        if (firstPass) return;
        void card.offsetWidth; // flush the class removal so the animation restarts
        card.style.animationDelay = (Math.min(shown, 9) * 45) + 'ms';
        card.classList.add('is-refiltered');
      });

      if (count) count.textContent = shown;
      if (empty) empty.classList.toggle('hidden', shown > 0);
      firstPass = false;
    }

    if (search) {
      var debounce;
      search.addEventListener('input', function () {
        clearTimeout(debounce);
        debounce = setTimeout(function () {
          state.q = search.value.trim().toLowerCase();
          apply();
        }, 160);
      });
    }
    if (makeSel) makeSel.addEventListener('change', function () { state.make = makeSel.value; apply(); });
    if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; apply(); });
    if (price) {
      var paint = function () {
        state.max = +price.value;
        if (priceOut) priceOut.textContent = state.max >= +price.max ? 'No limit' : money(state.max);
      };
      price.addEventListener('input', function () { paint(); apply(); });
      paint();
    }

    function chipGroup(chips, key, attr) {
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          state[key] = chip.getAttribute(attr);
          apply();
        });
      });
    }
    chipGroup(bodyChips, 'body', 'data-filter-body');
    chipGroup(transChips, 'trans', 'data-filter-trans');

    // Seed state from the homepage quick-search (?make=&body=&max=)
    (function fromQuery() {
      var params = new URLSearchParams(window.location.search);
      var qMake = params.get('make');
      var qBody = params.get('body');
      var qMax = params.get('max');
      var seeded = false;

      if (qMake && qMake !== 'all') {
        state.make = qMake;
        if (makeSel) makeSel.value = qMake;
        seeded = true;
      }
      if (qBody && qBody !== 'all') {
        var chip = bodyChips.filter(function (c) { return c.getAttribute('data-filter-body') === qBody; })[0];
        if (chip) {
          bodyChips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          state.body = qBody;
          seeded = true;
        }
      }
      if (qMax && price && +qMax < +price.max) {
        price.value = qMax;
        state.max = +qMax;
        if (priceOut) priceOut.textContent = money(state.max);
        seeded = true;
      }
      if (seeded) {
        setTimeout(function () { toast('Filters applied from your search', 'ok'); }, 700);
      }
    })();

    if (reset) {
      reset.addEventListener('click', function () {
        state = { q: '', make: 'all', body: 'all', trans: 'all', max: price ? +price.max : Infinity, sort: 'featured' };
        if (search) search.value = '';
        if (makeSel) makeSel.value = 'all';
        if (sortSel) sortSel.value = 'featured';
        if (price) { price.value = price.max; if (priceOut) priceOut.textContent = 'No limit'; }
        [bodyChips, transChips].forEach(function (group) {
          group.forEach(function (c, i) { c.classList.toggle('is-active', i === 0); });
        });
        apply();
        toast('Filters reset', 'info');
      });
    }

    // Grid / list layout switch
    var gridBtn = $('#view-grid');
    var listBtn = $('#view-list');
    if (gridBtn && listBtn) {
      // The row layout itself lives in theme.css under #vehicle-container.is-list,
      // so nothing here depends on Tailwind generating classes at runtime.
      var setView = function (isGrid) {
        grid.classList.toggle('is-list', !isGrid);
        gridBtn.classList.toggle('text-accent', isGrid);
        listBtn.classList.toggle('text-accent', !isGrid);
        gridBtn.setAttribute('aria-pressed', isGrid ? 'true' : 'false');
        listBtn.setAttribute('aria-pressed', isGrid ? 'false' : 'true');
      };
      gridBtn.addEventListener('click', function () { setView(true); });
      listBtn.addEventListener('click', function () { setView(false); });
      setView(true);
    }

    apply();
  }

  /* -------------------------------------------------- payment estimator(s) */

  function paymentWidgets() {
    $$('[data-emi]').forEach(function (root) {
      var priceEl = $('[data-emi-price]', root);
      var downEl = $('[data-emi-down]', root);
      var aprEl = $('[data-emi-apr]', root);
      var termChips = $$('[data-emi-term]', root);

      var outMonthly = $('[data-emi-monthly]', root);
      var outPrice = $('[data-emi-price-out]', root);
      var outDown = $('[data-emi-down-out]', root);
      var outApr = $('[data-emi-apr-out]', root);
      var outFinanced = $('[data-emi-financed]', root);
      var outInterest = $('[data-emi-interest]', root);
      var outTotal = $('[data-emi-total]', root);
      var termsTable = $('[data-emi-terms]', root);
      var term = 60;

      function monthlyFor(financed, apr, months) {
        var r = apr / 100 / 12;
        if (financed <= 0) return 0;
        return r === 0 ? financed / months : (financed * r) / (1 - Math.pow(1 + r, -months));
      }

      function renderTerms(financed, apr) {
        if (!termsTable) return;
        termsTable.innerHTML = [36, 48, 60, 72].map(function (months) {
          var m = monthlyFor(financed, apr, months);
          var active = months === term;
          return '<button type="button" data-emi-term="' + months + '" ' +
            'class="text-left p-4 rounded-md border transition-all ' +
            (active
              ? 'border-accent bg-accent/10'
              : 'border-primary/10 dark:border-white/10 hover:border-accent/60') + '">' +
            '<span class="block text-[10px] font-bold uppercase tracking-[.16em] opacity-50 mb-1">' + months + ' months</span>' +
            '<span class="block font-display font-bold text-lg">' + money(m) + '</span>' +
            '<span class="block text-[10px] opacity-45 mt-0.5">' + money(m * months) + ' total</span>' +
            '</button>';
        }).join('');
        // The rebuilt buttons need their handler re-attached.
        $$('[data-emi-term]', termsTable).forEach(function (btn) {
          btn.addEventListener('click', function () {
            term = parseInt(btn.getAttribute('data-emi-term'), 10) || 60;
            recalc();
          });
        });
      }

      function recalc() {
        var p = priceEl ? +priceEl.value : 100000;
        var downPct = downEl ? +downEl.value : 15;
        var apr = aprEl ? +aprEl.value : 5.5;
        var down = p * (downPct / 100);
        var financed = Math.max(p - down, 0);
        var monthly = monthlyFor(financed, apr, term);
        var total = monthly * term;

        if (outPrice) outPrice.textContent = money(p);
        if (outDown) outDown.textContent = downPct + '% · ' + money(down);
        if (outApr) outApr.textContent = apr.toFixed(1) + '%';
        if (outFinanced) outFinanced.textContent = money(financed);
        if (outInterest) outInterest.textContent = money(Math.max(total - financed, 0));
        if (outTotal) outTotal.textContent = money(total);
        if (outMonthly) outMonthly.textContent = money(monthly);
        renderTerms(financed, apr);
      }

      [priceEl, downEl, aprEl].forEach(function (el) {
        if (el) el.addEventListener('input', recalc);
      });
      termChips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          termChips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          term = parseInt(chip.getAttribute('data-emi-term'), 10) || 60;
          recalc();
        });
      });
      var active = termChips.filter(function (c) { return c.classList.contains('is-active'); })[0];
      if (active) term = parseInt(active.getAttribute('data-emi-term'), 10) || 60;
      recalc();
    });
  }

  /* ------------------------------------------------------- detail gallery */

  function gallery() {
    var main = $('#gallery-main');
    if (!main) return;
    var img = $('img', main);
    var thumbs = $$('[data-gallery-thumb]');
    var index = 0;

    function show(i) {
      index = (i + thumbs.length) % thumbs.length;
      var src = thumbs[index].getAttribute('data-gallery-thumb');
      img.style.opacity = '0';
      setTimeout(function () { img.src = src; img.style.opacity = '1'; }, 180);
      thumbs.forEach(function (t, ti) { t.classList.toggle('is-active', ti === index); });
    }

    thumbs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); }); });
    var prev = $('#gallery-prev');
    var next = $('#gallery-next');
    if (prev) prev.addEventListener('click', function () { show(index - 1); });
    if (next) next.addEventListener('click', function () { show(index + 1); });

    document.addEventListener('keydown', function (e) {
      // Do not steal arrow keys from the payment sliders or any other control.
      if (e.target.matches('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });

    // Hover-to-zoom on the hero image
    main.addEventListener('pointermove', function (e) {
      if (reduceMotion) return;
      var r = main.getBoundingClientRect();
      img.style.transformOrigin =
        ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
    });
    main.addEventListener('pointerenter', function () { if (!reduceMotion) main.classList.add('is-zoomed'); });
    main.addEventListener('pointerleave', function () { main.classList.remove('is-zoomed'); });

    if (thumbs.length) show(0);
  }

  /* ------------------------------------------------------------------ tabs */

  function tabs() {
    $$('[data-tabs]').forEach(function (root) {
      var btns = $$('[data-tab]', root);
      var panels = $$('[data-tab-panel]', root);
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var name = btn.getAttribute('data-tab');
          btns.forEach(function (b) {
            var on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          panels.forEach(function (p) {
            p.classList.toggle('is-active', p.getAttribute('data-tab-panel') === name);
          });
          meters();
        });
      });
    });
  }

  /* --------------------------------------------------- generic chip groups */

  // Any container marked [data-chip-single] behaves like a radio group.
  function chipSingles() {
    $$('[data-chip-single]').forEach(function (group) {
      var chips = $$('.chip', group);
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
        });
      });
    });
  }

  /* ----------------------------------------------------------------- forms */

  function forms() {
    $$('[data-ajax-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var invalid = $$('[required]', form).filter(function (f) { return !f.value.trim(); });
        if (invalid.length) {
          invalid[0].focus();
          toast('Please complete the required fields', 'error');
          return;
        }
        var btn = $('button[type="submit"]', form);
        var label = btn ? btn.innerHTML : '';
        if (btn) { btn.disabled = true; btn.innerHTML = 'Sending…'; }
        var redirect = form.getAttribute('data-ajax-redirect');
        setTimeout(function () {
          if (btn) { btn.disabled = false; btn.innerHTML = label; }
          toast(form.getAttribute('data-ajax-form') || 'Message sent — we will be in touch shortly.', 'ok');
          if (redirect) setTimeout(function () { window.location.href = redirect; }, 900);
          else form.reset();
        }, 900);
      });
    });

    // Live password strength meter
    $$('[data-password-strength]').forEach(function (widget) {
      var input = document.getElementById(widget.getAttribute('data-password-strength'));
      var bar = $('[data-strength-bar]', widget);
      var label = $('[data-strength-label]', widget);
      var hint = $('[data-strength-hint]', widget);
      if (!input || !bar) return;

      var LEVELS = [
        { pct: 0, name: 'Strength', hint: 'Mix letters, numbers and symbols' },
        { pct: 25, name: 'Weak', hint: 'Add length — aim for 12+ characters' },
        { pct: 50, name: 'Fair', hint: 'Add a number or a symbol' },
        { pct: 75, name: 'Strong', hint: 'Good — one more character class helps' },
        { pct: 100, name: 'Excellent', hint: 'That will do nicely' },
      ];

      input.addEventListener('input', function () {
        var v = input.value;
        var score = 0;
        if (v.length >= 8) score++;
        if (v.length >= 12) score++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
        if (/\d/.test(v) && /[^\w\s]/.test(v)) score++;
        if (!v) score = 0;

        var level = LEVELS[Math.min(score, 4)];
        bar.style.width = level.pct + '%';
        if (label) label.textContent = level.name;
        if (hint) hint.textContent = level.hint;
      });
    });

    // Password visibility toggles
    $$('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = document.getElementById(btn.getAttribute('data-toggle-password'));
        if (!input) return;
        var hidden = input.type === 'password';
        input.type = hidden ? 'text' : 'password';
        btn.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
        btn.innerHTML = '<i data-lucide="' + (hidden ? 'eye-off' : 'eye') + '" class="w-4 h-4"></i>';
        icons();
      });
    });

    // Newsletter strip
    $$('[data-newsletter]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('input[type="email"]', form);
        if (!input || !input.checkValidity()) {
          toast('Enter a valid email address', 'error');
          if (input) input.focus();
          return;
        }
        toast('Subscribed. Watch for new arrivals.', 'ok');
        form.reset();
      });
    });
  }

  /* -------------------------------------------------------------- keyboard */

  function shortcuts() {
    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input, textarea, select')) return;
      // "/" jumps to inventory search
      if (e.key === '/') {
        var search = $('#inv-search');
        if (search) { e.preventDefault(); search.focus(); }
      }
    });
  }

  /* -------------------------------------------------------------- bootstrap */

  function init() {
    scrollChrome();
    splitHeadlines();
    spotlights();
    tilt();
    magnetic();
    counters();
    meters();
    marquees();
    carousels();
    wireCards();
    inventoryFilter();
    paymentWidgets();
    gallery();
    tabs();
    chipSingles();
    forms();
    shortcuts();
    icons();
  }

  window.tva = { toast: toast, openModal: openModal, closeModal: closeModal };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
