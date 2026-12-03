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
var GOGO = {
  // Each book is listed on the GO! GO! page (List or Grid view) and opens in its own reader.
  // A book with no pages yet shows as "Coming soon" (an empty box in Grid view).
  entries: [
    {
      title: "GO! GO! Book",
      description: "Power System Explained: how powers work in The MetaVerse Sagas.",
      pages: [
        "gogo/power-system/001.webp",
        "gogo/power-system/002.webp",
        "gogo/power-system/003.webp",
        "gogo/power-system/004.webp",
        "gogo/power-system/005.webp",
        "gogo/power-system/006.webp",
        "gogo/power-system/007.webp",
        "gogo/power-system/008.webp",
        "gogo/power-system/009.webp",
        "gogo/power-system/010.webp",
        "gogo/power-system/011.webp",
        "gogo/power-system/012.webp",
        "gogo/power-system/013.webp"
      ]   // page images, 001 = cover (also its cover in Grid view)
    },
    {
      title: "GO! GO! 2 - Origins",
      description: "Eira-sensei's history class: where the Stat System came from, the first six Stat Users, and the Sect War that broke the world.",
      pages: [
        "gogo/origins/001.webp",
        "gogo/origins/002.webp",
        "gogo/origins/003.webp",
        "gogo/origins/004.webp",
        "gogo/origins/005.webp",
        "gogo/origins/006.webp",
        "gogo/origins/007.webp",
        "gogo/origins/008.webp",
        "gogo/origins/009.webp",
        "gogo/origins/010.webp",
        "gogo/origins/011.webp",
        "gogo/origins/012.webp",
        "gogo/origins/013.webp",
        "gogo/origins/014.webp"
      ]   // 001 = cover
    }
  ]
};

// SHENANIGANS: the gag mini-series. Each issue reads like a manga chapter.
var SHENANIGANS = [
  {
    number: 1,
    title: "How Old Is Rin?",
    status: "",
    pages: [
      "shenanigans/001/001.webp",
      "shenanigans/001/002.webp",
      "shenanigans/001/003.webp",
      "shenanigans/001/004.webp",
      "shenanigans/001/005.webp",
      "shenanigans/001/006.webp"
    ]
  },
  {
    number: 2,
    title: "Rin vs. Maths",
    status: "",
    pages: [
      "shenanigans/002/001.webp",
      "shenanigans/002/002.webp",
      "shenanigans/002/003.webp",
      "shenanigans/002/004.webp",
      "shenanigans/002/005.webp",
      "shenanigans/002/006.webp"
    ]
  },
  {
    number: 3,
    title: "Rin’s Future",
    status: "",
    pages: [
      "shenanigans/003/001.webp",
      "shenanigans/003/002.webp",
      "shenanigans/003/003.webp",
      "shenanigans/003/004.webp",
      "shenanigans/003/005.webp",
      "shenanigans/003/006.webp"
    ]
  },
  {
    number: 4,
    title: "Rin vs. Soap",
    status: "",
    pages: [
      "shenanigans/004/001.webp",
      "shenanigans/004/002.webp",
      "shenanigans/004/003.webp",
      "shenanigans/004/004.webp",
      "shenanigans/004/005.webp",
      "shenanigans/004/006.webp"
    ]
  },
  {
    number: 5,
    title: "The Layers Of Rin",
    status: "",
    pages: [
      "shenanigans/005/001.webp",
      "shenanigans/005/002.webp",
      "shenanigans/005/003.webp",
      "shenanigans/005/004.webp",
      "shenanigans/005/005.webp",
      "shenanigans/005/006.webp"
    ]
  },
  {
    number: 6,
    title: "There Are 2 Rins?",
    status: "",
    pages: [
      "shenanigans/006/001.webp",
      "shenanigans/006/002.webp",
      "shenanigans/006/003.webp",
      "shenanigans/006/004.webp",
      "shenanigans/006/005.webp",
      "shenanigans/006/006.webp"
    ]
  }
];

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

