/* v27 PHONE VERSION SWITCH (The MetaVerse Sagas, phone preview)
   Replaces js/mobile-gate.js as the first script in every page's <head>.
   - Phones and Android tablets (any browser that reports a mobile UI) get the PHONE VERSION:
     <html class="phone">, css/phone.css and js/phone.js.
   - Computers, iPads (they report a desktop UI) and phones set to "Desktop site" keep the computer version.
   - Testing on a computer: add ?phone=1 to an address (remembered in this tab) and ?phone=0 to go back. */
(function () {
  var q = location.search, ua = navigator.userAgent || '', root = document.documentElement, force = null;
  if (/[?&]phone=1\b/.test(q)) force = '1'; else if (/[?&]phone=0\b/.test(q)) force = '0';
  try {
    if (force) sessionStorage.setItem('mvsPhone', force); else force = sessionStorage.getItem('mvsPhone');
  } catch (e) {}
  var uaMobile = /Android|iPhone|iPod|Mobile|Mobi|webOS|BlackBerry|BB10|IEMobile|Opera Mini|Kindle|Silk/i.test(ua);
  var chMobile = !!(navigator.userAgentData && navigator.userAgentData.mobile);
  var on = force === '1' || (force !== '0' && (uaMobile || chMobile));
  if (!on) return;
  root.classList.add('phone');
  // v27.3: ALL text at 78% on phones (same size to the eye as the PC: see js/phone.js). css/phone.css sets the page's base
  // size to 78% x the A- / A+ setting (--ph-t), so every size built on it shrinks together. js/prefs.js writes that
  // setting as the page's font-size (e.g. "110%"); it is copied into --ph-t whenever it changes.
  var syncT = function () {
    var f = root.style.fontSize, t = /%$/.test(f) ? parseFloat(f) / 100 : 1;
    if (!(t > 0)) t = 1;
    if (root.style.getPropertyValue('--ph-t') !== String(t)) root.style.setProperty('--ph-t', String(t));
  };
  syncT();
  new MutationObserver(syncT).observe(root, { attributes: true, attributeFilter: ['style'] });
  var v = '27rel2';
  document.write('<link rel="stylesheet" href="css/phone.css?v=' + v + '" id="ph-css-early">');
  document.addEventListener('DOMContentLoaded', function () {
    var early = document.getElementById('ph-css-early');
    if (early) document.head.appendChild(early);   // move it after the site's styles
    var s = document.createElement('script'); s.src = 'js/phone.js?v=' + v; document.body.appendChild(s);
  });
})();
