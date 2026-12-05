// POST /api/undo { id, force }  : take a published release back off the website (team only)
import { whoami, json, fail } from '../_lib/util.js';
import { runUndo } from '../_lib/publish.js';
export async function onRequestPost({ request, env }) {
  if (!env.GITHUB_TOKEN || !env.STUDIO_SECRET) return fail('not_set_up', 503);
  const who = await whoami(request); if (!who) return fail('team_only', 401);
  const b = await request.json().catch(() => ({}));
  try { return json(await runUndo(env, +b.id, who, !!b.force)); }
  catch (e) { return fail('undo_failed', e.conflicts ? 409 : 500, { message: String(e.message || e), conflicts: e.conflicts || null }); }
}
