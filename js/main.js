/* ============================================================
   MANNA — main.js
   ============================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) root.classList.add('reduce-motion');

  /* ---------- INTRO ---------- */
  (function intro () {
    var el = document.getElementById('intro');
    if (!el || reduce) { root.classList.add('intro-done'); return; }
    var done = false;
    function finish () {
      if (done) return; done = true;
      root.classList.add('intro-done');
      window.removeEventListener('scroll', finish);
      window.removeEventListener('keydown', finish);
      el.removeEventListener('click', finish);
    }
    setTimeout(finish, 2200);
    window.addEventListener('scroll', finish, { passive: true });
    window.addEventListener('keydown', finish);
    el.addEventListener('click', finish);
  })();

  /* ---------- HEADER ---------- */
  var head = document.querySelector('.site-head');
  function onScroll () { head.classList.toggle('scrolled', window.scrollY > 12); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- MOBILE NAV ---------- */
  var burger = document.getElementById('burger');
  var mnav = document.getElementById('mobile-nav');
  function openNav () {
    mnav.hidden = false;
    requestAnimationFrame(function () { mnav.classList.add('open'); });
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Chiudi menu');
    document.body.classList.add('nav-open');
  }
  function closeNav () {
    mnav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Apri menu');
    document.body.classList.remove('nav-open');
    setTimeout(function () { if (!mnav.classList.contains('open')) mnav.hidden = true; }, 420);
    burger.focus();
  }
  if (burger) {
    burger.addEventListener('click', function () {
      if (burger.getAttribute('aria-expanded') === 'true') closeNav(); else openNav();
    });
    mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeNav); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && burger.getAttribute('aria-expanded') === 'true') closeNav();
    });
  }

  /* ---------- REVEALS + watchdog ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function showAll () { reveals.forEach(function (r) { r.classList.add('is-visible'); }); }
  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (r) { io.observe(r); });
    var fired = false;
    var probe = new IntersectionObserver(function () { fired = true; probe.disconnect(); });
    probe.observe(document.body);
    setTimeout(function () { if (!fired) showAll(); }, 1500);
  }

  /* ---------- DYNAMIC HOURS (Europe/Rome, split windows) ---------- */
  // Mon-Sat: 12:30-14:00 (750-840) & 20:00-22:00 (1200-1320). Sun closed.
  var W = [[750, 840], [1200, 1320]];
  var HOURS = { 0: null, 1: W, 2: W, 3: W, 4: W, 5: W, 6: W };

  function romeNow () {
    try { return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Rome' })); }
    catch (e) { return new Date(); }
  }
  function fmt (mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m);
  }
  function updateHours (lang) {
    var now = romeNow(), day = now.getDay(), cur = now.getHours() * 60 + now.getMinutes();
    var box = document.getElementById('hours-now'), label = document.getElementById('hours-status');
    if (!box || !label) return;
    var t = I18N_HOURS[lang] || I18N_HOURS.it, open = false, msg = '';
    var today = HOURS[day], i, w;
    if (today) {
      for (i = 0; i < today.length; i++) {
        w = today[i];
        if (cur >= w[0] && cur < w[1]) { open = true; msg = t.openUntil.replace('{t}', fmt(w[1])); break; }
      }
    }
    if (!open) {
      var found = null;
      if (today) {
        for (i = 0; i < today.length; i++) { if (cur < today[i][0]) { found = { t: today[i][0], same: true, off: 0 }; break; } }
      }
      if (!found) {
        for (var k = 1; k <= 7; k++) {
          var d = (day + k) % 7, hw = HOURS[d];
          if (hw) { found = { t: hw[0][0], same: false, off: k, d: d }; break; }
        }
      }
      if (found) {
        var dayName = found.same ? t.today : (found.off === 1 ? t.tomorrow : t.days[found.d]);
        msg = t.closedOpens.replace('{day}', dayName).replace('{t}', fmt(found.t));
      } else { msg = t.closed; }
    }
    box.classList.toggle('is-open', open);
    box.classList.toggle('is-closed', !open);
    label.textContent = msg;
    document.querySelectorAll('.hours__table tr').forEach(function (tr) {
      tr.classList.toggle('today', parseInt(tr.getAttribute('data-day'), 10) === day);
    });
  }
  var I18N_HOURS = {
    it: { openUntil: 'Aperto ora · cucina fino alle {t}', closedOpens: 'Chiuso · apre {day} alle {t}', closed: 'Chiuso',
      today: 'oggi', tomorrow: 'domani', days: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'] },
    en: { openUntil: 'Open now · kitchen until {t}', closedOpens: 'Closed · opens {day} at {t}', closed: 'Closed',
      today: 'today', tomorrow: 'tomorrow', days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
  };

  /* ---------- I18N (EN overlay; IT is the DOM default) ---------- */
  var EN = {
    'nav.kitchen': 'The kitchen', 'nav.menu': 'Menu', 'nav.gallery': 'Gallery', 'nav.reviews': 'Reviews',
    'nav.where': 'Find us', 'nav.faq': 'FAQ',
    'cta.book': 'Book', 'cta.bookFull': 'Book a table', 'cta.callBook': 'Book · 02 2680 9153', 'cta.seeMenu': 'See the menu', 'cta.instagram': 'Instagram',

    'hero.eyebrow': 'Restaurant · creative Italian cuisine · NoLo, Milan',
    'hero.tag': "The Italian classic, with a creative spark. The signature dishes of Matteo Fronduti, in a rétro-chic room where every table has its own lamp.",
    'hero.h1': 'We are open Monday to Saturday.',
    'hero.h2': 'Kitchen <b>12:30–14:00</b> and <b>20:00–22:00</b>.',
    'hero.h3': 'Monday to Friday, <b>business lunch € 25</b>.',
    'hero.m1s': 'Michelin', 'hero.m1': 'listed in the Guide', 'hero.m2': '918 Google reviews', 'hero.m3': 'steps from Turro',
    'hero.scroll': 'Discover', 'film.cap': 'The marble cocktail bar · over 200 labels',

    'kitchen.kicker': 'The kitchen',
    'kitchen.t1': 'Ingredients, technique,', 'kitchen.t2': 'and a touch of play.',
    'kitchen.p1': 'At Manna, Italian cooking turns creative without losing its soul: reinvented classics, ingredients you can taste, pairings that surprise. On the menu, two tasting journeys and dishes that change with the seasons, signed by chef Matteo Fronduti.',
    'kitchen.p2': 'The room is minimalist and rétro-chic — a warm lamp on every table — and the new marble cocktail bar, with over two hundred labels, invites you to stop even just for a drink. An intimate experience, listed in the Michelin Guide.',
    'kitchen.b1': 'Michelin listed', 'kitchen.b2': 'Cocktail bar', 'kitchen.b3': 'Tasting menus', 'kitchen.b4': 'Business lunch',

    'menu.kicker': 'The menu', 'menu.t1': 'A menu', 'menu.t2': 'that changes.',
    'menu.lead': 'A selection from the à la carte (service and cover included). In the room you’ll also find the two tasting journeys and, Monday to Friday, the business lunch at € 25.',
    'menu.cat1': 'Starters &amp; first courses', 'menu.cat2': 'Mains', 'menu.cat3': 'The signature dessert',
    'menu.i1': 'Escarole, green curry, cod, raisins and pine nuts',
    'menu.i2': 'Root salad, cauliflower and mustard mayonnaise',
    'menu.i3': 'Veal head, razor clams, oyster leaf, green apple and ginger',
    'menu.i4': 'Onion soup, foie gras and puff pastry',
    'menu.i5': 'Spaghetti, turnip tops, herring and horseradish',
    'menu.i6': 'Pacchero, smoked tomato conserve, chilli and lemon',
    'menu.i7': 'Rice, saffron pistils and raw beef marrow',
    'menu.i8': 'Rice, kidney, black cabbage, pounded lardo and aged vinegar',
    'menu.s1': 'Grilled radicchio, red fruits, miso and macadamia',
    'menu.s2': 'Deep-sea amberjack, artichokes and crab soup',
    'menu.s3': 'Lamb belly, puntarelle and bagna cauda',
    'menu.d1': 'Tarte Tatin with pepper ice cream',
    'menu.note': 'Two <strong>tasting journeys</strong> and a wide list of regional wines. Mon–Fri, <strong>business lunch € 25</strong>.',
    'menu.fine': 'Prices in euro from the à la carte (service and cover included); the menu changes with the seasons.',

    'gal.kicker': 'Gallery', 'gal.t1': 'By the light', 'gal.t2': 'of a lamp.',
    'gal.note': 'Real photos of the restaurant and dishes (source: Google). Photos © Manna.',

    'rev.kicker': 'Reviews', 'rev.t1': 'Unique flavours,', 'rev.t2': 'and a lovely chef.',
    'rev.gg': '918 reviews on Google',
    'rev.1': '“A mix of unique flavours, incredible ingredients and so much creativity.”',
    'rev.2': '“Great cooking, welcoming atmosphere, super friendly chef.”',
    'rev.3': '“A very relaxing atmosphere thanks to the lamps on every table.”',
    'rev.4': '“Really great dinner — the space is modern and intimate, the food creative but still very Italian.”',
    'rev.5': "“This place is so good. The relaxed nature, the decor, the disco ball in the toilet. It's just cool.”",
    'rev.note': 'Real reviews quoted verbatim from Google.',

    'src.google': 'Google',

    'book.kicker': 'Book', 'book.t1': 'A table,', 'book.t2': 'and a surprise.',
    'book.lead': 'Book by phone or message us on Instagram. Reservation recommended, especially in the evening. Monday to Friday there’s the business lunch at € 25.',

    'where.kicker': 'Find us', 'where.t1': 'In NoLo,', 'where.t2': 'the Turro area.',
    'where.metro': 'Turro and Rovereto metro (M1) nearby.', 'where.checking': 'Checking hours…', 'where.closed': 'Closed',
    'where.lunch': 'Mon–Fri: business lunch € 25.',

    'day.mon': 'Monday', 'day.tue': 'Tuesday', 'day.wed': 'Wednesday', 'day.thu': 'Thursday',
    'day.fri': 'Friday', 'day.sat': 'Saturday', 'day.sun': 'Sunday',

    'faq.kicker': 'FAQ', 'faq.t1': 'Before', 'faq.t2': 'you book.',
    'faq.q1': 'How do I book a table?',
    'faq.a1': 'Call us on 02 2680 9153 during opening hours, or DM us on Instagram (@mannamilano). Reservation recommended, especially in the evening.',
    'faq.q2': 'What kind of cuisine is it?',
    'faq.a2': 'Creative Italian cuisine: reinvented classics with a signature touch by chef Matteo Fronduti, with two tasting journeys and a menu that changes. Listed in the Michelin Guide.',
    'faq.q3': 'What are your opening hours?',
    'faq.a3': 'Open Monday to Saturday. Kitchen 12:30–14:00 and 20:00–22:00. Closed on Sunday.',
    'faq.q4': 'Is there a business lunch?',
    'faq.a4': 'Yes: Monday to Friday we offer a business lunch at € 25.',
    'faq.q5': 'Where are you and how do I get there?',
    'faq.a5': 'Piazzale Governo Provvisorio 6, in NoLo (20127 Milan), Turro area. Turro and Rovereto metro (M1) nearby.',

    'foot.tag': 'Creative Italian cuisine — NoLo, Milan',
    'foot.visit': 'Come and see us', 'foot.contact': 'Contact', 'foot.follow': 'Follow',
    'foot.demo': 'Demo website by Bespoke Studio · public data (Google). Photos © Manna.',
    'foot.up': 'Back to top ↑',

    'bar.call': 'Call', 'bar.ig': 'Instagram', 'bar.menu': 'The menu'
  };

  var i18nEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  i18nEls.forEach(function (el) { el.dataset.it = el.innerHTML; });
  var lang = 'it';
  function setLang (l) {
    lang = l;
    i18nEls.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (l === 'en' && EN[key] != null) el.innerHTML = EN[key];
      else el.innerHTML = el.dataset.it;
    });
    root.setAttribute('lang', l);
    var btn = document.getElementById('lang');
    if (btn) {
      btn.querySelector('.lang__it').classList.toggle('is-on', l === 'it');
      btn.querySelector('.lang__en').classList.toggle('is-on', l === 'en');
    }
    updateHours(l);
  }
  var langBtn = document.getElementById('lang');
  if (langBtn) langBtn.addEventListener('click', function () { setLang(lang === 'it' ? 'en' : 'it'); });

  updateHours('it');
  setInterval(function () { updateHours(lang); }, 60000);

  /* ---------- LIGHTBOX ---------- */
  var lb = document.getElementById('lightbox'), lbImg = document.getElementById('lb-img');
  var triggers = Array.prototype.slice.call(document.querySelectorAll('.ph'));
  var idx = 0, lastFocus = null;
  function openLb (i) {
    idx = (i + triggers.length) % triggers.length;
    lbImg.setAttribute('src', triggers[idx].getAttribute('data-full'));
    lbImg.setAttribute('alt', triggers[idx].querySelector('img').getAttribute('alt'));
    lb.hidden = false; document.body.classList.add('lb-open');
    lastFocus = document.activeElement; document.getElementById('lb-close').focus();
  }
  function closeLb () { lb.hidden = true; document.body.classList.remove('lb-open'); if (lastFocus) lastFocus.focus(); }
  triggers.forEach(function (t, i) { t.addEventListener('click', function () { openLb(i); }); });
  if (lb) {
    document.getElementById('lb-close').addEventListener('click', closeLb);
    document.getElementById('lb-next').addEventListener('click', function () { openLb(idx + 1); });
    document.getElementById('lb-prev').addEventListener('click', function () { openLb(idx - 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') openLb(idx + 1);
      else if (e.key === 'ArrowLeft') openLb(idx - 1);
    });
  }
})();
