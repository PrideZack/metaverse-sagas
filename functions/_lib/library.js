// Turns data/library.json into data/library.js (the file every page loads) and applies package changes to it.
// The same rules run in TMVS Studio (studio/studio-upload.js) so a preview there matches what gets published.
export const LISTS = ['MANGA', 'NOVEL', 'SHENANIGANS', 'GOGO', 'BTS', 'CHARACTERS', 'UPDATES'];

export function buildLibraryJs(lib) {
  return '/* THE METAVERSE SAGAS: everything on the website (chapters, issues, books, pictures, characters, news).\n' +
    '   GENERATED from data/library.json by TMVS Studio. Don\'t edit by hand: upload a package with ＋ Create instead. */\n' +
    LISTS.map(k => 'var ' + k + ' = ' + JSON.stringify(lib[k] === undefined ? null : lib[k], null, 1) + ';').join('\n') + '\n';
}

// op: { list, key, match, entry }  (entry null = remove)
//   list: 'MANGA' | 'NOVEL' | 'SHENANIGANS' | 'GOGO.entries' | 'BTS' | 'BTS.items' | 'CHARACTERS' | 'UPDATES'
// Returns { lib, previous } so the change can be undone later.
export function applyOp(lib, op) {
  lib = JSON.parse(JSON.stringify(lib));
  if (op.list === 'BTS.items') {                 // add/replace/remove pictures inside one Behind the Scenes collection
    let g = lib.BTS.find(x => x.id === op.group);
    const previous = g ? JSON.parse(JSON.stringify(g)) : null;
    if (!g) { g = { id: op.group, title: op.groupTitle || op.group, description: op.groupDescription || '', items: [] }; lib.BTS.push(g); }
    if (op.setItems) g.items = op.setItems;
    else (op.items || []).forEach(it => {
      const i = g.items.findIndex(y => y.src === it.src);
      if (i >= 0) g.items[i] = it; else g.items.push(it);
    });
    if (op.restore !== undefined) { const i = lib.BTS.findIndex(x => x.id === op.group); if (op.restore) lib.BTS[i] = op.restore; else lib.BTS.splice(i, 1); }
    return { lib, previous: { list: 'BTS.items', group: op.group, restore: previous } };
  }
  const path = op.list.split('.');
  let arr = lib; for (const p of path) arr = arr[p];
  const key = op.key || 'number';
  const i = arr.findIndex(x => String(x[key]) === String(op.match));
  const previous = i >= 0 ? arr[i] : null;
  if (op.entry === null) { if (i >= 0) arr.splice(i, 1); }
  else if (i >= 0) arr[i] = op.entry;
  else if (op.list === 'UPDATES') arr.unshift(op.entry);           // newest news first
  else {                                                           // numbered lists stay in order
    let at = arr.length;
    if (key === 'number') { at = arr.findIndex(x => +x.number > +op.match); if (at < 0) at = arr.length; }
    arr.splice(at, 0, op.entry);
  }
  return { lib, previous: { list: op.list, key, match: op.match, entry: previous } };
}
