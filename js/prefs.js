/* Reader settings: loaded in <head> so they apply before the page is drawn. Saved in this browser only. */
/* New version check: when someone who visited an older version of the site comes back, their browser may still have
   old pictures saved. The first time they open this version, they pass through reset-cache.html once (which throws the
   old saved copies away) and come straight back, so nothing from the old site gets mixed in. Change BUILD whenever a new version is published. */
(function () {
  var BUILD = 'v26-2027-01-02';   // v26 Final Cut + phone version release
  try {
    if (!/^https?:$/.test(location.protocol) || localStorage.getItem('mvsBuild') === BUILD) return;
    var returning = localStorage.length > 0;
    localStorage.setItem('mvsBuild', BUILD);
    if (!returning || localStorage.getItem('mvsBuild') !== BUILD) return;
    document.documentElement.style.visibility = 'hidden';            // don't flash the mixed-up page
    location.replace('/reset-cache.html?next=' + encodeURIComponent(location.pathname + location.search + location.hash));
  } catch (e) {}
})();
/* v21: MEMBERS ONLY. The whole website is for members: until someone has an account and is logged in, every page shows
   only the join / log in window (js/members.js draws it and opens the page once they're in). This part runs first, in
   <head>, so the page is never shown to someone who isn't logged in, not even for a moment. Someone who was logged in
   last time sees the page straight away while js/members.js checks that the log-in is still good.
   Open to everyone: account.html (where the email links land), privacy.html (the rules people agree to), reset-cache.html. */
(function () {
  var r = document.documentElement;
  if (/\/(account|privacy|reset-cache)(\.html)?$/.test(location.pathname) || /^\/studio\//.test(location.pathname)) return;
  var known = false;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!/^sb-.+-auth-token$/.test(k)) continue;
      var v = JSON.parse(localStorage.getItem(k) || 'null');
      if (v && (v.refresh_token || (v.currentSession && v.currentSession.refresh_token))) known = true;
    }
    if (localStorage.getItem('mvsMember') !== '1') known = false;    // logged in, but hadn't finished joining yet
  } catch (e) {}
  if (known) return;
  // v26.2 guest access: a visitor without an account sees the website; only Behind the Scenes and What's new stay shut,
  // and the readers are hidden until js/members.js puts its "Members only" card there (or lets a member in).
  r.classList.add('mv-guest');
  var reading = /\/novel-\d{2,3}(\.html)?$/.test(location.pathname) ||
    (/\/(read|shenanigans)(\.html)?$/.test(location.pathname) && /[?&]ch=/.test(location.search)) ||
    (/\/gogo(\.html)?$/.test(location.pathname) && /[?&]book=/.test(location.search));
  if (reading) r.classList.add('mv-reader-locked');
  if (!/\/(behind-the-scenes|updates)(\.html)?$/.test(location.pathname)) return;
  r.classList.add('mv-gated');
  // If the log-in service can't be reached at all, say so instead of leaving a blank page.
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (!r.classList.contains('mv-gated') || document.querySelector('.mv-gate')) return;
      var g = document.createElement('div'); g.className = 'mv-gate mv-gate--down';
      g.innerHTML = '<div class="mv-gate-card"><div class="mv-gate-top"><span class="brand-mark" aria-hidden="true">M</span>' +
        '<span class="brand-text">The MetaVerse Sagas</span></div><div class="mv-gate-body"><h1>Can\u2019t reach the log-in service</h1>' +
        '<p>The MetaVerse Sagas is for members, and we couldn\u2019t check your account just now. Check your internet connection and try again.</p>' +
        '<p><button type="button" class="btn btn-primary" onclick="location.reload()">Try again</button></p></div></div>';
      document.body.appendChild(g);
    }, 12000);
  });
})();
/* Smoother loading: pictures further down the page (loading="lazy") fade in when they arrive instead of popping in.
   A picture that is already there when it is added to the page is shown straight away. */
