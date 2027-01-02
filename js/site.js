/*
  SITE SETTINGS — change your name, email and contact details here, once.
  They appear in the footer and on the About page of every page.
*/
var SITE = {
  author: "Pride Mukome",
  email: "metaversesagas@gmail.com",

  // CONTACT AND SOCIALS: shown on the About page under "Contact and follow us".
  // To change one, edit its address. To hide one, set it to "".
  contact: {
    phone:     "+263 77 747 4831",
    whatsapp:  "",                                    // the WhatsApp channel is switched off
    instagram: "https://www.instagram.com/metaverse_saga",
    tiktok:    "https://www.tiktok.com/@meta.verse.saga",
    rinEira:   "https://www.tiktok.com/@rintomura6",   // Rin & Eira's TikTok: cool edits
    youtube:   "https://youtu.be/lESAUiaEYQI",
    website:   "https://metaverse-sagas.xyz/"
  },

  // LATEST UPDATE banner on the home page.
  // Change these when you post something new. Set text to "" to hide the banner.
  latest: {
    date: "2027-01-02",                      // year-month-day
    text: "The Final Cut is here: everything redrawn in pencil. Manga Chapter 01 (pages 1–25), the light novel's first half, GO! GO! Book 1 and Shenanigans #1–3 are up now, and the website has a new phone version.",
    link: "read.html?ch=1",                    // where the button goes ("" for no button)
    linkText: "Read the Final Cut"
  }
};

