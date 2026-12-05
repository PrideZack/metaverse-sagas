/* The account page (account.html): log in / join, finish joining, your profile, your activity, password, delete account. */
(function () {
  var app = document.getElementById('account-app');
  if (!app) return;
  var M = window.MVS;
  if (!M || !M.enabled) {
    app.innerHTML = '<div class="acct-card"><h2>Member accounts are coming soon</h2><p>Soon you’ll be able to join The MetaVerse Sagas for free, like your favourite pages and comment on every chapter. Check back shortly!</p><p><a class="btn" href="index.html">Back to home</a></p></div>';
    return;
  }
  var esc = M.esc, el = M.el, sb = M.sb;
  var params = new URLSearchParams(location.search);
  var view = '';
  var heading = document.getElementById('acct-title');
  function card(title, cls) { var c = el('<section class="acct-card' + (cls ? ' ' + cls : '') + '">' + (title ? '<h2>' + title + '</h2>' : '') + '</section>'); app.appendChild(c); return c; }
  function when(iso) { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }

  function render(s) {
    var p = s.profile;
    var key = !s.ready ? 'wait' : (s.recovery || params.get('reset')) && s.user ? 'reset' : !s.user ? 'out' : !p ? 'loading' : !p.age_ok ? 'finish' :
              'in:' + p.id + ':' + p.display_name + ':' + p.username + ':' + (p.bio || '') + ':' + p.avatar_url + ':' + p.role + ':' + p.banned;
    if (key === view) return;
    view = key; app.textContent = '';

    if (key === 'wait' || key === 'loading') { app.innerHTML = '<p class="acct-wait">Loading your account…</p>'; return; }

    if (key === 'reset') {
      if (heading) heading.textContent = 'Choose a new password';
      var c0 = card('New password');
      var f0 = el('<form class="mv-form" novalidate><label>New password <small>(at least 8 characters)</small><input name="pw" type="password" autocomplete="new-password" minlength="8"></label>' +
        '<label>Type it again<input name="pw2" type="password" autocomplete="new-password"></label><p class="mv-msg" role="alert"></p>' +
        '<button class="btn btn-primary" type="submit">Save my new password</button></form>');
      f0.addEventListener('submit', function (e) {
        e.preventDefault();
        var m = f0.querySelector('.mv-msg');
        if (f0.pw.value.length < 8) { m.textContent = 'Your password needs at least 8 characters.'; return; }
        if (f0.pw.value !== f0.pw2.value) { m.textContent = 'The two passwords don’t match.'; return; }
        sb.auth.updateUser({ password: f0.pw.value }).then(function (r) {
          if (r.error) { m.textContent = M.authError(r.error); return; }
          M.state.recovery = false; params.delete('reset'); history.replaceState(null, '', location.pathname);
          M.toast('Your new password is saved.'); view = ''; render(M.state);
        });
      });
      c0.appendChild(f0);
      return;
    }

    if (key === 'out') {
      if (heading) heading.textContent = 'Join The MetaVerse Sagas';
      var c1 = card('');
      c1.appendChild(M.authForm(params.get('tab') === 'login' ? 'login' : 'join',
        'Free membership: like your favourite pages, comment on every chapter, and share the story.'));
      return;
    }

    if (key === 'finish') {
      if (heading) heading.textContent = 'Welcome!';
      var c2 = card('');
      c2.appendChild(M.finishForm(function () { view = ''; render(M.state); }));
      return;
    }

    // signed in
    M.goBack();
    if (heading) heading.textContent = 'My account';
    var who = { name: p.display_name, avatar: p.avatar_url };
    var hero = card('');
    hero.innerHTML = '<div class="acct-hero">' + M.avatar(who) + '<div><h1>' + esc(p.display_name) + '</h1>' +
      '<p>@' + esc(p.username) + ' · Member since ' + when(p.created_at) + '</p>' +
      '<span class="mv-badge">' + (p.staff ? 'TMVS Team' : 'Official member') + '</span> ' +
      '<span class="mv-badge">' + esc(p.tier === 'free' ? 'Free membership' : p.tier + ' membership') + '</span></div></div>' +
      '<div class="acct-stats"><span>' + p.likes + (p.likes === 1 ? ' like' : ' likes') + '</span><span>' + p.comments + (p.comments === 1 ? ' comment' : ' comments') + '</span></div>' +
      (p.staff ? '<p style="margin:1rem 0 0"><a class="btn btn-primary" href="studio/">Open TMVS Studio</a></p>' : '');
    if (p.banned) hero.insertAdjacentHTML('afterbegin', '<p class="acct-notice">Your account can’t like or comment ' +
      (p.banned_until ? 'until ' + when(p.banned_until) : 'any more') + (p.ban_reason ? ' (' + esc(p.ban_reason) + ')' : '') + '. You can still read everything.</p>');

    // notifications (v19)
    var cn = card('Notifications'); cn.id = 'notifications';
    cn.insertAdjacentHTML('beforeend', '<p>Choose what the bell <span aria-hidden="true">🔔</span> at the top of every page tells you about.</p><ul class="acct-toggles"><li><p class="acct-wait">Loading…</p></li></ul>' +
      '<div class="acct-push" hidden></div>' +
      '<p class="mv-fine">Notices about your account (for example if the team hides one of your comments) always come through.</p>' +
      '<div class="mv-row" style="margin-top:1rem"><button class="btn" type="button" data-opennotifs>Open my notifications</button></div>');
    cn.querySelector('[data-opennotifs]').addEventListener('click', function (e) { e.stopPropagation(); scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(M.openNotifications, 300); });
    var KINDS = [['replies', 'Replies to my comments', 'Including replies from the TMVS team.'], ['mentions', 'When someone @mentions me', 'Like @' + p.username + ' in a comment.'],
      ['releases', 'New chapters and issues', 'When a new manga chapter, Shenanigans issue, light novel chapter or GO! GO! Book comes out.'],
      ['announcements', 'Announcements from the team', 'News and behind-the-scenes posts from Project SAKKA.']];
    sb.rpc('my_notify_settings').then(function (r) {
      var set = r.data || {};
      var ul = cn.querySelector('.acct-toggles');
      ul.innerHTML = KINDS.map(function (k) {
        return '<li><label><input type="checkbox" data-k="' + k[0] + '"' + (set[k[0]] !== false ? ' checked' : '') + '><span><strong>' + esc(k[1]) + '</strong><small>' + esc(k[2]) + '</small></span></label></li>';
      }).join('');
      ul.addEventListener('change', function (e) {
        var box = e.target.closest('[data-k]'); if (!box) return;
        var patch = {}; patch[box.dataset.k] = box.checked;
        sb.rpc('set_notify_settings', { p: patch }).then(function (x) {
          if (x.error || !(x.data || {}).ok) { box.checked = !box.checked; M.toast('Couldn’t save that. Please try again.'); return; }
          M.toast(box.checked ? 'Turned on.' : 'Turned off.'); M.refreshNotifications();
        });
      });
    });
    // v20: pop-ups in this browser
    function pushBox() {
      var box = cn.querySelector('.acct-push'), P = window.TMVSPush; if (!P) return;
      P.state().then(function (st) {
        box.hidden = st === 'unsupported';
        box.innerHTML = '<p><strong>Pop-up notifications</strong><br>' + (st === 'on' ? 'On in this browser: you get a pop-up even when the website is closed.' :
          st === 'denied' ? 'Blocked in this browser’s settings. Allow notifications for this site there, then come back.' :
          st === 'ios-home' ? 'On iPhone and iPad: tap Share › Add to Home Screen, open the site from your Home Screen, then turn them on.' :
          'Get a pop-up on this device even when the website is closed.') + '</p>' +
          (st === 'on' ? '<button class="btn" type="button" data-push="off">Turn off</button>' : st === 'off' ? '<button class="btn btn-primary" type="button" data-push="on">Turn on pop-ups</button>' : '');
      });
    }
    cn.addEventListener('click', function (e) {
      var b = e.target.closest('[data-push]'); if (!b) return;
      b.disabled = true;
      (b.dataset.push === 'on' ? window.TMVSPush.enable(sb) : window.TMVSPush.disable(sb)).then(function (st) {
        M.toast(st === 'on' ? '🔔 Pop-ups are on.' : 'Pop-ups are off in this browser.'); pushBox();
      }, function (er) { M.toast(M.esc(window.TMVSPush.message(er.message)), 8000); pushBox(); });
    });
    pushBox();
    if (location.hash === '#notifications') setTimeout(function () { cn.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 200);

    // profile
    var c3 = card('Your profile');
    var f = el('<form class="mv-form" novalidate>' +
      '<label>Your name <small>(shown with your comments)</small><input name="display" maxlength="40" value="' + esc(p.display_name) + '"></label>' +
      '<label>Username<span class="mv-at"><span>@</span><input name="username" maxlength="20" value="' + esc(p.username) + '" autocapitalize="off" spellcheck="false"></span></label>' +
      '<label>About you <small>(optional, up to 280 characters)</small><textarea name="bio" maxlength="280" rows="3">' + esc(p.bio || '') + '</textarea></label>' +
      (p.avatar_url ? '<label class="mv-check"><input type="checkbox" name="noavatar"><span>Remove my profile picture (use my initials instead)</span></label>' : '') +
      '<p class="mv-msg" role="alert"></p><div class="mv-row"><button class="btn btn-primary" type="submit">Save changes</button></div></form>');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = f.querySelector('.mv-msg'); m.textContent = '';
      sb.rpc('update_profile', { p_display_name: f.display.value, p_username: f.username.value.toLowerCase(), p_bio: f.bio.value,
        p_clear_avatar: !!(f.noavatar && f.noavatar.checked) }).then(function (r) {
        var res = r.data || {};
        if (r.error || !res.ok) { m.textContent = M.ERR[res.error] || (r.error && r.error.message) || 'Couldn’t save.'; return; }
        M.state.profile = res.profile; M.toast('Saved.'); view = ''; render(M.state);
      });
    });
    c3.appendChild(f);

    // activity
    var c4 = card('Your activity');
    c4.insertAdjacentHTML('beforeend', '<p class="acct-wait">Loading…</p>');
    sb.rpc('my_activity').then(function (r) {
      var a = r.data || { comments: [], likes: [] };
      var name = function (t) { return window.describeTarget ? describeTarget(t) : { title: t, url: '' }; };
      var cm = (a.comments || []).map(function (c) {
        var t = name(c.target);
        return '<li><a href="' + esc(t.url) + '">' + esc(t.title) + '</a> <small>· ' + M.ago(c.created_at) + (c.status === 'hidden' ? ' · hidden by the team' : '') + '</small><p>' + esc(c.body) + '</p></li>';
      }).join('');
      var lk = (a.likes || []).map(function (l) { var t = name(l.target); return '<li><a href="' + esc(t.url) + '">' + esc(t.title) + '</a> <small>· ' + M.ago(l.created_at) + '</small></li>'; }).join('');
      c4.innerHTML = '<h2>Your activity</h2><h3 class="sub-head" style="margin-top:0">Your comments</h3>' +
        (cm ? '<ul class="acct-list">' + cm + '</ul>' : '<p>You haven’t commented yet. Finish a chapter and tell us what you think!</p>') +
        '<h3 class="sub-head">Things you liked</h3>' + (lk ? '<ul class="acct-list">' + lk + '</ul>' : '<p>Nothing yet. Tap the heart under any page you love.</p>');
    });

    // log in and security
    var c5 = card('Logging in');
    var prov = (p.providers || []).map(function (x) { return { email: 'email and password', google: 'Google', discord: 'Discord' }[x] || x; });
    c5.insertAdjacentHTML('beforeend', '<p>You’re logged in as <strong>' + esc(p.email || '') + '</strong>' + (prov.length ? ', using ' + esc(prov.join(' and ')) : '') + '.</p>');
    if ((p.providers || []).indexOf('email') !== -1) {
      var f2 = el('<form class="mv-form" novalidate><h3 class="sub-head" style="margin:.5rem 0 0">Change your password</h3>' +
        '<label>New password <small>(at least 8 characters)</small><input name="pw" type="password" autocomplete="new-password"></label>' +
        '<p class="mv-msg" role="alert"></p><div class="mv-row"><button class="btn" type="submit">Change password</button></div></form>');
      f2.addEventListener('submit', function (e) {
        e.preventDefault(); var m = f2.querySelector('.mv-msg');
        if (f2.pw.value.length < 8) { m.textContent = 'Your password needs at least 8 characters.'; return; }
        sb.auth.updateUser({ password: f2.pw.value }).then(function (r) { if (r.error) { m.textContent = M.authError(r.error); return; } f2.pw.value = ''; m.textContent = ''; M.toast('Password changed.'); });
      });
      c5.appendChild(f2);
    }
    var outs = el('<div class="mv-row" style="margin-top:1rem"><button class="btn" type="button" data-out>Log out</button><button class="btn" type="button" data-outall>Log out on all devices</button></div>');
    outs.querySelector('[data-out]').addEventListener('click', function () { M.signOut(); });
    outs.querySelector('[data-outall]').addEventListener('click', function () { sb.auth.signOut({ scope: 'global' }).then(function () { M.toast('Logged out everywhere.'); }); });
    c5.appendChild(outs);

    // delete
    var c6 = card('Delete my account', 'acct-danger');
    var f3 = el('<form class="mv-form" novalidate><p>This removes your account, your profile, your comments and your likes for good. It can’t be undone.</p>' +
      '<label>Type DELETE to confirm<input name="confirm" autocomplete="off" autocapitalize="characters"></label><p class="mv-msg" role="alert"></p>' +
      '<div class="mv-row"><button class="btn" type="submit">Delete my account</button></div></form>');
    f3.addEventListener('submit', function (e) {
      e.preventDefault(); var m = f3.querySelector('.mv-msg');
      if (f3.confirm.value.trim().toUpperCase() !== 'DELETE') { m.textContent = 'Type DELETE in the box to confirm.'; return; }
      sb.rpc('delete_my_account').then(function (r) {
        if (r.error || !(r.data || {}).ok) { m.textContent = 'Couldn’t delete your account. Please email us.'; return; }
        sb.auth.signOut().then(function () { M.toast('Your account has been deleted. Thanks for reading!', 6000); });
      });
    });
    c6.appendChild(f3);
  }
  M.on(render);
})();
