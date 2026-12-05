import { SUPABASE_URL, SUPABASE_KEY, REPO } from './config.js';

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const fail = (msg, status = 400, extra) => json(Object.assign({ ok: false, error: msg }, extra || {}), status);

// Call a Supabase database function. token = the signed-in member's access token (or null for system calls).
export async function rpc(name, args, token) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json', authorization: 'Bearer ' + (token || SUPABASE_KEY) },
    body: JSON.stringify(args || {})
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!r.ok) throw new Error((data && (data.message || data.error)) || ('Supabase ' + r.status));
  return data;
}

// Who is asking? Returns { id, staff, admin, role, name } or null.
export async function whoami(request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token || token === SUPABASE_KEY) return null;
  try {
    const w = await rpc('studio_whoami', {}, token);
    if (!w || !w.staff) return null;
    const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, authorization: 'Bearer ' + token } }).then(r => r.ok ? r.json() : null);
    return u && u.id ? Object.assign({ id: u.id, token }, w) : null;
  } catch (e) { return null; }
}

export function secretOk(request, env) {
  const s = request.headers.get('x-tmvs-secret') || '';
  return !!env.STUDIO_SECRET && s.length === env.STUDIO_SECRET.length && timingSafe(s, env.STUDIO_SECRET);
}
function timingSafe(a, b) { let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

// GitHub REST API for the website's repository
export async function gh(env, method, path, body) {
  const r = await fetch('https://api.github.com/repos/' + REPO + '/' + path.replace(/^\//, ''), {
    method,
    headers: { authorization: 'Bearer ' + env.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28',
               'user-agent': 'tmvs-studio', 'content-type': 'application/json' },
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!r.ok) { const e = new Error('GitHub ' + r.status + ': ' + ((data && data.message) || text).slice(0, 200)); e.status = r.status; throw e; }
  return data;
}

// Which files are "content" (moderators may change them) and which are the website itself (admins only)
const CONTENT = [/^chapters\//, /^shenanigans\//, /^novel\//, /^gogo\//, /^bts\//, /^manuscripts\//, /^novel-\d{2,3}\.html$/,
  /^img\/(colour\/)?(card|pose|face|photo|action|peek|run)-[a-z0-9-]+\.webp$/, /^data\/library\.(json|js)$/];
export const isContentPath = p => CONTENT.some(r => r.test(p));
export const safePath = p => typeof p === 'string' && p.length < 300 && /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/.test(p) && !p.includes('..') && !/^(\.git\/|\.github\/|\.gitignore$)/.test(p);

export const b64 = {
  enc(bytes) { let s = ''; const u = new Uint8Array(bytes); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); },
  dec(str) { const s = atob(str.replace(/\s+/g, '')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  url(bytes) { return b64.enc(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  fromUrl(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; return b64.dec(str); }
};
export const utf8 = s => new TextEncoder().encode(s);
