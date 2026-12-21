/* Motion for matiasux.com.
   Everything here is progressive: with scripts off, or with reduced motion on,
   the page shows every figure in its finished state. */
(function () {
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MR = window.MR = { reduce: reduce };
  if (!reduce) root.classList.add('js');

  /* Numbers count up to their final value */
  function count(el) {
    if (reduce || !el.hasAttribute('data-to')) return;
    if (!el._final) el._final = el.textContent;
    var from = parseFloat(el.getAttribute('data-from')) || 0,
        to = parseFloat(el.getAttribute('data-to')),
        dec = parseInt(el.getAttribute('data-dec'), 10) || 0,
        pre = el.getAttribute('data-pre') || '',
        suf = el.getAttribute('data-suf') || '',
        t0 = null, dur = 1100, id = (el._run = (el._run || 0) + 1);
    function step(t) {
      if (el._run !== id) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (from + (to - from) * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step); else el.textContent = el._final;
    }
    requestAnimationFrame(step);
  }
  MR.count = count;

  /* Play a figure: draw it in and run any numbers inside it */
  function play(el) {
    el.classList.add('in');
    if (el.hasAttribute('data-to')) count(el);
    el.querySelectorAll('[data-to]').forEach(count);
  }
  MR.play = play;

  /* Run something the first time an element scrolls into view */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      (e.target._cb || []).forEach(function (fn) { fn(e.target); });
      e.target._cb = [];
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }) : null;
  MR.onView = function (el, fn) {
    if (!el) return;
    if (reduce || !io) { fn(el); return; }
    (el._cb = el._cb || []).push(fn);
    io.observe(el);
  };

  d.querySelectorAll('.reveal').forEach(function (el) { MR.onView(el, play); });
  d.querySelectorAll('[data-to]').forEach(function (el) { if (!el.closest('.reveal')) MR.onView(el, count); });

  /* Hovering a card replays its figure */
  d.querySelectorAll('[data-replay]').forEach(function (el) {
    var last = 0;
    el.addEventListener('mouseenter', function () {
      var r = el.classList.contains('reveal') ? el : el.querySelector('.reveal');
      if (reduce || !r || !r.classList.contains('in')) return;
      var now = Date.now(); if (now - last < 1800) return; last = now;
      r.classList.remove('in'); void r.offsetWidth; play(r);
    });
  });

  /* Content blocks rise in gently as they arrive */
  if (!reduce && io) {
    var seen = new Map();
    d.querySelectorAll('.bc,.glance > div,.chapter,.glue,.feature,.stage,.side,.setup,.phone-fig,.tile,.case,.wip,.job,.ways > div,.between,.habits dl > div,.story,.trio li,.stop,.tl,.next').forEach(function (el) {
      if (el.parentNode.closest('.rv')) return;
      var n = seen.get(el.parentNode) || 0; seen.set(el.parentNode, n + 1);
      el.style.setProperty('--i', Math.min(n, 4));
      el.classList.add('rv');
      MR.onView(el, function (x) { x.classList.add('rv-in'); });
    });
  }

  /* Reading progress along the top bar, and the current section in the nav */
  var bar = d.querySelector('.bar');
  if (bar) {
    var line = d.createElement('div'); line.className = 'progress'; line.setAttribute('aria-hidden', 'true'); bar.appendChild(line);
    var links = [].slice.call(d.querySelectorAll('.bar-nav a')), ticking = false, last = null;
    var onScroll = function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var max = root.scrollHeight - window.innerHeight;
        line.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
        var cur = null;
        links.forEach(function (l) {
          var hr = l.getAttribute('href');
          var s = hr.charAt(0) === '#' ? d.getElementById(hr.slice(1)) : null;
          if (s && s.offsetParent !== null && s.getBoundingClientRect().top < window.innerHeight * 0.4) cur = l;
        });
        links.forEach(function (l) { if (l.getAttribute('aria-current') === 'page') return; if (l === cur) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
        /* On a phone the links scroll sideways: keep the current one in view */
        if (cur !== last) {
          last = cur;
          var nav = cur && cur.parentNode;
          if (nav && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: cur.offsetLeft - nav.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }


  /* Theme toggle: follows the system until the visitor chooses */
  var slot = d.querySelector('.bar-right,.bar-links');
  if (slot) {
    var sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
    var tb = d.createElement('button'); tb.type = 'button'; tb.className = 'theme';
    var paint = function () {
      var dark = root.getAttribute('data-theme') === 'dark';
      tb.innerHTML = dark ? sun : moon;
      tb.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    };
    tb.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      var apply = function () { root.setAttribute('data-theme', next); paint(); };
      try { localStorage.setItem('theme', next); } catch (e) {}
      if (!reduce && d.startViewTransition) d.startViewTransition(apply); else apply();
    });
    paint(); slot.insertBefore(tb, slot.lastElementChild);
  }

  /* Printing always shows finished figures */
  window.addEventListener('beforeprint', function () {
    d.querySelectorAll('.reveal').forEach(function (r) { r.classList.add('in'); });
    d.querySelectorAll('.rv').forEach(function (r) { r.classList.add('rv-in'); });
  });
})();
