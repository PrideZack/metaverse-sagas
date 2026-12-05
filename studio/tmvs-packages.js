/*
  TMVS PACKAGES (v20): the file formats TMVS Studio understands, and what each one changes on the website.

  Every package is a ZIP archive with its own file extension and a tmvs.json inside saying what it is:
    .tmvsmanga  manga chapter          tmvs.json: { type:"manga", number, title, status, blurb, pages:["pages/001.webp", ...], thumb:"thumb.webp" }
    .tmvsshen   Shenanigans issue      { type:"shenanigans", number, title, blurb, pages:[...], thumb }
    .tmvsnovel  light novel chapter    { type:"novel", number, title, words, volume, volumeName, blurb, page:"page.html" }
    .tmvsgogo   GO! GO! Book           { type:"gogo", title, description, slug, pages:[...] }
    .tmvsbts    Behind the Scenes      { type:"bts", group, groupTitle, groupDescription, items:[{ file:"pics/x.webp", name:"cs-x.webp", title, caption }] }
    .tmvschar   character file         { type:"character", entry:{ id, name, ... }, images:{ card:"images/card.webp", pose:..., face:..., photo:..., action:..., peek:..., run:... }, colour:{ ... } }
    .tmvsnews   What's new post        { type:"news", entry:{ version, date, title, items, links } }
    .tmvspatch  website update         { type:"patch", title, files:[{ path, from }], deletes:[{ path, from }] }   files in files/<path>
    .tmvssite   the whole website      { type:"site", title }   every website file in files/<path> (chapters, pictures and other content are never touched)
  Common fields: { format:"tmvs-package", version:1, type, title, created, maker }.
  "from" = the GitHub blob id of the file the update was made from, so Studio can warn if the live file has changed since.
*/
(function () {
  'use strict';
  var TYPES = {
    manga:       { ext: 'tmvsmanga', label: 'Manga chapter', icon: '📖', section: 'manga' },
    shenanigans: { ext: 'tmvsshen', label: 'Shenanigans issue', icon: '🤪', section: 'shenanigans' },
    novel:       { ext: 'tmvsnovel', label: 'Light novel chapter', icon: '📝', section: 'novel' },
    gogo:        { ext: 'tmvsgogo', label: 'GO! GO! Book', icon: '📘', section: 'gogo' },
    bts:         { ext: 'tmvsbts', label: 'Behind the Scenes pictures', icon: '🎨', section: 'bts' },
    character:   { ext: 'tmvschar', label: 'Character file', icon: '🧑‍🎤', section: 'characters' },
    news:        { ext: 'tmvsnews', label: 'What’s new post', icon: '📰', section: 'news' },
    patch:       { ext: 'tmvspatch', label: 'Website update (changed files)', icon: '🛠️', admin: true, code: true },
    site:        { ext: 'tmvssite', label: 'Whole website', icon: '🏗️', admin: true, code: true }
  };
  var CONTENT = [/^chapters\//, /^shenanigans\//, /^novel\//, /^gogo\//, /^bts\//, /^manuscripts\//, /^novel-\d{2,3}\.html$/,
    /^img\/(colour\/)?(card|pose|face|photo|action|peek|run)-[a-z0-9-]+\.webp$/, /^data\/library\.(json|js)$/];
  var isContent = function (p) { return CONTENT.some(function (r) { return r.test(p); }); };
  var safePath = function (p) { return typeof p === 'string' && p.length < 300 && /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/.test(p) && p.indexOf('..') < 0 && !/^\.git/.test(p); };
  var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
  var slug = function (s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40) || 'book'; };
  var extOf = function (p) { var m = /\.([a-z0-9]+)$/i.exec(p || ''); return m ? m[1].toLowerCase() : ''; };

  function typeFromName(name) {
    var e = extOf(name);
    for (var k in TYPES) if (TYPES[k].ext === e) return k;
    return null;
  }
  function err(msg) { var e = new Error(msg); e.user = true; return e; }

  // Open a package file. Returns { type, man, zip, name, size }.
  function read(file) {
    var type = typeFromName(file.name);
    if (!type) return Promise.reject(err('“' + file.name + '” isn’t a TMVS package. Package names end in .' + Object.keys(TYPES).map(function (k) { return TYPES[k].ext; }).join(', .') + '.'));
    return JSZip.loadAsync(file).then(function (zip) {
      var m = zip.file('tmvs.json');
      if (!m) throw err('“' + file.name + '” has no tmvs.json inside, so Studio can’t tell what it is.');
      return m.async('string').then(function (txt) {
        var man; try { man = JSON.parse(txt); } catch (e) { throw err('The tmvs.json in “' + file.name + '” is broken.'); }
        if (man.format !== 'tmvs-package') throw err('“' + file.name + '” isn’t a TMVS package.');
        if (man.type !== type) throw err('“' + file.name + '” says it’s a ' + (TYPES[man.type] ? TYPES[man.type].label : man.type) + ' but its name ends in .' + TYPES[type].ext + '. Rename it or make it again with the Packer.');
        if ((man.version || 1) > 1) throw err('“' + file.name + '” was made by a newer Packer. Reload Studio and try again.');
        return { type: type, man: man, zip: zip, name: file.name, size: file.size };
      });
    });
  }
  function bytes(zip, path) {
    var f = zip.file(path); if (!f) return Promise.reject(err('The package is missing ' + path + '.'));
    return f.async('uint8array');
  }
  // GitHub's id for a file: SHA-1 of "blob <size>\0" + contents
  function gitSha(u8) {
    var head = new TextEncoder().encode('blob ' + u8.length + '\0'), all = new Uint8Array(head.length + u8.length);
    all.set(head, 0); all.set(u8, head.length);
    return crypto.subtle.digest('SHA-1', all).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); });
  }
  // Pages on the website point at scripts with a version stamp (js/site.js?v=abc). A packaged novel page may carry
  // older stamps, so they are switched to the ones the live site uses now.
  function restamp(html, stamps) {
    return html.replace(/((?:js|css)\/[A-Za-z0-9._\/-]+\.(?:js|css))\?v=[0-9a-f]+/g, function (all, p) { return stamps[p] ? p + '?v=' + stamps[p] : all; });
  }

  // Work out exactly what a package will change. ctx = { tree: { path: sha }, lib: library.json, stamps: { path: v } }
  function plan(pkg, ctx) {
    var man = pkg.man, zip = pkg.zip, tree = ctx.tree, lib = ctx.lib;
    var out = { kind: pkg.type, pkg: pkg.name, title: '', target: null, files: [], deletes: [], ops: [], notes: [], warnings: [], existing: null, url: '', alert: null, news: null, thumbSrc: null };
    var adds = []; // [zipPath, sitePath, transform]
    function pages(dir, list) {
      if (!Array.isArray(list) || !list.length) throw err('The package has no pages.');
      var paths = list.map(function (src, i) { var e = extOf(src) === 'jpg' || extOf(src) === 'jpeg' ? 'jpg' : 'webp'; var to = dir + pad(i + 1, 3) + '.' + e; adds.push([src, to]); return to; });
      Object.keys(tree).forEach(function (p) { if (p.indexOf(dir) === 0 && /^\d{3}\.(webp|jpg)$/.test(p.slice(dir.length)) && paths.indexOf(p) < 0) out.deletes.push(p); });
      return paths;
    }
    var n = +man.number;
    switch (pkg.type) {
      case 'manga': case 'shenanigans': {
        if (!(n >= 1 && n < 1000)) throw err('The package needs a chapter or issue number.');
        var isM = pkg.type === 'manga', dir = isM ? 'chapters/' + pad(n, 2) + '/' : 'shenanigans/' + pad(n, 3) + '/';
        var list = isM ? lib.MANGA : lib.SHENANIGANS;
        out.existing = (list || []).filter(function (c) { return +c.number === n; })[0] || null;
        var ps = pages(dir, man.pages);
        if (man.thumb) adds.push([man.thumb, dir + 'thumb.webp']);
        var entry = { number: n, title: man.title || ('Chapter ' + n), status: man.status != null ? man.status : (isM ? 'Complete · ' + Math.max(1, ps.length - 2) + ' pages' : '') };
        if (isM) entry.cover = man.thumb ? dir + 'thumb.webp' : ps[0];
        entry.pages = ps;
        out.ops.push({ list: isM ? 'MANGA' : 'SHENANIGANS', key: 'number', match: n, entry: entry });
        out.target = (isM ? 'manga/' : 'shenanigans/') + n;
        out.title = isM ? 'Manga Chapter ' + pad(n, 2) + ': ' + entry.title : 'Shenanigans #' + n + ': ' + entry.title;
        out.url = (isM ? 'read.html?ch=' : 'shenanigans.html?ch=') + n;
        out.thumbSrc = man.thumb || man.pages[0];
        out.notes.push(ps.length + ' pages' + (isM ? ' (page 001 is the front cover)' : ''));
        var short = isM ? 'Manga Chapter ' + n : 'Shenanigans #' + n;
        out.alert = { title: (short + ' is out: ' + entry.title).slice(0, 120), body: man.blurb || (isM ? 'A brand-new chapter of The Tomura Chronicles. Go read it!' : 'A new gag issue. It’s mostly Rin’s fault.'), url: out.url, image: man.thumb ? dir + 'thumb.webp' : ps[0] };
        out.news = { title: (isM ? 'Manga Chapter ' + pad(n, 2) : 'Shenanigans Issue #' + n) + ': “' + entry.title + '”',
          items: ['<strong>' + (isM ? 'Manga Chapter ' + pad(n, 2) : 'Shenanigans Issue #' + n) + ', “' + escHtml(entry.title) + '”:</strong> ' + escHtml(man.blurb || (ps.length + ' pages' + (isM ? '' : ', including the cover') + '.'))],
          links: [{ href: out.url, text: isM ? 'Read Chapter ' + pad(n, 2) : 'Read Issue #' + n }] };
        break;
      }
      case 'novel': {
        if (!(n >= 1 && n < 1000)) throw err('The package needs a chapter number.');
        var file = 'novel-' + pad(n, 2) + '.html';
        out.existing = (lib.NOVEL || []).filter(function (c) { return +c.number === n; })[0] || null;
        adds.push([man.page || 'page.html', file, 'restamp']);
        var ne = { number: n, title: man.title || ('Chapter ' + n), file: file, words: +man.words || 0, volume: man.volume || 'Volume 1', volumeName: man.volumeName || '' };
        out.ops.push({ list: 'NOVEL', key: 'number', match: n, entry: ne });
        out.target = 'novel/' + n; out.title = 'Light novel Chapter ' + pad(n, 2) + ': ' + ne.title; out.url = file;
        out.notes.push((ne.words ? ne.words.toLocaleString('en-GB') + ' words · ' : '') + ne.volume + (ne.volumeName ? ' · ' + ne.volumeName : ''));
        out.alert = { title: ('Light novel Chapter ' + n + ' is out: ' + ne.title).slice(0, 120), body: man.blurb || 'The next chapter of the light novel is up.', url: file, image: 'img/cover-novel.webp' };
        out.news = { title: 'Light novel Chapter ' + pad(n, 2) + ': “' + ne.title + '”', items: ['<strong>Light novel Chapter ' + pad(n, 2) + ', “' + escHtml(ne.title) + '”:</strong> ' + escHtml(man.blurb || 'read it page by page or as one long scroll.')], links: [{ href: file, text: 'Read Chapter ' + pad(n, 2) }] };
        break;
      }
      case 'gogo': {
        var s = man.slug || slug(man.title), gdir = 'gogo/' + s + '/';
        var entries = (lib.GOGO && lib.GOGO.entries) || [];
        var gi = -1; entries.forEach(function (b, i) { if (b.title === man.title || (b.pages && b.pages[0] && b.pages[0].indexOf(gdir) === 0)) gi = i; });
        out.existing = gi >= 0 ? entries[gi] : null;
        var gp = pages(gdir, man.pages);
        var ge = { title: man.title, description: man.description || '', pages: gp };
        out.ops.push({ list: 'GOGO.entries', key: 'title', match: out.existing ? out.existing.title : man.title, entry: ge });
        var book = (gi >= 0 ? gi : entries.length) + 1;
        out.target = 'gogo/' + book; out.title = man.title; out.url = 'gogo.html?book=' + book; out.thumbSrc = man.pages[0];
        out.notes.push(gp.length + ' pages (page 001 is the cover)');
        out.alert = { title: (man.title + ' is out!').slice(0, 120), body: man.blurb || man.description || 'A new GO! GO! Book from Eira-sensei.', url: out.url, image: gp[0] };
        out.news = { title: man.title, items: ['<strong>' + escHtml(man.title) + ':</strong> ' + escHtml(man.blurb || man.description || (gp.length + ' pages.'))], links: [{ href: out.url, text: 'Open ' + man.title }] };
        break;
      }
      case 'bts': {
        if (!man.group || !Array.isArray(man.items) || !man.items.length) throw err('The package needs a collection and at least one picture.');
        var grp = (lib.BTS || []).filter(function (g) { return g.id === man.group; })[0];
        var items = man.items.map(function (it) {
          var name = (it.name || it.file.split('/').pop()).toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
          adds.push([it.file, 'bts/' + name]);
          return { src: 'bts/' + name, title: it.title || name, caption: it.caption || '' };
        });
        var already = grp ? items.filter(function (it) { return grp.items.some(function (g) { return g.src === it.src; }); }).length : 0;
        out.existing = already ? grp : null;
        out.ops.push({ list: 'BTS.items', group: man.group, groupTitle: man.groupTitle || (grp && grp.title) || man.group, groupDescription: man.groupDescription || (grp && grp.description) || '', items: items });
        out.title = items.length + ' picture' + (items.length === 1 ? '' : 's') + ' for “' + ((grp && grp.title) || man.groupTitle || man.group) + '”';
        out.url = 'behind-the-scenes.html#type=' + man.group; out.thumbSrc = man.items[0].file;
        out.notes.push(grp ? 'Added to the “' + grp.title + '” collection' : 'A new collection: “' + (man.groupTitle || man.group) + '”');
        if (already) out.notes.push(already + ' of them replace pictures that are already there');
        out.alert = { title: 'New behind-the-scenes art: ' + ((grp && grp.title) || man.groupTitle || man.group), body: items.map(function (i) { return i.title; }).slice(0, 4).join(', '), url: out.url, image: items[0].src };
        out.news = null;
        break;
      }
      case 'character': {
        var c = man.entry || {};
        if (!/^[a-z0-9-]{2,30}$/.test(c.id || '')) throw err('The character needs an id (lowercase letters, like “hiruzen”).');
        out.existing = (lib.CHARACTERS || []).filter(function (x) { return x.id === c.id; })[0] || null;
        ['images', 'colour'].forEach(function (set) {
          Object.keys(man[set] || {}).forEach(function (k) {
            if (!/^(card|pose|face|photo|action|peek|run)$/.test(k)) return;
            var to = 'img/' + (set === 'colour' ? 'colour/' : '') + k + '-' + c.id + '.webp';
            adds.push([man[set][k], to]);
            if (k === 'action' && set === 'images' && !c.action) c.action = to;
            if (k === 'pose' && set === 'images' && c.pose && !c.pose.src) c.pose.src = to;
          });
        });
        out.ops.push({ list: 'CHARACTERS', key: 'id', match: c.id, entry: c });
        out.title = 'Character: ' + (c.name || c.id); out.url = 'characters.html#' + c.id;
        out.thumbSrc = (man.images && (man.images.card || man.images.pose || man.images.face)) || null;
        out.notes.push(Object.keys(man.images || {}).length + ' pictures' + (Object.keys(man.colour || {}).length ? ' + ' + Object.keys(man.colour).length + ' in colour' : ''));
        out.alert = { title: 'New character file: ' + (c.name || c.id), body: c.tagline || c.role || '', url: out.url, image: man.images && man.images.card ? 'img/card-' + c.id + '.webp' : null };
        out.news = null;
        break;
      }
      case 'news': {
        var u = man.entry || {};
        if (!u.title) throw err('The post needs a title.');
        if (!u.version) {
          var top = (lib.UPDATES || [])[0], m = top && /^v(\d+)(?:\.(\d+))?$/.exec(top.version || '');
          u.version = m ? 'v' + m[1] + '.' + ((+m[2] || 0) + 1) : 'v1';
        }
        if (!u.date) u.date = new Date().toISOString().slice(0, 10);
        out.existing = (lib.UPDATES || []).filter(function (x) { return x.version === u.version; })[0] || null;
        out.ops.push({ list: 'UPDATES', key: 'version', match: u.version, entry: u });
        var vid = String(u.version).toLowerCase().replace(/[^a-z0-9.-]/g, '');
        out.target = 'news/' + vid; out.title = 'What’s new ' + u.version + ': ' + u.title; out.url = 'updates.html#' + vid;
        var np = (u.items || []).length; out.notes.push(np + (np === 1 ? ' point' : ' points') + (u.groups ? ' in ' + u.groups.length + ' sections' : ''));
        out.alert = { title: u.title.slice(0, 120), body: String((u.items || [])[0] || '').replace(/<[^>]+>/g, '').slice(0, 300), url: out.url, image: null };
        out.news = null;
        break;
      }
      case 'patch': {
        (man.files || []).forEach(function (f) {
          if (!safePath(f.path)) throw err('Bad file name in the update: ' + f.path);
          adds.push(['files/' + f.path, f.path, 'check', f.from || null]);
        });
        (man.deletes || []).forEach(function (f) {
          var p = f.path || f;
          if (!safePath(p)) throw err('Bad file name in the update: ' + p);
          if (tree[p] === undefined) return;
          if (f.from && tree[p] !== f.from) out.warnings.push(p + ' was changed on the live site after this update was made; it will be deleted anyway.');
          out.deletes.push(p);
        });
        out.title = man.title || 'Website update';
        out.url = 'index.html';
        break;
      }
      case 'site': {
        var inPkg = {};
        pkg.zip.forEach(function (rel, f) {
          if (f.dir || rel.indexOf('files/') !== 0) return;
          var p = rel.slice(6);
          if (!safePath(p)) throw err('Bad file name in the website package: ' + p);
          if (isContent(p)) return;                 // chapters, pictures and the lists are never replaced by a website package
          inPkg[p] = 1; adds.push([rel, p]);
        });
        if (!Object.keys(inPkg).length) throw err('The website package is empty.');
        if (!inPkg['index.html']) throw err('The website package has no index.html, so it can’t be the whole website.');
        Object.keys(tree).forEach(function (p) { if (!isContent(p) && !inPkg[p] && !/^\.git/.test(p) && p !== 'README.md') out.deletes.push(p); });
        out.title = man.title || 'Whole website';
        out.url = 'index.html';
        break;
      }
    }
    out.title = (man.title && pkg.type !== 'manga' && pkg.type !== 'shenanigans' && pkg.type !== 'novel' && pkg.type !== 'bts' && pkg.type !== 'character' && pkg.type !== 'news') ? man.title : out.title;
    // read every file, work out its GitHub id, and compare with the live site
    return Promise.all(adds.map(function (a) {
      return bytes(zip, a[0]).then(function (u8) {
        if (a[2] === 'restamp') u8 = new TextEncoder().encode(restamp(new TextDecoder().decode(u8), ctx.stamps || {}));
        return gitSha(u8).then(function (sha) {
          var cur = tree[a[1]], status = cur === undefined ? 'new' : cur === sha ? 'same' : 'changed';
          if (a[2] === 'check' && a[3] && cur !== undefined && cur !== a[3] && cur !== sha) out.warnings.push(a[1] + ' was changed on the live site after this update was made. Installing will overwrite that change.');
          if (a[2] === 'check' && a[3] && cur === undefined) out.warnings.push(a[1] + ' isn’t on the live site any more; it will be added back.');
          return { path: a[1], zipPath: a[0], bytes: u8, sha: sha, status: status };
        });
      });
    })).then(function (files) {
      var seen = {};
      files.forEach(function (f) { if (!safePath(f.path)) throw err('Bad file name: ' + f.path); if (seen[f.path]) throw err('Two files in the package would both become ' + f.path + '.'); seen[f.path] = 1; });
      out.files = files;
      out.counts = { new: 0, changed: 0, same: 0, removed: out.deletes.length };
      files.forEach(function (f) { out.counts[f.status]++; });
      if (pkg.type === 'patch' && !files.length && !out.deletes.length) throw err('This update doesn’t contain any files.');
      return out;
    });
  }
  function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Make a package (used by the Packer): files = [{ path, data: Uint8Array|Blob|string }]
  function build(man, files) {
    var zip = new JSZip();
    man = Object.assign({ format: 'tmvs-package', version: 1, created: new Date().toISOString(), maker: 'TMVS Packer 1.0' }, man);
    zip.file('tmvs.json', JSON.stringify(man, null, 1));
    files.forEach(function (f) { zip.file(f.path, f.data); });
    return zip.generateAsync({ type: 'blob', compression: 'STORE', mimeType: 'application/zip' });   // pictures are already compressed
  }
  function fileName(man) {
    var t = TYPES[man.type], n = man.number;
    var base = { manga: 'Manga Chapter ' + pad(n, 2), shenanigans: 'Shenanigans Issue ' + pad(n, 3), novel: 'Light Novel Chapter ' + pad(n, 2),
      gogo: man.title, bts: 'Behind the Scenes - ' + (man.groupTitle || man.group), character: 'Character - ' + ((man.entry && man.entry.name) || ''),
      news: 'Whats new - ' + ((man.entry && (man.entry.version || man.entry.title)) || ''), patch: 'Website update - ' + (man.title || ''), site: 'Whole website - ' + (man.title || '') }[man.type];
    return String(base || 'package').replace(/[\\/:*?"<>|]+/g, '').trim() + '.' + t.ext;
  }

  window.TMVSPKG = { TYPES: TYPES, typeFromName: typeFromName, read: read, plan: plan, build: build, fileName: fileName, gitSha: gitSha,
    isContent: isContent, safePath: safePath, pad: pad, slug: slug, restamp: restamp };
})();