(function () {
  var r = document.documentElement;
  if (!document.addEventListener || !window.MutationObserver) return;
  r.classList.add('img-fade');
  function mark(i) { if (i.classList && !i.classList.contains('is-in')) i.classList.add('is-in'); }
  function done(e) { var t = e.target; if (t && t.tagName === 'IMG') mark(t); }
  document.addEventListener('load', done, true);
  document.addEventListener('error', done, true);
  function check(i) { if (i.complete) mark(i); }
  function sweep() { Array.prototype.forEach.call(document.querySelectorAll('img[loading="lazy"]:not(.is-in)'), check); }
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType !== 1) return;
        if (n.tagName === 'IMG') check(n); else if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('img'), check);
      });
    });
  }).observe(r, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', sweep);
  addEventListener('load', function () { sweep(); setTimeout(sweep, 3000); });
})();
(function () {
  // v26d: one theme only, the light pencil-on-paper look. There is no dark theme and no Theme setting.
  var defaults = { colour: 'bw', text: 1, motion: 'system', textures: true, readerMode: 'page', direction: 'ltr', saveProgress: true };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('mvsPrefs') || '{}') || {}; } catch (e) {}
  var COLOUR_ART = [
    // e.g. 'kv-rin.webp', 'pose-rin.webp', 'action-rin.webp', 'face-rin.webp'
    'kv-banner.webp', 'cover-bts.webp', 'kv-base.webp', 'kv-rin.webp', 'kv-kigi.webp', 'kv-eira.webp', 'kv-hashi.webp', 'card-rin.webp', 'card-eira.webp', 'card-kigiraya.webp', 'card-kurosaki.webp', 'cover-manga.webp', 'cover-novel.webp', 'cover-shenanigans.webp', 'cover-gogo.webp',
    'pose-rin.webp', 'pose-eira.webp', 'pose-kigiraya.webp', 'pose-kurosaki.webp', 'pose-hiruzen.webp',
    'face-rin.webp', 'face-eira.webp', 'face-kigiraya.webp', 'face-kurosaki.webp',
    'photo-rin.webp', 'photo-eira.webp', 'photo-kigiraya.webp', 'photo-kurosaki.webp',
    'action-rin.webp', 'action-eira.webp', 'action-kigiraya.webp', 'action-kurosaki.webp', 'action-hiruzen.webp'
  ];
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var SECTION = /^gogo/.test(page) ? 'eira' : /^characters/.test(page) ? 'hashi' : /^shenanigans/.test(page) ? 'kigiraya' : 'rin';
  // Characters page: it takes the colour of whoever ran across the screen to get here (the character transition),
  // and that colour also outlines the page. Rin = black, Eira = navy, O-ji-san = warm grey, Hashi-san = crimson.
  var RUNNER = null;
  if (/^characters/.test(page)) {
    try { RUNNER = sessionStorage.getItem('chDash') || localStorage.getItem('chDashLast'); } catch (e) {}
    RUNNER = { rin: 'rin', eira: 'eira', kigiraya: 'kigiraya', kurosaki: 'hashi' }[RUNNER] || null;
    if (RUNNER) SECTION = RUNNER;
  }
  /* COLOUR SWITCH: colour mode is switched OFF until the colour art is finished.
     To turn it on: set COLOUR_ENABLED to true (the Colour setting then reappears in Settings). */
  var COLOUR_ENABLED = false;   // v26 Final Cut: the website is black-and-white pencil only
  window.COLOUR_ENABLED = COLOUR_ENABLED;
  var P = {};
  Object.keys(defaults).forEach(function (k) { P[k] = k in saved ? saved[k] : defaults[k]; });
  if (!COLOUR_ENABLED) P.colour = 'bw';
  /* v26d: the Animations and Pencil shading settings were removed, so older saved choices no longer apply.
     Animations follow the device (a device set to reduce motion still gets the calm version); pencil shading is always on. */
  P.motion = 'system'; P.textures = true;
  window.PREFS = P;
  window.PREF_DEFAULTS = defaults;

  window.applyPrefs = function () {
    var r = document.documentElement;
    r.removeAttribute('data-theme');                      // left over from older versions
    r.setAttribute('data-colour', P.colour === 'bw' ? 'bw' : 'colour');
    r.setAttribute('data-section', SECTION);
    if (RUNNER) r.setAttribute('data-runner', RUNNER); else r.removeAttribute('data-runner');
    r.style.fontSize = (Number(P.text) || 1) * 100 + '%';
    var sysReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setAttribute('data-motion', P.motion === 'reduce' || (P.motion === 'system' && sysReduce) ? 'reduce' : 'full');
    r.setAttribute('data-textures', P.textures ? 'on' : 'off');
  };
  window.savePrefs = function () {
    try { localStorage.setItem('mvsPrefs', JSON.stringify(P)); } catch (e) {}
    window.applyPrefs();
    swapArt(document);
  };
  window.applyPrefs();

  /* COLOUR ART: in colour mode, a picture img/NAME is swapped for img/colour/NAME when NAME is listed here.
     To add one: put the coloured picture in img/colour/ with the SAME file name, then add the name below.
     Manga pages are never swapped (they stay black and white). */
  function swapArt(root) {
    if (!root || !root.querySelectorAll) return;
    var colour = P.colour !== 'bw';
    var imgs = root.tagName === 'IMG' ? [root] : root.querySelectorAll('img');
    Array.prototype.forEach.call(imgs, function (img) {
      var src = img.getAttribute('src') || '';
      var bw = img.getAttribute('data-bw-src');
      if (!bw) {
        var m = /^img\/([^\/?#]+)$/.exec(src);
        if (!m || COLOUR_ART.indexOf(m[1]) < 0) return;
        bw = src; img.setAttribute('data-bw-src', bw);
      }
      var want = colour ? bw.replace(/^img\//, 'img/colour/') : bw;
      if (src !== want) img.setAttribute('src', want);
    });
  }
  window.swapArt = swapArt;
  // Outfit pictures (v22) register their colour versions here, e.g. addColourArt('outfit-rin-hospital.webp').
  window.addColourArt = function (name) { if (name && COLOUR_ART.indexOf(name) < 0) COLOUR_ART.push(name); };
  document.addEventListener('DOMContentLoaded', function () {
    swapArt(document);
    if (window.MutationObserver) new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'attributes') {           // a script changed a picture: forget the old pairing
          var s = m.target.getAttribute('src') || '';
          if (!/^img\/colour\//.test(s)) m.target.removeAttribute('data-bw-src');
          swapArt(m.target);
        } else m.addedNodes.forEach(function (n) { if (n.nodeType === 1) swapArt(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  });
})();
