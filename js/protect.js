/*
  CONTENT PROTECTION for The MetaVerse Sagas.
  Blocks the easy ways to copy or save the pages: right-click, selecting text, copy and cut,
  dragging images out, long-press save on phones, save / print / view-source shortcuts, and printing.
  When the browser window loses focus (for example when a screen-snipping tool opens) or the
  Print Screen key is pressed, the page is blurred.
  Note: no website can completely stop screenshots or someone photographing their screen;
  this is a deterrent that stops casual copying.
*/
(function () {
  var d = document, root = d.documentElement, timer;
  function inField(t) { return t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]'); }

  ['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart'].forEach(function (type) {
    d.addEventListener(type, function (e) { if (!inField(e.target)) e.preventDefault(); }, true);
  });

  function shield(ms) {
    root.classList.add('is-shielded');
    clearTimeout(timer);
    if (ms) timer = setTimeout(function () { if (d.hasFocus() && !d.hidden) root.classList.remove('is-shielded'); }, ms);
  }
  function unshield() { clearTimeout(timer); root.classList.remove('is-shielded'); }
  function wipeClipboard() { try { if (navigator.clipboard) navigator.clipboard.writeText(''); } catch (e) {} }

  d.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'printscreen') { shield(1500); wipeClipboard(); }
    if (k === 'f12') e.preventDefault();
    if (mod && !e.shiftKey && 'scpxua'.indexOf(k) !== -1 && k.length === 1 && !inField(e.target)) e.preventDefault();
    if (mod && e.shiftKey && 'ijcs'.indexOf(k) !== -1 && k.length === 1) { e.preventDefault(); if (k === 's') shield(1500); }
    if (e.metaKey && e.shiftKey && '345'.indexOf(k) !== -1 && k.length === 1) shield(1500);
  }, true);
  d.addEventListener('keyup', function (e) {
    if ((e.key || '').toLowerCase() === 'printscreen') { shield(1500); wipeClipboard(); }
  }, true);

  addEventListener('blur', function () { shield(0); });
  addEventListener('focus', unshield);
  d.addEventListener('visibilitychange', function () { if (d.hidden) shield(0); else if (d.hasFocus()) unshield(); });
  addEventListener('beforeprint', function () { shield(0); });
  addEventListener('afterprint', unshield);

  // Images can't be dragged out of the page
  function lock(root) { (root.querySelectorAll ? root.querySelectorAll('img') : []).forEach(function (i) { i.draggable = false; }); }
  d.addEventListener('DOMContentLoaded', function () {
    lock(d);
    new MutationObserver(function (list) {
      list.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.tagName === 'IMG') n.draggable = false; else if (n.nodeType === 1) lock(n); }); });
    }).observe(d.body, { childList: true, subtree: true });
  });
})();
