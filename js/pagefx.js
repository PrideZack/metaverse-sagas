/* Page transitions (v15). Loaded on every page. Respect "reduce motion".
   1. Into the light novel (novel.html, novel-NN.html): a book page sweeps across, then turns away.
   2. Back to the home page (from any page): a speed-line burst bursts open from where you clicked,
      then zooms away on the home page to reveal the banner.
   3. Into the manga (read.html): manga panels slam onto the screen one by one until they fill it like a
      page, the title is stamped on top, then on the manga page the panels drop away.
   4. Into the character page (characters.html): a random member of the cast dashes across the screen,
      leaving a trail in their colour that covers it; on the character page they dash across again and
      sweep the colour away. Rin tumbles, Eira flies her homemade jetpack, O-ji-san power-walks, Hashi-san blurs.
   5. Into the GO! GO! Book (gogo.html): Eira's hand rises from the bottom-right corner with her homemade shrink ray
      ("SHRINKER Mk.1"), fires a beam at the middle of the page (ZAP!) and the page spirals down into a dot;
      Eira pulls her hand back out of the frame, and the GO! GO! page fades in.
   6. Into Shenanigans (shenanigans.html): Rin tries to climb up from the bottom edge. First attempt: his hands and
      the top of his hair pop up, tremble, and slip back down. Second attempt: a giant Rin stretches up on tiptoe to
      fill the screen, grabs the top edge of the page, loses his balance and backflips out of the bottom, dragging
      the whole page down with him. On the Shenanigans page a dust
      cloud bursts up from the bottom edge (THUD!), his sneaker flies out, and Rin or one of the others comments.
   7. Into Behind the Scenes (behind-the-scenes.html): stage curtains swing in from both sides and meet in the middle
      under a "舞台裏 Behind the Scenes" plaque, and the whole cast pops their heads out through the gap, one above
      the other. On the Behind the Scenes page they duck back in, and the curtains part from the centre and pull away.
   8. Into the About page (about.html): the studio's seal stamp ("作家之印", the author's seal) slams down on the page
      and lifts away; on the About page the seal's ink fades away. */
