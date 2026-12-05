// POST /api/push { sub: { endpoint, p256dh, auth }, msg: { title, body, url, tag, icon } }
// Supabase calls this (with the secret) for every pop-up notification. One subscription per call keeps it fast.
import { secretOk, json, fail, rpc } from '../_lib/util.js';
import { sendPush } from '../_lib/webpush.js';
export async function onRequestPost({ request, env }) {
  if (!secretOk(request, env)) return fail('forbidden', 403);
  if (!env.VAPID_PRIVATE_KEY) return fail('not_set_up', 503);
  const b = await request.json().catch(() => null);
  if (!b || !b.sub || !b.sub.endpoint) return fail('bad_request');
  const res = await sendPush(b.sub, JSON.stringify(b.msg || {}), env.VAPID_PRIVATE_KEY);
  if (res.status === 404 || res.status === 410) {       // the browser unsubscribed: forget it
    await rpc('push_gone_sys', { p_secret: env.STUDIO_SECRET, p_endpoint: b.sub.endpoint }).catch(() => {});
  }
  return json({ ok: res.status < 300, status: res.status });
}
