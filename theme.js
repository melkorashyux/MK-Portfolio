/* Theme toggle: remembers the choice, follows the device until one is made,
   and swaps the page with a circle that grows out of the button. */
(function () {
  var root = document.documentElement;
  var META = { light: '#F3F4F6', dark: '#141312' };
  function current() { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function apply(t) {
    root.dataset.theme = t;
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', META[t]);
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      b.setAttribute('aria-pressed', String(t === 'dark'));
    });
  }
  /* floating nav: a copy of the header (logo, section links, theme toggle) in a pill at the bottom center,
     shown once the header scrolls out of view; the link for the section on screen is marked */
  var header = document.querySelector('header.top');
  if (header && 'IntersectionObserver' in window) {
    var pill = document.createElement('div');
    pill.className = 'float-nav';
    var logo = header.querySelector('.h-logo'), nav = header.querySelector('.h-nav'), tog = header.querySelector('.theme-toggle');
    if (logo) { var l = logo.cloneNode(true); l.className = 'fn-logo'; pill.appendChild(l); }
    var links = [];
    // a case study lists its own sections (its section headings, then Contact); the home page copies the header links
    var heads = [].slice.call(document.querySelectorAll('.case h2.section-title[id]'));
    if (heads.length) {
      var cn = document.createElement('nav'); cn.className = 'fn-links'; cn.setAttribute('aria-label', 'Sections of this case study');
      heads.concat([document.getElementById('contact')]).forEach(function (h) {
        if (!h) return;
        var a = document.createElement('a'); a.href = '#' + h.id;
        a.textContent = h.id === 'contact' ? 'Contact' : (h.getAttribute('data-nav') || h.textContent.trim());
        cn.appendChild(a);
      });
      links = [].slice.call(cn.querySelectorAll('a')); pill.appendChild(cn);
    } else if (nav) {
      var nv = nav.cloneNode(true); nv.className = 'fn-links'; nv.setAttribute('aria-label', 'Sections');
      links = [].slice.call(nv.querySelectorAll('a')); pill.appendChild(nv);
    }
    if (tog) { var t = tog.cloneNode(true); t.innerHTML = t.innerHTML.replace(/tt-moon/g, 'tt-moon-f'); pill.appendChild(t); }
    document.body.appendChild(pill);
    // fade the right edge of the links only when they overflow the pill (phones, long case studies)
    var fl = pill.querySelector('.fn-links');
    var fit = function () { if (fl) fl.classList.toggle('scrolls', fl.scrollWidth > fl.clientWidth + 1); };
    window.addEventListener('resize', fit);
    var focusables = [].slice.call(pill.querySelectorAll('a, button'));
    var setShown = function (show) {
      pill.classList.toggle('on', show);
      if (show) pill.removeAttribute('aria-hidden'); else pill.setAttribute('aria-hidden', 'true');
      focusables.forEach(function (el) { el.tabIndex = show ? 0 : -1; });
    };
    setShown(false);
    fit();
    // watch the logo, not the header: on desktop the header has no box of its own (its parts sit on the page grid)
    var watch = header.querySelector('.h-logo') || header;
    new IntersectionObserver(function (es) { setShown(!es[0].isIntersecting); }).observe(watch);

    // mark the section you're reading: the last one whose heading has passed 40% of the screen
    var targets = links.map(function (a) {
      var h = a.getAttribute('href') || '', i = h.indexOf('#');
      var samePage = i === 0 || h.slice(0, i) === '' || location.pathname.split('/').pop() === h.slice(0, i) || (h.slice(0, i) === 'index.html' && /\/$|index\.html$/.test(location.pathname));
      return samePage && i > -1 ? document.getElementById(h.slice(i + 1)) : null;
    });
    var queued = false;
    var mark = function () {
      queued = false;
      var on = -1, line = window.innerHeight * 0.4;
      targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top < line) on = i; });
      // the last section can't scroll up to the line, so at the bottom of the page it's the one you're reading
      var end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (end) for (var k = targets.length - 1; k >= 0; k--) if (targets[k]) { on = k; break; }
      links.forEach(function (a, i) { a.classList.toggle('is-on', i === on); });
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }
  apply(current());
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) {}
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || reduce) { apply(next); return; }
      var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var vt = document.startViewTransition(function () { apply(next); });
      /* safety net: if the transition can't run (busy tab, unsupported setup), switch anyway */
      setTimeout(function () { if (current() !== next) apply(next); }, 500);
      vt.finished.catch(function () { if (current() !== next) apply(next); });
      vt.ready.then(function () {
        root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 700, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' });
      });
    });
  });
  /* follow the device setting until the visitor picks one */
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', function (e) { if (!localStorage.getItem('theme')) apply(e.matches ? 'dark' : 'light'); });
  } catch (e) {}
})();

/* Pretty wrap: glue the last two words of every text block with a no-break space,
   so a line never ends up with one word on its own. Short titles (under 4 words) are left free. */
(function () {
  var els = document.querySelectorAll('p, li, h1, h2, h3, dd, figcaption');
  els.forEach(function (el) {
    if (el.closest('header.top, nav')) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    var full = nodes.map(function (t) { return t.data; }).join('');
    if (full.trim().split(/\s+/).length < 4) return;
    var end = full.replace(/\s+$/, '').length, i = full.lastIndexOf(' ', end - 1);
    if (i < 0) return;
    for (var k = 0, pos = 0; k < nodes.length; k++) {
      var len = nodes[k].data.length;
      if (i < pos + len) { var d = nodes[k].data, j = i - pos; nodes[k].data = d.slice(0, j) + ' ' + d.slice(j + 1); return; }
      pos += len;
    }
  });
})();

/* Footer clock: Mostafa's local time in Cairo (daylight saving included), 12-hour, e.g. "6:30 PM · Egypt GMT+2".
   Without JavaScript the footer just says "Egypt GMT+2". Updates every 30 seconds. */
(function () {
  var els = document.querySelectorAll('.clock');
  if (!els.length) return;
  try {
    var f = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'shortOffset' });
    var tick = function () {
      var parts = f.formatToParts(new Date()), get = function (t) {
        for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value;
        return '';
      };
      var text = get('hour') + ':' + get('minute') + ' ' + get('dayPeriod').toUpperCase() + ' · Egypt ' + get('timeZoneName');
      els.forEach(function (el) { el.textContent = text; });
    };
    tick(); setInterval(tick, 30000);
  } catch (e) {}
})();

/* local preview only: the design grid overlay (press G) */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  var dg = document.createElement('script'); dg.src = 'dev-grid.js?v=1'; dg.defer = true; document.head.appendChild(dg);
}

// phones: the header has no Experience link, so About lands on Experience (it sits just above About)
(function () {
  var phone = window.matchMedia('(max-width: 899.98px)');
  document.querySelectorAll('header.top .h-nav a[href$="#about"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!phone.matches) return;
      var url = a.getAttribute('href').replace(/#about$/, '#experience');
      var here = url.charAt(0) === '#' || url.split('#')[0] === location.pathname.split('/').pop();
      var target = here && document.getElementById('experience');
      if (!target) { e.preventDefault(); location.href = url; return; }
      e.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#experience');
    });
  });
})();
