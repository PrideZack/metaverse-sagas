(function () {
  var params = new URLSearchParams(location.search);
  var B = document.body.dataset;
  if (B.menu && document.documentElement.classList.contains('mg-menu')) return;   // read.html with no chapter chosen: the chapter menu shows instead
  var SOURCE = window[B.source || 'MANGA'] || [];
  var BASE = B.page || 'read.html';
  var LABEL = B.label || 'Chapter';
  var KEY = (B.source || 'MANGA').toLowerCase() + 'Progress';
  var P = window.PREFS || { direction: 'ltr', readerMode: 'page', saveProgress: true };
  var RTL = P.direction === 'rtl';
  var ready = SOURCE.filter(function (c) { return c.pages.length > 0; });
  var chapter = ready.find(function (c) { return c.number === parseInt(params.get('ch'), 10); }) || ready[0];

  var $ = function (id) { return document.getElementById(id); };
  var select = $('chapter-select'), prevCh = $('prev-ch'), nextCh = $('next-ch');
  var pageView = $('page-view'), scrollView = $('scroll-view'), end = $('reader-end');
  var img = $('page-img'), count = $('page-count');
  var bar = $('read-progress'), barFill = bar ? bar.querySelector('span') : null;
  var reader = $('reader'), fsBtn = $('fs-btn'), toast = $('toast');
  var modeButtons = document.querySelectorAll('[data-mode]');

  if (!chapter) {
    document.querySelector('.reader-bar').hidden = true;
    end.hidden = false;
    end.innerHTML = '<p class="empty">The first ' + LABEL.toLowerCase() + ' is coming soon. Check back shortly.</p>';
    return;
  }

  // Chapter controls
  ready.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.number;
    o.textContent = LABEL + ' ' + c.number + ': ' + c.title;
    o.selected = c === chapter;
    select.appendChild(o);
  });
  var ci = ready.indexOf(chapter);
  var after = ready[ci + 1];
  function goChapter(c) { location.href = BASE + '?ch=' + c.number; }
  prevCh.disabled = ci === 0;
  nextCh.disabled = !after;
  prevCh.onclick = function () { if (ci > 0) goChapter(ready[ci - 1]); };
  nextCh.onclick = function () { if (after) goChapter(after); };
  select.onchange = function () { location.href = BASE + '?ch=' + select.value; };
  document.title = LABEL + ' ' + chapter.number + ': ' + chapter.title + ' | The MetaVerse Sagas';

  // End of chapter: a manga-style "to be continued"
  var tbc = '<p class="tsuzuku" aria-hidden="true">つづく</p><p class="tbc-en">To be continued</p>';
  end.innerHTML = after
    ? tbc + '<a class="btn btn-primary" href="' + BASE + '?ch=' + after.number + '">Read ' + LABEL.toLowerCase() + ' ' + after.number + '</a>'
    : tbc + '<p>You’re all caught up. The next ' + LABEL.toLowerCase() + ' is on its way.</p><div class="actions" style="justify-content:center">' +
      (BASE === 'read.html' ? '<a class="btn btn-primary" href="shenanigans.html">Read Shenanigans</a>' : '<a class="btn btn-primary" href="read.html">Read the manga</a>') +
      '<a class="btn" href="index.html">Back to home</a></div>';

  var total = chapter.pages.length;
  // v18: tell the members code (js/members.js) which chapter is open and which page is showing,
  // so it can put likes and comments under the page and at the end of the chapter.
  window.READER = { source: (B.source || 'MANGA').toLowerCase(), chapter: chapter.number, title: chapter.title,
                    label: LABEL, base: BASE, total: total, state: { pages: [], atEnd: false, mode: '' } };
  function announce(pages) {
    READER.state = { pages: pages, atEnd: atEnd, mode: mode };
    try { document.dispatchEvent(new CustomEvent('mvs:page', { detail: READER.state })); } catch (e) {}
  }
  function alt(n) { return LABEL + ' ' + chapter.number + ', page ' + (n + 1) + ' of ' + total; }
  if (bar) bar.style.setProperty('--n', total);
  function setBar(fraction) { if (barFill) barFill.style.width = (Math.min(Math.max(fraction, 0), 1) * 100) + '%'; }

  // Remember where this visitor got to (this device only)
  function save(p) {
    if (!P.saveProgress) return;
    try { localStorage.setItem(KEY, JSON.stringify({ ch: chapter.number, p: p, t: Date.now() })); } catch (e) {}
  }
  var saved = null;
  if (P.saveProgress) { try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} }

  // Scroll mode
  var built = false;
  function buildScroll() {
    if (built) return; built = true;
    scrollView.textContent = '';
    chapter.pages.forEach(function (src, n) {
      var im = document.createElement('img');
      im.src = src; im.alt = alt(n); im.loading = 'eager'; im.decoding = 'async'; im.draggable = false;
      im.style.aspectRatio = '687 / 1024';
      im.addEventListener('load', function () { im.style.aspectRatio = ''; }, { once: true });
      var wrap = document.createElement('div'); wrap.className = 'pg-wrap';   // v26: the printed page number sits on the page
      wrap.appendChild(im);
      if (n > 0) { var no = pageNo(n); no.classList.add(outerLeft(n) ? 'is-left' : 'is-right'); wrap.appendChild(no); }
      else { wrap.classList.add('is-cover'); if (RTL) wrap.classList.add('spine-right'); }   // v26 (30 Dec): hard cover
      scrollView.appendChild(wrap);
    });
  }
  function scrollProgress() {
    if (mode !== 'scroll') return;
    var r = scrollView.getBoundingClientRect();
    var done = r.height > innerHeight ? -r.top / (r.height - innerHeight) : (r.top < innerHeight ? 1 : 0);
    setBar(done);
  }
  addEventListener('scroll', scrollProgress, { passive: true });

  // v26 (29 Dec): a printed page number in the outer bottom corner of every page (the cover has none: page 1 is
  // the first page after it, like the printed manga), and in book view a soft fold shadow where the two pages meet.
  // Odd pages sit on the left of a spread and even pages on the right (mirrored for right-to-left reading).
  function outerLeft(i) { return (i % 2 === 1) !== RTL; }
  function pageNo(i) { var s = document.createElement('span'); s.className = 'pg-no'; s.setAttribute('aria-hidden', 'true'); s.textContent = '\u2014 ' + i + ' \u2014'; return s; }
  var deco = null;
  function decorate() {
    var st = $('stage'); if (!st) return;
    if (!deco) {
      deco = { fold: document.createElement('div'), a: pageNo(0), b: pageNo(0), hc: document.createElement('div') };
      deco.fold.className = 'book-fold'; deco.fold.setAttribute('aria-hidden', 'true');
      deco.hc.className = 'hc-overlay'; deco.hc.setAttribute('aria-hidden', 'true');   // v26 (30 Dec): the hard cover's spine and hinge groove
      [deco.fold, deco.a, deco.b, deco.hc].forEach(function (e) { e.classList.add('pg-deco'); e.hidden = true; st.appendChild(e); });
    }
    deco.fold.hidden = deco.a.hidden = deco.b.hidden = deco.hc.hidden = true;
    img.classList.toggle('is-cover', !atEnd && mode !== 'scroll' && page === 0);
    if (atEnd || mode === 'scroll' || pageView.hidden || img.hidden) return;
    var sr = st.getBoundingClientRect();
    function box(el) { var r = el.getBoundingClientRect(); return { l: r.left - sr.left, t: r.top - sr.top, w: r.width, h: r.height }; }
    if (page === 0 && img.naturalWidth) {                  // the cover (page 0) is a hard cover: spine on the binding side
      var cb = box(img);
      deco.hc.style.left = cb.l + 'px'; deco.hc.style.top = cb.t + 'px'; deco.hc.style.width = cb.w + 'px'; deco.hc.style.height = cb.h + 'px';
      deco.hc.classList.toggle('spine-right', RTL);
      deco.hc.hidden = false;
    }
    function place(lab, el, i) {
      if (!el || el.hidden || el.style.visibility === 'hidden' || i < 1 || !el.naturalWidth) return;
      var r = box(el), left = isBook() ? el === leftImg() : outerLeft(i);
      lab.textContent = '\u2014 ' + i + ' \u2014';
      lab.classList.toggle('is-left', left); lab.classList.toggle('is-right', !left);
      lab.style.top = (r.t + r.h) + 'px';
      lab.style.left = left ? r.l + 'px' : 'auto';
      lab.style.right = left ? 'auto' : (sr.width - r.l - r.w) + 'px';
      lab.hidden = false;
    }
    function leftImg() { return RTL ? img : img2; }
    if (isBook()) {
      var pr = pair(spreadStart(page));
      place(deco.a, img2, pr[0]); place(deco.b, img, pr[1]);
      if (pr[0] >= 0 && pr[1] >= 0 && img2 && img.naturalWidth && img2.naturalWidth) {
        var L = box(leftImg()), R = box(RTL ? img2 : img);
        var x = (L.l + L.w + R.l) / 2, w = Math.min(L.w, R.w) * 0.16;
        deco.fold.style.left = (x - w) + 'px'; deco.fold.style.width = (2 * w) + 'px';
        deco.fold.style.top = Math.max(L.t, R.t) + 'px'; deco.fold.style.height = Math.min(L.h, R.h) + 'px';
        deco.fold.hidden = false;
      }
    } else place(deco.a, img, page);
  }
  function redecorate() { requestAnimationFrame(decorate); }
  addEventListener('resize', redecorate);
  if (window.ResizeObserver) new ResizeObserver(redecorate).observe(document.getElementById('stage'));

  // Page mode
  var startParam = parseInt(params.get('p'), 10);
  var resumed = false;
  if (!startParam && saved && !saved.done && saved.ch === chapter.number && saved.p > 1 && saved.p <= total) {
    startParam = saved.p; resumed = true;
  }
  var page = Math.min(Math.max((startParam || 1) - 1, 0), total - 1);
  var atEnd = false;
  // Book view (v15.5, manga on computers): two pages side by side like an open book. [cover] [1|2] [3|4] ...
  var BOOK = !!B.book;
  var img2 = null;
  function wide() { return innerWidth >= 1000; }
  function isBook() { return mode === 'book'; }
  function spreadStart(i) { return i <= 0 ? 0 : (i % 2 ? i : i - 1); }
  function pair(lo) { return lo === 0 ? [-1, 0] : [lo, lo + 1 < total ? lo + 1 : -1]; }   // [left-hand index, right-hand index] (LTR)
  function slot(el, i, other) {
    if (i >= 0) { if (el.getAttribute('src') !== chapter.pages[i]) el.src = chapter.pages[i]; el.alt = alt(i); el.style.visibility = ''; }
    else { el.src = chapter.pages[other >= 0 ? other : 0]; el.alt = ''; el.style.visibility = 'hidden'; }
  }
  function pageImg(i) { var im = new Image(); im.src = chapter.pages[i]; im.alt = ''; return im; }
  // where a turn goes: the new page (or first page of the new spread), or null when there is none
  function target(d) {
    if (atEnd) return null;
    if (isBook()) {
      var lo = spreadStart(page);
      if (d > 0) { var n = lo === 0 ? 1 : lo + 2; return n <= total - 1 ? n : null; }
      return lo === 0 ? null : (lo === 1 ? 0 : lo - 2);
    }
    var m = page + d; return m >= 0 && m < total ? m : null;
  }
  function show() {
    if (zoom) zoom.reset(false);
    if (atEnd) {
      img.hidden = true; if (img2) img2.hidden = true;
      count.innerHTML = 'End of ' + LABEL.toLowerCase() + ' ' + chapter.number;
      end.hidden = false;
      setBar(1);
      if (P.saveProgress) { try { localStorage.setItem(KEY, JSON.stringify({ ch: chapter.number, p: total, done: true, t: Date.now() })); } catch (e) {} }
      announce([]);
    } else {
      img.hidden = false; end.hidden = true;
      var last = page;
      if (isBook()) {
        page = spreadStart(page);
        var pr = pair(page);
        if (!img2) { img2 = document.createElement('img'); img2.className = 'page-img2'; img2.draggable = false; img.parentNode.insertBefore(img2, img); img2.addEventListener('load', redecorate); }
        img2.hidden = false;
        slot(img2, pr[0], pr[1]); slot(img, pr[1], pr[0]);
        last = pr[1] >= 0 ? pr[1] : pr[0];
        var a = pr[0] >= 0 ? pr[0] : pr[1];
        count.innerHTML = (a === last ? 'Page ' + (a + 1) : 'Pages ' + (a + 1) + '–' + (last + 1)) + ' of ' + total;
      } else {
        if (img2) img2.hidden = true;
        if (img.getAttribute('src') !== chapter.pages[page]) img.src = chapter.pages[page];
        img.alt = alt(page); img.style.visibility = '';
        count.innerHTML = 'Page ' + (page + 1) + ' of ' + total +
          (page === 0 ? '<small>Tap or click the ' + (RTL ? 'left' : 'right') + ' side, drag the page by its corner, use the arrow keys, or swipe. Pinch or double-tap to zoom in.</small>' : '');
      }
      $('stage').classList.toggle('book', isBook());
      fitStage();
      $('stage').classList.toggle('rtl', RTL);
      [1, 2, 3, 4].forEach(function (d) { if (chapter.pages[last + d] && window.__fetchPage) { window.__fetchPage(last + d); } }); // get the next pages ready
      if (page > 0 && window.__fetchPage) window.__fetchPage(page - 1);
      var u = new URL(location.href); u.searchParams.set('p', page + 1); history.replaceState(null, '', u);
      setBar((last + 1) / total);
      save(last + 1);
      announce(isBook() ? pair(page).filter(function (i) { return i >= 0; }) : [page]);
    }
    if (curl) requestAnimationFrame(curl.refresh);
    redecorate();
  }
  function step(d) {
    if (curl) curl.finish();                              // a page still turning lands first
    bringIntoView();
    var n = target(d);
    if (n === null) {
      if (d > 0 && !atEnd) { if (curl) curl.finish(); atEnd = true; show(); }
      else if (d < 0 && atEnd) { atEnd = false; show(); }
      return;
    }
    if (!(curl && curl.turn(d))) { page = n; show(); }
    if (zoom) zoom.refresh();
  }
  function next() { step(1); }
  function prev() { step(-1); }
  // Right side turns forward (left to right), or the left side does (right to left, set in Settings)
  $('zone-next').onclick = RTL ? prev : next;
  $('zone-prev').onclick = RTL ? next : prev;
  if (RTL) { $('zone-next').setAttribute('aria-label', 'Previous page'); $('zone-prev').setAttribute('aria-label', 'Next page'); }

  var x0 = null, y0 = null;
  $('stage').addEventListener('touchstart', function (e) {
    if (e.touches.length > 1) { x0 = null; return; }   // two fingers = zooming, not swiping
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  $('stage').addEventListener('touchend', function (e) {
    if (x0 === null) return;
    if (e.touches.length || (zoom && zoom.busy())) { x0 = null; return; }   // zoomed in: the swipe moves around the page
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (curl && curl.recent()) return;                    // the page was dragged, not swiped
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { ((dx < 0) !== RTL) ? next() : prev(); }
  });

  // Pinch / double-tap zoom (js/zoom.js), page-by-page mode only
  var mode;
  var zoom = window.Zoomer ? Zoomer($('stage'), {
    content: function () { return img.hidden ? null : img; },
    enabled: function () { return mode === 'page' && !atEnd; }
  }) : null;

  // Page turn (js/flip.js): the page curls like paper; grab it by its corner or outer edge and drag
  // size the page(s) so they fit on screen with the page number below (pages can only be turned by hand
  // when they are fully on screen)
  function fitStage() {
    var st = $('stage');
    var sh = document.querySelector('.reader-shell');
    if (!st || pageView.hidden) return;
    var cnt = count.offsetHeight || 24;
    if (sh && sh.classList.contains('fs-active')) {          // full screen: fit the reader area below the toolbar
      var cs = getComputedStyle(count), used = cnt + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      var room = pageView.getBoundingClientRect().height || reader.clientHeight;
      st.style.setProperty('--fit-fs', Math.max(240, Math.floor(room - used - 14)) + 'px');
      return;
    }
    st.style.setProperty('--fit-h', Math.max(260, Math.floor(innerHeight - stuckTop() - cnt - 22)) + 'px');
  }
  // where the top of the page sits once the toolbar has stuck to the top of the window
  function stuckTop() {
    var bar = document.querySelector('.reader-bar'), st = $('stage');
    var t = bar ? (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight : 0;
    return t + (parseFloat(getComputedStyle(st).marginTop) || 0);
  }
  // bring the whole page into view (pages turn with the animation only when they are fully on screen)
  function bringIntoView() {
    var sh = document.querySelector('.reader-shell'), st = $('stage');
    if (!st || (sh && sh.classList.contains('fs-active'))) return;
    var r = (img.hidden ? st : img).getBoundingClientRect(), top = stuckTop();
    if (r.top < top - 1 || r.bottom > innerHeight - 4) window.scrollTo({ top: Math.max(0, scrollY + r.top - top) });
  }
  addEventListener('resize', fitStage);
  img.addEventListener('load', function () { if (curl) curl.refresh(); redecorate(); });
  var curl = window.PageCurl ? PageCurl($('stage'), {
    page: function () { return img.hidden ? null : img; },
    spread: isBook,
    rtl: function () { return RTL; },
    enabled: function () { return (mode === 'page' || mode === 'book') && !atEnd && !(zoom && zoom.busy()); },
    can: function (d) { return target(d) !== null; },
    hard: function (d) {
      if (isBook()) { var lo = spreadStart(page); return (d > 0 && lo === 0) || (d < 0 && lo === 1); }
      return (d > 0 && page === 0) || (d < 0 && page === 1);
    },
    faces: function (d) {
      if (deco) deco.hc.hidden = true;                    // the cover's spine overlay steps aside while a page turns
      var n = target(d);
      if (!isBook()) return d > 0 ? { front: img, back: null, under: pageImg(n), hide: [img] }
                                  : { front: pageImg(n), back: null, under: img, hide: [img] };
      var cur = pair(spreadStart(page)), nx = pair(n);
      if (d > 0) return { front: img, back: pageImg(nx[0]), under: nx[1] >= 0 ? pageImg(nx[1]) : null, hide: [img] };
      return { front: pageImg(nx[1]), back: img2, under: cur[1] >= 0 ? img : null, leftUnder: nx[0] >= 0 ? pageImg(nx[0]) : null, hide: [img, img2] };
    },
    commit: function (d) { var n = target(d); if (n !== null) { page = n; show(); } }
  }) : null;

  // Get pages ready before reading (v11.1): starting at the page the visitor is on, at least half of the
  // chapter is downloaded and decoded before the reader appears, so pages never pop in late.
  // The rest keep loading in the background. A "Start now" button appears if the connection is slow.
  var cache = {};
  window.__fetchPage = function (i) { return fetchPage(i); };
  function fetchPage(i) {
    if (cache[i]) return cache[i];
    var im = new Image(); im.decoding = 'async'; im.src = chapter.pages[i];
    cache[i] = (im.decode ? im.decode() : new Promise(function (res, rej) { im.onload = res; im.onerror = rej; }))
      .then(function () { return im; }, function () { return im; });
    return cache[i];
  }
  var order = [];
  for (var k = page; k < total; k++) order.push(k);
  for (var k2 = page - 1; k2 >= 0; k2--) order.push(k2);
  var need = Math.min(total, Math.ceil(total * 0.5) + 1);
  var gate = document.createElement('div');
  gate.className = 'page-gate';
  gate.innerHTML = '<p class="gate-title">Getting the pages ready…</p><div class="gate-bar"><span></span></div>' +
    '<p class="gate-n" aria-live="polite">0 of ' + need + '</p><button type="button" class="btn gate-skip" hidden>Start now</button>';
  reader.insertBefore(gate, reader.firstChild);
  document.documentElement.classList.add('pages-loading');
  var doneCount = 0, opened = false, next4 = 0;
  function openReader() {
    if (opened) return; opened = true;
    gate.remove(); document.documentElement.classList.remove('pages-loading');
    fitStage(); redecorate();
    if (curl) requestAnimationFrame(curl.refresh);
    if (zoom) zoom.refresh();
    if (mode === 'scroll' && page > 0) requestAnimationFrame(function () { scrollToPage(page); }); // v15 fix: ?p= in scroll mode
  }
  function pump() {
    while (next4 < order.length && next4 - doneCount < 4) {
      (function (i) {
        fetchPage(i).then(function () {
          doneCount++;
          if (!opened) {
            gate.querySelector('.gate-bar span').style.width = Math.min(doneCount / need, 1) * 100 + '%';
            gate.querySelector('.gate-n').textContent = Math.min(doneCount, need) + ' of ' + need;
            if (doneCount >= need) openReader();
          }
          pump();
        });
      })(order[next4++]);
    }
  }
  pump();
  setTimeout(function () { var b = gate.querySelector('.gate-skip'); if (b && !opened) { b.hidden = false; b.onclick = openReader; } }, 5000);

  // Mode switching (remembered on this device)
  // The page that fills most of the screen right now (scroll mode). In full screen the reader scrolls inside itself.
  function mostVisible() {
    var ims = scrollView.querySelectorAll('img'), best = -1, bestH = 0;
    var box = shellFs() ? reader.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    for (var i = 0; i < ims.length; i++) {
      var r = ims[i].getBoundingClientRect();
      var h = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top);
      if (h > bestH) { bestH = h; best = i; }
    }
    return best;
  }
  function shellFs() { var s = document.querySelector('.reader-shell'); return !!(s && s.classList.contains('fs-active')); }
  function setMode(m, noSave) {
    if (curl) curl.finish();                              // a page still turning lands first
    var from = mode;
    if (from === 'scroll' && m !== 'scroll') {
      var v = mostVisible();
      if (v >= 0) {
        var sv = scrollView.getBoundingClientRect(), endR = end.getBoundingClientRect();
        var box = shellFs() ? reader.getBoundingClientRect() : { top: 0, bottom: innerHeight };
        var endVis = !end.hidden && (Math.min(endR.bottom, box.bottom) - Math.max(endR.top, box.top)) > (box.bottom - box.top) * 0.5;
        atEnd = endVis; page = v;
      }
    }
    if (m === 'book' && !(BOOK && wide())) m = 'page';
    mode = m;
    // Leaving scroll mode unloads the long strip of pages completely (it is built fresh next time), so the two
    // ways of reading never get in each other's way.
    if (from === 'scroll' && m !== 'scroll') { scrollView.textContent = ''; built = false; }
    if (!noSave) { try { localStorage.setItem('readerMode', m); } catch (e) {} }
    modeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    pageView.hidden = m === 'scroll';
    scrollView.hidden = m !== 'scroll';
    if (m === 'scroll') {
      buildScroll(); end.hidden = false;
      announce([]);
      if (from && from !== 'scroll') {
        var target = atEnd ? end : scrollView.querySelectorAll('img')[page];
        if (target) requestAnimationFrame(function () { target.scrollIntoView({ block: 'start' }); scrollProgress(); });
      }
      scrollProgress();
    } else {
      show();
      if (from === 'scroll') {                            // back to the top of the reader, with the page in view
        if (shellFs()) reader.scrollTop = 0;
        else { var rt = $('stage').getBoundingClientRect().top + scrollY - stuckTop(); scrollTo(0, Math.max(0, rt)); }
        fitStage(); if (curl) requestAnimationFrame(curl.refresh);
      }
    }
    if (zoom) zoom.refresh();
  }
  modeButtons.forEach(function (b) { b.onclick = function () { setMode(b.dataset.mode); }; });
  var savedMode = null; try { savedMode = localStorage.getItem('readerMode'); } catch (e) {}
  var want = savedMode || P.readerMode;
  setMode(want === 'scroll' ? 'scroll' : want === 'book' ? 'book' : 'page', true);
  // Book view only fits on wide screens: fall back to page by page when the window gets narrow, and back again
  addEventListener('resize', function () {
    if (mode === 'book' && !wide()) setMode('page', true);
    else if (mode === 'page' && BOOK && wide()) { var w = null; try { w = localStorage.getItem('readerMode'); } catch (e) {} if (w === 'book') setMode('book', true); }
  });

  // "Picked up where you left off" note, with a way to start over
  function showToast(html, ms) {
    if (!toast) return;
    toast.innerHTML = html; toast.hidden = false;
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.hidden = true; }, ms || 6000);
  }
  // v15 fix: a link like read.html?p=55 (or a saved place) also works in scroll mode
  function scrollToPage(n) {
    var t = scrollView.querySelectorAll('img')[n]; if (!t) return;
    var bar = document.querySelector('.reader-bar');
    var off = bar ? bar.getBoundingClientRect().height : 0;
    scrollTo(0, t.getBoundingClientRect().top + scrollY - off - 8); scrollProgress();
  }
  if (resumed && mode === 'page') {
    showToast('<span>Welcome back! You were on page ' + (page + 1) + '.</span><button type="button" id="restart">Start over</button>', 8000);
    $('restart').onclick = function () { page = 0; atEnd = false; show(); toast.hidden = true; };
  } else if (resumed && mode === 'scroll') {
    showToast('<span>Welcome back! You were on page ' + (page + 1) + '.</span><button type="button" id="restart">Start over</button>', 8000);
    $('restart').onclick = function () { scrollTo(0, 0); toast.hidden = true; };
  }

  // Full screen (v11): the toolbar and the page fill the screen, with a Back button and (on phones) "Hide controls".
  // Works on every browser: real full screen where allowed, a full-window view elsewhere (iPhone).
  var readerBar = document.querySelector('.reader-bar');
  var shell = document.createElement('div');
  shell.className = 'reader-shell';
  readerBar.parentNode.insertBefore(shell, readerBar);
  shell.appendChild(readerBar); shell.appendChild(reader);
  var full = window.ReaderFS ? ReaderFS(shell, {
    bar: readerBar, start: readerBar.querySelector('.wrap'), end: readerBar.querySelector('.reader-tools'), home: B.menu ? BASE : '',
    onChange: function (on) {
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.innerHTML = on ? '✕<span class="lbl"> Exit full screen</span>' : '⛶<span class="lbl"> Full screen</span>';
      if (zoom) zoom.reset(false);
      if (mode === 'scroll') scrollProgress();
      setTimeout(fitStage, 60);
      if (curl) setTimeout(curl.refresh, 120);
    }
  }) : null;
  function toggleFs() { if (full) full.toggle(); }
  if (fsBtn && full) { fsBtn.hidden = false; fsBtn.onclick = toggleFs; }
  var oldExit = $('fs-exit'); if (oldExit) oldExit.remove();
  reader.addEventListener('scroll', scrollProgress, { passive: true });

  document.addEventListener('keydown', function (e) {
    if (/SELECT|INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === 'f' || e.key === 'F') && fsBtn && !fsBtn.hidden) { e.preventDefault(); toggleFs(); return; }
    if (mode !== 'page' && mode !== 'book') return;
    if (zoom && (e.key === '+' || e.key === '=')) { e.preventDefault(); zoom.zoomIn(); return; }
    if (zoom && (e.key === '-' || e.key === '_')) { e.preventDefault(); zoom.zoomOut(); return; }
    if (zoom && e.key === '0') { e.preventDefault(); zoom.reset(true); return; }
    if (e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next(); }
    if (e.key === 'PageUp') { e.preventDefault(); prev(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); RTL ? prev() : next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); RTL ? next() : prev(); }
    if (e.key === 'Home') { e.preventDefault(); atEnd = false; page = 0; show(); }
    if (e.key === 'End') { e.preventDefault(); atEnd = false; page = total - 1; show(); }
  });

  // Light deterrent against casual saving. It can't stop screenshots.
  reader.addEventListener('contextmenu', function (e) {
    if (e.target.tagName === 'IMG') e.preventDefault();
  });
})();
