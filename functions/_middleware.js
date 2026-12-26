// SHUTDOWN (Gensakusha, 26 Dec 2026): the website is closed until further notice.
// Every page answers "Page not found" (status 404). TMVS Studio (/studio) and its service (/api) keep working, and so do
// the files Studio compares when you upload (pictures, scripts, data), so you can still publish and undo from Studio.
// To reopen the website: Studio > Uploads > undo "Shut the website down", or upload "Reopen the website.tmvspatch"
// (it deletes this file).

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Page not found</title>
<style>
  html, body { height: 100%; margin: 0; }
  body { display: grid; place-items: center; background: #f4f4f2; color: #111; font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif; text-align: center; padding: 1.5rem; box-sizing: border-box; }
  .box { border: 3px solid #111; box-shadow: 6px 6px 0 #111; background: #fff; padding: 2.2rem 2.4rem 2rem; max-width: 30rem; transform: skewX(-2deg); }
  .box > * { transform: skewX(2deg); }
  .code { font-size: clamp(4rem, 18vw, 7rem); font-weight: 900; line-height: 1; letter-spacing: .04em; margin: 0; }
  h1 { font-size: 1.6rem; margin: .4rem 0 .6rem; }
  p { margin: 0; font-size: 1.05rem; line-height: 1.5; }
</style>
</head>
<body>
  <main class="box">
    <p class="code" aria-hidden="true">404</p>
    <h1>Page not found</h1>
    <p>The page you’re looking for isn’t here.</p>
  </main>
</body>
</html>`;

function isPage(path) {
  if (path === '/' || path.endsWith('/')) return true;
  const last = path.split('/').pop();
  return /\.html?$/i.test(last) || !/\.[a-z0-9]+$/i.test(last);   // .html pages and clean addresses like /read
}

export async function onRequest(context) {
  const path = new URL(context.request.url).pathname;
  if (path === '/studio' || path.startsWith('/studio/') || path.startsWith('/api/') || !isPage(path)) {
    return context.next();
  }
  return new Response(context.request.method === 'HEAD' ? null : PAGE, {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }
  });
}
