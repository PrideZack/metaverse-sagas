/* Reader settings: loaded in <head> so they apply before the page is drawn. Saved in this browser only. */
/* New version check: when someone who visited an older version of the site comes back, their browser may still have
   old pictures saved. The first time they open this version, they pass through reset-cache.html once (which throws the
   old saved copies away) and come straight back, so nothing from the old site gets mixed in. Change BUILD whenever a new version is published. */
(function () {
  var BUILD = 'v18-2026-12-02';
  try {
    if (!/^https?:$/.test(location.protocol) || localStorage.getItem('mvsBuild') === BUILD) return;
    var returning = localStorage.length > 0;
    localStorage.setItem('mvsBuild', BUILD);
    if (!returning || localStorage.getItem('mvsBuild') !== BUILD) return;
    document.documentElement.style.visibility = 'hidden';            // don't flash the mixed-up page
    location.replace('/reset-cache.html?next=' + encodeURIComponent(location.pathname + location.search + location.hash));
  } catch (e) {}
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
  var defaults = { theme: 'system', colour: 'colour', text: 1, motion: 'system', textures: true, readerMode: 'page', direction: 'ltr', saveProgress: true };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('mvsPrefs') || '{}') || {}; } catch (e) {}
  var COLOUR_ART = [
    // e.g. 'kv-rin.webp', 'pose-rin.webp', 'action-rin.webp', 'face-rin.webp'
    'kv-banner.webp', 'cover-bts.webp', 'kv-base.webp', 'kv-rin.webp', 'kv-kigi.webp', 'kv-eira.webp', 'kv-hashi.webp', 'card-rin.webp', 'card-eira.webp', 'card-kigiraya.webp', 'card-kurosaki.webp', 'cover-manga.webp', 'cover-novel.webp', 'cover-shenanigans.webp', 'cover-gogo.webp',
    'pose-rin.webp', 'pose-eira.webp', 'pose-kigiraya.webp', 'pose-kurosaki.webp',
    'face-rin.webp', 'face-eira.webp', 'face-kigiraya.webp', 'face-kurosaki.webp',
    'photo-rin.webp', 'photo-eira.webp', 'photo-kigiraya.webp', 'photo-kurosaki.webp',
    'action-rin.webp', 'action-eira.webp', 'action-kigiraya.webp', 'action-kurosaki.webp'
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
  var COLOUR_ENABLED = true;
  window.COLOUR_ENABLED = COLOUR_ENABLED;
  var P = {};
  Object.keys(defaults).forEach(function (k) { P[k] = k in saved ? saved[k] : defaults[k]; });
  if (!COLOUR_ENABLED) P.colour = 'bw';
  window.PREFS = P;
  window.PREF_DEFAULTS = defaults;

  window.applyPrefs = function () {
    var r = document.documentElement;
    if (P.theme === 'light' || P.theme === 'dark') r.setAttribute('data-theme', P.theme); else r.removeAttribute('data-theme');
    r.setAttribute('data-colour', P.colour === 'bw' ? 'bw' : 'colour');
    r.setAttribute('data-section', SECTION);
    if (RUNNER) r.setAttribute('data-runner', RUNNER); else r.removeAttribute('data-runner');
    r.style.fontSize = (Number(P.text) || 1) * 100 + '%';
    var sysReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setAttribute('data-motion', P.motion === 'reduce' || (P.motion === 'system' && sysReduce) ? 'reduce' : 'full');
    r.setAttribute('data-textures', P.textures ? 'on' : 'off');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = P.theme === 'system' ? 'light dark' : P.theme;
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
