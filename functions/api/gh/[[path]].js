// /api/gh/... : TMVS Studio talks to the website's GitHub repository through here (the GitHub key never leaves
// Cloudflare). Only the team gets through, and only these requests are allowed. Nothing here can change the live
// website: that only happens in /api/publish, after Supabase has checked the release.
import { REPO, BRANCH } from '../../_lib/config.js';
import { whoami, fail, safePath, isContentPath } from '../../_lib/util.js';

const SHA = '[0-9a-f]{40}';
const RULES = [
  ['GET', new RegExp('^git/ref/heads/' + BRANCH + '$')],
  ['GET', new RegExp('^git/commits/' + SHA + '$')],
  ['GET', new RegExp('^git/trees/(' + SHA + '|' + BRANCH + ')$')],
  ['GET', /^contents\/[A-Za-z0-9._\/-]+$/],
  ['GET', /^commits$/],
  ['GET', new RegExp('^compare/' + SHA + '\\.\\.\\.' + SHA + '$')],
  ['POST', /^git\/blobs$/],
  ['POST', /^git\/trees$/],
  ['POST', /^git\/commits$/],
  ['POST', /^git\/refs$/],
  ['DELETE', /^git\/refs\/tags\/studio-draft-[a-z0-9-]+$/]
];

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  if (!env.GITHUB_TOKEN) return fail('not_set_up', 503, { message: 'The GITHUB_TOKEN setting is missing in Cloudflare.' });
  const who = await whoami(request);
  if (!who) return fail('team_only', 401);
  const path = [].concat(params.path || []).join('/');
  const method = request.method.toUpperCase();
  if (!RULES.some(r => r[0] === method && r[1].test(path))) return fail('not_allowed', 403, { path });
  const url = new URL(request.url);
  let body;
  if (method === 'POST' && path === 'git/blobs') body = request.body;              // file contents: passed straight through
  else if (method === 'POST') {
    const j = await request.json().catch(() => null);
    if (!j) return fail('bad_json');
    if (path === 'git/trees') {
      for (const t of j.tree || []) {
        if (!safePath(t.path)) return fail('bad_path', 400, { path: t.path });
        if (!who.admin && !isContentPath(t.path)) return fail('admins_only', 403, { path: t.path });
      }
    }
    if (path === 'git/refs' && !/^refs\/tags\/studio-draft-[a-z0-9-]+$/.test(j.ref || '')) return fail('not_allowed', 403);
    body = JSON.stringify(j);
  }
  const r = await fetch('https://api.github.com/repos/' + REPO + '/' + path + url.search, {
    method, body,
    headers: { authorization: 'Bearer ' + env.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28',
               'user-agent': 'tmvs-studio', 'content-type': 'application/json' }
  });
  return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
}
