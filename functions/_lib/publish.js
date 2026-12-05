// Publishing a release (an uploaded package) to the live website, and undoing it.
// A release is stored in Supabase (studio_releases). Its files were already uploaded to GitHub as "blobs" by
// TMVS Studio and kept safe in a draft commit (tag studio-draft-...). Publishing = one new commit on the live
// branch with those files + the updated data/library.json/.js, which Cloudflare then puts online.
import { BRANCH } from './config.js';
import { gh, rpc, b64, utf8, isContentPath, safePath } from './util.js';
import { applyOp, buildLibraryJs } from './library.js';

const CODE_KINDS = ['patch', 'site'];

async function readFile(env, path, ref) {
  try { const f = await gh(env, 'GET', 'contents/' + path + '?ref=' + encodeURIComponent(ref)); return new TextDecoder().decode(b64.dec(f.content)); }
  catch (e) { if (e.status === 404) return null; throw e; }
}
function nextVersion(updates) {
  // after v19 comes v19.1, v19.2 ... (a big website update gets its own number from the team)
  const top = (updates || [])[0]; const m = top && /^v(\d+)(?:\.(\d+))?$/.exec(top.version || '');
  return m ? 'v' + m[1] + '.' + ((+m[2] || 0) + 1) : 'v1';
}

