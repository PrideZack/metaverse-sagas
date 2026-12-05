/*
  TMVS STUDIO (v20): ＋ Create (upload packages) and the Uploads section (drafts, scheduled, history, undo).

  How an upload works:
   1. Studio opens each package (studio/tmvs-packages.js) and compares it with the live website: which files are new,
      changed, the same or removed, and whether it replaces something that's already there.
   2. The files go to the website's GitHub repository through the Studio service (/api/gh, Cloudflare), and are kept
      in a draft (a hidden "studio-draft-..." tag), so nothing is live yet.
   3. Supabase stores the release (studio_releases). "Publish now" asks /api/publish to put it live in one commit;
      "Schedule" lets Supabase's timer call /api/cron when it's due; "Draft" waits in Uploads.
   Cloudflare puts every commit online by itself within a minute or two, and every upload can be undone.
*/
(function () {
  'use strict';
  window.StudioUpload = function (S) {
    var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
    var esc = S.esc, P = window.TMVSPKG;
    var me = S.me;

    function token() { return S.sb.auth.getSession().then(function (r) { return r.data && r.data.session ? r.data.session.access_token : ''; }); }
    function api(path, opts) {
      opts = opts || {};
      return token().then(function (t) {
        return fetch('/api/' + path, { method: opts.method || 'GET', body: opts.body, headers: Object.assign({ authorization: 'Bearer ' + t, 'content-type': 'application/json' }, opts.headers || {}) });
      }).then(function (r) {
        return r.text().then(function (txt) {
          var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
          if (!r.ok) {
            var msg = (j && (j.message || (j.error === 'not_set_up' ? 'The Studio service isn’t set up yet (see Uploads › Setup).' : j.error === 'team_only' ? 'Please log in again.' : j.error === 'admins_only' ? 'Only admins can change the website itself.' : j.error))) || ('The Studio service answered ' + r.status + '.');
            var e = new Error(msg); e.status = r.status; e.data = j; throw e;
          }
          return j;
        });
      });
    }
    var gh = function (path, method, body) { return api('gh/' + path, { method: method, body: body === undefined ? undefined : JSON.stringify(body) }); };
    function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
    function fromB64(s) { var bin = atob(String(s).replace(/\s+/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    var health = null;
    function checkHealth() { return fetch('/api/health', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (h) { health = h; return h; }); }

    // what's live right now: every file (path → GitHub id), the content lists, and the script version stamps
    function liveContext() {
      return Promise.all([
        gh('git/ref/heads/master'),
        gh('git/trees/master?recursive=1'),
        gh('contents/data/library.json?ref=master').catch(function () { return null; }),
        fetch('../novel.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })
      ]).then(function (r) {
        var tree = {}; (r[1].tree || []).forEach(function (t) { if (t.type === 'blob') tree[t.path] = t.sha; });
        var lib = null;
        if (r[2] && r[2].content) { try { lib = JSON.parse(new TextDecoder().decode(fromB64(r[2].content))); } catch (e) {} }
        if (!lib) lib = { MANGA: window.MANGA || [], NOVEL: window.NOVEL || [], SHENANIGANS: window.SHENANIGANS || [], GOGO: window.GOGO || { entries: [] }, BTS: window.BTS || [], CHARACTERS: window.CHARACTERS || [], UPDATES: window.UPDATES || [] };
        var stamps = {}; r[3].replace(/((?:js|css)\/[A-Za-z0-9._\/-]+\.(?:js|css))\?v=([0-9a-f]+)/g, function (a, p, v) { stamps[p] = v; });
        return { head: r[0].object.sha, treeSha: r[1].sha, tree: tree, lib: lib, stamps: stamps };
      });
    }

    /* ---------------------------------------------------------------- ＋ Create menu */
    var createBtn = $('#st-create'), menu = $('#st-create-menu');
    createBtn.hidden = false;
    createBtn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; createBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
    d.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; createBtn.setAttribute('aria-expanded', 'false'); } });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('[data-create]'); if (!b) return;
      menu.hidden = true;
      if (b.dataset.create === 'upload') openUpload();
      if (b.dataset.create === 'post') location.hash = '#posts';
      if (b.dataset.create === 'packer') window.open('packer.html', '_blank', 'noopener');
    });
    // drop packages anywhere on Studio
    d.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) { e.preventDefault(); d.body.classList.add('st-dropping'); } });
    d.addEventListener('dragleave', function (e) { if (!e.relatedTarget) d.body.classList.remove('st-dropping'); });
    d.addEventListener('drop', function (e) {
      d.body.classList.remove('st-dropping');
      if (!e.dataTransfer || !e.dataTransfer.files.length || (dlg && dlg.open && dlg.contains(e.target))) return;
      e.preventDefault(); openUpload(e.dataTransfer.files);
    });

    /* ---------------------------------------------------------------- the upload dialog */
    var dlg = null, items = [], ctxP = null, busy = false;
    function openUpload(files) {
      if (!dlg) {
        dlg = d.createElement('dialog'); dlg.className = 'st-up';
        dlg.innerHTML = '<div class="st-up-head"><h2>Upload to the website</h2><button class="st-iconbtn" type="button" data-close aria-label="Close" autofocus>✕</button></div>' +
          '<div class="st-up-body"><label class="st-drop" tabindex="0"><input type="file" multiple hidden accept=".' + Object.keys(P.TYPES).map(function (k) { return P.TYPES[k].ext; }).join(',.') + '">' +
          '<img src="../img/peek-rin.webp" alt=""><strong>Drop packages here</strong><span>or click to choose them. You can add several at once: Studio puts each one in the right section.</span>' +
          '<small>' + Object.keys(P.TYPES).filter(function (k) { return !P.TYPES[k].admin || me().admin; }).map(function (k) { return P.TYPES[k].icon + ' .' + P.TYPES[k].ext; }).join(' · ') + '</small></label>' +
          '<p class="st-up-setup" hidden></p><ul class="st-up-list"></ul></div>' +
          '<div class="st-up-foot"><span class="st-note" id="st-up-sum"></span><a class="st-linkbtn" href="packer.html" target="_blank" rel="noopener">Make a package with the Packer ↗</a><button class="st-btn st-btn--primary" type="button" data-go disabled>Upload</button></div>';
        d.body.appendChild(dlg);
        var input = $('input[type=file]', dlg);
        input.addEventListener('change', function () { add(input.files); input.value = ''; });
        $('[data-close]', dlg).addEventListener('click', function () { if (busy && !confirm('Uploads are still running. Close anyway? (They keep going in the background.)')) return; dlg.close(); });
        dlg.addEventListener('cancel', function (e) { if (busy) e.preventDefault(); });
        dlg.addEventListener('close', function () { if (!busy) { items = []; renderList(); } });
        var drop = $('.st-drop', dlg);
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
        drop.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.remove('is-over'); add(e.dataTransfer.files); });
        drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
        $('[data-go]', dlg).addEventListener('click', go);
      }
      if (!dlg.open) dlg.showModal();
      checkHealth().then(function (h) {
        var p = $('.st-up-setup', dlg);
        p.hidden = !!(h && h.github && h.secret);
        p.innerHTML = '⚠️ The Studio service isn’t set up yet, so uploads can’t reach the website. See <a href="#uploads/setup">Uploads › Setup</a>.';
      });
      ctxP = null;
      if (files && files.length) add(files);
    }
    function context() { if (!ctxP) ctxP = liveContext().catch(function (e) { ctxP = null; throw e; }); return ctxP; }

    function add(files) {
      Array.prototype.forEach.call(files, function (file) {
        var it = { id: Math.random().toString(36).slice(2, 9), file: file, state: 'reading' };
        items.push(it); renderList();
        P.read(file).then(function (pkg) {
          it.pkg = pkg;
          if (P.TYPES[pkg.type].admin && !me().admin) throw Object.assign(new Error('Only admins can install website packages.'), { user: true });
          return context().then(function (ctx) { return P.plan(pkg, ctx); });
        }).then(function (plan) {
          it.plan = plan; it.state = 'ready';
          it.when = 'now'; it.alertOn = !!plan.alert && ['manga', 'shenanigans', 'novel', 'gogo'].indexOf(plan.kind) >= 0; it.newsOn = !!plan.news;
          it.alert = plan.alert ? Object.assign({}, plan.alert) : null;
          it.replaceOk = !plan.existing;
          var t = plan.files.filter(function (f) { return f.zipPath === plan.thumbSrc; })[0] || plan.files.filter(function (f) { return /\.(webp|jpe?g|png)$/.test(f.path); })[0];
          if (t) it.thumb = URL.createObjectURL(new Blob([t.bytes], { type: /\.jpe?g$/.test(t.path) ? 'image/jpeg' : 'image/webp' }));
          renderList();
        }).catch(function (e) { it.state = 'error'; it.error = e.user ? e.message : 'Couldn’t read this package: ' + (e.message || e); renderList(); });
      });
    }
    function countLine(c, listOnly) {
      var parts = [c.new ? c.new + ' new' : '', c.changed ? c.changed + ' changed' : '', c.removed ? c.removed + ' removed' : '', c.same ? c.same + ' unchanged' : ''].filter(Boolean);
      if (!(c.new + c.changed + c.removed)) parts.push(listOnly ? 'no files, just the lists' : 'nothing new');
      return parts.join(' · ');
    }
    function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
    function renderList() {
      if (!dlg) return;
      var ul = $('.st-up-list', dlg);
      ul.innerHTML = items.map(function (it) {
        var T = it.pkg ? P.TYPES[it.pkg.type] : P.TYPES[P.typeFromName(it.file.name)] || { icon: '❓', label: 'Unknown file' };
        var p = it.plan, h = '<li class="st-up-item is-' + it.state + '" data-id="' + it.id + '">';
        h += '<div class="st-up-thumb">' + (it.thumb ? '<img src="' + it.thumb + '" alt="">' : '<span>' + T.icon + '</span>') + '</div><div class="st-up-main">';
        h += '<p class="st-up-kind">' + T.icon + ' ' + esc(T.label) + ' <small>' + esc(it.file.name) + ' · ' + (it.file.size / 1048576).toFixed(1) + ' MB</small></p>';
        if (it.state === 'reading') h += '<p class="st-note">Opening the package and comparing it with the live website…</p>';
        if (it.state === 'error') h += '<p class="st-msg">' + esc(it.error) + '</p>';
        if (p) {
          h += '<h3>' + esc(p.title) + '</h3><p class="st-up-notes">' + p.notes.map(esc).join(' · ') + (p.notes.length ? ' · ' : '') + countLine(p.counts, p.ops.length > 0) + '</p>';
          if (p.url) h += '<p class="st-up-where">Goes to: <a href="' + esc(S.site(p.url)) + '" target="_blank" rel="noopener">' + esc(p.url) + '</a></p>';
          p.warnings.forEach(function (w) { h += '<p class="st-warn">⚠️ ' + esc(w) + '</p>'; });
          if (p.existing && it.state === 'ready') h += '<label class="st-replace"><input type="checkbox" data-f="replaceOk"' + (it.replaceOk ? ' checked' : '') + '> <span><b>This replaces something that’s already on the website.</b> ' +
            (p.kind === 'bts' ? 'Some pictures have the same names as ones already there.' : 'Likes and comments stay attached.') + ' Tick to confirm.</span></label>';
          if (P.TYPES[p.kind].code && it.state === 'ready') {
            h += '<details class="st-up-files"><summary>' + plural(p.files.filter(function (f) { return f.status !== 'same'; }).length + p.deletes.length, 'file') + ' will change</summary><ul>' +
              p.files.filter(function (f) { return f.status !== 'same'; }).map(function (f) { return '<li><b>' + f.status + '</b> ' + esc(f.path) + '</li>'; }).join('') +
              p.deletes.map(function (f) { return '<li><b>removed</b> ' + esc(f) + '</li>'; }).join('') + '</ul></details>';
          }
          if (it.state === 'ready') {
            h += '<div class="st-up-opts"><div class="st-seg st-seg--sm" role="group" aria-label="When">' +
              [['now', 'Publish now'], ['draft', 'Save as draft'], ['schedule', 'Schedule']].map(function (w) { return '<button type="button" data-when="' + w[0] + '" aria-pressed="' + (it.when === w[0]) + '">' + w[1] + '</button>'; }).join('') + '</div>' +
              (it.when === 'schedule' ? '<input class="st-input st-input--sm" type="datetime-local" data-f="at" value="' + esc(it.at || defaultAt()) + '" min="' + defaultAt(0) + '">' : '') + '</div>';
            if (p.alert) h += '<label class="st-tick"><input type="checkbox" data-f="alertOn"' + (it.alertOn ? ' checked' : '') + '> Send a release alert to every member <small>(bell 🔔 and pop-ups)</small></label>' +
              (it.alertOn ? '<div class="st-up-alert"><input class="st-input st-input--sm" data-f="alertTitle" maxlength="120" value="' + esc(it.alert.title) + '"><textarea class="st-input st-input--sm" data-f="alertBody" rows="2" maxlength="1000">' + esc(it.alert.body || '') + '</textarea></div>' : '');
            if (p.news) h += '<label class="st-tick"><input type="checkbox" data-f="newsOn"' + (it.newsOn ? ' checked' : '') + '> Add a “What’s new” entry <small>(“' + esc(p.news.title) + '”)</small></label>';
          }
        }
        if (it.state === 'uploading' || it.state === 'publishing') h += '<div class="st-progress"><span style="width:' + Math.round((it.progress || 0) * 100) + '%"></span></div><p class="st-note">' + esc(it.step || '') + '</p>';
        if (it.state === 'done') h += '<p class="st-ok">✓ ' + esc(it.doneText) + '</p>';
        if (it.state === 'failed') h += '<p class="st-msg">' + esc(it.error) + '</p>';
        h += '</div>' + (it.state === 'ready' || it.state === 'error' ? '<button class="st-iconbtn st-up-x" type="button" data-remove aria-label="Remove">✕</button>' : '') + '</li>';
        return h;
      }).join('');
      var ready = items.filter(function (it) { return it.state === 'ready'; });
      var blocked = ready.filter(function (it) { return !it.replaceOk || (it.plan.counts.new + it.plan.counts.changed + it.plan.counts.removed === 0 && !it.plan.ops.length); });
      var go = $('[data-go]', dlg);
      go.disabled = busy || !ready.length || blocked.length > 0;
      go.textContent = busy ? 'Uploading…' : 'Upload ' + (ready.length || '') + (ready.length === 1 ? ' package' : ready.length ? ' packages' : '');
      $('#st-up-sum').textContent = blocked.length ? 'Tick “replace” on ' + blocked.length + ' package' + (blocked.length === 1 ? '' : 's') + ' (or remove ' + (blocked.length === 1 ? 'it' : 'them') + ').' : '';
    }
    function defaultAt(hours) {
      var t = new Date(Date.now() + (hours == null ? 24 : hours) * 3600e3); t.setMinutes(hours == null ? 0 : t.getMinutes() + 5, 0, 0);
      var p = function (n) { return ('0' + n).slice(-2); };
      return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()) + 'T' + p(t.getHours()) + ':' + p(t.getMinutes());
    }
    function itemOf(el) { var li = el.closest('.st-up-item'); return li && items.filter(function (x) { return x.id === li.dataset.id; })[0]; }
    d.addEventListener('click', function (e) {
      if (!dlg || !dlg.contains(e.target)) return;
      var it = itemOf(e.target); if (!it) return;
      if (e.target.closest('[data-remove]')) { items = items.filter(function (x) { return x !== it; }); renderList(); return; }
      var w = e.target.closest('[data-when]'); if (w) { it.when = w.dataset.when; if (it.when === 'schedule' && !it.at) it.at = defaultAt(); renderList(); }
    });
    d.addEventListener('change', function (e) {
      if (!dlg || !dlg.contains(e.target) || !e.target.dataset.f) return;
      var it = itemOf(e.target); if (!it) return;
      var f = e.target.dataset.f;
      if (f === 'replaceOk' || f === 'alertOn' || f === 'newsOn') { it[f] = e.target.checked; renderList(); }
      if (f === 'at') it.at = e.target.value;
    });
    d.addEventListener('input', function (e) {
      if (!dlg || !dlg.contains(e.target)) return;
      var it = itemOf(e.target); if (!it || !it.alert) return;
      if (e.target.dataset.f === 'alertTitle') it.alert.title = e.target.value;
      if (e.target.dataset.f === 'alertBody') it.alert.body = e.target.value;
    });

    // upload everything that's ready, one package after the other
    function go() {
      var list = items.filter(function (it) { return it.state === 'ready'; });
      for (var i = 0; i < list.length; i++) {
        if (list[i].when === 'schedule' && (!list[i].at || new Date(list[i].at) < new Date(Date.now() + 120e3))) { S.toast('Pick a time at least a few minutes from now for “' + list[i].plan.title + '”.'); return; }
      }
      busy = true; renderList();
      list.reduce(function (p, it) { return p.then(function () { return uploadOne(it); }); }, Promise.resolve()).then(function () {
        busy = false; renderList(); ctxP = null;
        var ok = list.filter(function (it) { return it.state === 'done'; }).length;
        S.toast(ok === list.length ? 'All done! 🎬' : ok + ' of ' + list.length + ' uploaded. Check the ones marked in red.');
        if (/^#uploads/.test(location.hash)) S.route(true);
      });
    }
    function step(it, text, progress) { it.step = text; if (progress != null) it.progress = progress; renderList(); }
    function uploadOne(it) {
      var p = it.plan;
      it.state = 'uploading'; step(it, 'Checking the live website…', 0);
      return liveContext().then(function (ctx) {
        // only files the repository doesn't already have need uploading
        var known = {}; Object.keys(ctx.tree).forEach(function (k) { known[ctx.tree[k]] = 1; });
        var todo = p.files.filter(function (f) { return f.status !== 'same' && !known[f.sha]; });
        var done = 0, total = todo.length;
        step(it, total ? 'Uploading ' + total + ' file' + (total === 1 ? '' : 's') + '…' : 'Nothing new to upload…', 0.02);
        var queue = todo.slice(), workers = [];
        function next() {
          var f = queue.shift(); if (!f) return Promise.resolve();
          return gh('git/blobs', 'POST', { content: b64(f.bytes), encoding: 'base64' }).then(function (r) {
            if (r.sha !== f.sha) throw new Error('GitHub stored ' + f.path + ' differently than expected. Please try again.');
            done++; step(it, 'Uploading files: ' + done + ' of ' + total, 0.05 + 0.75 * done / Math.max(1, total));
            return next();
          });
        }
        for (var i = 0; i < 3; i++) workers.push(next());
        return Promise.all(workers).then(function () {
          var changed = p.files.filter(function (f) { return f.status !== 'same'; });
          var entries = changed.map(function (f) { return { path: f.path, mode: '100644', type: 'blob', sha: f.sha }; })
            .concat(p.deletes.filter(function (x) { return ctx.tree[x] !== undefined; }).map(function (x) { return { path: x, mode: '100644', type: 'blob', sha: null }; }));
          step(it, 'Saving a draft…', 0.85);
          var draftP = entries.length ? gh('git/trees', 'POST', { base_tree: ctx.treeSha, tree: entries }).then(function (t) {
            return gh('git/commits', 'POST', { message: 'TMVS Studio draft: ' + p.title, tree: t.sha, parents: [ctx.head] });
          }).then(function (c) {
            var ref = 'refs/tags/studio-draft-' + Date.now().toString(36) + '-' + it.id.toLowerCase().replace(/[^a-z0-9]/g, '');
            return gh('git/refs', 'POST', { ref: ref, sha: c.sha }).then(function () { return { ref: ref, sha: c.sha }; });
          }) : Promise.resolve({ ref: null, sha: null });
          return draftP.then(function (draft) {
            var ops = p.ops.slice();
            var opts = {};
            if (it.alertOn && it.alert && it.alert.title) opts.alert = { title: it.alert.title, body: it.alert.body, url: it.alert.url, image: it.alert.image };
            if (it.newsOn && p.news) opts.news = p.news;
            var thumbP = it.thumb ? smallThumb(it.thumb) : Promise.resolve(null);
            return thumbP.then(function (thumb) {
              return S.rpc('studio_release_create', { p: {
                kind: p.kind, title: p.title, target: p.target, when: it.when === 'schedule' ? 'schedule' : 'draft',
                publish_at: it.when === 'schedule' ? new Date(it.at).toISOString() : null,
                summary: { pkg: p.pkg, counts: p.counts, notes: p.notes, url: p.url, thumb: thumb, replaced: !!p.existing },
                files: changed.map(function (f) { return { path: f.path, sha: f.sha }; }),
                deletes: p.deletes.filter(function (x) { return ctx.tree[x] !== undefined; }),
                ops: ops, options: opts, draft_ref: draft.ref, draft_commit: draft.sha } });
            });
          });
        });
      }).then(function (r) {
        if (!r || !r.ok) throw new Error({ admins_only: 'Only admins can install website packages.', bad_time: 'Pick a time in the future.', bad_files: 'The package has too many files.' }[r && r.error] || (r && r.error) || 'Couldn’t save the upload.');
        it.releaseId = r.id;
        if (it.when !== 'now') {
          it.state = 'done'; it.doneText = it.when === 'draft' ? 'Saved as a draft. Publish it from Uploads when you’re ready.' : 'Scheduled for ' + new Date(it.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + '.';
          renderList(); return;
        }
        it.state = 'publishing'; step(it, 'Publishing…', 0.92);
        return api('publish', { method: 'POST', body: JSON.stringify({ id: r.id }) }).then(function (x) {
          it.state = 'done'; it.doneText = 'Published! The website shows it within a minute or two.' + (x.alert ? ' Members got a release alert.' : '') + (x.news ? ' “What’s new” ' + x.news + ' added.' : '');
          renderList();
        });
      }).catch(function (e) {
        it.state = 'failed'; it.error = (e && e.message) || String(e);
        if (it.releaseId) it.error += ' It’s saved in Uploads, so you can try publishing again from there.';
        renderList();
      });
    }
    function smallThumb(url) {
      return new Promise(function (res) {
        var im = new Image(); im.onload = function () {
          var w = 96, h = Math.round(im.height * w / im.width), c = d.createElement('canvas'); c.width = w; c.height = Math.min(h, 140);
          c.getContext('2d').drawImage(im, 0, 0, w, h); try { res(c.toDataURL('image/jpeg', .7)); } catch (e) { res(null); }
        }; im.onerror = function () { res(null); }; im.src = url;
      });
    }

    /* ---------------------------------------------------------------- the Uploads section */
    var STATUS = { draft: ['Draft', ''], scheduled: ['Scheduled', 'st-tag--ink'], publishing: ['Publishing…', ''], published: ['Live', 'st-tag--good'], failed: ['Failed', 'st-tag--bad'], undoing: ['Undoing…', ''], undone: ['Undone', ''] };
    S.addView('uploads', 'Uploads', function (sub) {
      return Promise.all([S.rpc('studio_releases_list', { p_limit: 150 }), checkHealth()]).then(function (r) {
        var list = r[0] || [], h = r[1];
        var ready = h && h.github && h.secret;
        var main = S.main;
        main.innerHTML = S.head('Uploads', 'Everything uploaded with ＋ Create: drafts, scheduled uploads and what’s live. Every upload can be undone.', 'kurosaki',
          !ready ? 'The service isn’t switched on yet. Do the <b>Setup</b> below and we’re rolling.' : list.filter(function (x) { return x.status === 'scheduled'; }).length ? '<b>' + list.filter(function (x) { return x.status === 'scheduled'; }).length + '</b> scheduled upload' + (list.filter(function (x) { return x.status === 'scheduled'; }).length === 1 ? '' : 's') + '. I’ll make sure they go out on time.' : 'Nothing waiting. Ship something, kid.');
        var bar = d.createElement('div'); bar.className = 'st-toolbar';
        bar.innerHTML = '<button class="st-btn st-btn--primary" type="button" data-up>＋ Upload packages</button><a class="st-btn" href="packer.html" target="_blank" rel="noopener">Open the Packer ↗</a>';
        main.appendChild(bar);
        $('[data-up]', bar).addEventListener('click', function () { openUpload(); });
        if (!ready || sub === 'setup') main.appendChild(setupCard(h));
        var groups = [['Waiting', function (x) { return ['draft', 'scheduled', 'failed', 'publishing', 'undoing'].indexOf(x.status) >= 0; }], ['History', function (x) { return x.status === 'published' || x.status === 'undone'; }]];
        groups.forEach(function (g) {
          var xs = list.filter(g[1]);
          var c = S.card(g[0] + (xs.length ? ' (' + xs.length + ')' : ''), g[0] === 'Waiting' ? 'Drafts, scheduled uploads and anything that failed.' : 'Newest first. “Undo” takes an upload back off the website.');
          c.style.marginTop = '1.5rem';
          c.insertAdjacentHTML('beforeend', !xs.length ? '<p class="st-empty">' + (g[0] === 'Waiting' ? 'Nothing waiting.' : 'Nothing uploaded yet.') + '</p>' : '<ul class="st-rel">' + xs.map(rowHtml).join('') + '</ul>');
          main.appendChild(c);
        });
      });
    });
    S.main.addEventListener('click', function (e) { if (/^#uploads/.test(location.hash)) onRowClick(e); });
    function rowHtml(x) {
      var T = P.TYPES[x.kind] || { icon: '📦', label: x.kind }, s = STATUS[x.status] || [x.status, ''], sm = x.summary || {};
      var when = x.status === 'scheduled' ? 'Goes live ' + new Date(x.publish_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) :
        x.status === 'published' ? 'Live since ' + S.ago(x.published_at) + (x.published_by_name ? ' · by ' + x.published_by_name : '') :
        x.status === 'undone' ? 'Undone ' + S.ago(x.undone_at) : 'Uploaded ' + S.ago(x.created_at) + (x.by ? ' by ' + x.by : '');
      var acts = '';
      if (['draft', 'scheduled', 'failed'].indexOf(x.status) >= 0) acts += '<button class="st-btn st-btn--sm st-btn--primary" data-act="publish">Publish now</button>';
      if (x.status === 'draft' || x.status === 'failed') acts += '<button class="st-btn st-btn--sm" data-act="schedule">Schedule…</button>';
      if (x.status === 'scheduled') acts += '<button class="st-btn st-btn--sm" data-act="schedule">Change time…</button><button class="st-btn st-btn--sm" data-act="unschedule">Make draft</button>';
      if (['draft', 'scheduled', 'failed', 'undone'].indexOf(x.status) >= 0) acts += '<button class="st-btn st-btn--sm st-btn--bad" data-act="delete">Delete</button>';
      if (x.status === 'published') acts += (sm.url ? '<a class="st-btn st-btn--sm" href="' + S.esc(S.site(sm.url)) + '" target="_blank" rel="noopener">View on site ↗</a>' : '') + '<button class="st-btn st-btn--sm st-btn--bad" data-act="undo">Undo</button>';
      return '<li data-id="' + x.id + '" data-kind="' + x.kind + '" data-ref="' + esc(x.draft_ref || '') + '">' +
        (sm.thumb ? '<img class="st-rel-thumb" src="' + esc(sm.thumb) + '" alt="">' : '<span class="st-rel-thumb st-thumb--none">' + T.icon + '</span>') +
        '<div><p class="st-up-kind">' + T.icon + ' ' + esc(T.label) + ' <span class="st-tag ' + s[1] + '">' + s[0] + '</span>' + (x.options && x.options.alert ? ' <span class="st-tag">🔔 alert</span>' : '') + (x.options && x.options.news ? ' <span class="st-tag">📰 What’s new</span>' : '') + '</p>' +
        '<strong>' + esc(x.title) + '</strong><small>' + esc(when) + (sm.counts ? ' · ' + countLine(sm.counts, x.kind === 'news' || x.kind === 'character') : '') + (x.news_version ? ' · What’s new ' + esc(x.news_version) : '') + '</small>' +
        (x.error ? '<p class="st-msg">' + esc(x.error) + '</p>' : '') + '<div class="st-actions">' + acts + '</div></div></li>';
    }
    function onRowClick(e) {
      var b = e.target.closest('[data-act]'); if (!b || !b.closest('.st-rel')) return;
      var li = b.closest('li'), id = +li.dataset.id, act = b.dataset.act, code = li.dataset.kind === 'patch' || li.dataset.kind === 'site';
      var title = $('strong', li).textContent;
      var busyBtn = function () { b.disabled = true; b.textContent = '…'; };
      if (act === 'publish') {
        if (!confirm('Put “' + title + '” on the website now?')) return;
        busyBtn();
        api('publish', { method: 'POST', body: JSON.stringify({ id: id }) }).then(function (x) { S.toast('Published! It’s on the website within a minute or two.' + (x.alert ? ' Release alert sent.' : '')); S.route(true); })
          .catch(function (e2) { S.toast(e2.message); S.route(true); });
      } else if (act === 'undo') {
        if (!confirm('Take “' + title + '” back off the website?' + (code ? '\nThe website files go back to how they were before this update.' : '\nIts files and its place in the lists are removed (or the old version comes back). Likes and comments are kept.'))) return;
        busyBtn();
        var run = function (force) { return api('undo', { method: 'POST', body: JSON.stringify({ id: id, force: force }) }); };
        run(false).catch(function (e2) {
          if (e2.status === 409 && e2.data && e2.data.conflicts && confirm('These files were changed again after this upload:\n\n' + e2.data.conflicts.join('\n') + '\n\nUndo anyway? Those later changes would be lost.')) return run(true);
          throw e2;
        }).then(function (x) { if (x) S.toast('Undone. The website updates in a minute or two.'); S.route(true); }).catch(function (e2) { S.toast(e2.message); S.route(true); });
      } else if (act === 'schedule') {
        var v = prompt('When should it go live? (day month year hour:minute, your time)\nFor example: ' + new Date(Date.now() + 864e5).toLocaleDateString('en-GB') + ' 18:00', new Date(Date.now() + 864e5).toLocaleDateString('en-GB') + ' 18:00');
        if (!v) return;
        var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(v.trim());
        var at = m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]) : null;
        if (!at || isNaN(at)) { S.toast('Please type it like 25/12/2026 18:00.'); return; }
        S.rpc('studio_release_action', { p_id: id, p_action: 'schedule', p_at: at.toISOString() }).then(function (r) {
          if (!r.ok) { S.toast(r.error === 'bad_time' ? 'Pick a time in the future.' : r.error); return; } S.toast('Scheduled for ' + at.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + '.'); S.route(true);
        }).catch(function (e2) { S.toast(e2.message); });
      } else if (act === 'unschedule') {
        S.rpc('studio_release_action', { p_id: id, p_action: 'unschedule', p_at: null }).then(function () { S.toast('Back to drafts.'); S.route(true); });
      } else if (act === 'delete') {
        if (!confirm('Delete “' + title + '” from Uploads? (It isn’t on the website, so nothing changes there.)')) return;
        S.rpc('studio_release_action', { p_id: id, p_action: 'delete', p_at: null }).then(function (r) {
          if (!r.ok) { S.toast(r.error); return; }
          if (r.draft_ref) gh(r.draft_ref.replace(/^refs\//, 'git/refs/'), 'DELETE').catch(function () {});
          S.toast('Deleted.'); S.route(true);
        });
      }
    }
    function setupCard(h) {
      var c = S.card('Setup: switch on uploads and pop-ups', 'Do this once. Then ＋ Create, scheduling and pop-up notifications work.');
      var ok = function (b) { return b ? '<span class="st-tag st-tag--good">✓ done</span>' : '<span class="st-tag st-tag--bad">to do</span>'; };
      c.insertAdjacentHTML('beforeend', !h ? '<p class="st-warn">⚠️ The Studio service doesn’t answer yet. It appears once v20 is published, a minute or two after you run <b>Publish website (v18).cmd</b>.</p>' :
        '<ul class="st-setup"><li>' + ok(h.github) + ' <b>GITHUB_TOKEN</b> in Cloudflare: lets Studio save uploads to your GitHub repository.</li>' +
        '<li>' + ok(h.secret) + ' <b>STUDIO_SECRET</b> in Cloudflare: the password Supabase and the service share.</li>' +
        '<li>' + ok(h.push) + ' <b>VAPID_PRIVATE_KEY</b> in Cloudflare: signs pop-up notifications.</li></ul>' +
        '<p class="st-note">Step-by-step instructions (with the values to paste) are in <code>04 Website\\v20 setup\\Setup - do this once.txt</code> on your PC.</p>');
      return c;
    }
  };
})();
