/*
  CHAPTER HELPERS. The chapter lists themselves (MANGA, NOVEL, SHENANIGANS, GOGO, BTS, CHARACTERS, UPDATES) live in
  data/library.json and reach the page as data/library.js, which TMVS Studio writes every time something is published.
  To add a chapter, issue, book, picture, character or news post: make a package and upload it with ＋ Create in TMVS Studio.

  MANGA entries: { number, title, status, cover, pages: ["chapters/02/001.webp", ...] }   (001 = front cover)
  NOVEL entries: { number, title, file: "novel-03.html", words, volume, volumeName }
*/
// MANGA now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

// NOVEL now lives in data/library.json (the page loads it as data/library.js before this file).
// Add or change it with a package in TMVS Studio (＋ Create), not here.

function minutes(words) { return Math.max(1, Math.round(words / 230)) + " min read"; }
