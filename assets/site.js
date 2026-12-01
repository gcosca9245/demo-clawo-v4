(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var Q = new URLSearchParams(location.search);
  var CAPTURE = Q.has('capture');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(pointer: coarse)').matches;
  var lite = root.classList.contains('lite') || Q.has('lite');
  if (lite) root.classList.add('lite');
  var desktop = !touch && innerWidth > 820;
  var G = window.gsap, ST = window.ScrollTrigger;
  var motion = !!(G && ST) && !reduce;
  if (motion) G.registerPlugin(ST);

  /* ---------- header ---------- */
  var hdr = $('.hdr');
  function onScroll() { hdr.classList.toggle('is-solid', (window.scrollY || window.pageYOffset) > 8); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- nav pill (follows hover / active section) ---------- */
  var nav = $('.nav'), pill = $('.nav__pill'), navLinks = $$('.nav a'), activeLink = null;
  function pillTo(a) {
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.width = a.offsetWidth + 'px'; pill.style.transform = 'translateX(' + a.offsetLeft + 'px)'; pill.style.opacity = 1;
  }
  navLinks.forEach(function (a) { a.addEventListener('mouseenter', function () { pillTo(a); }); a.addEventListener('focus', function () { pillTo(a); }); });
  nav.addEventListener('mouseleave', function () { pillTo(activeLink); });
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var l = $('.nav a[href="#' + e.target.id + '"]'); activeLink = l || null; if (!nav.matches(':hover')) pillTo(activeLink); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['rechtsgebiete', 'haltung', 'ablauf', 'portal', 'kanzlei', 'aktuelles', 'faq', 'karriere', 'fall', 'kontakt', 'warum'].forEach(function (id) { var el = document.getElementById(id); el && secIO.observe(el); });
  }

  /* ---------- menu ---------- */
  var menu = $('#menu'), mbtn = $('.menu-btn'), lenis = null;
  function setMenu(open) {
    mbtn.setAttribute('aria-expanded', open);
    root.classList.toggle('menu-open', open);
    if (open) { menu.hidden = false; menu.getBoundingClientRect(); menu.classList.add('is-open'); }
    else { menu.classList.remove('is-open'); setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 300); }
  }
  mbtn.addEventListener('click', function () { setMenu(mbtn.getAttribute('aria-expanded') !== 'true'); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });

  /* ---------- smooth scroll: desktop only, native momentum on touch ---------- */
  if (desktop && !lite && !reduce && !CAPTURE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
    if (motion) { lenis.on('scroll', ST.update); G.ticker.add(function (t) { lenis.raf(t * 1000); }); G.ticker.lagSmoothing(0); }
    else { (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0); }
  }
  function goTo(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -76, duration: 1.2 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href'); if (id.length < 2) return;
    var el = $(id); if (!el) return;
    e.preventDefault();
    if (root.classList.contains('menu-open')) { setMenu(false); setTimeout(function () { goTo(el); }, 280); }
    else if (sheet.open) { closeSheet(function () { goTo(el); }); }
    else goTo(el);
  });

  /* ---------- sheet: areas, articles, legal ---------- */
  var sheet = $('#sheet'), lastFocus = null;
  function fill(key) {
    var tpl = $('#tpl-' + key); if (!tpl) return false;
    $('[data-k]', sheet).textContent = tpl.getAttribute('data-k');
    $('[data-t]', sheet).textContent = tpl.getAttribute('data-t');
    var c = $('[data-c]', sheet); c.innerHTML = ''; c.appendChild(tpl.content.cloneNode(true));
    $('.sheet__scroll', sheet).scrollTop = 0;
    return true;
  }
  function openSheet(key) {
    if (!fill(key)) return;
    if (!sheet.open) {
      lastFocus = document.activeElement;
      if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
      root.classList.add('has-modal'); lenis && lenis.stop();
    }
    $('.sheet__x', sheet).focus({ preventScroll: true });
  }
  function closeSheet(after) {
    if (!sheet.open) { after && after(); return; }
    sheet.classList.add('is-closing');
    setTimeout(function () {
      sheet.classList.remove('is-closing');
      if (sheet.close) sheet.close(); else sheet.removeAttribute('open');
      root.classList.remove('has-modal'); lenis && lenis.start();
      if (after) after(); else if (lastFocus) lastFocus.focus({ preventScroll: true });
    }, reduce ? 0 : 300);
  }
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeSheet(); });
  $('[data-close]', sheet).addEventListener('click', function () { closeSheet(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-area],[data-article],[data-modal]'); if (!t) return;
    e.preventDefault();
    openSheet(t.getAttribute('data-area') || t.getAttribute('data-article') || t.getAttribute('data-modal'));
  });

  /* ---------- FAQ: one open at a time, smooth height ---------- */
  $$('.qa').forEach(function (d) {
    var s = $('summary', d), a = $('.qa__a', d);
    s.addEventListener('click', function (e) {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        a.style.height = a.scrollHeight + 'px'; a.getBoundingClientRect();
        a.style.transition = 'height .5s cubic-bezier(.22,1,.36,1)'; a.style.height = '0px';
        setTimeout(function () { d.open = false; a.style.height = ''; a.style.transition = ''; }, 500);
      } else {
        $$('.qa[open]').forEach(function (o) { if (o !== d) $('summary', o).click(); });
        d.open = true; var h = a.scrollHeight; a.style.height = '0px'; a.getBoundingClientRect();
        a.style.transition = 'height .6s cubic-bezier(.22,1,.36,1)'; a.style.height = h + 'px';
        setTimeout(function () { a.style.height = ''; a.style.transition = ''; ST && ST.refresh(); }, 620);
      }
    });
  });

  /* ---------- map: 2-click consent ---------- */
  var mapBtn = $('[data-map-load]');
  mapBtn && mapBtn.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=Weinsbergstra%C3%9Fe+190,+50825+K%C3%B6ln&z=16&output=embed';
    f.title = 'Karte: Weinsbergstraße 190, Köln'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    $('[data-map]').appendChild(f); $('.map__ui').hidden = true; $('.map__pin').hidden = true;
  });

  /* ---------- form ---------- */
  var form = $('#caseForm'), steps = $$('.fs', form), cur = 1;
  function errEl(n) { return $('[data-err="' + n + '"]', form); }
  function setErr(n, msg, field) { errEl(n).textContent = msg || ''; if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
  var ta = form.schilderung, chars = $('[data-chars]', form), dateF = $('.field--date', form);
  ta.addEventListener('input', function () { chars.textContent = ta.value.length; if (ta.value.trim().length >= 20) setErr('schilderung', '', ta); });
  $$('input[name="frist"]', form).forEach(function (r) { r.addEventListener('change', function () { dateF.hidden = form.frist.value !== 'Ja'; if (dateF.hidden) setErr('fristdatum', '', form.fristdatum); }); });
  $$('input[name="thema"]', form).forEach(function (r) { r.addEventListener('change', function () { setErr('thema', ''); setTimeout(function () { go(2); }, 260); }); });
  form.consent.addEventListener('change', function () { if (form.consent.checked) setErr('consent', ''); });
  ['name', 'email'].forEach(function (n) { form[n].addEventListener('blur', function () { if (form[n].value) validate(3, n); }); });
  function validate(step, only) {
    var ok = true;
    if (step === 1) ok = setErr('thema', $('input[name="thema"]:checked', form) ? '' : 'Bitte wählen Sie ein Thema.');
    if (step === 2) {
      ok = setErr('schilderung', ta.value.trim().length < 20 ? 'Ein, zwei Sätze reichen – mindestens 20 Zeichen.' : '', ta) && ok;
      if (form.frist.value === 'Ja') {
        var v = form.fristdatum.value, today = new Date(); today.setHours(0, 0, 0, 0);
        ok = setErr('fristdatum', !v ? 'Bis wann läuft die Frist?' : (new Date(v) < today ? 'Das Datum liegt in der Vergangenheit.' : ''), form.fristdatum) && ok;
      }
    }
    if (step === 3) {
      if (!only || only === 'name') ok = setErr('name', form.name.value.trim().length < 2 ? 'Wie dürfen wir Sie ansprechen?' : '', form.name) && ok;
      if (!only || only === 'email') ok = setErr('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.value.trim()) ? '' : 'Bitte prüfen Sie die E-Mail-Adresse.', form.email) && ok;
      if (!only) ok = setErr('consent', form.consent.checked ? '' : 'Bitte stimmen Sie der Verarbeitung zu, damit wir antworten können.') && ok;
    }
    return ok;
  }
  function go(n) {
    if (n > cur && !validate(cur)) { var f = $('[aria-invalid="true"]', form); f && f.focus(); return; }
    cur = n;
    steps.forEach(function (s) { s.classList.toggle('is-active', +s.getAttribute('data-step') === n); });
    $$('[data-dot]', form).forEach(function (d) { var i = +d.getAttribute('data-dot'); d.classList.toggle('is-on', i === n); d.classList.toggle('is-done', i < n); });
    $('.form__bar span', form).style.transform = 'scaleX(' + n / 3 + ')';
    $('[data-prev]', form).hidden = n === 1; $('[data-next]', form).hidden = n === 3; $('[data-submit]', form).hidden = n !== 3;
  }
  $('[data-next]', form).addEventListener('click', function () { go(cur + 1); });
  $('[data-prev]', form).addEventListener('click', function () { go(cur - 1); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate(3)) { var f = $('[aria-invalid="true"]', form) || form.consent; f.focus(); return; }
    var done = $('#caseDone'), first = form.name.value.trim().split(/\s+/)[0];
    $('[data-done-name]', done).textContent = first ? ', ' + first : '';
    $('[data-done-id]', done).textContent = 'CLW-' + new Date().getFullYear() + '-' + (1000 + Math.floor(Math.random() * 9000));
    $('[data-done-topic]', done).textContent = form.thema.value;
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  });
  $('[data-reset]').addEventListener('click', function () { form.reset(); chars.textContent = '0'; dateF.hidden = true; $('#caseDone').hidden = true; form.hidden = false; go(1); });

  /* ---------- bite engine (footer easter egg) ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function bite(group, x, y, r, cx, cy) {
    var g = document.createElementNS(NS, 'g'), ang = Math.atan2(cy - y, cx - x);
    function c(px, py, pr) { var e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', px); e.setAttribute('cy', py); e.setAttribute('r', pr); e.setAttribute('fill', '#000'); g.appendChild(e); }
    c(x, y, r);
    for (var i = 0; i < 9; i++) { var a = ang + (-1 + 2 * i / 8) * 1.05; c(x + Math.cos(a) * r * .97, y + Math.sin(a) * r * .97, r * (i === 0 || i === 8 ? .1 : .15)); }
    group.appendChild(g); return g;
  }
  var egg = $('.ftr__egg'), eggG = $('#eggBites'), eggN = 0;
  egg && egg.addEventListener('click', function (e) {
    var svg = $('svg', egg), r = svg.getBoundingClientRect();
    var x = e.clientX ? (e.clientX - r.left) / r.width * 1000 : 820, y = e.clientY ? (e.clientY - r.top) / r.height * 1000 : 260;
    var d = Math.hypot(x - 500, y - 520) || 1; x = 500 + (x - 500) / d * 400; y = 520 + (y - 520) / d * 400;
    var g = bite(eggG, x, y, 150 + Math.random() * 40, 500, 520);
    if (motion) G.fromTo(g, { scale: 0, svgOrigin: x + ' ' + y }, { scale: 1, duration: .35, ease: 'back.out(2.2)' });
    if (++eggN > 7) { eggG.innerHTML = ''; eggN = 0; }
    if (navigator.vibrate) navigator.vibrate(10);
  });

  /* ---------- reveal ---------- */
  if (lite || reduce || !('IntersectionObserver' in window)) root.classList.add('no-anim');
  else {
    var rvIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(function (el, i) {
      var sib = el.parentElement ? $$('.rv', el.parentElement).indexOf(el) : 0;
      el.style.transitionDelay = Math.min(sib, 4) * 60 + 'ms';
      rvIO.observe(el);
    });
  }

  /* ---------- choreography ---------- */
  function choreo() {
    if (!motion || lite) return;
    var intro = G.timeline({ defaults: { ease: 'expo.out' } });
    intro.from('.h1 .ln > span', { yPercent: 110, duration: 1.1, stagger: .08 }, .05)
      .from('.hero__o', { rotate: -90, scale: .7, duration: 1.4 }, 0)
      .from('.eyebrow, .lede, .ctas, .quick', { opacity: 0, y: 14, duration: .9, stagger: .06 }, .3)
      .from('.pcard', { y: 40, rotate: 4, opacity: 0, duration: 1.1 }, .35)
      .from('.sticker', { scale: .6, opacity: 0, duration: .7, stagger: .1, ease: 'back.out(2)' }, .8)
      .from('.facts li', { opacity: 0, y: 8, duration: .7, stagger: .05 }, .7);
    var mm = G.matchMedia();
    mm.add('(min-width: 821px) and (pointer: fine)', function () {
      G.to('.hero__o', { rotate: 50, yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      G.to('.hero__stage', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      G.fromTo('.sr1', { xPercent: -2 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.stance', start: 'top bottom', end: 'bottom top', scrub: true } });
      G.fromTo('.sr2', { xPercent: -40 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.stance', start: 'top bottom', end: 'bottom top', scrub: true } });
      G.fromTo('.app', { rotate: 5, y: 50 }, { rotate: 1.5, y: 0, ease: 'none', scrollTrigger: { trigger: '.portal', start: 'top bottom', end: 'center center', scrub: true } });
      G.fromTo('.person__o', { rotate: -40 }, { rotate: 20, ease: 'none', scrollTrigger: { trigger: '.firm', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    addEventListener('load', function () { ST.refresh(); });
  }
  window.__ready = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { choreo(); window.__ready = true; });
  else { choreo(); window.__ready = true; }
})();
