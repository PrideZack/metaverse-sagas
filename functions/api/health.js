// GET /api/health : does the Studio service have its settings? (never shows the values)
import { json } from '../_lib/util.js';
export async function onRequestGet({ env }) {
  return json({ ok: true, github: !!env.GITHUB_TOKEN, secret: !!env.STUDIO_SECRET, push: !!env.VAPID_PRIVATE_KEY, version: 20 });
}
