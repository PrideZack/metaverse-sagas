/* TMVS Studio v28 (2 Jan 2027): the website's layout.
   Computers: the name box at the top of the left menu and group tags, like the website's left menu.
   Phones: a menu button in the top bar (after ＋ and the bell) that slides the menu out from the right,
   like the website's phone version. The phone menu also holds what doesn't fit in the top bar:
   the clock, the time range, the lights, "Back to the website" and the account (with Log out).
   It only adds and moves things on the screen: everything still goes through studio.js. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var nav = d.getElementById('st-nav'), top = d.querySelector('.st-top'), tools = d.querySelector('.st-top-tools');
  if (!nav || !top || !tools) return;
  var PHONE = window.matchMedia('(max-width: 860px)');
  var SVG = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  var ICO = {
    menu: SVG('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    close: SVG('<path d="M6 6l12 12M18 6 6 18"/>'),
    back: SVG('<path d="M10 6 4 12l6 6M4.5 12H20"/>'),
    range: SVG('<rect x="3.5" y="5" width="17" height="15" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    bulb: SVG('<path d="M9 18.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>')
  };
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* --- the name box at the top of the menu (computers) --- */
  var logo = top.querySelector('.st-logo');
  if (logo) { var brand = logo.cloneNode(true); brand.classList.add('st-brand'); nav.insertBefore(brand, nav.firstChild); }

  /* --- group tags, like READ / EXPLORE / THE SITE on the website --- */
  function group(name, before) { var g = el('p', 'st-group', '<span>' + name + '</span>'); nav.insertBefore(g, before); return g; }
  var first = nav.querySelector('a[data-view="dashboard"]'), comm = nav.querySelector('a[data-view="comments"]'), crew = nav.querySelector('.st-crew');
  if (first) group('Studio', first);
  if (comm) group('Community', comm);

  /* --- phone menu: head (Menu + clock), tools, Back to the website, account --- */
  var head = el('div', 'st-dhead st-ph-only', '<span class="st-dtitle"><span>Menu</span></span><span class="st-clock st-dclock" aria-hidden="true"></span>');
  nav.insertBefore(head, brand ? brand.nextSibling : nav.firstChild);
  var toolsGroup = group('Tools', crew); toolsGroup.classList.add('st-ph-only');
  var origRange = d.getElementById('st-range');
  var rangeBox = el('label', 'st-dbtn st-ph-only', ICO.range + '<span>Time</span>');
  var rangeSel = d.createElement('select'); rangeSel.setAttribute('aria-label', 'Time range');
  if (origRange) {
    Array.prototype.forEach.call(origRange.options, function (o) { rangeSel.appendChild(new Option(o.text, o.value)); });
    rangeSel.addEventListener('change', function () { origRange.value = rangeSel.value; origRange.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  rangeBox.appendChild(rangeSel); nav.insertBefore(rangeBox, crew);
  var lightsBtn = d.getElementById('st-lights');
  var lightsBox = el('button', 'st-dbtn st-ph-only', ICO.bulb + '<span>Lights</span><span class="st-dstate"></span>'); lightsBox.type = 'button';
  lightsBox.addEventListener('click', function () { if (lightsBtn) lightsBtn.click(); syncLights(); });
  nav.insertBefore(lightsBox, crew);
  function syncLights() { var on = root.dataset.lights !== 'off'; lightsBox.querySelector('.st-dstate').textContent = on ? 'On' : 'Off'; lightsBox.setAttribute('aria-pressed', String(on)); }
  syncLights();
  new MutationObserver(syncLights).observe(root, { attributes: true, attributeFilter: ['data-lights'] });
  var back = el('a', 'st-dbtn st-dback st-ph-only', ICO.back + '<span>Back to the website</span>'); back.href = '../index.html';
  nav.insertBefore(back, crew);
  var acct = el('div', 'st-dacct st-ph-only'); nav.appendChild(acct); acct.hidden = true;
  var me = d.getElementById('st-me');
  function syncMe() {
    var av = me && me.querySelector('.st-av'), name = me && me.querySelector('span:not(.st-av)'), out = d.getElementById('st-logout');
    if (!av || !name) { acct.hidden = true; return; }
    acct.innerHTML = ''; acct.hidden = false;
    acct.appendChild(av.cloneNode(true));
    acct.appendChild(el('span', 'st-dname', '')).textContent = name.textContent;
    if (out) { var b = el('button', 'st-btn', 'Log out'); b.type = 'button'; b.addEventListener('click', function () { out.click(); }); acct.appendChild(el('span', '')).appendChild(b); }
  }
  if (me) { syncMe(); new MutationObserver(syncMe).observe(me, { childList: true, subtree: true }); }
  var dclock = head.querySelector('.st-dclock'), clock = d.getElementById('st-clock');
  function syncClock() { if (clock && dclock) dclock.textContent = clock.textContent; }
  syncClock(); setInterval(syncClock, 5000);

  /* --- the menu button (phones), after ＋ and the bell --- */
  var btn = el('button', 'st-iconbtn st-menubtn', ICO.menu); btn.type = 'button';
  btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'st-nav');
  tools.appendChild(btn);
  // phones, before logging in: a way back to the website from the top bar
  var siteBack = el('a', 'st-siteback', ICO.back + '<span>Website</span>'); siteBack.href = '../index.html'; tools.appendChild(siteBack);
  var scrim = el('div', 'st-scrim'); scrim.setAttribute('aria-hidden', 'true'); d.body.appendChild(scrim);

  function isOpen() { return root.classList.contains('st-menu-open'); }
  function setOpen(open, snap) {
    if (snap) root.classList.add('st-menu-snap');
    root.classList.toggle('st-menu-open', open);
    btn.innerHTML = open ? ICO.close : ICO.menu;
    btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close the menu' : 'Menu');
    if (PHONE.matches) nav.setAttribute('aria-hidden', String(!open)); else nav.removeAttribute('aria-hidden');
    if (open) { syncClock(); if (origRange) rangeSel.value = origRange.value; }
    if (snap) requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('st-menu-snap'); }); });
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!isOpen()); });
  scrim.addEventListener('click', function () { setOpen(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { setOpen(false); btn.focus(); } });
  // like the website: the menu snaps shut before the clapperboard plays
  nav.addEventListener('click', function (e) { if (isOpen() && e.target.closest('a')) setOpen(false, true); }, true);
  addEventListener('hashchange', function () { if (isOpen()) setOpen(false, true); });
  ['st-bell', 'st-create'].forEach(function (id) { var b = d.getElementById(id); if (b) b.addEventListener('click', function () { if (isOpen()) setOpen(false, true); }, true); });
  function onWidth() { if (!PHONE.matches && isOpen()) setOpen(false, true); if (PHONE.matches) nav.setAttribute('aria-hidden', String(!isOpen())); else nav.removeAttribute('aria-hidden'); }
  if (PHONE.addEventListener) PHONE.addEventListener('change', onWidth); else if (PHONE.addListener) PHONE.addListener(onWidth);
  onWidth();

  /* --- the computer layout puts the top bar beside the menu, but only while the menu is showing --- */
  function syncNav() { root.classList.toggle('st-has-nav', !nav.hidden); if (nav.hidden && isOpen()) setOpen(false, true); }
  syncNav(); new MutationObserver(syncNav).observe(nav, { attributes: true, attributeFilter: ['hidden'] });
})();