(function () {
  var root = document.documentElement;
  function reduced() {
    var m = root.getAttribute('data-motion');
    return m === 'reduce' || (!m && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  // page names: the host may serve pages without ".html" (metaverse-sagas.xyz/about instead of /about.html) and
  // rewrite links the same way, so every address is turned back into "about.html" before it is compared
  function norm(p) {
    p = (p || '').split(/[?#]/)[0].replace(/^https?:\/\/[^\/]+/i, '').replace(/^\.?\//, '').replace(/\/+$/, '').toLowerCase();
    if (p.indexOf('/') >= 0) p = p.split('/').pop();
    if (p === '') return 'index.html';
    return /\.[a-z0-9]+$/.test(p) ? p : p + '.html';
  }
  var here = norm(location.pathname);
  function take(k) { var v = null; try { v = sessionStorage.getItem(k); sessionStorage.removeItem(k); } catch (e) {} return v; }
  // manga panels: 7 panels laid out like a manga page, with the title stamped on top
  function slam(kind) {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'mg-slam mg-slam--' + kind;
    var h = '<div class="mg-grid">';
    var fall = [-14, 9, -6, 12, -10, 7, -4];             // how each panel tumbles when it drops away
    for (var i = 0; i < 7; i++) h += '<i class="mg-p mg-p' + (i + 1) + '" style="--d:' + i + ';--r:' + fall[i] + 'deg"></i>';
    h += '</div><span class="mg-mark"><span class="mg-ja" lang="ja"><span>漫</span><span>画</span></span><span class="mg-en"><b>The Manga</b><small>Tomura Chronicles</small></span></span>';
    o.innerHTML = h; return o;
  }
  // the cast: who can dash past, and what they leave behind
  //   Rin: a grey cloud of dust · O-ji-san: a cartoony tan cloud · Eira: her jetpack's flame, fading into blue smoke
  //   Hashi-san: crimson wind currents
  var CAST = ['rin', 'eira', 'kigiraya', 'kurosaki'];
  var DASH = {
    //  size = [min px, share of the screen height, max px] · ar = sprite width / height
    //  ox, oy = where the trail starts in the sprite · t = seconds to cross the screen
    rin:      { kind: 'cloud', look: 'soft', size: [150, .32, 340], ar: 1.154, ox: .42, oy: .52, t: .5,
                c:  { fill: '#b4b6bb', hi: '#e9eaed', lo: '#9a9ca2', line: '#6a6c72', base: '#b4b6bb' },
                bw: { fill: '#bdbdbd', hi: '#ececec', lo: '#a2a2a2', line: '#5a5a5a', base: '#bdbdbd' } },
    eira:     { kind: 'smoke', size: [110, .25, 270], ar: 1.916, ox: .3, oy: .42, t: .5,
                c:  { hot: '#d91c1c', orange: '#ff7a00', yellow: '#ffd23f', flue: '#6fb2ff', smoke: '#5f87ea', smokeHi: '#c6d7ff', base: '#86a5f0' },
                bw: { hot: '#111111', orange: '#3d3d3d', yellow: '#6d6d6d', flue: '#a9a9a9', smoke: '#8f8f8f', smokeHi: '#e2e2e2', base: '#a8a8a8' } },
    kigiraya: { kind: 'cloud', look: 'toon', size: [160, .36, 380], ar: .99, ox: .42, oy: .6, t: .5,
                c:  { fill: '#d2a865', hi: '#f0d7a6', line: '#6b4f22', base: '#d2a865' },
                bw: { fill: '#dcdcdc', hi: '#f5f5f5', line: '#111111', base: '#dcdcdc' } },
    kurosaki: { kind: 'wind', size: [130, .3, 330], ar: 1.407, ox: .5, oy: .5, t: .36,
                c:  { deep: '#5c0412', mid: '#c8102e', bright: '#ff3b4f', pale: '#ffb3bb', base: '#9e0b22' },
                bw: { deep: '#0b0b0b', mid: '#3a3a3a', bright: '#707070', pale: '#d2d2d2', base: '#262626' } }
  };
  function colourOn() { return root.getAttribute('data-colour') === 'colour'; }
  function runSrc(who) {
    var p = (colourOn() ? 'img/colour/' : 'img/') + 'run-' + who + '.webp';
    return (window.__ASSET && window.__ASSET[p]) || p;
  }
  // never the same character twice in a row: pick at random from the other three
  var picked = null;
  function lastDash() { try { return localStorage.getItem('chDashLast'); } catch (e) { return null; } }
  function choose() {
    if (window.__CH_FORCE) return window.__CH_FORCE;
    if (!picked) {
      var last = lastDash(), pool = CAST.filter(function (c) { return c !== last; });
      picked = pool[Math.floor(Math.random() * pool.length)];
    }
    return picked;
  }
  function n2(v) { return Math.round(v * 10) / 10; }
  // ---- v26 pencil kit: every puff, smoke, gust and flame is drawn like the rest of the site - graphite outlines
  //      (two slightly different passes, like a quick pencil sketch) and hatching instead of digital gradients
  var PAPER = '#fbfaf7', GRAPH = '#2b2a28';
  function pencilDefs() {
    if (document.getElementById('pfx-defs')) return;
    var line = function (id, gap, w, op, ang) {
      return '<pattern id="' + id + '" patternUnits="userSpaceOnUse" width="' + gap + '" height="' + gap + '" patternTransform="rotate(' + ang + ')">' +
        '<line x1="0" y1="0" x2="0" y2="' + gap + '" stroke="' + GRAPH + '" stroke-width="' + w + '" stroke-opacity="' + op + '"/></pattern>';
    };
    var d = document.createElement('div'); d.id = 'pfx-defs'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0" focusable="false"><defs>' + line('pfx-hatch-l', 8, 1.1, .34, 40) + line('pfx-hatch', 6, 1.3, .55, 40) +
      line('pfx-hatch-d', 4.5, 1.4, .62, 40) +
      '<pattern id="pfx-xhatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(40)"><rect width="7" height="7" fill="' + PAPER + '"/>' +
      '<line x1="0" y1="0" x2="0" y2="7" stroke="' + GRAPH + '" stroke-width="1.3" stroke-opacity=".5"/><line x1="0" y1="0" x2="7" y2="0" stroke="' + GRAPH + '" stroke-width="1.1" stroke-opacity=".35"/></pattern>' +
      '</defs></svg>';
    (document.body || document.documentElement).appendChild(d);
  }
  // a pencil-drawn cloud puff: paper inside, a hatched shadow along the bottom, a sketchy double outline
  //   tone: 'l' light (dust, smoke), 'm' normal, 'd' dark
  var sk = 11;
  function ppuff(cx, cy, r, lw, tone, op) {
    sk = (sk * 7 + 13) % 101;
    var j = (sk / 101 - .5), a1 = 2.9 + j * .2, a2 = .25 - j * .2;
    var A = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r], B = [cx + Math.cos(a2) * r, cy + Math.sin(a2) * r];
    var hatch = tone === 'l' ? 'pfx-hatch-l' : tone === 'd' ? 'pfx-hatch-d' : 'pfx-hatch';
    var w = Math.max(1.4, lw * (tone === 'l' ? .5 : .7));
    return '<circle cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r) + '" fill="' + PAPER + '"' + (op != null ? ' fill-opacity="' + op + '"' : '') + '/>' +
      '<path d="M' + n2(A[0]) + ' ' + n2(A[1]) + 'A' + n2(r) + ' ' + n2(r) + ' 0 0 0 ' + n2(B[0]) + ' ' + n2(B[1]) + 'Q' + n2(cx + r * .1) + ' ' + n2(cy + r * (.02 + j * .12)) + ' ' + n2(A[0]) + ' ' + n2(A[1]) + 'Z" fill="url(#' + hatch + ')"/>' +
      '<circle cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r) + '" fill="none" stroke="' + GRAPH + '" stroke-width="' + n2(w) + '" stroke-opacity="' + (tone === 'l' ? .55 : .72) + '" stroke-linecap="round" stroke-dasharray="' + n2(r * 4.6) + ' ' + n2(r * .22) + '"/>' +
      '<ellipse cx="' + n2(cx + j * r * .06) + '" cy="' + n2(cy - j * r * .05) + '" rx="' + n2(r * (1.02 + j * .03)) + '" ry="' + n2(r * (.97 - j * .03)) + '" transform="rotate(' + n2(j * 40) + ' ' + n2(cx) + ' ' + n2(cy) + ')" fill="none" stroke="' + GRAPH + '" stroke-width="' + n2(w * .6) + '" stroke-opacity=".5" stroke-dasharray="' + n2(r * 2.2) + ' ' + n2(r * .7) + '"/>';
  }

  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function stop(o, c, a) { return '<stop offset="' + o + '" stop-color="' + c + '"' + (a == null ? '' : ' stop-opacity="' + a + '"') + '/>'; }
  // colour gradients used by the clouds, the smoke, the flame and the wind
  function defs(D, st, len) {
    var g = '<defs>';
    if (D.look === 'soft') g += '<radialGradient id="chg-soft" cx=".36" cy=".3" r=".85">' + stop(0, st.hi) + stop(.7, st.fill) + stop(1, st.lo) + '</radialGradient>';
    if (D.kind === 'smoke') {
      g += '<radialGradient id="chg-smoke" cx=".4" cy=".35" r=".7">' + stop(0, st.smokeHi, .8) + stop(.55, st.smoke, .62) + stop(1, st.smoke, .38) + '</radialGradient>' +
        '<radialGradient id="chg-smoke-t" cx=".4" cy=".35" r=".7">' + stop(0, st.smokeHi, .75) + stop(.6, st.smoke, .55) + stop(1, st.smoke, .12) + '</radialGradient>' +
        // the flame: red at the jetpack, then orange and yellow, then a faint blue at its tip
        '<linearGradient id="chg-fl" x1="1" y1="0" x2="0" y2="0">' + stop(0, st.hot) + stop(.14, st.orange) + stop(.3, st.yellow) + stop(.55, st.flue, .95) + stop(1, st.flue, .3) + '</linearGradient>' +
        '<linearGradient id="chg-fc" x1="1" y1="0" x2="0" y2="0">' + stop(0, '#fffbe6') + stop(.45, st.yellow, .9) + stop(1, st.flue, 0) + '</linearGradient>';
    }
    if (D.kind === 'wind') {
      g += '<linearGradient id="chg-wr" x1="0" y1="0" x2="1" y2="0">' + stop(0, st.mid, 0) + stop(.35, st.mid, .5) + stop(.8, st.bright, .85) + stop(1, st.pale, .95) + '</linearGradient>' +
        '<linearGradient id="chg-wr2" x1="0" y1="0" x2="1" y2="0">' + stop(0, st.deep, 0) + stop(.4, st.deep, .55) + stop(.85, st.mid, .9) + stop(1, st.bright, .95) + '</linearGradient>' +
        '<linearGradient id="chg-wb" x1="0" y1="0" x2="0" y2="1">' + stop(0, st.deep) + stop(.5, st.mid) + stop(1, st.deep) + '</linearGradient>';
      if (len) g += '<linearGradient id="chg-wl" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + n2(len) + '" y2="0">' + stop(0, st.mid, 0) + stop(.6, st.mid, .45) + stop(.92, st.bright, .9) + stop(1, st.pale, 1) + '</linearGradient>';
    }
    return g + '</defs>';
  }
  // one puff: cartoony (outlined, with a highlight), soft grey dust, or see-through smoke
  function puff(D, st, cx, cy, r, lw, extra) {
    var c = '<circle cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="';
    if (D.kind === 'smoke') return '<g class="pf"' + extra + '>' + ppuff(cx, cy, r, lw, 'l', .92) + '</g>';
    if (D.look === 'soft') return '<g class="pf"' + extra + '>' + billow(cx, cy, r, st, lw) + '</g>';
    return '<g class="pf"' + extra + '>' + ppuff(cx, cy, r, lw, 'm') + '</g>';
    return '<g class="pf"' + extra + '>' + c + n2(r) + '" fill="' + st.line + '"/>' + c + n2(r - lw) + '" fill="' + st.fill + '"/>' +
      '<path d="M' + n2(cx - r * .62) + ' ' + n2(cy - r * .05) + 'A' + n2(r * .66) + ' ' + n2(r * .66) + ' 0 0 1 ' + n2(cx - r * .08) + ' ' + n2(cy - r * .62) +
      '" fill="none" stroke="' + st.hi + '" stroke-width="' + n2(lw * 1.5) + '" stroke-linecap="round"/></g>';
  }
  // a soft billow of grey dust: one big puff with smaller puffs bulging out of it, so it reads as smoke, not a ball
  function billow(cx, cy, r, st, lw) {
    var out = '', a0 = rnd() * 6.28;
    for (var i = 0; i < 4; i++) {
      var a = a0 + i * 1.57 + (rnd() - .5) * .6, d = r * (.62 + rnd() * .15), rs = r * (.42 + rnd() * .14);
      out += ppuff(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rs, lw, 'l');
    }
    return out + ppuff(cx, cy, r * .82, lw, 'l');
  }
  function curl(cx, cy, r, colour, sw, op, flip) {
    var f = flip ? -1 : 1, sweep = flip ? 1 : 0;
    return '<path d="M' + n2(cx - f * r * 3) + ' ' + n2(cy + r) + 'L' + n2(cx) + ' ' + n2(cy + r) + 'A' + n2(r) + ' ' + n2(r) + ' 0 1 ' + sweep + ' ' + n2(cx - f * r * .2) + ' ' + n2(cy - r * .9) +
      'A' + n2(r * .55) + ' ' + n2(r * .55) + ' 0 1 ' + sweep + ' ' + n2(cx + f * r * .35) + ' ' + n2(cy - r * .2) + '" fill="none" stroke="' + colour + '" stroke-opacity="' + op + '" stroke-width="' + n2(sw) + '" stroke-linecap="round"/>';
  }
  // the screen-filling cover: puffs (cloud, smoke) or gusts of wind, timed to follow the runner
  function cover(D, st, kind, W, H) {
    var T = D.t, out = '', cy = D.gy * H, ground = D.gy > .55;
    // The cover grows out of the trail in a curve: right behind the runner it is only as tall as the trail,
    // and the further back it is, the higher it has risen (up from the ground, or up and down from the middle).
    var reach = Math.max(cy, H - cy), a0 = D.h * .32, far = W * .55;
    function behind(v) { if (v <= a0) return 0; return far * Math.pow(Math.min(1, (v - a0) / (reach - a0)), 1.6); }
    // when the runner comes back through, everything is pushed away from them: up from the ground, or
    // up and down away from the middle for Eira
    function away(py) { return ground ? -1 : (py < cy ? -1 : 1); }
    if (D.kind !== 'cloud') out += '<g class="ch-base" style="--bd:' + (T * (D.kind === 'wind' ? 1.5 : 1.05)).toFixed(3) + 's"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + PAPER + '"/>' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#' + (D.kind === 'wind' ? 'pfx-xhatch' : 'pfx-hatch-l') + ')"/></g>';
    if (D.kind === 'wind') {
      var rows = 9, bh = H / (rows - 2);
      for (var i = 0; i < rows; i++) {
        var y = i * H / (rows - 1) - bh * .5, a = bh * .2, L = W / 2.2, ph = rnd() * L, d = 'M' + n2(-W * .15) + ' ' + n2(y);
        for (var x = -W * .15; x < W * 1.15; x += L / 2) d += 'Q' + n2(x + L / 4) + ' ' + n2(y + ((Math.round((x + ph) / (L / 2)) % 2) ? a : -a)) + ' ' + n2(x + L / 2) + ' ' + n2(y);
        // the front of each gust is a rounded point
        d += 'Q' + n2(W * 1.15 + bh * 1.3) + ' ' + n2(y + bh * .2) + ' ' + n2(W * 1.15 + bh * 1.6) + ' ' + n2(y + bh * .62) +
          'Q' + n2(W * 1.15 + bh * 1.1) + ' ' + n2(y + bh * 1.15) + ' ' + n2(W * 1.15) + ' ' + n2(y + bh * 1.25) + 'L' + n2(-W * .15) + ' ' + n2(y + bh * 1.25) + 'Z';
        var rowMid = y + bh * .6, v = Math.abs(rowMid - cy), mid = v / reach;
        var dl = kind === 'in' ? T * .95 * Math.pow(Math.min(1, mid), .8) : .02 + mid * .16;
        var wy = away(rowMid) * (bh * 1.2 + v * .5);
        var curls = '';
        for (var k = 0; k < 2; k++) curls += curl(W * (.2 + .5 * k + rnd() * .2), y + bh * .55, bh * .2, GRAPH, Math.max(2, bh * .03), .7, false);
        out += '<g class="wr" style="--d:' + dl.toFixed(3) + 's;--wy:' + n2(wy) + 'px"><path d="' + d + '" fill="' + PAPER + '"/><path d="' + d + '" fill="url(#' + (i % 2 ? 'pfx-hatch-d' : 'pfx-hatch') + ')" stroke="' + GRAPH + '" stroke-width="' + n2(Math.max(2, bh * .025)) + '" stroke-opacity=".85" stroke-linejoin="round"/>' + curls + '</g>';
      }
    } else {
      var s = Math.max(W, H) / 4.6, r0 = s * .8, lw = Math.max(3, s * .035);
      var ny = Math.ceil(H / (s * .8)) + 1, nx = Math.ceil(W / s) + 2, w = D.w;
      for (var yy = 0; yy < ny; yy++) for (var xx = -1; xx < nx; xx++) {
        var px = xx * s + (yy % 2 ? s / 2 : 0) + (rnd() - .5) * s * .25, py = yy * s * .8 + (rnd() - .5) * s * .2;
        var rr = r0 * (.92 + rnd() * .22);
        var v = Math.abs(py - cy);
        var dly = kind === 'in'
          ? Math.max(0, (px + rr * .4 + w + behind(v)) / (W + 1.6 * w)) * T + rnd() * .03    // once the runner is far enough past
          : Math.max(0, (px - rr * .6 + .4 * w) / (W + 1.6 * w) * T * 1.15 - .06) + v / H * .14;   // as the runner reaches it
        var push = ' style="--d:' + Math.min(dly, T + .22).toFixed(3) + 's;--px:' + n2(rr * .7 + 30) + 'px;--py:' + n2(away(py) * (H * .22 + v * .55)) + 'px"';
        out += puff(D, st, px, py, rr, lw, push);
      }
    }
    return '<svg class="ch-cover" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none">' + defs(D, st) + out + '</svg>';
  }
  // the trail that streams out behind the runner while they cross
  function trail(D, st, h, W) {
    var len = W * 1.6, out = '', bh = h * .5, H2 = h * 1.6, cy = H2 / 2;
    if (D.kind === 'wind') {
      for (var i = 0; i < 6; i++) {
        var y = cy + (i - 2.5) * bh * .3, a = bh * (.1 + i % 2 * .08), L = h * (1.1 + i * .15), d = 'M' + n2(len) + ' ' + n2(y);
        for (var x = len; x > 0; x -= L / 2) d += 'Q' + n2(x - L / 4) + ' ' + n2(y + ((Math.round(x / (L / 2)) % 2) ? a : -a)) + ' ' + n2(x - L / 2) + ' ' + n2(y);
        out += '<path d="' + d + '" fill="none" stroke="' + GRAPH + '" stroke-opacity="' + (i % 2 ? .45 : .8) + '" stroke-width="' + n2(bh * (.17 - Math.abs(i - 2.5) * .03)) + '" stroke-linecap="round"/>';
      }
      for (var c = 1; c < 6; c++) out += curl(len - c * h * .9, cy + (c % 2 ? -1 : 1) * bh * .3, bh * (.18 + c * .02), GRAPH, Math.max(2, bh * .06), (1 - c * .14).toFixed(2), true);
    } else if (D.kind === 'smoke') {
      // the flame is drawn on its own; the smoke starts where the flame fades out, getting bigger and fainter
      var fl = D.w * .55, x = len - fl, k = 0;
      while (x > -h) {
        var dist = (len - fl - x) / len, r = bh * (.3 + dist * 1.1), yj = (k % 2 ? -1 : 1) * r * .25;
        out += '<g opacity="' + n2(Math.max(.35, 1 - dist * .75)) + '">' + ppuff(x, cy + yj, Math.min(r, H2 / 2 - 2), h * .02, 'l') + '</g>';
        x -= Math.max(h * .16, r * .75); k++;
      }
    } else {
      // puffs get bigger the further they are from the runner, like a cloud left hanging in the air
      var lw = Math.max(2.5, h * .02), lines = '', fills = '', his = '', xx = len, kk = 0;
      while (xx > -h) {
        var ds = (len - xx) / len, rr = Math.min(bh * (.32 + ds * .9), H2 / 2 - 2), yy = cy + (kk % 2 ? -1 : 1) * rr * .28;
        if (D.look === 'soft') fills += billow(xx, yy, rr * .9, st, lw);
        else if (true) fills += ppuff(xx, yy, rr, lw, 'm');
        else {
          lines += '<circle cx="' + n2(xx) + '" cy="' + n2(yy) + '" r="' + n2(rr) + '" fill="' + st.line + '"/>';
          fills += '<circle cx="' + n2(xx) + '" cy="' + n2(yy) + '" r="' + n2(rr - lw) + '" fill="' + st.fill + '"/>';
          his += '<path d="M' + n2(xx - rr * .6) + ' ' + n2(yy - rr * .05) + 'A' + n2(rr * .64) + ' ' + n2(rr * .64) + ' 0 0 1 ' + n2(xx - rr * .08) + ' ' + n2(yy - rr * .6) + '" fill="none" stroke="' + st.hi + '" stroke-width="' + n2(lw * 1.4) + '" stroke-linecap="round"/>';
        }
        xx -= Math.max(h * .2, rr * .9); kk++;
      }
      out = lines + fills + his;
    }
    return '<svg class="ch-trail" width="' + n2(len) + '" height="' + n2(H2) + '" viewBox="0 0 ' + n2(len) + ' ' + n2(H2) + '" style="left:calc(' + (D.ox * 100) + '% - ' + n2(len) + 'px);top:calc(' + (D.oy * 100) + '% - ' + n2(cy) + 'px)">' + defs(D, st, len) + out + '</svg>';
  }
  function flame(D, h) {
    // Eira's jetpack flame: red at the bottles, orange, yellow, then a faint blue tip
    var fw = D.w * .62, fh = fw * .3, left = D.ox * D.w - fw + D.w * .03, top = D.oy * h - fh / 2;
    return '<svg class="ch-flame" viewBox="0 0 200 64" preserveAspectRatio="none" style="left:' + n2(left) + 'px;top:' + n2(top) + 'px;width:' + n2(fw) + 'px;height:' + n2(fh) + 'px">' +
      '<path d="M200 12C150 2 80 10 0 32C80 54 150 62 200 52Z" fill="' + PAPER + '"/>' +
      '<path d="M200 12C150 2 80 10 0 32C80 54 150 62 200 52Z" fill="url(#pfx-hatch-d)" stroke="' + GRAPH + '" stroke-width="2.2" vector-effect="non-scaling-stroke"/>' +
      '<path d="M200 22C168 16 124 20 64 32C124 44 168 48 200 42Z" fill="' + PAPER + '" stroke="' + GRAPH + '" stroke-width="1.4" stroke-opacity=".7" vector-effect="non-scaling-stroke"/></svg>';
  }
  function dash(who, kind) {
    pencilDefs();
    var D = DASH[who], st = colourOn() ? D.c : D.bw, W = innerWidth, H = innerHeight;
    var h = Math.round(Math.max(D.size[0], Math.min(D.size[2], H * D.size[1])));
    D.w = h * D.ar;
    // Rin, O-ji-san and Hashi-san run along the ground (the bottom of the screen); Eira flies through the middle
    var ground = who !== 'eira', cy = ground ? H - h / 2 - Math.max(10, H * .035) : H / 2;
    D.gy = cy / H; D.h = h;
    seed = 7 + CAST.indexOf(who);
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'ch-dash ch-dash--' + kind + ' ch-' + D.kind; o.setAttribute('data-who', who);
    o.style.setProperty('--h', h + 'px'); o.style.setProperty('--t', D.t + 's');
    var src = runSrc(who), extra = '';
    if (who === 'kurosaki') for (var g = 1; g <= 3; g++) extra += '<img class="ch-ghost ch-ghost' + g + '" src="' + src + '" alt="">';
    if (D.kind === 'smoke') extra += flame(D, h);
    o.innerHTML = cover(D, st, kind, W, H) + '<div class="ch-run' + (ground ? ' ch-ground' : '') + '" style="width:' + Math.round(D.w) + 'px;top:' + Math.round(cy) + 'px">' + (kind === 'in' ? trail(D, st, h, W) : '') +
      extra + (ground ? '<span class="ch-shadow"></span>' : '') + '<span class="ch-body"><img class="ch-sprite" src="' + src + '" alt=""></span></div>';
    return o;
  }
  // ---- Eira's shrink ray (GO! GO! Book)
  // v26d: the page's background picture goes with the page when it falls (Shenanigans) or spirals away (GO! GO!):
  // a copy of the screenful of background is laid inside the page, and the background behind it is cleared
  function carryBg(b) {
    if (!b || b === document.body || !document.body.classList.contains('has-page-bg')) return;
    var pr = b.getBoundingClientRect(), bs = getComputedStyle(document.body);
    var l = document.createElement('div'); l.className = 'pg-carry-bg'; l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'left:' + Math.round(-pr.left) + 'px;top:' + Math.round(-pr.top) + 'px;width:' + innerWidth + 'px;height:' + innerHeight + 'px;' +
      'background-image:' + bs.backgroundImage + ';background-color:' + bs.backgroundColor;
    b.insertBefore(l, b.firstChild);
    root.classList.add('bg-carried');
  }
  function zapSrc() {
    var p = colourOn() ? 'img/colour/blaster-eira.webp' : 'img/blaster-eira.webp?v=fc1';
    return (window.__ASSET && window.__ASSET[p]) || p;
  }
  function zap(href) {
    var W = innerWidth, H = innerHeight, s = Math.round(Math.max(200, Math.min(Math.min(W, H) * .62, 560)));
    var mx = W / 2, my = H / 2;
    // where the dish of the blaster is, and which way it points, in the picture (fractions of its size)
    var TIP = [.11, .18], GRIP = [.45, .35], aim0 = Math.atan2(TIP[1] - GRIP[1], TIP[0] - GRIP[0]);
    // turn the arm (around the corner it comes in from) so the blaster points as close to the middle of the
    // screen as it can, keeping the blaster on screen; the beam hits the point on its line nearest the middle
    var best = null;
    for (var r = -.6; r <= .6001; r += .01) {
      var c0 = Math.cos(r), s0 = Math.sin(r), lx = (TIP[0] - 1) * s, ly = (TIP[1] - 1) * s;
      var tp = [W + lx * c0 - ly * s0, H + lx * s0 + ly * c0], ang = aim0 + r, ux = Math.cos(ang), uy = Math.sin(ang);
      var along = (mx - tp[0]) * ux + (my - tp[1]) * uy, off = Math.abs((mx - tp[0]) * uy - (my - tp[1]) * ux);
      var bad = off + (along < s * .3 ? 1e4 : 0) + (tp[0] < 10 || tp[1] < 10 || tp[0] > W - 10 ? 1e4 : 0) + Math.abs(r) * 40;
      if (!best || bad < best.bad) best = { bad: bad, r: r, tip: tp, hit: [tp[0] + ux * along, tp[1] + uy * along] };
    }
    var rot = best.r, tip = best.tip, cx = Math.max(W * .15, Math.min(W * .85, best.hit[0])), cy = Math.max(H * .15, Math.min(H * .85, best.hit[1]));
    // a zigzag beam from the dish to the middle of the screen
    var dx = cx - tip[0], dy = cy - tip[1], len = Math.sqrt(dx * dx + dy * dy), nx = -dy / len, ny = dx / len, pts = [tip], n = 7;
    for (var i = 1; i < n; i++) { var f = i / n, j = (i % 2 ? 1 : -1) * Math.min(26, len * .05) * (1 - Math.abs(f - .5)); pts.push([tip[0] + dx * f + nx * j, tip[1] + dy * f + ny * j]); }
    pts.push([cx, cy]);
    var pl = pts.map(function (q) { return Math.round(q[0]) + ',' + Math.round(q[1]); }).join(' ');
    var star = '';
    for (var r = 0; r < 24; r++) { var ang = r / 24 * Math.PI * 2, rr = r % 2 ? s * .2 : s * .36; star += Math.round(cx + Math.cos(ang) * rr) + ',' + Math.round(cy + Math.sin(ang) * rr) + ' '; }
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true'); o.className = 'gg-zap';
    o.style.cssText = '--s:' + s + 'px;--rot:' + (rot * 180 / Math.PI).toFixed(2) + 'deg;--len:' + Math.round(len * 1.3);
    o.innerHTML = '<img class="gg-arm" src="' + zapSrc() + '" alt="">' +
      '<svg class="gg-beam" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
      '<circle class="gg-ring gg-ring1" cx="' + Math.round(tip[0]) + '" cy="' + Math.round(tip[1]) + '" r="' + Math.round(s * .07) + '"/>' +
      '<circle class="gg-ring gg-ring2" cx="' + Math.round(tip[0]) + '" cy="' + Math.round(tip[1]) + '" r="' + Math.round(s * .07) + '"/>' +
      '<polyline class="gg-b1" points="' + pl + '"/><polyline class="gg-b2" points="' + pl + '"/><polyline class="gg-b3" points="' + pl + '"/>' +
      '<polygon class="gg-star" points="' + star + '" style="transform-origin:' + Math.round(cx) + 'px ' + Math.round(cy) + 'px"/>' +
      '<text class="gg-zap-txt" x="' + Math.round(cx) + '" y="' + Math.round(cy + s * .06) + '" style="transform-origin:' + Math.round(cx) + 'px ' + Math.round(cy) + 'px;font-size:' + Math.round(s * .2) + 'px">ZAP!</text></svg>';
    root.appendChild(o);                                    // outside <body>, so it doesn't shrink with the page
    // the page spirals down into a dot where the beam hit
    var b = document.getElementById('pg') || document.body;
    var pr0 = b.getBoundingClientRect();                  // the page starts right of the menu and under the search bar
    b.style.transformOrigin = Math.round(cx - pr0.left) + 'px ' + Math.round(cy - pr0.top) + 'px';
    setTimeout(function () {
      carryBg(b);
      root.classList.add('gg-zapping');                    // the backdrop behind the shrinking page
      if (b.animate) b.animate([{ transform: 'none' }, { transform: 'rotate(-200deg) scale(.55)', offset: .45 }, { transform: 'rotate(-560deg) scale(.015)' }],
        { duration: 560, easing: 'cubic-bezier(.5,0,.8,.3)', fill: 'forwards' });
    }, 430);
    setTimeout(function () { location.href = href; }, 1030);
  }
  // ---- Rin's climb (Shenanigans)
  function climbSrc(name) {
    var c = colourOn();
    var p = name === 'peek' ? (c ? 'img/colour/climb-peek.webp' : 'img/climb-peek.webp')
      : name === 'stretch' ? (c ? 'img/colour/climb-stretch.webp' : 'img/climb-stretch.webp')
      : name === 'fall' ? (c ? 'img/colour/climb-fall.webp' : 'img/climb-fall.webp')
      : (c ? 'img/colour/climb-sneaker.webp' : 'img/climb-sneaker.webp');
    return (window.__ASSET && window.__ASSET[p]) || p;
  }
  function drop(x, y, r, d) {   // a sweat drop flying off Rin's head
    return '<svg class="sh-drop" style="left:' + x + '%;top:' + y + '%;--r:' + r + 'deg;--d:' + d + 's" viewBox="0 0 20 30"><path d="M10 1C10 1 2 13 2 19a8 8 0 0 0 16 0C18 13 10 1 10 1Z"/></svg>';
  }
  function climb(href) {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true'); o.className = 'sh-climb';
    o.innerHTML = '<img class="sh-peek" src="' + climbSrc('peek') + '" alt="">' +
      '<div class="sh-big"><img src="' + climbSrc('stretch') + '" alt="">' + drop(18, 10, -40, 1.25) + drop(68, 12, 35, 1.32) + drop(26, 22, -70, 1.42) + drop(62, 24, 70, 1.48) + '</div>' +
      '<img class="sh-fall" src="' + climbSrc('fall') + '" alt="">';
    root.appendChild(o);                                    // outside <body>, so it doesn't slide down with the page
    // he still has hold of the edge of the page when he falls, so it comes down with him
    var b = document.getElementById('pg') || document.body;
    setTimeout(function () {
      carryBg(b);
      root.classList.add('sh-drag');
      b.style.transformOrigin = '50% ' + Math.round(-b.getBoundingClientRect().top) + 'px';
      if (b.animate) b.animate([{ transform: 'none' }, { transform: 'translateY(4vh) rotate(-1.5deg)', offset: .18 }, { transform: 'translateY(118vh) rotate(5deg)' }],
        { duration: 480, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    }, 1560);
    setTimeout(function () { location.href = href; }, 2080);
  }
  // what the others (or Rin) say after he lands; their name tag wears their colour code.
  // Each line retires after it has been seen a few times on this device, so fresh ones keep coming up.
  // When every line has been used up, they all come back. (To add more: add a line to the right list.)
  var SAYS = {
    rin: ['Rin', [
      'I meant to do that.',
      'That was a warm-up. Nobody saw that. NOBODY.',
      'The floor attacked first. I want that on record.',
      'Okay. New plan. Same plan, but higher.',
      'Heroes fall too. Usually not on their face, but still.',
      'Don’t. Say. Anything.',
      'Ow. Ow. Owww. …I’m fine. I’m totally fine.',
      'Note to self: the edge of the page is NOT a handle.',
      'Is this what flying feels like? Because I hate it.',
      'Hey, you, reader. You’re laughing, aren’t you.',
      'Stupid gravity. Stupid page. Stupid sneaker.',
      'Who put the ground there?!'
    ]],
    eira: ['Eira', [
      'Climbing attempt number forty-eight: failed. Writing it down.',
      'Gravity remains undefeated.',
      'Fall time: 0.4 seconds. Screaming time: 2.1 seconds.',
      'I’ll add it to the log. Category: predictable.',
      'You lost a shoe, Rin. Again.',
      'Interesting. You bounced. I didn’t know you could bounce.',
      'Next time, try reading the instructions. There are no instructions. That’s the point.',
      'I could build you a ladder. I won’t. But I could.',
      'Landing: zero out of ten. Data: excellent.',
      'Please stop falling near my notebook.',
      'For science, could you do that again? Slower.',
      'Hypothesis confirmed. Rin cannot climb.'
    ]],
    kigiraya: ['O-ji-san', [
      'Rin-chan! …As the old saying goes: the floor is always there for you.',
      'Ah, the bamboo bends but never breaks. You’re not bamboo, Rin-chan.',
      'An old man once said: the higher you climb, the funnier you fall. I am that old man.',
      'Rin-kun! Are you hurt?! …Ahem. I mean: good form, Rin-chan.',
      'Curry tonight. Fallen heroes need curry.',
      'As my grandfather always said: “Don’t.”',
      'Even the monkey falls from the tree. The monkey just does it with more dignity.',
      'I’ll get the ice pack. And the camera.',
      'The mountain does not move for the climber, Rin-chan. Neither does the floor.',
      'Ha! I fell off that same page in ’82. Nobody believed me either.',
      'A wise man rests where he lands. Lie there a while.',
      'You’ve got your mother’s balance, Rin-chan. That’s not a compliment.'
    ]],
    hashi: ['Hashi-san', [
      'HAHAHA! Again, Tomura! Higher this time!',
      'Ten out of ten for the landing, Tomura.',
      'Tomura. I can hear you lying on the floor.',
      'Was that a technique? It looked like a technique for falling.',
      'Get up. Fifty push-ups for losing to a web page.',
      'I’ve seen pigeons climb better. Dead pigeons.',
      'HA! Do it again, I wasn’t filming!',
      'Your stance was wrong. Also your face. Mostly your face.',
      'Detention. For crimes against gravity.',
      'Don’t worry, Tomura. The floor broke your fall. And your pride.',
      'Next time I’ll throw chalk at you on the way down. For motivation.',
      'Hmm. Seven out of ten. You lost points for the scream.'
    ]]
  };
  var SAY_RETIRE = 3;             // times a line can come up before it's retired
  function pickSay() {
    var seen = {}, last = '';
    try { seen = JSON.parse(localStorage.getItem('shSaySeen') || '{}') || {}; last = localStorage.getItem('shSayLast') || ''; } catch (e) {}
    var all = [];
    Object.keys(SAYS).forEach(function (who) { SAYS[who][1].forEach(function (line) { all.push({ who: who, name: SAYS[who][0], line: line, key: who + ':' + line.slice(0, 40) }); }); });
    var fresh = all.filter(function (s) { return (seen[s.key] || 0) < SAY_RETIRE && s.key !== last; });
    if (!fresh.length) { seen = {}; fresh = all.filter(function (s) { return s.key !== last; }); }   // everything used up: start again
    // prefer the lines seen least, and spread the turns between the four of them
    var least = Math.min.apply(null, fresh.map(function (s) { return seen[s.key] || 0; }));
    var pool = fresh.filter(function (s) { return (seen[s.key] || 0) === least; });
    var lastWho = last.split(':')[0], other = pool.filter(function (s) { return s.who !== lastWho; });
    if (other.length) pool = other;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    seen[pick.key] = (seen[pick.key] || 0) + 1;
    try { localStorage.setItem('shSaySeen', JSON.stringify(seen)); localStorage.setItem('shSayLast', pick.key); } catch (e) {}
    return [pick.who, pick.name, pick.line];
  }
  function landing() {
    pencilDefs();
    var say = pickSay(), W = innerWidth, H = innerHeight;
    // the dust cloud: puffs along the bottom edge, highest in the middle
    var puffs = '', n = Math.max(7, Math.round(W / 110));
    for (var i = 0; i <= n; i++) {
      var f = i / n, x = f * W, mid = 1 - Math.abs(f - .5) * 2, r = (H * .1 + H * .13 * mid) * (.85 + ((i * 37) % 10) / 30);
      var y = H + r * .25 - H * .06 * mid;
      puffs += '<g class="sh-puff sh-pencil" style="--d:' + (.04 + Math.abs(f - .5) * .32).toFixed(2) + 's">' + ppuff(x, y, r, Math.max(3, r * .04), 'm') + '</g>';
    }
    var stars = '';
    [[-.32, -.5, 1], [.3, -.58, .8], [-.15, -.72, .7], [.18, -.38, .9], [.42, -.3, .6]].forEach(function (s, j) {
      var R = 18 * s[2], pts = '';
      for (var a = 0; a < 10; a++) { var ang = a / 10 * Math.PI * 2 - Math.PI / 2, rr = a % 2 ? R * .45 : R; pts += Math.round(Math.cos(ang) * rr) + ',' + Math.round(Math.sin(ang) * rr) + ' '; }
      stars += '<g transform="translate(' + Math.round(W / 2) + ' ' + Math.round(H * .88) + ')"><polygon class="sh-star" style="--x:' + Math.round(s[0] * W) + 'px;--y:' + Math.round(s[1] * H) + 'px;--d:' + (.12 + j * .05).toFixed(2) + 's" points="' + pts + '"/></g>';
    });
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true'); o.className = 'sh-land';
    o.innerHTML = '<svg class="sh-cloud" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + puffs + stars +
      '<text class="sh-thud" x="' + Math.round(W / 2) + '" y="' + Math.round(H * .9) + '" style="font-size:' + Math.round(Math.min(W, H) * .11) + 'px;transform-origin:' + Math.round(W / 2) + 'px ' + Math.round(H * .88) + 'px">THUD!</text></svg>' +
      '<img class="sh-shoe" src="' + climbSrc('shoe') + '" alt="">' +
      '<div class="sh-say" data-who="' + say[0] + '"><b>' + say[1] + '</b><span>' + say[2] + '</span></div>';
    document.body.appendChild(o);
    setTimeout(function () { o.remove(); }, 4200);
  }
  // stage curtains: two halves, the pelmet along the top with its fringe, the plaque, and the cast peeking out of
  // the gap, top to bottom (side = the way they lean out: r = to the right, l = to the left). The heads are
  // img/peek-NAME.webp and img/colour/peek-NAME.webp. "edge" is where the curtain's edge is in each picture
  // (0 = its left side, 1 = its right side) so that edge lands on the gap, and "ar" is width / height.
  // If a picture is missing, the round face picture stands in.
  var PEEK = [
    { who: 'kurosaki', side: 'r', src: 'img/peek-kurosaki.webp', alt: 'img/face-kurosaki.webp', bw: [.133, .723], c: [.132, .723] },
    { who: 'kigiraya', side: 'l', src: 'img/peek-kigiraya.webp', alt: 'img/face-kigiraya.webp', bw: [.831, .857], c: [.831, .859] },
    { who: 'rin',      side: 'r', src: 'img/peek-rin.webp',      alt: 'img/face-rin.webp',      bw: [.116, .807], c: [.116, .805] },
    { who: 'eira',     side: 'l', src: 'img/peek-eira.webp',     alt: 'img/face-eira.webp',     bw: [.866, .768], c: [.865, .768] }
  ];
  function artSrc(p) {
    var q = colourOn() ? p.replace(/^img\//, 'img/colour/') : p, A = window.__ASSET;
    return (A && (A[q] || A[p])) || q;
  }
  function curtains(kind) {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'bs-curtain bs-curtain--' + kind;
    o.innerHTML = '<i class="bc-half bc-l"></i><i class="bc-half bc-r"></i><i class="bc-valance"></i>' +
      '<span class="bc-plate"><b lang="ja">舞台裏</b><span>Behind the Scenes</span></span><span class="bc-heads"></span>';
    var box = o.querySelector('.bc-heads');
    PEEK.forEach(function (h, n) {
      var im = new Image(); im.alt = ''; im.decoding = 'async';
      im.className = 'bc-head bc-head--' + h.side + ' bc-head--' + h.who;
      var g = colourOn() ? h.c : h.bw;
      im.style.setProperty('--n', n); im.style.setProperty('--e', g[0]); im.style.setProperty('--ar', g[1]);
      im.onerror = function () { if (im.dataset.alt) return; im.dataset.alt = '1'; im.classList.add('is-placeholder'); im.style.setProperty('--ar', 1); im.style.setProperty('--e', .5); im.src = artSrc(h.alt); };
      im.src = artSrc(h.src);
      box.appendChild(im);
    });
    return o;
  }
  // ---- the Privacy page: a hospital privacy curtain swishes across on its rail; Kigiraya pops up over it to peek
  // (img/pv-kigiraya.webp, Final Cut), Eira leans in and yanks it shut (img/pv-eira.webp). Arriving, it's pulled back.
  var PV = { kigi: ['img/pv-kigiraya.webp', 'img/peek-kigiraya.webp'], eira: ['img/pv-eira.webp', 'img/peek-eira.webp'] };
  function pvImg(cls, pair) {
    var im = new Image(); im.alt = ''; im.decoding = 'async'; im.className = cls;
    im.onerror = function () { if (im.dataset.alt) return; im.dataset.alt = '1'; im.classList.add('is-standin'); im.src = artSrc(pair[1]); };
    im.src = artSrc(pair[0]);
    return im;
  }
  function privCurtain(kind) {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'pv-curtain pv-curtain--' + kind;
    o.innerHTML = '<i class="pv-wall"></i><span class="pv-cloth"><i class="pv-rings"></i><i class="pv-mesh"></i>' +
      '<span class="pv-plate"><b lang="ja">プライバシー</b><span>Privacy</span></span></span><i class="pv-rail"></i>';
    if (kind === 'close') {
      o.insertBefore(pvImg('pv-kigi', PV.kigi), o.querySelector('.pv-cloth'));
      o.appendChild(pvImg('pv-eira', PV.eira));
    }
    return o;
  }
  // the studio's seal: 作家之印 ("the author's seal"), read top to bottom, right column first
  function seal(kind) {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'ab-seal ab-seal--' + kind;
    o.innerHTML = '<span class="ab-wash"></span>' +
      '<span class="ab-mark"><svg viewBox="0 0 100 100"><defs><filter id="abRough-' + kind + '" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter></defs>' +
      '<g filter="url(#abRough-' + kind + ')"><rect class="ab-ink" x="3" y="3" width="94" height="94" rx="7"/>' +
      '<rect class="ab-cut" x="9" y="9" width="82" height="82" rx="4" fill="none" stroke-width="2.4"/>' +
      '<path class="ab-cut" d="M50 13v74" stroke-width="2"/>' +
      '<g class="ab-kanji"><text x="70" y="45">作</text><text x="70" y="83">家</text><text x="30" y="45">之</text><text x="30" y="83">印</text></g></g></svg></span>' +
      '<span class="ab-stamp"><i class="ab-knob"></i><i class="ab-neck"></i><i class="ab-base"></i></span>' +
      '<span class="ab-spatter"></span>';
    return o;
  }
  // the Updates page: a comic explosion with a caption that fills the screen
  function starburst(n, R, r, rot, jit) {
    var pts = [], k = 3;
    for (var i = 0; i < n * 2; i++) {
      k = (k * 7 + 11) % 97;                               // fixed wobble, so every burst looks the same
      var a = (i / (n * 2)) * Math.PI * 2 + rot, rad = (i % 2 ? r : R) * (1 + ((k / 97) - .5) * jit);
      pts.push(n2(50 + Math.cos(a) * rad) + ',' + n2(50 + Math.sin(a) * rad));
    }
    return pts.join(' ');
  }
  function boom(kind, x, y) {
    pencilDefs();
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    o.className = 'up-boom up-boom--' + kind;
    try { document.fonts && document.fonts.load('1em Bangers'); } catch (e) {}
    if (x != null) { o.style.setProperty('--x', x + 'px'); o.style.setProperty('--y', y + 'px'); }
    o.innerHTML = '<span class="up-blast"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<polygon class="up-b1" points="' + starburst(18, 96, 75, .05, .12) + '"/>' +
      '<polygon class="up-b2" points="' + starburst(16, 50, 37, .2, .25) + '"/>' +
      '<polygon class="up-b3" points="' + starburst(14, 37, 27, .1, .3) + '"/></svg></span>' +
      '<span class="up-say"><b>NEW SHIT!!!!</b></span>';
    return o;
  }
  function pathOf(href) { return norm(href); }
  // Getting the pictures ready. A transition only looks right if its pictures are already downloaded, so they are
  // fetched as soon as someone shows interest in a link: hovering it (computers), touching it (phones), focusing it
  // (keyboard) or opening the menu. The next page itself is fetched in the background too, so it opens faster.
  function needs(path) {                                  // the pictures the transition to this page uses
    if (path === here) return [];
    if (path === 'characters.html') return [runSrc(choose())];
    if (path === 'gogo.html') return [zapSrc()];
    if (path === 'behind-the-scenes.html') return PEEK.map(function (h) { return artSrc(h.src); });
    if (path === 'shenanigans.html') return ['peek', 'stretch', 'fall', 'shoe'].map(climbSrc);
    if (path === 'privacy.html') return [artSrc(PV.kigi[0]), artSrc(PV.eira[0])];
    return [];
  }
  var warmed = {}, fetched = {};
  function warm(src) {
    if (!warmed[src]) {
      var im = new Image(); im.decoding = 'async'; im.src = src;
      warmed[src] = { im: im, ok: im.decode ? im.decode().then(null, function () {}) : new Promise(function (r) { im.onload = im.onerror = r; }) };
    }
    return warmed[src];
  }
  function prefetchPage(path, href) {
    if (!path || path === here || fetched[path] || !/\.html$/.test(path) || location.protocol === 'file:') return;
    fetched[path] = 1;
    var l = document.createElement('link'); l.rel = 'prefetch'; l.href = href.split('#')[0]; document.head.appendChild(l);
  }
  function interest(a) {
    if (!a || reduced()) return;
    var href = a.getAttribute('href') || '';
    if (/^(#|[a-z]+:)/i.test(href)) return;
    var path = pathOf(href);
    needs(path).forEach(warm);
    prefetchPage(path, href);
  }
  // wait (a short while at most) until the transition's pictures are ready, so nothing pops in half way through
  function whenReady(path, max) {
    var list = needs(path);
    if (!list.length) return Promise.resolve();
    return new Promise(function (res) {
      var t = setTimeout(res, max || 900);
      Promise.all(list.map(function (s) { return warm(s).ok; })).then(function () { clearTimeout(t); res(); });
    });
  }
  function near(e) { return e.target.closest && e.target.closest('a[href]'); }
  document.addEventListener('pointerover', function (e) { interest(near(e)); }, { passive: true });
  document.addEventListener('pointerdown', function (e) { interest(near(e)); }, { passive: true });
  document.addEventListener('touchstart', function (e) { interest(near(e)); }, { passive: true });
  document.addEventListener('focusin', function (e) { interest(near(e)); });
  // and once this page has finished loading and gone quiet, get the transition pictures for the menu's pages ready
  // in the background, unless the visitor is saving data or on a very slow connection
  addEventListener('load', function () {
    var c = navigator.connection || {};
    if (c.saveData || /2g/.test(c.effectiveType || '')) return;
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1); };
    setTimeout(function () { idle(function () {
      Array.prototype.forEach.call(document.querySelectorAll('#site-nav a[href]'), function (a) { if (!reduced()) needs(pathOf(a.getAttribute('href'))).forEach(warm); });
    }); }, 1500);
  });
  // opening the menu on a phone: get every page's transition ready while the visitor picks one
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('.menu-btn'))) return;
    setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('#site-nav a[href]'), interest); }, 0);
  }, true);

  // ---- arriving
  if (!reduced()) {
    if (take('lnTurn') === '1') { root.classList.add('ln-enter'); setTimeout(function () { root.classList.remove('ln-enter'); }, 1100); }
    if (take('homeTurn') === '1') { root.classList.add('home-enter'); setTimeout(function () { root.classList.remove('home-enter'); }, 1000); }
    if (take('mgSlam') === '1') {
      root.classList.add('mg-enter');                     // a plain cover until the page exists
      var land = function () {
        var o = slam('out'); document.body.appendChild(o); root.classList.remove('mg-enter');
        setTimeout(function () { o.remove(); }, 1300);
      };
      if (document.body) land(); else document.addEventListener('DOMContentLoaded', land);
    }
    var who = take('chDash');
    if (who && DASH[who]) {
      root.classList.add('ch-enter');
      root.style.setProperty('--ch-c', (colourOn() ? DASH[who].c : DASH[who].bw).base);
      var sweep = function () {
        var o = dash(who, 'out'); document.body.appendChild(o); root.classList.remove('ch-enter');
        setTimeout(function () { o.remove(); }, 1150);
      };
      if (document.body) sweep(); else document.addEventListener('DOMContentLoaded', sweep);
    }
    if (take('shClimb') === '1') {
      if (document.body) landing(); else document.addEventListener('DOMContentLoaded', landing);
    }
    if (take('btsCurtain') === '1') {
      root.classList.add('bts-enter');                    // the closed curtains cover the page until it exists
      var part = function () {
        var o = curtains('open'); document.body.appendChild(o); root.classList.remove('bts-enter');
        setTimeout(function () { o.remove(); }, 2700);
      };
      if (document.body) part(); else document.addEventListener('DOMContentLoaded', part);
    }
    if (take('pvCurtain') === '1') {
      root.classList.add('pv-enter');                     // the closed curtain covers the page until it exists
      var pull = function () {
        var o = privCurtain('open'); document.body.appendChild(o); root.classList.remove('pv-enter');
        setTimeout(function () { o.remove(); }, 1350);
      };
      if (document.body) pull(); else document.addEventListener('DOMContentLoaded', pull);
    }
    if (take('abSeal') === '1') {
      root.classList.add('ab-enter');                     // plain paper until the page exists
      var lift = function () {
        var o = seal('out'); root.appendChild(o); root.classList.remove('ab-enter');
        setTimeout(function () { o.remove(); }, 1100);
      };
      if (document.body) lift(); else document.addEventListener('DOMContentLoaded', lift);
    }
    if (take('upBoom') === '1') {
      root.classList.add('up-enter');                     // the explosion colour covers the page until it exists
      var blow = function () {
        var o = boom('out'); root.appendChild(o); root.classList.remove('up-enter');
        setTimeout(function () { o.remove(); }, 1500);
      };
      if (document.body) blow(); else document.addEventListener('DOMContentLoaded', blow);
    }
    if (take('ggZap') === '1') {
      root.classList.add('gg-enter');                     // the page stays hidden until it exists, then fades in
      var pop = function () { requestAnimationFrame(function () { root.classList.add('gg-pop'); setTimeout(function () { root.classList.remove('gg-enter', 'gg-pop'); }, 560); }); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pop); else pop();
    }
  } else { take('lnTurn'); take('homeTurn'); take('mgSlam'); take('chDash'); take('ggZap'); take('shClimb'); take('btsCurtain'); take('abSeal'); take('upBoom'); }
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    going = false;
    root.classList.remove('ln-enter', 'home-enter', 'mg-enter', 'ch-enter', 'gg-enter', 'gg-pop', 'gg-zapping', 'sh-drag', 'bts-enter', 'ab-enter', 'ab-thud', 'up-enter', 'pv-enter', 'bg-carried'); document.querySelectorAll('.pg-carry-bg').forEach(function (x) { x.remove(); }); [document.body, document.getElementById('pg')].forEach(function (el) { if (!el) return; el.style.transform = ''; el.getAnimations && el.getAnimations().forEach(function (x) { x.cancel(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('.ln-turn, .home-burst, .mg-slam, .ch-dash, .gg-zap, .sh-climb, .sh-land, .bs-curtain, .ab-seal, .up-boom, .pv-curtain'), function (o) { o.remove(); });
  });
  // ---- leaving
  var going = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    var href = a.getAttribute('href') || '';
    if (/^(#|[a-z]+:)/i.test(href)) return;
    var path = norm(href);
    var toHome = path === 'index.html';
    var toNovel = /^novel(-\d+)?\.html$/.test(path);
    var toManga = path === 'read.html';
    var toChars = path === 'characters.html' && here !== 'characters.html';
    var toGogo = path === 'gogo.html' && here !== 'gogo.html';
    var toShen = path === 'shenanigans.html' && here !== 'shenanigans.html';
    var toBts = path === 'behind-the-scenes.html' && here !== 'behind-the-scenes.html';
    var toAbout = path === 'about.html' && here !== 'about.html';
    var toUpd = path === 'updates.html' && here !== 'updates.html';
    var toPriv = path === 'privacy.html' && here !== 'privacy.html';
    if (!toHome && !toNovel && !toManga && !toChars && !toGogo && !toShen && !toBts && !toAbout && !toUpd && !toPriv) return;
    if (toHome && here === 'index.html') return;
    if (toNovel && path === here) return;
    // the manga: from any other page, or from the chapter menu into a chapter (and back)
    if (toManga && path === here && (href.split('#')[0].split('?')[1] || '') === location.search.replace(/^\?/, '')) return;
    if (reduced()) return;
    e.preventDefault();
    if (going) return;                                    // a second tap while a transition is already playing
    going = true;
    whenReady(path).then(function () {
    var o = document.createElement('div'); o.setAttribute('aria-hidden', 'true');
    if (toShen) {
      try { sessionStorage.setItem('shClimb', '1'); } catch (x) {}
      climb(href);
      return;
    }
    if (toBts) {
      try { sessionStorage.setItem('btsCurtain', '1'); } catch (x) {}
      document.body.appendChild(curtains('close'));
      setTimeout(function () { location.href = href; }, 1450);
      return;
    }
    if (toAbout) {
      try { sessionStorage.setItem('abSeal', '1'); } catch (x) {}
      root.appendChild(seal('in'));
      setTimeout(function () { root.classList.add('ab-thud'); }, 360);
      setTimeout(function () { location.href = href; }, 980);
      return;
    }
    if (toPriv) {
      try { sessionStorage.setItem('pvCurtain', '1'); } catch (x) {}
      document.body.appendChild(privCurtain('close'));
      setTimeout(function () { location.href = href; }, 1560);
      return;
    }
    if (toUpd) {
      try { sessionStorage.setItem('upBoom', '1'); } catch (x) {}
      root.appendChild(boom('in', e.clientX || innerWidth / 2, e.clientY || innerHeight / 2));
      setTimeout(function () { location.href = href; }, 700);
      return;
    }
    if (toGogo) {
      try { sessionStorage.setItem('ggZap', '1'); } catch (x) {}
      zap(href);
      return;
    }
    if (toChars) {
      var w = choose(); picked = null;
      try { sessionStorage.setItem('chDash', w); localStorage.setItem('chDashLast', w); } catch (x) {}
      o = dash(w, 'in');
      document.body.appendChild(o);
      setTimeout(function () { location.href = href; }, DASH[w].t * 1000 + 440);
      return;
    }
    if (toManga) {
      try { sessionStorage.setItem('mgSlam', '1'); } catch (x) {}
      o = slam('in');
      document.body.appendChild(o);
      setTimeout(function () { location.href = href; }, 760);
      return;
    }
    if (toHome) {
      try { sessionStorage.setItem('homeTurn', '1'); } catch (x) {}
      o.className = 'home-burst';
      o.style.setProperty('--x', (e.clientX || innerWidth / 2) + 'px');
      o.style.setProperty('--y', (e.clientY || innerHeight / 2) + 'px');
      o.innerHTML = '<span class="home-burst-mark"><b>The MetaVerse Sagas</b><i lang="ja">メタバース・サーガ</i></span>';
    } else {
      try { sessionStorage.setItem('lnTurn', '1'); } catch (x) {}
      o.className = 'ln-turn';
      o.innerHTML = '<span class="ln-turn-mark"><b>Tomura Chronicles</b><i>The Light Novel</i></span>';
    }
    document.body.appendChild(o);
    setTimeout(function () { location.href = href; }, toHome ? 560 : 620);
    });
  });
})();