var BTS = [
  {
    id: "model-sheets",
    title: "Character model sheets",
    description: "Project SAKKA’s approved model, expression and pose sheets: the designs that keep every character on model from panel to panel.",
    items: [
      { src: "bts/cs-lineup-main.webp", title: "Main cast line-up", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-rin-model.webp", title: "Rin: model sheet", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-rin-expressions.webp", title: "Rin: expressions", caption: "The range of faces the artists draw from." },
      { src: "bts/cs-rin-poses.webp", title: "Rin: poses", caption: "Key poses for the action panels." },
      { src: "bts/cs-rin-irritation.webp", title: "Rin: irritation", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-eira-model.webp", title: "Eira: model sheet", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-eira-expressions.webp", title: "Eira: expressions", caption: "The range of faces the artists draw from." },
      { src: "bts/cs-eira-poses.webp", title: "Eira: poses", caption: "Key poses for the action panels." },
      { src: "bts/cs-kigiraya-model.webp", title: "Kigiraya: model sheet", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-kigiraya-expressions.webp", title: "Kigiraya: expressions", caption: "The range of faces the artists draw from." },
      { src: "bts/cs-kigiraya-poses.webp", title: "Kigiraya: poses", caption: "Key poses for the action panels." },
      { src: "bts/cs-kigiraya-gag.webp", title: "Kigiraya: gag faces", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-hashi-model.webp", title: "Hashi-san: model sheet", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-hashi-expressions.webp", title: "Hashi-san: expressions", caption: "The range of faces the artists draw from." },
      { src: "bts/cs-hashi-poses.webp", title: "Hashi-san: poses", caption: "Key poses for the action panels." },
      { src: "bts/cs-kurotron-model.webp", title: "Kuro-Tron Mark Zero: model sheet", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-kurotron-states.webp", title: "Kuro-Tron Mark Zero: states", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-classmates-lineup.webp", title: "Classmates line-up", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-bullies-model.webp", title: "The bullies", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-drunks-model.webp", title: "The drunk dudes", caption: "Front, side and back views used to keep the design consistent." },
      { src: "bts/cs-drunk1-sheet.webp", title: "Drunk Dude 1", caption: "Approved reference sheet from Project SAKKA." },
      { src: "bts/cs-lineup-main-v1.webp", title: "Main cast line-up (older version)", caption: "An earlier version, replaced before the final pages." },
      { src: "bts/cs-hashi-model-v2.webp", title: "Hashi-san: model sheet (older version)", caption: "An earlier version, replaced before the final pages." },
      { src: "bts/cs-hashi-expressions-v2.webp", title: "Hashi-san: expressions (older version)", caption: "An earlier version, replaced before the final pages." },
      { src: "bts/cs-hashi-poses-v2.webp", title: "Hashi-san: poses (older version)", caption: "An earlier version, replaced before the final pages." },
      { src: "bts/expressions-labelled-kigiraya.webp", title: "Kigiraya: labelled expressions", caption: "The expression sheet with names on each face, for human reference." },
      { src: "bts/expressions-labelled-hashi.webp", title: "Hashi-san: labelled expressions", caption: "The expression sheet with names on each face, for human reference." }
    ]
  },
  {
    id: "early-art",
    title: "Early art and tests",
    description: "Early colour art, first covers and the test pages made while finding the series’ look.",
    items: [
      { src: "bts/early-rin-jumping.webp", title: "Rin, early colour art", caption: "An early full-colour Rin, mid-jump." },
      { src: "bts/early-cover-page.webp", title: "Early cover page", caption: "A first attempt at a cover page." },
      { src: "bts/early-cover-v1.webp", title: "Cover, version 1", caption: "An early colour cover with the full cast." },
      { src: "bts/early-cover-v2.webp", title: "Cover, version 2", caption: "The second pass at the colour cover." },
      { src: "bts/test-alley-page.webp", title: "Test page: the alley", caption: "An early test page for the opening alley scene." },
      { src: "bts/test-oakhaven-panel.webp", title: "Test panel: Oakhaven", caption: "A wide establishing-shot test." },
      { src: "bts/test-street-strip.webp", title: "Test strip: the street", caption: "A one-row strip test of Rin walking down the street." },
      { src: "bts/test-page-1.webp", title: "Test page 1", caption: "An early page-layout experiment." },
      { src: "bts/test-panel-1.webp", title: "Test panel 1", caption: "A single-panel art-style test." },
      { src: "bts/early-eira-colour.webp", title: "Eira, early colour art", caption: "An early full-colour Eira with her notebook." },
      { src: "bts/sheet-kigiraya-jester.webp", title: "Kigiraya, jester look", caption: "The cracked-mask jester outfit he wears out in the world." }
    ]
  },
  {
    id: "later-designs",
    title: "Older and later-arc designs",
    description: "Older colour designs, and looks from later arcs. Light spoilers for how some characters look later on.",
    items: [
      { src: "bts/older-rin-kid.webp", title: "Rin, older colour design", caption: "An older colour design for young Rin." },
      { src: "bts/older-rin-kid-2.webp", title: "Rin, older colour design (2)", caption: "Another older colour design for young Rin." },
      { src: "bts/later-rin-2nd-arc.webp", title: "Rin, later look", caption: "How Rin looks in a later arc." },
      { src: "bts/later-eira-2nd-arc.webp", title: "Eira, later look", caption: "How Eira looks in a later arc." },
      { src: "bts/older-kurosaki.webp", title: "Hashi-san, older design", caption: "An older colour design for Hashi-san." },
      { src: "bts/later-kigiraya-prime.webp", title: "Kigiraya in his prime", caption: "Kigiraya about twenty years before the story starts." },
      { src: "bts/later-hiruzen.webp", title: "Hiruzen Kaguya", caption: "An early design for a character from a later arc." }
    ]
  },
  {
    id: "first-draft",
    title: "The first chapter draft",
    description: "The earlier 20-page draft of Chapter 01, made before the current art style and the Project SAKKA pipeline.",
    items: [
      { src: "bts/first-draft-page-01.webp", title: "First draft, page 1", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-02.webp", title: "First draft, page 2", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-03.webp", title: "First draft, page 3", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-04.webp", title: "First draft, page 4", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-05.webp", title: "First draft, page 5", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-06.webp", title: "First draft, page 6", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-07.webp", title: "First draft, page 7", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-08.webp", title: "First draft, page 8", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-09.webp", title: "First draft, page 9", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-10.webp", title: "First draft, page 10", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-11.webp", title: "First draft, page 11", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-12.webp", title: "First draft, page 12", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-13.webp", title: "First draft, page 13", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-14.webp", title: "First draft, page 14", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-15.webp", title: "First draft, page 15", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-16.webp", title: "First draft, page 16", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-17.webp", title: "First draft, page 17", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-18.webp", title: "First draft, page 18", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-19.webp", title: "First draft, page 19", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." },
      { src: "bts/first-draft-page-20.webp", title: "First draft, page 20", caption: "From the first 20-page draft of Chapter 01, in the earlier art style." }
    ]
  },
  {
    id: "page-drafts",
    title: "Page drafts and raw panels",
    description: "Earlier versions of finished pages, and single panels straight from the art tools before assembly and lettering.",
    items: [
      { src: "bts/page-page01-draft.webp", title: "Page 1, first draft", caption: "The first assembled draft of page 1." },
      { src: "bts/page-page01-gemini-v1.webp", title: "Page 1, Gemini v1", caption: "The first Gemini version of page 1." },
      { src: "bts/page-page02-draft.webp", title: "Page 2, first draft", caption: "The first assembled draft of page 2." },
      { src: "bts/page-page03-draft.webp", title: "Page 3, first draft", caption: "The first assembled draft of page 3." },
      { src: "bts/page-spread-02-03-draft.webp", title: "Pages 2–3 spread, draft", caption: "Pages 2 and 3 planned as a two-page spread." },
      { src: "bts/page-page01-gemini-v2.webp", title: "Page 1, earlier approved version", caption: "Approved first, then refined: the town buildings were added behind the alley." },
      { src: "bts/page-page02-gemini-v1.webp", title: "Page 2, earlier approved version", caption: "Replaced by a refined version with eye-level backgrounds." },
      { src: "bts/page-page03-gemini-v2.webp", title: "Page 3, earlier approved version", caption: "Replaced by a refined version with hand fixes." },
      { src: "bts/page-page44-gemini-v1-handfixed.webp", title: "Page 44, first hand-fixed version", caption: "The first version of the censorship-gag page." },
      { src: "bts/raw-panel-p01-02-v1.webp", title: "Raw panel: page 1, panel 2", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p01-03-v1.webp", title: "Raw panel: page 1, panel 3", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p02-01-v1.webp", title: "Raw panel: page 2, panel 1", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p02-04-v1.webp", title: "Raw panel: page 2, panel 4", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p02-05-v1.webp", title: "Raw panel: page 2, panel 5", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p02-06-v1.webp", title: "Raw panel: page 2, panel 6", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p03-02-v1.webp", title: "Raw panel: page 3, panel 2", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p03-03-v1.webp", title: "Raw panel: page 3, panel 3", caption: "A single panel straight from the art tool, before assembly and lettering." },
      { src: "bts/raw-panel-p04-02-v1.webp", title: "Raw panel: page 4, panel 2", caption: "A single panel straight from the art tool, before assembly and lettering." }
    ]
  },
  {
    id: "manuscripts",
    title: "Manuscripts",
    description: "The script for each chapter, with a panel layout for every page. Scroll through it here; new chapters are added as they are written.",
    items: [
      { chapter: 1, title: "Chapter 01: Somebody Has To Fix It", caption: "Dynamic Panel Manuscript: the manga script with a panel layout for each page, adapted from the light novel.",
        pages: [
          "manuscripts/dynamic-panel-manuscript/001.webp",
          "manuscripts/dynamic-panel-manuscript/002.webp",
          "manuscripts/dynamic-panel-manuscript/003.webp",
          "manuscripts/dynamic-panel-manuscript/004.webp",
          "manuscripts/dynamic-panel-manuscript/005.webp",
          "manuscripts/dynamic-panel-manuscript/006.webp",
          "manuscripts/dynamic-panel-manuscript/007.webp",
          "manuscripts/dynamic-panel-manuscript/008.webp",
          "manuscripts/dynamic-panel-manuscript/009.webp",
          "manuscripts/dynamic-panel-manuscript/010.webp",
          "manuscripts/dynamic-panel-manuscript/011.webp",
          "manuscripts/dynamic-panel-manuscript/012.webp",
          "manuscripts/dynamic-panel-manuscript/013.webp",
          "manuscripts/dynamic-panel-manuscript/014.webp",
          "manuscripts/dynamic-panel-manuscript/015.webp",
          "manuscripts/dynamic-panel-manuscript/016.webp",
          "manuscripts/dynamic-panel-manuscript/017.webp",
          "manuscripts/dynamic-panel-manuscript/018.webp",
          "manuscripts/dynamic-panel-manuscript/019.webp",
          "manuscripts/dynamic-panel-manuscript/020.webp",
          "manuscripts/dynamic-panel-manuscript/021.webp",
          "manuscripts/dynamic-panel-manuscript/022.webp",
          "manuscripts/dynamic-panel-manuscript/023.webp",
          "manuscripts/dynamic-panel-manuscript/024.webp",
          "manuscripts/dynamic-panel-manuscript/025.webp",
          "manuscripts/dynamic-panel-manuscript/026.webp",
          "manuscripts/dynamic-panel-manuscript/027.webp",
          "manuscripts/dynamic-panel-manuscript/028.webp",
          "manuscripts/dynamic-panel-manuscript/029.webp",
          "manuscripts/dynamic-panel-manuscript/030.webp",
          "manuscripts/dynamic-panel-manuscript/031.webp",
          "manuscripts/dynamic-panel-manuscript/032.webp",
          "manuscripts/dynamic-panel-manuscript/033.webp",
          "manuscripts/dynamic-panel-manuscript/034.webp",
          "manuscripts/dynamic-panel-manuscript/035.webp",
          "manuscripts/dynamic-panel-manuscript/036.webp",
          "manuscripts/dynamic-panel-manuscript/037.webp",
          "manuscripts/dynamic-panel-manuscript/038.webp",
          "manuscripts/dynamic-panel-manuscript/039.webp",
          "manuscripts/dynamic-panel-manuscript/040.webp",
          "manuscripts/dynamic-panel-manuscript/041.webp",
          "manuscripts/dynamic-panel-manuscript/042.webp",
          "manuscripts/dynamic-panel-manuscript/043.webp",
          "manuscripts/dynamic-panel-manuscript/044.webp",
          "manuscripts/dynamic-panel-manuscript/045.webp",
          "manuscripts/dynamic-panel-manuscript/046.webp",
          "manuscripts/dynamic-panel-manuscript/047.webp",
          "manuscripts/dynamic-panel-manuscript/048.webp",
          "manuscripts/dynamic-panel-manuscript/049.webp",
          "manuscripts/dynamic-panel-manuscript/050.webp",
          "manuscripts/dynamic-panel-manuscript/051.webp",
          "manuscripts/dynamic-panel-manuscript/052.webp",
          "manuscripts/dynamic-panel-manuscript/053.webp",
          "manuscripts/dynamic-panel-manuscript/054.webp",
          "manuscripts/dynamic-panel-manuscript/055.webp",
          "manuscripts/dynamic-panel-manuscript/056.webp",
          "manuscripts/dynamic-panel-manuscript/057.webp",
          "manuscripts/dynamic-panel-manuscript/058.webp",
          "manuscripts/dynamic-panel-manuscript/059.webp",
          "manuscripts/dynamic-panel-manuscript/060.webp",
          "manuscripts/dynamic-panel-manuscript/061.webp",
          "manuscripts/dynamic-panel-manuscript/062.webp",
          "manuscripts/dynamic-panel-manuscript/063.webp",
          "manuscripts/dynamic-panel-manuscript/064.webp",
          "manuscripts/dynamic-panel-manuscript/065.webp",
          "manuscripts/dynamic-panel-manuscript/066.webp",
          "manuscripts/dynamic-panel-manuscript/067.webp",
          "manuscripts/dynamic-panel-manuscript/068.webp",
          "manuscripts/dynamic-panel-manuscript/069.webp",
          "manuscripts/dynamic-panel-manuscript/070.webp",
          "manuscripts/dynamic-panel-manuscript/071.webp",
          "manuscripts/dynamic-panel-manuscript/072.webp",
          "manuscripts/dynamic-panel-manuscript/073.webp",
          "manuscripts/dynamic-panel-manuscript/074.webp",
          "manuscripts/dynamic-panel-manuscript/075.webp",
          "manuscripts/dynamic-panel-manuscript/076.webp",
          "manuscripts/dynamic-panel-manuscript/077.webp",
          "manuscripts/dynamic-panel-manuscript/078.webp",
          "manuscripts/dynamic-panel-manuscript/079.webp",
          "manuscripts/dynamic-panel-manuscript/080.webp",
          "manuscripts/dynamic-panel-manuscript/081.webp",
          "manuscripts/dynamic-panel-manuscript/082.webp",
          "manuscripts/dynamic-panel-manuscript/083.webp",
          "manuscripts/dynamic-panel-manuscript/084.webp",
          "manuscripts/dynamic-panel-manuscript/085.webp",
          "manuscripts/dynamic-panel-manuscript/086.webp",
          "manuscripts/dynamic-panel-manuscript/087.webp",
          "manuscripts/dynamic-panel-manuscript/088.webp",
          "manuscripts/dynamic-panel-manuscript/089.webp"
        ] }
    ]
  }
];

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
