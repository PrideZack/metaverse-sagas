/*
  TMVS STUDIO (v19): the team dashboard for The MetaVerse Sagas, laid out like YouTube Studio.
  Only members whose role is "moderator" or "admin" get in; the database checks this on every request.

  Sections (the address bar shows where you are, so every view can be bookmarked or shared with the team):
    #dashboard   headline numbers, realtime readers, latest releases, newest comments, latest post
    #content     everything on the website, with its numbers. Every title opens the real page on the website.
                 #content/manga  /shenanigans  /novel  /gogo  /news  /bts  /characters  /pages
    #analytics   where readers come from and what they read
    #comments    every comment: reply as the team, hide, delete, ban.
                 #comments/all  /unanswered  /reported  /hidden  /banned  /log   (+ ?t=manga/1 to show one chapter)
    #posts       announcements and release alerts: they go to every member's notification bell
    #members     everyone who joined, roles and bans
*/
(function () {
  'use strict';
  var CFG = window.MEMBERS || {};
  var d = document, root = d.documentElement;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var main = $('#st-main'), nav = $('#st-nav'), tip = $('#st-tip');
  var num = function (x) { return (+x || 0).toLocaleString('en-GB'); };
  var compact = function (x) { x = +x || 0; return x >= 1e6 ? (x / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : x >= 1e4 ? Math.round(x / 1e3) + 'K' : num(x); };
  var dayLabel = function (s) { return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var dateLong = function (s) { return s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; };
  var ago = function (iso) {
    if (!iso) return 'never';
    var m = (Date.now() - new Date(iso)) / 60000;
    return m < 2 ? 'just now' : m < 60 ? Math.round(m) + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : m < 10080 ? Math.round(m / 1440) + ' d ago' : dateLong(iso);
  };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
  var TZ = 'UTC'; try { TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
  var range = 28; try { range = +localStorage.getItem('stRange') || 28; } catch (e) {}
  var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sb = null, me = null, booted; // undefined until the first auth event (null would match "logged out")
  var site = function (p) { return /^https?:\/\//.test(p || '') ? p : '../' + String(p || 'index.html').replace(/^\//, ''); };

  function toast(t) { var el = $('#st-toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 3800); }
  function rpc(name, args) {
    return sb.rpc(name, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; });
  }
  function fail(e) {
    var msg = String(e && e.message || e);
    var missing = /could not find the function|function .* does not exist|schema cache/i.test(msg);
    main.innerHTML = '<div class="st-card st-card--note"><h2>' + (missing ? 'One more step: update the database' : 'Something went wrong') + '</h2>' +
      (missing ? '<p>This part of Studio needs the v19 database update. In Supabase, open <b>SQL Editor › New query</b>, paste everything from <code>v18 setup/v19-notifications.sql</code> and press <b>Run</b>. Then reload this page.</p>' : '') +
      '<p class="st-note">' + esc(msg) + '</p><button class="st-btn" type="button" onclick="location.reload()">Try again</button></div>';
  }
  function avatar(a) {
    return a && a.avatar ? '<img class="st-av" src="' + esc(a.avatar) + '" alt="" referrerpolicy="no-referrer">' :
      '<span class="st-av" aria-hidden="true">' + esc(String((a && a.name) || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase()) + '</span>';
  }
  function target(t) { return window.describeTarget ? describeTarget(t, '../') : { title: t, url: '', kind: 'other' }; }
  function commentUrl(c) { var t = target(c.target); return t.url ? t.url + (t.url.indexOf('?') >= 0 ? '&' : '?') + 'comment=' + c.id : ''; }
  var PAGES = { '/': 'Home', '/index': 'Home', '/read': 'Manga', '/novel': 'Light novel', '/characters': 'Characters', '/gogo': 'GO! GO! Book',
    '/shenanigans': 'Shenanigans', '/behind-the-scenes': 'Behind the Scenes', '/about': 'About', '/updates': 'What’s new', '/account': 'My account', '/privacy': 'Privacy and rules', '/404': 'Page not found' };
  function pageName(p) { var m = /^\/novel-(\d+)$/.exec(p); return m ? 'Light novel Ch. ' + (+m[1]) : PAGES[p] || p; }
  function region(tz) { if (!tz || tz === 'unknown') return 'Unknown'; var parts = tz.split('/'); return parts.length > 1 ? parts[parts.length - 1].replace(/_/g, ' ') + ' (' + parts[0] + ')' : tz; }
  var pad = function (n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; };

  /* ---------------------------------------------------------------- the studio itself: lights, clock, ON AIR */
  var lightsBtn = $('#st-lights');
  function syncLights() { var on = root.dataset.lights === 'on'; lightsBtn.setAttribute('aria-pressed', String(on)); lightsBtn.title = on ? 'Lights off (night shift)' : 'Lights on'; }
  lightsBtn.addEventListener('click', function () {
    root.dataset.lights = root.dataset.lights === 'on' ? 'off' : 'on';
    try { localStorage.setItem('stLights2', root.dataset.lights); } catch (e) {}
    syncLights(); route(true);       // charts pick up the new colours
  });
  syncLights();
  (function clock() {
    var el = $('#st-clock'); if (el) el.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    setTimeout(clock, 15000);
  })();
  var live = null;
  function onAir() {
    if (!me) return;
    rpc('studio_realtime', { p_tz: TZ }).then(function (r) {
      live = r; var box = $('#st-onair'); box.hidden = false;
      box.classList.toggle('is-live', r.live > 0);
      $('#st-onair-n').textContent = r.live > 0 ? r.live + (r.live === 1 ? ' reading now' : ' reading now') : 'off air';
      box.title = r.live > 0 ? r.live + ' reader' + (r.live === 1 ? '' : 's') + ' on the website in the last 30 minutes' : 'Nobody on the website in the last 30 minutes';
    }).catch(function () { $('#st-onair').hidden = true; });
  }

  /* ---------------------------------------------------------------- the cast, on set */
  var CAST = {
    rin: { name: 'Rin', img: '../img/peek-rin.webp' },
    eira: { name: 'Eira', img: '../img/peek-eira.webp' },
    kigiraya: { name: 'O-ji-san', img: '../img/peek-kigiraya.webp' },
    kurosaki: { name: 'Hashi-san', img: '../img/peek-kurosaki.webp' }
  };
  function head(title, sub, who, line) {
    var c = who && CAST[who];
    return '<div class="st-head"><div class="st-head-text"><h1 class="st-h1">' + title + '</h1><p class="st-sub">' + sub + '</p></div>' +
      (c ? '<div class="st-cameo st-cameo--' + who + '"><p class="st-bubble"><b>' + esc(c.name) + ':</b> ' + line + '</p><img src="' + c.img + '" alt=""></div>' : '') + '</div>';
  }

  /* ---------------------------------------------------------------- not set up / sign in / no access */
  function gate(html) { nav.hidden = true; $('.st-range').hidden = true; main.innerHTML = '<div class="st-gate">' + html + '</div>'; }
  if (!CFG.url || !CFG.key || !window.supabase) {
    gate('<h1>Not set up yet</h1><p>TMVS Studio starts working once member accounts are switched on: fill in <code>members-config.js</code> with your Supabase project address and key (see the setup guide).</p><p><a class="st-btn" href="../index.html">Back to the website</a></p>');
    return;
  }
  sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

  function loginGate(msg) {
    var pv = CFG.providers || {};
    gate('<img class="st-gate-peek" src="../img/peek-kigiraya.webp" alt=""><h1>TMVS Studio</h1><p>Staff only past this door. O-ji-san is checking passes: log in with your member account.</p>' +
      (msg ? '<p class="st-msg">' + esc(msg) + '</p>' : '') +
      '<form id="st-login" novalidate><label>Email<input name="email" type="email" autocomplete="email" required></label>' +
      '<label>Password<input name="pw" type="password" autocomplete="current-password"></label><p class="st-msg" id="st-login-msg"></p>' +
      '<button class="st-btn st-btn--primary" type="submit">Log in</button>' +
      '<button class="st-btn" type="button" data-magic>Email me a sign-in link</button>' +
      (pv.google !== false || pv.discord !== false ? '<p class="st-or">or</p>' : '') +
      (pv.google !== false ? '<button class="st-btn" type="button" data-oauth="google">Continue with Google</button>' : '') +
      (pv.discord !== false ? '<button class="st-btn" type="button" data-oauth="discord">Continue with Discord</button>' : '') + '</form>');
    var f = $('#st-login'), m = $('#st-login-msg');
    var back = location.origin + location.pathname;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); m.textContent = '';
      sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pw.value }).then(function (r) { if (r.error) m.textContent = /invalid/i.test(r.error.message) ? 'That email and password don’t match.' : r.error.message; });
    });
    $('[data-magic]', f).addEventListener('click', function () {
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { m.textContent = 'Type your email first.'; return; }
      sb.auth.signInWithOtp({ email: f.email.value.trim(), options: { emailRedirectTo: back, shouldCreateUser: false } }).then(function (r) {
        m.textContent = r.error ? r.error.message : ''; if (!r.error) toast('Check your email for the sign-in link.');
      });
    });
    $$('[data-oauth]', f).forEach(function (b) { b.addEventListener('click', function () { sb.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: back } }); }); });
  }

  sb.auth.onAuthStateChange(function (event, session) {
    setTimeout(function () {
      var uid = session ? session.user.id : null;
      if (uid === booted && event !== 'SIGNED_IN') return;
      booted = uid;
      if (!session) { me = null; $('#st-bellwrap').hidden = true; $('#st-onair').hidden = true; loginGate(); return; }
      rpc('studio_whoami').then(function (w) {
        if (!w || !w.staff) {
          gate('<img class="st-gate-peek" src="../img/peek-kigiraya.webp" alt=""><h1>No access</h1><p>TMVS Studio is for The MetaVerse Sagas team. You’re logged in as <strong>' + esc(session.user.email || '') + '</strong>, which isn’t on the team.</p>' +
            '<p>If you should have access, ask an admin to make you a moderator in Studio &gt; Members.</p><p class="st-actions"><a class="st-btn" href="../index.html">Back to the website</a><button class="st-btn" type="button" id="st-out">Log out</button></p>');
          $('#st-out').addEventListener('click', function () { sb.auth.signOut(); });
          return;
        }
        me = w; me.id = uid; shell(); startUploads(); route(); onAir(); Bell.start(); Push.studio();
      }).catch(fail);
    }, 0);
  });

  /* ---------------------------------------------------------------- shell and routing */
  function shell() {
    nav.hidden = false; $('.st-range').hidden = false;
    var sel = $('#st-range'); sel.value = String(range);
    sel.onchange = function () { range = +sel.value; try { localStorage.setItem('stRange', range); } catch (e) {} route(true); };
    $('#st-me').innerHTML = avatar({ name: me.name }) + '<span>' + esc(me.name) + ' · ' + esc(me.role === 'admin' ? 'Admin' : 'Moderator') + '</span>' +
      '<button class="st-linkbtn st-out" type="button" id="st-logout">Log out</button>';
    $('#st-logout').addEventListener('click', function () { sb.auth.signOut(); });
    setInterval(onAir, 60000);
  }
  var VIEWS = { dashboard: dashboard, content: content, analytics: analytics, comments: comments, posts: posts, members: members };
  var ORDER = ['dashboard', 'content', 'uploads', 'analytics', 'comments', 'posts', 'members'];
  var NAMES = { dashboard: 'Dashboard', content: 'Content', uploads: 'Uploads', analytics: 'Analytics', comments: 'Comments', posts: 'Posts', members: 'Members' };
  // v20: ＋ Create and the Uploads section live in studio-upload.js
  var uploadsStarted = false;
  function startUploads() {
    if (uploadsStarted || !window.StudioUpload || !window.TMVSPKG) return; uploadsStarted = true;
    window.StudioUpload({ sb: sb, rpc: rpc, me: function () { return me; }, toast: toast, esc: esc, main: main, site: site, ago: ago, dateLong: dateLong, num: num,
      head: head, card: card, route: route,
      addView: function (id, name, fn) { VIEWS[id] = fn; NAMES[id] = name; } });
  }
  var takes = {}, lastView = null;
  function parseHash() {
    var h = (location.hash || '#dashboard').slice(1), q = '';
    var qi = h.indexOf('?'); if (qi >= 0) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split('/');
    return { view: VIEWS[parts[0]] ? parts[0] : 'dashboard', sub: parts[1] || '', q: new URLSearchParams(q) };
  }
  function route(quiet) {
    if (!me) return;
    var r = parseHash();
    $$('a', nav).forEach(function (a) { if (a.dataset.view === r.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    hideTip(); closeBell();
    if (r.view !== lastView && !quiet) clapper(r.view);
    lastView = r.view;
    main.innerHTML = '<div class="st-loading"><img src="../img/run-rin.webp" alt=""><p>' + esc(LOADING[Math.floor(Math.random() * LOADING.length)]) + '</p></div>';
    VIEWS[r.view](r.sub, r.q).catch(fail);
    if (!quiet) main.focus({ preventScroll: true });
  }
  var LOADING = ['Rin is running to fetch the numbers…', 'Rin is sprinting to the archive…', 'Hold on, Rin tripped over a cable…', 'Rin is on his way with the numbers…'];
  addEventListener('hashchange', function () { route(); });
  // clapperboard between scenes
  function clapper(view) {
    if (REDUCED || root.dataset.motion === 'reduce') return;
    var s = $('#st-scene'); takes[view] = (takes[view] || 0) + 1;
    $('#st-scene-name').textContent = NAMES[view];
    $('#st-scene-take').textContent = 'Scene ' + (ORDER.indexOf(view) + 1) + ' · Take ' + takes[view];
    s.hidden = false; s.classList.remove('is-playing'); void s.offsetWidth; s.classList.add('is-playing');
    clearTimeout(clapper.t); clapper.t = setTimeout(function () { s.hidden = true; s.classList.remove('is-playing'); }, 900);
  }
  function rangeText() { return range === 7 ? 'the last 7 days' : 'the last ' + range + ' days'; }
  function reportsBadge(n) { var p = $('#st-reports'); p.textContent = n; p.hidden = !n; }

  /* ---------------------------------------------------------------- charts (plain SVG, redrawn when the card changes size) */
  var NS = 'http://www.w3.org/2000/svg';
  function niceMax(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function showTip(x, y, html) {
    tip.innerHTML = html; tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, x + 14)) + 'px';
    tip.style.top = Math.max(8, y - h - 12) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function tipRows(title, rows) {
    return '<p class="t">' + esc(title) + '</p>' + rows.map(function (r) {
      return '<p class="r">' + (r.color ? '<i style="background:' + r.color + '"></i>' : '') + '<b>' + num(r.value) + '</b> <span>' + esc(r.name) + '</span></p>';
    }).join('');
  }
  function responsive(box, draw) {
    var last = 0;
    var go = function () { var w = Math.round(box.clientWidth); if (w && w !== last) { last = w; draw(w); } };
    if ('ResizeObserver' in window) new ResizeObserver(go).observe(box); else addEventListener('resize', go);
    go();
  }
  function cssVar(n, el) { return getComputedStyle(el || d.documentElement).getPropertyValue(n).trim(); }
  function svgEl(tag, attrs, parent) { var e = d.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // Lines over time. series: [{ name, values, color: '--s1' }]. The first series gets a light wash underneath.
  function lineChart(box, days, series, labelFn) {
    labelFn = labelFn || dayLabel;
    if (series.length > 1) {
      var lg = d.createElement('ul'); lg.className = 'st-legend';
      lg.innerHTML = series.map(function (s) { return '<li><i style="background:var(' + s.color + ')"></i>' + esc(s.name) + '</li>'; }).join('');
      box.appendChild(lg);
    }
    var holder = d.createElement('div'); holder.className = 'st-chart'; box.appendChild(holder);
    responsive(holder, function (W) {
      holder.textContent = '';
      var H = 240, L = 40, R = 62, T = 10, B = 26, iw = W - L - R, ih = H - T - B;
      var max = niceMax(Math.max.apply(null, series.map(function (s) { return Math.max.apply(null, s.values.concat([0])); })));
      var x = function (i) { return L + (days.length < 2 ? iw / 2 : i * iw / (days.length - 1)); };
      var y = function (v) { return T + ih - v / max * ih; };
      var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': series.map(function (s) { return s.name; }).join(' and ') + ' over time' }, holder);
      var ax = svgEl('g', { class: 'axis' }, svg);
      for (var k = 0; k <= 4; k++) {
        var v = max / 4 * k;
        svgEl('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) }, svg);
        svgEl('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = compact(v);
      }
      var step = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(iw / 70))));
      days.forEach(function (dd, i) {
        if (i % step && i !== days.length - 1) return;
        if (i !== days.length - 1 && days.length - 1 - i < step * .6) return;
        svgEl('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle' }, ax).textContent = labelFn(dd);
      });
      series.forEach(function (s, si) {
        var pts = s.values.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
        if (si === 0 && s.values.length > 1) svgEl('polygon', { points: x(0) + ',' + y(0) + ' ' + pts + ' ' + x(s.values.length - 1) + ',' + y(0), fill: 'var(--s1-wash)' }, svg);
        svgEl('polyline', { class: 'line', points: pts, fill: 'none', stroke: 'var(' + s.color + ')', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        var li = s.values.length - 1;
        svgEl('circle', { cx: x(li), cy: y(s.values[li]), r: 4, fill: 'var(' + s.color + ')', stroke: 'var(--surface)', 'stroke-width': 2 }, svg);
      });
      var ends = series.map(function (s) { return { y: y(s.values[s.values.length - 1]), t: compact(s.values[s.values.length - 1]) }; });
      if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 14) { var mid = (ends[0].y + ends[1].y) / 2, up = ends[0].y <= ends[1].y ? 0 : 1; ends[up].y = mid - 7; ends[1 - up].y = mid + 7; }
      ends.forEach(function (e) { svgEl('text', { class: 'end-label', x: W - R + 8, y: e.y + 4 }, svg).textContent = e.t; });
      var cross = svgEl('line', { class: 'cross', y1: T, y2: T + ih, visibility: 'hidden' }, svg);
      var dots = series.map(function (s) { return svgEl('circle', { r: 4.5, fill: 'var(' + s.color + ')', stroke: 'var(--surface)', 'stroke-width': 2, visibility: 'hidden' }, svg); });
      var hit = svgEl('rect', { x: L, y: T, width: Math.max(1, iw), height: ih, fill: 'transparent', tabindex: 0 }, svg);
      var at = function (i, cx, cy) {
        i = Math.max(0, Math.min(days.length - 1, i));
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        dots.forEach(function (c, si) { c.setAttribute('cx', x(i)); c.setAttribute('cy', y(series[si].values[i])); c.setAttribute('visibility', 'visible'); });
        var r = svg.getBoundingClientRect();
        showTip(cx != null ? cx : r.left + x(i) * r.width / W, cy != null ? cy : r.top + T, tipRows(labelFn(days[i]), series.map(function (s) { return { name: s.name, value: s.values[i], color: cssVar(s.color, holder) }; })));
        hit._i = i;
      };
      var off = function () { cross.setAttribute('visibility', 'hidden'); dots.forEach(function (c) { c.setAttribute('visibility', 'hidden'); }); hideTip(); };
      hit.addEventListener('pointermove', function (e) { var r = svg.getBoundingClientRect(); var px = (e.clientX - r.left) * W / r.width; at(Math.round((px - L) / iw * (days.length - 1)), e.clientX, e.clientY); });
      hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
      hit.addEventListener('focus', function () { at(days.length - 1); });
      hit.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); at((hit._i == null ? days.length - 1 : hit._i) + (e.key === 'ArrowLeft' ? -1 : 1)); } });
    });
  }

  // Columns: one value per label (days or hours).
  function columnChart(box, labels, values, name, labelFn, height) {
    var holder = d.createElement('div'); holder.className = 'st-chart'; box.appendChild(holder);
    labelFn = labelFn || dayLabel;
    responsive(holder, function (W) {
      holder.textContent = '';
      var H = height || 200, L = 34, R = 8, T = 18, B = 26, iw = W - L - R, ih = H - T - B;
      var max = niceMax(Math.max.apply(null, values.concat([0])));
      var slot = iw / Math.max(1, values.length), bw = Math.max(2, Math.min(24, slot - 2));
      var y = function (v) { return T + ih - v / max * ih; };
      var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': name }, holder);
      var ax = svgEl('g', { class: 'axis' }, svg);
      for (var k = 0; k <= 2; k++) {
        var v = max / 2 * k;
        svgEl('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) }, svg);
        svgEl('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = compact(v);
      }
      var step = Math.max(1, Math.ceil(values.length / Math.max(2, Math.floor(iw / 60))));
      var peak = values.indexOf(Math.max.apply(null, values));
      values.forEach(function (v, i) {
        var cx = L + slot * i + slot / 2, top = y(v), h = T + ih - top, r = Math.min(4, bw / 2, h);
        var path = h <= 0 ? '' : 'M' + (cx - bw / 2) + ',' + (T + ih) + 'V' + (top + r) + 'Q' + (cx - bw / 2) + ',' + top + ' ' + (cx - bw / 2 + r) + ',' + top +
          'H' + (cx + bw / 2 - r) + 'Q' + (cx + bw / 2) + ',' + top + ' ' + (cx + bw / 2) + ',' + (top + r) + 'V' + (T + ih) + 'Z';
        if (path) svgEl('path', { class: 'bar', d: path, fill: 'var(--s1)' }, svg);
        if (i === peak && v > 0) svgEl('text', { class: 'end-label', x: cx, y: top - 5, 'text-anchor': 'middle' }, svg).textContent = compact(v);
        if (i % step === 0) svgEl('text', { x: cx, y: H - 6, 'text-anchor': 'middle' }, ax).textContent = labelFn(labels[i]);
        var hit = svgEl('rect', { x: L + slot * i, y: T, width: slot, height: ih, fill: 'transparent', tabindex: values.length <= 40 ? 0 : -1 }, svg);
        var on = function (e) { var r = hit.getBoundingClientRect(); showTip(e && e.clientX != null ? e.clientX : r.left + r.width / 2, e && e.clientY != null ? e.clientY : r.top, tipRows(labelFn(labels[i]), [{ name: name, value: v }])); };
        hit.addEventListener('pointermove', on); hit.addEventListener('focus', function () { on(); });
        hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip);
      });
    });
  }

  // Horizontal bars (an HTML list, so long names wrap and links work)
  function barList(rows, opts) {
    opts = opts || {};
    if (!rows.length) return '<p class="st-empty">' + (opts.empty || 'Nothing yet in ' + rangeText() + '.') + '</p>';
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    return '<ul class="st-bars">' + rows.map(function (r) {
      return '<li><span class="lbl" title="' + esc(r.label) + '">' + (r.href ? '<a href="' + esc(r.href) + '" target="_blank" rel="noopener">' + esc(r.label) + '</a>' : esc(r.label)) + '</span>' +
        '<span class="val">' + num(r.value) + (r.sub ? ' <small>' + esc(r.sub) + '</small>' : '') + '</span>' +
        '<span class="bar" aria-hidden="true"><span style="width:' + Math.max(1, r.value / max * 100).toFixed(1) + '%"></span></span></li>';
    }).join('') + '</ul>';
  }
  function kpi(label, v, prev, opts) {
    opts = opts || {};
    var delta = '';
    if (prev != null) {
      if (prev > 0) { var pc = Math.round((v - prev) / prev * 100); delta = '<span class="st-delta ' + (pc > 0 ? 'up' : pc < 0 ? 'down' : '') + '">' + (pc > 0 ? '▲ ' : pc < 0 ? '▼ ' : '') + Math.abs(pc) + '% vs previous ' + range + 'd</span>'; }
      else delta = '<span class="st-delta">' + (v > 0 ? 'new' : 'no change') + '</span>';
    } else if (opts.note) delta = '<span class="st-delta">' + esc(opts.note) + '</span>';
    var inner = '<small>' + esc(label) + '</small><strong>' + num(v) + '</strong>' + delta;
    return opts.href ? '<a class="st-kpi' + (opts.alert ? ' st-kpi--alert' : '') + '" href="' + opts.href + '">' + inner + '</a>' : '<div class="st-kpi">' + inner + '</div>';
  }
  // a sheet of paper on the desk
  function card(title, note, extra, cls) {
    var c = d.createElement('section'); c.className = 'st-card' + (cls ? ' ' + cls : '');
    c.innerHTML = '<div class="st-card-head"><div><h2>' + title + '</h2>' + (note ? '<p class="st-note">' + note + '</p>' : '') + '</div>' + (extra || '') + '</div>';
    return c;
  }
  // a studio monitor (for charts)
  function monitor(label, title, note, extra) {
    var c = d.createElement('section'); c.className = 'st-monitor';
    c.innerHTML = '<div class="st-monitor-top"><span class="st-rec" aria-hidden="true"></span><span class="st-monitor-label">' + esc(label) + '</span>' + (extra || '') + '</div>' +
      '<div class="st-screen"><div class="st-card-head"><div><h2>' + title + '</h2>' + (note ? '<p class="st-note">' + note + '</p>' : '') + '</div></div></div>';
    c.screen = $('.st-screen', c);
    return c;
  }
  // a "Show table" switch under a chart, so every number can also be read without hovering
  function tableToggle(c, headers, rows) {
    var b = $('[data-table]', c); if (!b) return;
    var t = d.createElement('div'); t.className = 'st-table-wrap'; t.hidden = true;
    t.innerHTML = '<table class="st-table"><thead><tr>' + headers.map(function (h, i) { return '<th' + (i ? ' class="n"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i ? ' class="n"' : '') + '>' + (i ? num(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    (c.screen || c).appendChild(t);
    b.addEventListener('click', function () { t.hidden = !t.hidden; b.textContent = t.hidden ? 'Show table' : 'Hide table'; });
  }
  var TABLE_BTN = '<button type="button" class="st-linkbtn" data-table>Show table</button>';
  function grid(cls) { var g = d.createElement('div'); g.className = 'st-grid ' + (cls || 'st-grid--2'); main.appendChild(g); return g; }

  /* ---------------------------------------------------------------- everything on the website (for Content, Posts and the Dashboard) */
  var THUMB_FALLBACK = '../img/favicon.svg';
  function library() {
    var L = [];
    (window.MANGA || []).forEach(function (c) {
      L.push({ kind: 'manga', tab: 'manga', target: 'manga/' + c.number, number: c.number, title: 'Chapter ' + pad(c.number) + ': ' + c.title, short: 'Manga Chapter ' + c.number,
        sub: c.status || '', thumb: c.cover || (c.pages || [])[0], url: 'read.html?ch=' + c.number, pages: (c.pages || []).length, out: (c.pages || []).length > 0, paged: true, release: true });
    });
    (window.SHENANIGANS || []).forEach(function (s) {
      var p0 = (s.pages || [])[0] || '';
      L.push({ kind: 'shenanigans', tab: 'shenanigans', target: 'shenanigans/' + s.number, number: s.number, title: 'Issue #' + s.number + ': ' + s.title, short: 'Shenanigans #' + s.number,
        sub: (s.pages || []).length + ' pages', thumb: p0 ? p0.replace(/[^/]+$/, 'thumb.webp') : '', thumb2: p0, url: 'shenanigans.html?ch=' + s.number, pages: (s.pages || []).length, out: (s.pages || []).length > 0, paged: true, release: true });
    });
    (window.NOVEL || []).forEach(function (n) {
      L.push({ kind: 'novel', tab: 'novel', target: 'novel/' + n.number, number: n.number, title: 'Chapter ' + pad(n.number) + ': ' + n.title, short: 'Light novel Chapter ' + n.number,
        sub: (n.volume ? n.volume + ' · ' : '') + num(n.words) + ' words', thumb: 'img/cover-novel.webp', url: n.file, out: true, release: true });
    });
    ((window.GOGO || {}).entries || []).forEach(function (b, i) {
      L.push({ kind: 'gogo', tab: 'gogo', target: 'gogo/' + (i + 1), number: i + 1, title: b.title, short: b.title, sub: (b.pages || []).length + ' pages · ' + (b.description || ''),
        thumb: (b.pages || [])[0] || 'img/cover-gogo.webp', url: 'gogo.html?book=' + (i + 1), pages: (b.pages || []).length, out: (b.pages || []).length > 0, release: true });
    });
    (window.UPDATES || []).forEach(function (u) {
      var id = String(u.version).toLowerCase().replace(/[^a-z0-9.-]/g, '');
      L.push({ kind: 'news', tab: 'news', target: 'news/' + id, title: u.title, short: 'What’s new ' + u.version, sub: u.version + ' · ' + dateLong(u.date), date: u.date, url: 'updates.html#' + id, out: true, release: true });
    });
    var bts = (window.BTS || []).slice(); if (window.BTS_COLOUR_LATER) bts.push(window.BTS_COLOUR_LATER);
    bts.forEach(function (g) {
      L.push({ kind: 'bts', tab: 'bts', title: g.title, sub: (g.items || []).length + ' pictures', desc: g.description, thumb: ((g.items || [])[0] || {}).src, url: 'behind-the-scenes.html#type=' + g.id, out: true, pics: (g.items || []).slice(0, 8) });
    });
    (window.CHARACTERS || []).forEach(function (c) {
      L.push({ kind: 'character', tab: 'characters', title: c.name, sub: c.tagline || '', desc: c.role, thumb: 'img/card-' + c.id + '.webp', thumb2: c.pose && c.pose.src, url: 'characters.html#' + c.id, out: true });
    });
    [['index.html', 'Home', 'The banner, latest chapters and the cast'], ['read.html', 'Manga', 'The chapter list and reader'], ['shenanigans.html', 'Shenanigans', 'The gag mini-series'],
     ['novel.html', 'Light novel', 'Every chapter of the light novel'], ['gogo.html', 'GO! GO! Book', 'Guides to the world and the power system'], ['characters.html', 'Characters', 'The character files'],
     ['behind-the-scenes.html', 'Behind the Scenes', 'Model sheets, early art, drafts and manuscripts'], ['updates.html', 'What’s new', 'Every update to the website'],
     ['about.html', 'About', 'Project SAKKA and the team'], ['account.html', 'My account', 'Log in, join and member settings'], ['privacy.html', 'Privacy and community rules', 'The rules members agree to']].forEach(function (p) {
      L.push({ kind: 'page', tab: 'pages', title: p[1], sub: p[2], url: p[0], path: '/' + p[0].replace(/\.html$/, '').replace(/^index$/, ''), out: true });
    });
    return L;
  }
  function latestOf(L, kind) { var xs = L.filter(function (x) { return x.kind === kind && x.out; }); return xs.length ? xs[kind === 'news' ? 0 : xs.length - 1] : null; }
  function thumbImg(x, cls) {
    if (!x.thumb) return '<span class="' + (cls || 'st-thumb') + ' st-thumb--none" aria-hidden="true">' + (x.kind === 'news' ? '📰' : x.kind === 'page' ? '🗂️' : '📄') + '</span>';
    return '<img class="' + (cls || 'st-thumb') + '" src="' + esc(site(x.thumb)) + '" alt="" loading="lazy"' + (x.thumb2 ? ' data-alt="' + esc(site(x.thumb2)) + '"' : '') + ' onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.removeAttribute(\'data-alt\')}else{this.onerror=null;this.src=\'' + THUMB_FALLBACK + '\'}">';
  }

  /* ---------------------------------------------------------------- Dashboard */
  function dashboard() {
    return Promise.all([
      rpc('studio_overview', { p_days: range, p_tz: TZ }),
      rpc('studio_engagement', { p_days: range }),
      rpc('studio_realtime', { p_tz: TZ }).catch(function () { return null; }),
      rpc('studio_comments', { p_filter: 'all', p_limit: 5 }).catch(function () { return null; }),
      rpc('studio_broadcasts', { p_limit: 1 }).catch(function () { return null; })
    ]).then(function (r) {
      var o = r[0], e = r[1], rt = r[2], cm = r[3], bc = r[4], k = o.kpi; reportsBadge(k.open_reports);
      var byT = {}; e.items.forEach(function (x) { byT[x.target] = x; });
      var up = k.views_prev ? Math.round((k.views - k.views_prev) / k.views_prev * 100) : null;
      var line = k.new_members ? num(k.new_members) + ' new member' + (k.new_members === 1 ? '' : 's') + ' this time. Told you my face sells.' :
        up != null && up > 0 ? 'Views are up ' + up + '%! Keep the pages coming.' : 'Quiet day on set. Post something and wake them up!';
      main.innerHTML = head('Dashboard', 'How the website did in ' + rangeText() + ', compared with the ' + range + ' days before.', 'rin', esc(line));
      var tiles = d.createElement('div'); tiles.className = 'st-kpis';
      tiles.innerHTML = kpi('Views', k.views, k.views_prev) + kpi('Visitors', k.visitors, k.visitors_prev) + kpi('Chapters finished', k.finishes, k.finishes_prev) +
        kpi('New members', k.new_members, k.new_members_prev) + kpi('Members in total', k.members, null, { note: 'all time' }) +
        kpi('Likes', k.likes, k.likes_prev) + kpi('Comments', k.comments, k.comments_prev, { href: '#comments' }) + kpi('Shares', k.shares, k.shares_prev) +
        (k.open_reports ? kpi('Reported comments', k.open_reports, null, { note: 'waiting for review →', href: '#comments/reported', alert: true }) : '');
      main.appendChild(tiles);

      var g = grid('st-grid--dash');
      // realtime
      if (rt) {
        var m = monitor('LIVE · CAM 1', 'Realtime', 'Readers on the website right now, and views in the last 48 hours.');
        m.screen.insertAdjacentHTML('beforeend', '<div class="st-live"><strong>' + num(rt.live) + '</strong><span>reading now<br><small>last 30 minutes</small></span><strong>' + num(rt.views_48h) + '</strong><span>views<br><small>last 48 hours</small></span></div>');
        columnChart(m.screen, rt.hours.map(function (h) { return h.hour; }), rt.hours.map(function (h) { return h.views; }), 'Views per hour', function (h) { return h.slice(11, 13) + ':00'; }, 120);
        m.screen.insertAdjacentHTML('beforeend', '<p class="st-mini-h">Most read in the last 48 hours</p>' + barList(rt.top.map(function (t) { var x = target(t.target); return { label: x.title, href: x.url, value: t.views }; }), { empty: 'Nobody yet. Rin is refreshing the page himself.' }));
        g.appendChild(m);
      }
      // latest releases (like "latest video performance")
      var L = library();
      var latest = ['manga', 'shenanigans', 'novel', 'gogo'].map(function (kd) { return latestOf(L, kd); }).filter(Boolean);
      var c1 = card('Latest releases', 'How the newest chapter, issue and book are doing (' + rangeText() + '). Click one to open it on the website.', '<a class="st-linkbtn" href="#content">Go to content</a>');
      c1.insertAdjacentHTML('beforeend', '<ul class="st-releases">' + latest.map(function (x) {
        var s = byT[x.target] || {};
        return '<li><a href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">' + thumbImg(x, 'st-rel-thumb') + '</a><div><small>' + esc(x.short) + '</small>' +
          '<a class="st-rel-title" href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a>' +
          '<p class="st-rel-stats"><span title="Views">👁 ' + num(s.views) + '</span><span title="Likes">♥ ' + num(s.likes) + '</span><span title="Comments">💬 ' + num(s.comments) + '</span>' +
          (s.readers ? '<span title="Readers who reached the end">🏁 ' + pct(s.finishes, s.readers) + '%</span>' : '') + '</p></div></li>';
      }).join('') + '</ul>');
      g.appendChild(c1);
      // newest comments
      if (cm) {
        var c2 = card('Latest comments', cm.unanswered ? '<b>' + num(cm.unanswered) + '</b> comment' + (cm.unanswered === 1 ? '' : 's') + ' still waiting for a reply from the team.' : 'Every comment has had a reply from the team. Nice!',
          '<a class="st-linkbtn" href="#comments' + (cm.unanswered ? '/unanswered' : '') + '">See all</a>');
        c2.appendChild(commentList(cm.items.slice(0, 5), ['reply'], 'No comments yet.', { compact: true }));
        g.appendChild(c2);
      }
      // latest post
      if (bc) {
        var p = bc.items[0];
        var c3 = card('Latest post', p ? 'Seen by ' + num(p.reads) + ' of ' + num(bc.members) + ' members.' : 'Announcements and release alerts go to every member’s notification bell.', '<a class="st-btn st-btn--sm st-btn--primary" href="#posts">Create post</a>');
        c3.insertAdjacentHTML('beforeend', p ? postPreview(p) : '<p class="st-empty">Nothing posted yet. Shenanigans #' + ((window.SHENANIGANS || []).length) + ' would make a great first release alert!</p>');
        g.appendChild(c3);
      }
      var days = o.daily.map(function (x) { return x.day; });
      var mv = monitor('CAM 2 · AUDIENCE', 'Views and visitors', 'Views count every page opened; visitors count each browser once a day.', TABLE_BTN);
      lineChart(mv.screen, days, [{ name: 'Views', values: o.daily.map(function (x) { return x.views; }), color: '--s1' }, { name: 'Visitors', values: o.daily.map(function (x) { return x.visitors; }), color: '--s2' }]);
      tableToggle(mv, ['Day', 'Views', 'Visitors'], o.daily.map(function (x) { return [dayLabel(x.day), x.views, x.visitors]; }));
      mv.style.marginTop = '1.5rem'; main.appendChild(mv);
      var g2 = grid(); g2.style.marginTop = '1.5rem';
      var c4 = card('Most read', 'Chapters, issues and novel chapters by views in ' + rangeText() + '.');
      c4.insertAdjacentHTML('beforeend', barList(o.top.map(function (t) { var x = target(t.target); return { label: x.title, href: x.url, value: t.views, sub: num(t.visitors) + ' readers' }; })));
      g2.appendChild(c4);
      var m2 = monitor('CAM 3 · FANS', 'Likes and comments per day', '', TABLE_BTN);
      lineChart(m2.screen, days, [{ name: 'Likes', values: o.daily.map(function (x) { return x.likes; }), color: '--s1' }, { name: 'Comments', values: o.daily.map(function (x) { return x.comments; }), color: '--s2' }]);
      tableToggle(m2, ['Day', 'Likes', 'Comments'], o.daily.map(function (x) { return [dayLabel(x.day), x.likes, x.comments]; }));
      g2.appendChild(m2);
    });
  }

  /* ---------------------------------------------------------------- Content: everything on the website */
  var TABS = [['manga', 'Manga'], ['shenanigans', 'Shenanigans'], ['novel', 'Light novel'], ['gogo', 'GO! GO! Book'], ['news', 'News posts'], ['bts', 'Behind the Scenes'], ['characters', 'Characters'], ['pages', 'Pages']];
  var contentSort = { key: '', dir: -1 };
  function content(sub) {
    var tab = TABS.some(function (t) { return t[0] === sub; }) ? sub : 'manga';
    var needStats = ['manga', 'shenanigans', 'novel', 'gogo', 'news'].indexOf(tab) >= 0;
    return Promise.all([needStats ? rpc('studio_engagement', { p_days: range }) : Promise.resolve({ items: [] }),
                        tab === 'pages' ? rpc('studio_traffic', { p_days: range, p_tz: TZ }) : Promise.resolve(null)]).then(function (r) {
      var e = r[0], tr = r[1];
      var byT = {}; e.items.forEach(function (x) { byT[x.target] = x; });
      var L = library();
      var counts = {}; L.forEach(function (x) { counts[x.tab] = (counts[x.tab] || 0) + 1; });
      main.innerHTML = head('Content', 'Everything on the website. Click a title or picture to open it on the website (in a new tab). Views, readers and shares are for ' + rangeText() + '; likes and comments are all time.',
        'kurosaki', 'Every chapter, issue and sketch we’ve shipped. Don’t get attached to the old ones.');
      var tabs = d.createElement('div'); tabs.className = 'st-tabs'; tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = TABS.map(function (t) { return '<a role="tab" href="#content/' + t[0] + '"' + (t[0] === tab ? ' aria-selected="true"' : '') + '>' + t[1] + ' <small>' + (counts[t[0]] || 0) + '</small></a>'; }).join('');
      main.appendChild(tabs);
      var list = L.filter(function (x) { return x.tab === tab; });
      var c = card(TABS.filter(function (t) { return t[0] === tab; })[0][1], '', '', 'st-card--flush');
      main.appendChild(c);

      if (tab === 'bts' || tab === 'characters') {
        c.insertAdjacentHTML('beforeend', '<ul class="st-gallery">' + list.map(function (x) {
          return '<li><a href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">' + thumbImg(x, 'st-gal-thumb') + '<strong>' + esc(x.title) + '</strong><small>' + esc(x.sub) + '</small></a>' +
            (x.pics ? '<div class="st-gal-strip">' + x.pics.map(function (p) { return '<img src="' + esc(site(p.src)) + '" alt="" loading="lazy" title="' + esc(p.title) + '">'; }).join('') + '</div>' : '') + '</li>';
        }).join('') + '</ul>');
        return;
      }
      if (tab === 'pages') {
        var pv = {}; (tr ? tr.pages : []).forEach(function (p) { pv[p.path] = p; });
        c.insertAdjacentHTML('beforeend', '<div class="st-table-wrap"><table class="st-table st-table--content"><thead><tr><th>Page</th><th class="n">Views</th><th class="n">Visitors</th><th></th></tr></thead><tbody>' +
          list.map(function (x) { var s = pv[x.path === '/' ? '/' : x.path] || (x.path === '/' ? pv['/index'] : null) || {};
            return '<tr><td><a class="st-ct-title" href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a><small class="st-ct-sub">' + esc(x.sub) + '</small></td><td class="n">' + num(s.views) + '</td><td class="n">' + num(s.visitors) + '</td>' +
              '<td class="st-row-acts"><a class="st-btn st-btn--sm" href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">View on site ↗</a></td></tr>'; }).join('') + '</tbody></table></div>');
        return;
      }
      list.forEach(function (x) {
        var s = byT[x.target] || {}; x.views = s.views || 0; x.readers = s.readers || 0; x.finishes = s.finishes || 0; x.likes = s.likes || 0; x.likes_new = s.likes_new || 0;
        x.comments = s.comments || 0; x.comments_new = s.comments_new || 0; x.shares = s.shares || 0; x.rate = x.readers ? pct(x.finishes, x.readers) : null;
        if (x.paged) { x.pageStats = e.items.filter(function (y) { return y.target.indexOf(x.target + '/p/') === 0; }); }
      });
      var cols = tab === 'news' ? [['title', 'Post'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares']] :
        [['title', tab === 'gogo' ? 'Book' : tab === 'shenanigans' ? 'Issue' : 'Chapter'], ['views', 'Views'], ['readers', 'Readers'], ['rate', 'Finished'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares']];
      function draw() {
        var rows = list.slice();
        if (contentSort.key) rows.sort(function (a, b) {
          var k2 = contentSort.key, va = a[k2], vb = b[k2];
          if (k2 === 'title') return contentSort.dir * String(va).localeCompare(String(vb), 'en', { numeric: true });
          return contentSort.dir * ((va == null ? -1 : va) - (vb == null ? -1 : vb));
        }); else if (tab !== 'news') rows.reverse();      // newest first, like YouTube
        var wrap = $('.st-table-wrap', c) || c.appendChild(Object.assign(d.createElement('div'), { className: 'st-table-wrap' }));
        wrap.innerHTML = !rows.length ? '<p class="st-empty">Nothing here yet.</p>' : '<table class="st-table st-table--content"><thead><tr>' + cols.map(function (cl, i) {
          return '<th' + (i ? ' class="n"' : '') + (contentSort.key === cl[0] ? ' aria-sort="' + (contentSort.dir > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" data-k="' + cl[0] + '">' + cl[1] + '</button></th>';
        }).join('') + '</tr></thead><tbody>' + rows.map(function (x, ri) {
          return '<tr class="st-ct-row" data-i="' + list.indexOf(x) + '">' + cols.map(function (cl, i) {
            var k2 = cl[0];
            if (k2 === 'title') return '<td><div class="st-ct">' + (x.kind !== 'news' ? '<a href="' + esc(site(x.url)) + '" target="_blank" rel="noopener" tabindex="-1">' + thumbImg(x) + '</a>' : '') +
              '<div><a class="st-ct-title" href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a><small class="st-ct-sub">' + esc(x.sub) + (x.out ? '' : ' · <b>Coming soon</b>') + '</small>' +
              '<div class="st-row-acts"><a class="st-btn st-btn--sm" href="' + esc(site(x.url)) + '" target="_blank" rel="noopener">View on site ↗</a>' +
              '<a class="st-btn st-btn--sm" href="#comments/all?t=' + encodeURIComponent(x.target) + '">Comments</a>' +
              (x.paged && x.pageStats.length ? '<button class="st-btn st-btn--sm" type="button" data-pages>Page likes</button>' : '') +
              (x.release && x.out ? '<a class="st-btn st-btn--sm" href="#posts/release?t=' + encodeURIComponent(x.target) + '">Send release alert</a>' : '') + '</div></div></div></td>';
            if (k2 === 'rate') return '<td class="n">' + (x.rate == null ? '—' : x.rate + '%') + '</td>';
            if (k2 === 'likes') return '<td class="n">' + num(x.likes) + (x.likes_new ? ' <small>(+' + num(x.likes_new) + ')</small>' : '') + '</td>';
            if (k2 === 'comments') return '<td class="n">' + num(x.comments) + (x.comments_new ? ' <small>(+' + num(x.comments_new) + ')</small>' : '') + '</td>';
            return '<td class="n">' + num(x[k2]) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
        $$('th button', wrap).forEach(function (b) { b.addEventListener('click', function () {
          var k2 = b.dataset.k; contentSort = { key: k2, dir: contentSort.key === k2 ? -contentSort.dir : (k2 === 'title' ? 1 : -1) }; draw(); }); });
        $$('[data-pages]', wrap).forEach(function (b) { b.addEventListener('click', function () {
          var tr0 = b.closest('tr'), x = list[+tr0.dataset.i], next = tr0.nextElementSibling;
          if (next && next.classList.contains('st-pagestats')) { next.remove(); b.textContent = 'Page likes'; return; }
          b.textContent = 'Hide page likes';
          var ps = x.pageStats.slice().sort(function (a, b2) { return (b2.likes + b2.comments) - (a.likes + a.comments); });
          var row = d.createElement('tr'); row.className = 'st-pagestats';
          row.innerHTML = '<td colspan="' + cols.length + '"><p class="st-mini-h">Pages people liked or commented on (all time)</p>' +
            barList(ps.slice(0, 15).map(function (y) { var t = target(y.target); return { label: 'Page ' + t.page, href: t.url, value: y.likes, sub: 'likes · ' + num(y.comments) + ' comments' }; }), { empty: 'No page has likes yet.' }) + '</td>';
          tr0.parentNode.insertBefore(row, tr0.nextSibling);
        }); });
      }
      draw();
    });
  }

  /* ---------------------------------------------------------------- Analytics */
  function analytics() {
    return Promise.all([rpc('studio_overview', { p_days: range, p_tz: TZ }), rpc('studio_traffic', { p_days: range, p_tz: TZ })]).then(function (r) {
      var o = r[0], t = r[1]; reportsBadge(o.kpi.open_reports);
      var dev = (t.devices || [])[0];
      main.innerHTML = head('Analytics', 'Where readers come from and what they read, in ' + rangeText() + '. Readers with “Do Not Track” switched on are not counted.', 'eira',
        'Logged: ' + (dev ? 'most visitors read on a <b>' + esc(dev.device) + '</b>' : 'not enough data yet') + '. ' + (t.signed_in_share ? t.signed_in_share + '% were logged in.' : 'Science needs more readers.'));
      var days = o.daily.map(function (x) { return x.day; });
      var m1 = monitor('CAM 1 · AUDIENCE', 'Views and visitors', '', TABLE_BTN);
      lineChart(m1.screen, days, [{ name: 'Views', values: o.daily.map(function (x) { return x.views; }), color: '--s1' }, { name: 'Visitors', values: o.daily.map(function (x) { return x.visitors; }), color: '--s2' }]);
      tableToggle(m1, ['Day', 'Views', 'Visitors'], o.daily.map(function (x) { return [dayLabel(x.day), x.views, x.visitors]; }));
      main.appendChild(m1);
      var g = grid(); g.style.marginTop = '1.5rem';
      var c2 = card('Readers', '');
      var nr = t.returning || { new: 0, returning: 0 };
      c2.insertAdjacentHTML('beforeend', '<div class="st-split"><div><small>New readers</small><strong>' + num(nr.new) + '</strong></div><div><small>Came back</small><strong>' + num(nr.returning) + '</strong></div>' +
        '<div><small>Logged in while reading</small><strong>' + (t.signed_in_share || 0) + '%</strong></div></div>');
      g.appendChild(c2);
      var c3 = card('Devices', 'Visitors by kind of device.');
      c3.insertAdjacentHTML('beforeend', barList(t.devices.map(function (x) { return { label: x.device.charAt(0).toUpperCase() + x.device.slice(1), value: x.visitors, sub: num(x.views) + ' views' }; })));
      g.appendChild(c3);
      var c4 = card('Where readers come from', '“Direct” means they typed the address, used a bookmark or tapped a link in an app that hides where it came from (WhatsApp often does).');
      c4.insertAdjacentHTML('beforeend', barList(t.referrers.map(function (x) { return { label: x.source === '(direct)' ? 'Direct' : x.source, value: x.views, sub: num(x.visitors) + ' visitors' }; })));
      g.appendChild(c4);
      var c5 = card('Most visited pages', '');
      c5.insertAdjacentHTML('beforeend', barList(t.pages.map(function (x) { return { label: pageName(x.path), href: '..' + (x.path === '/' ? '/index.html' : x.path), value: x.views, sub: num(x.visitors) + ' visitors' }; })));
      g.appendChild(c5);
      var c6 = card('Where in the world', 'Worked out from each visitor’s time zone (no locations are stored).');
      c6.insertAdjacentHTML('beforeend', barList(t.regions.map(function (x) { return { label: region(x.tz), value: x.visitors, sub: 'visitors' }; })));
      g.appendChild(c6);
      var m7 = monitor('CAM 4 · CLOCK', 'When people read', 'Views by hour of the day, in your time zone (' + esc(TZ) + '). A good guide for when to post.', TABLE_BTN);
      columnChart(m7.screen, t.hours.map(function (h) { return h.hour; }), t.hours.map(function (h) { return h.views; }), 'Views', function (h) { return (h < 10 ? '0' : '') + h + ':00'; });
      tableToggle(m7, ['Hour', 'Views'], t.hours.map(function (h) { return [(h.hour < 10 ? '0' : '') + h.hour + ':00', h.views]; }));
      g.appendChild(m7);
      if (me.admin) {
        var c8 = card('Keep the database small', 'The free Supabase plan has room for about 2 million reading-stat rows. Delete stats older than 13 months once in a while.');
        c8.insertAdjacentHTML('beforeend', '<button type="button" class="st-btn" id="st-prune">Delete stats older than 13 months</button>');
        main.appendChild(c8); c8.style.marginTop = '1.5rem';
        $('#st-prune').addEventListener('click', function () {
          if (!confirm('Delete reading stats older than 13 months? This can’t be undone.')) return;
          rpc('studio_prune_events', { p_keep_days: 400 }).then(function (x) { toast(num(x.deleted) + ' old rows deleted.'); }).catch(function (e) { toast(e.message); });
        });
      }
    });
  }

  /* ---------------------------------------------------------------- Comments */
  var ERRS = { not_allowed: 'Your account can’t comment right now.', slow_down: 'That’s a lot of replies in a minute. Wait a moment.', parent_gone: 'That comment was removed.', bad_length: 'Replies can be up to 1,000 characters.' };
  function commentList(list, actions, empty, opts) {
    opts = opts || {};
    var ul = d.createElement('ul'); ul.className = 'st-comments' + (opts.compact ? ' st-comments--compact' : '');
    if (!list || !list.length) { ul.innerHTML = '<li class="st-empty">' + empty + '</li>'; return ul; }
    ul.innerHTML = list.map(function (c) { return commentItem(c, actions, opts); }).join('');
    ul.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var li = b.closest('.st-comment'), act = b.dataset.act;
      if (act === 'ban') { banDialog(li.dataset.user, li.dataset.name); return; }
      if (act === 'reply') { replyBox(li); return; }
      if (act === 'delete' && !confirm('Delete this comment for everyone? Its author gets a notification.')) return;
      rpc('studio_comment_action', { p_id: +li.dataset.id, p_action: act, p_reason: null }).then(function (r) {
        if (!r.ok) { toast(r.error); return; }
        toast({ dismiss: 'Reports dismissed. The comment stays.', hide: 'Comment hidden. Its author got a notification.', restore: 'Comment is visible again.', delete: 'Comment deleted.' }[act]);
        li.classList.add('is-gone'); setTimeout(function () { li.remove(); }, 300);
      }).catch(function (e2) { toast(e2.message); });
    });
    return ul;
  }
  function commentItem(c, actions, opts) {
    var a = c.author || {}, t = target(c.target), team = a.role === 'admin' || a.role === 'moderator';
    var open = commentUrl(c);
    return '<li class="st-comment" data-id="' + c.id + '" data-target="' + esc(c.target) + '" data-parent="' + (c.parent_id || c.id) + '" data-user="' + esc(a.id) + '" data-name="' + esc(a.name) + '">' + avatar(a) + '<div>' +
      '<p class="meta"><strong>' + esc(a.name) + '</strong>' + (team ? '<span class="st-tag st-tag--ink">Team</span>' : '') + '<small>@' + esc(a.username) + '</small><small>· ' + ago(c.created_at) + '</small>' +
      (c.reports ? '<span class="st-tag st-tag--bad">' + c.reports + (c.reports === 1 ? ' report' : ' reports') + '</span>' : '') +
      (c.status === 'hidden' ? '<span class="st-tag">hidden</span>' : '') +
      (c.team_replied ? '<span class="st-tag st-tag--good">✓ team replied</span>' : '') + '</p>' +
      '<p class="where">on <a href="' + esc(open || t.url) + '" target="_blank" rel="noopener">' + esc(t.title) + '</a></p>' +
      (c.parent ? '<p class="parent">Replying to <b>' + esc(c.parent.name) + '</b>: “' + esc(c.parent.body) + '”</p>' : '') +
      '<p class="body">' + esc(c.body).replace(/\|\|([\s\S]+?)\|\|/g, '<span class="st-spoiler">$1</span>') + '</p>' +
      ((c.reasons && c.reasons.length) || c.mod_reason ? '<p class="why">' + esc((c.reasons || []).filter(Boolean).map(function (r) { return '“' + r + '”'; }).join(' · ') || c.mod_reason) + '</p>' : '') +
      '<div class="st-actions">' + actions.map(function (k) {
        return { reply: c.status === 'hidden' ? '' : '<button class="st-btn st-btn--sm st-btn--primary" data-act="reply">Reply as the team</button>',
                 dismiss: '<button class="st-btn st-btn--sm" data-act="dismiss">Keep it (dismiss reports)</button>',
                 hide: '<button class="st-btn st-btn--sm" data-act="hide">Hide</button>',
                 restore: '<button class="st-btn st-btn--sm" data-act="restore">Show again</button>',
                 delete: '<button class="st-btn st-btn--sm st-btn--bad" data-act="delete">Delete</button>',
                 ban: team ? '' : '<button class="st-btn st-btn--sm st-btn--bad" data-act="ban">Ban author</button>',
                 open: open ? '<a class="st-btn st-btn--sm st-btn--ghost" href="' + esc(open) + '" target="_blank" rel="noopener">Open on site ↗</a>' : '' }[k] || '';
      }).join('') + '</div></div></li>';
  }
  function replyBox(li) {
    var host = $(':scope > div', li), old = $('.st-reply', host);
    if (old) { $('textarea', old).focus(); return; }
    var f = d.createElement('form'); f.className = 'st-reply';
    var who = li.dataset.name;
    var reply = li.dataset.parent !== li.dataset.id;       // replying to a reply: it goes in the same thread, starting with @username
    var un = ($('.meta small', li) || {}).textContent || '';
    f.innerHTML = '<label class="sr-only" for="st-r-' + li.dataset.id + '">Reply to ' + esc(who) + '</label>' +
      '<textarea id="st-r-' + li.dataset.id + '" rows="3" maxlength="1000" placeholder="Reply to ' + esc(who) + ' as the TMVS team…">' + (reply && un ? esc(un.trim()) + ' ' : '') + '</textarea>' +
      '<div class="st-actions"><button class="st-btn st-btn--sm st-btn--primary" type="submit">Post reply</button><button class="st-btn st-btn--sm" type="button" data-cancel>Cancel</button>' +
      '<small class="st-note">' + esc(who) + ' gets a “The team replied” notification.</small></div>';
    host.appendChild(f);
    var ta = $('textarea', f); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    $('[data-cancel]', f).addEventListener('click', function () { f.remove(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = ta.value.trim(); if (!body) { ta.focus(); return; }
      $$('button, textarea', f).forEach(function (x) { x.disabled = true; });
      rpc('post_comment', { p_target: li.dataset.target, p_body: body, p_parent: +li.dataset.parent }).then(function (r) {
        if (!r.ok) { toast(ERRS[r.error] || r.error); $$('button, textarea', f).forEach(function (x) { x.disabled = false; }); return; }
        f.outerHTML = '<p class="st-replied">✓ Replied: “' + esc(body) + '”</p>';
        var meta = $('.meta', li); if (meta && !$('.st-tag--good', meta)) meta.insertAdjacentHTML('beforeend', '<span class="st-tag st-tag--good">✓ team replied</span>');
        toast('Reply posted. ' + who + ' will see it in their notifications.');
      }).catch(function (e2) { toast(e2.message); $$('button, textarea', f).forEach(function (x) { x.disabled = false; }); });
    });
  }
  var CTABS = [['all', 'All comments'], ['unanswered', 'Not replied to'], ['reported', 'Reported'], ['hidden', 'Hidden'], ['banned', 'Banned members'], ['log', 'Team log']];
  var commentSearch = '';
  function comments(sub, q) {
    var tab = CTABS.some(function (t) { return t[0] === sub; }) ? sub : 'all';
    var tFilter = q.get('t') || '';
    var needMod = tab === 'reported' || tab === 'banned' || tab === 'log';
    return Promise.all([
      needMod ? rpc('studio_moderation') : rpc('studio_moderation').catch(function () { return null; }),
      tab === 'all' || tab === 'unanswered' || tab === 'hidden' ? rpc('studio_comments', { p_filter: tab, p_search: commentSearch || null, p_target: tFilter || null, p_limit: 30 }) : Promise.resolve(null)
    ]).then(function (r) {
      var m = r[0], cm = r[1];
      if (m) reportsBadge(m.reports.length);
      var waiting = cm ? cm.unanswered : null;
      main.innerHTML = head('Comments', 'Every comment on the website. Reply as the team, or hide, delete and ban. A comment reported by 3 members is hidden automatically until you decide.', 'kigiraya',
        m && m.reports.length ? 'Ho ho. <b>' + m.reports.length + '</b> reported comment' + (m.reports.length === 1 ? '' : 's') + ' at the door. Let’s have a look, shall we?' :
        waiting ? '<b>' + num(waiting) + '</b> reader' + (waiting === 1 ? ' is' : 's are') + ' waiting for a reply. Don’t keep them waiting, youngster.' : 'All quiet on set. Nobody’s causing trouble today.');
      var tabs = d.createElement('div'); tabs.className = 'st-tabs'; tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = CTABS.map(function (t) {
        var n = t[0] === 'reported' && m ? m.reports.length : t[0] === 'unanswered' && waiting != null ? waiting : t[0] === 'banned' && m ? m.banned.length : null;
        return '<a role="tab" href="#comments/' + t[0] + '"' + (t[0] === tab ? ' aria-selected="true"' : '') + '>' + t[1] + (n ? ' <small' + (t[0] === 'reported' ? ' class="bad"' : '') + '>' + n + '</small>' : '') + '</a>';
      }).join('');
      main.appendChild(tabs);

      if (cm) {
        var c = card(CTABS.filter(function (t) { return t[0] === tab; })[0][1], tab === 'unanswered' ? 'Comments from readers that nobody on the team has replied to yet. Newest first.' : tab === 'hidden' ? 'Only you and the team can see these.' : 'Newest first.');
        c.insertAdjacentHTML('beforeend', '<form class="st-toolbar" id="st-csearch"><input class="st-input" type="search" name="q" placeholder="Search comments or names" value="' + esc(commentSearch) + '"><button class="st-btn" type="submit">Search</button>' +
          (commentSearch ? '<button class="st-btn st-btn--ghost" type="button" data-clear>Clear</button>' : '') +
          (tFilter ? '<span class="st-chip">Only: ' + esc(target(tFilter).title) + ' <a href="#comments/' + tab + '" aria-label="Show all">✕</a></span>' : '') + '</form>');
        main.appendChild(c);
        var f = $('#st-csearch');
        f.addEventListener('submit', function (e) { e.preventDefault(); commentSearch = f.q.value.trim(); route(true); });
        var cl = $('[data-clear]', f); if (cl) cl.addEventListener('click', function () { commentSearch = ''; route(true); });
        var acts = tab === 'hidden' ? ['restore', 'delete', 'open'] : ['reply', 'hide', 'delete', 'ban', 'open'];
        var ul = commentList(cm.items, acts, tab === 'unanswered' ? 'Every comment has a reply from the team. 🎉' : commentSearch || tFilter ? 'No comments match.' : 'No comments yet.');
        c.appendChild(ul);
        var oldest = cm.items.length ? cm.items[cm.items.length - 1].id : null;
        if (cm.more) {
          var more = d.createElement('button'); more.type = 'button'; more.className = 'st-btn st-more'; more.textContent = 'Show older comments'; c.appendChild(more);
          more.addEventListener('click', function () {
            more.disabled = true;
            rpc('studio_comments', { p_filter: tab, p_search: commentSearch || null, p_target: tFilter || null, p_before: oldest, p_limit: 30 }).then(function (x) {
              ul.insertAdjacentHTML('beforeend', x.items.map(function (cc) { return commentItem(cc, acts, {}); }).join(''));
              if (x.items.length) oldest = x.items[x.items.length - 1].id;
              more.disabled = false; if (!x.more) more.remove();
            });
          });
        }
        return;
      }
      if (tab === 'reported') {
        var c1 = card('Reported comments' + (m.reports.length ? ' (' + m.reports.length + ')' : ''), 'Keep it, hide it, delete it, or ban the person who wrote it. The author is told if you hide or delete it.');
        c1.appendChild(commentList(m.reports, ['dismiss', 'hide', 'delete', 'ban', 'open'], 'Nothing reported. 🎉'));
        main.appendChild(c1);
      } else if (tab === 'banned') {
        var c3 = card('Banned members', 'They can still read the website, but can’t like, comment or report.');
        c3.insertAdjacentHTML('beforeend', !m.banned.length ? '<p class="st-empty">Nobody is banned.</p>' : '<ul class="st-bars">' + m.banned.map(function (u) {
          return '<li><span class="lbl">' + esc(u.name) + ' <small>@' + esc(u.username) + '</small></span><span class="val"><button class="st-btn st-btn--sm" data-unban="' + u.id + '">Unban</button></span>' +
            '<span class="st-ban-why">' + (u.forever ? 'For good' : 'Until ' + dateLong(u.banned_until)) + (u.reason ? ' · ' + esc(u.reason) : '') + '</span></li>';
        }).join('') + '</ul>');
        $$('[data-unban]', c3).forEach(function (b) { b.addEventListener('click', function () { rpc('studio_unban', { p_user: b.dataset.unban }).then(function () { toast('Unbanned. They got a notification.'); route(true); }); }); });
        main.appendChild(c3);
      } else {
        var c4 = card('Team log', 'The last 40 things the team did in Studio.');
        var words = { hide_comment: 'hid a comment', restore_comment: 'showed a comment again', delete_comment: 'deleted a comment', dismiss_comment: 'dismissed reports on a comment',
          ban: 'banned a member', unban: 'unbanned a member', set_role: 'changed a member’s role', prune_events: 'cleaned up old stats', post_announcement: 'posted an announcement', post_release: 'sent a release alert', delete_post: 'deleted a post' };
        c4.insertAdjacentHTML('beforeend', !m.log.length ? '<p class="st-empty">Nothing yet.</p>' : '<table class="st-table"><tbody>' + m.log.map(function (l) {
          return '<tr><td>' + esc(l.by || 'Someone') + ' ' + esc(words[l.action] || l.action) + (l.detail ? ' <small>(' + esc(l.detail) + ')</small>' : '') + '</td><td class="n">' + ago(l.at) + '</td></tr>';
        }).join('') + '</tbody></table>');
        main.appendChild(c4);
      }
    });
  }

  /* ---------------------------------------------------------------- Posts: announcements and release alerts */
  function postPreview(p) {
    var img = p.image ? '<img src="' + esc(site(p.image)) + '" alt="">' : '';
    return '<div class="st-post"><div class="st-post-kind">' + (p.kind === 'release' ? '🎬 New release' : '📣 Announcement') + (p.by ? ' · ' + esc(p.by) : '') + (p.created_at ? ' · ' + ago(p.created_at) : '') + '</div>' +
      '<div class="st-post-main">' + img + '<div><strong>' + esc(p.title) + '</strong>' + (p.body ? '<p>' + esc(p.body) + '</p>' : '') +
      (p.url ? '<a href="' + esc(site(p.url)) + '" target="_blank" rel="noopener">' + esc(p.url) + ' ↗</a>' : '') + '</div></div></div>';
  }
  function posts(sub, q) {
    return rpc('studio_broadcasts', { p_limit: 50 }).then(function (b) {
      var L = library().filter(function (x) { return x.release && x.out; });
      var pre = q.get('t') ? L.filter(function (x) { return x.target === q.get('t'); })[0] : null;
      main.innerHTML = head('Posts', 'Write to every member at once. Posts show up in the notification bell <span aria-hidden="true">🔔</span> at the top of every page (members can switch announcements or release alerts off).',
        'rin', b.items.length ? 'Last post: “' + esc(b.items[0].title) + '”. Time for another? I’ll pose for the picture.' : 'Nothing posted yet?! Tell them about Shenanigans #' + (window.SHENANIGANS || []).length + '. Tell them about ME.');
      var g = grid('st-grid--post'); g.style.marginTop = '0';
      var c = card('Create a post', 'It goes to <b>' + num(b.members) + '</b> member' + (b.members === 1 ? '' : 's') + '.');
      c.insertAdjacentHTML('beforeend',
        '<form class="st-form" id="st-post" novalidate>' +
        '<div class="st-seg" role="group" aria-label="Kind of post"><button type="button" data-kind="release" aria-pressed="false">🎬 Release alert</button><button type="button" data-kind="announcement" aria-pressed="false">📣 Announcement</button></div>' +
        '<label data-rel>What came out?<select class="st-input" name="item"><option value="">Choose a chapter, issue, book or update…</option>' +
          ['manga', 'shenanigans', 'novel', 'gogo', 'news'].map(function (kd) {
            var xs = L.filter(function (x) { return x.kind === kd; }); if (kd !== 'news') xs = xs.slice().reverse();
            return '<optgroup label="' + { manga: 'Manga', shenanigans: 'Shenanigans', novel: 'Light novel', gogo: 'GO! GO! Book', news: 'What’s new' }[kd] + '">' +
              xs.map(function (x) { return '<option value="' + esc(x.target) + '">' + esc(x.short + ': ' + x.title.replace(/^(Chapter \d+|Issue #\d+): /, '')) + '</option>'; }).join('') + '</optgroup>';
          }).join('') + '</select></label>' +
        '<label>Title<input class="st-input" name="title" maxlength="120" required placeholder="e.g. Shenanigans #6 is out!"></label>' +
        '<label>Message <small>(optional, up to 1,000 characters)</small><textarea class="st-input" name="body" maxlength="1000" rows="4" placeholder="A line or two about it"></textarea></label>' +
        '<label>Link <small>(a page of the website, like read.html?ch=2, or a full https:// address)</small><input class="st-input" name="url" maxlength="300" placeholder="read.html?ch=2"></label>' +
        '<label>Picture <small>(optional: a picture on the website, like shenanigans/006/thumb.webp)</small><input class="st-input" name="image" maxlength="300"></label>' +
        '<p class="st-msg" id="st-post-msg"></p>' +
        '<div class="st-actions"><button class="st-btn st-btn--primary" type="submit">Post to every member</button><span class="st-note" id="st-post-count"></span></div></form>');
      g.appendChild(c);
      var pv = card('Preview', 'This is how it looks in the bell.');
      pv.insertAdjacentHTML('beforeend', '<div class="st-bell-preview"><div class="st-bell-head">Notifications</div><div id="st-post-pv"></div></div>');
      g.appendChild(pv);
      var f = $('#st-post'), kind = 'release', item = null;
      function setKind(kd) {
        kind = kd; $$('[data-kind]', f).forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.kind === kd)); });
        $('[data-rel]', f).hidden = kd !== 'release'; preview();
      }
      function fill(x) {
        item = x; if (!x) return;
        var name = x.title.replace(/^(Chapter \d+|Issue #\d+): /, '');
        f.title.value = (x.kind === 'news' ? 'New on the website: ' + x.title : x.kind === 'gogo' ? x.title + ' is out!' : x.short + ' is out: ' + name).slice(0, 120);
        f.url.value = x.url; f.image.value = x.kind === 'news' ? '' : (x.thumb || '');
        if (!f.body.value) f.body.value = x.kind === 'manga' ? 'A brand-new chapter of The Tomura Chronicles. Go read it!' : x.kind === 'shenanigans' ? 'A new gag issue. It’s mostly Rin’s fault.' :
          x.kind === 'novel' ? 'The next chapter of the light novel is up.' : x.kind === 'gogo' ? 'A new GO! GO! Book from Eira-sensei.' : '';
        preview();
      }
      function preview() {
        $('#st-post-pv').innerHTML = postPreview({ kind: kind, title: f.title.value || 'Your title', body: f.body.value, url: f.url.value, image: f.image.value, by: me.name });
        $('#st-post-count').textContent = (f.body.value.length ? f.body.value.length + ' / 1000' : '');
      }
      $$('[data-kind]', f).forEach(function (x) { x.addEventListener('click', function () { setKind(x.dataset.kind); }); });
      f.item.addEventListener('change', function () { fill(L.filter(function (x) { return x.target === f.item.value; })[0]); });
      f.addEventListener('input', preview);
      setKind(sub === 'announcement' ? 'announcement' : 'release');
      if (pre) { f.item.value = pre.target; fill(pre); }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var msg = $('#st-post-msg'); msg.textContent = '';
        if (!f.title.value.trim()) { msg.textContent = 'Give it a title.'; f.title.focus(); return; }
        if (!confirm('Send “' + f.title.value.trim() + '” to every member (' + num(b.members) + ')?')) return;
        $$('button, input, textarea, select', f).forEach(function (x) { x.disabled = true; });
        rpc('studio_post_broadcast', { p_kind: kind, p_title: f.title.value, p_body: f.body.value, p_url: f.url.value, p_image: f.image.value, p_target: kind === 'release' && item ? item.target : null }).then(function (r) {
          $$('button, input, textarea, select', f).forEach(function (x) { x.disabled = false; });
          if (!r.ok) { msg.textContent = { bad_title: 'The title can be up to 120 characters.', slow_down: 'That’s 10 posts in an hour. Take a break!', bad_length: 'The message can be up to 1,000 characters.' }[r.error] || r.error; return; }
          toast('Posted! Every member will see it in their notifications.');
          location.hash = '#posts'; route(true);
        }).catch(function (e2) { $$('button, input, textarea, select', f).forEach(function (x) { x.disabled = false; }); msg.textContent = e2.message; });
      });

      var c2 = card('Your posts', b.items.length ? 'The newest first. “Seen” counts members who opened it or marked their notifications as read.' : '');
      c2.style.marginTop = '1.5rem';
      c2.insertAdjacentHTML('beforeend', !b.items.length ? '<p class="st-empty">Nothing posted yet.</p>' : '<ul class="st-posts">' + b.items.map(function (p) {
        return '<li data-id="' + p.id + '">' + postPreview(p) + '<div class="st-post-foot"><span>Seen by <b>' + num(p.reads) + '</b> of ' + num(b.members) + '</span>' +
          '<span class="st-meter"><span style="width:' + Math.min(100, b.members ? p.reads / b.members * 100 : 0).toFixed(1) + '%"></span></span>' +
          '<button class="st-btn st-btn--sm st-btn--bad" type="button" data-del>Delete</button></div></li>';
      }).join('') + '</ul>');
      main.appendChild(c2);
      $$('[data-del]', c2).forEach(function (x) { x.addEventListener('click', function () {
        var li = x.closest('li'); if (!confirm('Delete this post? It disappears from every member’s notifications.')) return;
        rpc('studio_delete_broadcast', { p_id: +li.dataset.id }).then(function (r) { if (r.ok) { toast('Post deleted.'); li.remove(); } else toast(r.error); }).catch(function (e2) { toast(e2.message); });
      }); });
    });
  }

  /* ---------------------------------------------------------------- Members */
  var memberSearch = '';
  function members() {
    return rpc('studio_members', { p_days: range, p_tz: TZ, p_search: memberSearch || null, p_limit: 100, p_offset: 0 }).then(function (m) {
      var t = m.totals;
      main.innerHTML = head('Members', 'Everyone who has joined The MetaVerse Sagas.' + (me.admin ? '' : ' (Only admins can see email addresses and change roles.)'), 'eira',
        'Logged: <b>' + num(t.members) + '</b> members, <b>' + num(t.active) + '</b> active in ' + rangeText() + '. Sample size: acceptable.');
      var tiles = d.createElement('div'); tiles.className = 'st-kpis';
      tiles.innerHTML = kpi('Members', t.members, null, { note: 'all time' }) + kpi('Finished joining (13+ confirmed)', t.confirmed, null, { note: 'can like and comment' }) +
        kpi('Active', t.active, null, { note: 'visited in ' + rangeText() }) + kpi('Banned', t.banned, null, { note: 'right now' }) + kpi('Team', t.team, null, { note: 'moderators and admins' });
      main.appendChild(tiles);
      var g = grid();
      var c1 = monitor('CAM 5 · SIGN-UPS', 'New members per day', '', TABLE_BTN);
      columnChart(c1.screen, m.daily.map(function (x) { return x.day; }), m.daily.map(function (x) { return x.members; }), 'New members');
      tableToggle(c1, ['Day', 'New members'], m.daily.map(function (x) { return [dayLabel(x.day), x.members]; }));
      g.appendChild(c1);
      var c2 = card('How members joined', '');
      c2.insertAdjacentHTML('beforeend', barList(m.providers.map(function (p) { return { label: { email: 'Email', google: 'Google', discord: 'Discord' }[p.provider] || p.provider, value: p.members }; }), { empty: 'No members yet.' }));
      g.appendChild(c2);
      var c3 = card('Member list', 'Newest first. Search by name or @username' + (me.admin ? ' or email' : '') + '.'); c3.style.marginTop = '1.5rem';
      c3.insertAdjacentHTML('beforeend', '<form class="st-toolbar" id="st-msearch"><input class="st-input" type="search" name="q" placeholder="Search members" value="' + esc(memberSearch) + '"><button class="st-btn" type="submit">Search</button>' +
        (memberSearch ? '<button class="st-btn st-btn--ghost" type="button" data-clear>Clear</button>' : '') + '</form><div class="st-table-wrap"></div>');
      main.appendChild(c3);
      var f = $('#st-msearch');
      f.addEventListener('submit', function (e) { e.preventDefault(); memberSearch = f.q.value.trim(); route(true); });
      var cl = $('[data-clear]', f); if (cl) cl.addEventListener('click', function () { memberSearch = ''; route(true); });
      var wrap = $('.st-table-wrap', c3);
      if (!m.list.length) { wrap.innerHTML = '<p class="st-empty">' + (memberSearch ? 'Nobody matches that search.' : 'No members yet.') + '</p>'; return; }
      wrap.innerHTML = '<table class="st-table"><thead><tr><th>Member</th><th>Joined</th><th>Last seen</th><th class="n">Comments</th><th class="n">Likes</th><th>Role</th><th></th></tr></thead><tbody>' +
        m.list.map(function (u) {
          var status = u.banned_until ? '<span class="st-tag st-tag--bad" title="' + esc(u.ban_reason || '') + '">Banned until ' + esc(new Date(u.banned_until).getFullYear() > 9000 ? 'forever' : dateLong(u.banned_until)) + '</span>' :
                       !u.age_ok ? '<span class="st-tag">Not finished joining</span>' : '';
          var role = me.admin ? '<select class="st-input" data-role="' + u.id + '" aria-label="Role for ' + esc(u.name) + '">' +
            ['member', 'moderator', 'admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r.charAt(0).toUpperCase() + r.slice(1) + '</option>'; }).join('') + '</select>' :
            (u.role !== 'member' ? '<span class="st-tag st-tag--ink">' + esc(u.role) + '</span>' : 'Member');
          return '<tr><td><div class="st-who">' + avatar(u) + '<div><strong>' + esc(u.name) + '</strong><small>@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</small>' + status + '</div></div></td>' +
            '<td>' + dateLong(u.joined) + '</td><td>' + ago(u.last_seen) + '</td><td class="n">' + num(u.comments) + '</td><td class="n">' + num(u.likes) + '</td><td>' + role + '</td>' +
            '<td>' + (u.banned_until ? '<button class="st-btn st-btn--sm" type="button" data-unban="' + u.id + '">Unban</button>' : u.id === me.id ? '' : '<button class="st-btn st-btn--sm st-btn--bad" type="button" data-ban="' + u.id + '" data-name="' + esc(u.name) + '">Ban</button>') + '</td></tr>';
        }).join('') + '</tbody></table>';
      $$('[data-role]', wrap).forEach(function (s) {
        var was = s.value;
        s.addEventListener('change', function () {
          if (!confirm('Make this member a ' + s.value + '?' + (s.value !== 'member' ? '\nThey will be able to open TMVS Studio' + (s.value === 'admin' ? ', see emails and change roles.' : ' and moderate comments.') : ''))) { s.value = was; return; }
          rpc('studio_set_role', { p_user: s.dataset.role, p_role: s.value }).then(function (r) {
            if (!r.ok) { s.value = was; toast({ admins_only: 'Only admins can change roles.', last_admin: 'You’re the only admin, so you can’t stop being one.' }[r.error] || r.error); return; }
            was = s.value; toast('Role changed. They got a notification.');
          }).catch(function (e) { s.value = was; toast(e.message); });
        });
      });
      $$('[data-ban]', wrap).forEach(function (b) { b.addEventListener('click', function () { banDialog(b.dataset.ban, b.dataset.name); }); });
      $$('[data-unban]', wrap).forEach(function (b) { b.addEventListener('click', function () { rpc('studio_unban', { p_user: b.dataset.unban }).then(function () { toast('Unbanned.'); route(true); }).catch(function (e) { toast(e.message); }); }); });
    });
  }

  var banDlg = null;
  function banDialog(uid, name) {
    if (!banDlg) { banDlg = d.createElement('dialog'); banDlg.className = 'st-gate st-dialog'; d.body.appendChild(banDlg); }
    banDlg.innerHTML = '<img class="st-gate-peek" src="../img/peek-kigiraya.webp" alt=""><h1>Ban ' + esc(name || 'this member') + '?</h1><p>They can still read the site, but can’t like, comment or report. They get a notification with your reason.</p>' +
      '<form method="dialog" id="st-banf"><label>For how long<select class="st-input" name="days"><option value="1">1 day</option><option value="7" selected>7 days</option><option value="30">30 days</option><option value="">For good</option></select></label>' +
      '<label>Reason (shown to them)<input name="reason" maxlength="300" placeholder="e.g. Rude comments"></label>' +
      '<label class="st-check"><input type="checkbox" name="hide"> Also hide all their comments</label>' +
      '<div class="st-actions"><button class="st-btn st-btn--bad" value="ban">Ban</button><button class="st-btn" value="cancel">Cancel</button></div></form>';
    var f = $('#st-banf', banDlg);
    banDlg.onclose = function () {
      if (banDlg.returnValue !== 'ban') return;
      rpc('studio_ban', { p_user: uid, p_days: f.days.value ? +f.days.value : null, p_reason: f.reason.value, p_hide_comments: f.hide.checked }).then(function (r) {
        if (!r.ok) { toast({ not_yourself: 'You can’t ban yourself.', not_allowed: 'Only admins can ban team members.' }[r.error] || r.error); return; }
        toast('Banned.'); route(true);
      }).catch(function (e) { toast(e.message); });
    };
    banDlg.returnValue = ''; banDlg.showModal();
  }

  /* ---------------------------------------------------------------- the team's own notifications (the bell in the top bar) */
  var Bell = (function () {
    var btn = $('#st-bell'), panel = $('#st-notif'), list = $('#st-notif-list'), items = [], timer = null;
    var KIND = { reply: 'Reply', team_reply: 'The team replied', mention: 'Mention', announcement: 'Announcement', release: 'New release', welcome: 'Welcome',
                 comment_hidden: 'From the team', comment_removed: 'From the team', comment_restored: 'From the team', ban: 'Account', unban: 'Account', role: 'Account', report: 'Reported comment' };
    function link(n) {
      var u = n.url || ''; if (!u || !/^[A-Za-z0-9][A-Za-z0-9._~\/?=&#%+-]*$/.test(u)) return /^https:\/\//.test(u) ? u : '';
      if (/^studio\//.test(u)) return u.replace(/^studio\//, './');
      if (n.comment_id && /reply|mention|comment_(hidden|restored)/.test(n.kind)) { var h = u.indexOf('#'), hs = h >= 0 ? u.slice(h) : ''; if (h >= 0) u = u.slice(0, h); u += (u.indexOf('?') >= 0 ? '&' : '?') + 'comment=' + n.comment_id + hs; }
      return '../' + u;
    }
    function count(n) { var b = $('#st-bell-n'); b.textContent = n > 99 ? '99+' : n; b.hidden = !n; btn.setAttribute('aria-label', n ? 'Notifications: ' + n + ' unread' : 'Notifications'); }
    function poll() { if (!me || d.hidden) return; rpc('notif_unread_count').then(count).catch(function () { $('#st-bellwrap').hidden = true; clearInterval(timer); }); }
    function load() {
      list.innerHTML = '<li class="st-empty">Loading…</li>';
      rpc('my_notifications', { p_before: null, p_limit: 20 }).then(function (x) {
        items = x.items || []; count(x.unread);
        list.innerHTML = !items.length ? '<li class="st-empty">Nothing yet.</li>' : items.map(function (n, i) {
          var l = link(n);
          return '<li class="' + (n.read ? '' : 'is-unread') + '"><a href="' + esc(l || '#') + '" data-i="' + i + '"' + (l && !/^\.\//.test(l) ? ' target="_blank" rel="noopener"' : '') + '><small>' + esc(KIND[n.kind] || 'Notice') + ' · ' + ago(n.created_at) + '</small><strong>' + esc(n.title) + '</strong>' +
            (n.body ? '<span>' + esc(String(n.body).replace(/\|\|([\s\S]+?)\|\|/g, '▒▒▒')) + '</span>' : '') + '</a></li>';
        }).join('');
      }).catch(function (e) { list.innerHTML = '<li class="st-empty">' + esc(e.message) + '</li>'; });
    }
    function place() { var r = btn.getBoundingClientRect(); panel.style.top = (r.bottom + 10) + 'px'; panel.style.right = Math.max(8, innerWidth - r.right - 30) + 'px'; }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) { place(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); load(); } else closeBell(); });
    d.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) closeBell(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closeBell(); btn.focus(); } });
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-i]'); if (!a) return;
      var n = items[+a.dataset.i]; if (!n) return;
      if (a.getAttribute('href') === '#') e.preventDefault();
      if (!n.read) { n.read = true; a.parentNode.classList.remove('is-unread'); rpc('mark_notifications_read', n.src === 'b' ? { p_ids: null, p_broadcasts: [n.id] } : { p_ids: [n.id], p_broadcasts: null }).then(function (r) { count(r.unread); }).catch(function () {}); }
      if (/^\.\//.test(a.getAttribute('href'))) closeBell();
    });
    $('#st-notif-all').addEventListener('click', function () { rpc('mark_notifications_read', { p_ids: null, p_broadcasts: null }).then(function (r) { count(r.unread); load(); }); });
    d.addEventListener('visibilitychange', poll);
    return { start: function () { $('#st-bellwrap').hidden = false; poll(); clearInterval(timer); timer = setInterval(poll, 60000); } };
  })();
  /* ---------------------------------------------------------------- v20: pop-ups for the team (js/push.js) */
  var Push = {
    studio: function () {
      var box = $('#st-notif-push'), P = window.TMVSPush; if (!box || !P || Push.on) return; Push.on = true;
      var draw = function () {
        P.state().then(function (st) {
          box.hidden = st === 'unsupported';
          box.innerHTML = st === 'on' ? '<span>🔔 Pop-ups on in this browser (reports, replies, releases).</span><button class="st-linkbtn" type="button" data-push="off">Turn off</button>' :
            st === 'denied' ? '<span>🔕 Pop-ups are blocked in this browser’s settings.</span>' :
            st === 'ios-home' ? '<span>📱 Add the site to your Home Screen to get pop-ups on iPhone.</span>' :
            '<span>Get a pop-up when a comment is reported, even with Studio closed.</span><button class="st-btn st-btn--sm st-btn--primary" type="button" data-push="on">Turn on pop-ups</button>';
        });
      };
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-push]'); if (!b) return; e.stopPropagation(); b.disabled = true;
        (b.dataset.push === 'on' ? P.enable(sb) : P.disable(sb)).then(function (st) { toast(st === 'on' ? '🔔 Pop-ups are on for this browser.' : 'Pop-ups are off.'); draw(); },
          function (er) { toast(P.message(er.message)); draw(); });
      });
      $('#st-bell').addEventListener('click', draw);
      P.resync(sb); draw();
    }
  };
  function closeBell() { var p = $('#st-notif'); if (p && !p.hidden) { p.hidden = true; $('#st-bell').setAttribute('aria-expanded', 'false'); } }
})();
