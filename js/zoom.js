/*
  ZOOM for the page readers (manga, Shenanigans, light novel, GO! GO! Book), in page-by-page mode.
  - Two fingers: pinch to zoom in or out around your fingers, and move around while pinching.
  - One finger while zoomed in: drag to look around the page.
  - Double-tap: zoom in 2.5x on that spot, or back out to the whole page.
  - Buttons: + / − / Fit in the corner of the page. On a computer: Ctrl + mouse wheel, and drag while zoomed.
  While zoomed in, taps and swipes move around the page instead of turning it.
  Zoomer(box, { content: fn -> element to zoom, enabled: fn -> bool, max: 4 })
*/
window.Zoomer = function (box, o) {
  var MAX = o.max || 4, s = 1, x = 0, y = 0, zEl = null;
  var pts = {}, n = 0, pinch = null, pan = null, moved = false, lastType = 'mouse';
  var lastTap = { t: 0, x: 0, y: 0 }, pinchedAt = 0, dblAt = 0, tapTimer = null, bypass = false;

  var ctl = document.createElement('div');
  ctl.className = 'zoom-ctl';
  ctl.innerHTML = '<button type="button" class="z-out" aria-label="Zoom out">−</button>' +
    '<button type="button" class="z-in" aria-label="Zoom in">+</button>' +
    '<button type="button" class="z-reset" aria-label="Show the whole page" hidden>Fit</button>';
  box.appendChild(ctl);

  function el() { return o.content ? o.content() : null; }
  function on() { return !!el() && (!o.enabled || o.enabled()); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Where the content sits without zoom, and the part of the screen it may use
  function geom() {
    var e = el(), r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
    return {
      left: r.left - x, top: r.top - y, w: r.width / s, h: r.height / s,
      vl: Math.max(b.left, 0), vr: Math.min(b.right, innerWidth), vt: Math.max(b.top, 0), vb: Math.min(b.bottom, innerHeight)
    };
  }
  function fit(pos, base, size, lo, hi) {
    var a = lo - base, b = hi - base - size;
    return size <= hi - lo ? Math.min(Math.max(pos, a), b) : Math.min(Math.max(pos, b), a);
  }
  function clamp(g) { x = fit(x, g.left, g.w * s, g.vl, g.vr); y = fit(y, g.top, g.h * s, g.vt, g.vb); }

  function apply(anim) {
    var e = el();
    if (zEl && zEl !== e) { zEl.style.transform = ''; zEl.style.willChange = ''; }
    if (!e) return;
    if (s <= 1.01) { s = 1; x = 0; y = 0; }
    zEl = e;
    e.style.transformOrigin = '0 0';
    e.style.transition = anim ? 'transform .22s ease' : 'none';
    e.style.transform = s === 1 ? '' : 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    e.style.willChange = s === 1 ? '' : 'transform';
    box.classList.toggle('is-zoomed', s > 1);
    document.documentElement.classList.toggle('reader-zoomed', s > 1);
    ctl.querySelector('.z-reset').hidden = s === 1;
    ctl.querySelector('.z-out').disabled = s === 1;
    ctl.querySelector('.z-in').disabled = s >= MAX;
  }
  function zoomTo(ns, cx, cy, anim) {
    if (!on()) return;
    var g = geom();
    ns = Math.min(MAX, Math.max(1, ns));
    if (cx == null) { cx = (g.vl + g.vr) / 2; cy = (g.vt + g.vb) / 2; }
    var lx = (cx - g.left - x) / s, ly = (cy - g.top - y) / s;
    s = ns; x = cx - g.left - lx * s; y = cy - g.top - ly * s;
    if (s > 1) clamp(g);
    apply(anim);
  }
  function reset(anim) {
    s = 1; x = 0; y = 0;
    if (zEl) { zEl.style.transition = anim ? 'transform .22s ease' : 'none'; zEl.style.transform = ''; zEl.style.willChange = ''; }
    box.classList.remove('is-zoomed');
    document.documentElement.classList.remove('reader-zoomed');
    ctl.querySelector('.z-reset').hidden = true;
    ctl.querySelector('.z-out').disabled = true;
    ctl.querySelector('.z-in').disabled = false;
  }
  function refresh() {
    var ok = !o.enabled || o.enabled();
    box.style.touchAction = ok ? 'none' : '';
    ctl.hidden = !ok;
    if (!ok) reset(false);
  }

  function begin() {
    var ids = Object.keys(pts);
    if (ids.length >= 2) {
      var a = pts[ids[0]], b = pts[ids[1]], g = geom(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      pinch = { d: Math.max(dist(a, b), 1), s: s, g: g, lx: (mx - g.left - x) / s, ly: (my - g.top - y) / s };
      pan = null; moved = true;
    } else if (ids.length === 1) {
      var p = pts[ids[0]];
      pinch = null; pan = { x: p.x, y: p.y, tx: x, ty: y, sy: scrollY };
    }
  }

  box.addEventListener('pointerdown', function (e) {
    if (!on() || e.target.closest('.zoom-ctl')) return;
    lastType = e.pointerType;
    if (e.pointerType === 'mouse' && (e.button !== 0 || s === 1)) return;   // mouse drags only when zoomed in
    if (n === 0) moved = false;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    n = Object.keys(pts).length;
    begin();
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  addEventListener('pointermove', function (e) {
    var p = pts[e.pointerId];
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    var ids = Object.keys(pts);
    if (pinch && ids.length >= 2) {
      var a = pts[ids[0]], b = pts[ids[1]];
      s = Math.min(MAX, Math.max(1, pinch.s * dist(a, b) / pinch.d));
      x = (a.x + b.x) / 2 - pinch.g.left - pinch.lx * s;
      y = (a.y + b.y) / 2 - pinch.g.top - pinch.ly * s;
      clamp(pinch.g); apply(false);
      pinchedAt = Date.now();
    } else if (pan) {
      var dx = e.clientX - pan.x, dy = e.clientY - pan.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
      if (s > 1) { x = pan.tx + dx; y = pan.ty + dy; clamp(geom()); apply(false); }
      else if (lastType === 'touch' && Math.abs(dy) > Math.abs(dx)) window.scrollTo(0, pan.sy - dy);   // let the page scroll normally
    }
  });
  function up(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    n = Object.keys(pts).length;
    if (n >= 1) { begin(); return; }
    pinch = null; pan = null;
    if (s < 1.05 && s !== 1) { s = 1; apply(true); }
    if (e.type === 'pointerup' && lastType === 'touch' && !moved) {
      var now = Date.now();
      if (now - lastTap.t < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
        lastTap.t = 0; dblAt = now;
        if (s > 1) { reset(true); } else zoomTo(2.5, e.clientX, e.clientY, true);
      } else lastTap = { t: now, x: e.clientX, y: e.clientY };
    }
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  // Taps: while zoomed in they never turn the page. Otherwise a single tap turns the page as usual
  // (on touch screens after a short pause, so a double-tap can zoom instead).
  box.addEventListener('click', function (e) {
    if (bypass || !on() || e.target.closest('.zoom-ctl') || e.detail === 0) return;
    var stop = function () { e.stopPropagation(); e.preventDefault(); };
    if (s > 1 || moved || Date.now() - pinchedAt < 400 || Date.now() - dblAt < 400) { stop(); return; }
    if (lastType !== 'touch') return;
    stop();
    if (tapTimer) return;
    var t = e.target, cx = e.clientX, cy = e.clientY;
    tapTimer = setTimeout(function () {
      tapTimer = null;
      if (s > 1 || Date.now() - dblAt < 400) return;
      bypass = true;
      try { t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, detail: 1 })); }
      finally { bypass = false; }
    }, 280);
  }, true);

  box.addEventListener('wheel', function (e) {
    if (!on() || !e.ctrlKey) return;
    e.preventDefault();
    zoomTo(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY, false);
  }, { passive: false });

  ctl.querySelector('.z-in').addEventListener('click', function () { zoomTo(s * 1.6, null, null, true); });
  ctl.querySelector('.z-out').addEventListener('click', function () { zoomTo(s / 1.6, null, null, true); });
  ctl.querySelector('.z-reset').addEventListener('click', function () { reset(true); });
  addEventListener('resize', function () { reset(false); });

  refresh(); reset(false);
  return {
    reset: reset, refresh: refresh,
    zoomIn: function () { zoomTo(s * 1.6, null, null, true); },
    zoomOut: function () { zoomTo(s / 1.6, null, null, true); },
    isZoomed: function () { return s > 1; },
    // true while zoomed or just after a pinch / double-tap, so swipes don't turn the page
    busy: function () { return s > 1 || n > 1 || Date.now() - pinchedAt < 500 || Date.now() - dblAt < 500; }
  };
};
