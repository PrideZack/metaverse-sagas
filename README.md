# The MetaVerse Sagas (メタバース・サーガ) website

Live address: https://metaverse-sagas.xyz

## Where things go
| What | Folder | Listed in |
|---|---|---|
| Home banner | img/kv-*.png (cast stickers), img/banner.jpg (share picture) | layout at the end of css/style.css |
| Manga pages | chapters/01/001.jpg ... | MANGA in data/library.json (upload a package in Studio) |
| Light novel pages | novel/01/001.jpg ... (page images, no PDFs) | NOVEL in data/library.json (upload a package in Studio) |
| GO! GO! Book pages and art | gogo/power-system/001.jpg ..., gogo/art/ | GOGO in data/library.json (upload a package in Studio) |
| Shenanigans pages | shenanigans/001/001.jpg ... | SHENANIGANS in data/library.json (upload a package in Studio) |
| Behind the Scenes | bts/, manuscripts/name/001.jpg ... | BTS in data/library.json (upload a package in Studio) |
| Project SAKKA and team | (text) | PROJECT and TEAM in js/content.js |
| Character files (profile, stats, personality...) | img/pose-*.jpg | CHARACTERS in data/library.json (upload a package in Studio) (no spoilers!) |
| Your name and email | (text) | js/site.js |

File names: lowercase, no spaces or brackets.

## v20 (5 Dec 2026): ＋ Create (upload packages) and pop-up notifications
- Content now lives in data/library.json (MANGA, NOVEL, SHENANIGANS, GOGO, BTS, CHARACTERS, UPDATES). data/library.js is made
  from it and every page loads it before js/chapters.js. Don't edit either by hand any more: upload a package in TMVS Studio
  (＋ Create › Upload packages), which updates both. (The old lists in js/chapters.js, content.js, characters.js and updates.js are gone.)
- Packages: one zip file with a tmvs.json inside, and a different ending for each kind so several can go up at once:
  .tmvsmanga .tmvsshen .tmvsnovel .tmvsgogo .tmvsbts .tmvschar .tmvsnews (moderators and admins),
  .tmvspatch (only the changed website files) and .tmvssite (the whole website, chapters and pictures excluded) (admins only).
  Make them with the Packer (studio/packer.html) or ask Claude. The format is described at the top of studio/tmvs-packages.js.
- How uploads work: Studio compares each package with the live site (new / changed / unchanged / removed files), uploads the
  files to GitHub through the website's own service (functions/, Cloudflare Pages Functions; the GitHub key stays in Cloudflare),
  keeps them in a hidden draft, and publishes them as one commit (now, as a draft, or at a scheduled time). Cloudflare then puts
  the site online by itself. Every upload can be undone in Studio › Uploads.
- Pop-ups: sw.js + js/push.js + manifest.webmanifest. Members and the team switch them on from the bell or My account.
  Supabase sends every new notification to /api/push, which signs it (VAPID) and passes it to the browser's push service.
- Database: "v20 setup/v20-uploads-and-popups.sql" (after v19-notifications.sql). Cloudflare settings: GITHUB_TOKEN,
  STUDIO_SECRET, VAPID_PRIVATE_KEY. The steps are in "v20 setup/Setup - do this once.txt".

## v19 (4 Dec 2026): notifications and a new TMVS Studio
- Database: run "v18 setup/v19-notifications.sql" once in Supabase (SQL Editor), after schema.sql. It adds the notifications,
  broadcasts (announcements and release alerts) and broadcast_reads tables, triggers that create notifications by themselves
  (replies, @mentions, team replies, hidden/removed/restored comments, bans, roles, welcome, reports for the team) and the functions below.
- Website: js/members.js adds the bell (next to the account button), polls notif_unread_count every minute, and opens
  ?comment=123 links (comment_context) with that comment highlighted. Settings are on account.html#notifications (js/account.js).
- TMVS Studio (studio/): Dashboard (realtime, latest releases, latest comments, latest post), Content (everything on the site,
  each title opens the real page), Analytics, Comments (reply as the team, not-replied-to, reported, hidden, banned, team log),
  Posts (announcements and release alerts to every member), Members. Looks like Rin and the team's studio: "Lights on" switch,
  ON AIR sign (lit when someone read the site in the last 30 minutes), monitors for the charts.

## v18 (2 Dec 2026): member accounts, likes, comments, sharing, TMVS Studio
- Member accounts run on Supabase. Settings: members-config.js (top of the site, not in js/). While its url and key are empty,
  the site works exactly like v17 (no log-in button, no likes or comments).
