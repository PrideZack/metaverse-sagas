/*
  Turns a "target" (what was liked or commented on) into a readable name and a link.
    manga/1        → Manga Chapter 1: Somebody Has To Fix It      read.html?ch=1
    manga/1/p/12   → Manga Chapter 1, page 12                     read.html?ch=1&p=12
    shenanigans/2  → Shenanigans #2: Rin vs. Maths                shenanigans.html?ch=2
    novel/3        → Light novel Chapter 3: Rin’s Training Arc…   novel-03.html
    news/v18       → What’s new: Version 18 …                     updates.html#v18
  Used by the account page and TMVS Studio. base = "../" from inside /studio/.
*/
function describeTarget(t, base) {
  base = base || '';
  var m = /^(manga|shenanigans|novel|news|gogo)\/([^/]+)(?:\/p\/(\d+))?$/.exec(String(t || ''));
  if (!m) return { title: String(t || ''), short: String(t || ''), url: '', kind: 'other', page: null };
  var kind = m[1], id = m[2], page = m[3] ? +m[3] : null, num = parseInt(id, 10);
  var find = function (list) { return (list || []).filter(function (c) { return c.number === num; })[0]; };
  var pg = page ? ', page ' + page : '';
  if (kind === 'manga') {
    var c = find(window.MANGA);
    return { kind: 'manga', page: page, short: 'Ch. ' + num + (page ? ' p. ' + page : ''),
      title: 'Manga Chapter ' + num + (c && !page ? ': ' + c.title : '') + pg,
      url: base + 'read.html?ch=' + num + (page ? '&p=' + page : '') };
  }
  if (kind === 'shenanigans') {
    var s = find(window.SHENANIGANS);
    return { kind: 'shenanigans', page: page, short: 'Shen. #' + num + (page ? ' p. ' + page : ''),
      title: 'Shenanigans #' + num + (s && !page ? ': ' + s.title : '') + pg,
      url: base + 'shenanigans.html?ch=' + num + (page ? '&p=' + page : '') };
  }
  if (kind === 'novel') {
    var nv = find(window.NOVEL);
    return { kind: 'novel', page: null, short: 'Novel Ch. ' + num,
      title: 'Light novel Chapter ' + num + (nv ? ': ' + nv.title : ''),
      url: base + (nv && nv.file ? nv.file : 'novel-' + (num < 10 ? '0' : '') + num + '.html') };
  }
  if (kind === 'news') {
    var u = (window.UPDATES || []).filter(function (x) { return String(x.version).toLowerCase() === id; })[0];
    return { kind: 'news', page: null, short: 'News ' + id,
      title: 'What’s new: ' + (u ? u.title : id), url: base + 'updates.html#' + id };
  }
  return { kind: kind, page: page, short: t, title: t, url: '' };
}
