/* v26d LAYOUT (Gensakusha, 2026-12-26): the left menu's extras, the top bar search, the reader's own
   progress log (this device only) and the Home dashboard. Loaded on every page after site.js.
   Nothing here is sent anywhere: progress lives in localStorage ('mvsLog') and is only kept when
   "Remember where I stopped reading" is on in Settings. */
(function () {
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); };
  var P = window.PREFS || {};
  var KEEP = P.saveProgress !== false;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
  var I = function (p) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    flame: I('<path d="M12 21c-3.9 0-6.5-2.7-6.5-6.2 0-3.9 3.3-5.7 3.9-9.8 2.4 1.6 3.4 3.9 3.2 6 1-.5 1.8-1.5 2.1-2.8 1.9 1.7 3.8 4 3.8 6.6 0 3.5-2.6 6.2-6.5 6.2z"/>'),
    pages: I('<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5M9 11h6M9 14.5h6M9 18h4"/>'),
    target: I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
    resume: I('<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.6v6.8l5.4-3.4z"/>'),
    manga: I('<path d="M3.5 5.5h7v13h-7zM13.5 5.5h7v13h-7z"/><path d="M3.5 12h7M13.5 9.5h7M17 9.5v9"/>'),
    novel: I('<path d="M12 6.5c-2-1.4-4.6-2-8-2v13c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2v-13c-3.4 0-6 .6-8 2z"/><path d="M12 6.5v13"/>'),
    gogo: I('<path d="M9 3.5h6M10 3.5v5L5 18a1.8 1.8 0 0 0 1.6 2.5h10.8A1.8 1.8 0 0 0 19 18l-5-9.5v-5"/><path d="M7.5 14.5h9"/>'),
    shen: I('<circle cx="12" cy="12" r="8.5"/><path d="M8.2 14.2c1 1.5 2.3 2.2 3.8 2.2s2.8-.7 3.8-2.2M9 9.5h.01M15 9.5h.01"/>'),
    cast: I('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M15.5 14.2c2.6-.3 4.6 1.3 5 4.3"/>'),
    bell: I('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    spark: I('<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6-5.6-1.9 5.6-1.9z"/>')
  };

  /* ---------------- progress log ---------------- */
  var LOG_KEY = 'mvsLog';
  function load() { try { return JSON.parse(localStorage.getItem(LOG_KEY) || 'null') || {}; } catch (e) { return {}; } }
  var LOG = load(); LOG.read = LOG.read || {}; LOG.days = LOG.days || []; LOG.seen = LOG.seen || {};
  var rawSet = Storage.prototype.setItem;
  function save() { try { rawSet.call(localStorage, LOG_KEY, JSON.stringify(LOG)); } catch (e) {} }
  function today() { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function markDay() { var k = today(); if (LOG.days[LOG.days.length - 1] !== k) { LOG.days.push(k); LOG.days = LOG.days.slice(-90); } }
  // every reader already saves "where you stopped" under *Progress; the log keeps the furthest point of each chapter
  Storage.prototype.setItem = function (key, value) {
    rawSet.apply(this, arguments);
    if (this !== window.localStorage || !/^(manga|shenanigans|gogo|novel)Progress$/.test(key)) return;
    try {
      var v = JSON.parse(value), src = key.replace('Progress', '');
      if (src === 'novel') { var k = 'novel:' + v.file, f = v.frac || 0; if (!(LOG.read[k] >= f)) LOG.read[k] = Math.min(1, f); }
      else { var k2 = src + ':' + v.ch, p = v.p || 0; if (!(LOG.read[k2] >= p)) LOG.read[k2] = p; }
      markDay(); save();
    } catch (e) {}
  };
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  if (KEEP) {
    LOG.seen[page] = 1;
    if (page === 'gogo' && /[?&]book=\d/.test(location.search)) LOG.seen['gogo-book'] = 1;
    markDay(); save();
  }

  /* ---------------- data helpers ---------------- */
  var M = window.MANGA || [], N = window.NOVEL || [], S = window.SHENANIGANS || [];
  var GG = (window.GOGO && window.GOGO.entries) || [];
  var ready = function (list) { return list.filter(function (c) { return c.pages && c.pages.length; }); };
  function readPages(src, list) { return ready(list).reduce(function (a, c) { return a + Math.min(LOG.read[src + ':' + c.number] || 0, c.pages.length); }, 0); }
  function totalPages(list) { return ready(list).reduce(function (a, c) { return a + c.pages.length; }, 0); }
  function chFrac(src, c) { return c.pages && c.pages.length ? Math.min(1, (LOG.read[src + ':' + c.number] || 0) / c.pages.length) : 0; }
  function novFrac(c) { return c.file ? (LOG.read['novel:' + c.file] || 0) : 0; }
  function streak() {
    var set = {}; LOG.days.forEach(function (k) { set[k] = 1; });
    var n = 0, t = new Date();
    if (!set[today()]) t.setDate(t.getDate() - 1);
    for (;;) { var k = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); if (!set[k]) break; n++; t.setDate(t.getDate() - 1); }
    var wk = 0, w = new Date(); for (var i = 0; i < 7; i++) { var kk = w.getFullYear() + '-' + ('0' + (w.getMonth() + 1)).slice(-2) + '-' + ('0' + w.getDate()).slice(-2); if (set[kk]) wk++; w.setDate(w.getDate() - 1); }
    return { days: n, week: wk };
  }
  function saved(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function resume() {   // the last place this visitor stopped, if any
    var m = saved('mangaProgress'), mc = m && M.find(function (c) { return c.number === m.ch && c.pages.length; });
    var n = saved('novelProgress'), nc = n && N.find(function (c) { return c.file && c.file === n.file; });
    var s = saved('shenanigansProgress'), sc = s && S.find(function (c) { return c.number === s.ch && c.pages.length; });
    var opts = [];
    if (mc && !m.done && m.p > 1 && m.p < mc.pages.length) opts.push({ t: m.t || 0, href: 'read.html?ch=' + m.ch + '&p=' + m.p, what: 'Manga · Chapter ' + m.ch, sub: 'Page ' + m.p + ' of ' + mc.pages.length });
    if (nc && n.frac > 0.03 && n.frac < 0.97) opts.push({ t: n.t || 0, href: nc.file + (typeof n.block === 'number' ? '#b' + n.block : ''), what: 'Light novel · Chapter ' + nc.number, sub: Math.round(n.frac * 100) + '% read' });
    if (sc && !s.done && s.p > 1 && s.p < sc.pages.length) opts.push({ t: s.t || 0, href: 'shenanigans.html?ch=' + s.ch + '&p=' + s.p, what: 'Shenanigans · Issue ' + s.ch, sub: 'Page ' + s.p + ' of ' + sc.pages.length });
    opts.sort(function (a, b) { return b.t - a.t; });
    return opts[0] || null;
  }

  /* ---------------- left menu: the "latest update" card above Settings ---------------- */
  (function () {
    var wrap = $('.site-header .wrap'), tools = $('.site-header .header-tools');
    if (!wrap || !tools) return;
    var u = window.SITE && SITE.latest;
    if (u && u.text) {
      var a = d.createElement('a'); a.className = 'sb-news'; a.href = u.link || 'updates.html';
      a.innerHTML = ICON.spark + '<span><strong>' + esc(u.linkText || 'What’s new') + '</strong><small>' + esc(u.text) + '</small></span>';
      tools.parentNode.insertBefore(a, tools);
    }
  })();

  /* ---------------- top bar: search ---------------- */
  (function () {
    var form = $('.tb-search'); if (!form) return;
    var input = $('input', form), list = $('.tb-results', form);
    var IDX = [
      ['Home', 'index.html', 'Page'], ['The manga', 'read.html', 'Page'],
      ['Characters', 'characters.html', 'Page'], ['The GO! GO! Book', 'gogo.html', 'Page'], ['Shenanigans', 'shenanigans.html', 'Page'],
      ['Behind the Scenes', 'behind-the-scenes.html', 'Page'], ['About', 'about.html', 'Page'], ['Community rules', 'privacy.html#rules', 'Page'], ['What’s new', 'updates.html', 'Page'],
      ['Members', 'account.html', 'Page'], ['Privacy and community rules', 'privacy.html', 'Page'],
      ['Rin Tomura', 'characters.html#rin', 'Character'], ['Eira Kuro', 'characters.html#eira', 'Character'],
      ['Kigiraya Sakura (O-ji-san)', 'characters.html#kigiraya', 'Character'], ['Kurosaki Hashirama (Hashi-san)', 'characters.html#kurosaki', 'Character'],
      ['Hiruzen Kaguya', 'characters.html#hiruzen', 'Character'], ['How it’s made', 'about.html#how-its-made', 'About']
    ];
    M.forEach(function (c) { if (c.pages.length) IDX.push(['Chapter ' + c.number + ': ' + c.title, 'read.html?ch=' + c.number, 'Manga']); });
    N.forEach(function (c) { if (c.file) IDX.push(['Chapter ' + c.number + ': ' + c.title, c.file, 'Light novel']); });
    S.forEach(function (c) { if (c.pages.length) IDX.push(['Issue ' + c.number + ': ' + c.title, 'shenanigans.html?ch=' + c.number, 'Shenanigans']); });
    GG.forEach(function (c, i) { IDX.push([c.title, 'gogo.html?book=' + (i + 1), 'GO! GO! Book']); });
    var on = -1, hits = [];
    function norm(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'!?.:,()-]/g, ' '); }
    function show() {
      var q = norm(input.value).trim();
      if (!q) { list.hidden = true; return; }
      var words = q.split(/\s+/);
      hits = IDX.filter(function (r) { var h = norm(r[0] + ' ' + r[2]); return words.every(function (w) { return h.indexOf(w) > -1; }); }).slice(0, 8);
      on = hits.length ? 0 : -1;
      list.innerHTML = hits.length ? hits.map(function (r, i) { return '<li><a href="' + esc(r[1]) + '"' + (i === on ? ' class="is-on"' : '') + '>' + esc(r[0]) + '<small>' + esc(r[2]) + '</small></a></li>'; }).join('')
        : '<li class="tb-none">Nothing found. Try “chapter 2”, “Eira” or “soap”.</li>';
      list.hidden = false;
    }
    function move(n) { var as = list.querySelectorAll('a'); if (!as.length) return; on = (on + n + as.length) % as.length; as.forEach(function (a, i) { a.classList.toggle('is-on', i === on); }); }
    input.addEventListener('input', show);
    input.addEventListener('focus', show);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Escape') { list.hidden = true; input.blur(); }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (hits[on]) location.href = hits[on][1]; });
    d.addEventListener('click', function (e) { if (!form.contains(e.target)) list.hidden = true; });
    d.addEventListener('keydown', function (e) { if (e.key === '/' && !/input|textarea|select/i.test((e.target.tagName || ''))) { e.preventDefault(); input.focus(); } });
    // a dot on the bell while the newest update is less than two weeks old
    // v26.1: only until the visitor has opened What's new (the bell itself now shows the notifications)
    var bell = $('.tb-new'), u = window.SITE && SITE.latest, seen = '';
    try { seen = localStorage.getItem('mvsNewsSeen') || ''; } catch (e) {}
    if (u && u.date && /^updates$/.test(page)) { try { localStorage.setItem('mvsNewsSeen', u.date); } catch (e) {} seen = u.date; }
    if (bell && u && u.date && seen < u.date && (Date.now() - new Date(u.date + 'T00:00:00')) < 14 * 864e5) bell.classList.add('has-new');
  })();

  /* ---------------- Home dashboard ---------------- */
  var dash = d.getElementById('hd-stats');
  if (!dash) return;

  // v26 release (Gensakusha, 2 Jan 2027): a badge on each Home cover card saying what is available right now.
  // Worked out from data/library.js, so it stays right as Final Cut pages are added.
  (function () {
    var two = function (n) { return ('0' + n).slice(-2); };
    var span = function (list, one, many, fmt) {
      var n = list.map(function (x) { return x; });
      if (!n.length) return '';
      return n.length === 1 ? one + ' ' + fmt(n[0]) : many + ' ' + fmt(n[0]) + '–' + fmt(n[n.length - 1]);
    };
    var rm = ready(M), txt = {};
    if (rm.length) {
      var last = rm[rm.length - 1], lp = Math.max(0, last.pages.length - 1);      // page 001 is the cover
      txt['read.html'] = span(rm.map(function (c) { return c.number; }), 'Ch', 'Ch', two) +
        (rm.length === 1 && lp ? ' · pages 1–' + lp : '');
    }
    var rn = N.filter(function (c) { return c.file; });
    if (rn.length) txt['novel.html'] = span(rn.map(function (c) { return c.number; }), 'Ch', 'Ch', two) +
      (rn[rn.length - 1].part ? ' · ' + rn[rn.length - 1].part : '');
    var rg = []; GG.forEach(function (c, i) { if (c.pages && c.pages.length) rg.push(i + 1); });
    if (rg.length) txt['gogo.html'] = span(rg, 'Book', 'Books', String);
    var rs = ready(S).map(function (c) { return c.number; });
    if (rs.length) txt['shenanigans.html'] = span(rs, 'Issue', 'Issues', String);
    Array.prototype.forEach.call(d.querySelectorAll('.home-dash .explore a.has-cover'), function (a) {
      var t = txt[a.getAttribute('href')]; if (!t || a.querySelector('.avail')) return;
      var b = d.createElement('span'); b.className = 'avail';
      b.innerHTML = '<small>Available now</small>' + esc(t);
      a.insertBefore(b, a.firstChild);
    });
  })();
  var mRead = readPages('manga', M), mTot = totalPages(M);
  var sRead = readPages('shenanigans', S), sTot = totalPages(S);
  var nDone = N.filter(function (c) { return c.file; }), nSum = nDone.reduce(function (a, c) { return a + novFrac(c); }, 0);
  var parts = [mTot ? mRead / mTot : 0, nDone.length ? nSum / nDone.length : 0, sTot ? sRead / sTot : 0];
  var overall = Math.round((parts[0] + parts[2]) / 2 * 100);
  var st = streak(), r = resume();

  // three number cards
  dash.innerHTML =
    '<div class="card hd-stat"><span class="hd-ic">' + ICON.flame + '</span><div class="hd-stat-body"><small>Reading streak</small>' +
      '<div class="hd-big">' + st.days + '<em>' + (st.days === 1 ? 'day' : 'days') + '</em></div></div><span class="hd-note">' + st.week + ' active ' + (st.week === 1 ? 'day' : 'days') + ' this week</span></div>' +
    '<div class="card hd-stat"><span class="hd-ic">' + ICON.pages + '</span><div class="hd-stat-body"><small>Manga pages read</small>' +
      '<div class="hd-big">' + mRead + '<em>/ ' + mTot + '</em></div><div class="hd-bar"><span data-w="' + (mTot ? mRead / mTot * 100 : 0) + '"></span></div></div></div>' +
    '<div class="card hd-stat"><span class="hd-ic">' + ICON.target + '</span><div class="hd-stat-body"><small>Story progress</small>' +
      '<div class="hd-big">' + overall + '<em>%</em></div></div><span class="hd-note">Manga and Shenanigans</span></div>';

  // getting started
  var steps = [
    ['read.html?ch=1', 'Read your first page of the manga', mRead > 0],
    ['characters.html', 'Meet the cast on the Characters page', !!LOG.seen.characters],
    ['gogo.html?book=1', 'Open the GO! GO! Book', !!LOG.seen['gogo-book']],
    ['shenanigans.html?ch=1', 'Laugh at a Shenanigans issue', sRead > 0]
  ];
  var box = $('#hd-steps'), doneN = steps.filter(function (s) { return s[2]; }).length;
  var hidden = false; try { hidden = localStorage.getItem('hdStepsHidden') === '1'; } catch (e) {}
  if (hidden || doneN === steps.length) box.hidden = true;
  else {
    $('#hd-steps-count').textContent = doneN + ' of ' + steps.length;
    $('#hd-steplist').innerHTML = steps.map(function (s, i) { return '<li class="hd-step' + (s[2] ? ' is-done' : '') + '"><a href="' + s[0] + '"><span class="hd-num">' + (i + 1) + '</span><span>' + esc(s[1]) + '</span></a></li>'; }).join('');
    $('#hd-hide').addEventListener('click', function () { box.hidden = true; try { rawSet.call(localStorage, 'hdStepsHidden', '1'); } catch (e) {} });
  }

  // momentum
  var C = 2 * Math.PI * 62;
  $('#hd-ring').innerHTML = '<svg viewBox="0 0 150 150" aria-hidden="true"><circle class="r-bg" cx="75" cy="75" r="62"/><circle class="r-fg" cx="75" cy="75" r="62" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + (C * (1 - overall / 100)).toFixed(1) + '"/></svg>' +
    '<div><b>' + overall + '%</b><small>overall</small></div>';
  var nRead = nDone.filter(function (c) { return novFrac(c) > 0.97; }).length;
  $('#hd-mom-text').innerHTML = (mRead + sRead + nSum > 0)
    ? 'You’ve read <b>' + mRead + ' of ' + mTot + '</b> manga pages and <b>' + sRead + ' of ' + sTot + '</b> Shenanigans pages on this device.'
    : 'Nothing read yet on this device. Start with chapter 1 and your progress will show up here.';
  function row(done, label, sub, pct, next) {
    return '<li' + (done ? ' class="is-done"' : '') + '><span class="hd-dot">' + (done ? '✓' : '') + '</span><span><strong>' + esc(label) + '</strong><small>' + esc(sub) + '</small></span><span class="hd-pct">' + (next ? 'Next' : pct + '%') + '</span></li>';
  }
  var rows = '', flagged = false;
  ready(M).forEach(function (c) {
    var f = chFrac('manga', c), isNext = !flagged && f < 0.97; if (isNext) flagged = true;
    rows += row(f >= 0.97, 'Manga · Chapter ' + c.number, c.title, Math.round(f * 100), isNext && f === 0);
  });
  rows += row(sTot > 0 && sRead >= sTot, 'Shenanigans', ready(S).filter(function (c) { return chFrac('shenanigans', c) >= 0.97; }).length + ' of ' + ready(S).length + ' issues finished', Math.round(parts[2] * 100), false);
  $('#hd-rows').innerHTML = rows;

  // up next
  var nx = null;
  if (r) nx = { href: r.href, tag: r.what.split(' · ')[0], title: r.what.split(' · ')[1], sub: r.sub, btn: 'Continue' };
  if (!nx) { var c1 = ready(M).find(function (c) { return chFrac('manga', c) < 0.97; }); if (c1) nx = { href: 'read.html?ch=' + c1.number, tag: 'Manga · Chapter ' + c1.number, title: c1.title, sub: (c1.status || c1.pages.length + ' pages') + ' · free to read', btn: chFrac('manga', c1) ? 'Continue' : 'Start chapter', img: c1.cover }; }
  if (!nx) { var s1 = ready(S).find(function (c) { return chFrac('shenanigans', c) < 0.97; }); if (s1) nx = { href: 'shenanigans.html?ch=' + s1.number, tag: 'Shenanigans · Issue ' + s1.number, title: s1.title, sub: s1.pages.length + ' pages of gags', btn: 'Read the issue', img: 'shenanigans/' + ('00' + s1.number).slice(-3) + '/thumb.webp' }; }
  if (!nx) { var n1 = nDone.find(function (c) { return novFrac(c) < 0.97; }); if (n1) nx = { href: n1.file, tag: 'Light novel · Chapter ' + n1.number, title: n1.title, sub: 'About ' + Math.max(1, Math.round(n1.words / 230)) + ' minutes', btn: 'Start reading', img: 'img/cover-novel.webp' }; }
  if (!nx) nx = { href: 'updates.html', tag: 'All caught up', title: 'You’ve read everything so far!', sub: 'See what’s coming next on the What’s new page.', btn: 'What’s new', img: 'img/cover-manga.webp' };
  if (!nx.img) { var mm = /ch=(\d+)/.exec(nx.href); var cc = mm && M.find(function (c) { return c.number === +mm[1]; }); nx.img = cc && cc.cover ? cc.cover : 'img/cover-manga.webp'; }
  $('#hd-next').innerHTML = '<div class="hd-cardtop"><div><p class="hd-label">Up next</p><h2 class="hd-h">Today’s pick</h2></div></div>' +
    '<div class="hd-next-art"><img decoding="async" src="' + esc(nx.img) + '" alt=""></div>' +
    '<div class="hd-next-body"><span class="hd-tag">' + esc(nx.tag) + '</span><h3>' + esc(nx.title) + '</h3><p>' + esc(nx.sub) + '</p><a class="btn btn-primary" href="' + esc(nx.href) + '">' + esc(nx.btn) + '</a></div>';

  // animate the bars and the ring once they're on screen
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    d.querySelectorAll('.hd-bar span[data-w]').forEach(function (s) { s.style.width = s.dataset.w + '%'; });
    var fg = $('#hd-ring .r-fg'); if (fg) fg.style.strokeDashoffset = fg.dataset.off;
  }); });
})();

