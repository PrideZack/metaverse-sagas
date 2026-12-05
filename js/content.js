/*
  CONTENT LISTS for The MetaVerse Sagas.
  Images live in folders next to this site; list them here and the pages fill themselves.
  File names: lowercase, no spaces or brackets (e.g. "chapters/01/001.webp").
  An empty list shows a friendly "coming soon" message.
  Documents (GO! GO! Book, manuscripts) are shown as page images, never as downloadable PDFs.
*/

// Home page banner
// The home page banner is one title-card picture: img/kv-banner.webp (colour: img/colour/kv-banner.webp),
// shown on the spinning speed-line burst (layout: "NEW HOME BANNER" at the end of css/style.css).
// img/banner.jpg is a still of that line-up, used as the picture when the site is shared on social media.
var BANNER = {
  src: "img/banner.jpg",
  alt: "Kigiraya, Eira, Rin and Hashi-san as stickers on a speed-line burst",
  fit: "contain",
  focus: "50% 50%",
  showTitle: true          // show "The MetaVerse Sagas / メタバース・サーガ" over the banner
};

// THE GO! GO! BOOK: in-depth guides to the world and how the story works
// GOGO now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

// SHENANIGANS: the gag mini-series. Each issue reads like a manga chapter.
// SHENANIGANS now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

// BEHIND THE SCENES: artwork, illustrations, manuscripts and drafts (not final drafts)
// Images use  src: "bts/name.webp".
// MANUSCRIPTS: one entry per chapter, e.g.  { chapter: 2, title: "Chapter 02: ...", caption: "...", pages: ["manuscripts/chapter-02/001.webp", ...] }
// Manuscripts are shown in scroll mode only.
// COLOUR DESIGNS gallery: held back until colour mode is finished. To show it, move this group back to the top of BTS.
var BTS_COLOUR_LATER = {
    id: "colour-designs",
    title: "Colour character designs",
    description: "The official colour versions of the cast, made from the approved black-and-white model sheets. They power the site’s colour mode.",
    items: [
      { src: "bts/colour-rin.webp", title: "Rin Tomura (colour)", caption: "Dark brown hair, amber-gold eyes, the black hoodie." },
      { src: "bts/colour-eira.webp", title: "Eira Kuro (colour)", caption: "Silver hair, pale blue eyes, navy pinafore and the GO! GO! Book." },
      { src: "bts/colour-kigiraya.webp", title: "Kigiraya Sakura (colour)", caption: "O-ji-san at home: grey cardigan, walking stick, peace sign." },
      { src: "bts/colour-hashi.webp", title: "Hashi-san (colour)", caption: "Midnight-black hair, crimson eyes, and a coat lined in red." },
      { src: "bts/colour-kigirayajester.webp", title: "Kigiraya, jester look (colour)", caption: "The cracked-mask jester in dark red and black." },
      { src: "bts/colour-kurotron.webp", title: "Kuro-Tron Mark Zero (colour)", caption: "Tin, rust, brass screws and one copper leg." },
      { src: "bts/colour-bullies.webp", title: "The bullies (colour)", caption: "The leader and his two sidekicks." },
      { src: "bts/colour-classmates.webp", title: "The classmates (colour)", caption: "The rest of Rin’s class." },
      { src: "bts/colour-drunks.webp", title: "The drunk dudes (colour)", caption: "Five salarymen after a very long night." },
      { src: "bts/colour-hiruzen.webp", title: "Hiruzen Kaguya (colour)", caption: "A character from a later part of the story." }
    ]
  };

// BTS now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

/* BEHIND THE SCENES: the two ways to browse (v15.2).
   BY TYPE  = the sections in BTS above. "label" is the short name on its card and "tape" is the colour of the
              strip on the card (shown in colour mode only).
   BY GROUP = one card per character or set of pictures. A picture goes in every group whose "match"
              finds a word in its file name (bts/NAME.webp), so new pictures sort themselves. "photo" is the picture
              on the group's card; with no photo, the card shows the group's first picture. "description" is shown
              under the group's name when it is on show.
   To add a group: copy a line, give it a new id, and set match to a word that is in the file names. */
var BTS_TYPES = {
  "model-sheets":  { label: "Model sheets",  tape: "#f2c230" },
  "early-art":     { label: "Early art",     tape: "#3fb6e8" },
  "later-designs": { label: "Later designs", tape: "#e85d9a" },
  "first-draft":   { label: "First draft",   tape: "#8bd450" },
  "page-drafts":   { label: "Page drafts",   tape: "#ff8a3d" },
  "manuscripts":   { label: "Manuscripts",   tape: "#b48cff" }
};
var BTS_GROUPS = [
  { id: "rin",      title: "Rin Tomura",        star: true, photo: "img/photo-rin.webp",      description: "Every sheet, sketch and old design of Rin: model sheets, expressions, early art and how he looks later on.", match: "rin" },
  { id: "eira",     title: "Eira Kuro",         star: true, photo: "img/photo-eira.webp",     description: "Eira’s model, expression and pose sheets, her early colour art and her later look.", match: "eira" },
  { id: "kigiraya", title: "Kigiraya (O-ji-san)", star: true, photo: "img/photo-kigiraya.webp", description: "O-ji-san’s sheets and gag faces, his jester outfit, and Kigiraya in his prime.", match: "kigiraya" },
  { id: "hashi",    title: "Hashi-san",         star: true, photo: "img/photo-kurosaki.webp", description: "Hashi-san’s model sheets, old and new, her labelled expressions and an older colour design.", match: "hashi|kurosaki" },
  { id: "ensemble", title: "The whole cast",    description: "Line-ups of the whole cast and the early covers.", match: "lineup|cover" },
  { id: "support",  title: "Supporting cast",   description: "Kuro-Tron Mark Zero, the bullies, the classmates, the drunk dudes and Hiruzen Kaguya.", match: "kurotron|bullies|classmates|drunk|hiruzen" },
  { id: "chapter",  title: "Chapter 01 pages",  description: "How Chapter 01 was made: the first 20-page draft, page drafts, raw panels and the manuscript.", match: "first-draft|page-|raw-panel|manuscript", manuscripts: true },
  { id: "tests",    title: "Tests and experiments", description: "Early style tests and layout experiments, from before the art style was settled.", match: "test-" }
];

// ABOUT: Project SAKKA and the team
var PROJECT = {
  name: "Project SAKKA",
  paragraphs: [
    "Project SAKKA (作家, Japanese for “author” or “writer”) is the studio behind the Tomura Chronicles manga: one creator, Pride Mukome, working with two AI tools, Claude and Gemini.",
    "As the Gensakusha (原作者, the original creator), Pride wrote the light novel and the script, approves every character design and every page, and is the only one who can change the story.",
    "Claude is the director: it plans the pages, writes the prompts, helps with the script, and checks every page against the character sheets. Gemini is the artist: it draws the character designs, the panels and the finished pages. Tensor.Art is brought in here and there for extra art.",
    "The first goal is to finish Volume 1, Chapter 01: 72 story pages, two text pages and front and back covers, in black-and-white shonen style. Every character has to match their model sheet on every page, and every line has to match the script word for word."
  ]
};

var TEAM = [
  { name: "Pride Mukome", role: "Gensakusha (creator and writer)", bio: "Wrote the light novel and the script, designs the characters and approves every page." }
];
