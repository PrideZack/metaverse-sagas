// POST /api/cron  : Supabase calls this every few minutes when a scheduled release is due (secret header required)
import { secretOk, json, fail, rpc } from '../_lib/util.js';
import { runPublish } from '../_lib/publish.js';
export async function onRequestPost({ request, env }) {
  if (!secretOk(request, env)) return fail('forbidden', 403);
  const due = await rpc('studio_due_sys', { p_secret: env.STUDIO_SECRET }) || [];
  const out = [];
  for (const id of due.slice(0, 3)) {
    try { out.push(Object.assign({ id }, await runPublish(env, id, null))); }
    catch (e) { out.push({ id, ok: false, message: String(e.message || e) }); }
  }
  return json({ ok: true, published: out });
}