document.querySelectorAll('[data-author]').forEach(function (el) { el.textContent = SITE.author; });
document.querySelectorAll('[data-email]').forEach(function (el) {
  el.textContent = SITE.email;
  el.setAttribute('href', 'mailto:' + SITE.email);
});
(function () {
  var box = document.getElementById('latest');
  var u = SITE.latest;
  if (!box || !u || !u.text) return;
  var when = '';
  if (u.date) {
    var d = new Date(u.date + 'T00:00:00');
    if (!isNaN(d)) when = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  box.querySelector('.latest-date').textContent = when;
  box.querySelector('.latest-text').textContent = u.text;
  var a = box.querySelector('.latest-link');
  if (u.link) { a.href = u.link; a.textContent = u.linkText || 'Read now'; } else { a.remove(); }
  box.hidden = false;
})();

// About page: the contact cards and the "share our website" box
(function () {
  var list = document.getElementById('contact-list');
  var c = SITE.contact || {};
  if (!list) return;
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
  var I = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var ICONS = {
    phone: I('<path d="M6.6 3.5l2.6 4-1.7 2.2c1.1 2.4 2.9 4.2 5.3 5.3l2.2-1.7 4 2.6-1.1 3.3c-.3.8-1.1 1.3-2 1.2C9.6 19.6 4.4 14.4 3.6 8.1c-.1-.9.4-1.7 1.2-2z"/>'),
    email: I('<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 6.5l8.5 7 8.5-7"/>'),
    whatsapp: I('<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z"/><path d="M9 8.5c0 3.3 2.2 6 5.6 6.6l1-1.6-2-1-1 1c-1.2-.5-2.1-1.4-2.6-2.6l1-1-1-2z"/>'),
    instagram: I('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1"/>'),
    tiktok: I('<path d="M13.5 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3"/><path d="M13.5 3.5c.5 2.6 2.3 4.3 5 4.6"/>'),
    rineira: I('<path d="M13.5 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3"/><path d="M13.5 3.5c.5 2.6 2.3 4.3 5 4.6"/>'),
    youtube: I('<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.2v5.6l4.8-2.8z"/>'),
    website: I('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5S14.4 18.1 12 20.5M12 3.5C9.6 5.9 8.5 8.8 8.5 12s1.1 6.1 3.5 8.5"/>')
  };
  var short = function (u) { return String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); };
  var cards = [];
  if (c.phone) cards.push({ k: 'phone', label: 'Call or text', value: c.phone, href: 'tel:' + c.phone.replace(/[^+\d]/g, ''), act: 'Call' });
  if (SITE.email) cards.push({ k: 'email', label: 'Email', value: SITE.email, href: 'mailto:' + SITE.email, act: 'Send an email' });
  if (c.whatsapp) cards.push({ k: 'whatsapp', label: 'WhatsApp channel', value: 'The MetaVerse Sagas', href: c.whatsapp, act: 'Follow the channel', ext: true });
  if (c.instagram) cards.push({ k: 'instagram', label: 'Instagram', value: '@' + short(c.instagram).split('/').pop(), href: c.instagram, act: 'Follow on Instagram', ext: true });
  if (c.tiktok) cards.push({ k: 'tiktok', label: 'TikTok', value: short(c.tiktok).split('/').pop(), href: c.tiktok, act: 'Follow on TikTok', ext: true });
  if (c.rinEira) cards.push({ k: 'rineira', label: 'Cool edits: Rin & Eira on TikTok', value: short(c.rinEira).split('/').pop(), href: c.rinEira, act: 'Watch the edits', ext: true });
  if (c.youtube) cards.push({ k: 'youtube', label: 'YouTube', value: 'The MetaVerse Sagas', href: c.youtube, act: 'Watch on YouTube', ext: true });
  list.innerHTML = cards.map(function (x) {
    return '<li><a class="contact-card contact-card--' + x.k + '" href="' + esc(x.href) + '"' + (x.ext ? ' target="_blank" rel="noopener"' : '') + '>' +
      '<span class="contact-icon">' + ICONS[x.k] + '</span><span class="contact-text"><small>' + esc(x.label) + '</small><strong>' + esc(x.value) + '</strong>' +
      '<em>' + esc(x.act) + (x.ext ? ' <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span>' : '') + '</em></span></a></li>';
  }).join('');
  // share the website
  var box = document.getElementById('share-site');
  if (!box || !c.website) { if (box) box.hidden = true; return; }
  box.querySelector('.share-icon').innerHTML = ICONS.website;
  var link = box.querySelector('.share-url');
  link.href = c.website; link.textContent = short(c.website);
  var note = box.querySelector('.share-note');
  var copyBtn = box.querySelector('[data-copy]'), shareBtn = box.querySelector('[data-share]');
  function said(t) { note.textContent = t; clearTimeout(said.t); said.t = setTimeout(function () { note.textContent = ''; }, 2500); }
  copyBtn.addEventListener('click', function () {
    var done = function () { said('Link copied. Paste it anywhere to share.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.website).then(done, fallback); else fallback();
    function fallback() {
      var t = document.createElement('textarea'); t.value = c.website; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) { said('Select the link above and copy it.'); }
      t.remove();
    }
  });
  if (navigator.share) {
    shareBtn.hidden = false;
    shareBtn.addEventListener('click', function () {
      navigator.share({ title: 'The MetaVerse Sagas', text: 'Read The MetaVerse Sagas (Tomura Chronicles) free: the Final Cut manga and more.', url: c.website }).catch(function () {});
    });
  }
})();

document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

// Keep sticky bars lined up with the header on every screen size.
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  // v26d: on computers the header is the full-height left menu, so nothing sits above the page: the bar height is ~0 there (1px: other scripts treat 0 as "not set")
  function setBar() { document.documentElement.style.setProperty('--bar-h', (matchMedia('(min-width: 1181px)').matches ? 1 : header.offsetHeight) + 'px'); }
  setBar();
  window.addEventListener('resize', setBar);
})();

// Panels slide in as you scroll. Only things that start below the screen are
// animated, so nothing flickers on load. Skipped if the visitor prefers less motion.
document.addEventListener('DOMContentLoaded', function () {
  if (!('IntersectionObserver' in window)) return;
  if (document.documentElement.getAttribute('data-motion') === 'reduce') return;
  var items = document.querySelectorAll('.section h2, .format, .quote, .cast > a, .more-link, .glossary, .chapter-nav, .about-panel, .explore > a, .gogo-entry, .bts-section, .member');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) {
    if (el.getBoundingClientRect().top < innerHeight) return;
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    if (el.matches('.cast > a, .format, .explore > a, .member')) el.style.transitionDelay = (sib % 4) * 90 + 'ms';
    el.classList.add('reveal');
    io.observe(el);
  });
});
