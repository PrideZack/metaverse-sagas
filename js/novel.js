/* Light novel reader (v26, 30 Dec): presented the same way as the manga reader.
   - The same toolbar as the manga: ‹ Chapters, the chapter list, Page by page / Scroll / Book, text size,
     Full screen, Prev chapter / Next chapter, and the progress line under it.
   - Every page is portrait 3:4 (the same shape as a manga page) and fits on screen, with "Page x of y" below.
   - Page by page: one page. Book (computers): two pages side by side with the fold between them.
     Scroll: the chapter's hand-made sections, one after another.
   - A small "— 12 —" in the outer bottom corner of every page; the covers have none.
   - The front and back covers are hard covers (css: .ln-frame--cover / .ln-frame--back).
   - The side menu stays; only Full screen hides it (same full screen as the manga, js/ui.js ReaderFS).
   The chapter's text (the <section class="ln-page"> blocks in #story) is not changed by this script. */
(function () {
  var reader = document.getElementById('reader'); if (!reader) return;
  var src = document.getElementById('story');
  var book = document.getElementById('ln-book');
  var count = document.getElementById('page-count');
  var readerBar = document.querySelector('.reader-bar');
  var barFill = document.querySelector('#read-progress span');
  var fsBtn = document.getElementById('fs-btn');
  var select = document.getElementById('chapter-select'), prevCh = document.getElementById('prev-ch'), nextCh = document.getElementById('next-ch');
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ln-mode]'));
  var toast = document.getElementById('toast');
  var sections = Array.prototype.slice.call(src.querySelectorAll('.ln-page'));
  var root = document.documentElement;

  var file = location.pathname.split('/').pop() || 'novel-01.html';
  var LIST = window.NOVEL || [];
  var info = LIST.find(function (c) { return c.file && file.indexOf(c.file.replace(/\.html$/, '')) === 0; });
  if (info) file = info.file;
  var words = info && info.words ? info.words : src.textContent.split(/\s+/).length;
  function minutes(w) { return Math.max(1, Math.round(w / 230)) + ' min read'; }
  function rem() { return parseFloat(getComputedStyle(root).fontSize) || 16; }

  /* ---------- 1. chapter controls (same as the manga) ---------- */
  var ready = LIST.filter(function (c) { return !!c.file; });
  LIST.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.file || ''; o.disabled = !c.file;
    o.textContent = 'Chapter ' + c.number + ': ' + c.title + (c.file ? '' : ' (coming soon)');
    o.selected = c === info;
    select.appendChild(o);
  });
  var ci = ready.indexOf(info);
  prevCh.disabled = ci <= 0;
  nextCh.disabled = ci < 0 || ci >= ready.length - 1;
  prevCh.onclick = function () { if (ci > 0) location.href = ready[ci - 1].file; };
  nextCh.onclick = function () { if (ci >= 0 && ci < ready.length - 1) location.href = ready[ci + 1].file; };
  select.onchange = function () { if (select.value) location.href = select.value; };
  if (info) document.title = 'Light novel, chapter ' + info.number + ': ' + info.title + ' | The MetaVerse Sagas';

  /* ---------- 2. the content as numbered blocks ---------- */
  var B = 0, parts = [];
  sections.forEach(function (s) {
    if (s.classList.contains('ln-page--cover')) {
      parts.push({ kind: s.classList.contains('ln-page--back') ? 'back' : 'cover', node: s.querySelector('.ln-cover'), id: B });
      s.setAttribute('data-b', B); B++;
      return;
    }
    var blocks = [], gloss = s.querySelector('.glossary');
    if (gloss) {
      var h2 = gloss.querySelector('h2'); if (h2) blocks.push(h2);
      Array.prototype.forEach.call(gloss.querySelectorAll('dt'), function (dt) {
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

  /* ---------- 3. text size: 8 steps ---------- */
  var sizes = [0.875, 0.9375, 1, 1.0625, 1.125, 1.25, 1.375, 1.5], si = 2;
  try { var s0 = parseInt(localStorage.getItem('novelSize3'), 10); if (!isNaN(s0) && s0 >= 0 && s0 < sizes.length) si = s0; } catch (e) {}
  var smallB = document.getElementById('smaller'), bigB = document.getElementById('bigger'), sizeOut = document.getElementById('ln-size');
  function applySize() {
    reader.style.setProperty('--fs', sizes[si] + 'rem');
    smallB.disabled = si === 0; bigB.disabled = si === sizes.length - 1;
    sizeOut.textContent = Math.round(sizes[si] * 100) + '%';
    try { localStorage.setItem('novelSize3', si); } catch (e) {}
  }
  smallB.onclick = function () { if (si > 0) { si--; applySize(); relayout(); } };
  bigB.onclick = function () { if (si < sizes.length - 1) { si++; applySize(); relayout(); } };
  applySize();

  /* ---------- 4. page layout ---------- */
  var pages = [], cur = 0, curBlock = 0, mode = 'page', spread = false;
  function wide() { return innerWidth >= 1000; }
  function shellFs() { var s = document.querySelector('.reader-shell'); return !!(s && s.classList.contains('fs-active')); }
  function stuckTop() {
    var t = readerBar ? (parseFloat(getComputedStyle(readerBar).top) || 0) + readerBar.offsetHeight : 0;
    return t + (parseFloat(getComputedStyle(book).paddingTop) || 0);
  }
  function frameSize() {
    var cnt = (count.offsetHeight || 24) + 18;
    var avH = shellFs() ? reader.clientHeight - cnt - (parseFloat(getComputedStyle(book).paddingTop) || 0) - 10 : innerHeight - stuckTop() - cnt - 12;
    var avW = reader.clientWidth - (innerWidth < 600 ? 12 : 40);
    spread = mode === 'book' && wide();
    var per = spread ? Math.floor(avW / 2) : avW;
    var H = Math.max(320, Math.floor(avH)), W = Math.round(H * 3 / 4);       // portrait 3:4, like a manga page
    if (W > per) { W = per; H = Math.round(W * 4 / 3); }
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
    var no = document.createElement('span'); no.className = 'pg-no ln-pgno'; no.setAttribute('aria-hidden', 'true');
    f.appendChild(no);
    f._t = t; f._in = inner;
    return f;
  }
  function over(f) { return f._t.scrollHeight > f._t.clientHeight + 1; }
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
  var fold = null;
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
      if (prevText && !p.gloss && fill(prevText) < 0.6) { f2 = prevText; f2.hidden = false; f2._join = true; }
      p.blocks.forEach(function (b) {
        var joining = f2 && f2._join; if (joining) f2._join = false;
        if (!f2) { f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', b.getAttribute('data-b')); pages.push(f2); }
        var c = b.cloneNode(true); if (joining && c.tagName !== 'HR') c.classList.add('ln-join');
        f2._in.appendChild(c);
        while (over(f2) && f2._in.children.length > 1 && c.tagName === 'P') {
          var sp = splitFit(f2, c);
          if (!sp) break;
          f2.hidden = true;
          f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', b.getAttribute('data-b')); f2.setAttribute('data-cont', '1'); pages.push(f2);
          c = sp; f2._in.appendChild(c);
        }
        if (over(f2) && f2._in.children.length > 1) {
          f2._in.removeChild(c); c.classList.remove('ln-join');
          var orphan = f2._in.lastElementChild;
          if (orphan && orphan.tagName === 'HR' && f2._in.children.length > 1) f2._in.removeChild(orphan); else orphan = null;
          f2.hidden = true;
          f2 = textFrame(p.gloss); f2.hidden = false; f2.setAttribute('data-first', orphan ? orphan.getAttribute('data-b') : b.getAttribute('data-b')); pages.push(f2);
          if (orphan) f2._in.appendChild(orphan);
          f2._in.appendChild(c);
        }
        if (over(f2)) f2._t.classList.add('ln-tall');
      });
      if (f2) f2.hidden = true;
      prevText = p.gloss ? null : f2;
    });
    pages.forEach(function (f, i) {
      f.setAttribute('aria-label', 'Page ' + (i + 1) + ' of ' + pages.length);
      var n = f.querySelector('.ln-pgno');
      if (n) { n.textContent = '\u2014 ' + i + ' \u2014'; n.classList.add(i % 2 === 1 ? 'is-left' : 'is-right'); }   // outer bottom corner
      f.hidden = true;
    });
    fold = document.createElement('div'); fold.className = 'book-fold ln-fold'; fold.setAttribute('aria-hidden', 'true'); fold.hidden = true;
    book.appendChild(fold);
    book.classList.remove('measuring'); book.hidden = was;
  }
  function pageOfBlock(b) {
    var k = 0;
    for (var i = 0; i < pages.length; i++) { var fb = parseInt(pages[i].getAttribute('data-first'), 10); if (fb < b || (fb === b && !pages[i].hasAttribute('data-cont'))) k = i; else if (fb > b) break; }
    return k;
  }
  var rlT;
  function relayout() {
    if (curl) curl.finish();
    if (mode === 'scroll') return;
    layout(); show(pageOfBlock(curBlock), true);
  }
  addEventListener('resize', function () {
    clearTimeout(rlT);
    rlT = setTimeout(function () {
      if (mode === 'book' && !wide()) { setMode('page', true); return; }
      if (mode === 'page' && wide()) { var w = null; try { w = localStorage.getItem('novelMode'); } catch (e) {} if (w === 'book') { setMode('book', true); return; } }
      relayout();
    }, 150);
  });

  /* ---------- 5. progress ---------- */
  function save() {
    try { localStorage.setItem('novelProgress', JSON.stringify({ file: file, block: curBlock, page: cur, frac: curBlock / Math.max(1, B - 1), t: Date.now() })); } catch (e) {}
  }
  function setBar(f) { if (barFill) barFill.style.width = (Math.min(Math.max(f, 0), 1) * 100) + '%'; }
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('novelProgress') || 'null'); } catch (e) {}

  /* ---------- 6. page by page / book ---------- */
  var blank = document.createElement('section'); blank.className = 'ln-frame ln-blank'; blank.hidden = true; blank.setAttribute('aria-hidden', 'true');
  function show(i, keepBlock) {
    if (!pages.length) return;
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (spread && i > 0 && i % 2 === 0) i--;               // spreads: [cover] [1|2] [3|4] ...
    cur = i;
    var vis = [cur]; if (spread && cur > 0 && cur + 1 < pages.length) vis.push(cur + 1);
    book.classList.toggle('spread', spread);
    pages.forEach(function (f, k) { f.hidden = vis.indexOf(k) < 0; f.style.visibility = ''; f.classList.remove('pg-left', 'pg-right'); });
    blank.hidden = !(spread && vis.length === 1);
    if (!blank.hidden) {
      if (cur === 0) { book.insertBefore(blank, pages[0]); blank.className = 'ln-frame ln-blank pg-left'; pages[0].classList.add('pg-right'); }
      else { book.insertBefore(blank, pages[cur].nextSibling); blank.className = 'ln-frame ln-blank pg-right'; pages[cur].classList.add('pg-left'); }
    }
    if (vis.length === 2) { pages[vis[0]].classList.add('pg-left'); pages[vis[1]].classList.add('pg-right'); }
    if (curl) requestAnimationFrame(curl.refresh);
    if (!keepBlock) curBlock = parseInt(pages[cur].getAttribute('data-first'), 10) || 0;
    var last = vis[vis.length - 1];
    count.innerHTML = (vis.length === 2 ? 'Pages ' + (cur + 1) + '\u2013' + (last + 1) : 'Page ' + (cur + 1)) + ' of ' + pages.length +
      (cur === 0 ? '<small>' + words.toLocaleString() + ' words \u00b7 ' + minutes(words) + '. Tap or click the right side, drag the page by its corner, use the arrow keys, or swipe.</small>' : '');
    setBar((last + 1) / pages.length);
    history.replaceState(null, '', '#p' + (cur + 1));
    save();
    requestAnimationFrame(placeFold);
  }
  // the fold between the two pages of an open book (same as the manga's book view)
  function placeFold() {
    if (!fold) return;
    var two = spread && mode === 'book' && pages[cur] && cur > 0 && pages[cur + 1] && !pages[cur + 1].hidden;
    fold.hidden = !two;
    if (!two) return;
    var a = pages[cur], br = book.getBoundingClientRect(), ar = a.getBoundingClientRect();
    var w = Math.round(2 * 0.16 * ar.width);
    fold.style.left = (ar.right - br.left - w / 2) + 'px';
    fold.style.top = (ar.top - br.top) + 'px';
    fold.style.width = w + 'px';
    fold.style.height = ar.height + 'px';
  }
  function target(d) {
    var n = spread ? (d > 0 ? (cur === 0 ? 1 : cur + 2) : (cur <= 1 ? 0 : cur - 2)) : cur + d;
    return n < 0 || n >= pages.length ? null : n;
  }
  function pair(c) { return c === 0 ? [-1, 0] : [c, c + 1 < pages.length ? c + 1 : -1]; }
  function el(k) { return k >= 0 ? pages[k] : blank; }
  function side(k, cls) { if (k >= 0) { pages[k].classList.remove('pg-left', 'pg-right'); pages[k].classList.add(cls); } return k >= 0 ? pages[k] : null; }
  setTimeout(function () { book.classList.add('ln-seen'); }, 1400);
  var curl = window.PageCurl ? PageCurl(book, {
    page: function () { return spread ? el(pair(cur)[1]) : pages[cur]; },
    spread: function () { return spread; },
    enabled: function () { return mode === 'page' || mode === 'book'; },
    can: function (d) { return target(d) !== null; },
    hard: function (d) { var n = target(d); return (d > 0 && cur === 0) || (d < 0 && n === 0) || (n !== null && n === pages.length - 1 && pages[n].classList.contains('ln-frame--back')); },
    faces: function (d) {
      if (fold) fold.hidden = true;
      var n = target(d);
      if (!spread) return d > 0 ? { front: pages[cur], back: null, under: pages[n], hide: [pages[cur]] }
                                : { front: pages[n], back: null, under: pages[cur], hide: [pages[cur]] };
      var c = pair(cur), np = pair(n);
      if (d > 0) return { front: el(c[1]), back: side(np[0], 'pg-left'), under: side(np[1], 'pg-right'), hide: [el(c[1])] };
      return { front: side(np[1], 'pg-right'), back: el(c[0]), under: c[1] >= 0 ? pages[c[1]] : null, leftUnder: side(np[0], 'pg-left'), hide: [el(c[0]), el(c[1])] };
    },
    commit: function (d) { var n = target(d); if (n !== null) show(n); }
  }) : null;
  function bringIntoView() {
    if (shellFs() || !pages[cur]) return;
    var r = book.getBoundingClientRect(), top = stuckTop() - (parseFloat(getComputedStyle(book).paddingTop) || 0);
    if (r.top < top - 1 || r.top > top + 40) scrollTo({ top: Math.max(0, scrollY + r.top - top) });
  }
  function go(d) {
    if (mode === 'scroll') return;
    if (curl) curl.finish();
    var n = target(d);
    if (n === null) return;
    bringIntoView();
    if (!(curl && curl.turn(d))) show(n);
  }
  book.addEventListener('click', function (e) {
    if (mode === 'scroll') return;
    var f = e.target.closest('.ln-frame'); if (!f) return;
    if (f.classList.contains('ln-frame--cover')) { go(1); return; }
    var r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (getSelection && String(getSelection()).length) return;
    if (spread) { if (f.classList.contains('pg-right') && x > 0.5) go(1); else if (f.classList.contains('pg-left') && x < 0.5) go(-1); return; }
    if (x > 0.5) go(1); else go(-1);
  });
  var sx = null, sy = 0;
  book.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', function (e) {
    if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (curl && curl.recent()) return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    if ((e.key === 'f' || e.key === 'F') && full) { e.preventDefault(); full.toggle(); return; }
    if (mode === 'scroll') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) { e.preventDefault(); go(-1); }
    if (e.key === 'Home') { e.preventDefault(); show(0); }
    if (e.key === 'End') { e.preventDefault(); show(pages.length - 1); }
  });

  /* ---------- 7. scroll ---------- */
  function scrollProgress() {
    if (mode !== 'scroll') return;
    var box = shellFs() ? reader : null;
    var r = src.getBoundingClientRect();
    var vh = box ? box.clientHeight : innerHeight, top = box ? box.getBoundingClientRect().top : 0;
    var done = box ? box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight) : Math.min(Math.max(-r.top / Math.max(1, r.height - innerHeight), 0), 1);
    setBar(done);
    var all = src.querySelectorAll('[data-b]'), b = 0;
    for (var i = 0; i < all.length; i++) { if (all[i].getBoundingClientRect().top - top < vh * 0.3) b = parseInt(all[i].getAttribute('data-b'), 10); else break; }
    if (b !== curBlock) { curBlock = b; save(); }
  }
  addEventListener('scroll', scrollProgress, { passive: true });
  reader.addEventListener('scroll', scrollProgress, { passive: true });
  function scrollToBlock(b) {
    var t = src.querySelector('[data-b="' + b + '"]'); if (!t || b === 0) return;
    if (shellFs()) reader.scrollTop += t.getBoundingClientRect().top - reader.getBoundingClientRect().top - 16;
    else scrollTo(0, t.getBoundingClientRect().top + scrollY - stuckTop() - 16);
  }

  /* ---------- 8. modes (Page by page / Scroll / Book), remembered on this device ---------- */
  function setMode(m, noSave) {
    if (curl) curl.finish();
    if (m === 'book' && !wide()) m = 'page';
    var from = mode;
    mode = m; reader.setAttribute('data-mode', m);
    modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lnMode === m)); });
    if (!noSave && !document.documentElement.classList.contains('phone')) { try { localStorage.setItem('novelMode', m); } catch (e) {} }
    if (m === 'scroll') {
      book.hidden = true; count.hidden = true; src.hidden = false;
      requestAnimationFrame(function () { scrollToBlock(curBlock); scrollProgress(); });
    } else {
      src.hidden = true; book.hidden = false; count.hidden = false;
      layout(); show(pageOfBlock(curBlock), true);
      if (from === 'scroll') { if (shellFs()) reader.scrollTop = 0; else bringIntoView(); }
    }
  }
  modeBtns.forEach(function (b) { b.onclick = function () { setMode(b.dataset.lnMode); }; });
  var PHONE = document.documentElement.classList.contains('phone');

  /* ---------- 9. full screen: the toolbar and the book fill the screen (same as the manga) ---------- */
  var shell = document.createElement('div');
  shell.className = 'reader-shell ln-shell';
  readerBar.parentNode.insertBefore(shell, readerBar);
  shell.appendChild(readerBar); shell.appendChild(reader);
  var full = window.ReaderFS ? ReaderFS(shell, {
    bar: readerBar, start: readerBar.querySelector('.wrap'), end: readerBar.querySelector('.reader-tools'), home: 'novel.html',
    onChange: function (on) {
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.innerHTML = on ? '\u2715<span class="lbl"> Exit full screen</span>' : '\u26f6<span class="lbl"> Full screen</span>';
      setTimeout(function () { if (mode !== 'scroll') relayout(); else scrollToBlock(curBlock); }, 80);
    }
  }) : null;
  if (full) { fsBtn.hidden = false; fsBtn.onclick = function () { full.toggle(); }; } else fsBtn.hidden = true;

  /* ---------- 10. start ---------- */
  var hb = /#b(\d+)/.exec(location.hash), hp = /#p(\d+)/.exec(location.hash), resumed = false;
  if (hb) curBlock = parseInt(hb[1], 10);
  else if (saved && saved.file === file && typeof saved.block === 'number' && saved.block > 0 && saved.block < B - 1) { curBlock = saved.block; resumed = true; }
  var m0 = 'page'; try { m0 = localStorage.getItem('novelMode') || 'page'; } catch (e) {}
  // v27.4: the phone version always reads as one continuous scroll (no page view; css/phone.css joins the pages)
  if (document.documentElement.classList.contains('phone')) m0 = 'scroll';
  setMode(m0 === 'scroll' ? 'scroll' : m0 === 'book' ? 'book' : 'page', true);
  if (hp && !hb && mode !== 'scroll') show(parseInt(hp[1], 10) - 1);
  if (resumed && toast) {
    toast.innerHTML = '<span>Welcome back! You were ' + (mode === 'scroll' ? 'here last time' : 'on page ' + (cur + 1)) + '.</span><button type="button" id="restart">Start over</button>';
    toast.hidden = false;
    document.getElementById('restart').onclick = function () { curBlock = 0; toast.hidden = true; if (mode === 'scroll') (shellFs() ? reader : window).scrollTo(0, 0); else show(0); };
    setTimeout(function () { toast.hidden = true; }, 8000);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mode !== 'scroll') relayout(); });
  addEventListener('load', function () { if (mode !== 'scroll') relayout(); });
})();