- New files: js/members.js (log in, join, likes, comments, share, reading stats), css/members.css, js/account.js + account.html
  (My account), js/targets.js (names for liked/commented things), privacy.html (privacy + community rules),
  js/vendor/supabase.js (the Supabase library, MIT licence), studio/ (TMVS Studio, the team dashboard).
- js/reader.js now tells js/members.js which page is showing (window.READER and the "mvs:page" event).
- js/updates.js gives every update an id (updates.html#v18) so news posts can be linked, liked and commented on.
- The database (tables and functions) is in the setup folder next to this one: "v18 setup/schema.sql".
- Hosting moves to Cloudflare Pages (from GitHub). _headers works there unchanged. Netlify's Publish website.cmd is for v17 only.

## v17 (1 Dec 2026)
- Manga Chapter 02 "Never Stay Down": chapters/02/001.webp = front cover, 002-061 = pages 1-60 (60 = Translation Notes, 61 = Credits), 062 = back cover; thumb.webp for the list.
- Light novel Chapter 03: novel-03.html (made from novel-02.html), listed in NOVEL in data/library.json (upload a package in Studio).

## v13 (16 Nov 2026): colour mode
- Settings > Display > Colour: Colour (default) or Black & white. Saved as "colour" in js/prefs.js; <html data-colour="colour|bw">.
- Character-coded colours per page (<html data-section>): Rin amber (default), Eira teal (gogo.html), Hashi crimson (characters.html),
  Kigiraya green (shenanigans.html). All colours are in the "v13: COLOUR MODE" block at the end of css/style.css.
- Coloured art: put img/colour/NAME (same name as img/NAME) and add NAME to COLOUR_ART at the top of js/prefs.js.
  Manga pages are never swapped.

## v12 (16 Nov 2026)
- Chapter 01 complete: chapters/01/055.webp-075.webp = pages 54-74 (73 = Translation Notes, 74 = Credits), 076.webp = back cover.

## v11 additions (9 Nov 2026)
- What’s new page: updates.html, entries in UPDATES in data/library.json (upload a What’s new package, or tick “Add a What’s new entry” when uploading).
- Phones: the menu (☰, or swipe in from the left edge) is a drawer from the left; the header hides while scrolling down.
- Readers: full screen keeps the toolbar and adds Back; on phones "Hide" removes the toolbar until full screen
  is closed (small ✕ in the corner). Code: ReaderFS in js/ui.js. Works on iPhone too (full-window view).
- Characters: tap a picture for the animated action view (stats + profile only). Optional per character in
  js/characters.js:  "sfx": "ドン"  (the sound effect shown beside them).

## Update the live site
v18 and later: change the files in this folder, then in GitHub Desktop write a short summary, click Commit, then Push origin.
Cloudflare Pages publishes it to metaverse-sagas.xyz within a minute or two.

## Page turns
In page-by-page mode, page 1 of every manga chapter, Shenanigans issue, novel chapter and document opens like a hard cover; every other page turns like paper. Turn animations off in Settings > Animations > Reduced.

## No PDFs, and content protection
Documents are shown as page images (exported from the PDF at 1200 px wide), never as downloadable PDFs.
To turn a new PDF into pages:  pdftoppm -scale-to-x 1200 -scale-to-y -1 -jpeg your.pdf p  then rename to 001.jpg, 002.jpg ...
js/protect.js blocks right-click, selecting and copying, dragging images, save/print shortcuts and printing,
and blurs the page when the window loses focus. _headers asks search engines and AI crawlers not to index the art.
No website can fully stop screenshots or a phone camera; these stop casual copying.

## Speed and phones
- Pictures are WebP (about 40% smaller than JPG). Galleries load small thumbnails from a thumbs/ folder
  (e.g. bts/thumbs/name.webp, 480 px wide) and only load the full picture when it's opened. If a thumbnail
  is missing, the full picture is used automatically.
- _headers tells browsers to keep pictures for a day, so repeat visits load almost instantly.
- On phones a tab bar (Home, Manga, Novel, Cast, More) sits at the bottom and slides away while reading.
- Zoom in the readers (js/zoom.js): pinch with two fingers, double-tap, or the + / − / Fit buttons; drag to move
  around while zoomed. Taps and swipes don't turn the page while zoomed in. Keys: + − 0.
