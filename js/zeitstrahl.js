/* Zeitstrahl: ein Strich pro 20 Jahre, rote Striche tragen ein Reich. Ohne Skript bleibt die Liste aller Reiche sichtbar. */
(function () {
  var root = document.querySelector('.zs');
  if (!root) return;
  var step = +root.dataset.step, from = +root.dataset.from, to = +root.dataset.to;
  var items = Array.prototype.slice.call(root.querySelectorAll('.zs-item'))
    .sort(function (a, b) { return +a.dataset.start - +b.dataset.start; });
  var panel = root.querySelector('.zs-panel');
  var dial = root.querySelector('.zs-dial');
  var track = root.querySelector('.zs-track');
  var row = root.querySelector('.zs-row');
  var label = root.querySelector('.zs-label');
  var prev = root.querySelector('[data-dir="-1"]');
  var next = root.querySelector('[data-dir="1"]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CELL = 13, MAXH = 64;

  var count = Math.floor((to - from) / step) + 1;
  var dashes = [], byIndex = {};
  items.forEach(function (it, i) { byIndex[Math.floor((+it.dataset.start - from) / step)] = i; });
  for (var d = 0; d < count; d++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'zs-dash'; b.tabIndex = -1;
    var year = from + d * step;
    if (byIndex[d] === undefined) { b.disabled = true; b.setAttribute('aria-hidden', 'true'); }
    else { b.dataset.i = byIndex[d]; b.setAttribute('aria-label', items[byIndex[d]].querySelector('h2').textContent); b.title = items[byIndex[d]].querySelector('h2').textContent; }
    var bar = document.createElement('span'); bar.className = 'bar'; b.appendChild(bar);
    if (d % 5 === 0) { var t = document.createElement('span'); t.className = 'tick'; t.setAttribute('aria-hidden', 'true'); t.textContent = year < 0 ? Math.abs(year) + ' v. Chr.' : (year === 0 ? '0' : year); b.appendChild(t); }
    row.appendChild(b); dashes.push(b);
  }
  row.style.width = (count * CELL - 3) + 'px';

  var current = -1;
  function dashIndexOf(i) { return Math.floor((+items[i].dataset.start - from) / step); }
  function show(i, instant) {
    if (i < 0 || i >= items.length) return;
    var first = current === -1;
    current = i;
    var ai = dashIndexOf(i);
    dashes.forEach(function (b, d) {
      var dist = Math.abs(d - ai);
      var k = Math.exp(-(dist * dist) / (2 * 4.5 * 4.5));
      b.querySelector('.bar').style.height = (24 + 40 * k) + 'px';
      b.classList.toggle('on', d === ai);
      if (d === ai) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
    });
    var w = track.clientWidth;
    row.style.transition = (instant || first || reduce) ? 'none' : '';
    row.style.transform = 'translateX(' + (w / 2 - (ai * CELL + 5)) + 'px)';
    label.textContent = items[i].dataset.label;
    prev.disabled = i === 0; next.disabled = i === items.length - 1;
    var swap = function () {
      panel.innerHTML = '';
      var clone = items[i].cloneNode(true);
      clone.removeAttribute('id'); clone.classList.add('zs-current');
      Array.prototype.forEach.call(clone.querySelectorAll('.reveal'), function (el) { el.classList.remove('reveal'); });
      panel.appendChild(clone);
      panel.classList.remove('out');
    };
    if (first || reduce) swap();
    else { panel.classList.add('out'); setTimeout(swap, 140); }
    window.zsCurrent = items[i].id.replace(/^z-/, '');
    document.dispatchEvent(new CustomEvent('zs:change', { detail: { id: window.zsCurrent } }));
    if (history.replaceState) history.replaceState(null, '', '#' + items[i].id.replace(/^z-/, ''));
  }

  row.addEventListener('click', function (e) {
    var b = e.target.closest('.zs-dash');
    if (b && b.dataset.i !== undefined) show(+b.dataset.i);
  });
  prev.addEventListener('click', function () { show(current - 1); });
  next.addEventListener('click', function () { show(current + 1); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { show(current - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { show(current + 1); e.preventDefault(); }
  });
  window.addEventListener('resize', function () { show(current, true); });

  root.classList.add('zs-on');
  dial.hidden = false;
  var start = items.map(function (it) { return it.id.replace(/^z-/, ''); }).indexOf(location.hash.slice(1));
  show(start >= 0 ? start : 0, true);
})();
