/* Light novel reader (v15.2)
   PAGE BY PAGE: every page (front cover, story, Japanese lesson, back cover) is the same size, fitted to the
   screen like a book page. The chapter's hand-made page breaks (the <section class="ln-page"> blocks in the
   HTML) always start a new page; if a section is longer than one screen page at the chosen text size,
   it simply continues on the next page.
   SCROLL: the hand-made sections, one after another.
   Text size (8 steps), full screen, keys (← → F), swipe, tap the page edges. Progress is remembered. */
(function () {
  var reader = document.getElementById('ln-reader'); if (!reader) return;
  var src = document.getElementById('story');            // the hand-made sections (also the scroll view)
  var book = document.getElementById('ln-book');          // generated pages for page-by-page
  var sections = Array.prototype.slice.call(src.querySelectorAll('.ln-page'));
  var bar = document.getElementById('progress');
  var lnBar = reader.querySelector('.ln-bar');
  var nav = document.getElementById('ln-nav');
  var count = document.getElementById('ln-count');
  var prevB = document.getElementById('ln-prev'), nextB = document.getElementById('ln-next');
  var fsBtn = document.getElementById('ln-fs');
  var modeBtns = Array.prototype.slice.call(reader.querySelectorAll('[data-ln-mode]'));
  var root = document.documentElement;
  var file = location.pathname.split('/').pop() || 'novel-01.html';
  var info = (window.NOVEL || []).find(function (c) { return c.file && file.indexOf(c.file.replace(/\.html$/, '')) === 0; });
  if (info) file = info.file;
  var words = info ? info.words : src.textContent.split(/\s+/).length;
  var CH = (info ? 'Chapter ' + String(info.number).padStart(2, '0') : 'Chapter');
  function reduced() { return root.getAttribute('data-motion') === 'reduce'; }
  function rem() { return parseFloat(getComputedStyle(root).fontSize) || 16; }

  /* ---------- 1. the content as numbered blocks ---------- */
  var B = 0, parts = [];   // parts: { kind: 'cover'|'back'|'text', node | blocks[], cls }
  sections.forEach(function (s) {
    if (s.classList.contains('ln-page--cover')) {
      parts.push({ kind: s.classList.contains('ln-page--back') ? 'back' : 'cover', node: s.querySelector('.ln-cover'), id: B });
      s.setAttribute('data-b', B); B++;
      return;
    }
    var blocks = [], gloss = s.querySelector('.glossary');
    if (gloss) {
      var h2 = gloss.querySelector('h2'); if (h2) blocks.push(h2);
      var dts = gloss.querySelectorAll('dt');
      Array.prototype.forEach.call(dts, function (dt) {
        var dl = document.createElement('dl'); dl.className = 'gl-item';
        dl.appendChild(dt.cloneNode(true));
        var dd = dt.nextElementSibling; if (dd && dd.tagName === 'DD') dl.appendChild(dd.cloneNode(true));
        blocks.push(dl);
      });
    } else {
      blocks = Array.prototype.slice.call(s.querySelector('.novel').children);
    }
    blocks.forEach(function (b) { b.setAttribute('data-b', B); B++; });
    parts.push({ kind: 'text', blocks: blocks, gloss: !!gloss });
  });

  /* ---------- 2. text size: 8 steps ---------- */
  var sizes = [0.875, 0.9375, 1, 1.0625, 1.125, 1.25, 1.375, 1.5], si = 4;
  try { var s0 = parseInt(localStorage.getItem('novelSize2'), 10); if (!isNaN(s0) && s0 >= 0 && s0 < sizes.length) si = s0; } catch (e) {}
  var smallB = document.getElementById('smaller'), bigB = document.getElementById('bigger'), sizeOut = document.getElementById('ln-size');
  function applySize() {
    reader.style.setProperty('--fs', sizes[si] + 'rem');
    smallB.disabled = si === 0; bigB.disabled = si === sizes.length - 1;
    sizeOut.textContent = Math.round(sizes[si] / 1.125 * 100) + '%';
    try { localStorage.setItem('novelSize2', si); } catch (e) {}
  }
  smallB.onclick = function () { if (si > 0) { si--; applySize(); relayout(); } };
  bigB.onclick = function () { if (si < sizes.length - 1) { si++; applySize(); relayout(); } };
  applySize();

  /* ---------- 3. page layout (page by page) ---------- */
  var pages = [], cur = 0, curBlock = 0, mode = 'page', spread = false;
  function frameSize() {
    var fs = reader.classList.contains('fs-active');
    var hdr = fs ? 0 : (parseInt(getComputedStyle(root).getPropertyValue('--bar-h'), 10) || 64);
    var avH = (fs ? reader.clientHeight : innerHeight) - hdr - lnBar.offsetHeight - nav.offsetHeight - (fs ? 16 : 30);
    var avW = Math.min(book.parentNode.clientWidth, innerWidth) - (innerWidth < 600 ? 12 : 40);
    var H = Math.max(300, Math.round(avH));          // small phones: the page still fits on screen (so it can be dragged to turn)
    spread = innerWidth >= 1000 && avW >= 2 * 30 * rem();       // wide screens: an open book, two pages side by side
    var per = spread ? (avW - 12) / 2 : avW;
    var W = Math.round(Math.min(per, 46 * rem(), Math.max(H * 0.9, 34 * rem())));
    return { w: W, h: H };
  }
  function newFrame(kind) {
    var f = document.createElement('section');
    f.className = 'ln-frame ln-frame--' + kind;
    f.hidden = true;
    book.appendChild(f);
    return f;
  }
  function textFrame(gloss) {
    var f = newFrame('text');
    var t = document.createElement('div'); t.className = 'novel ln-text' + (gloss ? ' ln-gloss' : '');
    var inner = gloss ? document.createElement('section') : t;
    if (gloss) { inner.className = 'glossary'; t.appendChild(inner); }
    f.appendChild(t);
    var folio = document.createElement('p'); folio.className = 'ln-folio';
    folio.innerHTML = '<span>Tomura Chronicles · ' + CH + '</span><span class="n"></span>';
    f.appendChild(folio);
    f._t = t; f._in = inner;
    return f;
  }
  function over(f) { return f._t.scrollHeight > f._t.clientHeight + 1; }
  /* split paragraph el (already in frame f, overflowing) at a word: el keeps what fits, returns the rest */
  function cutWords(el, k, keepHead) {
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, seen = 0, list = [];
    while ((n = tw.nextNode())) list.push(n);
    var cut = false;
    list.forEach(function (tn) {
      if (cut) { if (keepHead) tn.nodeValue = ''; return; }
      var re = /\S+\s*/g, m, s = tn.nodeValue, lead = s.match(/^\s*/)[0].length, pos = lead;
      re.lastIndex = lead;
      while ((m = re.exec(s))) {
        if (seen === k) { cut = true; break; }
        seen++; pos = re.lastIndex;
      }
      if (cut) { tn.nodeValue = keepHead ? s.slice(0, pos).replace(/\s+$/, '') : s.slice(pos); }
      else if (!keepHead) tn.nodeValue = '';
    });
  }
  function wordCount(el) { return (el.textContent.match(/\S+/g) || []).length; }
  function splitFit(f, el) {
    var total = wordCount(el), orig = el.cloneNode(true), lo = 6, hi = total - 6, best = 0;
    if (hi < lo) return null;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, h = orig.cloneNode(true); cutWords(h, mid, true);
      f._in.replaceChild(h, f._in.lastChild);
      if (over(f)) hi = mid - 1; else { best = mid; lo = mid + 1; }
    }
    var head = orig.cloneNode(true);
    if (!best) { f._in.replaceChild(el, f._in.lastChild); return null; }
    cutWords(head, best, true); head.classList.add('ln-split');
    f._in.replaceChild(head, f._in.lastChild);
    var tail = orig.cloneNode(true); cutWords(tail, best, false); tail.classList.add('ln-cont'); tail.classList.remove('ln-join');
    return tail;
  }
  function layout() {
    var z = frameSize();
    book.style.setProperty('--pw', z.w + 'px'); book.style.setProperty('--ph', z.h + 'px');
    book.innerHTML = ''; pages = [];
    var was = book.hidden; book.hidden = false; book.classList.add('measuring');
    var prevText = null;
    function fill(f) {
      f.hidden = false;
      var t = f._t, last = f._in.lastElementChild;
      var v = last ? (last.getBoundingClientRect().bottom - t.getBoundingClientRect().top) / t.clientHeight : 0;
      f.hidden = true; return v;
    }
    parts.forEach(function (p) {
      if (p.kind !== 'text') {
        var f = newFrame(p.kind); f.appendChild(p.node.cloneNode(true)); f.setAttribute('data-first', p.id);
        f.hidden = false; pages.push(f); f.hidden = true; prevText = null; return;
      }
      var f2 = null;
      // a new scene starts a fresh page, unless the last page is still mostly empty: then it carries on there
      if (prevText && !p.gloss && fill(prevText) < 0.6) { f2 = prevText; f2.hidden = false; f2._join = true; }
      p.blocks.forEach(function (b) {
        var joining = f2 && f2._join; if (joining) f2._join = false;
        if (!f2) { f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', b.getAttribute('data-b')); pages.push(f2); }
        var c = b.cloneNode(true); if (joining && c.tagName !== 'HR') c.classList.add('ln-join');
        f2._in.appendChild(c);
        // a long paragraph that doesn't fit: fill the rest of this page and carry on overleaf
        while (over(f2) && f2._in.children.length > 1 && c.tagName === 'P') {
          var sp = splitFit(f2, c);
          if (!sp) break;
          f2.hidden = true;
          f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', b.getAttribute('data-b')); f2.setAttribute('data-cont', '1'); pages.push(f2);
          c = sp; f2._in.appendChild(c);
        }
        if (over(f2) && f2._in.children.length > 1) {
          f2._in.removeChild(c); c.classList.remove('ln-join');
          var orphan = f2._in.lastElementChild;               // never leave a scene break alone at the foot of a page
          if (orphan && orphan.tagName === 'HR' && f2._in.children.length > 1) f2._in.removeChild(orphan); else orphan = null;
          f2.hidden = true;
          f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', orphan ? orphan.getAttribute('data-b') : b.getAttribute('data-b')); pages.push(f2);
          if (orphan) f2._in.appendChild(orphan);
          f2._in.appendChild(c);
        }
        if (over(f2)) f2._t.classList.add('ln-tall');   // a single block taller than the page: let it scroll
      });
      if (f2) f2.hidden = true;
      prevText = p.gloss ? null : f2;
    });
    pages.forEach(function (f, i) {
      f.setAttribute('aria-label', 'Page ' + (i + 1) + ' of ' + pages.length);
      var n = f.querySelector('.ln-folio .n'); if (n) n.textContent = i + 1;
      f.hidden = true;
    });
    book.classList.remove('measuring'); book.hidden = was;
    var rt = document.getElementById('read-time');
    if (rt) rt.textContent = words.toLocaleString() + ' words · ' + minutes(words) + ' · ' + pages.length + ' pages';
  }
  function pageOfBlock(b) {
    var k = 0;
    for (var i = 0; i < pages.length; i++) { var fb = parseInt(pages[i].getAttribute('data-first'), 10); if (fb < b || (fb === b && !pages[i].hasAttribute('data-cont'))) k = i; else if (fb > b) break; }
    return k;
  }
  var rlT;
  function relayout() {
    if (curl) curl.finish();
    if (mode !== 'page') return;
    layout(); show(pageOfBlock(curBlock), 0, true);
  }
  addEventListener('resize', function () { clearTimeout(rlT); rlT = setTimeout(relayout, 150); });

  /* ---------- 4. progress ---------- */
  function save() {
    try { localStorage.setItem('novelProgress', JSON.stringify({ file: file, block: curBlock, page: cur, frac: curBlock / Math.max(1, B - 1), t: Date.now() })); } catch (e) {}
  }
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('novelProgress') || 'null'); } catch (e) {}

  /* ---------- 5. page by page ---------- */
  function show(i, dir, keepBlock) {
    if (!pages.length) return;
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (spread && i > 0 && i % 2 === 0) i--;               // spreads: [cover] [1|2] [3|4] ...
    cur = i;
    var vis = [cur]; if (spread && cur > 0 && cur + 1 < pages.length) vis.push(cur + 1);
    book.classList.toggle('spread', spread);
    pages.forEach(function (f, k) { f.hidden = vis.indexOf(k) < 0; f.style.visibility = ''; f.classList.remove('turn-next', 'turn-prev', 'pg-left', 'pg-right'); });
    // in an open book the cover sits on the right, like a closed book, and a last page on its own sits on the left
    blank.hidden = !(spread && vis.length === 1);
    if (!blank.hidden) {
      if (cur === 0) { book.insertBefore(blank, pages[0]); blank.className = 'ln-frame ln-blank pg-left'; pages[0].classList.add('pg-right'); }
      else { book.insertBefore(blank, pages[cur].nextSibling); blank.className = 'ln-frame ln-blank pg-right'; pages[cur].classList.add('pg-left'); }
    }
    if (vis.length === 2) { pages[vis[0]].classList.add('pg-left'); pages[vis[1]].classList.add('pg-right'); }
    if (curl) requestAnimationFrame(curl.refresh);
    if (!keepBlock) curBlock = parseInt(pages[cur].getAttribute('data-first'), 10) || 0;
    var last = vis[vis.length - 1];
    count.textContent = (vis.length === 2 ? 'Pages ' + (cur + 1) + '–' + (last + 1) : 'Page ' + (cur + 1)) + ' of ' + pages.length;
    prevB.disabled = cur === 0; nextB.disabled = last === pages.length - 1;
    var narrow = innerWidth < 600;
    nextB.textContent = last === pages.length - 1 ? 'The end' : (cur === 0 ? (narrow ? 'Open ›' : 'Open the book ›') : 'Next ›');
    if (bar) bar.style.width = (cur / Math.max(1, pages.length - 1) * 100) + '%';
    history.replaceState(null, '', '#p' + (cur + 1));
    save();
  }
  // page turns (js/flip.js): the page curls like paper; grab it by its corner or outer edge and drag
  var blank = document.createElement('section'); blank.className = 'ln-frame ln-blank'; blank.hidden = true; blank.setAttribute('aria-hidden', 'true');
  function target(d) {
    var n = spread ? (d > 0 ? (cur === 0 ? 1 : cur + 2) : (cur <= 1 ? 0 : cur - 2)) : cur + d;
    return n < 0 || n >= pages.length ? null : n;
  }
  function pair(c) { return c === 0 ? [-1, 0] : [c, c + 1 < pages.length ? c + 1 : -1]; }   // [left page, right page]
  function el(k) { return k >= 0 ? pages[k] : blank; }
  function side(k, cls) { if (k >= 0) { pages[k].classList.remove('pg-left', 'pg-right'); pages[k].classList.add(cls); } return k >= 0 ? pages[k] : null; }
  setTimeout(function () { book.classList.add('ln-seen'); }, 1400);   // after the cover's first entrance
  var curl = window.PageCurl ? PageCurl(book, {
    page: function () { return spread ? el(pair(cur)[1]) : pages[cur]; },
    spread: function () { return spread; },
    enabled: function () { return mode === 'page'; },
    can: function (d) { return target(d) !== null; },
    hard: function (d) { return (d > 0 && cur === 0) || (d < 0 && target(d) === 0); },
    faces: function (d) {
      var n = target(d);
      if (!spread) return d > 0 ? { front: pages[cur], back: null, under: pages[n], hide: [pages[cur]] }
                                : { front: pages[n], back: null, under: pages[cur], hide: [pages[cur]] };
      var c = pair(cur), np = pair(n);
      if (d > 0) return { front: el(c[1]), back: side(np[0], 'pg-left'), under: side(np[1], 'pg-right'), hide: [el(c[1])] };
      return { front: side(np[1], 'pg-right'), back: el(c[0]), under: c[1] >= 0 ? pages[c[1]] : null, leftUnder: side(np[0], 'pg-left'), hide: [el(c[0]), el(c[1])] };
    },
    commit: function (d) { var n = target(d); if (n !== null) show(n, 0); }
  }) : null;
  function go(d) {
    if (mode !== 'page') return;
    if (curl) curl.finish();                               // a page still turning lands first
    var n = target(d);
    if (n === null) return;
    // bring the book fully into view first (pages only turn with the animation when they are fully on screen)
    if (!reader.classList.contains('fs-active') && !(curl && curl.inFrame())) {
      var top = reader.getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(root).getPropertyValue('--bar-h'), 10) || 64);
      if (Math.abs(scrollY - top) > 4) scrollTo({ top: top });
    }
    if (!(curl && curl.turn(d))) show(n, 0);
  }
  prevB.onclick = function () { go(-1); };
  nextB.onclick = function () { go(1); };
  book.addEventListener('click', function (e) {            // tap the edges of a page to turn it; tap the cover to open
    if (mode !== 'page') return;
    var f = e.target.closest('.ln-frame'); if (!f) return;
    if (f.classList.contains('ln-frame--cover')) { go(1); return; }
    var r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (getSelection && String(getSelection()).length) return;
    if (x > 0.72) go(1); else if (x < 0.28) go(-1);
  });
  var sx = null, sy = 0;
  book.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', function (e) {
    if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (curl && curl.recent()) return;                     // the page was dragged, not swiped
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); if (full) full.toggle(); return; }
    if (mode !== 'page') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) { e.preventDefault(); go(-1); }
  });

  /* ---------- 6. scroll ---------- */
  function scroller() { return reader.classList.contains('fs-active') ? src : null; }
  function scrollProgress() {
    if (mode !== 'scroll') return;
    var r = src.getBoundingClientRect(), box = scroller();
    var vh = box ? box.clientHeight : innerHeight, top = box ? box.getBoundingClientRect().top : 0;
    var done = box ? box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight) : Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
    if (bar) bar.style.width = (done * 100) + '%';
    var all = src.querySelectorAll('[data-b]'), b = 0;
    for (var i = 0; i < all.length; i++) { if (all[i].getBoundingClientRect().top - top < vh * 0.3) b = parseInt(all[i].getAttribute('data-b'), 10); else break; }
    if (b !== curBlock) { curBlock = b; save(); }
  }
  addEventListener('scroll', scrollProgress, { passive: true });
  src.addEventListener('scroll', scrollProgress, { passive: true });
  function scrollToBlock(b) {
    var el = src.querySelector('[data-b="' + b + '"]'); if (!el || b === 0) return;
    var box = scroller();
    if (box) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 16;
    else scrollTo(0, el.getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(root).getPropertyValue('--bar-h'), 10) || 64) - lnBar.offsetHeight - 16);
  }

  /* ---------- 7. modes ---------- */
  function setMode(m) {
    if (curl) curl.finish();
    mode = m; reader.setAttribute('data-mode', m);
    modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lnMode === m)); });
    try { localStorage.setItem('novelMode', m); } catch (e) {}
    if (m === 'scroll') {
      book.hidden = true; src.hidden = false;
      requestAnimationFrame(function () { scrollToBlock(curBlock); scrollProgress(); });
    } else {
      src.hidden = true; book.hidden = false;
      layout(); show(pageOfBlock(curBlock), 0, true);
    }
  }
  modeBtns.forEach(function (b) { b.onclick = function () { setMode(b.dataset.lnMode); }; });

  /* ---------- 8. full screen (same as the manga reader) ---------- */
  var full = window.ReaderFS ? ReaderFS(reader, {
    bar: lnBar, start: lnBar.querySelector('.ln-bar-in'), end: lnBar.querySelector('.ln-bar-in'), home: 'novel.html',
    onChange: function (on) {
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.innerHTML = on ? '✕<span class="lbl"> Exit full screen</span>' : '⛶<span class="lbl"> Full screen</span>';
      setTimeout(function () { if (mode === 'page') relayout(); else scrollToBlock(curBlock); }, 60);
    }
  }) : null;
  if (full) fsBtn.onclick = function () { full.toggle(); }; else fsBtn.hidden = true;

  /* ---------- 9. start ---------- */
  var hb = /#b(\d+)/.exec(location.hash), hp = /#p(\d+)/.exec(location.hash), resumed = false;
  if (hb) curBlock = parseInt(hb[1], 10);
  else if (saved && saved.file === file && typeof saved.block === 'number' && saved.block > 0 && saved.block < B - 1) { curBlock = saved.block; resumed = true; }
  var m0 = 'page'; try { m0 = localStorage.getItem('novelMode') || 'page'; } catch (e) {}
  if (hp && !hb) { m0 = 'page'; }
  setMode(m0 === 'scroll' ? 'scroll' : 'page');
  if (hp && !hb && mode === 'page') show(parseInt(hp[1], 10) - 1, 0);
  if (resumed) {
    var t = document.createElement('p'); t.className = 'ln-resume';
    t.innerHTML = 'Welcome back! You were on page ' + (mode === 'page' ? cur + 1 : '') + '. <button type="button">Start from the cover</button>';
    if (mode !== 'page') t.firstChild.textContent = 'Welcome back! You were here last time. ';
    t.querySelector('button').onclick = function () { t.remove(); curBlock = 0; if (mode === 'page') show(0, -1); else (scroller() || window).scrollTo(0, 0); };
    reader.insertBefore(t, src);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 9000);
  }
  // fonts can change the measurements: lay out again once they have loaded
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mode === 'page') relayout(); });
})();
