/* The MetaVerse Sagas: shared interface (menu, settings, galleries, book reader, character slider) */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var reduced = function () { return document.documentElement.getAttribute('data-motion') === 'reduce'; };
  // a picture's address (the standalone preview keeps its pictures inside the page; img/ pictures are handled by prefs.js)
  var A = function (p) { return (!/^img\//.test(p) && window.__ASSET && window.__ASSET[p]) || p; };
  var ICON = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15l8-8 8 8"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h9l5 5v15H6z M15 2v5h5 M9 12h8 M9 16h8"/></svg>'
  };

  /* ---------- Menu: a drop-down on tablets, a drawer that slides in from the left on phones (v11) ---------- */
  var menuBtn = $('.menu-btn'), nav = $('#site-nav');
  var isPhone = function () { return matchMedia('(max-width: 760px)').matches; };
  if (menuBtn && nav) {
    // Drawer header (phones only, see "v11" in style.css) and the dimmed backdrop behind it
    var dHead = document.createElement('div');
    dHead.className = 'drawer-head';
    dHead.innerHTML = '<span class="brand-mark" aria-hidden="true">M</span><span class="drawer-title">The MetaVerse Sagas<small lang="ja">メタバース・サーガ</small></span>' +
      '<button type="button" class="icon-btn drawer-close" aria-label="Close menu">' + ICON.close + '</button>';
    nav.insertBefore(dHead, nav.firstChild);
    var dFoot = document.createElement('div');
    dFoot.className = 'drawer-foot';
    dFoot.innerHTML = '<button type="button" class="btn drawer-settings">Settings</button>';
    nav.appendChild(dFoot);
    var scrim = document.createElement('div');
    scrim.className = 'nav-scrim'; scrim.hidden = true;
    document.body.appendChild(scrim);
    var setMenu = function (open) {
      nav.toggleAttribute('data-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      scrim.hidden = !open;
      document.documentElement.classList.toggle('menu-open', open && isPhone());
      if (open && isPhone()) { var f = nav.querySelector('a[aria-current="page"]') || nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
    };
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    $('.drawer-close', nav).addEventListener('click', function () { setMenu(false); menuBtn.focus(); });
    $('.drawer-settings', nav).addEventListener('click', function () { setMenu(false); var s = $('.settings-btn'); if (s) s.click(); });
    scrim.addEventListener('click', function () { setMenu(false); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', function (e) {
      if (menuBtn.getAttribute('aria-expanded') === 'true' && !e.target.closest('.site-header')) setMenu(false);
    });
    addEventListener('resize', function () { if (!isPhone()) document.documentElement.classList.remove('menu-open'); });
    // Swipe: from the left edge of the screen to open, to the left on the drawer to close
    var sx = null, sy = null, fromEdge = false;
    document.addEventListener('touchstart', function (e) {
      if (!isPhone() || e.touches.length > 1 || document.documentElement.classList.contains('fs-reading')) { sx = null; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; fromEdge = sx < 22;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, open = nav.hasAttribute('data-open');
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (!open && fromEdge && dx > 0) setMenu(true);
        if (open && dx < 0) setMenu(false);
      }
      sx = null;
    });
  }

  /* ---------- Phones: the header slides away while scrolling down and comes back when scrolling up ---------- */
  (function () {
    var header = $('.site-header'); if (!header) return;
    var lastY = scrollY, ticking = false, root = document.documentElement;
    function setVis(v) {
      header.classList.toggle('is-away', !v);
      root.style.setProperty('--hdr-vis', v && isPhone() ? header.offsetHeight + 'px' : '0px');
    }
    setVis(true);
    addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = scrollY;
        if (!isPhone() || root.classList.contains('menu-open')) { setVis(true); }
        else if (Math.abs(y - lastY) > 8) setVis(!(y > lastY && y > 140));
        if (y < 60) setVis(true);
        lastY = y; ticking = false;
      });
    }, { passive: true });
    addEventListener('resize', function () { setVis(!header.classList.contains('is-away')); });
  })();

  /* ---------- Full screen for the readers (v11) ----------
     ReaderFS(shell, { bar, start, end, onChange }) puts "shell" (a reader and its toolbar) on the whole screen.
     Uses real full screen where the browser allows it, and a full-window view where it doesn't (iPhone).
     Adds a Back button (leave the reader) and, on phones, "Hide controls": once hidden, the toolbar stays
     hidden until full screen is closed (a small ✕ in the corner closes it). */
  window.ReaderFS = function (shell, o) {
    var root = document.documentElement, on = false;
    var native = !!(root.requestFullscreen && document.fullscreenEnabled);
    var EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6c2 0 3.7.6 5 1.4M22 12s-3.5 6-10 6c-2 0-3.7-.6-5-1.4"/><path d="M3 21L21 3"/><path d="M9.5 14.5a3.5 3.5 0 0 1 5-5"/></svg>';
    var back = document.createElement('button');
    back.type = 'button'; back.className = 'fs-back'; back.setAttribute('aria-label', 'Back: close the reader');
    back.innerHTML = ICON.left + '<span class="fs-lbl">Back</span>';
    var hide = document.createElement('button');
    hide.type = 'button'; hide.className = 'fs-hide'; hide.setAttribute('aria-label', 'Hide controls until full screen is closed');
    hide.innerHTML = EYE + '<span class="fs-lbl">Hide</span>';
    var mini = document.createElement('button');
    mini.type = 'button'; mini.className = 'fs-mini'; mini.setAttribute('aria-label', 'Exit full screen'); mini.innerHTML = ICON.close;
    (o.start || o.bar).insertBefore(back, (o.start || o.bar).firstChild);
    (o.end || o.bar).appendChild(hide);
    shell.appendChild(mini);
    function barHeight() { shell.style.setProperty('--fs-bar', (shell.classList.contains('fs-bar-hidden') ? 0 : o.bar.offsetHeight) + 'px'); }
    function enter() {
      if (on) return; on = true;
      shell.classList.add('fs-active'); root.classList.add('fs-reading');
      if (native) root.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
      barHeight(); if (o.onChange) o.onChange(true);
    }
    function exit() {
      if (!on) return; on = false;
      shell.classList.remove('fs-active', 'fs-bar-hidden'); root.classList.remove('fs-reading');
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      if (o.onChange) o.onChange(false);
    }
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && on) exit(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on && !document.querySelector('dialog[open]')) exit(); });
    addEventListener('resize', function () { if (on) barHeight(); });
    hide.addEventListener('click', function () { shell.classList.add('fs-bar-hidden'); barHeight(); if (o.onChange) o.onChange(true); mini.focus(); });
    mini.addEventListener('click', exit);
    back.addEventListener('click', function () {
      exit();
      if (o.back) { o.back(); return; }
      var same = document.referrer && document.referrer.indexOf(location.origin) === 0 && document.referrer.split('#')[0] !== location.href.split('#')[0];
      if (same && history.length > 1) history.back(); else location.href = o.home || 'index.html';
    });
    return { enter: enter, exit: exit, toggle: function () { on ? exit() : enter(); }, active: function () { return on; }, refresh: barHeight };
  };

  /* ---------- Settings ---------- */
  function seg(name, legend, options) {
    return '<fieldset class="set-row"><legend>' + legend + '</legend><div class="seg-radio">' +
      options.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"><span>' + o[1] + '</span></label>';
      }).join('') + '</div></fieldset>';
  }
  function toggle(name, label, hint) {
    return '<label class="set-toggle"><span><strong>' + label + '</strong>' + (hint ? '<small>' + hint + '</small>' : '') +
      '</span><input type="checkbox" name="' + name + '" role="switch"></label>';
  }
  var sizes = [0.9, 1, 1.1, 1.2, 1.35];
  var dlg = document.createElement('dialog');
  dlg.className = 'settings';
  dlg.id = 'settings';
  dlg.setAttribute('aria-labelledby', 'settings-title');
  dlg.innerHTML =
    '<form method="dialog">' +
    '<div class="set-head"><h2 id="settings-title">Settings</h2><button class="icon-btn" value="close" aria-label="Close settings">' + ICON.close + '</button></div>' +
    '<h3>Display</h3>' +
    (window.COLOUR_ENABLED ? seg('colour', 'Colour', [['colour', 'Colour'], ['bw', 'Black & white']]) : '') +
    '<fieldset class="set-row"><legend>Text size</legend><div class="stepper">' +
    '<button type="button" data-step="-1" aria-label="Smaller text">A−</button><output id="text-size">100%</output>' +
    '<button type="button" data-step="1" aria-label="Bigger text">A+</button></div></fieldset>' +
    '<h3>Manga reader</h3>' +
    seg('readerMode', 'Open chapters in', [['page', 'Page by page'], ['scroll', 'Scroll']]) +
    seg('direction', 'Page turn direction', [['ltr', 'Left to right'], ['rtl', 'Right to left']]) +
    toggle('saveProgress', 'Remember where I stopped', 'Offers to pick up where you left off') +
    '<div class="set-actions"><button type="button" class="btn" id="clear-progress">Clear reading history</button>' +
    '<button type="button" class="btn" id="reset-prefs">Reset all settings</button></div>' +
    '<p class="set-note" id="set-note" aria-live="polite">Settings are saved in this browser only.</p>' +
    '</form>';
  document.body.appendChild(dlg);

  function syncForm() {
    ['colour', 'readerMode', 'direction'].forEach(function (n) {
      $$('input[name="' + n + '"]', dlg).forEach(function (i) { i.checked = i.value === String(PREFS[n]); });
    });
    $('input[name="saveProgress"]', dlg).checked = !!PREFS.saveProgress;
    $('#text-size', dlg).textContent = Math.round(PREFS.text * 100) + '%';
  }
  dlg.addEventListener('change', function (e) {
    var t = e.target;
    PREFS[t.name] = t.type === 'checkbox' ? t.checked : t.value;
    if (t.name === 'readerMode') { try { localStorage.setItem('readerMode', t.value); } catch (x) {} }
    savePrefs();
  });
  $$('[data-step]', dlg).forEach(function (b) {
    b.addEventListener('click', function () {
      var i = sizes.indexOf(Number(PREFS.text)); if (i < 0) i = 1;
      i = Math.min(Math.max(i + Number(b.dataset.step), 0), sizes.length - 1);
      PREFS.text = sizes[i]; savePrefs(); syncForm();
      window.dispatchEvent(new Event('resize'));
    });
  });
  var note = $('#set-note', dlg);
  $('#clear-progress', dlg).addEventListener('click', function () {
    ['mangaProgress', 'novelProgress', 'shenanigansProgress'].forEach(function (k) { try { localStorage.removeItem(k); } catch (x) {} });
    note.textContent = 'Reading history cleared.';
  });
  $('#reset-prefs', dlg).addEventListener('click', function () {
    Object.keys(PREF_DEFAULTS).forEach(function (k) { PREFS[k] = PREF_DEFAULTS[k]; });
    try { localStorage.removeItem('readerMode'); localStorage.removeItem('novelSize'); } catch (x) {}
    savePrefs(); syncForm(); note.textContent = 'Settings reset.';
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $$('.settings-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      syncForm(); note.textContent = 'Settings are saved in this browser only.';
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
  });

  /* ---------- Back to top ---------- */
  var top = document.createElement('button');
  top.type = 'button'; top.className = 'to-top'; top.hidden = true;
  top.setAttribute('aria-label', 'Back to top'); top.innerHTML = ICON.up;
  document.body.appendChild(top);
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); });
  addEventListener('scroll', function () { top.hidden = scrollY < 700; }, { passive: true });

  /* ---------- Home banner ---------- */
  var kv = $('#kv-img');
  if (kv && window.BANNER) {
    if (BANNER.src) kv.src = BANNER.src;
    if (BANNER.alt) kv.alt = BANNER.alt;
    kv.style.objectFit = BANNER.fit === 'cover' ? 'cover' : 'contain';
    kv.style.objectPosition = BANNER.focus || '50% 50%';
    kv.closest('.key-visual').classList.toggle('is-cover', BANNER.fit === 'cover');
  }
  var kvt = $('.kv-title'); if (kvt && window.BANNER) kvt.hidden = BANNER.showTitle === false;

  /* ---------- Picture viewer (v15.2) ----------
     lightbox(items, i, { set: "name of the collection" })
     - Arrows, swipe, or the film strip of thumbnails at the bottom to move between pictures.
     - Zoom: + / − / Fit buttons, pinch, double-tap (touch), double-click or Ctrl + mouse wheel; drag to look around.
     - Keys: ← → to move, Home / End for the first / last picture, + and − to zoom, Esc to close. */
  var lb = null, lbItems = [], lbIndex = 0, lbSet = '', lbZoom = null, lbDir = 0;
  function lightbox(items, i, o) {
    o = o || {};
    if (!lb) {
      lb = document.createElement('dialog');
      lb.className = 'lightbox';
      lb.setAttribute('aria-label', 'Picture viewer');
      lb.innerHTML = '<div class="lb-top"><p class="lb-set"></p><p class="lb-count" aria-live="polite"></p></div>' +
        '<div class="lb-stage"><figure class="lb-frame"><img alt="" draggable="false"><span class="lb-spin" aria-hidden="true"></span></figure></div>' +
        '<div class="lb-info"><strong></strong><span></span></div>' +
        '<div class="lb-strip" aria-label="All pictures in this collection"></div>' +
        '<button type="button" class="lb-btn lb-prev" aria-label="Previous picture">' + ICON.left + '</button>' +
        '<button type="button" class="lb-btn lb-next" aria-label="Next picture">' + ICON.right + '</button>' +
        '<button type="button" class="lb-btn lb-close" aria-label="Close">' + ICON.close + '</button>';
      document.body.appendChild(lb);
      var stage = $('.lb-stage', lb), img = $('.lb-frame img', lb);
      if (window.Zoomer) lbZoom = Zoomer(stage, { content: function () { return img; }, enabled: function () { return lb.open; }, max: 5 });
      $('.lb-prev', lb).onclick = function () { go(-1); };
      $('.lb-next', lb).onclick = function () { go(1); };
      $('.lb-close', lb).onclick = function () { lb.close(); };
      lb.addEventListener('close', function () { if (lbZoom) lbZoom.reset(false); });
      // a click on the dark area around the picture closes the viewer
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target === stage || e.target.classList.contains('lb-frame')) lb.close(); });
      img.addEventListener('dblclick', function (e) {
        if (!lbZoom) return; e.preventDefault();
        if (lbZoom.isZoomed()) lbZoom.reset(true); else lbZoom.zoomIn();
      });
      img.addEventListener('load', function () { lb.classList.remove('is-loading'); });
      img.addEventListener('error', function () { lb.classList.remove('is-loading'); });
      lb.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        else if (e.key === 'Home') { e.preventDefault(); jump(0); }
        else if (e.key === 'End') { e.preventDefault(); jump(lbItems.length - 1); }
        else if ((e.key === '+' || e.key === '=') && lbZoom) { e.preventDefault(); lbZoom.zoomIn(); }
        else if ((e.key === '-' || e.key === '_') && lbZoom) { e.preventDefault(); lbZoom.zoomOut(); }
      });
      var x0 = null, y0 = 0;
      stage.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (x0 === null || (lbZoom && lbZoom.busy())) { x0 = null; return; }
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
      });
      lb.addEventListener('contextmenu', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
      $('.lb-strip', lb).addEventListener('click', function (e) {
        var t = e.target.closest('button[data-n]'); if (t) jump(Number(t.dataset.n));
      });
    }
    var fresh = lbItems !== items || lbSet !== (o.set || '');
    lbItems = items; lbIndex = i; lbSet = o.set || ''; lbDir = 0;
    if (fresh) {
      $('.lb-strip', lb).innerHTML = items.map(function (it, n) {
        return '<button type="button" data-n="' + n + '" aria-label="' + esc((n + 1) + '. ' + (it.title || 'Picture')) + '">' +
          '<img src="' + esc(A(thumbOf(it))) + '" data-full="' + esc(A(it.src)) + '" alt="" loading="lazy" decoding="async"></button>';
      }).join('');
      $$('.lb-strip img', lb).forEach(function (im) {
        im.addEventListener('error', function () { if (im.getAttribute('src') !== im.dataset.full) im.src = im.dataset.full; }, { once: true });
      });
    }
    lb.classList.toggle('lb-single', items.length < 2);
    show();
    if (!lb.open) { if (lb.showModal) lb.showModal(); else lb.setAttribute('open', ''); }
    if (lbZoom) lbZoom.refresh();
  }
  function go(d) { lbDir = d; lbIndex = (lbIndex + d + lbItems.length) % lbItems.length; show(); }
  function jump(n) { if (n === lbIndex) return; lbDir = n > lbIndex ? 1 : -1; lbIndex = n; show(); }
  function show() {
    var it = lbItems[lbIndex], img = $('.lb-frame img', lb), frame = $('.lb-frame', lb);
    if (lbZoom) lbZoom.reset(false);
    if (img.getAttribute('src') !== A(it.src)) { lb.classList.add('is-loading'); img.src = A(it.src); }
    if (img.complete && img.naturalWidth) lb.classList.remove('is-loading');
    img.alt = it.title || '';
    $('.lb-set', lb).textContent = lbSet;
    $('.lb-info strong', lb).textContent = it.title || '';
    $('.lb-info span', lb).textContent = it.caption || '';
    $('.lb-count', lb).textContent = (lbIndex + 1) + ' / ' + lbItems.length;
    $('.lb-prev', lb).hidden = $('.lb-next', lb).hidden = lbItems.length < 2;
    // slide in from the side we're moving towards
    if (lbDir && !reduced() && frame.animate) frame.animate([{ transform: 'translateX(' + (lbDir * 6) + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    $$('.lb-strip button', lb).forEach(function (b, n) {
      var on = n === lbIndex; b.classList.toggle('is-on', on);
      if (on) { b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced() ? 'auto' : 'smooth' }); }
      else b.removeAttribute('aria-current');
    });
    // get the neighbouring pictures ready so moving on feels instant
    [1, -1].forEach(function (d) { var n = lbItems[(lbIndex + d + lbItems.length) % lbItems.length]; if (n && n.src) new Image().src = A(n.src); });
  }

  /* ---------- Chapter / issue / book lists: List view (default) or Grid view with covers (v15.6) ----------
     Shelf(listEl, items): items = [{ num, title, meta, href, cover, lnCover }]. No href = coming soon (an empty box
     in Grid view). cover = a picture; lnCover = { vol, volName, ch, title } draws the light novel's typographic cover.
     The choice of view is remembered on this device and shared by the manga, light novel and GO! GO! pages. */
  var VIEW_ICON = {
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="1"/><path d="M7 8.5h10M7 12h10M7 15.5h10"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="1"/></svg>'
  };
  function lnCoverHTML(c) {
    return '<div class="ln-cover" aria-hidden="true"><p class="ln-top"><span>The MetaVerse Sagas</span><span lang="ja">メタバース・サーガ</span></p>' +
      '<div class="ln-mid"><p class="ln-series">Metaverse Z</p><p class="ln-title"><span>Tomura</span><span>Chronicles</span></p><p class="ln-kind">— The Light Novel —</p></div>' +
      '<div class="ln-bottom"><p class="ln-vol"><span class="ln-no">' + esc(c.vol) + '</span><span class="ln-name">' + esc(c.volName) + '</span></p>' +
      '<p class="ln-ch"><span class="ln-no">' + esc(c.ch) + '</span><span class="ln-name">' + esc(c.title) + '</span></p></div>' +
      '<span class="ln-ja-side" lang="ja">トムラ・クロニクル　第一巻</span></div>';
  }
  window.Shelf = function (list, items) {
    if (!list) return;
    var view = 'grid';   // v26: covers first (the Final Cut covers are the point); "list" only if this visitor chose it
    try { view = localStorage.getItem('shelfView') === 'list' ? 'list' : 'grid'; } catch (e) {}
    list.innerHTML = items.map(function (c) {
      var ok = !!c.href;
      var pic = c.lnCover ? '<span class="shelf-ln">' + lnCoverHTML(c.lnCover) + '</span>'
        : (c.cover ? '<img src="' + esc(c.cover) + '" alt="" loading="lazy" decoding="async">' : '');
      // v26 Final Cut: an item with no pages yet still shows its Final Cut cover, with a "coming soon" tag on it
      var cover = '<span class="shelf-cover' + (ok ? '' : (pic ? ' shelf-soon' : ' shelf-empty')) + '" aria-hidden="true">' +
        (ok ? pic : (pic ? pic + '<span class="soon-tag">Final Cut<br>coming soon</span>' : '<span>Coming soon</span>')) + '</span>';
      var inner = cover + '<span class="num">' + esc(c.num) + '</span><span class="title">' + esc(c.title) + '</span>' +
        '<span class="meta">' + esc(ok ? c.meta : 'Final Cut coming soon') + '</span>';
      return '<li>' + (ok ? '<a href="' + esc(c.href) + '">' + inner + '</a>' : '<div class="soon">' + inner + '</div>') + '</li>';
    }).join('');
    // the List / Grid switch sits in the box's heading
    var head = list.closest('.format') && $('.format-head', list.closest('.format'));
    var sw = document.createElement('div');
    sw.className = 'shelf-view'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Show as');
    sw.innerHTML = '<button type="button" data-v="list" aria-label="List view" title="List view">' + VIEW_ICON.list + '</button>' +
      '<button type="button" data-v="grid" aria-label="Grid view (covers)" title="Grid view (covers)">' + VIEW_ICON.grid + '</button>';
    if (head) { head.classList.add('has-view'); head.appendChild(sw); } else list.parentNode.insertBefore(sw, list);
    // the light novel's cover is drawn full size, then scaled down to fit its box
    var fit = function () {
      $$('.shelf-ln', list).forEach(function (b) { if (b.clientWidth) b.style.setProperty('--s', b.clientWidth / 480); });
    };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(list);
    function set(v, save) {
      view = v;
      list.classList.toggle('shelf-grid', v === 'grid');
      $$('button', sw).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
      if (save) { try { localStorage.setItem('shelfView', v); } catch (e) {} }
      requestAnimationFrame(fit);
    }
    $$('button', sw).forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.v, true); }); });
    set(view, false);
  };
  function soon(text) { return '<p class="soon-box">' + esc(text || 'Coming soon.') + '</p>'; }

  // Galleries show small thumbnails (folder/thumbs/name.webp) and load the full picture only when opened.
  // If a thumbnail is missing, the full picture is used instead.
  function thumbOf(it) { return it.thumb || String(it.src).replace(/([^\/]+)\.(webp|jpe?g|png)$/i, 'thumbs/$1.webp'); }
  function gallery(el, items, o) {
    o = o || {};
    var imgs = items.filter(function (i) { return i.src; });
    var docs = items.filter(function (i) { return i.pages && i.pages.length; });
    if (!imgs.length && !docs.length) { el.innerHTML = soon(el.dataset.empty); return; }
    var html = '';
    if (imgs.length) {
      html += '<ul class="gallery">' + imgs.map(function (it, n) {
        var tag = o.tag ? o.tag(it) : null;
        return '<li style="--i:' + n + '"><button type="button" class="tile" data-n="' + n + '">' +
          '<span class="tile-pic"><img src="' + esc(A(thumbOf(it))) + '" data-full="' + esc(A(it.src)) + '" alt=""' + esc(it.title || '') + '" loading="lazy" decoding="async"></span>' +
          (tag ? '<span class="tile-tag" style="--tape:' + esc(tag.tape || '') + '">' + esc(tag.label) + '</span>' : '') +
          (it.title ? '<span class="tile-cap"><strong>' + esc(it.title) + '</strong>' + (it.caption ? '<small>' + esc(it.caption) + '</small>' : '') + '</span>' : '') +
          '</button></li>';
      }).join('') + '</ul>';
    }
    if (docs.length) {
      // Manuscripts: one collapsible entry per chapter, read in scroll mode only
      html += '<div class="ms-list">' + docs.map(function (it, k) {
        return '<details class="doc-book"' + (k === docs.length - 1 ? ' open' : '') + '><summary class="doc-head">' + ICON.doc +
          '<span>' + (it.chapter ? '<b class="ms-ch">Chapter ' + esc(it.chapter) + '</b>' : '') + '<strong>' + esc(it.title || 'Document') + '</strong>' +
          (it.caption ? '<small>' + esc(it.caption) + '</small>' : '') + '<em>' + it.pages.length + ' pages</em></span></summary>' +
          '<div class="pdf-viewer" data-mode="scroll" data-pages="' + esc(JSON.stringify(it.pages)) + '" data-title="' + esc(it.title || 'Document') + '"></div></details>';
      }).join('') + '</div>';
    }
    el.innerHTML = html;
    $$('.tile', el).forEach(function (b) { b.addEventListener('click', function () { lightbox(imgs, Number(b.dataset.n), { set: o.set }); }); });
    $$('img[data-full]', el).forEach(function (im) {
      im.addEventListener('error', function () { if (im.getAttribute('src') !== im.dataset.full) im.src = im.dataset.full; }, { once: true });
    });
    $$('details.doc-book', el).forEach(function (d) {
      var v = $('.pdf-viewer', d), started = false;
      function start() { if (!started && d.open) { started = true; pdfViewer(v); } }
      d.addEventListener('toggle', start); start();
    });
  }

  /* ---------- Book reader for documents shown as page images (scroll or page by page, with page turns).
     Pages are drawn onto canvases, and there is no download link. ---------- */
  var imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    var p = new Promise(function (resolve, reject) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () { resolve(im); }); };
      im.onerror = function (e) { delete imgCache[src]; reject(e); };
      im.src = A(src);
    });
    imgCache[src] = p; return p;
  }
  function pdfViewer(el) {
    var list = [];
    try { list = JSON.parse(el.dataset.pages || '[]'); } catch (e) {}
    if (!list.length) { el.innerHTML = soon(el.dataset.empty || 'This document is coming soon.'); return; }
    var name = el.dataset.title || 'Document';
    var P = window.PREFS || {};
    var RTL = P.direction === 'rtl';
    var mode = null;
    try { mode = localStorage.getItem('pdfMode'); } catch (e) {}
    mode = (mode || P.readerMode) === 'scroll' ? 'scroll' : (mode === 'book' ? 'book' : 'page');
    var fixedMode = el.dataset.mode === 'scroll' || el.dataset.mode === 'page' ? el.dataset.mode : '';
    if (fixedMode) mode = fixedMode;
    el.innerHTML =
      '<div class="pdf-bar">' +
      '<div class="pdf-mode" role="group" aria-label="Reading mode"><button type="button" data-m="page"><span class="m-lg">Page by page</span><span class="m-sm">Pages</span></button><button type="button" data-m="scroll">Scroll</button><button type="button" data-m="book" class="book-btn" title="Two pages side by side, like an open book">Book</button></div>' +
      '<div class="pdf-nav"><button type="button" class="pdf-prev" aria-label="Previous page">‹</button>' +
      '<span class="pdf-count" aria-live="polite">Loading…</span>' +
      '<button type="button" class="pdf-next" aria-label="Next page">›</button></div>' +
      '<div class="stepper"><button type="button" data-z="-1" aria-label="Zoom out">−</button><output class="pdf-zoom">100%</output><button type="button" data-z="1" aria-label="Zoom in">+</button></div>' +
      '<span class="pdf-actions"><button type="button" class="pdf-fs" hidden aria-label="Full screen">⛶<span class="fs-lbl"> Full screen</span></button></span></div>' +
      '<p class="pdf-hint" hidden>Tap or click the ' + (RTL ? 'left' : 'right') + ' side of the page, drag the page by its corner, use the arrow keys, or swipe to turn the page. Pinch or double-tap to zoom in.</p>' +
      '<div class="pdf-pages" role="document" aria-label="' + esc(name) + '"></div>';
    var bar = $('.pdf-bar', el), pagesEl = $('.pdf-pages', el), count = $('.pdf-count', el), zoomOut = $('.pdf-zoom', el);
    var prevBtn = $('.pdf-prev', el), nextBtn = $('.pdf-next', el), hint = $('.pdf-hint', el);
    if (fixedMode) $('.pdf-mode', el).hidden = true;
    var zooms = [0.6, 0.75, 0.9, 1, 1.25, 1.5, 2], zi = 3, pages = [], io = null, cur = 1, aspect = 1.414, tok = 0;
    // Pinch / double-tap zoom on the current page (js/zoom.js), page-by-page mode only
    var zoom = window.Zoomer ? Zoomer(pagesEl, {
      content: function () { var p = pages[cur - 1]; return mode === 'page' && p && !p.el.hidden ? p.el : null; },
      enabled: function () { return mode === 'page'; }
    }) : null;

    function availH() {
      var fs = el.classList.contains('fs-active');
      var top = fs || innerWidth <= 760 ? 0 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 64);
      return Math.max(260, innerHeight - top - bar.offsetHeight - (hint.hidden || fs ? 0 : hint.offsetHeight + 12) - (fs ? 28 : 40));
    }
    // Book view (computers): two pages side by side. Spreads: [cover] [2|3] [4|5] ...
    function paged() { return mode === 'page' || mode === 'book'; }
    function isBook() { return mode === 'book'; }
    function wide() { return innerWidth >= 1000; }
    function lo(n) { return n <= 1 ? 1 : (n % 2 === 0 ? n : n - 1); }
    function pairOf(l) { return l === 1 ? [0, 1] : [l, l + 1 <= pages.length ? l + 1 : 0]; }   // [left, right] page numbers, 0 = none
    function shown(n) { return isBook() ? pairOf(lo(n)).filter(function (x) { return x; }) : [n]; }
    function target(d) {
      if (isBook()) {
        if (d > 0) { var f = cur === 1 ? 2 : cur + 2; return f <= pages.length ? f : null; }
        return cur === 1 ? null : (cur === 2 ? 1 : cur - 2);
      }
      var m = cur + d; return m >= 1 && m <= pages.length ? m : null;
    }
    var blank = document.createElement('div'); blank.className = 'pdf-page pdf-blank'; blank.hidden = true; blank.setAttribute('aria-hidden', 'true');
    function placeBlank() {
      var pr = isBook() && pages.length ? pairOf(cur) : null;
      if (!pr || (pr[0] && pr[1])) { blank.hidden = true; return; }
      var w = width();
      blank.style.width = w + 'px'; blank.style.aspectRatio = '1 / ' + aspect;
      if (!pr[0]) pagesEl.insertBefore(blank, pages[0].el); else pagesEl.insertBefore(blank, pages[pr[0] - 1].el.nextSibling);
      blank.hidden = false;
    }
    function width() {
      var full = pagesEl.clientWidth - 34;
      if (isBook()) return Math.min((full - 8) / 2 * zooms[zi], (availH() / aspect) * zooms[zi]);
      // On phones the page uses the full width (easier to read); on bigger screens it fits the window height
      if (mode === 'page' && (innerWidth > 760 || el.classList.contains('fs-active'))) return Math.min(full * zooms[zi], (availH() / aspect) * zooms[zi]);
      if (mode === 'page') return Math.min(full, availH() / aspect) * zooms[zi];
      return Math.min(full, 900) * zooms[zi];
    }
    function render(p) {
      if (!p) return Promise.resolve();
      if (p.rendered) return Promise.resolve(p);
      if (p.busy) return p.busy;
      p.busy = loadImg(list[p.n - 1]).then(function (im) {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var w = width();
        var c = document.createElement('canvas');
        // page by page: full resolution, so text stays sharp when zoomed in
        c.width = Math.round(paged() ? im.naturalWidth : Math.min(w * ratio, im.naturalWidth)); c.height = Math.round(c.width * im.naturalHeight / im.naturalWidth);
        c.style.width = w + 'px';
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        p.el.style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight;
        p.el.innerHTML = ''; p.el.appendChild(c); p.rendered = true; p.busy = null; return p;
      }).catch(function () { p.busy = null; });
      return p.busy;
    }
    function update() {
      if (isBook()) {
        var pr = pairOf(cur), a = pr[0] || pr[1], b = pr[1] || pr[0];
        count.textContent = (a === b ? 'Page ' + a : 'Pages ' + a + '–' + b) + ' of ' + pages.length;
        prevBtn.disabled = cur <= 1; nextBtn.disabled = target(1) === null;
      } else if (mode === 'page') {
        count.textContent = 'Page ' + cur + ' of ' + pages.length;
        prevBtn.disabled = cur <= 1; nextBtn.disabled = cur >= pages.length;
      } else {
        var n = mostVisible();
        cur = n;
        count.textContent = 'Page ' + n + ' of ' + pages.length;
        prevBtn.disabled = n <= 1; nextBtn.disabled = n >= pages.length;
      }
    }
    function layout() {
      var w = width();
      pages.forEach(function (p) {
        p.el.style.width = w + 'px'; p.rendered = false;
        p.el.hidden = paged() && shown(cur).indexOf(p.n) < 0;
        if (io) io.unobserve(p.el);
      });
      placeBlank();
      zoomOut.textContent = Math.round(zooms[zi] * 100) + '%';
      if (paged()) {
        Promise.all(shown(cur).map(function (n) { return render(pages[n - 1]); })).then(function () { if (curl) requestAnimationFrame(curl.refresh); });
        [-2, -1, 1, 2, 3].forEach(function (k) { render(pages[cur - 1 + k]); });
      }
      else if (io) pages.forEach(function (p) { io.observe(p.el); });
      update();
    }
    function mostVisible() {
      var box = el.classList.contains('fs-active') ? el.getBoundingClientRect() : { top: 0, bottom: innerHeight };
      var top = Math.max(box.top, bar.getBoundingClientRect().bottom), best = cur, bestH = 0;
      pages.forEach(function (p) {
        if (p.el.hidden) return;
        var r = p.el.getBoundingClientRect(), h = Math.min(r.bottom, box.bottom) - Math.max(r.top, top);
        if (h > bestH) { bestH = h; best = p.n; }
      });
      return best;
    }
    function setMode(m, keepPlace, noSave) {
      if (curl) curl.finish();                             // a page still turning lands first
      if (fixedMode) m = fixedMode;
      if (!noSave && !fixedMode) { try { localStorage.setItem('pdfMode', m); } catch (e) {} }
      if (m === 'book' && !wide()) m = 'page';
      if (mode === 'scroll' && m !== 'scroll' && pages.length) cur = mostVisible();
      mode = m;
      if (m === 'book') cur = lo(cur);
      el.classList.toggle('is-paged', m !== 'scroll');
      el.classList.toggle('is-book', m === 'book');
      el.classList.toggle('rtl', RTL);
      hint.hidden = m === 'scroll';
      $$('[data-m]', el).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === m)); });
      if (zoom) zoom.refresh();
      if (!pages.length) return;
      var keep = cur;
      layout();
      if (m === 'scroll' && keepPlace) {
        pages[keep - 1].el.scrollIntoView({ block: 'start' });
        count.textContent = 'Page ' + keep + ' of ' + pages.length;
        requestAnimationFrame(function () { requestAnimationFrame(update); });
      }
    }
    function show(p, on) { p.el.hidden = !on; }
    // page turns (js/flip.js): the page curls like paper; grab it by its corner or outer edge and drag
    function pel(n) { return n ? pages[n - 1].el : null; }
    var curl = window.PageCurl ? PageCurl(pagesEl, {
      page: function () {
        if (!paged() || !pages.length) return null;
        if (isBook()) { var r = pairOf(cur)[1]; return r ? pel(r) : blank; }
        var p = pages[cur - 1]; return p && !p.el.hidden ? p.el : null;
      },
      spread: isBook,
      rtl: function () { return RTL; },
      enabled: function () { return paged() && !(zoom && zoom.busy()); },
      can: function (d) {
        var n = target(d); if (n === null) return false;
        return shown(n).every(function (k) { return pages[k - 1].rendered; }) && shown(cur).every(function (k) { return pages[k - 1].rendered; });
      },
      hard: function (d) { return (d > 0 && cur === 1) || (d < 0 && cur === 2); },   // page 1 is the cover
      faces: function (d) {
        var n = target(d);
        if (!isBook()) { var from = pel(cur), to = pel(n); return d > 0 ? { front: from, back: null, under: to, hide: [from] } : { front: to, back: null, under: from, hide: [from] }; }
        var c = pairOf(cur), np = pairOf(lo(n));
        if (d > 0) return { front: pel(c[1]), back: pel(np[0]), under: pel(np[1]), hide: [pel(c[1])] };
        return { front: pel(np[1]), back: pel(c[0]), under: pel(c[1]), leftUnder: pel(np[0]), hide: [pel(c[0]), pel(c[1])] };
      },
      commit: function (d) { var n = target(d); if (n !== null) jump(n); }
    }) : null;
    function go(n) {
      if (!pages.length) return;
      if (curl) curl.finish();                             // a page still turning lands first
      n = Math.min(Math.max(n, 1), pages.length);
      if (n === cur) return;
      if (mode === 'scroll') { pages[n - 1].el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); return; }
      jump(n);
    }
    function step(d) {
      if (!pages.length) return;
      if (curl) curl.finish();                             // a page still turning lands first
      if (mode === 'scroll') { go(cur + d); return; }
      var n = target(d); if (n === null) return;
      // bring the page(s) fully into view first (pages only turn with the animation when fully on screen)
      if (!el.classList.contains('fs-active') && curl && !curl.inFrame()) {
        var r = el.getBoundingClientRect(), bh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 64;
        window.scrollTo({ top: Math.max(0, scrollY + r.top - bh + 1) });
      }
      if (curl && curl.turn(d)) return;                    // the page turns, then jump() runs
      jump(n);
    }
    // switch to page n (or the spread with page n) straight away
    function jump(n) {
      if (zoom) zoom.reset(false);
      if (isBook()) n = lo(n);
      var vis = shown(n);
      // free the memory of pages far away from the ones being read
      pages.forEach(function (p) { if (Math.abs(p.n - n) > 3 && vis.indexOf(p.n) < 0 && shown(cur).indexOf(p.n) < 0 && p.rendered && !p.busy) { p.el.innerHTML = ''; p.rendered = false; } });
      var t = ++tok;
      cur = n; update();
      function swap() { pages.forEach(function (p) { show(p, vis.indexOf(p.n) >= 0); }); placeBlank(); }
      if (vis.every(function (k) { return pages[k - 1].rendered; })) swap();
      Promise.all(vis.map(function (k) { return render(pages[k - 1]); })).then(function () {
        if (t !== tok) return;
        swap();
        [-2, -1, 1, 2, 3].forEach(function (k) { render(pages[n - 1 + k]); });   // get the pages either side ready
        if (curl) requestAnimationFrame(curl.refresh);
        if (!el.classList.contains('fs-active')) {
          var r = el.getBoundingClientRect();
          if (r.top < 0) window.scrollTo({ top: scrollY + r.top - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 64) + 1 });
        }
      });
    }
    var next = function () { step(1); }, prev = function () { step(-1); };
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    $$('[data-m]', el).forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.m, true); }); });
    $$('[data-z]', el).forEach(function (b) {
      b.addEventListener('click', function () { zi = Math.min(Math.max(zi + Number(b.dataset.z), 0), zooms.length - 1); layout(); });
    });
    // Click the right or left half of the page to turn it (page-by-page mode)
    pagesEl.addEventListener('click', function (e) {
      if (!paged() || e.target.closest('.zoom-ctl')) return;
      var r = pagesEl.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2;
      (right !== RTL) ? next() : prev();
    });
    var x0 = null, y0 = null;
    pagesEl.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) { x0 = null; return; }   // two fingers = zooming
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    pagesEl.addEventListener('touchend', function (e) {
      if (x0 === null || !paged() || e.touches.length || (zoom && zoom.busy())) { x0 = null; return; }
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (curl && curl.recent()) return;                   // the page was dragged, not swiped
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { ((dx < 0) !== RTL) ? next() : prev(); }
    });
    document.addEventListener('keydown', function (e) {
      if (!paged() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      var r = el.getBoundingClientRect();
      if (r.bottom < 80 || r.top > innerHeight - 80) return;
      if (zoom && (e.key === '+' || e.key === '=')) { e.preventDefault(); zoom.zoomIn(); return; }
      if (zoom && (e.key === '-' || e.key === '_')) { e.preventDefault(); zoom.zoomOut(); return; }
      if (zoom && e.key === '0') { e.preventDefault(); zoom.reset(true); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); RTL ? prev() : next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); RTL ? next() : prev(); }
      if (e.key === 'PageDown') { e.preventDefault(); next(); }
      if (e.key === 'PageUp') { e.preventDefault(); prev(); }
    });
    var fs = $('.pdf-fs', el);
    fs.hidden = false;
    var full = window.ReaderFS(el, { bar: bar, start: bar, end: $('.pdf-actions', el), home: el.dataset.back || '', back: el.dataset.back ? null : function () {},
      onChange: function (onFs) { fs.innerHTML = onFs ? '✕<span class="fs-lbl"> Exit full screen</span>' : '⛶<span class="fs-lbl"> Full screen</span>'; fs.setAttribute('aria-label', onFs ? 'Exit full screen' : 'Full screen'); setTimeout(layout, 80); } });
    fs.addEventListener('click', function () { full.toggle(); });
    el.addEventListener('keydown', function (e) { if ((e.key === 'f' || e.key === 'F') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); full.toggle(); } });
    setMode(mode, false, true);
    var need = Math.min(list.length, Math.ceil(list.length * 0.5) + 1), got = 0, gateOpen = true;
    var gate = document.createElement('div');
    gate.className = 'page-gate';
    gate.innerHTML = '<p class="gate-title">Getting the pages ready…</p><div class="gate-bar"><span></span></div>' +
      '<p class="gate-n" aria-live="polite">0 of ' + need + '</p><button type="button" class="btn gate-skip" hidden>Start now</button>';
    el.insertBefore(gate, pagesEl); pagesEl.hidden = true;
    var ready = new Promise(function (resolve) {
      var openNow = function () { if (!gateOpen) return; gateOpen = false; gate.remove(); pagesEl.hidden = false; resolve(); };
      setTimeout(function () { var b = $('.gate-skip', gate); if (gateOpen) { b.hidden = false; b.onclick = openNow; } }, 5000);
      var i = 0, inFlight = 0;
      (function pump() {
        while (i < list.length && inFlight < 4) {
          inFlight++;
          loadImg(list[i++]).catch(function () {}).then(function () {
            inFlight--; got++;
            if (gateOpen) {
              $('.gate-bar span', gate).style.width = Math.min(got / need, 1) * 100 + '%';
              $('.gate-n', gate).textContent = Math.min(got, need) + ' of ' + need;
              if (got >= need) openNow();
            }
            pump();
          });
        }
      })();
    });
    loadImg(list[0]).then(function (im) {
      aspect = im.naturalHeight / im.naturalWidth;
      return ready;
    }).then(function () {
      for (var n = 1; n <= list.length; n++) {
        var div = document.createElement('div');
        div.className = 'pdf-page' + (n === 1 ? ' is-cover' : '');   // v26 (30 Dec): the first page is a hard cover
        div.setAttribute('aria-label', 'Page ' + n);
        div.style.aspectRatio = '1 / ' + aspect;
        pagesEl.appendChild(div);
        pages.push({ n: n, el: div, rendered: false });
      }
      io = new IntersectionObserver(function (entries) {
        if (mode !== 'scroll') return;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var p = pages.find(function (x) { return x.el === e.target; });
          if (p) render(p);
        });
      }, { rootMargin: '3000px 0px' });
      var wantBook = mode === 'book'; try { wantBook = localStorage.getItem('pdfMode') === 'book'; } catch (e) {}
      setMode(wantBook && !fixedMode ? 'book' : mode, false, true);
      // Book view only fits on wide screens: page by page when the window gets narrow, and back again
      addEventListener('resize', function () {
        if (fixedMode) return;
        var w = null; try { w = localStorage.getItem('pdfMode'); } catch (e) {}
        if (mode === 'book' && !wide()) setMode('page', false, true);
        else if (mode === 'page' && w === 'book' && wide()) setMode('book', false, true);
      });
      addEventListener('scroll', function () { if (mode === 'scroll') update(); }, { passive: true });
      el.addEventListener('scroll', function () { if (mode === 'scroll') update(); }, { passive: true });
      var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 200); });
    }).catch(function () {
      count.textContent = '';
      pagesEl.innerHTML = '<p class="soon-box">This document couldn’t be shown right now. Please try again later.</p>';
    });
  }
  $$('.pdf-viewer').forEach(pdfViewer);

  /* ---------- GO! GO! Book ---------- */
  var gEntries = $('#gogo-entries');
  if (gEntries && window.GOGO) {
    var gm = /[?&]book=(\d+)/.exec(location.search), gi = gm ? parseInt(gm[1], 10) - 1 : -1, ge = GOGO.entries[gi];
    if (ge && ge.pages && ge.pages.length) {
      // one book, in its own reader
      document.title = ge.title + ' | The MetaVerse Sagas';
      gEntries.innerHTML = '<article class="gogo-entry" id="entry-' + (gi + 1) + '"><div class="entry-head">' +
        '<a class="mg-back" href="gogo.html" aria-label="All books">‹<span class="lbl"> Books</span></a>' +
        '<span class="entry-no">Book ' + String(gi + 1).padStart(2, '0') + '</span>' +
        '<h1>' + esc(ge.title) + '</h1>' + (ge.description ? '<p>' + esc(ge.description) + '</p>' : '') + '</div>' +
        '<div class="pdf-viewer" data-back="gogo.html" data-pages="' + esc(JSON.stringify(ge.pages)) + '" data-title="' + esc(ge.title) + '"></div></article>';
      $$('.pdf-viewer', gEntries).forEach(pdfViewer);
    } else {
      // the list of books
      document.documentElement.classList.remove('gg-reading'); document.documentElement.classList.add('gg-menu');
      Shelf($('#gogo-list'), GOGO.entries.map(function (b, i) {
        var ok = b.pages && b.pages.length;
        return { num: i + 1, title: b.title, meta: ok ? (b.status || b.pages.length + ' pages') : '', href: ok ? 'gogo.html?book=' + (i + 1) : '', cover: b.cover || (ok ? b.pages[0] : '') };
      }));
    }
  }

  /* ---------- Behind the Scenes (v15.2) ----------
     Two ways to browse, switched with "By type" / "By group":
     - By type: one card per section in BTS (content.js), labelled with its BTS_TYPES label.
     - By group: one card per BTS_GROUPS entry (a character, the whole cast, Chapter 01 pages ...).
     Choosing a card shows that collection below. The address remembers it (#type=model-sheets,
     #group=rin) so it can be shared, and this browser remembers which way you like to browse. */
  var bts = $('#bts');
  if (bts && window.BTS) (function () {
    var TYPES = window.BTS_TYPES || {}, GROUPS = window.BTS_GROUPS || [];
    var cards = $('#bs-cards'), hint = $('#bs-hint'), sw = $('.bs-switch'), show = $('#bs-show');
    var all = [];
    BTS.forEach(function (s) { s.items.forEach(function (it) { all.push({ it: it, type: s.id }); }); });
    function file(it) { return String(it.src || (it.pages && it.pages[0]) || '').split('/').pop(); }
    function look(type) { var sec = BTS.filter(function (s) { return s.id === type; })[0] || {}; return { label: (TYPES[type] || {}).label || sec.title || type, tape: (TYPES[type] || {}).tape || '' }; }
    function count(recs) {
      var pics = recs.filter(function (r) { return r.it.src; }).length, docs = recs.filter(function (r) { return r.it.pages; });
      var bits = [];
      if (pics) bits.push(pics + (pics === 1 ? ' picture' : ' pictures'));
      if (docs.length) bits.push(docs.length + (docs.length === 1 ? ' manuscript' : ' manuscripts'));
      return bits.join(' · ');
    }
    var LISTS = {
      type: BTS.map(function (s) {
        return { by: 'type', id: s.id, title: s.title, description: s.description, recs: all.filter(function (r) { return r.type === s.id; }), look: look(s.id) };
      }),
      group: GROUPS.map(function (g) {
        var re = new RegExp(g.match || '^$', 'i');
        var recs = all.filter(function (r) { return r.it.pages ? !!g.manuscripts : re.test(file(r.it)); });
        var kinds = []; recs.forEach(function (r) { var l = look(r.type).label; if (kinds.indexOf(l) < 0) kinds.push(l); });
        return { by: 'group', id: g.id, title: g.title, g: g, recs: recs,
          description: g.description || ('Everything backstage from ' + g.title + ': ' + kinds.join(', ').toLowerCase() + '.') };
      }).filter(function (l) { return l.recs.length; })
    };
    var HINT = {
      type: 'Pick a type to see everything of that kind.',
      group: 'Pick a character or a group to see everything that belongs to it.'
    };
    // the numbers on the stage
    var nPics = all.filter(function (r) { return r.it.src; }).length, nDocs = all.filter(function (r) { return r.it.pages; });
    var nPages = nDocs.reduce(function (t, r) { return t + r.it.pages.length; }, 0);
    var stats = $('#bs-stats');
    if (stats) stats.innerHTML = '<span><b>' + nPics + '</b> pictures</span><span><b>' + nDocs.length + '</b> manuscript' + (nDocs.length === 1 ? '' : 's') + ' (' + nPages + ' pages)</span>' +
      '<span><b>' + LISTS.type.length + '</b> types</span><span><b>' + LISTS.group.length + '</b> groups</span>';

    function thumbsOf(l, n) {
      var out = [];
      l.recs.some(function (r) { if (r.it.src) out.push(thumbOf(r.it)); else if (r.it.pages) out.push(r.it.pages[0]); return out.length >= n; });
      return out;
    }
    function cardHTML(l) {
      var href = '#' + l.by + '=' + l.id;
      if (l.by === 'type') {
        var pk = thumbsOf(l, 3);
        return '<li><a class="bs-card bs-case" href="' + href + '" data-id="' + esc(l.id) + '" style="--tape:' + esc(l.look.tape) + '">' +
          '<span class="bs-peek" aria-hidden="true">' + pk.map(function (t, k) { return '<img src="' + esc(A(t)) + '" data-full="' + esc(A(t.replace('/thumbs/', '/'))) + '" alt="" loading="lazy" decoding="async" style="--k:' + k + '">'; }).join('') + '</span>' +
          '<span class="bs-case-box"><span class="bs-stencil">' + esc(l.look.label) + '</span>' +
          '<span class="bs-count">' + esc(count(l.recs)) + '</span></span></a></li>';
      }
      var ph = l.g.photo || thumbsOf(l, 1)[0] || '';
      return '<li><a class="bs-card bs-door' + (l.g.star ? ' is-star' : '') + '" href="' + href + '" data-id="' + esc(l.id) + '">' +
        '<span class="bs-mirror"><img src="' + esc(A(ph)) + '" data-full="' + esc(A(ph.replace('/thumbs/', '/'))) + '" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="bs-name">' + esc(l.title) + '</span><span class="bs-count">' + esc(count(l.recs)) + '</span></a></li>';
    }
    var by = 'type', cur = null;
    try { by = localStorage.getItem('btsBy') === 'group' ? 'group' : 'type'; } catch (e) {}
    function setBy(v, save) {
      by = v;
      $$('button', sw).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.by === v)); });
      cards.className = 'bs-cards bs-cards--' + v;
      cards.innerHTML = LISTS[v].map(cardHTML).join('');
      if (hint) hint.textContent = HINT[v];
      $$('img[data-full]', cards).forEach(function (im) {
        im.addEventListener('error', function () { if (im.getAttribute('src') !== im.dataset.full) im.src = im.dataset.full; }, { once: true });
      });
      if (save) { try { localStorage.setItem('btsBy', v); } catch (e) {} }
    }
    function find(v, id) { return LISTS[v].filter(function (l) { return l.id === id; })[0]; }
    function open(l, scroll) {
      cur = l;
      $$('.bs-card', cards).forEach(function (c) { if (c.dataset.id === l.id) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
      var list = LISTS[l.by], k = list.indexOf(l), prev = list[(k - 1 + list.length) % list.length], next = list[(k + 1) % list.length];
      var items = l.recs.map(function (r) { return r.it; });
      bts.innerHTML = '<header class="bs-marquee"><p class="bs-now"><span>Now showing</span><span>' + (l.by === 'type' ? 'Type ' : 'Group ') + (k + 1) + ' of ' + list.length + '</span></p>' +
        '<h2>' + esc(l.title) + '</h2>' + (l.description ? '<p class="lede">' + esc(l.description) + '</p>' : '') +
        '<p class="bs-meta">' + esc(count(l.recs)) + '</p></header>' +
        '<div class="bts-items" data-empty="Coming soon."></div>' +
        '<nav class="bs-nav" aria-label="More collections">' +
        '<a class="bs-go bs-go--prev" href="#' + prev.by + '=' + prev.id + '"><small>Previous</small><span>' + esc(prev.title) + '</span></a>' +
        '<a class="bs-go bs-go--board" href="#bs-board-title"><span>All types and groups</span></a>' +
        '<a class="bs-go bs-go--next" href="#' + next.by + '=' + next.id + '"><small>Up next</small><span>' + esc(next.title) + '</span></a></nav>';
      // in group view each picture says which road case it comes from
      gallery($('.bts-items', bts), items, {
        set: l.title,
        tag: l.by === 'group' ? function (it) { var r = all.filter(function (x) { return x.it === it; })[0]; return r ? look(r.type) : null; } : null
      });
      show.classList.remove('is-in'); void show.offsetWidth; show.classList.add('is-in');
      if (history.replaceState) history.replaceState(null, '', '#' + l.by + '=' + l.id);
      if (scroll) show.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }
    function route(scroll) {
      var m = /^#(type|group)=([\w-]+)$/.exec(location.hash), l = null;
      if (m) { if (m[1] !== by) setBy(m[1], false); l = find(m[1], m[2]); }
      else if (/^#[\w-]+$/.test(location.hash)) { l = find('type', location.hash.slice(1)); if (l && by !== 'type') setBy('type', false); }   // old links: #model-sheets
      if (!l) { l = LISTS[by][0]; scroll = false; }
      if (l) open(l, scroll);
    }
    setBy(by, false);
    route(/^#/.test(location.hash) && location.hash !== '#main');
    $$('button', sw).forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.by === by) return; setBy(b.dataset.by, true); open(LISTS[by][0], false); });
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#type="], a[href^="#group="]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var m = /^#(type|group)=([\w-]+)$/.exec(a.getAttribute('href')), l = m && find(m[1], m[2]);
      if (!l) return;
      e.preventDefault();
      if (m[1] !== by) setBy(m[1], true);
      open(l, true);
    });
    addEventListener('hashchange', function () { route(true); });
  })();

  /* ---------- About: Project SAKKA and the team ---------- */
  var proj = $('#project-text'), team = $('#team');
  if (proj && window.PROJECT) {
    proj.innerHTML = PROJECT.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }
  if (team && window.TEAM) {
    team.innerHTML = TEAM.map(function (m) {
      var initials = String(m.name || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
      return '<li class="member">' + (m.photo ? '<img src="' + esc(m.photo) + '" alt="">' : '<span class="avatar" aria-hidden="true">' + esc(initials) + '</span>') +
        '<div><strong>' + esc(m.name) + '</strong><span class="member-role">' + esc(m.role) + '</span>' +
        (m.bio ? '<p>' + esc(m.bio) + '</p>' : '') + '</div></li>';
    }).join('');
  }
  var projSec = $('#project-sakka');
  if (projSec && window.PROJECT && !PROJECT.paragraphs.length && !(window.TEAM && TEAM.length)) projSec.hidden = true;
  var teamWrap = $('#team-wrap');
  if (teamWrap && !(window.TEAM && TEAM.length)) teamWrap.hidden = true;

  /* ---------- Character files (from js/characters.js) ---------- */
  var castTrack = $('#cast-slider .slider-track');
  /* v23: ARCS. A character can have several versions, one per arc ("arcs" in data/library.json). The first arc is the
     character file itself; each later arc lists only what changes ("data": stats, profile, pictures, outfits...). The short
     label sits beside the name; clicking it opens the list of the character's arcs. A version marked "same" just shows
     the first one again (Hiruzen: he stayed the same). Readers always start on the first arc. */
  /* v23: LOCKS. Outfits, arcs and secret files can be locked until a chapter or issue is on the website
     ("unlock": {"manga": 4} / {"shenanigans": 5} / {"future": true}). Only the ADMIN account sees locked content (with a
     "See it as readers do" switch to preview what everyone else sees); every other account sees the lock. */
  // PREVIEW_ADMIN: only the private claude.ai preview sets MEMBERS.previewAdmin (in its own members-config.js), so the
  // owner sees every locked portrait there. The real website's members-config.js never has it: there only the admin account does.
  var previewAdmin = function () { return !!(window.MEMBERS && window.MEMBERS.previewAdmin); };   // read late: members-config.js loads after this file
  var ADMIN = false;
  var readerView = function () { try { return sessionStorage.getItem('mvReaderView') === '1'; } catch (e) { return false; } };
  var isAdmin = function () { return ADMIN && !readerView(); };
  var pad2 = function (n) { n = String(n); return n.length < 2 ? '0' + n : n; };
  var published = function (list, n) {
    return (list || []).some(function (x) { return Number(x.number) === Number(n) && x.pages && x.pages.length; });
  };
  var unlockOk = function (u) {
    if (!u || isAdmin()) return true;
    if (u.future) return false;
    if (u.manga != null) return published(window.MANGA, u.manga);
    if (u.shenanigans != null) return published(window.SHENANIGANS, u.shenanigans);
    return true;
  };
  var unlockText = function (u) {
    if (!u || u.future) return 'Unlocks in a future chapter';
    if (u.manga != null) return 'Unlocks with Chapter ' + pad2(u.manga);
    if (u.shenanigans != null) return 'Unlocks with Shenanigans Issue #' + u.shenanigans;
    return 'Locked';
  };
  var ARC = {};
  var arcsOf = function (c) { return c.arcs && c.arcs.length ? c.arcs : null; };
  var arcView = function (c) {
    var arcs = arcsOf(c); if (!arcs) return c;
    var a = arcs.filter(function (x) { return x.id === ARC[c.id] && unlockOk(x.unlock); })[0] || arcs[0];
    var v = Object.assign({}, c, a.same ? {} : (a.data || {}));
    v._arc = a; return v;
  };
  var arcPicker = function (c, v) {
    var arcs = arcsOf(c); if (!arcs) return '';
    var cur = v._arc;
    return '<div class="arc-pick">' +
      '<button type="button" class="arc-btn" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(cur.name) + '. Show ' + esc(c.mystery ? 'this file' : c.name + '’s') + ' arcs">(' + esc(cur.short) + ')<span class="arc-caret" aria-hidden="true">▾</span></button>' +
      '<ul class="arc-list" role="menu" hidden>' + arcs.map(function (a) {
        var on = a.id === cur.id, ok = unlockOk(a.unlock), adminPeek = ok && a.unlock && ADMIN;
        return '<li role="none"><button type="button" role="menuitemradio" aria-checked="' + on + '"' + (ok ? ' data-arc="' + esc(a.id) + '"' : ' aria-disabled="true" class="is-locked"') + '>' +
          '<b>' + (ok ? '' : '🔒 ') + esc(a.name) + '</b><small>' + esc(a.short) + (a.same ? ' · unchanged' : '') +
          (ok ? (adminPeek ? ' · 🔓 locked for readers: ' + esc(unlockText(a.unlock).toLowerCase()) : '') : ' · ' + esc(unlockText(a.unlock))) + '</small></button></li>';
      }).join('') + '</ul></div>';
  };
  var sheetHtml = function (c) {
    var v = arcView(c);
    var link = function (r) { return r.id ? '<a href="#' + esc(r.id) + '">' + esc(r.name) + '</a>' : esc(r.name); };
    return '<div class="sheet-side">' +
        '<img class="pose" src="' + esc(v.pose.src) + '" width="' + v.pose.width + '" height="' + v.pose.height + '" alt="' + esc(v.pose.alt) + '" loading="lazy">' +
        (v.stats && v.stats.length ? '<section class="stats" aria-label="' + esc(v.name) + '’s stats"><h3>Stats</h3><ul>' +
          v.stats.map(function (st) {
            var hid = st.value == null;                       // a mystery file: the value is ??
            return '<li><span class="stat-key" title="' + esc(st.label) + '">' + esc(st.key) + '</span>' +
              '<span class="stat-bar' + (hid ? ' is-hidden' : '') + '" style="--v:' + (hid ? 0 : Number(st.value)) + '" role="img" aria-label="' + esc(st.label) + ': ' + (hid ? 'unknown' : Number(st.value) + ' out of 100') + '"><span></span></span>' +
              '<span class="stat-val">' + (hid ? '??' : Number(st.value)) + '</span><small>' + esc(st.label) + (st.note ? ' · ' + esc(st.note) : '') + '</small></li>';
          }).join('') + '</ul>' + (v.statsNote ? '<p class="stat-note">' + esc(v.statsNote) + '</p>' : '') + '</section>' : '') +
      '</div>' +
      '<div class="prose">' +
        '<p class="file-no">File No.' + esc(v.no) + '</p>' +
        '<div class="name-row"><h2>' + esc(v.name) + '</h2>' + arcPicker(c, v) + '</div>' +
        (v._arc && v._arc.same ? '<p class="arc-same">' + esc(v._arc.note || 'Unchanged in this part of the arc.') + '</p>' : '') +
        (v.tagline ? '<p class="tagline">' + esc(v.tagline) + '</p>' : '') +
        '<p class="role">' + esc(v.role) + '</p>' +
        (v.quote ? '<blockquote class="bubble"><p>' + esc(v.quote) + '</p><span class="who">' + esc(v.quoteBy || '') + '</span></blockquote>' : '') +
        '<h3 class="sheet-h">Profile</h3><dl class="facts sheet-table">' +
          v.profile.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
        (v.personality && v.personality.length ? '<h3 class="sheet-h">Personality</h3>' + v.personality.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') : '') +
        (v.appearance && v.appearance.length ? '<h3 class="sheet-h">Appearance notes</h3><ul class="notes">' + v.appearance.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
        (v.backstory && v.backstory.length ? '<h3 class="sheet-h">Backstory</h3>' + v.backstory.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') : '') +
        (v.relationships && v.relationships.length ? '<h3 class="sheet-h">Relationships</h3><dl class="facts">' +
          v.relationships.map(function (r) { return '<dt>' + link(r) + '</dt><dd>' + esc(r.text) + '</dd>'; }).join('') + '</dl>' : '') +
      '</div>';
  };
  var wirePose = null;                                   // set by the action view below: wraps the pose in its button
  if (castTrack && window.CHARACTERS) {
    castTrack.innerHTML = CHARACTERS.map(function (c) {
      return '<article class="profile card sheet' + (c.mystery ? ' is-mystery' : '') + '" id="' + esc(c.id) + '" data-no="' + esc(c.no) + '">' + sheetHtml(c) + '</article>';
    }).join('');
    // the arc label and its list
    var closeArcLists = function (except) {
      $$('.arc-list', castTrack).forEach(function (l) {
        if (l === except) return;
        l.hidden = true; var b = l.previousElementSibling; if (b) b.setAttribute('aria-expanded', 'false');
      });
    };
    castTrack.addEventListener('click', function (e) {
      var btn = e.target.closest('.arc-btn'), item = e.target.closest('[data-arc]');
      if (e.target.closest('.arc-list .is-locked')) return;
      if (btn) {
        var list = btn.nextElementSibling, open = list.hidden;
        closeArcLists(list); list.hidden = !open; btn.setAttribute('aria-expanded', String(open));
        if (open) {
          // keep the list on screen (on phones the label sits near the right edge)
          list.style.left = ''; var r = list.getBoundingClientRect(), over = r.right - (document.documentElement.clientWidth - 8);
          if (over > 0) list.style.left = Math.max(-r.left + 8, -over) + 'px';
          var on = $('[aria-checked="true"]', list) || $('button', list); if (on) on.focus();
        }
        return;
      }
      if (item) {
        var card = item.closest('.profile'), c = CHARACTERS.filter(function (x) { return x.id === card.id; })[0];
        if (!c) return;
        var changed = ARC[c.id] !== item.dataset.arc && !(ARC[c.id] == null && item.dataset.arc === arcsOf(c)[0].id);
        ARC[c.id] = item.dataset.arc;
        if (!changed) { closeArcLists(); $('.arc-btn', card).focus(); return; }
        card.innerHTML = sheetHtml(c);
        card.classList.toggle('is-mystery', !!arcView(c).mystery);   // a later arc can reveal a mystery file
        var h2 = $('h2', card); if (h2) h2.tabIndex = -1;
        if (wirePose) wirePose(c, card);
        if (window.swapArt) window.swapArt(card);
        card.classList.remove('arc-swap'); void card.offsetWidth; card.classList.add('arc-swap');
        var b2 = $('.arc-btn', card); if (b2) b2.focus({ preventScroll: true });
        $$('img', card).forEach(function (im) { im.addEventListener('load', function () { dispatchEvent(new Event('resize')); }); });
        dispatchEvent(new Event('resize'));                // the slider re-measures the card's height
      }
    });
    castTrack.addEventListener('keydown', function (e) {
      var list = e.target.closest('.arc-list');
      if (e.key === 'Escape' && (list || e.target.closest('.arc-btn'))) {
        var l = list || e.target.closest('.arc-pick').querySelector('.arc-list');
        if (!l.hidden) { e.preventDefault(); e.stopPropagation(); closeArcLists(); l.previousElementSibling.focus(); }
        return;
      }
      if (list && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault(); e.stopPropagation();
        var items = $$('button', list), i = items.indexOf(e.target);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
      if (list && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) e.stopPropagation();   // don't slide to another character
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.arc-pick')) closeArcLists(); });
    var rerenderAll = function () {
      CHARACTERS.forEach(function (c) {
        var card = document.getElementById(c.id); if (!card) return;
        card.innerHTML = sheetHtml(c);
        card.classList.toggle('is-mystery', !!arcView(c).mystery);   // a later arc can reveal a mystery file
        var h2 = $('h2', card); if (h2) h2.tabIndex = -1;
        if (wirePose) wirePose(c, card);
        if (window.swapArt) window.swapArt(card);
        $$('img', card).forEach(function (im) { im.addEventListener('load', function () { dispatchEvent(new Event('resize')); }); });
      });
      dispatchEvent(new Event('resize'));
    };
    var bar = document.createElement('p');
    bar.className = 'admin-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
    var sliderEl = $('#cast-slider'); if (sliderEl) sliderEl.parentNode.insertBefore(bar, sliderEl);
    var drawBar = function () {
      bar.hidden = !ADMIN;
      if (!ADMIN) return;
      bar.innerHTML = readerView()
        ? '<span>👀 <b>Reader view:</b> you’re seeing the locks everyone else sees.</span> <button type="button" class="admin-bar-btn">Show locked content again</button>'
        : '<span>🔓 <b>Admin view:</b> you can see locked outfits and arcs. Everyone else sees them locked.</span> <button type="button" class="admin-bar-btn">See it as readers do</button>';
    };
    bar.addEventListener('click', function (e) {
      if (!e.target.closest('.admin-bar-btn')) return;
      try { if (readerView()) sessionStorage.removeItem('mvReaderView'); else sessionStorage.setItem('mvReaderView', '1'); } catch (err) {}
      drawBar(); rerenderAll();
    });
    var hookMembers = function () {
      if (previewAdmin() && !ADMIN) { ADMIN = true; drawBar(); rerenderAll(); }
      if (!window.MVS || !MVS.on) return;
      MVS.on(function (st) {
        var was = ADMIN; ADMIN = previewAdmin() || !!(st && st.profile && st.profile.role === 'admin');
        if (was !== ADMIN) { drawBar(); rerenderAll(); }
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookMembers); else setTimeout(hookMembers, 0);
  }

  /* ---------- Character slider ---------- */
  var slider = $('#cast-slider');
  if (slider) {
    var track = $('.slider-track', slider), viewport = $('.slider-viewport', slider);
    var slides = $$('.profile', track), chips = $$('.char-jump a');
    var count = $('.slider-count', slider), cur = -1;
    var ids = slides.map(function (s) { return s.id; });
    function height() { if (cur >= 0) viewport.style.height = (slides[cur].offsetHeight + 14) + 'px'; }
    function goTo(i, dir, focus) {
      i = (i + slides.length) % slides.length;
      if (i === cur) return;
      var first = cur < 0;
      dir = dir || (i > cur ? 1 : -1);
      cur = i;
      track.style.transform = 'translateX(calc(' + (-100 * i) + '% - ' + (40 * i) + 'px))';
      slides.forEach(function (s, n) {
        var on = n === i;
        s.classList.toggle('is-active', on);
        s.classList.remove('from-left', 'from-right');
        if (on && !first) { void s.offsetWidth; s.classList.add(dir > 0 ? 'from-right' : 'from-left'); }
        s.setAttribute('aria-hidden', String(!on));
        if ('inert' in s) s.inert = !on;
      });
      chips.forEach(function (c) { if (c.hash === '#' + ids[i]) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
      count.textContent = (i + 1) + ' of ' + slides.length + ': ' + $('h2', slides[i]).textContent;
      if (!first && location.hash !== '#' + ids[i]) history.replaceState(null, '', '#' + ids[i]);
      height();
      if (focus) $('h2', slides[i]).focus({ preventScroll: true });
    }
    slides.forEach(function (s) { var h = $('h2', s); if (h) h.tabIndex = -1; });
    $('.slide-arrow.prev', slider).addEventListener('click', function () { goTo(cur - 1, -1); });
    $('.slide-arrow.next', slider).addEventListener('click', function () { goTo(cur + 1, 1); });
    function fromHash(focus) {
      var i = ids.indexOf(location.hash.slice(1));
      if (i >= 0) goTo(i, i > cur ? 1 : -1, focus);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var i = ids.indexOf(a.getAttribute('href').slice(1));
      if (i < 0) return;
      e.preventDefault();
      goTo(i, i > cur ? 1 : -1, true);
      var r = slider.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight * 0.5) slider.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
    addEventListener('hashchange', function () { fromHash(true); });
    slider.addEventListener('keydown', function (e) {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur + 1, 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur - 1, -1); }
    });
    var sx = null, sy = null;
    viewport.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    viewport.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) goTo(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    addEventListener('resize', height);
    $$('img', track).forEach(function (im) { im.addEventListener('load', height); });
    slider.classList.add('ready');
    // Arriving from a link like characters.html#kurosaki: line the slider up under the header
    addEventListener('load', function () {
      viewport.scrollLeft = 0;
      if (ids.indexOf(location.hash.slice(1)) >= 0) {
        setTimeout(function () {
          viewport.scrollLeft = 0;
          var chipsBar = $('.char-jump'), header = $('.site-header');
          var offset = (getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0) + (chipsBar ? chipsBar.offsetHeight : 0) + 16;
          window.scrollTo(0, Math.max(0, slider.getBoundingClientRect().top + scrollY - offset));
        }, 60);
      }
    });
    var start = ids.indexOf(location.hash.slice(1));
    goTo(start < 0 ? 0 : start, 1);
  }

  /* ---------- Character "action view" (v11, outfits + mystery files v22): tap a character's picture to see them animated,
     with only their stats and profile. v22: each character can have several outfits ("outfits" in data/library.json),
     browsed with arrows under the picture, each with a short caption. An outfit with "unlock" stays a locked ??? slide
     until its chapter or Shenanigans issue is on the website. A "mystery" character (Hiruzen) opens, shows everything for
     a moment, then gets cut in two and the window glitches shut. ---------- */
  if (castTrack && window.CHARACTERS) {
    var isUnlocked = function (o) { return unlockOk(o.unlock); };
    var outfitsOf = function (c) {
      var list = (c.outfits && c.outfits.length) ? c.outfits.slice() : [{ id: 'default', name: 'Default outfit', src: c.action || c.pose.src }];
      if (!list[0].src) list[0] = Object.assign({}, list[0], { src: c.action || c.pose.src });
      return list;
    };
    // colour versions of the outfit pictures (img/colour/outfit-*.webp) join the colour switch in js/prefs.js
    CHARACTERS.forEach(function (c) {
      var lists = [c.outfits || []].concat((c.arcs || []).map(function (a) { return (a.data && a.data.outfits) || []; }));
      lists.forEach(function (l) { l.forEach(function (o) {
        var m = o.colour && o.src && /^img\/([^\/?#]+)$/.exec(o.src);
        if (m && window.addColourArt) addColourArt(m[1]);
      }); });
      (c.arcs || []).forEach(function (a) {                  // an arc's own card and action pictures
        var d2 = a.data || {};
        [d2.pose && d2.pose.src, d2.action].forEach(function (src) { var m = src && d2.colour !== false && /^img\/([^\/?#]+)$/.exec(src); if (m && window.addColourArt) addColourArt(m[1]); });
      });
    });
    var statsHtml = function (c, stats) {
      return '<section class="stats cm-stats" aria-label="' + esc(c.name) + '’s stats"><h3>Stats</h3><ul>' +
        stats.map(function (st, i) {
          var v = Number(st.value);
          return '<li style="--i:' + i + '"><span class="stat-key" title="' + esc(st.label) + '">' + esc(st.key) + '</span>' +
            '<span class="stat-bar" style="--v:' + v + '" role="img" aria-label="' + esc(st.label) + ': ' + v + ' out of 100"><span></span></span>' +
            '<span class="stat-val">' + v + '</span><small>' + esc(st.label) + '</small></li>';
        }).join('') + '</ul></section>';
    };
    var cm = document.createElement('dialog');
    cm.className = 'char-modal';
    cm.setAttribute('aria-labelledby', 'cm-name');
    document.body.appendChild(cm);
    var cutTimer = null, opener = null;
    // v22.1: fetch a mystery file's picture early, so it is already there for the blink before the cut
    setTimeout(function () {
      (window.CHARACTERS || []).forEach(function (c) {
        var src = c.mystery && ((c.secret && c.secret.action) || c.action); if (!src) return;
        var pre = new Image(); pre.setAttribute('src', src); if (window.swapArt) window.swapArt(pre);
      });
    }, 1200);
    var openChar = function (c0) {
      var c = arcView(c0);                                   // v23: the arc chosen beside the name
      clearTimeout(cutTimer); cm.classList.remove('is-cut', 'is-glitch');
      var sec = c.secret || {}, mystery = !!c.mystery;     // v24.1: the cut plays for everyone, admin included (Vol. 001 · Pt. 1)
      var outfits = mystery ? [{ id: 'reveal', src: sec.action || c.action || c.pose.src }] : outfitsOf(c);
      var stats = mystery ? (sec.stats || []) : (c.stats || []);
      var profile = mystery ? (sec.profile || c.profile) : c.profile;
      var many = outfits.length > 1;
      cm.setAttribute('data-char', c.id);
      cm.classList.toggle('is-mystery', mystery);
      cm.innerHTML =
        '<div class="cm-inner">' +
        '<button type="button" class="icon-btn cm-close" aria-label="Close">' + ICON.close + '</button>' +
        '<div class="cm-side">' +
          '<div class="cm-stage" aria-hidden="true"><span class="cm-lines"></span><span class="cm-burst"></span>' +
            '<img class="cm-pose" src="" alt="">' +
            '<span class="cm-lock" hidden><span class="cm-lock-q">?</span></span>' +
            '<span class="cm-sfx">' + esc(mystery ? '斬' : (c.sfx || 'ドン')) + '</span></div>' +
          (mystery ? '' :
          '<div class="cm-outfit" role="group" aria-label="' + esc(c.name) + '’s outfits">' +
            (many ? '<button type="button" class="cm-arrow cm-prev" aria-label="Previous outfit">' + ICON.left + '</button>' : '') +
            '<p class="cm-cap" aria-live="polite"><span class="cm-cap-name"></span><span class="cm-cap-text"></span>' +
              (many ? '<span class="cm-cap-count"></span>' : '') + '</p>' +
            (many ? '<button type="button" class="cm-arrow cm-next" aria-label="Next outfit">' + ICON.right + '</button>' : '') +
          '</div>') +
        '</div>' +
        '<div class="cm-info">' +
          '<p class="file-no">File No.' + esc(c.no) + '</p>' +
          '<h2 id="cm-name">' + esc(mystery ? (sec.name || c.name) : c.name) + (c._arc ? ' <span class="cm-arc">(' + esc(c._arc.short) + ')</span>' : '') + '</h2>' +
          (stats.length ? statsHtml(c, stats) : '') +
          '<h3 class="sheet-h">Profile</h3><dl class="facts sheet-table">' +
            profile.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
        '</div></div>';
      var img = $('.cm-pose', cm), lock = $('.cm-lock', cm), stage = $('.cm-stage', cm);
      var capName = $('.cm-cap-name', cm), capText = $('.cm-cap-text', cm), capCount = $('.cm-cap-count', cm);
      var at = 0;
      var show = function (i, dir) {
        at = (i + outfits.length) % outfits.length;
        var o = outfits[at], open = mystery || isUnlocked(o);
        img.removeAttribute('data-bw-src');                     // let the colour switch pair the new picture
        img.hidden = !open;
        if (open) {
          img.onerror = function () { img.hidden = true; lock.hidden = false; stage.classList.add('is-locked'); if (capText) capText.textContent = isAdmin() ? 'Admin view: this picture isn’t on the website yet.' : 'Picture coming soon.'; };
          img.setAttribute('src', o.src || c.action || c.pose.src);
        }
        lock.hidden = open;
        stage.classList.toggle('is-locked', !open);
        if (capName) {
          capName.textContent = open ? (o.name || 'Outfit') : '???';
          capText.textContent = open ? (o.caption || '') : unlockText(o.unlock);
          if (capCount) capCount.textContent = (at + 1) + ' / ' + outfits.length;
        }
        if (dir && !reduced()) { stage.classList.remove('swap-l', 'swap-r'); void stage.offsetWidth; stage.classList.add(dir > 0 ? 'swap-r' : 'swap-l'); }
      };
      show(0);
      if (many) {
        $('.cm-prev', cm).onclick = function () { show(at - 1, -1); };
        $('.cm-next', cm).onclick = function () { show(at + 1, 1); };
        var sx = null;
        stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener('touchend', function (e) {
          if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
          if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        });
      }
      cm.onkeydown = function (e) {
        if (!many || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1, 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1, -1); }
      };
      $('.cm-close', cm).onclick = function () { cm.close(); };
      img.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      document.documentElement.classList.add('modal-open');
      var showIt = function () { if (cm.showModal) cm.showModal(); else cm.setAttribute('open', ''); cm.scrollTop = 0; };
      if (!mystery) { showIt(); return; }
      // v22.1 (Hiruzen): his picture is loaded and decoded BEFORE the window opens, the window is drawn for a single
      // frame, and the cut starts on the very next one: faster than anyone can react.
      if (window.swapArt) window.swapArt(img);                  // switch to the colour picture now, so we wait for the right one
      var ready = img.decode ? img.decode() : new Promise(function (res) { if (img.complete) res(); else { img.onload = img.onerror = res; } });
      var fired = false, once = function () {
        if (fired) return; fired = true; clearTimeout(cutTimer);
        showIt();
        requestAnimationFrame(function () { requestAnimationFrame(cutOpen); });
      };
      ready.then(once, once); cutTimer = setTimeout(once, 3000);
    };
    /* Hiruzen: one clean diagonal cut (his left shoulder to his right hip, the same cut as Rin's), the window falls
       apart, glitches, and shuts before you can read anything. */
    var cutOpen = function () {
      if (!cm.open) return;
      if (reduced()) { cm.classList.add('is-glitch'); cutTimer = setTimeout(function () { cm.close(); }, 120); return; }
      var inner = $('.cm-inner', cm); if (!inner) return;
      var box = inner.getBoundingClientRect();
      var wrap = document.createElement('div'); wrap.className = 'cm-cut'; wrap.setAttribute('aria-hidden', 'true');
      wrap.style.width = box.width + 'px'; wrap.style.height = box.height + 'px';
      // the line runs from the top right corner to the bottom left (his left shoulder is on the reader's right)
      var a = inner.cloneNode(true), b = inner.cloneNode(true);
      a.className += ' cm-half cm-half-a'; b.className += ' cm-half cm-half-b';
      [a, b].forEach(function (h) { h.style.width = box.width + 'px'; h.style.height = box.height + 'px'; $$('[id]', h).forEach(function (n) { n.removeAttribute('id'); }); });
      var slash = document.createElement('span'); slash.className = 'cm-slash';
      var len = Math.hypot(box.width, box.height), ang = Math.atan2(box.height, -box.width) * 180 / Math.PI;
      slash.style.width = len + 'px'; slash.style.setProperty('--ang', ang + 'deg');
      wrap.appendChild(a); wrap.appendChild(b); wrap.appendChild(slash);
      cm.scrollTop = 0;
      inner.style.visibility = 'hidden';
      cm.appendChild(wrap);
      cm.classList.add('is-cut');
      cutTimer = setTimeout(function () {
        cm.classList.add('is-glitch');
        cutTimer = setTimeout(function () { cm.close(); }, 150);
      }, 50);
    };
    cm.addEventListener('click', function (e) { if (e.target === cm) cm.close(); });
    cm.addEventListener('close', function () {
      clearTimeout(cutTimer);
      document.documentElement.classList.remove('modal-open');
      cm.classList.remove('is-cut', 'is-glitch', 'is-mystery');
      cm.innerHTML = '';
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    });
    wirePose = function (c, card) {
      var pose = $('.pose', card); if (!pose) return;
      var v = arcView(c);                                  // the arc shown now (a later arc may not be a mystery)
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pose-btn';
      btn.setAttribute('aria-label', v.mystery ? 'Open the hooded stranger’s file' : 'Open ' + v.name + '’s action view: animated pose, outfits, stats and profile');
      pose.parentNode.insertBefore(btn, pose); btn.appendChild(pose);
      var tag = document.createElement('span'); tag.className = 'pose-tag'; tag.textContent = v.mystery ? 'Tap to open the file' : 'Tap for action view'; tag.setAttribute('aria-hidden', 'true');
      btn.appendChild(tag);
      btn.addEventListener('click', function () { opener = btn; openChar(c); });
    };
    CHARACTERS.forEach(function (c) { var card = document.getElementById(c.id); if (card) wirePose(c, card); });
  }
})();