// v26d-3: the left menu goes slightly see-through while a page transition plays
(function () {
  var R = document.documentElement;
  var FX = /(^|\s)(ln-turn|home-burst|mg-slam|ch-dash|gg-zap|sh-climb|sh-land|bs-curtain|ab-seal|up-boom|pv-curtain)(\s|-|$)/;
  var ST = /(^|\s)(ln-enter|home-enter|mg-enter|ch-enter|bts-enter|ab-enter|up-enter|pv-enter|gg-enter|gg-pop|gg-zapping|sh-drag|ab-thud)(\s|$)/;
  function has(el) {
    for (var c = el && el.firstElementChild; c; c = c.nextElementSibling) if (typeof c.className === 'string' && FX.test(c.className)) return true;
    return false;
  }
  function check() {
    var on = ST.test(R.className) || has(R) || has(document.body);
    if (on !== R.classList.contains('fx-on')) R.classList.toggle('fx-on', on);
  }
  var mo = new MutationObserver(check);
  mo.observe(R, { attributes: true, attributeFilter: ['class'], childList: true });
  if (document.body) mo.observe(document.body, { childList: true });
  check();
})();

// v26d-4: each page has its own background picture (img/bg/), shown softly behind everything
(function () {
  var BG = {                 // page -> picture; a page is added here once its picture is approved
    'index.html': 'img/bg/bg-home.webp',
    'read.html': 'img/bg/bg-manga.webp',
    'novel.html': 'img/bg/bg-novel.webp',
    'gogo.html': 'img/bg/bg-gogo.webp',
    'shenanigans.html': 'img/bg/bg-shenanigans.webp',
    'characters.html': 'img/bg/bg-characters.webp',
    'behind-the-scenes.html': 'img/bg/bg-bts.webp',
    'updates.html': 'img/bg/bg-updates.webp',
    'about.html': 'img/bg/bg-about.webp',
    'account.html': 'img/bg/bg-account.webp',
    'privacy.html': 'img/bg/bg-privacy.webp'
  };
  // v26.1: the live host serves pages without ".html" (/read, /characters), so the name is put back before looking it up
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.[a-z0-9]+$/.test(page)) page += '.html';
  page = page.replace(/^novel-0\d\.html$/, 'novel.html');
  var src = BG[page];
  if (!src) return;
  src = (window.__ASSET && window.__ASSET[src]) || src;
  var apply = function () { document.body.style.setProperty('--page-bg', 'url("' + new URL(src, location.href).href + '")'); document.body.classList.add('has-page-bg'); };
  var im = new Image(); im.onload = apply; im.src = src;   // only once it has loaded, so a missing picture never shows as a blank
})();

