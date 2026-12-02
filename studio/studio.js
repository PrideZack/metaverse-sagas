/*
  TMVS STUDIO: the team dashboard for The MetaVerse Sagas (like YouTube Studio, for the website).
  Only members whose role is "moderator" or "admin" get in; the database checks this on every request.
  Sections: Dashboard · Analytics · Content · Members · Comments
*/
(function () {
  'use strict';
  var CFG = window.MEMBERS || {};
  var d = document;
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
  var TZ = 'UTC'; try { TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
  var range = 28; try { range = +localStorage.getItem('stRange') || 28; } catch (e) {}
  var sb = null, me = null, booted; // undefined until the first auth event (null would match "logged out")

  function toast(t) { var el = $('#st-toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 3500); }
  function rpc(name, args) {
    return sb.rpc(name, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; });
  }
  function fail(e) { main.innerHTML = '<div class="st-card"><h2>Something went wrong</h2><p class="st-note">' + esc(e.message || e) + '</p><button class="st-btn" type="button" onclick="location.reload()">Try again</button></div>'; }
  function avatar(a) {
    return a && a.avatar ? '<img class="st-av" src="' + esc(a.avatar) + '" alt="" referrerpolicy="no-referrer">' :
      '<span class="st-av" aria-hidden="true">' + esc(String((a && a.name) || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase()) + '</span>';
  }
  function target(t) { return window.describeTarget ? describeTarget(t, '../') : { title: t, url: '', kind: 'other' }; }
  var PAGES = { '/': 'Home', '/index': 'Home', '/read': 'Manga', '/novel': 'Light novel', '/characters': 'Characters', '/gogo': 'GO! GO! Book',
    '/shenanigans': 'Shenanigans', '/behind-the-scenes': 'Behind the Scenes', '/about': 'About', '/updates': 'What’s new', '/account': 'My account', '/privacy': 'Privacy and rules', '/404': 'Page not found' };
  function pageName(p) { var m = /^\/novel-(\d+)$/.exec(p); return m ? 'Light novel Ch. ' + (+m[1]) : PAGES[p] || p; }
  function region(tz) { if (!tz || tz === 'unknown') return 'Unknown'; var parts = tz.split('/'); return parts.length > 1 ? parts[parts.length - 1].replace(/_/g, ' ') + ' (' + parts[0] + ')' : tz; }

  /* ---------------------------------------------------------------- not set up / sign in / no access */
  function gate(html) { nav.hidden = true; $('.st-range').hidden = true; main.innerHTML = '<div class="st-gate">' + html + '</div>'; }
  if (!CFG.url || !CFG.key || !window.supabase) {
    gate('<h1>Not set up yet</h1><p>TMVS Studio starts working once member accounts are switched on: fill in <code>members-config.js</code> with your Supabase project address and key (see the setup guide).</p><p><a class="st-btn" href="../index.html">Back to the website</a></p>');
    return;
  }
  sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

  function loginGate(msg) {
    var pv = CFG.providers || {};
    gate('<h1>TMVS Studio</h1><p>For The MetaVerse Sagas team. Log in with your member account.</p>' +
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
      if (!session) { me = null; loginGate(); return; }
      rpc('studio_whoami').then(function (w) {
        if (!w || !w.staff) {
          gate('<h1>No access</h1><p>TMVS Studio is for The MetaVerse Sagas team. You’re logged in as <strong>' + esc(session.user.email || '') + '</strong>, which isn’t on the team.</p>' +
            '<p>If you should have access, ask an admin to make you a moderator in Studio &gt; Members.</p><p class="st-actions"><a class="st-btn" href="../index.html">Back to the website</a><button class="st-btn" type="button" id="st-out">Log out</button></p>');
          $('#st-out').addEventListener('click', function () { sb.auth.signOut(); });
          return;
        }
        me = w; shell(); route();
      }).catch(fail);
    }, 0);
  });

  /* ---------------------------------------------------------------- shell and routing */
  function shell() {
    nav.hidden = false; $('.st-range').hidden = false;
    var sel = $('#st-range'); sel.value = String(range);
    sel.onchange = function () { range = +sel.value; try { localStorage.setItem('stRange', range); } catch (e) {} route(); };
    $('#st-me').innerHTML = avatar({ name: me.name }) + '<span>' + esc(me.name) + ' · ' + esc(me.role === 'admin' ? 'Admin' : 'Moderator') + '</span>';
  }
  var VIEWS = { dashboard: dashboard, analytics: analytics, content: content, members: members, comments: comments };
  function route() {
    if (!me) return;
    var v = (location.hash || '#dashboard').slice(1); if (!VIEWS[v]) v = 'dashboard';
    $$('a', nav).forEach(function (a) { if (a.dataset.view === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    main.innerHTML = '<p class="st-loading">Loading…</p>';
    hideTip();
    VIEWS[v]().catch(fail);
    main.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  function rangeText() { return range === 7 ? 'the last 7 days' : 'the last ' + range + ' days'; }
  function head(title, sub) { return '<h1 class="st-h1">' + title + '</h1><p class="st-sub">' + sub + '</p>'; }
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
  function cssVar(n) { return getComputedStyle(d.documentElement).getPropertyValue(n).trim(); }
  function svgEl(tag, attrs, parent) { var e = d.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // Lines over time. series: [{ name, values, color: '--s1' }]. The first series gets a light wash underneath.
  function lineChart(box, days, series) {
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
      var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': series.map(function (s) { return s.name; }).join(' and ') + ' per day' }, holder);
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
        svgEl('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle' }, ax).textContent = dayLabel(dd);
      });
      series.forEach(function (s, si) {
        var pts = s.values.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
        if (si === 0 && s.values.length > 1) svgEl('polygon', { points: x(0) + ',' + y(0) + ' ' + pts + ' ' + x(s.values.length - 1) + ',' + y(0), fill: 'var(--s1-wash)' }, svg);
        svgEl('polyline', { points: pts, fill: 'none', stroke: 'var(' + s.color + ')', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        var li = s.values.length - 1;
        svgEl('circle', { cx: x(li), cy: y(s.values[li]), r: 4, fill: 'var(' + s.color + ')', stroke: 'var(--surface)', 'stroke-width': 2 }, svg);
      });
      // end labels (nudged apart when the lines finish close together)
      var ends = series.map(function (s) { return { y: y(s.values[s.values.length - 1]), t: compact(s.values[s.values.length - 1]) }; });
      if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 14) { var mid = (ends[0].y + ends[1].y) / 2, up = ends[0].y <= ends[1].y ? 0 : 1; ends[up].y = mid - 7; ends[1 - up].y = mid + 7; }
      ends.forEach(function (e) { svgEl('text', { class: 'end-label', x: W - R + 8, y: e.y + 4 }, svg).textContent = e.t; });
      // crosshair + one tooltip with every series
      var cross = svgEl('line', { class: 'cross', y1: T, y2: T + ih, visibility: 'hidden' }, svg);
      var dots = series.map(function (s) { return svgEl('circle', { r: 4.5, fill: 'var(' + s.color + ')', stroke: 'var(--surface)', 'stroke-width': 2, visibility: 'hidden' }, svg); });
      var hit = svgEl('rect', { x: L, y: T, width: Math.max(1, iw), height: ih, fill: 'transparent', tabindex: 0 }, svg);
      var at = function (i, cx, cy) {
        i = Math.max(0, Math.min(days.length - 1, i));
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        dots.forEach(function (c, si) { c.setAttribute('cx', x(i)); c.setAttribute('cy', y(series[si].values[i])); c.setAttribute('visibility', 'visible'); });
        var r = svg.getBoundingClientRect();
        showTip(cx != null ? cx : r.left + x(i) * r.width / W, cy != null ? cy : r.top + T, tipRows(dayLabel(days[i]), series.map(function (s) { return { name: s.name, value: s.values[i], color: cssVar(s.color) }; })));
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
  function columnChart(box, labels, values, name, labelFn) {
    var holder = d.createElement('div'); holder.className = 'st-chart'; box.appendChild(holder);
    labelFn = labelFn || dayLabel;
    responsive(holder, function (W) {
      holder.textContent = '';
      var H = 200, L = 34, R = 8, T = 18, B = 26, iw = W - L - R, ih = H - T - B;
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
        if (path) svgEl('path', { d: path, fill: 'var(--s1)' }, svg);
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
    return opts.href ? '<a class="st-kpi' + (opts.alert ? ' st-kpi--alert' : '') + '" href="' + opts.href + '" style="text-decoration:none">' + inner + '</a>' : '<div class="st-kpi">' + inner + '</div>';
  }
  function card(title, note, extra) {
    var c = d.createElement('section'); c.className = 'st-card';
    c.innerHTML = '<div class="st-card-head"><div><h2>' + title + '</h2>' + (note ? '<p class="st-note">' + note + '</p>' : '') + '</div>' + (extra || '') + '</div>';
    return c;
  }
  // a "Show table" switch under a chart, so every number can also be read without hovering
  function tableToggle(c, headers, rows) {
    var b = $('[data-table]', c); if (!b) return;
    var t = d.createElement('div'); t.className = 'st-table-wrap'; t.hidden = true;
    t.innerHTML = '<table class="st-table"><thead><tr>' + headers.map(function (h, i) { return '<th' + (i ? ' class="n"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i ? ' class="n"' : '') + '>' + (i ? num(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    c.appendChild(t);
    b.addEventListener('click', function () { t.hidden = !t.hidden; b.textContent = t.hidden ? 'Show table' : 'Hide table'; });
  }
  var TABLE_BTN = '<button type="button" class="st-linkbtn" data-table>Show table</button>';

  /* ---------------------------------------------------------------- Dashboard */
  function dashboard() {
    return rpc('studio_overview', { p_days: range, p_tz: TZ }).then(function (o) {
      var k = o.kpi; reportsBadge(k.open_reports);
      main.innerHTML = head('Dashboard', 'How the website did in ' + rangeText() + ', compared with the ' + range + ' days before.');
      var tiles = d.createElement('div'); tiles.className = 'st-kpis';
      tiles.innerHTML = kpi('Views', k.views, k.views_prev) + kpi('Visitors', k.visitors, k.visitors_prev) + kpi('Chapters finished', k.finishes, k.finishes_prev) +
        kpi('New members', k.new_members, k.new_members_prev) + kpi('Members in total', k.members, null, { note: 'all time' }) +
        kpi('Likes', k.likes, k.likes_prev) + kpi('Comments', k.comments, k.comments_prev) + kpi('Shares', k.shares, k.shares_prev) +
        (k.open_reports ? kpi('Reported comments', k.open_reports, null, { note: 'waiting for review →', href: '#comments', alert: true }) : '');
      main.appendChild(tiles);
      var days = o.daily.map(function (x) { return x.day; });
      var c1 = card('Views and visitors', 'Views count every page opened; visitors count each browser once a day.', TABLE_BTN);
      lineChart(c1, days, [{ name: 'Views', values: o.daily.map(function (x) { return x.views; }), color: '--s1' }, { name: 'Visitors', values: o.daily.map(function (x) { return x.visitors; }), color: '--s2' }]);
      tableToggle(c1, ['Day', 'Views', 'Visitors'], o.daily.map(function (x) { return [dayLabel(x.day), x.views, x.visitors]; }));
      main.appendChild(c1);
      var g = d.createElement('div'); g.className = 'st-grid st-grid--2'; g.style.marginTop = '1.25rem'; main.appendChild(g);
      var c2 = card('New members per day', num(k.new_members) + ' joined in ' + rangeText() + '.', TABLE_BTN);
      columnChart(c2, days, o.daily.map(function (x) { return x.members; }), 'New members');
      tableToggle(c2, ['Day', 'New members'], o.daily.map(function (x) { return [dayLabel(x.day), x.members]; }));
      g.appendChild(c2);
      var c3 = card('Most read', 'Chapters, issues and novel chapters by views.');
      c3.insertAdjacentHTML('beforeend', barList(o.top.map(function (t) { var x = target(t.target); return { label: x.title, href: x.url, value: t.views, sub: num(t.visitors) + ' readers' }; })));
      g.appendChild(c3);
      var c4 = card('Likes and comments per day', '', TABLE_BTN); c4.style.marginTop = '1.25rem';
      lineChart(c4, days, [{ name: 'Likes', values: o.daily.map(function (x) { return x.likes; }), color: '--s1' }, { name: 'Comments', values: o.daily.map(function (x) { return x.comments; }), color: '--s2' }]);
      tableToggle(c4, ['Day', 'Likes', 'Comments'], o.daily.map(function (x) { return [dayLabel(x.day), x.likes, x.comments]; }));
      main.appendChild(c4);
    });
  }

  /* ---------------------------------------------------------------- Analytics */
  function analytics() {
    return Promise.all([rpc('studio_overview', { p_days: range, p_tz: TZ }), rpc('studio_traffic', { p_days: range, p_tz: TZ })]).then(function (r) {
      var o = r[0], t = r[1]; reportsBadge(o.kpi.open_reports);
      main.innerHTML = head('Analytics', 'Where readers come from and what they read, in ' + rangeText() + '. Readers with “Do Not Track” switched on are not counted.');
      var days = o.daily.map(function (x) { return x.day; });
      var c1 = card('Views and visitors', '', TABLE_BTN);
      lineChart(c1, days, [{ name: 'Views', values: o.daily.map(function (x) { return x.views; }), color: '--s1' }, { name: 'Visitors', values: o.daily.map(function (x) { return x.visitors; }), color: '--s2' }]);
      tableToggle(c1, ['Day', 'Views', 'Visitors'], o.daily.map(function (x) { return [dayLabel(x.day), x.views, x.visitors]; }));
      main.appendChild(c1);
      var g = d.createElement('div'); g.className = 'st-grid st-grid--2'; g.style.marginTop = '1.25rem'; main.appendChild(g);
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
      var c7 = card('When people read', 'Views by hour of the day, in your time zone (' + esc(TZ) + '). A good guide for when to post.', TABLE_BTN);
      columnChart(c7, t.hours.map(function (h) { return h.hour; }), t.hours.map(function (h) { return h.views; }), 'Views', function (h) { return (h < 10 ? '0' : '') + h + ':00'; });
      tableToggle(c7, ['Hour', 'Views'], t.hours.map(function (h) { return [(h.hour < 10 ? '0' : '') + h.hour + ':00', h.views]; }));
      g.appendChild(c7);
      if (me.admin) {
        var c8 = card('Keep the database small', 'The free Supabase plan has room for about 2 million reading-stat rows. Delete stats older than 13 months once in a while.');
        c8.insertAdjacentHTML('beforeend', '<button type="button" class="st-btn" id="st-prune">Delete stats older than 13 months</button>');
        main.appendChild(c8); c8.style.marginTop = '1.25rem';
        $('#st-prune').addEventListener('click', function () {
          if (!confirm('Delete reading stats older than 13 months? This can’t be undone.')) return;
          rpc('studio_prune_events', { p_keep_days: 400 }).then(function (x) { toast(num(x.deleted) + ' old rows deleted.'); }).catch(function (e) { toast(e.message); });
        });
      }
    });
  }

  /* ---------------------------------------------------------------- Content */
  var contentFilter = 'chapters', contentSort = { key: 'views', dir: -1 };
  function content() {
    return rpc('studio_engagement', { p_days: range }).then(function (e) {
      main.innerHTML = head('Content', 'Every chapter, issue, page and news post: views, finished reads, likes, comments and shares. Views, finished reads and shares are for ' + rangeText() + '; likes and comments are all time (new ones in ' + rangeText() + ' in brackets).');
      var c = card('Your content', '');
      c.insertAdjacentHTML('beforeend', '<div class="st-toolbar"><div class="st-seg" role="group" aria-label="Show">' +
        [['chapters', 'Chapters & issues'], ['pages', 'Single pages'], ['news', 'News posts'], ['all', 'Everything']].map(function (f) {
          return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (contentFilter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div><div class="st-table-wrap" id="st-ct"></div>');
      main.appendChild(c);
      var items = e.items.map(function (x) { var t = target(x.target); x.t = t; x.title = t.title; x.rate = x.readers ? Math.round(x.finishes / x.readers * 100) : null; return x; });
      function draw() {
        var list = items.filter(function (x) {
          if (contentFilter === 'all') return true;
          if (contentFilter === 'pages') return !!x.t.page;
          if (contentFilter === 'news') return x.t.kind === 'news';
          return !x.t.page && x.t.kind !== 'news';
        }).sort(function (a, b) {
          var k = contentSort.key, va = a[k], vb = b[k];
          if (k === 'title') return contentSort.dir * String(va).localeCompare(String(vb), 'en', { numeric: true });
          return contentSort.dir * ((va == null ? -1 : va) - (vb == null ? -1 : vb));
        });
        var cols = contentFilter === 'pages' ? [['title', 'Page'], ['likes', 'Likes'], ['comments', 'Comments']] :
          [['title', contentFilter === 'news' ? 'Post' : 'Chapter / issue'], ['views', 'Views'], ['readers', 'Readers'], ['finishes', 'Finished'], ['rate', 'Finish rate'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares']];
        $('#st-ct').innerHTML = !list.length ? '<p class="st-empty">Nothing here yet.</p>' : '<table class="st-table"><thead><tr>' + cols.map(function (cl, i) {
          return '<th' + (i ? ' class="n"' : '') + (contentSort.key === cl[0] ? ' aria-sort="' + (contentSort.dir > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" data-k="' + cl[0] + '">' + cl[1] + '</button></th>';
        }).join('') + '</tr></thead><tbody>' + list.map(function (x) {
          return '<tr>' + cols.map(function (cl, i) {
            var k = cl[0];
            if (k === 'title') return '<td><a href="' + esc(x.t.url) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a></td>';
            if (k === 'rate') return '<td class="n">' + (x.rate == null ? '—' : x.rate + '%') + '</td>';
            if (k === 'likes') return '<td class="n">' + num(x.likes) + (x.likes_new ? ' <small>(+' + num(x.likes_new) + ')</small>' : '') + '</td>';
            if (k === 'comments') return '<td class="n">' + num(x.comments) + (x.comments_new ? ' <small>(+' + num(x.comments_new) + ')</small>' : '') + '</td>';
            return '<td class="n">' + num(x[k]) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
        $$('#st-ct th button').forEach(function (b) { b.addEventListener('click', function () {
          var k = b.dataset.k; contentSort = { key: k, dir: contentSort.key === k ? -contentSort.dir : (k === 'title' ? 1 : -1) }; draw(); }); });
      }
      $$('[data-f]', c).forEach(function (b) { b.addEventListener('click', function () {
        contentFilter = b.dataset.f; $$('[data-f]', c).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (contentFilter === 'pages' && ['views', 'readers', 'finishes', 'rate', 'shares'].indexOf(contentSort.key) !== -1) contentSort = { key: 'likes', dir: -1 };
        draw(); }); });
      draw();
      var c2 = card('Latest comments', 'The newest 30 comments on the whole site.'); c2.style.marginTop = '1.25rem';
      c2.appendChild(commentList(e.recent_comments, ['hide', 'delete', 'ban'], 'No comments yet.'));
      main.appendChild(c2);
    });
  }

  /* ---------------------------------------------------------------- Members */
  var memberSearch = '';
  function members() {
    return rpc('studio_members', { p_days: range, p_tz: TZ, p_search: memberSearch || null, p_limit: 100, p_offset: 0 }).then(function (m) {
      var t = m.totals;
      main.innerHTML = head('Members', 'Everyone who has joined The MetaVerse Sagas.' + (me.admin ? '' : ' (Only admins can see email addresses and change roles.)'));
      var tiles = d.createElement('div'); tiles.className = 'st-kpis';
      tiles.innerHTML = kpi('Members', t.members, null, { note: 'all time' }) + kpi('Finished joining (13+ confirmed)', t.confirmed, null, { note: 'can like and comment' }) +
        kpi('Active', t.active, null, { note: 'visited in ' + rangeText() }) + kpi('Banned', t.banned, null, { note: 'right now' }) + kpi('Team', t.team, null, { note: 'moderators and admins' });
      main.appendChild(tiles);
      var g = d.createElement('div'); g.className = 'st-grid st-grid--2'; main.appendChild(g);
      var c1 = card('New members per day', '', TABLE_BTN);
      columnChart(c1, m.daily.map(function (x) { return x.day; }), m.daily.map(function (x) { return x.members; }), 'New members');
      tableToggle(c1, ['Day', 'New members'], m.daily.map(function (x) { return [dayLabel(x.day), x.members]; }));
      g.appendChild(c1);
      var c2 = card('How members joined', '');
      c2.insertAdjacentHTML('beforeend', barList(m.providers.map(function (p) { return { label: { email: 'Email', google: 'Google', discord: 'Discord' }[p.provider] || p.provider, value: p.members }; }), { empty: 'No members yet.' }));
      g.appendChild(c2);
      var c3 = card('Member list', 'Newest first. Search by name or @username' + (me.admin ? ' or email' : '') + '.'); c3.style.marginTop = '1.25rem';
      c3.insertAdjacentHTML('beforeend', '<form class="st-toolbar" id="st-msearch"><input class="st-input" type="search" name="q" placeholder="Search members" value="' + esc(memberSearch) + '"><button class="st-btn" type="submit">Search</button>' +
        (memberSearch ? '<button class="st-btn st-btn--ghost" type="button" data-clear>Clear</button>' : '') + '</form><div class="st-table-wrap"></div>');
      main.appendChild(c3);
      var f = $('#st-msearch');
      f.addEventListener('submit', function (e) { e.preventDefault(); memberSearch = f.q.value.trim(); route(); });
      var cl = $('[data-clear]', f); if (cl) cl.addEventListener('click', function () { memberSearch = ''; route(); });
      var wrap = $('.st-table-wrap', c3);
      if (!m.list.length) { wrap.innerHTML = '<p class="st-empty">' + (memberSearch ? 'Nobody matches that search.' : 'No members yet.') + '</p>'; return; }
      wrap.innerHTML = '<table class="st-table"><thead><tr><th>Member</th><th>Joined</th><th>Last seen</th><th class="n">Comments</th><th class="n">Likes</th><th>Role</th><th></th></tr></thead><tbody>' +
        m.list.map(function (u) {
          var status = u.banned_until ? '<span class="st-tag st-tag--bad" title="' + esc(u.ban_reason || '') + '">Banned until ' + esc(new Date(u.banned_until).getFullYear() > 9000 ? 'forever' : dateLong(u.banned_until)) + '</span>' :
                       !u.age_ok ? '<span class="st-tag">Not finished joining</span>' : '';
          var role = me.admin && u.id !== undefined ? '<select class="st-input" data-role="' + u.id + '" aria-label="Role for ' + esc(u.name) + '">' +
            ['member', 'moderator', 'admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r.charAt(0).toUpperCase() + r.slice(1) + '</option>'; }).join('') + '</select>' :
            (u.role !== 'member' ? '<span class="st-tag st-tag--ink">' + esc(u.role) + '</span>' : 'Member');
          return '<tr><td><div class="st-who">' + avatar(u) + '<div><strong>' + esc(u.name) + '</strong><small>@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</small>' + status + '</div></div></td>' +
            '<td>' + dateLong(u.joined) + '</td><td>' + ago(u.last_seen) + '</td><td class="n">' + num(u.comments) + '</td><td class="n">' + num(u.likes) + '</td><td>' + role + '</td>' +
            '<td>' + (u.banned_until ? '<button class="st-btn st-btn--sm" type="button" data-unban="' + u.id + '">Unban</button>' : '<button class="st-btn st-btn--sm st-btn--bad" type="button" data-ban="' + u.id + '" data-name="' + esc(u.name) + '">Ban</button>') + '</td></tr>';
        }).join('') + '</tbody></table>';
      $$('[data-role]', wrap).forEach(function (s) {
        var was = s.value;
        s.addEventListener('change', function () {
          if (!confirm('Make this member a ' + s.value + '?' + (s.value !== 'member' ? '\nThey will be able to open TMVS Studio' + (s.value === 'admin' ? ', see emails and change roles.' : ' and moderate comments.') : ''))) { s.value = was; return; }
          rpc('studio_set_role', { p_user: s.dataset.role, p_role: s.value }).then(function (r) {
            if (!r.ok) { s.value = was; toast({ admins_only: 'Only admins can change roles.', last_admin: 'You’re the only admin, so you can’t stop being one.' }[r.error] || r.error); return; }
            was = s.value; toast('Role changed.');
          }).catch(function (e) { s.value = was; toast(e.message); });
        });
      });
      $$('[data-ban]', wrap).forEach(function (b) { b.addEventListener('click', function () { banDialog(b.dataset.ban, b.dataset.name); }); });
      $$('[data-unban]', wrap).forEach(function (b) { b.addEventListener('click', function () { rpc('studio_unban', { p_user: b.dataset.unban }).then(function () { toast('Unbanned.'); route(); }).catch(function (e) { toast(e.message); }); }); });
    });
  }

  var banDlg = null;
  function banDialog(uid, name) {
    if (!banDlg) { banDlg = d.createElement('dialog'); banDlg.className = 'st-gate'; banDlg.style.margin = 'auto'; d.body.appendChild(banDlg); }
    banDlg.innerHTML = '<h1>Ban ' + esc(name || 'this member') + '?</h1><p>They can still read the site, but can’t like, comment or report.</p>' +
      '<form method="dialog" id="st-banf"><label>For how long<select class="st-input" name="days"><option value="1">1 day</option><option value="7" selected>7 days</option><option value="30">30 days</option><option value="">For good</option></select></label>' +
      '<label>Reason (shown to them)<input name="reason" maxlength="300" placeholder="e.g. Rude comments"></label>' +
      '<label style="display:flex;gap:.5rem;align-items:center;font-weight:400"><input type="checkbox" name="hide" style="min-height:0"> Also hide all their comments</label>' +
      '<div class="st-actions"><button class="st-btn st-btn--bad" value="ban">Ban</button><button class="st-btn" value="cancel">Cancel</button></div></form>';
    var f = $('#st-banf', banDlg);
    banDlg.onclose = function () {
      if (banDlg.returnValue !== 'ban') return;
      rpc('studio_ban', { p_user: uid, p_days: f.days.value ? +f.days.value : null, p_reason: f.reason.value, p_hide_comments: f.hide.checked }).then(function (r) {
        if (!r.ok) { toast({ not_yourself: 'You can’t ban yourself.', not_allowed: 'Only admins can ban team members.' }[r.error] || r.error); return; }
        toast('Banned.'); route();
      }).catch(function (e) { toast(e.message); });
    };
    banDlg.returnValue = ''; banDlg.showModal();
  }

  /* ---------------------------------------------------------------- Comments (moderation) */
  function commentList(list, actions, empty) {
    var ul = d.createElement('ul'); ul.className = 'st-comments';
    if (!list || !list.length) { ul.innerHTML = '<li class="st-empty">' + esc(empty) + '</li>'; return ul; }
    ul.innerHTML = list.map(function (c) {
      var a = c.author || {}, t = target(c.target);
      return '<li class="st-comment" data-id="' + c.id + '" data-user="' + esc(a.id) + '" data-name="' + esc(a.name) + '">' + avatar(a) + '<div>' +
        '<p class="meta"><strong>' + esc(a.name) + '</strong><small>@' + esc(a.username) + '</small><small>· ' + ago(c.created_at) + '</small>' +
        (c.reports ? '<span class="st-tag st-tag--bad">' + c.reports + (c.reports === 1 ? ' report' : ' reports') + '</span>' : '') +
        (c.status === 'hidden' ? '<span class="st-tag">hidden</span>' : '') + '</p>' +
        '<p class="where">on <a href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.title) + '</a></p>' +
        '<p class="body">' + esc(c.body) + '</p>' +
        ((c.reasons && c.reasons.length) || c.mod_reason ? '<p class="why">' + esc((c.reasons || []).filter(Boolean).map(function (r) { return '“' + r + '”'; }).join(' · ') || c.mod_reason) + '</p>' : '') +
        '<div class="st-actions">' + actions.map(function (k) {
          return { dismiss: '<button class="st-btn st-btn--sm" data-act="dismiss">Keep it (dismiss reports)</button>',
                   hide: '<button class="st-btn st-btn--sm" data-act="hide">Hide</button>',
                   restore: '<button class="st-btn st-btn--sm" data-act="restore">Show again</button>',
                   delete: '<button class="st-btn st-btn--sm st-btn--bad" data-act="delete">Delete</button>',
                   ban: '<button class="st-btn st-btn--sm st-btn--bad" data-act="ban">Ban author</button>' }[k];
        }).join('') + '</div></div></li>';
    }).join('');
    ul.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var li = b.closest('.st-comment'), act = b.dataset.act;
      if (act === 'ban') { banDialog(li.dataset.user, li.dataset.name); return; }
      if (act === 'delete' && !confirm('Delete this comment for everyone?')) return;
      rpc('studio_comment_action', { p_id: +li.dataset.id, p_action: act, p_reason: null }).then(function (r) {
        if (!r.ok) { toast(r.error); return; }
        toast({ dismiss: 'Reports dismissed. The comment stays.', hide: 'Comment hidden.', restore: 'Comment is visible again.', delete: 'Comment deleted.' }[act]);
        li.remove();
      }).catch(function (e2) { toast(e2.message); });
    });
    return ul;
  }
  function comments() {
    return rpc('studio_moderation').then(function (m) {
      reportsBadge(m.reports.length);
      main.innerHTML = head('Comments', 'Reported comments, hidden comments and banned members. A comment reported by 3 members is hidden automatically until you decide.');
      var c1 = card('Reported comments' + (m.reports.length ? ' (' + m.reports.length + ')' : ''), 'Keep it, hide it, delete it, or ban the person who wrote it.');
      c1.appendChild(commentList(m.reports, ['dismiss', 'hide', 'delete', 'ban'], 'Nothing reported. 🎉'));
      main.appendChild(c1);
      var g = d.createElement('div'); g.className = 'st-grid st-grid--2'; g.style.marginTop = '1.25rem'; main.appendChild(g);
      var c2 = card('Hidden comments', 'Only you and the team can see these.');
      c2.appendChild(commentList(m.hidden, ['restore', 'delete'], 'No hidden comments.'));
      g.appendChild(c2);
      var c3 = card('Banned members', '');
      c3.insertAdjacentHTML('beforeend', !m.banned.length ? '<p class="st-empty">Nobody is banned.</p>' : '<ul class="st-bars">' + m.banned.map(function (u) {
        return '<li><span class="lbl">' + esc(u.name) + ' <small>@' + esc(u.username) + '</small></span><span class="val"><button class="st-btn st-btn--sm" data-unban="' + u.id + '">Unban</button></span>' +
          '<span style="grid-column:1/-1;color:var(--muted);font-size:.85rem">' + (u.forever ? 'For good' : 'Until ' + dateLong(u.banned_until)) + (u.reason ? ' · ' + esc(u.reason) : '') + '</span></li>';
      }).join('') + '</ul>');
      $$('[data-unban]', c3).forEach(function (b) { b.addEventListener('click', function () { rpc('studio_unban', { p_user: b.dataset.unban }).then(function () { toast('Unbanned.'); route(); }); }); });
      g.appendChild(c3);
      var c4 = card('Team activity', 'The last 40 things the team did in Studio.'); c4.style.marginTop = '1.25rem';
      var words = { hide_comment: 'hid a comment', restore_comment: 'showed a comment again', delete_comment: 'deleted a comment', dismiss_comment: 'dismissed reports on a comment',
        ban: 'banned a member', unban: 'unbanned a member', set_role: 'changed a member’s role', prune_events: 'cleaned up old stats' };
      c4.insertAdjacentHTML('beforeend', !m.log.length ? '<p class="st-empty">Nothing yet.</p>' : '<table class="st-table"><tbody>' + m.log.map(function (l) {
        return '<tr><td>' + esc(l.by || 'Someone') + ' ' + esc(words[l.action] || l.action) + (l.detail ? ' <small>(' + esc(l.detail) + ')</small>' : '') + '</td><td class="n">' + ago(l.at) + '</td></tr>';
      }).join('') + '</tbody></table>');
      main.appendChild(c4);
    });
  }
})();
