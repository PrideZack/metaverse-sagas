/* v27 PHONE VERSION (The MetaVerse Sagas, phone preview)
   Loaded by js/phone-mode.js on phones and Android tablets only, after the page's own scripts have run.
   It rebuilds the page's frame for a phone, using the SAME content and the same pencil Final Cut look:
   - a top bar: logo (to Home), search, the notification bell and the menu button;
   - a slide-out menu (from the right) with every page of the site, the "Read the Final Cut" card and Settings;
   - search opens full screen;
   - Home: title art, continue reading + latest update, swipeable cover cards, reading streak and progress;
   - readers: "Swipe" (page by page, page curl kept) or "Scroll" (long strip), chosen in the reader's toolbar.
   Existing elements are MOVED, not copied, so search, the bell and Settings keep working exactly as on computers. */
(function () {
  var d = document, R = d.documentElement, $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  if (!R.classList.contains('phone') || $('#ph-bar')) return;
  var I = function (p) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  var ICON = {
    search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    menu: I('<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>'),
    close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
    gear: I('<path d="M3 6h11M18 6h3M3 12h4M11 12h10M3 18h13M20 18h1"/><circle cx="16" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    back: I('<path d="M15 5l-7 7 7 7"/>')
  };
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';

  /* ---------------- top bar ---------------- */
  var bar = d.createElement('header');
  bar.id = 'ph-bar'; bar.setAttribute('role', 'banner');
  bar.innerHTML =
    '<a class="ph-logo" href="index.html" aria-label="The MetaVerse Sagas, home">' +
      '<span class="ph-mark" aria-hidden="true"></span>' +
      '<span class="ph-name">The MetaVerse Sagas<small lang="ja">メタバース・サーガ</small></span></a>' +
    '<div class="ph-acts">' +
      '<button type="button" class="ph-btn ph-search-btn" aria-label="Search" aria-haspopup="dialog">' + ICON.search + '</button>' +
      '<span class="ph-bell-slot"></span>' +
      '<button type="button" class="ph-btn ph-menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="ph-drawer">' + ICON.menu + '</button>' +
    '</div>';
  d.body.insertBefore(bar, d.body.firstChild);
  // the real logo picture (the computer menu's brand mark) and the real bell
  var mark = $('.site-header .brand-mark');
  if (mark) { var mk = mark.cloneNode(true); mk.classList.add('ph-mark'); $('.ph-mark', bar).replaceWith(mk); }
  var bell = $('.topbar .tb-new');
  if (bell) { bell.classList.add('ph-btn'); $('.ph-bell-slot', bar).replaceWith(bell); }
  else $('.ph-bell-slot', bar).remove();

  /* ---------------- slide-out menu ---------------- */
  var nav = $('#site-nav'), drawer = d.createElement('div'), scrim = d.createElement('div');
  scrim.className = 'ph-scrim'; scrim.hidden = true;
  drawer.id = 'ph-drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-label', 'Menu');
  drawer.setAttribute('aria-hidden', 'true'); drawer.inert = true;
  var links = '';
  // v26.1: no Home item (the logo in the top bar goes Home), which makes room for Account under "The Site"
  var acctHtml = function (inner) { return '<button type="button" class="ph-acct" aria-haspopup="menu" aria-expanded="false">' + inner + '</button>'; };
  if (nav) Array.prototype.forEach.call(nav.children, function (el) {
    if (el.classList.contains('nav-group')) links += '<p class="ph-group">' + el.textContent + '</p>';
    else if (el.classList.contains('nav-account')) links += acctHtml(el.innerHTML);
    else if (el.tagName === 'A' && !/^(index\.html|\.\/|\/)?$/.test(el.getAttribute('href') || '')) links += '<a href="' + el.getAttribute('href') + '"' + (el.getAttribute('aria-current') ? ' aria-current="page"' : '') + '>' + el.innerHTML + '</a>';
  });
  var news = $('.sb-news');
  drawer.innerHTML =
    '<div class="ph-dhead"><span class="ph-dtitle">Menu</span>' +
      '<button type="button" class="ph-btn ph-close" aria-label="Close the menu">' + ICON.close + '</button></div>' +
    '<nav class="ph-nav" aria-label="Main">' + links + '</nav>' +
    (news ? '<a class="ph-news" href="' + news.getAttribute('href') + '">' + news.innerHTML + '</a>' : '') +
    '<button type="button" class="ph-settings">' + ICON.gear + '<span>Settings</span></button>';
  d.body.appendChild(scrim); d.body.appendChild(drawer);
  var menuBtn = $('.ph-menu-btn', bar);
  function setMenu(open) {
    if (open) { scrim.hidden = false; drawer.inert = false; }
    requestAnimationFrame(function () {
      R.classList.toggle('ph-menu-open', open);
      drawer.setAttribute('aria-hidden', String(!open)); menuBtn.setAttribute('aria-expanded', String(open));
    });
    if (open) setTimeout(function () { var c = $('.ph-close', drawer); c && c.focus(); }, 60);
    else { drawer.inert = true; setTimeout(function () { if (!R.classList.contains('ph-menu-open')) scrim.hidden = true; }, 260); }
  }
  // v27.1: right before a page-transition animation plays, the menu is shut at once (no slide-out), so it is never
  // seen on top of the animation. Links are caught first (window, capture phase: before js/pagefx.js sees the click);
  // any other transition is caught by the "fx-on" class js/shell.js puts on <html> while one plays.
  function snapShut() {
    if (!R.classList.contains('ph-menu-open')) return;
    R.classList.add('ph-menu-snap');
    R.classList.remove('ph-menu-open');
    drawer.setAttribute('aria-hidden', 'true'); menuBtn.setAttribute('aria-expanded', 'false');
    drawer.inert = true; scrim.hidden = true;
    void drawer.offsetWidth;
    setTimeout(function () { R.classList.remove('ph-menu-snap'); }, 50);
  }
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented) return;
    var h = a.getAttribute('href') || '';
    if (h.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(h) || a.target === '_blank') return;
    snapShut();
  }, true);
  new MutationObserver(function () { if (R.classList.contains('fx-on')) snapShut(); })
    .observe(R, { attributes: true, attributeFilter: ['class'] });
  menuBtn.addEventListener('click', function () { setMenu(true); });
  $('.ph-close', drawer).addEventListener('click', function () { setMenu(false); menuBtn.focus(); });
  scrim.addEventListener('click', function () { setMenu(false); });
  // Account (added by js/members.js when member accounts are on): opens Log in / Join, or the account menu
  var acctWire = function () {
    var b = $('.ph-acct', drawer), src = nav && $('.nav-account', nav);
    if (!b && src) {
      var grp = $$('.ph-nav > *', drawer), last = null, inSite = false;
      grp.forEach(function (k) { if (k.classList.contains('ph-group')) inSite = /the site/i.test(k.textContent); else if (inSite) last = k; });
      var tmp = d.createElement('div'); tmp.innerHTML = acctHtml(src.innerHTML); b = tmp.firstChild;
      if (last) last.parentNode.insertBefore(b, last.nextSibling); else $('.ph-nav', drawer).appendChild(b);
    }
    if (b && !b.dataset.wired) {
      b.dataset.wired = 1;
      b.addEventListener('click', function (e) { e.stopPropagation(); if (window.MVSAccount) window.MVSAccount.toggle(b); });
    }
  };
  acctWire();
  if (nav) new MutationObserver(acctWire).observe(nav, { childList: true });
  $('.ph-settings', drawer).addEventListener('click', function () {
    setMenu(false);
    var s = $('.site-header .settings-btn'); if (s) setTimeout(function () { s.click(); }, 200);
  });
  // swipe the menu closed (to the right)
  var sx = null;
  drawer.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  drawer.addEventListener('touchend', function (e) { if (sx != null && e.changedTouches[0].clientX - sx > 70) setMenu(false); sx = null; });

  /* ---------------- full-screen search ---------------- */
  var form = $('.topbar .tb-search'), sbox = d.createElement('div');
  sbox.id = 'ph-search'; sbox.setAttribute('role', 'dialog'); sbox.setAttribute('aria-modal', 'true'); sbox.setAttribute('aria-label', 'Search');
  sbox.hidden = true;
  sbox.innerHTML = '<div class="ph-shead"><button type="button" class="ph-btn ph-sback" aria-label="Close search">' + ICON.back + '</button><span class="ph-slot"></span></div>' +
    '<p class="ph-stip">Try “chapter 2”, “Eira”, “GO! GO!” or “soap”.</p>';
  d.body.appendChild(sbox);
  if (form) {
    $('.ph-slot', sbox).replaceWith(form);
    var inp = $('input', form); if (inp) inp.placeholder = 'Search chapters, issues, characters…';
  } else $('.ph-search-btn', bar).hidden = true;
  function setSearch(open) {
    sbox.hidden = !open; R.classList.toggle('ph-search-open', open);
    if (open && form) { var i = $('input', form); setTimeout(function () { i.focus(); if (i.value) i.dispatchEvent(new Event('input')); }, 30); }
  }
  $('.ph-search-btn', bar).addEventListener('click', function () { setSearch(true); });
  $('.ph-sback', sbox).addEventListener('click', function () { setSearch(false); });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!sbox.hidden) setSearch(false); else if (R.classList.contains('ph-menu-open')) setMenu(false);
  });
  // the results list always shows under the box while search is open (it isn't a pop-up here)
  if (form) {
    var tip = $('.ph-stip', sbox), list = $('.tb-results', form);
    new MutationObserver(function () { tip.hidden = !list.hidden; }).observe(list, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* ---------------- Home ---------------- */
  var home = $('main.home-dash > .wrap');
  if (home) {
    var ph = d.createElement('div'); ph.className = 'ph-home';
    var title = $('.hd-title', home), next = $('#hd-next'), latest = $('#latest'), stats = $('#hd-stats');
    if (title) ph.appendChild(title);
    // continue reading
    if (next) {
      var btn = $('.btn', next), lbl = $('.hd-label', next), h = $('.hd-h', next);
      var cont = btn && /continue/i.test(btn.textContent);
      if (lbl) lbl.textContent = cont ? 'Continue reading' : 'Start reading';
      if (h) h.remove();
      next.classList.add('ph-next'); ph.appendChild(next);
    }
    if (latest) { latest.classList.add('ph-latest'); ph.appendChild(latest); }
    // cover cards, swipeable
    var covers = $$('.hd-read .explore a.has-cover, .hd-more .explore a.has-cover', home);
    if (covers.length) {
      var sec = d.createElement('section'); sec.className = 'ph-covers'; sec.setAttribute('aria-labelledby', 'ph-covers-h');
      sec.innerHTML = '<div class="ph-sechead"><p class="hd-label" id="ph-covers-h">Read the Final Cut</p><span class="ph-swipe" aria-hidden="true">swipe ⟶</span></div><div class="ph-rail" role="list"></div><div class="ph-dots" aria-hidden="true"></div>';
      var rail = $('.ph-rail', sec), dots = $('.ph-dots', sec);
      covers.forEach(function (a, i) {
        a.setAttribute('role', 'listitem'); a.classList.add('ph-cover'); a.classList.remove('reveal', 'is-in');
        a.style.transitionDelay = '';
        rail.appendChild(a);
        var long = $('span:not(.ex-ja):not(.avail)', a); if (long) long.classList.add('ph-blurb');
        var dot = d.createElement('button'); dot.type = 'button';
        dot.setAttribute('aria-label', 'Show ' + (($('strong', a) || {}).textContent || 'cover ' + (i + 1)));
        dot.addEventListener('click', function () { goCover(i); });
        dots.appendChild(dot);
      });
      dots.removeAttribute('aria-hidden');
      // v27.1: which card is showing. The rail can't scroll the last card to the left edge, so "scrolled to the end"
      // counts as the last card (before, the last dot never lit up).
      var coverAt = function () {
        var max = rail.scrollWidth - rail.clientWidth, n = covers.length;
        if (rail.scrollLeft >= max - 6) return n - 1;
        var best = 0, bd = 1e9, pad = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
        covers.forEach(function (c, k) { var dd = Math.abs(c.offsetLeft - pad - rail.scrollLeft); if (dd < bd) { bd = dd; best = k; } });
        return best;
      };
      var goCover = function (k) {
        var pad = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
        var x = k === covers.length - 1 ? rail.scrollWidth : covers[k].offsetLeft - pad;
        rail.scrollTo({ left: x, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      };
      var setDot = function () {
        var n = coverAt();
        $$('button', dots).forEach(function (el, k) { el.classList.toggle('on', k === n); el.setAttribute('aria-current', k === n ? 'true' : 'false'); });
      };
      rail.addEventListener('scroll', setDot, { passive: true }); addEventListener('resize', setDot); setTimeout(setDot, 50);
      ph.appendChild(sec);
    }
    if (stats) { stats.classList.add('ph-stats'); ph.appendChild(stats); }
    home.insertBefore(ph, home.firstChild);
    R.classList.add('ph-is-home');
  }

  /* ---------------- readers: Swipe or Scroll ---------------- */
  function phoneModes(root) {
    $$('button[data-mode="page"], button[data-m="page"], button[data-ln-mode="page"]', root).forEach(function (b) {
      if (b.dataset.phDone) return; b.dataset.phDone = 1;
      b.innerHTML = '<span aria-hidden="true">⇆</span> Swipe';
      b.setAttribute('aria-label', 'Swipe: one page at a time');
    });
    $$('button[data-mode="scroll"], button[data-m="scroll"], button[data-ln-mode="scroll"]', root).forEach(function (b) {
      if (b.dataset.phDone) return; b.dataset.phDone = 1;
      b.innerHTML = '<span aria-hidden="true">⇅</span> Scroll';
      b.setAttribute('aria-label', 'Scroll: all pages in one long strip');
    });
    // "Book" (two pages side by side) doesn't fit a phone: if it was chosen on this device, fall back to Swipe
    $$('button[data-mode="book"][aria-pressed="true"], button[data-m="book"][aria-pressed="true"], button[data-m="book"].is-on', root).forEach(function (bk) {
      var p = bk.parentNode && $('button[data-mode="page"], button[data-m="page"]', bk.parentNode); if (p) p.click();
    });
  }
  phoneModes(d);
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { phoneModes(d); break; }
  }).observe(d.body, { childList: true, subtree: true });

  /* ---------------- v27.2/v27.3: all text at 78% (worked out from the real screens) ----------------
     "Same size to the eye": the Gensakusha's PC is a 16" 1920x1080 screen (Windows' recommended 125% scaling), read
     from ~50 cm; the phone is a Galaxy A54 5G (6.4", 384 CSS px wide), read from ~30 cm.
       PC:    16" 16:9 = 354 mm wide -> 1 CSS px = 354 / 1920 x 1.25 = 0.231 mm -> 17 px text = 3.92 mm at 500 mm
       Phone: 6.4" 19.5:9 = 68.1 mm wide -> 1 CSS px = 68.1 / 384 = 0.177 mm, at 300 mm
       Same angle: 3.92 / 500 = x x 0.177 / 300  ->  x = 13.3 px = 78% of 17 px.
     (If the PC runs at 100% scaling the answer is 10.6 px, too small to read, so 78% stays.) */
  var SCALE = 0.78;   // applied in css/phone.css (html.phone font-size) and js/phone-mode.js
  /* v27.3: the whole page's text is scaled at once (the base size in css/phone.css), so nothing is shrunk here
     any more: every text, heading, button and label ends up at the same 78%. */
  var shrinkText = function () {};

  /* ---------------- v27.1: Characters, a fighting-game select screen ----------------
     The chosen character stands big on a stage with their name plate; the faces sit in a roster bar fixed along the
     bottom of the screen; picking another face flashes the stage white and slams the name plate in. Under the stage,
     three tabs: Stats / Profile / Story. The computer page's own slider still does the switching (faces, swipes). */
  var castSlider = $('#cast-slider');
  if (castSlider) {
    R.classList.add('ph-is-chars');
    var roster = $('.char-jump');
    if (roster) { roster.classList.add('ph-roster'); d.body.appendChild(roster); }
    var TAB = 'stats';
    try { TAB = sessionStorage.getItem('phCharTab') || 'stats'; } catch (e) {}
    var GROUP = { 'Profile': 'profile', 'Appearance notes': 'profile', 'Personality': 'story', 'Backstory': 'story', 'Relationships': 'story' };
    var showTab = function (card, t) {
      $$('.ph-tab', card).forEach(function (b) { var on = b.dataset.tab === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      $$('.ph-panel', card).forEach(function (p) { p.hidden = p.dataset.tab !== t; });
    };
    var phoneSheet = function (card) {
      if ($('.ph-stage', card) || !$('.prose', card)) return;
      var side = $('.sheet-side', card), prose = $('.prose', card), id = card.id;
      var stage = d.createElement('div'); stage.className = 'ph-stage';
      var plate = d.createElement('div'); plate.className = 'ph-plate';
      var pose = $('.pose-btn', side) || $('.pose', side);
      if (pose) stage.appendChild(pose);
      stage.appendChild(plate);
      var panels = {}, tabs = d.createElement('div');
      tabs.className = 'ph-tabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'About this character');
      [['stats', 'Stats'], ['profile', 'Profile'], ['story', 'Story']].forEach(function (t) {
        var b = d.createElement('button'); b.type = 'button'; b.className = 'ph-tab'; b.dataset.tab = t[0]; b.textContent = t[1];
        b.id = 'ph-tab-' + id + '-' + t[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'ph-panel-' + id + '-' + t[0]);
        tabs.appendChild(b);
        var p = d.createElement('div'); p.className = 'ph-panel'; p.dataset.tab = t[0]; p.id = 'ph-panel-' + id + '-' + t[0];
        p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
        panels[t[0]] = p;
      });
      var stats = $('.stats', side); if (stats) panels.stats.appendChild(stats);
      var group = null;
      Array.prototype.slice.call(prose.children).forEach(function (el) {
        if (el.matches('h3.sheet-h')) group = GROUP[el.textContent.trim()] || 'story';
        if (!group) { if (el.matches('blockquote')) panels.profile.appendChild(el); else plate.appendChild(el); }
        else panels[group].appendChild(el);
      });
      Object.keys(panels).forEach(function (k) {
        if (!panels[k].children.length) panels[k].innerHTML = '<p class="ph-empty">Nothing here yet.</p>';
      });
      var fno = $('.file-no', plate); if (fno) { fno.classList.add('ph-fileno'); stage.appendChild(fno); }
      card.insertBefore(stage, card.firstChild);
      card.insertBefore(tabs, stage.nextSibling);
      card.insertBefore(panels.stats, tabs.nextSibling);
      card.insertBefore(panels.profile, panels.stats.nextSibling);
      card.insertBefore(panels.story, panels.profile.nextSibling);
      side.hidden = true; prose.hidden = true;
      showTab(card, TAB);
      shrinkText(card);
    };
    castSlider.addEventListener('click', function (e) {
      var b = e.target.closest('.ph-tab'); if (!b) return;
      TAB = b.dataset.tab; try { sessionStorage.setItem('phCharTab', TAB); } catch (er) {}
      $$('.profile', castSlider).forEach(function (c) { showTab(c, TAB); });
      dispatchEvent(new Event('resize'));                 // the slider re-measures the card's height
    });
    castSlider.addEventListener('keydown', function (e) {
      var b = e.target.closest('.ph-tab'); if (!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); e.stopPropagation();
      var all = $$('.ph-tab', b.parentNode), i = all.indexOf(b), n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      n.click(); n.focus();
    });
    var fixAll = function () { $$('.profile', castSlider).forEach(phoneSheet); dispatchEvent(new Event('resize')); };
    fixAll();
    // a card is drawn again when its arc changes or the admin view switches: build its phone layout again
    new MutationObserver(function (ms) {
      var again = ms.some(function (m) { return m.target.classList && m.target.classList.contains('profile') && m.type === 'childList'; });
      if (again) fixAll();
    }).observe($('.slider-track', castSlider), { childList: true, subtree: true });
    // the switch: flash + name plate slam (replaces the computer's slide)
    var lastOn = null;
    new MutationObserver(function () {
      var on = $('.profile.is-active', castSlider);
      if (!on || on === lastOn) return;
      var first = lastOn === null; lastOn = on;
      if (first) return;
      on.classList.remove('ph-flash'); void on.offsetWidth; on.classList.add('ph-flash');
      setTimeout(function () { on.classList.remove('ph-flash'); }, 700);
    }).observe($('.slider-track', castSlider), { attributes: true, subtree: true, attributeFilter: ['class'] });
    lastOn = $('.profile.is-active', castSlider);
  }

  /* the bar tucks away while scrolling down through a long page and comes back on the way up */
  var lastY = scrollY, tuck = false;
  addEventListener('scroll', function () {
    var y = scrollY, t = y > 120 && y > lastY + 4 ? true : (y < lastY - 4 || y < 60 ? false : tuck);
    if (t !== tuck) { tuck = t; R.classList.toggle('ph-tuck', tuck && !R.classList.contains('ph-menu-open')); }
    lastY = y;
  }, { passive: true });

  R.classList.add('ph-ready');
})();
