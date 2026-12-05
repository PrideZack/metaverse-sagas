// POST /api/publish { id }  : put an uploaded release on the live website now (team only)
import { whoami, json, fail } from '../_lib/util.js';
import { runPublish } from '../_lib/publish.js';
export async function onRequestPost({ request, env }) {
  if (!env.GITHUB_TOKEN || !env.STUDIO_SECRET) return fail('not_set_up', 503);
  const who = await whoami(request); if (!who) return fail('team_only', 401);
  const b = await request.json().catch(() => ({}));
  try { return json(await runPublish(env, +b.id, who)); }
  catch (e) { return fail('publish_failed', 500, { message: String(e.message || e) }); }
}