// Make the commit. who = { id, admin } of the person publishing (null for a scheduled publish).
export async function publishRelease(env, rel, who) {
  if (!rel) throw new Error('Release not found.');
  const code = CODE_KINDS.indexOf(rel.kind) >= 0;
  if (code && !(rel.creator_admin && (!who || who.admin))) throw new Error('Only admins can install website updates.');
  const files = rel.files || [], deletes = rel.deletes || [];
  for (const f of files) {
    if (!safePath(f.path) || !/^[0-9a-f]{40}$/.test(f.sha)) throw new Error('Bad file in the package: ' + f.path);
    if (!code && !isContentPath(f.path)) throw new Error('A content package can’t change ' + f.path);
  }
  for (const p of deletes) { if (!safePath(p) || (!code && !isContentPath(p))) throw new Error('A content package can’t delete ' + p); }

  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await gh(env, 'GET', 'git/ref/heads/' + BRANCH);
    const head = ref.object.sha;
    const headCommit = await gh(env, 'GET', 'git/commits/' + head);
    const tree = files.map(f => ({ path: f.path, mode: '100644', type: 'blob', sha: f.sha }))
      .concat(deletes.map(p => ({ path: p, mode: '100644', type: 'blob', sha: null })));
    let undoOp = null, newsVersion = null;
    const ops = (rel.ops || []).slice();
    if (rel.options && rel.options.news) ops.push({ list: 'UPDATES', key: 'version', news: rel.options.news });
    if (ops.length) {
      const raw = await readFile(env, 'data/library.json', head);
      if (!raw) throw new Error('data/library.json is missing on the website.');
      let lib = JSON.parse(raw); undoOp = [];
      for (let op of ops) {
        if (op.news) { newsVersion = nextVersion(lib.UPDATES); op = { list: 'UPDATES', key: 'version', match: newsVersion, entry: Object.assign({ version: newsVersion, date: new Date().toISOString().slice(0, 10) }, op.news) }; }
        const r = applyOp(lib, op); lib = r.lib; undoOp.unshift(r.previous);
      }
      tree.push({ path: 'data/library.json', mode: '100644', type: 'blob', content: JSON.stringify(lib, null, 1) + '\n' });
      tree.push({ path: 'data/library.js', mode: '100644', type: 'blob', content: buildLibraryJs(lib) });
    }
    if (!tree.length) throw new Error('This package doesn’t change anything.');
    const newTree = await gh(env, 'POST', 'git/trees', { base_tree: headCommit.tree.sha, tree });
    const commit = await gh(env, 'POST', 'git/commits', { message: 'TMVS Studio: ' + rel.title + ' [release ' + rel.id + ']', tree: newTree.sha, parents: [head] });
    try {
      await gh(env, 'PATCH', 'git/refs/heads/' + BRANCH, { sha: commit.sha, force: false });
    } catch (e) { if (e.status === 422 && attempt < 2) continue; throw e; }        // someone published at the same moment: try again on top
    if (rel.draft_ref) { try { await gh(env, 'DELETE', 'git/refs/' + rel.draft_ref.replace(/^refs\//, '')); } catch (e) {} }
    return { commit: commit.sha, undo: undoOp, newsVersion };
  }
}

// Put the files back the way they were before the release, and undo its change to the content lists.
export async function undoRelease(env, rel, force) {
  if (!rel || rel.status !== 'published' || !rel.published_commit) throw new Error('Only published uploads can be undone.');
  const ref = await gh(env, 'GET', 'git/ref/heads/' + BRANCH);
  const head = ref.object.sha;
  const headCommit = await gh(env, 'GET', 'git/commits/' + head);
  const relCommit = await gh(env, 'GET', 'git/commits/' + rel.published_commit);
  const parent = relCommit.parents[0].sha;
  const parentCommit = await gh(env, 'GET', 'git/commits/' + parent);
  const [before, now] = await Promise.all([
    gh(env, 'GET', 'git/trees/' + parentCommit.tree.sha + '?recursive=1'),
    gh(env, 'GET', 'git/trees/' + headCommit.tree.sha + '?recursive=1')]);
  const was = {}, cur = {};
  before.tree.forEach(t => { if (t.type === 'blob') was[t.path] = t.sha; });
  now.tree.forEach(t => { if (t.type === 'blob') cur[t.path] = t.sha; });
  const conflicts = [], tree = [];
  (rel.files || []).forEach(f => {
    if (cur[f.path] !== f.sha) conflicts.push(f.path);
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: was[f.path] || null });
  });
  (rel.deletes || []).forEach(p => { if (was[p]) { if (cur[p]) conflicts.push(p); tree.push({ path: p, mode: '100644', type: 'blob', sha: was[p] }); } });
  if (conflicts.length && !force) { const e = new Error('Some files were changed again after this upload.'); e.conflicts = conflicts.slice(0, 20); throw e; }
  // remove entries that point at files that are already absent (GitHub refuses deleting a missing file)
  const clean = tree.filter(t => t.sha !== null || cur[t.path]);
  if (rel.undo_op && rel.undo_op.length) {
    const raw = await readFile(env, 'data/library.json', head);
    let lib = JSON.parse(raw);
    for (const op of rel.undo_op) lib = applyOp(lib, op).lib;
    clean.push({ path: 'data/library.json', mode: '100644', type: 'blob', content: JSON.stringify(lib, null, 1) + '\n' });
    clean.push({ path: 'data/library.js', mode: '100644', type: 'blob', content: buildLibraryJs(lib) });
  }
  if (!clean.length) throw new Error('Nothing to undo.');
  const newTree = await gh(env, 'POST', 'git/trees', { base_tree: headCommit.tree.sha, tree: clean });
  const commit = await gh(env, 'POST', 'git/commits', { message: 'TMVS Studio: undo ' + rel.title + ' [release ' + rel.id + ']', tree: newTree.sha, parents: [head] });
  await gh(env, 'PATCH', 'git/refs/heads/' + BRANCH, { sha: commit.sha, force: false });
  return { commit: commit.sha };
}

// Claim a release in Supabase, publish it, and report back (also sends the release alert)
export async function runPublish(env, id, who) {
  const rel = await rpc('studio_release_claim_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_action: 'publish', p_user: who ? who.id : null });
  if (!rel || !rel.ok) throw new Error((rel && rel.error) || 'Couldn’t start publishing.');
  try {
    const r = await publishRelease(env, rel.release, who);
    const done = await rpc('studio_release_done_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_ok: true, p_commit: r.commit, p_error: null, p_undo: r.undo, p_news: r.newsVersion });
    return { ok: true, commit: r.commit, news: r.newsVersion, alert: done && done.alert };
  } catch (e) {
    await rpc('studio_release_done_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_ok: false, p_commit: null, p_error: String(e.message || e).slice(0, 500), p_undo: null, p_news: null }).catch(() => {});
    throw e;
  }
}
export async function runUndo(env, id, who, force) {
  const rel = await rpc('studio_release_claim_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_action: 'undo', p_user: who ? who.id : null });
  if (!rel || !rel.ok) throw new Error((rel && rel.error) || 'Couldn’t start the undo.');
  if (CODE_KINDS.indexOf(rel.release.kind) >= 0 && !(who && who.admin)) throw new Error('Only admins can undo website updates.');
  try {
    const r = await undoRelease(env, rel.release, force);
    await rpc('studio_release_undone_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_ok: true, p_commit: r.commit, p_error: null });
    return { ok: true, commit: r.commit };
  } catch (e) {
    await rpc('studio_release_undone_sys', { p_secret: env.STUDIO_SECRET, p_id: id, p_ok: false, p_commit: null, p_error: String(e.message || e).slice(0, 500) }).catch(() => {});
    throw e;
  }
}
