/* Selected work (desktop, 900px and up).
   1. Stack: cards are sticky in CSS, so each one slides up over the one before it; the covered card shrinks and dims.
   2. Spread: once the last card is in place, the deck lays itself out on the Penpot grid: 2 x 2, each cover
      6 columns wide with its kicker, title and description underneath, and the page carries on from there. */
(function () {
  var stack = document.querySelector('.stack');
  if (!stack || document.documentElement.classList.contains('grid-view')) return;   // ?grid: plain grid prototype, no stack motion
  var cards = [].slice.call(stack.querySelectorAll('.card'));
  var tail = stack.querySelector('.stack-tail');
  var title = stack.querySelector('.work-title');   // pinned above the cards; leaves together with them
  var wide = window.matchMedia('(min-width: 900px)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');   // ui-wiki 1: no shrinking deck, the spread is a cut
  var n = cards.length;

  // card meta under each cover in the spread grid (a copy of the card's own kicker, title and description)
  var caps = cards.map(function (c, i) {
    c.style.setProperty('--i', i);
    var cap = document.createElement('div');
    cap.className = 'card-cap';
    [].forEach.call(c.querySelectorAll('.card-meta > *'), function (el) { cap.appendChild(el.cloneNode(true)); });
    c.appendChild(cap);
    return cap;
  });

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var SPREAD = 0.8;    // share of the tail used for the spread; the rest is a short hold

  function reset() {
    cards.forEach(function (c, i) {
      c.style.transform = ''; ['--dim', '--meta', '--inv', '--ch', '--pad'].forEach(function (p) { c.style.removeProperty(p); });
      caps[i].style.removeProperty('--cap'); caps[i].classList.remove('on');
    });
    stack.style.marginBottom = '';
    if (title) title.style.transform = '';
  }

  var queued = false;
  function update() {
    queued = false;
    if (!wide.matches || !tail) { reset(); return; }
    var vh = window.innerHeight;
    var W = stack.clientWidth, H = cards[0].offsetHeight;
    var M = n > 1 ? parseFloat(getComputedStyle(cards[1]).marginTop) || 0 : 0;
    var stickTop = function (i) { return parseFloat(getComputedStyle(cards[i]).top) || 0; };
    var sTop = stack.getBoundingClientRect().top;
    var T = tail.offsetHeight;
    // the title sits above the first card in the layout
    var ts = title ? getComputedStyle(title) : null;
    var head = title ? parseFloat(ts.marginTop) + title.offsetHeight + parseFloat(ts.marginBottom) : 0;
    var sBottom = sTop + stack.offsetHeight;

    // where each card sits right now (its layout box, before our transform), including when the stack lets go
    var tops = cards.map(function (c, i) { return Math.min(Math.max(sTop + head + i * (H + M), stickTop(i)), sBottom - H); });

    // spread progress: 0 when the last card lands, 1 at the end of the spread
    var last = n - 1;
    var past = stickTop(last) - (sTop + head + last * (H + M));
    var shift = tops[last] - stickTop(last);   // 0 while pinned, negative once the stack scrolls away
    var e = still.matches ? (past > T * SPREAD / 2 ? 1 : 0) : ease(clamp(past / (T * SPREAD)));

    // target grid, as on the live site: 2 columns of 6, each cover 592 x 384 with its meta underneath,
    // the first row 25 under the title, the next cover 240 below the one above's bottom
    var p = W / 1216, gap = 32 * p, COLS = 2;
    var w = (W - gap * (COLS - 1)) / COLS, s = w / W, h = w * 384 / 592;
    var stepY = h + 240 * p, META = 208 * p;   // 32 gap + 176 meta
    var tStick = title ? parseFloat(ts.top) || 0 : stickTop(0) - 25 * p;
    var rowTop = tStick + (title ? title.offsetHeight : 0) + 25 * p;
    var ch = lerp(H, h / s, e);                 // cover height in card pixels: the full card, then the grid's 592 x 384

    cards.forEach(function (c, i) {
      var next = cards[i + 1], t = 0;
      if (next && !still.matches) t = clamp(1 - (tops[i + 1] - tops[i]) / H);
      var d = 1 - 0.06 * t;                       // deck: covered cards shrink around their top center
      var col = i % COLS, row = Math.floor(i / COLS);
      var x = lerp((1 - d) * W / 2, col * (w + gap), e);
      var y = lerp(0, rowTop + row * stepY + shift - tops[i], e);
      var sc = lerp(d, s, e);
      c.style.transform = (x || y || sc !== 1) ? 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + sc.toFixed(4) + ')' : '';
      c.style.setProperty('--dim', (0.3 * t * (1 - e)).toFixed(3));
      c.style.setProperty('--meta', clamp(1 - e * 3).toFixed(3));
      c.style.setProperty('--inv', (1 / sc).toFixed(4));
      c.style.setProperty('--ch', ch.toFixed(1) + 'px');
      c.style.setProperty('--pad', (1 - e).toFixed(3));
      var cv = clamp((e - 0.7) / 0.3);
      caps[i].style.setProperty('--cap', cv.toFixed(3));
      caps[i].classList.toggle('on', cv > 0.5);
    });

    // the pinned title leaves together with the cards once the stack lets go
    if (title) {
      var tNow = Math.min(Math.max(sTop + parseFloat(ts.marginTop), tStick), sBottom - title.offsetHeight - parseFloat(ts.marginBottom));
      var tWant = Math.min(tNow, tStick + shift);
      title.style.transform = tWant < tNow ? 'translateY(' + (tWant - tNow).toFixed(2) + 'px)' : '';
    }

    // the grid ends at a different height than the big cards did: move the next section so it follows the grid
    var rows = Math.ceil(n / COLS), gridEnd = rowTop + (rows - 1) * stepY + h + META;
    stack.style.marginBottom = (gridEnd - (stickTop(last) + H)).toFixed(1) + 'px';
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();
