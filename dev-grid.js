/* Design guidelines overlay, local preview only (theme.js loads this on localhost / 127.0.0.1, never on the live site).
   Draws the 12 columns and every grid row (72 tall, 32 gutters) of each page grid, using the rows the browser
   actually laid out, so tall rows like the Selected work stack show at their real height.
   Press G to show or hide; the choice is remembered. */
(function () {
  var KEY = 'mk-grid';
  var style = document.createElement('style');
  style.textContent =
    '.dev-grid{position:absolute;left:0;top:0;pointer-events:none;z-index:40}' +
    '.dev-grid i{position:absolute;display:block}' +
    '.dev-grid .c{top:0;bottom:0;background:rgba(255,64,64,.05)}' +
    '.dev-grid .r{left:0;right:0;border-block:1px solid rgba(40,120,255,.3)}' +
    '.dev-grid b{position:absolute;left:-28px;font:500 10px/12px Geist,system-ui,sans-serif;color:rgba(40,120,255,.8)}' +
    'html:not(.show-grid) .dev-grid{display:none}' +
    '.dev-grid-tip{position:fixed;left:16px;bottom:16px;z-index:60;font:500 12px/16px Geist,system-ui,sans-serif;padding:6px 10px;border-radius:999px;background:rgba(255,64,64,.9);color:#fff;pointer-events:none}';
  document.head.appendChild(style);
  var tip = document.createElement('div'); tip.className = 'dev-grid-tip'; tip.textContent = 'Grid · G to hide';
  document.body.appendChild(tip);

  function px(list) { return list.split(' ').map(parseFloat).filter(function (n) { return !isNaN(n); }); }
  function draw() {
    document.querySelectorAll('.dev-grid').forEach(function (g) { g.remove(); });
    document.querySelectorAll('.home, .cs-grid').forEach(function (el) {
      var cs = getComputedStyle(el);
      if (cs.display !== 'grid') return;
      var cols = px(cs.gridTemplateColumns), rows = px(cs.gridTemplateRows);
      var cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
      var pl = parseFloat(cs.paddingLeft), pt = parseFloat(cs.paddingTop);
      if (cs.position === 'static') el.style.position = 'relative';
      var g = document.createElement('div'); g.className = 'dev-grid'; g.setAttribute('aria-hidden', 'true');
      var w = cols.reduce(function (a, b) { return a + b; }, 0) + cg * (cols.length - 1);
      var h = rows.reduce(function (a, b) { return a + b; }, 0) + rg * Math.max(0, rows.length - 1);
      g.style.cssText = 'left:' + pl + 'px;top:' + pt + 'px;width:' + w + 'px;height:' + h + 'px';
      var x = 0; cols.forEach(function (c) { var i = document.createElement('i'); i.className = 'c'; i.style.left = x + 'px'; i.style.width = c + 'px'; g.appendChild(i); x += c + cg; });
      var y = 0; rows.forEach(function (r, n) {
        var i = document.createElement('i'); i.className = 'r'; i.style.top = y + 'px'; i.style.height = r + 'px';
        var b = document.createElement('b'); b.textContent = n + 1; i.appendChild(b); g.appendChild(i); y += r + rg;
      });
      el.appendChild(g);
    });
  }
  function set(on) { document.documentElement.classList.toggle('show-grid', on); tip.style.display = on ? '' : 'none'; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  set(saved !== '0');
  draw();
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 150); });
  window.addEventListener('load', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) set(!document.documentElement.classList.contains('show-grid'));
  });
})();
