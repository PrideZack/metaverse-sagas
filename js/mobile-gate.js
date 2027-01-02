/* v26 MOBILE GATE (The MetaVerse Sagas)
   The website is made for the DESKTOP view of a browser. A separate version for phones is being built, so until it is
   ready, any browser that isn't using its desktop view gets a "coming soon" screen instead of the site.
   - Blocked: browsers that report a mobile/tablet UI (Android phones and tablets, iPhones, iPods, other mobile browsers).
   - Allowed: computers, and any phone or tablet set to "Desktop site" / "Request desktop website" (their browser then
     reports a desktop UI). iPads report a desktop UI by default, so they are allowed too.
   - Testing: add ?mobilegate=1 to any address to see the screen on a computer, ?mobilegate=0 to skip it.
   This file must be the first script in <head>, so nothing of the site flashes up before the screen. */
(function () {
  var q = location.search, ua = navigator.userAgent || '';
  var force = /[?&]mobilegate=1\b/.test(q), skip = /[?&]mobilegate=0\b/.test(q);
  var uaMobile = /Android|iPhone|iPod|iPad|Mobile|Mobi|webOS|BlackBerry|BB10|IEMobile|Opera Mini|Kindle|Silk/i.test(ua);
  var chMobile = !!(navigator.userAgentData && navigator.userAgentData.mobile);
  if (skip || !(force || uaMobile || chMobile)) return;

  var root = document.documentElement;
  root.classList.add('mobile-gated');
  // hide the site at once; the screen is added as soon as <body> exists
  var st = document.createElement('style');
  st.textContent =
    '@font-face{font-family:"MG Marker";src:url("fonts/permanent-marker.woff2") format("woff2");font-display:swap}' +
    '@font-face{font-family:"MG Hand";src:url("fonts/shantell-sans-latin-600-normal.woff2") format("woff2");font-weight:600;font-display:swap}' +
    '@font-face{font-family:"MG Hand";src:url("fonts/shantell-sans-latin-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}' +
    'html.mobile-gated,html.mobile-gated body{margin:0;height:100%;overflow:hidden;background:#fff}' +
    'html.mobile-gated body>*:not(#mobile-gate){display:none!important}' +
    '#mobile-gate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;' +
      'box-sizing:border-box;background:#fff;color:#1d1d1f;font-family:"MG Hand","Comic Neue",system-ui,sans-serif;text-align:center;overflow:auto}' +
    '#mobile-gate .mgate-card{position:relative;max-width:420px;width:100%;border:2.5px solid #1d1d1f;border-radius:6px;padding:30px 22px 24px;margin-top:150px;' +
      'box-shadow:6px 6px 0 rgba(0,0,0,.14);background:#fff}' +
    '#mobile-gate .mgate-peek{position:absolute;right:-8px;top:-158px;width:150px;height:auto;pointer-events:none}' +
    '#mobile-gate .mgate-brand{margin:0 0 2px;font:400 .82rem/1.2 "MG Hand",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6b6b70}' +
    '#mobile-gate .mgate-ja{margin:0 0 18px;font-size:.78rem;color:#8a8a90}' +
    '#mobile-gate h1{margin:0 0 12px;font:400 2rem/1.05 "MG Marker","Permanent Marker",cursive;letter-spacing:.01em}' +
    '#mobile-gate p.mgate-text{margin:0 0 12px;font-size:1.02rem;line-height:1.45}' +
    '#mobile-gate .mgate-tip{margin:16px 0 0;padding:10px 12px;border:1.5px dashed #1d1d1f;border-radius:4px;font-size:.9rem;line-height:1.4;text-align:left}' +
    '#mobile-gate .mgate-tip b{font-weight:600}';
  (document.head || root).appendChild(st);

  function show() {
    if (document.getElementById('mobile-gate')) return;
    var g = document.createElement('div');
    g.id = 'mobile-gate';
    g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'mgate-h');
    g.innerHTML =
      '<div class="mgate-card">' +
        '<img class="mgate-peek" src="img/peek-rin.webp" alt="" aria-hidden="true">' +
        '<p class="mgate-brand">The MetaVerse Sagas</p><p class="mgate-ja" lang="ja">メタバース・サーガ</p>' +
        '<h1 id="mgate-h">The phone version is on its way!</h1>' +
        '<p class="mgate-text">We’re building a separate version of the website made just for phones.</p>' +
        '<p class="mgate-text">Until it’s ready, please visit on a computer.</p>' +
        '<p class="mgate-tip"><b>Can’t wait?</b> Open your browser’s menu and turn on <b>“Desktop site”</b> (on iPhone: <b>“Request Desktop Website”</b>), then reload.</p>' +
      '</div>';
    document.body.appendChild(g);
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
