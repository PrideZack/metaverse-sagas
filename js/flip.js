/*
  PAGE TURN (v15.5, middle-of-the-edge turns fixed in v21) — shared by the manga, Shenanigans, the light novel and the GO! GO! / Guide Book readers.

  A page turns like real paper: it folds along a line that follows the corner you are holding, the part
  that has turned over shows the back of the sheet, and the page underneath appears with a soft shadow
  along the fold. Covers are stiff: they swing open around the spine instead of bending.

  Grab a page by its outer edge or a corner and drag (mouse, finger or pen); let go past the middle (or
  flick) and it turns, otherwise it falls back. Held by a corner, the page folds diagonally from that corner;
  held by the middle part of the edge, the fold stays upright and the sheet turns over flat along the spine,
  landing square on the top margin (moving up or down only tilts it a touch, and the tilt fades out as it lands). On a computer, pointing at a corner or the middle of the edge lifts
  it a little.
  Clicks, taps, swipes and the arrow keys still work: the readers call turn() and the page turns by itself.
  All of this only happens while the whole page (both pages in a spread) is on screen; when part of it is
  scrolled away, the page can't be grabbed and the buttons and keys change the page without the animation.

  PageCurl(stage, options) returns { turn(dir), busy(), finish(), refresh() }.
    stage            the positioned element the pages sit in (the turning sheet is drawn inside it)
    options.page()   the page element on the forward side: the page itself in single-page view, or the
                     right-hand page of a two-page spread (left-hand in right-to-left reading)
    options.spread() true when two pages are open side by side (the sheet then lands on the other page)
    options.rtl()    true for right-to-left reading (manga order)
    options.enabled() false while zoomed in, in scroll mode, etc.
    options.can(dir) whether there is a page to turn to (dir 1 = forward, -1 = back)
    options.hard(dir) true when the sheet being turned is a cover
    options.faces(dir) { front, back, under, leftUnder, hide }: copies of the pages to draw
        front      the side of the turning sheet that faces you at the start (forward turns: the current page)
        back       the other side of the sheet (null: plain paper, used in single-page view)
        under      the page that the sheet uncovers on the forward side
        leftUnder  (spreads) the page the sheet uncovers on the other side
        hide       real page elements to hide while the copies are on screen
    options.commit(dir) switch the reader to the new page(s), instantly; called when a turn completes
*/
(function () {
  var root = document.documentElement;
  function reduced() {
    var m = root.getAttribute('data-motion');
    return m === 'reduce' || (!m && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function px(v) { return Math.round(v * 10) / 10 + 'px'; }
  function poly(pts) { return pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + pts.map(function (p) { return px(p[0]) + ' ' + px(p[1]); }).join(',') + ')'; }
  // keep the part of a polygon on one side of the line through m with normal n (side 1: where (p-m)·n <= 0, side -1: >= 0)
  function clip(pts, m, n, side) {
    var out = [], d = function (p) { return side * ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]); };
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length], da = d(a), db = d(b);
      if (da <= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { var t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  // a CSS gradient across a w x h box, measured in px from the line through q, travelling in direction n
  function grad(w, h, q, n, stops) {
    var th = Math.atan2(n[0], -n[1]), L = Math.abs(w * Math.sin(th)) + Math.abs(h * Math.cos(th));
    var sx = w / 2 - n[0] * L / 2, sy = h / 2 - n[1] * L / 2, base = (q[0] - sx) * n[0] + (q[1] - sy) * n[1];
    return 'linear-gradient(' + (th * 180 / Math.PI).toFixed(2) + 'deg,' + stops.map(function (s) { return s[1] + ' ' + px(base + s[0]); }).join(',') + ')';
  }
  // copy a page so it can be drawn on the sheet (canvases are copied pixel for pixel)
  function copy(node) {
    if (!node) return null;
    var c = node.cloneNode(true);
    if (c.removeAttribute) { c.removeAttribute('id'); c.removeAttribute('hidden'); }
    var src = node.querySelectorAll ? node.querySelectorAll('canvas') : [], dst = c.querySelectorAll ? c.querySelectorAll('canvas') : [];
    if (node.tagName === 'CANVAS') { src = [node]; dst = [c]; }
    for (var i = 0; i < src.length; i++) { try { dst[i].getContext('2d').drawImage(src[i], 0, 0); } catch (e) {} }
    return c;
  }
  window.PageCurl = function (stage, o) {
    var ov = null, S = null, raf = 0, hover = null, grabs = [], swallowUntil = 0;
    function g() {
      var el = o.page && o.page(); if (!el) return null;
      var r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return { x: r.left - s.left - stage.clientLeft + stage.scrollLeft, y: r.top - s.top - stage.clientTop + stage.scrollTop, W: r.width, H: r.height,
        L: r.left, T: r.top, R: r.right, spread: !!(o.spread && o.spread()), rtl: !!(o.rtl && o.rtl()) };
    }
    // pointer position in page space: x = distance from the spine towards the outer edge, y from the top
    function local(e, G) { return [G.rtl ? G.R - e.clientX : e.clientX - G.L, e.clientY - G.T]; }

    /* ---------- drawing ---------- */
    function layer(cls, node, x) {
      var d = document.createElement('div'); d.className = 'curl-l ' + cls;
      if (x) d.style.left = px(x);
      if (node) { var w = document.createElement('div'); w.className = 'curl-c'; w.appendChild(node); d.appendChild(w); }
      ov.appendChild(d); return d;
    }
    function build(dir, G) {
      var f = o.faces(dir) || {};
      var hard = !!(o.hard && o.hard(dir));
      ov = document.createElement('div');
      ov.className = 'curl' + (G.rtl ? ' rtl' : '') + (hard ? ' hard' : '');
      ov.style.cssText = 'left:' + px(G.x) + ';top:' + px(G.y) + ';width:' + px(G.W) + ';height:' + px(G.H);
      var P = { G: G, dir: dir, hard: hard, hide: f.hide || [] };
      if (f.leftUnder) P.lu = layer('curl-lu', copy(f.leftUnder), -G.W);
      if (f.under) P.under = layer('curl-under', copy(f.under));
      var back = f.back ? copy(f.back) : null;
      if (!back) {                                        // plain paper, with the drawing showing through faintly
        back = document.createElement('div'); back.className = 'curl-paper';
        var th = copy(f.front); if (th) { th.classList.add('curl-through'); back.appendChild(th); }
      }
      if (hard) {
        P.ushade = layer('curl-ushade');
        P.sheet = document.createElement('div'); P.sheet.className = 'curl-sheet';
        var fr = document.createElement('div'); fr.className = 'curl-face curl-face--front';
        var fc = document.createElement('div'); fc.className = 'curl-c'; fc.appendChild(copy(f.front)); fr.appendChild(fc);
        var bk = document.createElement('div'); bk.className = 'curl-face curl-face--back';
        var bc = document.createElement('div'); bc.className = 'curl-c'; bc.appendChild(back); bk.appendChild(bc);
        P.fshade = document.createElement('div'); P.fshade.className = 'curl-shade'; fr.appendChild(P.fshade);
        P.bshade = document.createElement('div'); P.bshade.className = 'curl-shade'; bk.appendChild(P.bshade);
        P.sheet.appendChild(fr); P.sheet.appendChild(bk); ov.appendChild(P.sheet);
      } else {
        P.ushade = layer('curl-ushade');
        P.front = layer('curl-front', copy(f.front));
        P.drop = layer('curl-drop'); P.dropIn = document.createElement('div'); P.dropIn.className = 'curl-drop-in'; P.drop.appendChild(P.dropIn);
        P.back = layer('curl-back', back);
        P.bshade = document.createElement('div'); P.bshade.className = 'curl-shade'; P.back.appendChild(P.bshade);
      }
      stage.appendChild(ov);
      P.ov = ov;
      P.hide.forEach(function (el) { if (el) el.style.visibility = 'hidden'; });
      return P;
    }
    // remove a turn's copies (the current turn, or an older one that finished while a new one started)
    function clean(s) {
      s = s || S;
      if (!s) return;
      if (s === S) { cancelAnimationFrame(raf); raf = 0; S = null; ov = null; }
      s.hide.forEach(function (el) { if (el) el.style.visibility = ''; }); s.hide = [];
      if (s.ov) s.ov.remove();
    }
    // where the corner can go: the sheet stays attached at the spine, like paper
    function isMid(C, H) { return C[1] > 0 && C[1] < H; }
    function limit(p, C, W, H) {
      if (isMid(C, H)) {
        // v21: held by the middle of the edge. The sheet is bound along the whole spine, so it can't swing around
        // the middle of the spine: the fold stays (almost) upright and the turned sheet keeps its top edge level
        // with the top of the page, like a real book. Moving up or down only tilts it a touch, and that tilt
        // fades away as the sheet lands, so it always ends square on the top margin.
        var x = Math.max(-W, Math.min(W, p[0]));
        var room = Math.min(1, Math.max(0, (x + W) / W));          // 1 until halfway over, then down to 0 as it lands
        var t = H * .035 * room;
        return [x, Math.max(C[1] - t, Math.min(C[1] + t, p[1]))];
      }
      var top = C[1] === 0, s1 = top ? [0, 0] : [0, H], s2 = top ? [0, H] : [0, 0], D = Math.sqrt(W * W + H * H);
      var dx = p[0] - s1[0], dy = p[1] - s1[1], d = Math.sqrt(dx * dx + dy * dy);
      if (d > W) p = [s1[0] + dx * W / d, s1[1] + dy * W / d];
      dx = p[0] - s2[0]; dy = p[1] - s2[1]; d = Math.sqrt(dx * dx + dy * dy);
      if (d > D) p = [s2[0] + dx * D / d, s2[1] + dy * D / d];
      return p;
    }
    // draw the sheet with its corner at p (page space)
    function draw(p) {
      var P = S, W = P.G.W, H = P.G.H, C = P.C;
      P.p = p;
      if (P.hard) {
        var a = Math.max(0, Math.min(1, (C[0] - p[0]) / (2 * W))) * 180;
        P.sheet.style.transform = 'rotateY(' + (-a).toFixed(2) + 'deg)';
        var k = Math.sin(a * Math.PI / 180);
        P.fshade.style.background = 'rgba(0,0,0,' + (a < 90 ? a / 90 * .35 : 0).toFixed(3) + ')';
        P.bshade.style.background = 'rgba(0,0,0,' + (a > 90 ? (180 - a) / 90 * .35 : 0).toFixed(3) + ')';
        P.ushade.style.background = 'linear-gradient(90deg, rgba(0,0,0,' + (.45 * k).toFixed(3) + '), rgba(0,0,0,0) ' + Math.round(20 + 40 * k) + '%)';
        P.ushade.style.opacity = a < 90 ? 1 : 0;
        // single-page view: there is no left-hand page for the open cover to lie on, so it fades out there
        // (on the faces, not the sheet: opacity on the sheet would flatten it and show the cover mirrored)
        var fo = P.G.spread || a < 120 ? '1' : Math.max(0, (180 - a) / 60).toFixed(3);
        P.sheet.firstChild.style.opacity = fo; P.sheet.lastChild.style.opacity = fo;
        return;
      }
      var vx = C[0] - p[0], vy = C[1] - p[1], dist = Math.sqrt(vx * vx + vy * vy);
      var rect = [[0, 0], [W, 0], [W, H], [0, H]];
      if (dist < .5) {
        P.front.style.clipPath = 'none'; P.back.style.display = 'none'; P.drop.style.display = 'none'; P.ushade.style.background = 'none';
        return;
      }
      P.back.style.display = ''; P.drop.style.display = '';
      var n = [vx / dist, vy / dist], m = [(C[0] + p[0]) / 2, (C[1] + p[1]) / 2];
      var kept = clip(rect, m, n, 1), lifted = clip(rect, m, n, -1);
      P.front.style.clipPath = poly(kept);
      // the back of the sheet = the lifted part, reflected across the fold (and read the right way round)
      var L00 = 1 - 2 * n[0] * n[0], L01 = -2 * n[0] * n[1], L11 = 1 - 2 * n[1] * n[1], md = 2 * (m[0] * n[0] + m[1] * n[1]);
      var tx = md * n[0], ty = md * n[1];
      var mtx = 'matrix(' + [-L00, -L01, L01, L11, L00 * W + tx, L01 * W + ty].map(function (v) { return v.toFixed(4); }).join(',') + ')';
      var backPoly = poly(lifted.map(function (q) { return [W - q[0], q[1]]; }));
      P.back.style.transform = mtx; P.back.style.clipPath = backPoly;
      P.drop.style.transform = mtx + ' translate(' + px(-6) + ',' + px(5) + ')'; P.dropIn.style.clipPath = backPoly;
      // shading: a soft shadow on the page underneath, and the curve of the paper on the back of the sheet
      var sw = Math.max(14, Math.min(dist * .4, W * .35)), k2 = Math.min(1, dist / 60);
      P.ushade.style.clipPath = poly(lifted);
      P.ushade.style.background = grad(W, H, m, n, [[0, 'rgba(0,0,0,' + (.5 * k2).toFixed(3) + ')'], [sw * .35, 'rgba(0,0,0,' + (.2 * k2).toFixed(3) + ')'], [sw, 'rgba(0,0,0,0)']]);
      var sb = Math.max(18, Math.min(dist * .55, W * .6));
      P.bshade.style.background = grad(W, H, [W - m[0], m[1]], [-n[0], n[1]], [
        [0, 'rgba(0,0,0,.32)'], [sb * .08, 'rgba(0,0,0,.12)'], [sb * .22, 'rgba(255,255,255,.4)'], [sb * .5, 'rgba(255,255,255,.12)'],
        [sb, 'rgba(0,0,0,.1)'], [sb * 1.6, 'rgba(0,0,0,.04)'], [sb * 2.4, 'rgba(0,0,0,0)']]);
    }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    // move the corner from where it is to `to`, lifting it a little on the way (so the page curves)
    function glide(to, ms, done) {
      cancelAnimationFrame(raf);
      var from = S.p.slice(), t0 = performance.now(), W = S.G.W, H = S.G.H, lift = isMid(S.C, H) ? 0 : (S.C[1] === 0 ? 1 : -1) * H * .16 * Math.min(1, Math.abs(to[0] - from[0]) / (2 * W));
      (function step(now) {
        if (!S) return;
        var t = Math.min(1, (now - t0) / ms), e = ease(t);
        var p = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + lift * Math.sin(Math.PI * e)];
        draw(S.hard ? p : limit(p, S.C, W, H));
        if (t < 1) raf = requestAnimationFrame(step); else { raf = 0; done(); }
      })(t0);
    }
    function cornerSize(G) { return Math.max(46, Math.min(G.W * .22, 120)); }
    // which point of the outer edge is held: the top corner, the bottom corner, or (in between) the middle
    function corner(G, y) { var c = cornerSize(G); return [G.W, y < c ? 0 : y > G.H - c ? G.H : G.H / 2]; }
    function flat(dir) { return dir > 0 ? S.C.slice() : [S.C[0] - 2 * S.G.W, S.C[1]]; }   // where the corner starts
    function done(dir, ok) {
      var s = S; if (!s) return;
      s.finished = true;
      if (ok) {
        // give the real pages back to the reader BEFORE it switches page, so the visibility it sets
        // (e.g. the empty left-hand side next to a cover) is not undone afterwards
        s.hide.forEach(function (el) { if (el) el.style.visibility = ''; }); s.hide = [];
        o.commit(dir);
        // keep the copies on screen until the new pages have been drawn
        if (S === s) { S = null; ov = null; cancelAnimationFrame(raf); raf = 0; }   // a new turn can start straight away
        requestAnimationFrame(function () { requestAnimationFrame(function () { clean(s); }); });
      } else clean();
    }
    function complete(dir) {
      var target = dir > 0 ? [S.C[0] - 2 * S.G.W, S.C[1]] : S.C.slice();
      var left = Math.abs(target[0] - S.p[0]) / (2 * S.G.W);
      S.running = true;
      glide(target, (S.hard ? 900 : 720) * Math.max(.35, left), function () { done(dir, true); });
    }
    function fallBack(dir) {
      S.running = true;
      glide(flat(dir), 320, function () { done(dir, false); });
    }
    function start(dir, G, y) {
      if (S) finish();
      S = build(dir, G);
      S.C = corner(G, y);
      draw(flat(dir));
      return S;
    }
    // finish a turn that is still moving (e.g. the arrow key was pressed again)
    function finish() {
      if (!S) return;
      var s = S; cancelAnimationFrame(raf); raf = 0;
      if (s.finished) { clean(); return; }
      if (s.hover) { clean(); return; }
      if (s.running && s.goal != null) done(s.dir, s.goal); else clean();
    }

    /* ---------- only when the whole page (or both pages of a spread) is on screen ---------- */
    // Every corner of the open page(s) must be visible: inside the window and not under a toolbar or header.
    function inFrame(G) {
      G = G || g(); if (!G) return false;
      var l = G.L, r = G.R;
      if (G.spread) { if (G.rtl) r += G.W; else l -= G.W; }
      var t = G.T, b = G.T + G.H, k = 6;
      if (l < -1 || t < -1 || r > innerWidth + 1 || b > innerHeight + 1) return false;
      var pts = [[l + k, t + k], [r - k, t + k], [l + k, b - k], [r - k, b - k], [(l + r) / 2, t + k], [(l + r) / 2, b - k]];
      for (var i = 0; i < pts.length; i++) {
        var hit = document.elementFromPoint(pts[i][0], pts[i][1]);
        // thin decorations that sit over the edge of the page (the reading-progress line in full screen) don't count
        if (!hit || !(stage.contains(hit) || (hit.closest && hit.closest('.toast, .curl, .read-progress')))) return false;
      }
      return true;
    }
    // the grab strips switch off while the page is partly off screen, so the page scrolls normally there
    var fT = 0;
    function frameCheck() {
      if (fT) return;
      fT = requestAnimationFrame(function () {
        fT = 0; var on = grabs.length && inFrame();
        grabs.forEach(function (x) { x.classList.toggle('off', !on); });
        if (!on && S && S.hover) unpeek();
      });
    }
    document.addEventListener('scroll', frameCheck, { capture: true, passive: true });

    /* ---------- turning by itself (click, tap, swipe, keys) ---------- */
    function turn(dir) {
      if (!(o.enabled ? o.enabled() : true) || !o.can(dir)) return false;
      if (reduced()) { finish(); o.commit(dir); return true; }
      var G = g(); if (!G || !inFrame(G)) { finish(); o.commit(dir); return true; }   // not fully on screen: no animation
      if (S && S.hover && S.dir === dir) { S.hover = false; S.goal = true; complete(dir); return true; }
      start(dir, G, G.H);
      S.goal = true; complete(dir);
      return true;
    }

    /* ---------- grabbing a page by its corner or edge ---------- */
    function zone(G, q) {
      var edge = Math.max(26, Math.min(G.W * .13, 80)), cor = Math.max(46, Math.min(G.W * .22, 120));
      if (q[1] < -4 || q[1] > G.H + 4) return 0;
      var nearCorner = q[1] < cor || q[1] > G.H - cor;
      if (q[0] > G.W - edge || (nearCorner && q[0] > G.W - cor && q[0] <= G.W + 4)) return q[0] <= G.W + 14 ? 1 : 0;
      if (G.spread) { if (q[0] < -G.W + edge || (nearCorner && q[0] < -G.W + cor)) return q[0] >= -G.W - 14 ? -1 : 0; }
      else if (q[0] < edge && q[0] >= -14) return -1;
      return 0;
    }
    function down(e) {
      if (e.button !== 0 || (o.enabled && !o.enabled())) return;
      var G = g(); if (!G) return;
      var q = local(e, G), dir = zone(G, q);
      if (!dir || !o.can(dir) || !inFrame(G)) return;
      e.preventDefault(); e.stopPropagation();
      if (reduced()) { swallowUntil = Date.now() + 500; turn(dir); return; }
      var keep = S && S.hover && S.dir === dir && !S.leaving;
      cancelAnimationFrame(raf); raf = 0;
      if (!keep) start(dir, G, q[1]);
      S.hover = false;
      var s = S;
      s.drag = { id: e.pointerId, q0: q, t0: performance.now(), p0: s.p.slice(), lastX: q[0], lastT: performance.now(), v: 0, moved: 0 };
      try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
      var tgt = e.target;
      function move(ev) {
        if (ev.pointerId !== s.drag.id || S !== s) return;
        var qq = local(ev, s.G), now = performance.now();
        s.drag.moved = Math.max(s.drag.moved, Math.abs(qq[0] - s.drag.q0[0]) + Math.abs(qq[1] - s.drag.q0[1]));
        s.drag.v = (qq[0] - s.drag.lastX) / Math.max(1, now - s.drag.lastT); s.drag.lastX = qq[0]; s.drag.lastT = now;
        var p;
        if (!s.G.spread && dir < 0) p = [s.drag.p0[0] + (qq[0] - s.drag.q0[0]) * 2, s.drag.p0[1] + (qq[1] - s.drag.q0[1])];
        else if (isMid(s.C, s.G.H)) p = [qq[0], s.C[1] + (qq[1] - s.drag.q0[1])];
        else p = qq;
        draw(s.hard ? [Math.max(-s.G.W, Math.min(s.G.W, p[0])), s.C[1]] : limit(p, s.C, s.G.W, s.G.H));
        ev.preventDefault();
      }
      function up(ev) {
        if (ev.pointerId !== s.drag.id) return;
        tgt.removeEventListener('pointermove', move); tgt.removeEventListener('pointerup', up); tgt.removeEventListener('pointercancel', up);
        swallowUntil = Date.now() + 500;
        if (S !== s) return;
        var prog = (s.C[0] - s.p[0]) / (2 * s.G.W), quick = performance.now() - s.drag.t0 < 350;
        var tap = s.drag.moved < 8 && ev.type === 'pointerup';
        var go = ev.type === 'pointerup' && (tap || (dir > 0 ? (prog > .28 || s.drag.v < -.45) : (prog < .72 || s.drag.v > .45)));
        var dx = s.drag.lastX - s.drag.q0[0];
        if (quick && !tap && (dir > 0 ? dx < -30 : dx > 30)) go = true;      // a quick flick the right way turns the page
        s.goal = go;
        if (go) complete(dir); else fallBack(dir);
      }
      tgt.addEventListener('pointermove', move); tgt.addEventListener('pointerup', up); tgt.addEventListener('pointercancel', up);
    }
    // on a computer, pointing at a corner lifts it a little, to show the page can be turned
    function peek(e) {
      if (e.pointerType !== 'mouse' || e.buttons || reduced() || (o.enabled && !o.enabled())) return;
      if (S && !S.hover) return;
      var G = g(); if (!G) return;
      if (!(S && S.hover) && !inFrame(G)) return;
      var q = local(e, G), dir = zone(G, q);
      var ok = dir && (G.spread || dir > 0);
      if (!ok || !o.can(dir) || (o.hard && o.hard(dir))) { unpeek(); return; }
      var held = corner(G, q[1])[1];
      if (S && S.hover && (S.dir !== dir || S.C[1] !== held)) { clean(); }
      if (!S) { start(dir, G, q[1]); S.hover = true; }
      var k = Math.min(70, G.W * .16), C = S.C, f0 = flat(dir), mid = isMid(C, G.H), top = C[1] === 0;
      var dy = mid ? 0 : (top ? k * .8 : -k * .8), kx = mid ? k * .7 : k;
      var to = dir > 0 ? [C[0] - kx, C[1] + dy] : [f0[0] + kx, f0[1] + dy];
      if (!S.peeked) { S.peeked = true; S.running = true; glide(to, 260, function () { if (S) S.running = false; }); }
    }
    function unpeek() {
      if (!S || !S.hover || S.leaving) return;
      var s = S; s.leaving = true;
      glide(flat(s.dir), 220, function () { if (S === s) clean(); });
    }

    /* grab strips along the outer edges (they also stop the page from scrolling while you drag) */
    function refresh() {
      grabs.forEach(function (x) { x.remove(); }); grabs = [];
      var G = g(); if (!G || (o.enabled && !o.enabled())) return;
      var edge = Math.max(26, Math.min(G.W * .13, 80));
      function strip(dir, x) {
        if (!o.can(dir)) return;
        var d = document.createElement('div'); d.className = 'curl-grab'; d.setAttribute('aria-hidden', 'true');
        var sx = G.rtl ? G.x + G.W - x - edge : G.x + x;
        d.style.cssText = 'left:' + px(sx) + ';top:' + px(G.y) + ';width:' + px(edge) + ';height:' + px(G.H);
        d.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        d.addEventListener('touchend', function (e) { e.stopPropagation(); });
        stage.appendChild(d); grabs.push(d);
      }
      strip(1, G.W - edge);
      strip(-1, G.spread ? -G.W : 0);
      frameCheck();
    }
    stage.addEventListener('pointerdown', down, true);
    stage.addEventListener('pointermove', peek);
    stage.addEventListener('pointerleave', unpeek);
    stage.addEventListener('click', function (e) { if (Date.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(refresh, 200); });
    stage.addEventListener('pointerenter', frameCheck);
    stage.addEventListener('pointermove', frameCheck, { passive: true });
    stage.addEventListener('touchstart', frameCheck, { passive: true });
    addEventListener('resize', frameCheck);
    document.addEventListener('fullscreenchange', function () { setTimeout(refresh, 150); });
    return stage.__curl = { inFrame: function () { return inFrame(); }, turn: turn, busy: function () { return !!S && !S.hover; }, finish: finish, refresh: refresh, recent: function () { return Date.now() < swallowUntil; } };
  };
  // older name, kept so nothing breaks: just finishes straight away
  window.pageFlip = function (stage, target, face, o) { if (o && o.done) o.done(); return null; };
})();
