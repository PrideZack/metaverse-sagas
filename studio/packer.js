/*
  TMVS PACKER (v20, v22.2): makes .tmvs* packages in the browser. Nothing is uploaded from here: the package is saved
  into your Pakages folder (or your Downloads), and you drop it on Studio (＋ Create › Upload). The formats are described in tmvs-packages.js.
  Pictures are converted to WebP (the website's picture format) and shrunk if they're bigger than the site needs.
*/
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var P = window.TMVSPKG, CFG = window.MEMBERS || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = P.pad;
  function toast(t) { var el = $('#st-toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4500); }
  var natural = function (a, b) { return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }); };
  var isImg = function (f) { return /^image\//.test(f.type) || /\.(webp|png|jpe?g|gif|avif)$/i.test(f.name); };

  var sb = null;
  try { if (CFG.url && CFG.key && window.supabase) sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } }); } catch (e) {}

  var LIB = null;
  var libP = fetch('../data/library.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    .then(function (l) { LIB = l || { MANGA: [], NOVEL: [], SHENANIGANS: [], GOGO: { entries: [] }, BTS: [], CHARACTERS: [], UPDATES: [] }; return LIB; });
  function nextNo(list) { return (list || []).reduce(function (m, c) { return Math.max(m, +c.number || 0); }, 0) + 1; }

  /* ---------------------------------------------------------------- pictures */
  var WEBP = (function () { try { var c = d.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function decode(file) {
    if (window.createImageBitmap) return createImageBitmap(file).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('Couldn’t open ' + file.name)); }; im.src = u; });
  }
  // → { data: Blob, ext: 'webp'|'jpg', w, h }. Keeps a WebP as it is when it's already small enough.
  function picture(file, maxW, crop) {
    return decode(file).then(function (im) {
      var w = im.width, h = im.height;
      if (!crop && /\.webp$/i.test(file.name) && w <= maxW) return { data: file, ext: 'webp', w: w, h: h };
      var sh = crop ? Math.min(h, Math.round(w * crop)) : h;     // crop = height/width ratio, from the top
      var scale = Math.min(1, maxW / w), cw = Math.round(w * scale), ch = Math.round(sh * scale);
      var c = d.createElement('canvas'); c.width = cw; c.height = ch;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, w, sh, 0, 0, cw, ch);
      return new Promise(function (res) { c.toBlob(function (b) { res(b); }, WEBP ? 'image/webp' : 'image/jpeg', WEBP ? 0.9 : 0.92); })
        .then(function (b) { return { data: b, ext: WEBP ? 'webp' : 'jpg', w: cw, h: ch }; });
    });
  }

  /* ---------------------------------------------------------------- the type picker */
  var ORDER = ['manga', 'shenanigans', 'novel', 'gogo', 'bts', 'character', 'news', 'patch', 'site'];
  var HELP = {
    manga: 'A chapter’s pages (the front cover first). Replaces the chapter if the number is already on the site.',
    shenanigans: 'An issue’s cover and pages.',
    novel: 'A finished light novel chapter page (.html).',
    gogo: 'A GO! GO! Book’s pages (the cover first).',
    bts: 'Sketches, model sheets, drafts for Behind the Scenes.',
    character: 'A character’s file and pictures.',
    news: 'A post for the “What’s new” page.',
    patch: 'Only the website files you changed (admins).',
    site: 'Every website file, for big changes (admins).'
  };
  var type = null, state = {};
  $('#pk-types').innerHTML = ORDER.map(function (k) {
    var T = P.TYPES[k];
    return '<button type="button" role="radio" aria-checked="false" data-type="' + k + '"><span class="pk-ico">' + T.icon + '</span><b>' + esc(T.label) + '</b><small>' + esc(HELP[k]) + '</small><code>.' + T.ext + '</code></button>';
  }).join('');
  $('#pk-types').addEventListener('click', function (e) { var b = e.target.closest('[data-type]'); if (b) pick(b.dataset.type); });
  var start = /[?&]type=([a-z]+)/.exec(location.search); if (start && P.TYPES[start[1]]) libP.then(function () { pick(start[1]); });

  function pick(k) {
    type = k; state = { pages: [], thumb: null, items: [], images: {}, colour: {}, html: null, folder: null };
    $$('#pk-types [data-type]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.type === k)); });
    libP.then(function () { form(); $('#pk-out').hidden = false; $('#pk-done').hidden = true; $('#pk-msg').textContent = ''; note(); $('#pk-form').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  function field(name, label, value, opts) {
    opts = opts || {};
    var inp = opts.area ? '<textarea class="st-input" name="' + name + '" rows="' + (opts.rows || 3) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + '>' + esc(value) + '</textarea>' :
      opts.select ? '<select class="st-input" name="' + name + '">' + opts.select.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' :
      '<input class="st-input" name="' + name + '" type="' + (opts.type || 'text') + '" value="' + esc(value) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (opts.min ? ' min="' + opts.min + '"' : '') + '>';
    return '<label class="pk-field' + (opts.wide ? ' pk-field--wide' : '') + '"><span>' + label + '</span>' + inp + (opts.hint ? '<small>' + opts.hint + '</small>' : '') + '</label>';
  }
  function dropZone(id, title, sub, opts) {
    opts = opts || {};
    return '<label class="st-drop pk-drop" data-drop="' + id + '" tabindex="0"><input type="file" hidden' + (opts.multiple ? ' multiple' : '') + (opts.folder ? ' webkitdirectory' : '') + ' accept="' + (opts.accept || 'image/*') + '">' +
      '<strong>' + title + '</strong><span>' + sub + '</span></label>';
  }
  function val(n) { var el = $('#pk-form [name="' + n + '"]'); return el ? el.value.trim() : ''; }

  function form() {
    var f = $('#pk-form'), T = P.TYPES[type], h = '<div class="st-card-head"><div><h2>2. ' + T.icon + ' ' + esc(T.label) + '</h2><p class="st-note">' + esc(HELP[type]) + '</p></div></div>';
    if (type === 'manga' || type === 'shenanigans') {
      var isM = type === 'manga', list = isM ? LIB.MANGA : LIB.SHENANIGANS, n = nextNo(list);
      h += '<div class="pk-grid">' + field('number', isM ? 'Chapter number' : 'Issue number', n, { type: 'number', min: 1, hint: 'Already on the site: ' + ((list || []).map(function (c) { return c.number; }).join(', ') || 'none') + '. Using one of those replaces it.' }) +
        field('title', isM ? 'Chapter title' : 'Issue title', '', { ph: isM ? 'Like “The Fall of a Hero”' : 'Like “There Are 2 Rins?”' }) +
        (isM ? field('status', 'Line under the title', '', { ph: 'Leave empty for “Complete · N pages”' }) : '') +
        field('blurb', 'One-line description (for the release alert and What’s new)', '', { area: true, rows: 2, wide: true }) + '</div>' +
        dropZone('pages', 'Drop the pages here', 'Pictures or a whole folder. They’re put in file-name order' + (isM ? '; the front cover is page 1.' : '; the cover is page 1.'), { multiple: true }) +
        '<p class="pk-or"><button type="button" class="st-linkbtn" data-folder="pages">or choose a folder</button></p>' +
        '<ol class="pk-pages" id="pk-pages"></ol>' +
        '<div class="pk-thumbrow">' + dropZone('thumb', 'Thumbnail (optional)', 'The small picture on the chapter list. Without one, the top of page 1 is used.') + '<div class="pk-thumb" id="pk-thumb"></div></div>';
    } else if (type === 'novel') {
      h += '<div class="pk-grid">' + field('number', 'Chapter number', nextNo(LIB.NOVEL), { type: 'number', min: 1 }) + field('title', 'Chapter title', '') +
        field('volume', 'Volume', (LIB.NOVEL.length ? LIB.NOVEL[LIB.NOVEL.length - 1].volume : 'Volume 1') || 'Volume 1') + field('volumeName', 'Volume name', (LIB.NOVEL.length ? LIB.NOVEL[LIB.NOVEL.length - 1].volumeName : '') || '') +
        field('words', 'Words', '', { type: 'number', hint: 'Counted from the page when you drop it.' }) +
        field('blurb', 'One-line description', '', { area: true, rows: 2, wide: true }) + '</div>' +
        dropZone('html', 'Drop the chapter page (.html)', 'The finished page, like novel-04.html. (Claude makes these from your manuscript.)', { accept: '.html,text/html' }) + '<p class="pk-file" id="pk-html"></p>';
    } else if (type === 'gogo') {
      h += '<div class="pk-grid">' + field('title', 'Book title', '', { ph: 'Like “GO! GO! Book 3: Ninjutsu”' }) + field('description', 'Description (shown on the GO! GO! page)', '', { area: true, rows: 2 }) +
        field('blurb', 'Release alert text (optional)', '', { area: true, rows: 2, wide: true }) + '</div>' +
        '<p class="st-note">Already on the site: ' + ((LIB.GOGO.entries || []).map(function (b) { return '“' + esc(b.title) + '”'; }).join(', ') || 'none') + '. Using the same title replaces that book.</p>' +
        dropZone('pages', 'Drop the pages here', 'Pictures or a folder, in file-name order. The cover is page 1.', { multiple: true }) +
        '<p class="pk-or"><button type="button" class="st-linkbtn" data-folder="pages">or choose a folder</button></p><ol class="pk-pages" id="pk-pages"></ol>';
    } else if (type === 'bts') {
      h += '<div class="pk-grid">' + field('group', 'Collection', (LIB.BTS[0] || {}).id || '', { select: (LIB.BTS || []).map(function (g) { return [g.id, g.title]; }).concat([['__new', '＋ A new collection…']]) }) +
        '<div class="pk-newgroup" hidden>' + field('groupTitle', 'New collection name', '') + field('groupDescription', 'Description', '', { area: true, rows: 2 }) + '</div></div>' +
        dropZone('items', 'Drop the pictures here', 'Each one gets a title and an optional caption below.', { multiple: true }) + '<ul class="pk-items" id="pk-items"></ul>';
    } else if (type === 'character') {
      var tpl = { id: '', no: String((LIB.CHARACTERS || []).length + 1).padStart(2, '0'), name: '', tagline: '', role: '', quote: '', quoteBy: '', profile: [['Age', ''], ['Birthday', '']], personality: '', appearance: '', stats: [], relationships: [] };
      h += '<div class="pk-grid">' + field('copyFrom', 'Start from', '', { select: [['', 'An empty file']].concat((LIB.CHARACTERS || []).map(function (c) { return [c.id, 'A copy of ' + c.name + '’s file (to edit or replace it)']; })) }) + '</div>' +
        field('entry', 'Character file (the same layout the website uses)', JSON.stringify(tpl, null, 2), { area: true, rows: 14, wide: true, hint: '“id” is the short lowercase name used in file names, like “hiruzen”. Using an id that’s already on the site replaces that character.' }) +
        '<h3 class="pk-h3">Pictures</h3><div class="pk-slots">' + ['card', 'pose', 'face', 'photo', 'action', 'peek', 'run'].map(function (k) {
          return '<div class="pk-slot" data-slot="' + k + '">' + dropZone('img:' + k, k, { card: 'Character card', pose: 'Full-body pose', face: 'Round face icon', photo: 'Photo', action: 'Action shot', peek: 'Peeking (Studio)', run: 'Running' }[k]) + '<div class="pk-slot-prev"></div>' +
            '<label class="pk-col"><input type="checkbox" data-colour="' + k + '"> colour version too</label></div>';
        }).join('') + '</div>';
    } else if (type === 'news') {
      var top = (LIB.UPDATES || [])[0], m = top && /^v(\d+)(?:\.(\d+))?$/.exec(top.version || '');
      h += '<div class="pk-grid">' + field('version', 'Version', m ? 'v' + m[1] + '.' + ((+m[2] || 0) + 1) : 'v1', { hint: 'The newest now is ' + (top ? esc(top.version) : 'none') + '. The same version replaces that post.' }) +
        field('date', 'Date', new Date().toISOString().slice(0, 10), { type: 'date' }) + field('title', 'Title', '', { wide: true }) +
        field('items', 'Points (one per line; <strong>bold</strong> is fine)', '', { area: true, rows: 6, wide: true }) +
        field('links', 'Buttons (optional, one per line: Text | page.html)', '', { area: true, rows: 2, wide: true, ph: 'Read Chapter 05 | read.html?ch=5' }) + '</div>';
    } else if (type === 'patch' || type === 'site') {
      h += '<div class="pk-grid">' + field('title', 'What changed (a short name)', '', { wide: true, ph: type === 'patch' ? 'Like “Bigger buttons on phones”' : 'Like “Version 21: the new home page”' }) + '</div>' +
        '<p class="st-note">Choose the website folder on your computer (the one with index.html in it, like <code>metaverse-sagas-v18</code>). ' +
        (type === 'patch' ? 'The Packer compares every file with the live website and only packs the ones that are different.' : 'Every website file is packed (chapters, pictures and the content lists are left out: they’re never replaced by a website package).') + '</p>' +
        '<p><button type="button" class="st-btn" data-folder="folder">📁 Choose the website folder…</button></p><div id="pk-site"></div>';
    }
    f.innerHTML = h; f.hidden = false;
    wire(f);
  }

  /* ---------------------------------------------------------------- dropping files */
  function wire(f) {
    $$('[data-drop]', f).forEach(function (z) {
      var input = $('input', z);
      input.addEventListener('change', function () { got(z.dataset.drop, input.files); input.value = ''; });
      z.addEventListener('dragover', function (e) { e.preventDefault(); z.classList.add('is-over'); });
      z.addEventListener('dragleave', function () { z.classList.remove('is-over'); });
      z.addEventListener('drop', function (e) { e.preventDefault(); z.classList.remove('is-over'); filesFromDrop(e.dataTransfer).then(function (fs) { got(z.dataset.drop, fs); }); });
      z.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    });
    $$('[data-folder]', f).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = d.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true;
        i.addEventListener('change', function () { got(b.dataset.folder, i.files); });
        i.click();
      });
    });
    var g = $('[name=group]', f); if (g) g.addEventListener('change', function () { $('.pk-newgroup', f).hidden = g.value !== '__new'; });
    var cf = $('[name=copyFrom]', f); if (cf) cf.addEventListener('change', function () {
      var c = (LIB.CHARACTERS || []).filter(function (x) { return x.id === cf.value; })[0];
      if (c) { c = JSON.parse(JSON.stringify(c)); delete c.action; if (c.pose) delete c.pose.src; $('[name=entry]', f).value = JSON.stringify(c, null, 2); }
    });
    f.addEventListener('input', note);
  }
  // folders dropped from Explorer/Finder: walk them
  function filesFromDrop(dt) {
    var items = dt.items && dt.items.length && dt.items[0].webkitGetAsEntry ? Array.prototype.map.call(dt.items, function (i) { return i.webkitGetAsEntry(); }).filter(Boolean) : null;
    if (!items) return Promise.resolve(Array.prototype.slice.call(dt.files));
    var out = [];
    function walk(entry, path) {
      if (entry.isFile) return new Promise(function (res) { entry.file(function (f) { try { Object.defineProperty(f, 'relPath', { value: path + f.name }); } catch (e) {} out.push(f); res(); }, function () { res(); }); });
      var r = entry.createReader(), all = [];
      return new Promise(function (res) {
        (function more() { r.readEntries(function (es) { if (!es.length) res(Promise.all(all.map(function (x) { return walk(x, path + entry.name + '/'); }))); else { all = all.concat(Array.prototype.slice.call(es)); more(); } }, function () { res(); }); })();
      });
    }
    return Promise.all(items.map(function (e) { return walk(e, ''); })).then(function () { return out; });
  }
  function rel(f) { return f.relPath || f.webkitRelativePath || f.name; }

  function got(slot, list) {
    var files = Array.prototype.slice.call(list || []);
    if (slot === 'pages') {
      var imgs = files.filter(isImg).sort(function (a, b) { return natural(rel(a), rel(b)); });
      if (!imgs.length) { toast('No pictures in there.'); return; }
      state.pages = state.pages.concat(imgs.map(function (f) { return { file: f, url: URL.createObjectURL(f) }; }));
      drawPages();
    } else if (slot === 'thumb') {
      var t = files.filter(isImg)[0]; if (!t) return;
      state.thumb = { file: t, url: URL.createObjectURL(t) };
      $('#pk-thumb').innerHTML = '<img src="' + state.thumb.url + '" alt=""><button type="button" class="st-linkbtn" data-unthumb>Remove</button>';
      $('[data-unthumb]').addEventListener('click', function () { state.thumb = null; $('#pk-thumb').innerHTML = ''; });
    } else if (slot === 'html') {
      var hf = files.filter(function (f) { return /\.html?$/i.test(f.name); })[0]; if (!hf) { toast('Drop the chapter’s .html page.'); return; }
      hf.text().then(function (txt) {
        state.html = { file: hf, text: txt };
        var doc = new DOMParser().parseFromString(txt, 'text/html');
        var words = Array.prototype.map.call(doc.querySelectorAll('article.novel'), function (a) { return a.textContent; }).join(' ').split(/\s+/).filter(Boolean).length;
        if (words && !val('words')) $('#pk-form [name=words]').value = words;
        var m = /novel-(\d+)\.html/i.exec(hf.name); if (m) $('#pk-form [name=number]').value = +m[1];
        var t = doc.querySelector('.ln-ch .ln-name'), vn = doc.querySelector('.ln-vol .ln-name'), vo = doc.querySelector('.ln-vol .ln-no');
        if (vn && !val('volumeName')) $('#pk-form [name=volumeName]').value = vn.textContent.trim();
        if (vo) $('#pk-form [name=volume]').value = vo.textContent.trim();
        if (t && !val('title')) $('#pk-form [name=title]').value = t.textContent.trim();
        $('#pk-html').textContent = '✓ ' + hf.name + ' (' + (words ? words.toLocaleString('en-GB') + ' words' : 'no chapter text found') + ')';
        note();
      });
    } else if (slot === 'items') {
      files.filter(isImg).sort(function (a, b) { return natural(a.name, b.name); }).forEach(function (f) {
        state.items.push({ file: f, url: URL.createObjectURL(f), title: f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' '), caption: '' });
      });
      drawItems();
    } else if (/^img:/.test(slot)) {
      var k = slot.slice(4), im = files.filter(isImg)[0]; if (!im) return;
      state.images[k] = { file: im, url: URL.createObjectURL(im) };
      var s = $('.pk-slot[data-slot="' + k + '"] .pk-slot-prev'); s.innerHTML = '<img src="' + state.images[k].url + '" alt="">';
    } else if (slot === 'folder') {
      siteFolder(files);
    }
    note();
  }
  function drawPages() {
    var ol = $('#pk-pages'); if (!ol) return;
    ol.innerHTML = state.pages.map(function (p, i) {
      return '<li data-i="' + i + '"><img src="' + p.url + '" alt="" loading="lazy"><span class="pk-no">' + pad(i + 1, 3) + (i === 0 ? ' · cover' : '') + '</span><small title="' + esc(rel(p.file)) + '">' + esc(p.file.name) + '</small>' +
        '<span class="pk-move"><button type="button" data-mv="-1" aria-label="Move earlier"' + (i ? '' : ' disabled') + '>◀</button><button type="button" data-mv="x" aria-label="Remove">✕</button><button type="button" data-mv="1" aria-label="Move later"' + (i < state.pages.length - 1 ? '' : ' disabled') + '>▶</button></span></li>';
    }).join('') + (state.pages.length ? '<li class="pk-clear"><button type="button" class="st-linkbtn" data-mv="all">Remove all</button></li>' : '');
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mv]'); if (!b) return;
    if (b.dataset.mv === 'all') { state.pages = []; drawPages(); note(); return; }
    var i = +b.closest('li').dataset.i;
    if (b.dataset.mv === 'x') state.pages.splice(i, 1);
    else { var j = i + +b.dataset.mv, t = state.pages[i]; state.pages[i] = state.pages[j]; state.pages[j] = t; }
    drawPages(); note();
  });
  function drawItems() {
    $('#pk-items').innerHTML = state.items.map(function (it, i) {
      return '<li data-i="' + i + '"><img src="' + it.url + '" alt=""><div><input class="st-input" data-it="title" value="' + esc(it.title) + '" aria-label="Title"><input class="st-input" data-it="caption" value="' + esc(it.caption) + '" placeholder="Caption (optional)" aria-label="Caption"></div><button type="button" class="st-iconbtn" data-itx aria-label="Remove">✕</button></li>';
    }).join('');
  }
  d.addEventListener('input', function (e) { var k = e.target.dataset.it; if (k) state.items[+e.target.closest('li').dataset.i][k] = e.target.value; });
  d.addEventListener('click', function (e) { var b = e.target.closest('[data-itx]'); if (b) { state.items.splice(+b.closest('li').dataset.i, 1); drawItems(); note(); } });

  /* ---------------------------------------------------------------- website folders (patch / site) */
  var SKIP = /(^|\/)(\.git|\.github|node_modules|_work|_to_delete|\.wrangler)(\/|$)|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i;
  function liveTree() {
    var viaStudio = sb ? sb.auth.getSession().then(function (r) {
      var t = r.data && r.data.session && r.data.session.access_token; if (!t) throw new Error('no session');
      return fetch('/api/gh/git/trees/master?recursive=1', { headers: { authorization: 'Bearer ' + t } }).then(function (x) { if (!x.ok) throw new Error('studio ' + x.status); return x.json(); });
    }) : Promise.reject(new Error('no supabase'));
    return viaStudio.catch(function () {
      return fetch('https://api.github.com/repos/PrideZack/metaverse-sagas/git/trees/master?recursive=1').then(function (x) { if (!x.ok) throw new Error('github ' + x.status); return x.json(); });
    }).then(function (j) { var t = {}; (j.tree || []).forEach(function (x) { if (x.type === 'blob') t[x.path] = x.sha; }); return t; });
  }
  function siteFolder(files) {
    var box = $('#pk-site');
    var list = files.map(function (f) { return { file: f, path: rel(f) }; });
    // strip the folder's own name ("metaverse-sagas-v18/index.html" → "index.html")
    var roots = {}; list.forEach(function (x) { roots[x.path.split('/')[0]] = 1; });
    if (Object.keys(roots).length === 1 && list.every(function (x) { return x.path.indexOf('/') > 0; })) list.forEach(function (x) { x.path = x.path.slice(x.path.indexOf('/') + 1); });
    list = list.filter(function (x) { return !SKIP.test(x.path) && !P.isContent(x.path) && P.safePath(x.path); });
    if (!list.some(function (x) { return x.path === 'index.html'; })) { box.innerHTML = '<p class="st-msg">That folder has no index.html at the top, so it isn’t the website folder.</p>'; state.folder = null; note(); return; }
    box.innerHTML = '<p class="st-note">Reading ' + list.length + ' website files and comparing them with the live site…</p>';
    Promise.all([liveTree().catch(function () { return null; }), Promise.all(list.map(function (x) { return x.file.arrayBuffer().then(function (b) { x.bytes = new Uint8Array(b); return P.gitSha(x.bytes); }).then(function (s) { x.sha = s; }); }))]).then(function (r) {
      var tree = r[0];
      if (type === 'patch' && !tree) { box.innerHTML = '<p class="st-msg">Couldn’t reach the live website to compare. Log in to Studio in this browser first, then choose the folder again.</p>'; return; }
      list.forEach(function (x) { x.live = tree ? tree[x.path] : undefined; x.status = !tree ? 'new' : x.live === undefined ? 'new' : x.live === x.sha ? 'same' : 'changed'; });
      var here = {}; list.forEach(function (x) { here[x.path] = 1; });
      var gone = tree ? Object.keys(tree).filter(function (p) { return !here[p] && !P.isContent(p) && !SKIP.test(p) && p !== 'README.md'; }) : [];
      state.folder = { list: list, tree: tree, gone: gone };
      var ch = list.filter(function (x) { return x.status !== 'same'; });
      if (type === 'patch') {
        box.innerHTML = !ch.length && !gone.length ? '<p class="st-ok">Everything in this folder is already on the live website. Nothing to pack.</p>' :
          '<p><b>' + ch.length + ' file' + (ch.length === 1 ? ' is' : 's are') + ' different</b> from the live website. Untick any you don’t want in this update.</p><ul class="pk-filelist">' +
          ch.map(function (x) { return '<li><label><input type="checkbox" data-pf="' + esc(x.path) + '" checked> <b>' + x.status + '</b> ' + esc(x.path) + '</label></li>'; }).join('') + '</ul>' +
          (gone.length ? '<p><b>' + gone.length + ' file' + (gone.length === 1 ? ' is' : 's are') + ' on the live site but not in your folder.</b> Tick the ones this update should delete:</p><ul class="pk-filelist">' +
            gone.map(function (p) { return '<li><label><input type="checkbox" data-pd="' + esc(p) + '"> <b>delete</b> ' + esc(p) + '</label></li>'; }).join('') + '</ul>' : '');
        if (ch.length > 25) box.insertAdjacentHTML('afterbegin', '<p class="st-warn">⚠️ That’s a lot of changed files. If most of the website changed, a “Whole website” package is safer.</p>');
      } else {
        box.innerHTML = '<p><b>' + list.length + ' website files</b> will be packed' + (tree ? ' (' + ch.length + ' different from the live site' + (gone.length ? ', and ' + gone.length + ' live file' + (gone.length === 1 ? '' : 's') + ' that aren’t in your folder will be removed' : '') + ').' : '.') + '</p>' +
          (tree && gone.length ? '<details><summary>Files that will be removed</summary><ul class="pk-filelist">' + gone.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></details>' : '') +
          (tree && ch.length < 15 ? '<p class="st-note">💡 Only ' + ch.length + ' file' + (ch.length === 1 ? ' is' : 's are') + ' different: a smaller “Website update” package does the same job.</p>' : '');
      }
      note();
    });
  }

  /* ---------------------------------------------------------------- where packages are saved (v22.2)
     With Chrome or Edge you choose the Pakages folder once (…\Studio SAKKA Productions\04 Website\Pakages). The Packer
     remembers it, and every package goes straight into a version folder inside it, like Pakages\v23\, numbered in the
     order you make them ("1 …", "2 …"), which is also the order to upload them in. Making the same package again replaces
     it and keeps its number. Without the folder (or in other browsers), packages go to your Downloads as before. */
  var DIR = null, verTouched = false;
  var FS_OK = typeof window.showDirectoryPicker === 'function';
  function idb(mode, fn) {
    return new Promise(function (res, rej) {
      var rq = indexedDB.open('tmvs-packer', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = function () { rej(rq.error); };
      rq.onsuccess = function () {
        var db = rq.result, tx = db.transaction('kv', mode), st = tx.objectStore('kv'), r = fn(st);
        tx.oncomplete = function () { db.close(); res(r && 'result' in r ? r.result : undefined); };
        tx.onerror = function () { db.close(); rej(tx.error); };
      };
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function topMajor() { var t = (LIB && LIB.UPDATES || [])[0], m = t && /^v(\d+)/.exec(t.version || ''); return m ? +m[1] : 0; }
  function cleanVer(v) { v = String(v || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' '); return /^\d/.test(v) ? 'v' + v : v; }
  function defaultVer() { return lsGet('pkVerFolder') || ('v' + (topMajor() + 1)); }
  function newsVer() { var m = /^v?(\d+)/.exec(val('version')); return m ? 'v' + m[1] : ''; }
  function showDir() {
    $('#pk-dir').textContent = DIR ? DIR.name + '\\' + (cleanVer($('#pk-ver').value) || '…') + '\\' : 'your Downloads';
    $('#pk-dir-pick').textContent = DIR ? 'Change folder…' : 'Choose the Pakages folder…';
    $('#pk-dir-forget').hidden = !DIR; $('#pk-ver-row').hidden = !DIR;
    var n = $('#pk-save-note');
    if (!FS_OK) { n.hidden = false; n.textContent = 'This browser saves packages to your Downloads. Open the Packer in Chrome or Edge to save them straight into the Pakages folder.'; $('#pk-dir-pick').hidden = true; }
    else if (DIR && DIR.name.toLowerCase().indexOf('pakage') < 0 && DIR.name.toLowerCase().indexOf('package') < 0) { n.hidden = false; n.textContent = 'Heads up: this folder is called “' + DIR.name + '”, not “Pakages”. Packages will still be saved there.'; }
    else n.hidden = true;
  }
  function syncVer() {
    if (type === 'news' && !verTouched && newsVer()) $('#pk-ver').value = newsVer();
    showDir();
  }
  $('#pk-ver').value = lsGet('pkVerFolder') || '';
  $('#pk-ver').addEventListener('input', function () { verTouched = true; showDir(); });
  d.addEventListener('input', function (e) { if (e.target && e.target.name === 'version') syncVer(); });
  libP.then(function () { if (!$('#pk-ver').value) $('#pk-ver').value = defaultVer(); showDir(); });
  if (FS_OK) idb('readonly', function (st) { return st.get('dir'); }).then(function (h) { if (h) { DIR = h; showDir(); } }).catch(function () {});
  else showDir();
  $('#pk-dir-pick').addEventListener('click', function () {
    window.showDirectoryPicker({ id: 'tmvs-pakages', mode: 'readwrite', startIn: 'documents' }).then(function (h) {
      DIR = h; showDir(); toast('Packages will be saved into ' + h.name + '.');
      return idb('readwrite', function (st) { return st.put(h, 'dir'); });
    }).catch(function (e) { if (e && e.name !== 'AbortError') toast('Couldn’t use that folder: ' + (e.message || e)); });
  });
  $('#pk-dir-forget').addEventListener('click', function () {
    DIR = null; showDir(); idb('readwrite', function (st) { return st.delete('dir'); }).catch(function () {});
  });
  // Ask for write permission while the click is still "fresh" (browsers only allow the prompt inside a click).
  function askPermission() {
    if (!DIR) return Promise.resolve(false);
    var o = { mode: 'readwrite' };
    return DIR.queryPermission(o).then(function (p) { return p === 'granted' ? p : DIR.requestPermission(o); })
      .then(function (p) { return p === 'granted'; }).catch(function () { return false; });
  }
  // → the name the file was saved under
  function saveToFolder(blob, name, ver) {
    return DIR.getDirectoryHandle(ver, { create: true }).then(function (sub) {
      var names = [], it = sub.values();
      function next() {
        return it.next().then(function (r) { if (r.done) return; if (r.value.kind === 'file') names.push(r.value.name); return next(); });
      }
      return next().then(function () {
        var strip = function (n) { return n.replace(/^\d+\s+/, ''); };
        var same = names.filter(function (n) { return strip(n) === name; })[0];
        var max = names.reduce(function (m, n) { var k = /^(\d+)\s/.exec(n); return k ? Math.max(m, +k[1]) : m; }, 0);
        var final = same || ((max + 1) + ' ' + name);
        return sub.getFileHandle(final, { create: true }).then(function (fh) { return fh.createWritable(); })
          .then(function (w) { return w.write(blob).then(function () { return w.close(); }); })
          .then(function () { return final; });
      });
    });
  }

  /* ---------------------------------------------------------------- building */
  function note() {
    var n = $('#pk-out-note'); if (!n || !type) return;
    var man = { type: type, number: +val('number') || 0, title: val('title'), group: val('group'), groupTitle: val('groupTitle'), entry: { name: '', version: val('version'), title: val('title') } };
    if (type === 'bts' && man.group !== '__new') man.groupTitle = ((LIB.BTS || []).filter(function (g) { return g.id === man.group; })[0] || {}).title;
    if (type === 'character') { try { man.entry = JSON.parse(val('entry')); } catch (e) {} }
    $('#pk-out-note').innerHTML = 'You’ll get <b>' + esc(P.fileName(man)) + '</b>. Drop it on Studio to upload it.';
    if (typeof syncVer === 'function') syncVer();
  }
  $('#pk-build').addEventListener('click', function () {
    var b = this, msg = $('#pk-msg'); msg.textContent = '';
    var progress = function (t) { $('#pk-progress').textContent = t; };
    b.disabled = true;
    var ver = cleanVer($('#pk-ver').value) || defaultVer(), canWrite = askPermission();
    canWrite.then(function () { return collect(); }).then(function (r) {
      progress('Zipping…');
      return P.build(r.man, r.files).then(function (blob) { return { blob: blob, man: r.man, count: r.files.length }; });
    }).then(function (r) {
      var name = P.fileName(r.man), url = URL.createObjectURL(r.blob);
      var size = ' (' + (r.blob.size / 1048576).toFixed(1) + ' MB)', count = r.count + ' file' + (r.count === 1 ? '' : 's');
      var finish = function (where) {
        var done = $('#pk-done'); done.hidden = false;
        done.innerHTML = '<p class="st-ok">✓ Packed ' + count + ' into <b>' + esc(where.name) + '</b>' + size + '. ' + where.text + '</p>' +
          '<p><a class="st-btn" href="' + url + '" download="' + esc(name) + '">Download a copy</a> <a class="st-btn st-btn--primary" href="./#uploads">Go to Studio and upload it →</a></p>';
        progress('');
      };
      var download = function (why) {
        var a = d.createElement('a'); a.href = url; a.download = name; d.body.appendChild(a); a.click(); a.remove();
        finish({ name: name, text: 'It’s in your Downloads.' + (why ? ' (' + why + ')' : '') });
      };
      return canWrite.then(function (ok) {
        if (!DIR) return download();
        if (!ok) return download('The Packer wasn’t allowed to save into ' + DIR.name + ', so it went to Downloads.');
        progress('Saving into ' + DIR.name + '\\' + ver + '…');
        return saveToFolder(r.blob, name, ver).then(function (final) {
          lsSet('pkVerFolder', ver);
          finish({ name: final, text: 'It’s saved in <b>' + esc(DIR.name + '\\' + ver) + '</b>.' });
          toast('Saved: ' + DIR.name + '\\' + ver + '\\' + final);
        }, function (e) { download('Couldn’t save into the folder: ' + (e.message || e)); });
      });
    }).catch(function (e) { msg.textContent = e.message || String(e); progress(''); }).then(function () { b.disabled = false; });
  });
  function need(c, m) { if (!c) throw new Error(m); }
  function pagesInto(man, files, maxW) {
    need(state.pages.length, 'Add the pages first.');
    var i = 0;
    return state.pages.reduce(function (p, pg) {
      return p.then(function () {
        i++; $('#pk-progress').textContent = 'Preparing page ' + i + ' of ' + state.pages.length + '…';
        return picture(pg.file, maxW).then(function (r) { var z = 'pages/' + pad(i, 3) + '.' + r.ext; files.push({ path: z, data: r.data }); man.pages.push(z); });
      });
    }, Promise.resolve());
  }
  function collect() {
    var man = { type: type }, files = [];
    if (type === 'manga' || type === 'shenanigans') {
      man.number = +val('number'); need(man.number >= 1, 'Type the ' + (type === 'manga' ? 'chapter' : 'issue') + ' number.');
      man.title = val('title'); need(man.title, 'Give it a title.');
      if (type === 'manga' && val('status')) man.status = val('status');
      if (val('blurb')) man.blurb = val('blurb');
      man.pages = [];
      return pagesInto(man, files, 1600).then(function () {
        $('#pk-progress').textContent = 'Making the thumbnail…';
        return picture(state.thumb ? state.thumb.file : state.pages[0].file, 500, state.thumb ? 0 : 1.4).then(function (r) {
          if (r.ext !== 'webp') return;            // the thumbnail has to be WebP; without it the site uses page 1
          files.push({ path: 'thumb.webp', data: r.data }); man.thumb = 'thumb.webp';
        });
      }).then(function () { return { man: man, files: files }; });
    }
    if (type === 'novel') {
      man.number = +val('number'); need(man.number >= 1, 'Type the chapter number.');
      man.title = val('title'); need(man.title, 'Give the chapter a title.');
      need(state.html, 'Drop the chapter page (.html).');
      man.words = +val('words') || 0; man.volume = val('volume') || 'Volume 1'; man.volumeName = val('volumeName'); if (val('blurb')) man.blurb = val('blurb');
      man.page = 'page.html'; files.push({ path: 'page.html', data: state.html.text });
      return { man: man, files: files };
    }
    if (type === 'gogo') {
      man.title = val('title'); need(man.title, 'Give the book a title.');
      man.description = val('description'); if (val('blurb')) man.blurb = val('blurb');
      var ex = (LIB.GOGO.entries || []).filter(function (b) { return b.title === man.title; })[0];
      man.slug = ex && ex.pages && ex.pages[0] ? ex.pages[0].split('/')[1] : P.slug(man.title);
      man.pages = [];
      return pagesInto(man, files, 1600).then(function () { return { man: man, files: files }; });
    }
    if (type === 'bts') {
      need(state.items.length, 'Add some pictures first.');
      man.group = val('group');
      if (man.group === '__new') { man.groupTitle = val('groupTitle'); need(man.groupTitle, 'Name the new collection.'); man.group = P.slug(man.groupTitle); man.groupDescription = val('groupDescription'); }
      man.items = [];
      var i = 0;
      return state.items.reduce(function (p, it) {
        return p.then(function () {
          i++; $('#pk-progress').textContent = 'Preparing picture ' + i + ' of ' + state.items.length + '…';
          return picture(it.file, 2000).then(function (r) {
            var base = (P.slug(it.title) || 'picture-' + i) + '.' + r.ext, z = 'items/' + pad(i, 3) + '-' + base;
            files.push({ path: z, data: r.data }); man.items.push({ file: z, name: base, title: it.title, caption: it.caption });
          });
        });
      }, Promise.resolve()).then(function () { return { man: man, files: files }; });
    }
    if (type === 'character') {
      try { man.entry = JSON.parse(val('entry')); } catch (e) { throw new Error('The character file has a mistake in it (check the commas and quotes): ' + e.message); }
      need(/^[a-z0-9-]{2,30}$/.test(man.entry.id || ''), 'The character needs an "id": lowercase letters, like "hiruzen".');
      need(man.entry.name, 'The character needs a "name".');
      man.images = {}; man.colour = {};
      var keys = Object.keys(state.images);
      need(keys.length || (LIB.CHARACTERS || []).some(function (c) { return c.id === man.entry.id; }), 'Add at least the card picture.');
      var MAX = { card: 900, pose: 1400, face: 400, photo: 1200, action: 1600, peek: 600, run: 900 };
      return keys.reduce(function (p, k) {
        return p.then(function () {
          return picture(state.images[k].file, MAX[k]).then(function (r) {
            need(r.ext === 'webp', 'This browser can’t make WebP pictures. Use Chrome, Edge or Firefox for character pictures.');
            files.push({ path: 'images/' + k + '.webp', data: r.data }); man.images[k] = 'images/' + k + '.webp';
            var col = $('[data-colour="' + k + '"]'); if (col && col.checked) man.colour[k] = 'images/' + k + '.webp';
          });
        });
      }, Promise.resolve()).then(function () { return { man: man, files: files }; });
    }
    if (type === 'news') {
      var items = val('items').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      need(val('title'), 'Give the post a title.'); need(items.length, 'Add at least one point.');
      var links = val('links').split(/\n+/).map(function (l) { var p = l.split('|'); return p.length === 2 && p[0].trim() && p[1].trim() ? { text: p[0].trim(), href: p[1].trim() } : null; }).filter(Boolean);
      man.entry = { version: val('version'), date: val('date'), title: val('title'), items: items };
      if (links.length) man.entry.links = links;
      return { man: man, files: files };
    }
    if (type === 'patch' || type === 'site') {
      need(state.folder, 'Choose the website folder first.');
      man.title = val('title'); need(man.title, 'Give the update a short name.');
      if (type === 'patch') {
        var pick = {}; $$('[data-pf]').forEach(function (c) { if (c.checked) pick[c.dataset.pf] = 1; });
        var dels = $$('[data-pd]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.pd; });
        var ch = state.folder.list.filter(function (x) { return pick[x.path]; });
        need(ch.length || dels.length, 'Tick at least one file.');
        man.files = ch.map(function (x) { files.push({ path: 'files/' + x.path, data: x.bytes }); return x.live ? { path: x.path, from: x.live } : { path: x.path }; });
        man.deletes = dels.map(function (p) { return { path: p, from: state.folder.tree[p] }; });
      } else {
        state.folder.list.forEach(function (x) { files.push({ path: 'files/' + x.path, data: x.bytes }); });
      }
      return { man: man, files: files };
    }
    throw new Error('Pick what you’re packing first.');
  }
})();
