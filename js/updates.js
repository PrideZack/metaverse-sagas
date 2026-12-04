/*
  WHAT'S NEW: the list on updates.html (newest first).
  Add a new entry at the TOP when you change the site:
  { version: "v12", date: "2026-11-20", title: "…", items: ["…", "…"], link: "page.html", linkText: "Try it" }
  A big update can be split into sections, and can have more than one button:
  { version: "v15", date: "…", title: "…",
    groups: [{ title: "Major updates", items: ["…"] }, { title: "Minor updates", items: ["…"] }],
    links: [{ href: "page.html", text: "Try it" }, { href: "other.html", text: "And this" }] }
*/
var UPDATES = [
  {
    version: "v19",
    date: "2026-12-04",
    title: "Version 19: notifications",
    items: [
      "<strong>The bell 🔔:</strong> members now get notifications at the top of every page: when someone replies to your comment or @mentions you, when the TMVS team replies to you, when a new chapter or issue comes out, and when the team has news.",
      "<strong>Straight to the comment:</strong> tap a reply notification and the comments open with that comment highlighted, right on the page it’s about.",
      "<strong>You choose:</strong> switch each kind of notification on or off in My account. The number on the bell shows in your browser tab too."
    ],
    links: [
      { href: "account.html#notifications", text: "Notification settings" }
    ]
  },
  {
    version: "v18.1",
    date: "2026-12-03",
    title: "Shenanigans Issue #6: There Are 2 Rins?",
    items: [
      "<strong>Shenanigans Issue #6, “There Are 2 Rins?”:</strong> Rin is still stuck with his cast (in a GAG skit!) when the panel border rips open and out steps Flippy: another Rin, one who knows he’s in a manga. Two Rins, one fourth wall, and a contest only one of them can win. Then Flippy snaps his fingers, and for one panel, fiction stops. Six pages, including the cover.",
      "Where did Rin’s crutches go? Nobody knows. Read it again."
    ],
    links: [
      { href: "shenanigans.html?ch=6", text: "Read Issue #6" }
    ]
  },
  {
    version: "v18",
    date: "2026-12-02",
    title: "Version 18: become an official member",
    items: [
      "<strong>Free membership:</strong> join The MetaVerse Sagas with your email, an email sign-in link, Google or Discord. Members must be 13 or older.",
      "<strong>Like your favourite pages:</strong> every manga and Shenanigans page now has a heart under it, and so does every chapter, issue, light novel chapter and update.",
      "<strong>Comments:</strong> tell us what you thought at the end of every chapter, or comment on a single page. Reply to other readers, and hide spoilers ||like this||.",
      "<strong>Share:</strong> send any page or chapter to a friend on WhatsApp, Facebook, X, Telegram or by email, or copy the link.",
      "<strong>My account:</strong> your profile, everything you’ve liked and commented on, and your settings. Read the new <a href=\"privacy.html\">privacy and community rules</a> page too."
    ],
    links: [
      { href: "account.html", text: "Join free" },
      { href: "read.html?ch=1", text: "Like your favourite page" }
    ]
  },
  {
    version: "v17",
    date: "2026-12-01",
    title: "Version 17: manga Chapter 02 and light novel Chapter 03",
    items: [
      "<strong>Manga Chapter 02, “Never Stay Down”:</strong> all 60 pages. Five drunk salarymen (told as a 1960s superhero show, sound effects and all), a teacher who was watching the whole time, a hospital bill nobody pays, a spar nobody was allowed to see, a bottle cap with an antenna, and a piggyback ride home. With an omake at Hashi-san’s apartment, translation notes, and a brand-new front and back cover.",
      "<strong>Light novel Chapter 03, “Rin’s Training Arc Part I”:</strong> a week stuck in bed, a stranger in black who lands like a superhero, the worst first aid of Eira’s life, and a deal with O-ji-san that sends Rin away for two whole years. Plus an omake on the roof, and a Japanese lesson at the end.",
      "Light novel Chapter 02 now links to its manga version and straight on to Chapter 03."
    ],
    links: [
      { href: "read.html?ch=2", text: "Read manga Chapter 02" },
      { href: "novel-03.html", text: "Read light novel Chapter 03" }
    ]
  },
  {
    version: "v16",
    date: "2026-11-19",
    title: "Version 16: GO! GO! 2 and light novel Chapter 02",
    items: [
      "<strong>GO! GO! 2 – Origins:</strong> Eira-sensei’s history class. Where the Stat System came from (a very confused Creator was involved), the first six Stat Users, the Human Perfectionist Project, the Laboratory Incident, and the Sect War that broke the world. Fourteen pages, with a cheat sheet at the back, and half of it blacked out (for exclusivity).",
      "<strong>Light novel Chapter 02, “Never stay down”:</strong> five drunk salarymen, a teacher who was watching the whole time, a hospital bill nobody pays, and a Japanese lesson at the end. Read it page by page or as one long scroll.",
      "Chapter 01 of the light novel now links straight to Chapter 02."
    ],
    links: [
      { href: "gogo.html?book=2", text: "Open GO! GO! 2" },
      { href: "novel-02.html", text: "Read Chapter 02" }
    ]
  },
  {
    version: "v15",
    date: "2026-11-19",
    title: "Version 15: a new issue, new art, new ways to read",
    groups: [
      {
        title: "Major updates",
        items: [
          "<strong>Shenanigans Issue #5, “The Layers Of Rin”:</strong> it’s minus twenty, there’s a blizzard, and Eira is on day 31 of her Yeti hunt. So why is Rin sitting on a park bench in shorts? Meet the A.C.H.O., and keep an eye on Rin’s temperature. Six pages, including the cover.",
          "<strong>A brand-new home banner:</strong> the title stands huge in 3D across the home page, with Rin trying (and failing) to balance on top of it, Eira taking notes, O-ji-san ready to catch him and Hashi-san leaning on the end, enjoying the show. The cast is shown true to height, so you can finally see how tall Hashi-san is.",
          "<strong>All-new character art:</strong> every character picture has been redone, bigger, crisper and with no more cut-off hands, shoes or feet. Each of the cast has three poses (home page, character file and action view), picture-day photos for the profile circles, and both black-and-white and full-colour versions. The manga, the light novel, Shenanigans, the GO! GO! Book and Behind the Scenes each have their own cover too.",
          "<strong>Real page turns and Book view:</strong> in the manga, Shenanigans, the light novel and the GO! GO! Book, pages curl over like real paper. Grab a corner or the outer edge and turn it yourself (let go halfway and it falls back), and covers swing open like a hard cover. On computers, the new Book button shows two pages side by side like an open book.",
          "<strong>A new way to read the light novel:</strong> the chapter is now a book with its own front and back cover. Every page fits your screen (a two-page spread on computers), and you can read page by page or as one long scroll, in full screen, with eight text sizes. In colour mode, every character’s lines wear their own colour.",
          "<strong>A chapter menu for the manga:</strong> the manga opens on its cover and a list of chapters (with a Continue button if you’ve started reading), and each chapter opens in its own reader.",
          "<strong>Page transitions:</strong> every part of the site now has its own way in. Manga panels slam onto the screen, a random member of the cast dashes across on the way to the characters (Rin tumbles, Eira flies her homemade jetpack, O-ji-san power-walks, Hashi-san is just a blur), Rin tries to climb in to Shenanigans and drags the page down with him, Eira’s SHRINKER Mk.1 zaps the page into a dot on the way to the GO! GO! Book, stage curtains close (with the whole cast peeking out) on the way to Behind the Scenes, and the About page gets stamped with the studio’s seal.",
          "<strong>Behind the Scenes, rebuilt:</strong> browse by type (model sheets, early art, later designs, the first draft, page drafts or the manuscripts) or by group (Rin, Eira, O-ji-san, Hashi-san, the whole cast, the supporting cast, Chapter 01 pages, tests). Only the collection you choose is shown, so the page is much quicker to scroll, and the address remembers it so you can share a link straight to it.",
          "<strong>Contact and follow us:</strong> the About page now has all our contact details: phone, email, our WhatsApp channel, Instagram, TikTok and YouTube, plus a button to copy or share the website link."
        ]
      },
      {
        title: "Minor updates",
        items: [
          "<strong>Bend the page from the middle:</strong> in the manga, Shenanigans, the light novel and the GO! GO! Book you can now grab a page by the middle of its edge (not just a corner) and it bends around the middle of the page, tilting as you move up or down. On computers, pointing at the edge lifts it a little.",
          "<strong>Smoother on phones and computers:</strong> every animation is smoother, page transitions now work properly on phones (their pictures are fetched in the background, so nothing pops in half way through), the next page starts loading as soon as you touch or hover over a link, pictures further down the page fade in instead of popping in, and the site’s styles and scripts load straight from your browser on repeat visits. If your phone has animations turned down, you can turn them back on for this site in Settings > Animations > Full.",
          "<strong>Switching between Scroll and Page by page</strong> in the manga and Shenanigans now starts each mode fresh, so the two never get mixed up, and you land on the page you were reading.",
          "<strong>Tidier pages:</strong> the repeated list of links at the bottom of every page is gone (the menu at the top has them all).",
          "<strong>This page arrives with a bang:</strong> open What’s new from anywhere on the site and a comic explosion announces the latest additions before the page appears.",
          "<strong>A better picture viewer</strong> in Behind the Scenes: a film strip of every picture in the collection, zoom (buttons, pinch, double-tap or double-click, Ctrl + mouse wheel) with drag to look around, and Home / End keys to jump to the first or last picture.",
          "<strong>List or Grid:</strong> the manga, Shenanigans, light novel and GO! GO! Book lists can be shown as a list or as a grid of covers, and your choice is remembered. Shenanigans and the GO! GO! Book open on their own list of issues and books (GO! GO! 2 - Origins is on the way).",
          "<strong>Rin’s comments:</strong> whenever Rin falls on the way to Shenanigans, somebody has something to say about it, and there are dozens of comments, so you’ll keep getting new ones before any repeat.",
          "<strong>Character files</strong> show each picture large and centred in its frame, and in colour mode the character page takes on the colour of whoever ran you there.",
          "<strong>Phone fixes:</strong> pages in the GO! GO! Book and the light novel fit small screens (so you can drag them to turn), tidier reader toolbars on small phones, nothing spills off the side of the page any more, and bigger tap targets for a few small links.",
          "<strong>Fixes:</strong> links to a particular page (like “Read the new pages”) also work in Scroll mode, Chapter 01 shows its full title “Somebody Has To Fix It”, and broken links land on a proper “page not found” page."
        ]
      }
    ],
    links: [
      { href: "shenanigans.html?ch=5", text: "Read Issue #5" },
      { href: "characters.html", text: "Meet the cast" },
      { href: "behind-the-scenes.html", text: "Go behind the scenes" },
      { href: "about.html#contact", text: "Contact us" }
    ]
  },
  {
    version: "v14",
    date: "2026-11-16",
    title: "Shenanigans Issue #4: “Rin vs. Soap”",
    items: [
      "<strong>New issue!</strong> Eira asks Rin one simple question: when did he last take a bath? The excuses begin… and the universe has opinions.",
      "Six pages, including the cover. Choose Issue #4 from the issue list or use Next issue after Issue #3."
    ],
    link: "shenanigans.html?ch=4",
    linkText: "Read Issue #4"
  },
  {
    version: "v12",
    date: "2026-11-16",
    title: "Chapter 01 is complete!",
    items: [
      "<strong>“Somebody Has To Fix It” is finished:</strong> all 74 pages of Chapter 01 are now up to read for free, from page 54 to the very last page.",
      "<strong>New pages:</strong> Hashi-san’s question, Rin’s promise, the walk home with Eira, the drunks outside the bar… and the omake “Meanwhile, at Home” with Kigiraya.",
      "<strong>Translation Notes and Credits</strong> close the chapter, followed by the back cover.",
      "<strong>Coming next:</strong> Chapter 02 is already over 80% drafted, and GO! GO! 2: Origins is on the way."
    ],
    link: "read.html?ch=1&p=55",
    linkText: "Read the new pages"
  },
  {
    version: "v11.2",
    date: "2026-11-10",
    title: "Shenanigans Issue #3: “Rin’s Future”",
    items: [
      "The newly printed third issue of Shenanigans is now available to read online.",
      "Six pages, including the approved cover. Choose Issue #3 from the issue list or use Next issue after Issue #2."
    ],
    link: "shenanigans.html?ch=3",
    linkText: "Read Issue #3"
  },
  {
    version: "v11.1",
    date: "2026-11-09",
    title: "New action poses, a working phone menu and faster pages",
    items: [
      "<strong>New action poses</strong> in the character action view: Rin’s fist-pump, Eira holding her notebook, Hashi-san striding out through the smoke and Kigiraya showing off.",
      "<strong>Phone menu fixed:</strong> the links in the slide-in menu now respond to taps (the dimmed background was sitting on top of them).",
      "<strong>Switching from Scroll to Page by page</strong> now opens the page that fills most of your screen, in full screen and out of it. Switching back to Scroll takes you to the same page.",
      "<strong>Pages are ready before you read:</strong> the readers now load at least half of the pages, starting from where you are, before showing them, so pages no longer appear late. The rest keep loading in the background. On a slow connection, a “Start now” button lets you begin straight away."
    ],
    link: "characters.html",
    linkText: "See the new poses"
  },
  {
    version: "v11",
    date: "2026-11-09",
    title: "A smoother reader, a new phone menu and character action views",
    items: [
      "<strong>Full screen, everywhere:</strong> the manga, Shenanigans, light novel and GO! GO! Book readers now keep their toolbar in full screen, with a <strong>Back</strong> button that closes the reader in one tap. Full screen now works on iPhone too.",
      "<strong>Page by page in full screen</strong> puts the page in the middle of the screen, sized to fit.",
      "<strong>On phones, “Hide”</strong> tucks the toolbar away for a clean, distraction-free page. It stays hidden until you leave full screen (tap the small ✕ in the corner).",
      "<strong>New phone menu:</strong> tap ☰ (or swipe in from the left edge) and the menu slides in from the left, like most apps. The bottom tab bar is gone, so pages have more room.",
      "<strong>The header tucks away</strong> while you scroll down on a phone and comes back when you scroll up.",
      "<strong>Character action view:</strong> tap or click a character’s picture on the Characters page to see them animated, with just their stats and profile.",
      "<strong>This page:</strong> a running list of what’s new on the site.",
      "Bigger, easier-to-tap buttons and tidier spacing on phones."
    ],
    link: "characters.html",
    linkText: "Try the action view"
  },
  {
    version: "v10",
    date: "2026-11-09",
    title: "Shenanigans Issue #2: “Rin vs. Maths”",
    items: [
      "A new five-page gag issue: Hashi-san teaches maths, Eira’s brain levels up and Rin tries a very bad stat mod.",
      "Pick it from the issue list on the Shenanigans page, or tap “Next issue” at the end of Issue #1."
    ],
    link: "shenanigans.html?ch=2",
    linkText: "Read Issue #2"
  },
  {
    version: "v10",
    date: "2026-11-08",
    title: "Zoom in the readers",
    items: [
      "Pinch with two fingers, double-tap, or use the + / − / Fit buttons to zoom into any page. Drag to look around while zoomed in.",
      "On a computer: Ctrl + mouse wheel, or the + − 0 keys."
    ]
  },
  {
    version: "v9",
    date: "2026-11-08",
    title: "Light novel chapter 1 and a first look at the manga",
    items: [
      "Chapter 1 of the light novel, as a book you can turn page by page or as easy-to-read web text.",
      "The first pages of the manga, with page turns that feel like paper."
    ],
    link: "novel-01.html",
    linkText: "Read chapter 1"
  }
];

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
