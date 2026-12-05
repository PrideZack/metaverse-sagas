/*
  WHAT'S NEW: the list on updates.html (newest first).
  Add a new entry at the TOP when you change the site:
  { version: "v12", date: "2026-11-20", title: "…", items: ["…", "…"], link: "page.html", linkText: "Try it" }
  A big update can be split into sections, and can have more than one button:
  { version: "v15", date: "…", title: "…",
    groups: [{ title: "Major updates", items: ["…"] }, { title: "Minor updates", items: ["…"] }],
    links: [{ href: "page.html", text: "Try it" }, { href: "other.html", text: "And this" }] }
*/
// UPDATES now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

(function () {
  var list = document.getElementById('updates');
  if (!list) return;
  var fmt = function (d) {
    var x = new Date(d + 'T00:00:00');
    return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  var ul = function (items) { return '<ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };
  // a list of changes, or sections of them ("Major updates", "Minor updates")
  var body = function (u) {
    if (!u.groups) return ul(u.items || []);
    return u.groups.map(function (g, k) {
      return '<section class="update-group update-group--' + (k === 0 ? 'major' : 'minor') + '"><h3>' + g.title + '</h3>' + ul(g.items) + '</section>';
    }).join('');
  };
  var buttons = function (u) {
    var l = u.links || (u.link ? [{ href: u.link, text: u.linkText || 'Take a look' }] : []);
    if (!l.length) return '';
    return '<p class="update-links">' + l.map(function (x) { return '<a class="btn" href="' + x.href + '">' + x.text + '</a>'; }).join('') + '</p>';
  };
  list.innerHTML = UPDATES.map(function (u, i) {
    return '<li class="update' + (i === 0 ? ' is-new' : '') + '" id="' + String(u.version).toLowerCase().replace(/[^a-z0-9.-]/g, '') + '"><p class="update-meta"><span class="update-ver">' + u.version + '</span>' +
      '<time class="update-date" datetime="' + u.date + '">' + fmt(u.date) + '</time></p>' +
      '<h2>' + u.title + '</h2>' + body(u) + buttons(u) + '</li>';
  }).join('');
})();

/* HELD BACK until colour mode is finished: merge this into the next update entry.
  {
    version: "v15",
    date: "2026-11-17",
    title: "The site in colour!",
    items: [
      "<strong>The new home banner in colour</strong>, with its crimson 3D title, and all five covers (manga, light novel, Shenanigans, the GO! GO! Book and Behind the Scenes) in full colour.",
      "<strong>Colour mode:</strong> the whole site now comes in colour, and every character has their own colour, taken from their clothes: Rin black (his hoodie), Eira navy blue (her pinafore), O-ji-san warm grey (his cardigan) and Hashi-san crimson (her coat lining). Each section wears one: Rin for the manga and light novel, Eira for the GO! GO! Book, Hashi-san for Characters and O-ji-san for Shenanigans.",
      "<strong>Colour character art:</strong> Rin, Eira, O-ji-san and Hashi-san now appear in full colour on their character files, with colour-coded profiles, action views and home cast cards.",
      "<strong>Sharper, fixed character art:</strong> every picture has been redone: bigger, crisper and with no more cut-off hands, shoes or feet. Each character now has three different poses: one on the home page, one on their file and one in the action view.",
      "<strong>True to height:</strong> on the home page the cast is shown at the same scale, so you can finally see how tall Hashi-san is next to Rin, Eira and O-ji-san.",
      "<strong>New in Behind the Scenes:</strong> the colour character designs, including the jester, Kuro-Tron, the bullies, the classmates and the drunk dudes.",
      "<strong>Prefer the classic manga look?</strong> Open Settings (the sliders button at the top right), then Display &gt; Colour &gt; Black &amp; white. The manga pages themselves always stay black and white, just like a printed volume."
    ],
    link: "characters.html",
    linkText: "Meet the cast in colour"
  },
*/
