/*
  POP-UP NOTIFICATIONS (v20): the browser's own notifications, which show even when the website is closed.
  The member presses "Turn on pop-ups", the browser asks for permission, and the subscription is saved in Supabase.
  Supabase then asks the website's Cloudflare service (/api/push) to send each new notification as a pop-up.
  iPhone and iPad: pop-ups only work after "Add to Home Screen" (iOS 16.4 or newer), then opening the site from there.
*/
(function () {
  'use strict';
  var KEY = (window.MEMBERS && window.MEMBERS.push && window.MEMBERS.push.publicKey) || '';
  function ios() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function supported() { return !!(KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext); }
  function key() {
    var s = KEY.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
  }
  function reg() { return navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function () { return navigator.serviceWorker.ready; }); }
  function current() {
    if (!supported()) return Promise.resolve(null);
    return navigator.serviceWorker.getRegistration('/').then(function (r) { return r ? r.pushManager.getSubscription() : null; }).catch(function () { return null; });
  }
  // 'on' | 'off' | 'denied' (blocked in the browser) | 'ios-home' (iPhone: add to Home Screen first) | 'unsupported'
  function state() {
    if (!supported()) return Promise.resolve(ios() && !standalone() ? 'ios-home' : 'unsupported');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return current().then(function (s) { return s && Notification.permission === 'granted' ? 'on' : 'off'; });
  }
  function save(sb, s) {
    var j = s.toJSON();
    return sb.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent.slice(0, 200) })
      .then(function (r) { if (r.error) throw new Error(r.error.message); if (r.data && r.data.ok === false) throw new Error(r.data.error); return 'on'; });
  }
  function enable(sb) {
    if (!supported()) return Promise.reject(new Error(ios() && !standalone() ? 'ios-home' : 'unsupported'));
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error(p === 'denied' ? 'denied' : 'dismissed');
      return reg();
    }).then(function (r) {
      return r.pushManager.getSubscription().then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }); });
    }).then(function (s) { return save(sb, s); });
  }
  function disable(sb) {
    return current().then(function (s) {
      if (!s) return 'off';
      var ep = s.endpoint;
      return s.unsubscribe().then(function () { return sb ? sb.rpc('delete_push_subscription', { p_endpoint: ep }) : null; }).then(function () { return 'off'; }, function () { return 'off'; });
    });
  }
  // after logging in: make sure this browser's pop-ups go to the person who is logged in now
  function resync(sb) {
    return state().then(function (st) { if (st !== 'on') return st; return current().then(function (s) { return s ? save(sb, s) : 'off'; }); }).catch(function () {});
  }
  var MESSAGES = {
    denied: 'Pop-ups are blocked for this website in your browser. Allow notifications in the browser’s site settings (the icon next to the address), then try again.',
    dismissed: 'No problem. You can turn pop-ups on any time.',
    'ios-home': 'On iPhone and iPad, pop-ups need the website on your Home Screen: tap Share › Add to Home Screen, open it from there, then turn pop-ups on.',
    unsupported: 'This browser can’t show pop-up notifications. Try Chrome, Edge, Firefox or Safari.'
  };
  window.TMVSPush = { supported: supported, state: state, enable: enable, disable: disable, resync: resync, ios: ios, standalone: standalone, message: function (code) { return MESSAGES[code] || code; } };
})();
