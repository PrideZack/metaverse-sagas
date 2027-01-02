/*
  THE METAVERSE SAGAS: member accounts, likes, comments and sharing (v18)

  Needs: js/vendor/supabase.js (the Supabase library) and members-config.js (your project address and key).
  If members-config.js is still empty, nothing here shows up and the site works exactly as before.

  What it adds:
  - a Log in / account button in the header (and in the phone menu)
  - Log in and Join: email + password, an email sign-in link, Google, Discord. Members must be 13 or older.
  - likes, comments and sharing on manga pages and chapters, Shenanigans pages and issues,
    light novel chapters and What's new posts
  - reading stats for TMVS Studio (page views, finished chapters, shares). Browsers set to
    "Do Not Track" or "Global Privacy Control" are never counted.
  - v19: a notification bell (replies, @mentions, team replies, announcements, new releases, account notices)
    and links straight to a comment: any page + ?comment=123 opens the comments with that one highlighted.
  - v21: MEMBERS ONLY. Until someone is logged in to a finished account, every page shows only the join / log in
    window (see gate() below and the first part of js/prefs.js). account.html and privacy.html stay open.

  Things that can be liked or commented on are called "targets":
    manga/1  manga/1/p/12  shenanigans/2  shenanigans/2/p/3  novel/3  news/v18
*/
(function () {
  'use strict';
  var CFG = window.MEMBERS || {};
  var d = document, root = d.documentElement;
  var ON = !!(CFG.url && CFG.key && window.supabase && window.supabase.createClient);
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SITE_NAME = 'The MetaVerse Sagas';
  var MIN_AGE = CFG.minAge || 13;

  var I = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>'; };
  var ICON = {
    user: I('<circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.3-4 4.4-6 8-6s6.7 2 8 6"/>'),
    heart: I('<path d="M12 20.5s-7.8-4.6-9.3-9.6C1.6 7.2 4 4 7.3 4c2 0 3.5 1.1 4.7 2.8C13.2 5.1 14.7 4 16.7 4 20 4 22.4 7.2 21.3 10.9c-1.5 5-9.3 9.6-9.3 9.6z"/>'),
    chat: I('<path d="M4 5.5h16v10.5H10l-4.5 4v-4H4z"/>'),
    share: I('<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12v8.5h14V12"/>'),
    close: I('<path d="M5 5l14 14M19 5L5 19"/>'),
    google: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#5865F2" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18.2 18.2 0 0 0-5.6 0L8.6 3a19.6 19.6 0 0 0-4.9 1.5C.6 9 0 13.6.3 18.1a19.8 19.8 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 11.9 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.4-5.2-.7-9.8-3.5-13.7zM8.5 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/></svg>',
    mail: I('<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 6.5l8.5 7 8.5-7"/>'),
    link: I('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>'),
    whatsapp: I('<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z"/><path d="M9 8.5c0 3.3 2.2 6 5.6 6.6l1-1.6-2-1-1 1c-1.2-.5-2.1-1.4-2.6-2.6l1-1-1-2z"/>'),
    x: I('<path d="M4 4l16 16M20 4L4 20" />'),
    facebook: I('<path d="M14 21v-7.5h2.6l.4-3H14V8.6c0-.9.3-1.5 1.6-1.5H17V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8.3v3H11V21"/>'),
    telegram: I('<path d="M21 4 2.8 11.1l5.6 1.8L19 6.2l-8.2 8 .1 5.3 3-3.6 4.3 3.2z"/>'),
    flag: I('<path d="M5 21V4M5 4.5h12l-2.5 4 2.5 4H5"/>'),
    studio: I('<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 20.5h8M7.5 13.5v-3M11 13.5V8M14.5 13.5v-2M18 13.5V9.5"/>'),
    logout: I('<path d="M9.5 4.5H5v15h4.5M14 8l4 4-4 4M18 12H9"/>'),
    bell: I('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
    megaphone: I('<path d="M3.5 10v4h3l7 4.5v-13l-7 4.5z"/><path d="M17 9a4 4 0 0 1 0 6M6.5 14l1 5h2.5l-1-4.4"/>'),
    star: I('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>'),
    shield: I('<path d="M12 3.5l7.5 3v5.5c0 4.4-3.2 7.7-7.5 9-4.3-1.3-7.5-4.6-7.5-9V6.5z"/>'),
    check: I('<path d="M4.5 12.5l5 5L19.5 7"/>')
  };

  /* ---------------------------------------------------------------- state */
  var sb = null, state = { ready: false, session: null, user: null, profile: null, recovery: false };
  var listeners = [];
  function on(fn) {
    listeners.push(fn); if (state.ready) { try { fn(state); } catch (e) { console.error(e); } }
    return function () { listeners = listeners.filter(function (g) { return g !== fn; }); };
  }
  function isAccountPage() { return /\/account(\.html)?$/.test(location.pathname); }
  // v21: every page is for members only, except these (where email links land, and the rules people agree to)
  var GATED_PAGE = !/\/(account|privacy|reset-cache)(\.html)?$/.test(location.pathname) && !/^\/studio\//.test(location.pathname);
  // v26.2 GUEST ACCESS (Gensakusha, 2 Jan 2027): visitors without an account can look around the whole website, except:
  //  - reading: the manga, light novel, Shenanigans and GO! GO! readers show a "Members only" card instead of the pages
  //    (the chapter/issue/book lists still open);  - the characters' action views;  - Settings;
  //  - Behind the Scenes and What's new, which stay completely members-only (the join window, as before).
  var LOCKED_PAGE = /\/(behind-the-scenes|updates)(\.html)?$/.test(location.pathname);
  var READER_PAGE = (function () {
    var p = location.pathname, q = location.search;
    if (/\/novel-\d{2,3}(\.html)?$/.test(p)) return 'novel';
    if (/\/read(\.html)?$/.test(p) && /[?&]ch=/.test(q)) return 'manga';
    if (/\/shenanigans(\.html)?$/.test(p) && /[?&]ch=/.test(q)) return 'shenanigans';
    if (/\/gogo(\.html)?$/.test(p) && /[?&]book=/.test(q)) return 'gogo';
    return '';
  })();
  function emit() { listeners.forEach(function (fn) { try { fn(state); } catch (e) { console.error(e); } }); }
  var readyResolve; var readyP = new Promise(function (r) { readyResolve = r; });

  if (ON) {
    try {
      sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    } catch (e) { console.error('members: could not start Supabase', e); ON = false; }
  }
  root.classList.toggle('mv-on', ON);

  function loadProfile() {
    if (!state.user) { state.profile = null; return Promise.resolve(null); }
    return sb.rpc('my_profile').then(function (r) {
      if (r.error) { console.warn('members: my_profile', r.error.message); return null; }
      state.profile = r.data; return r.data;
    });
  }
  var lastUid = null;
  function setSession(session, event) {
    state.session = session || null;
    state.user = session ? session.user : null;
    var uid = state.user ? state.user.id : null;
    var changed = uid !== lastUid; lastUid = uid;
    var p = (changed || event === 'USER_UPDATED' || !state.ready) ? loadProfile() : Promise.resolve(state.profile);
    p.then(function () {
      var first = !state.ready; state.ready = true;
      if (first) readyResolve(state);
      if (uid) closeAuth();                 // signed in (e.g. with Google): the log-in pop-up is no longer needed
      if (changed && !first) Stats.refreshAll();
      emit();
      if ((changed || first) && state.profile && !state.profile.age_ok && !isAccountPage() && !GATED_PAGE) openFinish();
      if (changed && uid && !first && state.profile && state.profile.age_ok) goBackIfWaiting();
    });
  }
  if (ON) {
    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'PASSWORD_RECOVERY') state.recovery = true;
      // Supabase asks for other calls to wait until this callback has returned
      setTimeout(function () { setSession(session, event); }, 0);
    });
  } else {
    state.ready = true; readyResolve(state);
  }

  // After "Continue with Google" or an email link, people come back to account.html; send them on to where they were.
  function rememberReturn() { try { localStorage.setItem('mvsReturn', JSON.stringify({ url: location.pathname + location.search + location.hash, t: Date.now() })); } catch (e) {} }
  function goBackIfWaiting() {
    var r = null; try { r = JSON.parse(localStorage.getItem('mvsReturn') || 'null'); localStorage.removeItem('mvsReturn'); } catch (e) {}
    if (r && r.url && Date.now() - r.t < 3600e3 && isAccountPage() && !/\/account(\.html)?(\?|#|$)/.test(r.url)) location.replace(r.url);
  }

  /* ---------------------------------------------------------------- little helpers */
  function el(html) { var t = d.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function initials(name) { var w = String(name || '?').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); }
  function avatar(a, size) {
    var cls = 'mv-av' + (size ? ' mv-av--' + size : '');
    if (a && a.avatar) return '<img class="' + cls + '" src="' + esc(a.avatar) + '" alt="" referrerpolicy="no-referrer" loading="lazy">';
    return '<span class="' + cls + '" aria-hidden="true">' + esc(initials(a && a.name)) + '</span>';
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 45) return 'just now';
    var m = s / 60; if (m < 60) return Math.round(m) + ' min ago';
    var h = m / 60; if (h < 24) return Math.round(h) + ' h ago';
    var dd = h / 24; if (dd < 7) return Math.round(dd) + (Math.round(dd) === 1 ? ' day ago' : ' days ago');
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: dd > 300 ? 'numeric' : undefined });
  }
  function fullDate(iso) { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function n(x) { x = +x || 0; return x >= 1e6 ? (x / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : x >= 1e4 ? Math.round(x / 1e3) + 'K' : x >= 1e3 ? (x / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(x); }
  // comment text: plain text, line breaks, and ||spoilers|| that are blurred until tapped
  function fmt(body) {
    return esc(body).replace(/\|\|([\s\S]+?)\|\|/g, '<button type="button" class="mv-spoiler" aria-label="Spoiler: tap to show">$1</button>').replace(/\n/g, '<br>');
  }
  d.addEventListener('click', function (e) { var s = e.target.closest && e.target.closest('.mv-spoiler'); if (s) { s.classList.add('is-shown'); s.removeAttribute('aria-label'); } });

  var ERR = {
    not_signed_in: 'Please log in first.',
    not_allowed: 'Your account can’t do that right now.',
    bad_length: 'Comments can be up to 1,000 characters.',
    slow_down: 'You’re commenting very fast. Please wait a minute.',
    parent_gone: 'That comment was removed, so you can’t reply to it.',
    bad_target: 'Something went wrong. Please reload the page.',
    username_taken: 'That username is taken. Try another one.',
    bad_username: 'Usernames are 3 to 20 characters: lowercase letters, numbers and _.',
    bad_name: 'Your name can be 1 to 40 characters.',
    bio_too_long: 'Your bio can be up to 280 characters.',
    bad_date: 'Please enter your real date of birth.',
    must_accept: 'Please tick the box to agree to the community rules.',
    not_found: 'That comment isn’t there any more.',
    underage: 'Sorry, you need to be ' + MIN_AGE + ' or older to be a member. Your account has been removed.'
  };
  function authError(e) {
    var m = (e && (e.message || e.error_description || e)) + '';
    if (/invalid login credentials/i.test(m)) return 'That email and password don’t match. Try again, or use “Forgot password?”.';
    if (/email not confirmed/i.test(m)) return 'Please confirm your email first: open the link we sent you.';
    if (/already registered|already been registered|user already exists/i.test(m)) return 'There’s already an account with that email. Log in instead.';
    if (/password should be|password is too short|weak password/i.test(m)) return 'Please use a stronger password: at least 8 characters.';
    if (/database error saving new user/i.test(m)) return 'We couldn’t create your account. Members must be ' + MIN_AGE + ' or older.';
    if (/rate limit|only request this after|too many/i.test(m)) return 'Too many tries. Please wait a few minutes and try again.';
    if (/provider is not enabled|unsupported provider/i.test(m)) return 'That way of logging in isn’t switched on yet. Please use email.';
    if (/signups not allowed|signup is disabled/i.test(m)) return 'New sign-ups are paused right now. Please try again later.';
    if (/failed to fetch|network/i.test(m)) return 'You seem to be offline. Check your connection and try again.';
    return m || 'Something went wrong. Please try again.';
  }

  /* ---------------------------------------------------------------- toast */
  var toastEl;
  function toast(msg, ms) {
    if (!toastEl) { toastEl = el('<div class="mv-toast" role="status" aria-live="polite" hidden></div>'); d.body.appendChild(toastEl); }
    toastEl.innerHTML = msg; toastEl.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.hidden = true; }, ms || 4000);
  }

  /* ---------------------------------------------------------------- reading stats */
  function dnt() { return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true; }
  function visitor() {
    try {
      var v = localStorage.getItem('mvsVisitor');
      if (!v || !/^[0-9a-f-]{36}$/.test(v)) {
        v = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
        localStorage.setItem('mvsVisitor', v);
      }
      return v;
    } catch (e) { return null; }
  }
  function device() {
    var touch = matchMedia('(pointer: coarse)').matches, w = Math.min(screen.width, screen.height);
    return touch ? (w < 600 ? 'phone' : 'tablet') : 'desktop';
  }
  function referrer() {
    try { var r = d.referrer && new URL(d.referrer); return r && r.host !== location.host ? r.host : null; } catch (e) { return null; }
  }
  function track(kind, target, channel) {
    if (!ON || dnt() || root.classList.contains('mv-gated')) return;   // v21: pages behind the join window aren't counted
    var tz = null; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    var path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
    sb.rpc('track', { p_kind: kind, p_path: path, p_target: target || null, p_visitor: visitor(),
      p_referrer: kind === 'view' ? referrer() : null, p_device: device(), p_tz: tz, p_channel: channel || null })
      .then(function () {}, function () {});
  }
  var finished = {};
  function trackFinish(target) { if (target && !finished[target]) { finished[target] = 1; track('finish', target); } }

  /* ---------------------------------------------------------------- likes and comment counts */
  var Stats = (function () {
    var map = {}, pending = {}, subs = {}, timer = null;
    function set(t, v) { map[t] = v; (subs[t] || []).forEach(function (f) { f(v); }); }
    function flush() {
      var all = Object.keys(pending); pending = {};
      for (var i = 0; i < all.length; i += 300) (function (ts) {
        sb.rpc('engage_stats', { p_targets: ts }).then(function (r) {
          var got = {};
          (r.data || []).forEach(function (x) { got[x.target] = 1; set(x.target, { likes: +x.likes, comments: +x.comments, liked: !!x.liked }); });
          ts.forEach(function (t) { if (!got[t] && !map[t]) set(t, { likes: 0, comments: 0, liked: false }); });
        });
      })(all.slice(i, i + 300));
    }
    function want(t) { if (!ON) return; pending[t] = 1; clearTimeout(timer); timer = setTimeout(flush, 40); }
    return {
      get: function (t) { return map[t]; },
      set: set,
      want: want,
      sub: function (t, f) {
        (subs[t] = subs[t] || []).push(f);
        if (map[t]) f(map[t]); else want(t);
        return function () { subs[t] = (subs[t] || []).filter(function (g) { return g !== f; }); };
      },
      bump: function (t, k, by) { var v = map[t] || { likes: 0, comments: 0, liked: false }; var c = {}; for (var x in v) c[x] = v[x]; c[k] = Math.max(0, (c[k] || 0) + by); set(t, c); },
      refreshAll: function () { Object.keys(map).forEach(want); }
    };
  })();

  /* ---------------------------------------------------------------- "you need to be a member for that" */
  function requireMember(why) {
    if (!ON) { toast('Member accounts are coming soon!'); return Promise.resolve(false); }
    return readyP.then(function () {
      if (!state.user) { openAuth('join', why); return false; }
      if (!state.profile) { toast('Loading your account… try again in a moment.'); return false; }
      if (!state.profile.age_ok) { openFinish(); return false; }
      if (state.profile.banned) {
        toast(state.profile.banned_until ? 'Your account can’t like or comment until ' + new Date(state.profile.banned_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + '.' : 'Your account can’t like or comment any more.', 6000);
        return false;
      }
      return true;
    });
  }

  /* ---------------------------------------------------------------- dialogs */
  function dialog(cls, label) {
    var dl = el('<dialog class="mv-dialog ' + cls + '" aria-label="' + esc(label) + '"></dialog>');
    d.body.appendChild(dl);
    dl.addEventListener('click', function (e) { if (e.target === dl) dl.close(); });
    dl.addEventListener('close', function () { root.classList.remove('mv-modal-open'); });
    return dl;
  }
  function show(dl) { root.classList.add('mv-modal-open'); if (dl.showModal) { if (!dl.open) dl.showModal(); } else dl.setAttribute('open', ''); }

  /* ---------------------------------------------------------------- log in / join */
  function dobFields(id) {
    var y = new Date().getFullYear(), months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var opt = function (v, t) { return '<option value="' + v + '">' + t + '</option>'; };
    var days = '', mo = '', yrs = '';
    for (var i = 1; i <= 31; i++) days += opt(i, i);
    months.forEach(function (m, k) { mo += opt(k + 1, m); });
    for (var j = y; j >= y - 100; j--) yrs += opt(j, j);
    return '<fieldset class="mv-dob" id="' + id + '"><legend>Date of birth <small>(only used to check you’re ' + MIN_AGE + '+, never shown or kept)</small></legend>' +
      '<select name="dob_d" aria-label="Day" required><option value="">Day</option>' + days + '</select>' +
      '<select name="dob_m" aria-label="Month" required><option value="">Month</option>' + mo + '</select>' +
      '<select name="dob_y" aria-label="Year" required><option value="">Year</option>' + yrs + '</select></fieldset>';
  }
  function readDob(form) {
    var dd = +form.dob_d.value, mm = +form.dob_m.value, yy = +form.dob_y.value;
    if (!dd || !mm || !yy) return null;
    var dt = new Date(Date.UTC(yy, mm - 1, dd));
    if (dt.getUTCMonth() !== mm - 1) return null;          // 31 February and friends
    return dt;
  }
  function ageOf(dt) {
    var now = new Date(), a = now.getFullYear() - dt.getUTCFullYear();
    if (now.getMonth() < dt.getUTCMonth() || (now.getMonth() === dt.getUTCMonth() && now.getDate() < dt.getUTCDate())) a--;
    return a;
  }
  function iso(dt) { return dt.toISOString().slice(0, 10); }
  var RULES = '<a href="privacy.html#rules" target="_blank" rel="noopener">community rules</a> and <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a>';
  function providers() { var p = CFG.providers || {}; return { google: p.google !== false, discord: p.discord !== false }; }

  // The log in / join form. Used in the pop-up and on account.html.
  function authForm(tab, why, joinFirst) {
    var pv = providers();
    var social = (pv.google ? '<button type="button" class="mv-social" data-oauth="google">' + ICON.google + '<span>Continue with Google</span></button>' : '') +
                 (pv.discord ? '<button type="button" class="mv-social" data-oauth="discord">' + ICON.discord + '<span>Continue with Discord</span></button>' : '');
    var box = el(
      '<div class="mv-auth">' +
      '<div class="mv-tabs" role="tablist">' +
        '<button type="button" role="tab" data-tab="join">Join free</button>' +
        '<button type="button" role="tab" data-tab="login">Log in</button></div>' +
      (why ? '<p class="mv-why">' + esc(why) + '</p>' : '') +
      '<div class="mv-socials">' + social + '</div>' +
      (social ? '<p class="mv-or"><span>or with email</span></p>' : '') +
      // JOIN
      '<form class="mv-form" data-pane="join" novalidate>' +
        '<label>Your name <small>(shown with your comments)</small><input name="display" autocomplete="nickname" maxlength="40" required></label>' +
        '<label>Email<input name="email" type="email" autocomplete="email" required></label>' +
        '<label>Password <small>(at least 8 characters)</small><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>' +
        dobFields('mv-dob-join') +
        '<label class="mv-check"><input type="checkbox" name="accept" required><span>I’m ' + MIN_AGE + ' or older and I agree to the ' + RULES + '.</span></label>' +
        '<p class="mv-msg" role="alert"></p>' +
        '<button class="btn btn-primary mv-submit" type="submit">Create my free account</button>' +
        (social ? '<p class="mv-fine">Joining with ' + (pv.google && pv.discord ? 'Google or Discord' : pv.google ? 'Google' : 'Discord') + '? You’ll confirm your age on the next screen.</p>' : '') +
      '</form>' +
      // LOG IN
      '<form class="mv-form" data-pane="login" novalidate>' +
        '<label>Email<input name="email" type="email" autocomplete="email" required></label>' +
        '<label>Password<input name="password" type="password" autocomplete="current-password"></label>' +
        '<p class="mv-msg" role="alert"></p>' +
        '<button class="btn btn-primary mv-submit" type="submit">Log in</button>' +
        '<div class="mv-alt"><button type="button" class="mv-linkbtn" data-magic>Email me a sign-in link instead</button>' +
        '<button type="button" class="mv-linkbtn" data-forgot>Forgot password?</button></div>' +
      '</form>' +
      '<div class="mv-sent" hidden></div>' +
      '</div>');
    if (joinFirst) {
      box.classList.add('mv-joinfirst');
      $('[data-pane="join"]', box).appendChild(el('<p class="mv-switch"><button type="button" class="mv-linkbtn" data-switch="login">Already a member? Log in</button></p>'));
      $('[data-pane="login"]', box).appendChild(el('<p class="mv-switch"><button type="button" class="mv-linkbtn" data-switch="join">New here? Join free</button></p>'));
    }
    var tabs = $$('[data-tab]', box), panes = $$('[data-pane]', box);
    function setTab(t) {
      tabs.forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
      panes.forEach(function (p) { p.hidden = p.dataset.pane !== t; });
      $('.mv-sent', box).hidden = true; $('.mv-socials', box).hidden = false; var or = $('.mv-or', box); if (or) or.hidden = false;
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
    $$('[data-switch]', box).forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.switch); }); });
    setTab(tab === 'login' ? 'login' : 'join');
    function msg(form, t) { $('.mv-msg', form).textContent = t || ''; }
    function busy(form, on) { $$('button, input, select', form).forEach(function (x) { x.disabled = on; }); }
    function sent(html) {
      panes.forEach(function (p) { p.hidden = true; }); $('.mv-socials', box).hidden = true; var or = $('.mv-or', box); if (or) or.hidden = true;
      var s = $('.mv-sent', box); s.innerHTML = html; s.hidden = false;
    }
    var redirect = location.origin + '/account.html';

    $$('[data-oauth]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        rememberReturn();
        sb.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: redirect } }).then(function (r) {
          if (r.error) toast(esc(authError(r.error)), 6000);
        });
      });
    });

    var join = $('[data-pane="join"]', box);
    join.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = join, name = f.display.value.trim(), email = f.email.value.trim(), pw = f.password.value, dob = readDob(f);
      if (!name) return msg(f, 'Please type the name you’d like to use.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg(f, 'Please type a valid email address.');
      if (pw.length < 8) return msg(f, 'Your password needs at least 8 characters.');
      if (!dob) return msg(f, 'Please choose your date of birth.');
      if (ageOf(dob) < MIN_AGE) return msg(f, 'Sorry, you need to be ' + MIN_AGE + ' or older to join ' + SITE_NAME + '.');
      if (!f.accept.checked) return msg(f, 'Please tick the box to agree to the community rules.');
      msg(f, ''); busy(f, true);
      rememberReturn();
      sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: redirect, data: { display_name: name, birthdate: iso(dob), accepted_rules: true } } })
        .then(function (r) {
          busy(f, false);
          if (r.error) return msg(f, authError(r.error));
          if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) return msg(f, authError('already registered'));
          if (r.data && r.data.session) { closeAuth(); toast('Welcome to ' + SITE_NAME + ', ' + esc(name) + '!'); return; }
          sent('<h3>Check your email</h3><p>We sent a link to <strong>' + esc(email) + '</strong>. Open it to finish joining. (It might be in Spam or Promotions.)</p>');
        });
    });

    var login = $('[data-pane="login"]', box);
    login.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = login, email = f.email.value.trim(), pw = f.password.value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg(f, 'Please type your email address.');
      if (!pw) return msg(f, 'Please type your password, or get a sign-in link by email.');
      msg(f, ''); busy(f, true);
      sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        busy(f, false);
        if (r.error) return msg(f, authError(r.error));
        closeAuth(); toast('Welcome back!');
      });
    });
    $('[data-magic]', login).addEventListener('click', function () {
      var f = login, email = f.email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { msg(f, 'Type your email address first, then tap this again.'); f.email.focus(); return; }
      busy(f, true); rememberReturn();
      sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: redirect } }).then(function (r) {
        busy(f, false);
        if (r.error) return msg(f, authError(r.error));
        sent('<h3>Check your email</h3><p>We sent a sign-in link to <strong>' + esc(email) + '</strong>. Open it on this device to log in.</p>');
      });
    });
    $('[data-forgot]', login).addEventListener('click', function () {
      var f = login, email = f.email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { msg(f, 'Type your email address first, then tap “Forgot password?” again.'); f.email.focus(); return; }
      busy(f, true);
      sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/account.html?reset=1' }).then(function (r) {
        busy(f, false);
        if (r.error) return msg(f, authError(r.error));
        sent('<h3>Check your email</h3><p>If there’s an account for <strong>' + esc(email) + '</strong>, we’ve sent a link to choose a new password.</p>');
      });
    });
    return box;
  }

  var authDlg = null;
  function openAuth(tab, why, joinFirst) {
    if (!ON) { toast('Member accounts are coming soon!'); return; }
    if (!authDlg) authDlg = dialog('mv-auth-dlg', 'Log in or join');
    authDlg.innerHTML = '<div class="mv-dlg-head"><h2>' + SITE_NAME + '</h2><button type="button" class="icon-btn" data-close aria-label="Close">' + ICON.close + '</button></div>';
    authDlg.appendChild(authForm(tab, why, joinFirst));
    $('[data-close]', authDlg).addEventListener('click', function () { authDlg.close(); });
    show(authDlg);
  }
  function closeAuth() { if (authDlg && authDlg.open) authDlg.close(); }

  // First visit after Google / Discord / an email link: choose a name, confirm 13+, accept the rules.
  function finishForm(onDone) {
    var p = state.profile || {};
    var f = el('<form class="mv-form mv-finish" novalidate>' +
      '<h3>Finish joining</h3><p>Just a couple of things before you can like and comment.</p>' +
      '<label>Your name <small>(shown with your comments)</small><input name="display" maxlength="40" required value="' + esc(p.display_name || '') + '"></label>' +
      '<label>Username <small>(letters, numbers and _)</small><span class="mv-at"><span>@</span><input name="username" maxlength="20" required value="' + esc(p.username || '') + '" autocapitalize="off" spellcheck="false"></span></label>' +
      dobFields('mv-dob-finish') +
      '<label class="mv-check"><input type="checkbox" name="accept" required><span>I’m ' + MIN_AGE + ' or older and I agree to the ' + RULES + '.</span></label>' +
      '<p class="mv-msg" role="alert"></p>' +
      '<div class="mv-row"><button class="btn btn-primary" type="submit">Done</button><button class="btn" type="button" data-signout>Log out</button></div>' +
      '</form>');
    var msg = function (t) { $('.mv-msg', f).textContent = t || ''; };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var dob = readDob(f), name = f.display.value.trim(), un = f.username.value.trim().toLowerCase();
      if (!name) return msg('Please type the name you’d like to use.');
      if (!/^[a-z0-9_]{3,20}$/.test(un)) return msg(ERR.bad_username);
      if (!dob) return msg('Please choose your date of birth.');
      if (!f.accept.checked) return msg(ERR.must_accept);
      msg('');
      sb.rpc('complete_profile', { p_display_name: name, p_birth_date: iso(dob), p_accept: true, p_username: un }).then(function (r) {
        var res = r.data || {};
        if (r.error) return msg(r.error.message);
        if (!res.ok) {
          if (res.error === 'underage') { sb.auth.signOut(); if (onDone) onDone(false); toast(ERR.underage, 8000); return; }
          return msg(ERR[res.error] || res.error);
        }
        state.profile = res.profile; emit();
        if (onDone) onDone(true);
        toast('You’re an official member of ' + SITE_NAME + '. Welcome, ' + esc(name) + '!', 5000);
        goBackIfWaiting();
      });
    });
    $('[data-signout]', f).addEventListener('click', function () { signOut(); if (onDone) onDone(false); });
    return f;
  }
  var finishDlg = null;
  function openFinish() {
    if (!ON || !state.profile || state.profile.age_ok) return;
    if (!finishDlg) finishDlg = dialog('mv-finish-dlg', 'Finish joining');
    finishDlg.innerHTML = '<div class="mv-dlg-head"><h2>Welcome!</h2><button type="button" class="icon-btn" data-close aria-label="Close">' + ICON.close + '</button></div>';
    finishDlg.appendChild(finishForm(function () { finishDlg.close(); }));
    $('[data-close]', finishDlg).addEventListener('click', function () { finishDlg.close(); });
    show(finishDlg);
  }

  function signOut() {
    if (!sb) return;
    var stop = window.TMVSPush ? window.TMVSPush.disable(sb).catch(function () {}) : Promise.resolve();
    return stop.then(function () { return sb.auth.signOut(); }).then(function () { toast('You’re logged out.'); });
  }

  function inStudioPage() { return /\/studio\//.test(location.pathname); }
  /* ---------------------------------------------------------------- header button and menu */
  function headerUI() {
    var tools = $('.site-header .header-tools');
    if (!tools || !ON) return;
    // v26.1 (Gensakusha, 2 Jan 2027): the account button is an "Account" item in the side menu, under "The Site"
    // (the Studio pages, which have no such menu, keep the round header button).
    var nav = $('#site-nav'), btn, opener = null;
    if (nav && !inStudioPage()) {
      btn = el('<a href="account.html" class="nav-account" role="button" aria-haspopup="menu" aria-expanded="false">' +
        '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.3-4 4.4-6 8-6s6.7 2 8 6"/></svg><span>Account</span></a>');
      var kids = Array.prototype.slice.call(nav.children), at = null, inSite = false;
      kids.forEach(function (k) {
        if (k.classList.contains('nav-group')) inSite = /the site/i.test(k.textContent);
        else if (inSite && k.tagName === 'A') at = k;
      });
      if (at) at.parentNode.insertBefore(btn, at.nextSibling); else nav.appendChild(btn);
    } else {
      btn = el('<button type="button" class="icon-btn account-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Log in or join">' + ICON.user + '</button>');
      tools.insertBefore(btn, tools.firstChild);
    }
    Notif.mount(tools, btn.classList.contains('account-btn') ? btn : null);
    var menu = el('<div class="mv-menu" role="menu" hidden></div>');
    d.body.appendChild(menu);
    function place() {
      var r = (opener || btn).getBoundingClientRect();
      if ((opener || btn).classList.contains('account-btn')) { menu.style.top = (r.bottom + 8) + 'px'; menu.style.right = Math.max(8, innerWidth - r.right) + 'px'; menu.style.left = 'auto'; return; }
      // next to the menu item: to its right on a computer, under it when there's no room (the phone menu)
      var w = menu.offsetWidth || 260;
      if (r.right + 12 + w < innerWidth) { menu.style.left = (r.right + 12) + 'px'; menu.style.top = Math.max(8, Math.min(r.top, innerHeight - menu.offsetHeight - 8)) + 'px'; }
      else { menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; menu.style.top = Math.max(8, r.top - menu.offsetHeight - 8) + 'px'; }
      menu.style.right = 'auto';
    }
    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (opener) opener.setAttribute('aria-expanded', 'false'); }
    function toggle(from) {
      if (!state.user) { openAuth('join', null, true); return; }
      if (!menu.hidden) return close();
      opener = from || null;
      menu.hidden = false; place(); (from || btn).setAttribute('aria-expanded', 'true');
      var first = $('a, button', menu); if (first) first.focus({ preventScroll: true });
    }
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(null); });
    // the phone version's slide-out menu has its own Account item; it opens the same menu through this
    window.MVSAccount = { toggle: function (from) { toggle(from); } };
    d.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
    addEventListener('resize', close);
    // phone menu (drawer): a Log in / My account button next to Settings
    var foot = $('#site-nav .drawer-foot');
    var dBtn = foot ? el('<button type="button" class="btn drawer-account"></button>') : null;
    if (dBtn) { foot.insertBefore(dBtn, foot.firstChild); dBtn.addEventListener('click', function () { if (state.user) location.href = 'account.html'; else { var mb = $('.menu-btn'); if (mb) mb.click(); openAuth('join'); } }); }

    on(function (s) {
      var p = s.profile;
      if (s.user) {
        var a = { name: p ? p.display_name : (s.user.email || '?'), avatar: p && p.avatar_url };
        if (btn.classList.contains('account-btn')) btn.innerHTML = avatar(a, 'sm');
        btn.classList.add('is-in');
        btn.setAttribute('aria-label', 'Account' + (p ? ': ' + p.display_name : ''));
        menu.innerHTML =
          '<div class="mv-menu-head">' + avatar(a) + '<div><strong>' + esc(a.name) + '</strong>' + (p ? '<small>@' + esc(p.username) + '</small>' : '') +
          (p && p.age_ok ? '<span class="mv-badge">Official member</span>' : '') + '</div></div>' +
          '<a role="menuitem" href="account.html">' + ICON.user + '<span>My account</span></a>' +
          '<button role="menuitem" type="button" data-notifs>' + ICON.bell + '<span>Notifications</span></button>' +
          (p && p.staff ? '<a role="menuitem" href="studio/">' + ICON.studio + '<span>TMVS Studio</span></a>' : '') +
          '<button role="menuitem" type="button" data-out>' + ICON.logout + '<span>Log out</span></button>';
        $('[data-out]', menu).addEventListener('click', function () { close(); signOut(); });
        $('[data-notifs]', menu).addEventListener('click', function (e) { e.stopPropagation(); close(); Notif.open(); });
        if (dBtn) dBtn.textContent = 'My account';
      } else {
        if (btn.classList.contains('account-btn')) btn.innerHTML = ICON.user;
        btn.classList.remove('is-in'); btn.setAttribute('aria-label', 'Account: log in or join'); close();
        if (dBtn) dBtn.textContent = 'Log in or join';
      }
    });
  }

  /* ---------------------------------------------------------------- notifications (the bell) */
  var Notif = (function () {
    var btn, panel, listEl, moreBtn, count = 0, items = [], more = false, timer = null, loadedOnce = false, lastTop = null;
    var baseTitle = d.title.replace(/^\(\d+\+?\)\s*/, '');
    var inStudio = /\/studio\//.test(location.pathname);
    var root0 = inStudio ? '../' : '';
    // the cast hands out the news: a face for each kind of notice
    var FACE = { welcome: 'rin', release: 'rin', announcement: 'kurosaki', comment_hidden: 'kigiraya', comment_removed: 'kigiraya', comment_restored: 'kigiraya',
                 ban: 'kigiraya', unban: 'kigiraya', role: 'eira', report: 'kigiraya' };
    var KIND = { reply: 'Reply', team_reply: 'The team replied', mention: 'Mention', announcement: 'Announcement', release: 'New release', welcome: 'Welcome',
                 comment_hidden: 'From the team', comment_removed: 'From the team', comment_restored: 'From the team', ban: 'Your account', unban: 'Your account', role: 'Your account', report: 'For the team' };

    function href(n) {
      var u = n.url || '';
      if (!u) return '';
      if (/^https:\/\//.test(u)) return u;
      if (!/^[A-Za-z0-9][A-Za-z0-9._~\/?=&#%+-]*$/.test(u)) return '';     // only links to pages of this website
      if (n.comment_id && (n.kind === 'reply' || n.kind === 'team_reply' || n.kind === 'mention' || n.kind === 'comment_hidden' || n.kind === 'comment_restored')) {
        var hashAt = u.indexOf('#'), hash = hashAt >= 0 ? u.slice(hashAt) : ''; if (hashAt >= 0) u = u.slice(0, hashAt);
        u += (u.indexOf('?') >= 0 ? '&' : '?') + 'comment=' + n.comment_id + hash;
      }
      return root0 + u;
    }
    function plain(t) { return String(t || '').replace(/\|\|([\s\S]+?)\|\|/g, '▒▒▒'); }   // spoilers stay hidden in the preview
    function pic(n) {
      if (n.image && n.src === 'b') {
        var im = /^https:\/\//.test(n.image) ? n.image : root0 + n.image.replace(/^\//, '');
        return '<img class="mv-n-pic" src="' + esc(im) + '" alt="" loading="lazy">';
      }
      if (FACE[n.kind]) {
        return '<img class="mv-av mv-n-face" src="' + root0 + 'img/face-' + FACE[n.kind] + '.webp" alt="" loading="lazy">';
      }
      return avatar(n.actor || { name: '?' });
    }
    function row(n, i) {
      var link = href(n);
      var tag = link ? 'a' : 'div';
      return '<li class="mv-n' + (n.read ? '' : ' is-unread') + ' mv-n--' + esc(n.kind) + '">' +
        '<' + tag + ' class="mv-n-link" data-i="' + i + '"' + (link ? ' href="' + esc(link) + '"' : ' tabindex="0" role="button"') + '>' +
        pic(n) +
        '<span class="mv-n-text"><span class="mv-n-kind">' + esc(KIND[n.kind] || 'Notice') + (n.actor && (n.kind === 'team_reply' || n.src === 'b') ? ' · ' + esc(n.actor.name) : '') + '</span>' +
        '<strong>' + esc(n.title) + '</strong>' +
        (n.body ? '<span class="mv-n-body">' + esc(plain(n.body)).slice(0, 400) + '</span>' : '') +
        '<time datetime="' + esc(n.created_at) + '" title="' + esc(fullDate(n.created_at)) + '">' + ago(n.created_at) + '</time></span>' +
        (n.read ? '' : '<span class="mv-n-dot" aria-label="Unread"></span>') +
        '</' + tag + '></li>';
    }
    function setCount(c) {
      var was = count; count = Math.max(0, +c || 0);
      if (!btn) return;
      var b = $('.mv-bell-n', btn);
      b.textContent = count > 99 ? '99+' : String(count); b.hidden = !count;
      btn.setAttribute('aria-label', count ? 'Notifications: ' + count + ' unread' : 'Notifications');
      d.title = (count ? '(' + (count > 99 ? '99+' : count) + ') ' : '') + baseTitle;
      if (count > was && loadedOnce && panel.hidden) {
        btn.classList.remove('mv-ring'); void btn.offsetWidth; btn.classList.add('mv-ring');
        sb.rpc('my_notifications', { p_before: null, p_limit: 1 }).then(function (r) {
          var n = r.data && r.data.items && r.data.items[0];
          if (n && !n.read && n.created_at !== lastTop) { lastTop = n.created_at; toast('🔔 ' + esc(n.title), 5000); }
        });
      }
      loadedOnce = true;
    }
    var off = false, lastPushUser = null;
    function poll() {
      if (off || !state.user || d.hidden) return;
      sb.rpc('notif_unread_count').then(function (r) {
        if (!r.error) { setCount(r.data); return; }
        // the database hasn't had the v19 update yet: keep the bell out of the way until it has
        if (/function|schema cache|not find/i.test(r.error.message || '')) { off = true; btn.hidden = true; clearInterval(timer); }
      });
    }
    function render() {
      if (!items.length) {
        listEl.innerHTML = '<li class="mv-n-empty"><img class="mv-av" src="' + root0 + 'img/face-rin.webp" alt=""><p><strong>Nothing yet!</strong> Replies to your comments, new chapters and news from the team will show up here.</p></li>';
      } else listEl.innerHTML = items.map(row).join('');
      moreBtn.hidden = !more;
      $('[data-allread]', panel).disabled = !count;
    }
    function load(next) {
      var before = next && items.length ? items[items.length - 1].created_at : null;
      if (!next) { listEl.innerHTML = '<li class="mv-n-empty"><p>Loading…</p></li>'; }
      return sb.rpc('my_notifications', { p_before: before, p_limit: 15 }).then(function (r) {
        if (r.error) { listEl.innerHTML = '<li class="mv-n-empty"><p>Notifications couldn’t load. Please try again.</p></li>'; return; }
        var x = r.data || { items: [] };
        items = next ? items.concat(x.items || []) : (x.items || []);
        more = !!x.more; setCount(x.unread); render();
        if (items[0]) lastTop = items[0].created_at;
      });
    }
    function markRead(n) {
      if (n.read) return Promise.resolve();
      n.read = true;
      var args = n.src === 'b' ? { p_ids: null, p_broadcasts: [n.id] } : { p_ids: [n.id], p_broadcasts: null };
      return sb.rpc('mark_notifications_read', args).then(function (r) { if (r.data) setCount(r.data.unread); }, function () {});
    }
    function place() {
      var r = btn.getBoundingClientRect();
      panel.style.top = (r.bottom + 8) + 'px';
      panel.style.right = Math.max(8, innerWidth - r.right - 40) + 'px';
    }
    function open() {
      // v26.1: a new What's new post (the dot on the bell) is listed at the top of the panel until it's been read
      var nw = $('.mv-n-news', panel), u = window.SITE && SITE.latest;
      if (nw) nw.hidden = !(btn.classList.contains('has-new') && u);
      if (nw && u) $('span', nw).textContent = u.text || 'There’s a new post on What’s new.';
      place(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); load(false); pushRow();
    }
    // v20: pop-up notifications (js/push.js)
    function pushRow() {
      var box = $('.mv-n-push', panel), P = window.TMVSPush;
      if (!P) { box.hidden = true; return; }
      P.state().then(function (st) {
        if (st === 'unsupported') { box.hidden = true; return; }
        box.hidden = false;
        box.innerHTML = st === 'on' ? '<span>🔔 Pop-ups are <b>on</b> in this browser.</span><button type="button" class="mv-linkbtn" data-push="off">Turn off</button>' :
          st === 'denied' ? '<span>🔕 Pop-ups are blocked in this browser’s settings.</span>' :
          st === 'ios-home' ? '<span>📱 Want pop-ups? Add this site to your Home Screen first (Share › Add to Home Screen).</span>' :
          '<span>Get a pop-up even when the website is closed.</span><button type="button" class="btn btn-primary mv-n-pushbtn" data-push="on">Turn on pop-ups</button>';
      });
    }
    function setPush(on) {
      var P = window.TMVSPush; if (!P) return;
      (on ? P.enable(sb) : P.disable(sb)).then(function (st) {
        toast(st === 'on' ? '🔔 Pop-ups are on. You’ll get one for replies, mentions and new releases.' : 'Pop-ups are off in this browser.');
        pushRow();
      }, function (e) { toast(esc(P.message(e.message)), 8000); pushRow(); });
    }
    function close() { if (!panel || panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }

    function mount(tools, before) {
      // v26.1 (Gensakusha, 2 Jan 2027): the website's own top-right bell shows the notifications (it used to open
      // What's new). It is hidden for visitors who aren't logged in. Its dot still marks a new What's new post;
      // the number of unread notifications shows on it instead when there are any.
      var top = !inStudio && $('.topbar .tb-new');
      if (top) {
        btn = top;
        btn.removeAttribute('href'); btn.setAttribute('role', 'button'); btn.tabIndex = 0;
        btn.classList.add('mv-bell'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Notifications'); btn.removeAttribute('title'); btn.hidden = true;
        btn.insertAdjacentHTML('beforeend', '<span class="mv-bell-n" hidden>0</span>');
        btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); } });
      } else {
        btn = el('<button type="button" class="icon-btn mv-bell" aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications" hidden>' + ICON.bell + '<span class="mv-bell-n" hidden>0</span></button>');
        tools.insertBefore(btn, before || tools.firstChild);
      }
      panel = el('<section class="mv-notif" role="dialog" aria-label="Notifications" hidden>' +
        '<header class="mv-notif-head"><h2>Notifications</h2><div>' +
        '<button type="button" class="mv-linkbtn" data-allread>Mark all as read</button>' +
        '<a class="mv-notif-gear" href="' + root0 + 'account.html#notifications" aria-label="Notification settings" title="Notification settings">' + ICON.gear + '</a></div></header>' +
        '<a class="mv-n-news" href="' + root0 + 'updates.html" hidden><strong>New on What’s new</strong><span></span></a>' +
        '<div class="mv-n-push" hidden></div>' +
        '<ul class="mv-n-list"></ul><button type="button" class="btn mv-n-more" hidden>Show older</button></section>');
      d.body.appendChild(panel);
      listEl = $('.mv-n-list', panel); moreBtn = $('.mv-n-more', panel);
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (panel.hidden) open(); else close(); });
      d.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
      addEventListener('resize', function () { if (!panel.hidden) place(); });
      moreBtn.addEventListener('click', function () { load(true); });
      panel.addEventListener('click', function (e) { var b = e.target.closest('[data-push]'); if (b) { e.stopPropagation(); setPush(b.dataset.push === 'on'); } });
      $('[data-allread]', panel).addEventListener('click', function () {
        sb.rpc('mark_notifications_read', { p_ids: null, p_broadcasts: null }).then(function (r) {
          items.forEach(function (n) { n.read = true; }); setCount(r.data ? r.data.unread : 0); render();
        });
      });
      listEl.addEventListener('click', function (e) {
        var a = e.target.closest('.mv-n-link'); if (!a) return;
        var n = items[+a.dataset.i]; if (!n) return;
        var go = a.getAttribute('href');
        if (go) {
          e.preventDefault();
          var same = new URL(go, location.href); same.hash = '';
          markRead(n).then(function () {
            close();
            // already on that page (e.g. a reply on the page you're reading): open the comment without reloading
            if (/[?&]comment=\d+/.test(go) && same.pathname === location.pathname) { history.pushState(null, '', go); commentLink(); }
            else location.href = go;
          });
        } else { markRead(n).then(render); }
      });
      listEl.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div.mv-n-link')) { e.preventDefault(); e.target.click(); } });
      on(function (s) {
        btn.hidden = !s.user || off;
        clearInterval(timer);
        if (!s.user) { close(); setCount(0); d.title = baseTitle; return; }
        poll(); timer = setInterval(poll, 60000);
        if (window.TMVSPush && s.user.id !== lastPushUser) { lastPushUser = s.user.id; window.TMVSPush.resync(sb); }
      });
      d.addEventListener('visibilitychange', function () { if (!d.hidden) poll(); });
      addEventListener('focus', poll);
    }
    return { mount: mount, open: function () { if (btn && !btn.hidden) open(); }, refresh: poll, setPush: setPush };
  })();

  /* ---------------------------------------------------------------- share */
  var shareDlg = null;
  function share(target, title, url) {
    url = url || location.href;
    var text = title ? title + ' · ' + SITE_NAME : SITE_NAME;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title: text, url: url }).then(function () { track('share', target, 'device'); }, function () {});
      return;
    }
    if (!shareDlg) shareDlg = dialog('mv-share-dlg', 'Share');
    var u = encodeURIComponent(url), t = encodeURIComponent(text);
    var links = [
      ['whatsapp', 'WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url)],
      ['facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
      ['x', 'X', 'https://x.com/intent/post?text=' + t + '&url=' + u],
      ['telegram', 'Telegram', 'https://t.me/share/url?url=' + u + '&text=' + t],
      ['mail', 'Email', 'mailto:?subject=' + t + '&body=' + encodeURIComponent(text + '\n' + url)]
    ];
    shareDlg.innerHTML = '<div class="mv-dlg-head"><h2>Share</h2><button type="button" class="icon-btn" data-close aria-label="Close">' + ICON.close + '</button></div>' +
      '<div class="mv-share"><p class="mv-share-title">' + esc(title || SITE_NAME) + '</p>' +
      '<div class="mv-share-url"><input readonly value="' + esc(url) + '" aria-label="Link"><button type="button" class="btn btn-primary" data-copy>' + ICON.link + '<span>Copy link</span></button></div>' +
      '<div class="mv-share-grid">' + links.map(function (l) {
        return '<a class="mv-share-btn" data-ch="' + l[0] + '" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' + ICON[l[0]] + '<span>' + l[1] + '</span></a>';
      }).join('') + '</div></div>';
    $('[data-close]', shareDlg).addEventListener('click', function () { shareDlg.close(); });
    $('[data-copy]', shareDlg).addEventListener('click', function () {
      var inp = $('input', shareDlg);
      var ok = function () { toast('Link copied. Paste it anywhere to share.'); track('share', target, 'copy'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { inp.select(); });
      else { inp.select(); try { d.execCommand('copy'); ok(); } catch (e) {} }
    });
    $$('[data-ch]', shareDlg).forEach(function (a) { a.addEventListener('click', function () { track('share', target, a.dataset.ch); }); });
    show(shareDlg);
  }

  /* ---------------------------------------------------------------- the like / comment / share bar */
  // o: { size: 'sm' | 'lg', title, url, label (e.g. "p. 12"), onComments: function, likeLabel }
  function bar(target, o) {
    o = o || {};
    var b = el('<div class="mv-bar' + (o.size ? ' mv-bar--' + o.size : '') + '" data-target="' + esc(target) + '">' +
      (o.label ? '<span class="mv-bar-label">' + esc(o.label) + '</span>' : '') +
      '<button type="button" class="mv-act mv-like" aria-pressed="false">' + ICON.heart + '<span class="mv-n">0</span><span class="sr-only"> likes. ' + esc(o.likeLabel || 'Like this') + '</span></button>' +
      (o.onComments ? '<button type="button" class="mv-act mv-cmt">' + ICON.chat + '<span class="mv-n">0</span><span class="sr-only"> comments. Open comments</span></button>' : '') +
      '<button type="button" class="mv-act mv-shr">' + ICON.share + '<span class="mv-lbl">Share</span></button>' +
      '</div>');
    var like = $('.mv-like', b), cmt = $('.mv-cmt', b);
    var un = Stats.sub(target, function (v) {
      $('.mv-n', like).textContent = n(v.likes);
      like.setAttribute('aria-pressed', String(!!v.liked)); like.classList.toggle('is-on', !!v.liked);
      if (cmt) $('.mv-n', cmt).textContent = n(v.comments);
    });
    var busy = false;
    like.addEventListener('click', function () {
      if (busy) return;
      requireMember('Join free (or log in) to like your favourite pages and chapters.').then(function (ok) {
        if (!ok) return;
        var v = Stats.get(target) || { likes: 0, comments: 0, liked: false };
        busy = true;
        Stats.set(target, { likes: Math.max(0, v.likes + (v.liked ? -1 : 1)), comments: v.comments, liked: !v.liked });   // show it straight away
        if (!v.liked) { like.classList.remove('mv-pop'); void like.offsetWidth; like.classList.add('mv-pop'); }
        sb.rpc('toggle_like', { p_target: target }).then(function (r) {
          busy = false;
          var res = r.data || {};
          if (r.error || !res.ok) { Stats.set(target, v); toast(esc(ERR[res.error] || (r.error && r.error.message) || 'Couldn’t save that like.')); return; }
          var cur = Stats.get(target) || v;
          Stats.set(target, { likes: res.likes, comments: cur.comments, liked: res.liked });
        });
      });
    });
    if (cmt) cmt.addEventListener('click', o.onComments);
    $('.mv-shr', b).addEventListener('click', function () { share(target, o.title, o.url); });
    b.destroy = un;
    return b;
  }

  /* ---------------------------------------------------------------- comments */
  function thread(target, o) {
    o = o || {};
    var sec = el('<section class="mv-thread" aria-label="Comments">' +
      '<div class="mv-thread-head"><h3>' + esc(o.heading || 'Comments') + ' <span class="mv-count"></span></h3>' +
      '<p class="mv-hint">Mark spoilers like this: ||Rin wins||</p></div>' +
      '<div class="mv-compose"></div>' +
      '<ol class="mv-list" aria-live="polite"></ol>' +
      '<p class="mv-empty" hidden>No comments yet. Be the first!</p>' +
      '<button type="button" class="btn mv-more" hidden>Show more comments</button>' +
      '</section>');
    var list = $('.mv-list', sec), more = $('.mv-more', sec), empty = $('.mv-empty', sec), compose = $('.mv-compose', sec);
    var oldest = null, loaded = false, loading = false, skipId = null;
    Stats.sub(target, function (v) { $('.mv-count', sec).textContent = v.comments ? '(' + n(v.comments) + ')' : ''; });

    function item(c, isReply) {
      var a = c.author || {};
      var li = el('<li class="mv-c' + (isReply ? ' mv-c--reply' : '') + (c.mine ? ' is-mine' : '') + '" data-id="' + c.id + '">' +
        avatar(a) +
        '<div class="mv-c-main"><p class="mv-c-meta"><strong>' + esc(a.name) + '</strong>' +
          (a.role === 'admin' || a.role === 'moderator' ? '<span class="mv-badge mv-badge--team">Team</span>' : '') +
          '<span class="mv-c-user">@' + esc(a.username) + '</span>' +
          '<time datetime="' + esc(c.created_at) + '" title="' + esc(fullDate(c.created_at)) + '">' + ago(c.created_at) + '</time>' +
          (c.edited_at ? '<span class="mv-c-edited">(edited)</span>' : '') + '</p>' +
        '<div class="mv-c-body">' + fmt(c.body) + '</div>' +
        '<p class="mv-c-acts">' +
          '<button type="button" data-a="reply">Reply</button>' +
          (c.mine ? '<button type="button" data-a="edit">Edit</button><button type="button" data-a="del">Delete</button>' : '') +
          (!c.mine && state.user ? '<button type="button" data-a="report">Report</button>' : '') +
          (!c.mine && state.profile && state.profile.staff ? '<button type="button" data-a="remove" class="mv-danger">Remove</button>' : '') +
        '</p><ol class="mv-replies"></ol></div></li>');
      li._c = c;
      return li;
    }
    function addReplies(parentLi, reps) {
      var ol = $('.mv-replies', parentLi);
      reps.forEach(function (r) { ol.appendChild(item(r, true)); });
      var lis = $$(':scope > .mv-c', ol);
      if (lis.length > 3 && !ol.dataset.open) {
        lis.slice(0, lis.length - 2).forEach(function (x) { x.hidden = true; });
        var btn = el('<li class="mv-showreplies"><button type="button">Show ' + (lis.length - 2) + ' earlier replies</button></li>');
        ol.insertBefore(btn, ol.firstChild);
        $('button', btn).addEventListener('click', function () { lis.forEach(function (x) { x.hidden = false; }); btn.remove(); ol.dataset.open = '1'; });
      }
    }
    function load() {
      if (loading || !ON) return; loading = true;
      sb.rpc('list_comments', { p_target: target, p_before: oldest, p_limit: 20 }).then(function (r) {
        loading = false; loaded = true;
        if (r.error) { empty.hidden = false; empty.textContent = 'Comments couldn’t load. Please try again later.'; return; }
        var x = r.data || { comments: [], replies: [], orphans: [] };
        var byParent = {};
        (x.replies || []).forEach(function (rp) { (byParent[rp.parent_id] = byParent[rp.parent_id] || []).push(rp); });
        (x.comments || []).forEach(function (c) {
          if (c.id === skipId) { oldest = c.id; return; }        // already shown at the top (from a notification)
          var li = item(c, false); list.appendChild(li);
          if (byParent[c.id]) addReplies(li, byParent[c.id]);
          oldest = c.id;
        });
        if (oldest === null) (x.orphans || []).forEach(function (c) { list.appendChild(item(c, false)); });
        more.hidden = !x.more;
        empty.hidden = list.children.length > 0 || !!skipId;
      }, function () { loading = false; });
    }
    more.addEventListener('click', load);

    // writing a comment (or a reply, or an edit)
    function composer(opts) {
      opts = opts || {};
      var f = el('<form class="mv-composer">' +
        (opts.reply ? '' : avatar(state.profile ? { name: state.profile.display_name, avatar: state.profile.avatar_url } : null)) +
        '<div class="mv-composer-main">' +
        '<textarea aria-label="Write a comment" rows="' + (opts.reply || opts.edit ? 2 : 3) + '" maxlength="1000" placeholder="' + esc(opts.placeholder || 'Add a comment…') + '"></textarea>' +
        '<div class="mv-composer-foot"><span class="mv-chars">0 / 1000</span>' +
        (opts.cancel ? '<button type="button" class="btn" data-cancel>Cancel</button>' : '') +
        '<button type="submit" class="btn btn-primary">' + (opts.edit ? 'Save' : opts.reply ? 'Reply' : 'Post') + '</button></div></div></form>');
      var ta = $('textarea', f), chars = $('.mv-chars', f);
      if (opts.value) ta.value = opts.value;
      var sync = function () { chars.textContent = ta.value.length + ' / 1000'; f.classList.toggle('has-text', ta.value.trim().length > 0); };
      ta.addEventListener('input', sync); sync();
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit')); } });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = ta.value.trim(); if (!body) { ta.focus(); return; }
        requireMember('Join free (or log in) to comment.').then(function (ok) {
          if (!ok) return;
          $$('button, textarea', f).forEach(function (x) { x.disabled = true; });
          opts.send(body).then(function (res) {
            $$('button, textarea', f).forEach(function (x) { x.disabled = false; });
            if (!res || !res.ok) { toast(esc(ERR[res && res.error] || (res && res.message) || 'Couldn’t post that. Please try again.'), 5000); return; }
            ta.value = ''; sync();
            if (opts.done) opts.done(res);
          });
        });
      });
      if (opts.cancel) $('[data-cancel]', f).addEventListener('click', opts.cancel);
      return f;
    }
    function rpcRes(p) { return p.then(function (r) { return r.error ? { ok: false, message: r.error.message } : r.data; }); }

    function renderCompose() {
      compose.textContent = '';
      if (!ON) { compose.innerHTML = '<p class="mv-signin">Comments are coming soon.</p>'; return; }
      if (!state.user) {
        var p = el('<p class="mv-signin"><button type="button" class="btn btn-primary">Join free to comment</button> <button type="button" class="mv-linkbtn">or log in</button></p>');
        $('.btn', p).addEventListener('click', function () { openAuth('join', 'Join free to comment, like and share.'); });
        $('.mv-linkbtn', p).addEventListener('click', function () { openAuth('login'); });
        compose.appendChild(p); return;
      }
      if (state.profile && !state.profile.age_ok) {
        var q = el('<p class="mv-signin"><button type="button" class="btn btn-primary">Finish joining to comment</button></p>');
        $('.btn', q).addEventListener('click', openFinish); compose.appendChild(q); return;
      }
      if (state.profile && state.profile.banned) { compose.innerHTML = '<p class="mv-signin">Your account can’t comment right now.</p>'; return; }
      compose.appendChild(composer({
        send: function (body) { return rpcRes(sb.rpc('post_comment', { p_target: target, p_body: body, p_parent: null })); },
        done: function (res) {
          var li = item(res.comment, false); list.insertBefore(li, list.firstChild);
          empty.hidden = true; Stats.bump(target, 'comments', 1);
        }
      }));
    }

    // a comment someone was sent to (from a notification or a shared link): shown first, highlighted
    if (o.focus) {
      var f = o.focus, fb = el('<div class="mv-focus"><p class="mv-focus-label">' + esc(o.focusLabel || 'The comment from your notification') + '</p><ol class="mv-list"></ol></div>');
      var host = f.top || f.comment, topLi = item(host, false);
      $('.mv-list', fb).appendChild(topLi);
      if (f.top) { $('.mv-replies', topLi).dataset.open = '1'; addReplies(topLi, f.replies || []); skipId = f.top.id; }
      var hit = $('.mv-c[data-id="' + f.focus + '"]', fb); if (hit) hit.classList.add('is-focus');
      sec.insertBefore(fb, list);
      sec.focusEl = hit || topLi;
    }

    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b || !sec.contains(b)) return;
      var li = b.closest('.mv-c'), c = li._c, act = b.dataset.a;
      var top = li.classList.contains('mv-c--reply') ? li.parentNode.closest('.mv-c') : li;
      if (act === 'reply') {
        requireMember('Join free (or log in) to reply.').then(function (ok) {
          if (!ok) return;
          var host = $('.mv-c-main', top);
          var old = $(':scope > .mv-composer', host); if (old) { old.querySelector('textarea').focus(); return; }
          var f = composer({ reply: true, cancel: function () { f.remove(); }, placeholder: 'Reply to ' + (c.author ? c.author.name : '') + '…',
            value: li !== top && c.author ? '@' + c.author.username + ' ' : '',
            send: function (body) { return rpcRes(sb.rpc('post_comment', { p_target: target, p_body: body, p_parent: top._c.id })); },
            done: function (res) { f.remove(); addReplies(top, [res.comment]); Stats.bump(target, 'comments', 1); } });
          host.insertBefore(f, $('.mv-replies', host));
          var ta = $('textarea', f); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
        });
      } else if (act === 'edit') {
        var body = $('.mv-c-body', li); if (li.querySelector(':scope > .mv-c-main > .mv-composer')) return;
        body.hidden = true;
        var f = composer({ edit: true, value: c.body, cancel: function () { f.remove(); body.hidden = false; },
          send: function (t) { return rpcRes(sb.rpc('edit_comment', { p_id: c.id, p_body: t })); },
          done: function (res) { f.remove(); li._c = res.comment; body.innerHTML = fmt(res.comment.body); body.hidden = false;
            if (!$('.mv-c-edited', li)) $('.mv-c-meta', li).insertAdjacentHTML('beforeend', '<span class="mv-c-edited">(edited)</span>'); } });
        body.parentNode.insertBefore(f, body.nextSibling); $('textarea', f).focus();
      } else if (act === 'del' || act === 'remove') {
        if (!confirm(act === 'del' ? 'Delete your comment?' : 'Remove this comment for everyone?')) return;
        rpcRes(sb.rpc('delete_comment', { p_id: c.id })).then(function (res) {
          if (!res || !res.ok) return toast(esc(ERR[res && res.error] || 'Couldn’t delete it.'));
          li.remove(); Stats.bump(target, 'comments', -1);   // its replies stay, and show on their own next time
          empty.hidden = list.children.length > 0;
          toast(act === 'del' ? 'Comment deleted.' : 'Comment removed.');
        });
      } else if (act === 'report') {
        var why = prompt('What’s wrong with this comment? (optional)\nFor example: spoilers, rude, spam.');
        if (why === null) return;
        rpcRes(sb.rpc('report_comment', { p_id: c.id, p_reason: why })).then(function (res) {
          if (!res || !res.ok) return toast(esc(ERR[res && res.error] || 'Couldn’t send the report.'));
          toast('Thanks. The team will take a look.');
          b.disabled = true; b.textContent = 'Reported';
        });
      }
    });

    var off = on(function () {
      if (off && !sec.isConnected && sec._wasIn) { off(); return; }
      if (sec.isConnected) sec._wasIn = true;
      renderCompose(); if (loaded) { list.textContent = ''; oldest = null; load(); }
      var fl = $('.mv-focus', sec); if (fl && state.user) $$('.mv-c', fl).forEach(function (x) {   // the "Report" / "Remove" buttons depend on who's signed in
        var acts = $(':scope > .mv-c-main > .mv-c-acts', x); var c = x._c;
        if (acts && c && !c.mine && !$('[data-a="report"]', acts)) acts.insertAdjacentHTML('beforeend', '<button type="button" data-a="report">Report</button>');
      });
    });
    // load the comments when they come into view (saves data for readers who never scroll that far)
    sec.load = function () { if (!loaded) load(); };
    if (o.eager) load();
    else if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); sec.load(); } }, { rootMargin: '400px' });
      io.observe(sec);
    } else load();
    return sec;
  }

  // Comments for one page, in a panel that slides up
  var drawer = null;
  function openComments(target, heading, url, focus) {
    if (!drawer) drawer = dialog('mv-drawer', 'Comments');
    drawer.innerHTML = '<div class="mv-dlg-head"><h2>' + esc(heading) + '</h2><button type="button" class="icon-btn" data-close aria-label="Close comments">' + ICON.close + '</button></div>';
    var body = el('<div class="mv-drawer-body"></div>');
    body.appendChild(bar(target, { title: heading, url: url }));
    var th = thread(target, { eager: true, heading: 'Comments', focus: focus });
    body.appendChild(th);
    drawer.appendChild(body);
    $('[data-close]', drawer).addEventListener('click', function () { drawer.close(); });
    show(drawer);
    if (th.focusEl) setTimeout(function () { th.focusEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 250);
  }

  // Links straight to a comment: any page + ?comment=123 (used by notifications)
  function commentLink() {
    var q = new URLSearchParams(location.search), id = parseInt(q.get('comment'), 10);
    if (!id) return;
    q.delete('comment');
    var clean = location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash;
    history.replaceState(history.state, '', clean);
    readyP.then(function () { return sb.rpc('comment_context', { p_id: id }); }).then(function (r) {
      var ctx = r && r.data;
      if (!ctx) { toast('That comment isn’t there any more.'); return; }
      var t = window.describeTarget ? describeTarget(ctx.target) : null;
      var heading = t && t.title ? t.title : ctx.label;
      setTimeout(function () { openComments(ctx.target, heading, location.origin + clean, ctx); }, 350);
    }, function () {});
  }

  /* ---------------------------------------------------------------- where things go on each page */
  function abs(path) { return location.origin + '/' + path.replace(/^\//, ''); }

  // Manga and Shenanigans readers (read.html, shenanigans.html)
  function readerUI() {
    var R = window.READER; if (!R) return;
    var src = R.source === 'shenanigans' ? 'shenanigans' : 'manga';
    var chT = src + '/' + R.chapter;
    var what = (R.label || 'Chapter') + ' ' + R.chapter;
    var page = function (i) { return chT + '/p/' + (i + 1); };
    var pageUrl = function (i) { return abs(R.base + '?ch=' + R.chapter + '&p=' + (i + 1)); };
    var chUrl = abs(R.base + '?ch=' + R.chapter);

    // under the page (page by page and book view)
    var holder = el('<div class="mv-page-engage"></div>');
    var count = $('#page-count'); if (count) count.parentNode.insertBefore(holder, count.nextSibling);
    for (var k = 0; k < R.total; k++) Stats.want(page(k));   // all the chapter's page counts in one request
    var bars = [];
    function renderPages(pages) {
      bars.forEach(function (b) { if (b.destroy) b.destroy(); }); bars = []; holder.textContent = '';
      (pages || []).forEach(function (i) {
        var b = bar(page(i), { size: 'sm', label: pages.length > 1 ? 'p. ' + (i + 1) : '', title: what + ': ' + R.title + ', page ' + (i + 1), url: pageUrl(i), likeLabel: 'Like this page',
          onComments: function () { openComments(page(i), what + ' · Page ' + (i + 1), pageUrl(i)); } });
        holder.appendChild(b); bars.push(b);
      });
      holder.hidden = !pages || !pages.length;
    }

    // scroll mode: a small floating bar for the page you're looking at
    var fl = el('<div class="mv-float" hidden></div>'), flPage = -1, flBar = null;
    d.body.appendChild(fl);
    function setFloat(i) {
      if (i === flPage) return; flPage = i;
      if (flBar && flBar.destroy) flBar.destroy(); fl.textContent = '';
      if (i < 0) { fl.hidden = true; return; }
      flBar = bar(page(i), { size: 'sm', label: 'p. ' + (i + 1), title: what + ': ' + R.title + ', page ' + (i + 1), url: pageUrl(i), likeLabel: 'Like this page',
        onComments: function () { openComments(page(i), what + ' · Page ' + (i + 1), pageUrl(i)); } });
      fl.appendChild(flBar); fl.hidden = false;
    }
    var sv = $('#scroll-view'), visible = {};
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible[e.target._i] = e.isIntersecting ? e.intersectionRatio : 0; });
      var best = -1, bestR = 0; for (var k in visible) if (visible[k] > bestR) { bestR = visible[k]; best = +k; }
      if (R.state.mode === 'scroll') setFloat(best);
    }, { threshold: [0, .25, .5, .75, 1] }) : null;
    function watchScroll() {
      if (!io || !sv) return;
      io.disconnect(); visible = {};
      $$('img', sv).forEach(function (im, i) { im._i = i; io.observe(im); });
    }
    if (sv) new MutationObserver(watchScroll).observe(sv, { childList: true });
    watchScroll();

    // end of the chapter: like the whole chapter, share it, and the comments
    var end = $('#reader-end');
    if (end) {
      var box = el('<div class="mv-end"><h2 class="mv-end-title">Enjoyed ' + esc(what) + '?</h2></div>');
      box.appendChild(bar(chT, { size: 'lg', title: what + ': ' + R.title, url: chUrl, likeLabel: 'Like this ' + (R.label || 'chapter').toLowerCase() }));
      box.appendChild(thread(chT, { heading: 'Comments on ' + what }));
      end.appendChild(box);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting && !end.hidden) trackFinish(chT); }).observe(box);
    }

    function apply(st) {
      if (st.mode === 'scroll') { renderPages([]); } else { setFloat(-1); renderPages(st.atEnd ? [] : st.pages); }
      if (st.atEnd) trackFinish(chT);
    }
    d.addEventListener('mvs:page', function (e) { apply(e.detail); });
    apply(R.state);
    track('view', chT);
  }

  // Light novel chapters (novel-01.html ...)
  function novelUI() {
    var m = location.pathname.match(/novel-(\d+)(\.html)?$/); if (!m) return false;
    var num = parseInt(m[1], 10), t = 'novel/' + num;
    var info = (window.NOVEL || []).filter(function (c) { return c.number === num; })[0];
    var title = 'Light novel Chapter ' + num + (info ? ': ' + info.title : '');
    var nav = $('nav.chapter-nav'); if (!nav) return true;
    var box = el('<section class="mv-end mv-end--novel wrap"><h2 class="mv-end-title">Enjoyed Chapter ' + num + '?</h2></section>');
    box.appendChild(bar(t, { size: 'lg', title: title, url: location.origin + location.pathname, likeLabel: 'Like this chapter' }));
    box.appendChild(thread(t, { heading: 'Comments on Chapter ' + num }));
    nav.parentNode.insertBefore(box, nav.nextSibling);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) trackFinish(t); }).observe(box);
    track('view', t);
    return true;
  }

  // What's new: like, comment on and share each update
  function updatesUI() {
    var items = $$('#updates > li.update'); if (!items.length) return false;
    items.forEach(function (li) {
      var v = ($('.update-ver', li) || {}).textContent || ''; v = v.trim().toLowerCase().replace(/[^a-z0-9.-]/g, '');
      if (!v) return;
      var t = 'news/' + v, title = ($('h2', li) || {}).textContent || 'What’s new';
      var slot = el('<div class="mv-news"></div>'), th = null;
      slot.appendChild(bar(t, { title: title, url: location.origin + location.pathname + '#' + v, likeLabel: 'Like this update',
        onComments: function () {
          if (!th) { th = thread(t, { eager: true }); slot.appendChild(th); th.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
          else { th.hidden = !th.hidden; }
        } }));
      li.appendChild(slot);
    });
    return true;
  }

  // Home page: invite readers to join
  function homeUI() {
    var box = $('#member-cta'); if (!box || !ON) return;
    on(function (s) {
      if (s.user) {
        box.hidden = !(s.profile && !s.profile.age_ok);
        box.innerHTML = '<div class="wrap mv-cta"><div><p class="kicker">Almost there</p><h2>Finish joining to like and comment</h2></div><div class="actions"><button type="button" class="btn btn-primary" data-finish>Finish joining</button></div></div>';
        var fb = $('[data-finish]', box); if (fb) fb.addEventListener('click', openFinish);
        return;
      }
      box.hidden = false;
      box.innerHTML = '<div class="wrap mv-cta">' +
        '<div><p class="kicker">Free membership</p><h2>Become an official member of ' + SITE_NAME + '</h2>' +
        '<p>Like your favourite pages, comment on every chapter, reply to other readers and share the story with friends. It’s free, and takes a minute.</p></div>' +
        '<div class="actions"><button type="button" class="btn btn-primary" data-join>Join free</button><button type="button" class="btn" data-login>Log in</button></div></div>';
      $('[data-join]', box).addEventListener('click', function () { openAuth('join'); });
      $('[data-login]', box).addEventListener('click', function () { openAuth('login'); });
    });
  }


  /* ---------------------------------------------------------------- v21: members only */
  // Until someone is logged in to a finished account, the page is covered by the join / log in window and
  // everything behind it is switched off (it can't be seen, clicked, scrolled or reached with the keyboard).
  var gateEl = null, gateMode = '', gateOff = [];
  function remember(member) { try { if (member) localStorage.setItem('mvsMember', '1'); else localStorage.removeItem('mvsMember'); } catch (e) {} }
  function unlockSite() {
    root.classList.remove('mv-gated');
    gateOff.forEach(function (x) { x.inert = false; x.removeAttribute('aria-hidden'); }); gateOff = [];
    if (gateEl) { gateEl.remove(); gateEl = null; gateMode = ''; }
  }
  function lockSite(mode) {
    root.classList.add('mv-gated');
    var dead = $('.mv-gate--down'); if (dead) dead.remove();
    if (!gateEl || gateMode !== mode) {
      if (gateEl) gateEl.remove();
      gateMode = mode;
      gateEl = el('<div class="mv-gate" role="dialog" aria-modal="true" aria-labelledby="mv-gate-h">' +
        '<div class="mv-gate-card">' +
          '<div class="mv-gate-top"><span class="brand-mark" aria-hidden="true">M</span>' +
          '<span class="brand-text">' + SITE_NAME + '<small lang="ja">メタバース・サーガ</small></span></div>' +
          '<div class="mv-gate-intro">' +
            (mode === 'finish'
              ? '<h1 id="mv-gate-h">Nearly there!</h1><p>Finish joining to open the website.</p>'
              : mode === 'down'
              ? '<h1 id="mv-gate-h">Can’t reach the log-in service</h1><p>' + SITE_NAME + ' is for members, and we couldn’t check your account just now. Check your internet connection and try again.</p>'
              : LOCKED_PAGE
              ? '<h1 id="mv-gate-h">Members only</h1><p>' + (/updates/.test(location.pathname) ? 'What’s new' : 'Behind the Scenes') + ' is for members. Create your free account to open it, and to read the manga, the light novel, Shenanigans and the GO! GO! Book. Already a member? Log in.</p>'
              : '<h1 id="mv-gate-h">Members only</h1><p>Create your free account to read the manga, the light novel, Shenanigans and everything else on ' + SITE_NAME + '. Already a member? Log in.</p>') +
          '</div></div></div>');
      var card = $('.mv-gate-card', gateEl);
      if (mode === 'finish') {
        var ff = finishForm(function () {}); var h = $('h3', ff); if (h) h.remove();
        var hp = $('p', ff); if (hp && !hp.closest('label')) hp.remove();
        card.appendChild(ff);
      } else if (mode === 'down') {
        card.appendChild(el('<div class="mv-gate-intro"><button type="button" class="btn btn-primary" onclick="location.reload()">Try again</button></div>'));
      } else card.appendChild(authForm('join'));
      card.appendChild(el('<p class="mv-gate-foot">' + (LOCKED_PAGE && mode === 'join' ? '<a href="index.html">← Back to the website</a> · ' : '') +
        '<a href="privacy.html#rules" target="_blank" rel="noopener">Community rules</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>'));
      d.body.appendChild(gateEl);
    }
    // switch off everything behind the window (but keep the little messages at the bottom working)
    Array.prototype.forEach.call(d.body.children, function (x) {
      if (x === gateEl || x.classList.contains('mv-toast') || x.tagName === 'SCRIPT' || x.inert) return;
      x.inert = true; x.setAttribute('aria-hidden', 'true'); gateOff.push(x);
    });
    $$('dialog[open]').forEach(function (dl) { if (!gateEl.contains(dl)) try { dl.close(); } catch (e) {} });
  }
  // v26.2: the "Members only" card that stands in for a locked part (a reader, an action view, Settings)
  var WHAT = { manga: 'read the manga', novel: 'read the light novel', shenanigans: 'read Shenanigans', gogo: 'read the GO! GO! Book',
               action: 'see the characters’ action views', settings: 'use Settings' };
  function lockCard(kind, inDialog) {
    var c = el('<section class="mv-lockcard" aria-labelledby="mv-lock-' + kind + '">' +
      '<div class="mv-lock-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h2 id="mv-lock-' + kind + '">Members only</h2>' +
      '<p>Join ' + SITE_NAME + ' for free to ' + (WHAT[kind] || 'see this') + '.</p>' +
      '<div class="mv-lock-acts"><button type="button" class="btn btn-primary" data-lock-join>Join free</button>' +
      '<button type="button" class="mv-linkbtn" data-lock-login>Already a member? Log in</button>' +
      (inDialog ? '<button type="button" class="mv-linkbtn" data-lock-close>Not now</button>' : '') + '</div></section>');
    $('[data-lock-join]', c).addEventListener('click', function () { openAuth('join', null, true); });
    $('[data-lock-login]', c).addEventListener('click', function () { openAuth('login', null, true); });
    return c;
  }
  var lockDlg = null;
  function lockPopup(kind) {
    if (!lockDlg) lockDlg = dialog('mv-lock-dlg', 'Members only');
    lockDlg.innerHTML = '';
    var c = lockCard(kind, true); lockDlg.appendChild(c);
    $('[data-lock-close]', c).addEventListener('click', function () { lockDlg.close(); });
    $$('[data-lock-join], [data-lock-login]', c).forEach(function (b) { b.addEventListener('click', function () { lockDlg.close(); }, true); });
    show(lockDlg);
  }
  var readerCard = null;
  function guestMode(on) {
    root.classList.toggle('mv-guest', on);
    if (READER_PAGE) {
      root.classList.toggle('mv-reader-locked', on);
      if (on && !readerCard) {
        readerCard = lockCard(READER_PAGE);
        var spot = $('#gogo-entries') || $('.reader-bar') || $('#reader');
        if (spot) spot.parentNode.insertBefore(readerCard, spot);
      } else if (!on && readerCard) { readerCard.remove(); readerCard = null; }
    }
  }
  // action views and Settings: a guest gets the card instead (caught before the page's own handlers)
  d.addEventListener('click', function (e) {
    if (!root.classList.contains('mv-guest')) return;
    var t = e.target.closest && e.target.closest('.pose-btn, .settings-btn, .drawer-settings');
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    lockPopup(t.classList.contains('pose-btn') ? 'action' : 'settings');
  }, true);
  function gate(s) {
    if (!GATED_PAGE) { root.classList.remove('mv-gated'); guestMode(false); return; }
    if (!s.user) {
      remember(false); guestMode(true);
      if (LOCKED_PAGE) lockSite('join'); else unlockSite();
      return;
    }
    guestMode(false);
    if (s.profile && !s.profile.age_ok) { remember(false); lockSite('finish'); return; }
    remember(!!s.profile);                 // (logged in but the account details didn't load: let them in rather than shut a member out)
    unlockSite();
  }
  if (!ON) {
    // members-config.js is filled in but the log-in library didn't load (blocked or offline): stay closed and say so
    if (CFG.url && CFG.key && GATED_PAGE && LOCKED_PAGE) lockSite('down');
    else { root.classList.remove('mv-gated'); guestMode(!!(CFG.url && CFG.key && GATED_PAGE)); }   // no accounts at all: nothing is locked
  } else on(gate);

  function start() {
    if (!ON) return;                      // members-config.js not filled in yet: the site works exactly as before
    headerUI();
    homeUI();
    commentLink();
    addEventListener('popstate', function () { if (/[?&]comment=\d+/.test(location.search)) commentLink(); });
    if (window.READER) readerUI();        // counts its own view
    else if (novelUI()) {}                // counts its own view
    else { updatesUI(); track('view', null); }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();

  // for account.html (js/account.js)
  window.MVS = {
    on: on, ready: readyP, state: state, get sb() { return sb; }, enabled: ON, ERR: ERR, ICON: ICON,
    authForm: authForm, finishForm: finishForm, openAuth: openAuth, signOut: signOut, authError: authError,
    toast: toast, avatar: avatar, esc: esc, ago: ago, fullDate: fullDate, el: el, goBack: goBackIfWaiting, track: track,
    openNotifications: function () { Notif.open(); }, refreshNotifications: function () { Notif.refresh(); }, setPush: function (on) { Notif.setPush(on); }
  };
})();
