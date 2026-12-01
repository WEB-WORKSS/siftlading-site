// Local preview server: serves dist/ with clean URLs and a branded 404, and handles
// POST /api/contact by validating the lead and appending it to data/leads.jsonl.
// For production, host dist/ statically and point contactEndpoint at aws/contact-handler.
import { createServer } from 'node:http';
import { readFile, appendFile, mkdir, stat } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLead } from './aws/contact-handler/validate.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const PORT = Number(process.env.PORT) || 4173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

async function fileFor(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  let p = join(dist, clean);
  if (!p.startsWith(dist)) return null;
  try {
    const s = await stat(p);
    if (s.isDirectory()) p = join(p, 'index.html');
    await stat(p);
    return p;
  } catch { return null; }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/contact') {
    if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST' }).end(); return; }
    let body = '';
    for await (const chunk of req) { body += chunk; if (body.length > 20000) break; }
    let data; try { data = JSON.parse(body); } catch { data = null; }
    const result = validateLead(data);
    res.setHeader('Content-Type', 'application/json');
    if (!result.ok) { res.writeHead(result.status).end(JSON.stringify({ error: result.error })); return; }
    if (!result.spam) {
      await mkdir(join(root, 'data'), { recursive: true });
      await appendFile(join(root, 'data', 'leads.jsonl'), JSON.stringify({ ...result.lead, receivedAt: new Date().toISOString() }) + '\n');
    }
    res.writeHead(201).end(JSON.stringify({ ok: true }));
    return;
  }
  // Redirect /path to /path/ for directory routes so relative behaviour matches static hosts
  if (!url.pathname.endsWith('/') && !extname(url.pathname)) {
    const dir = await fileFor(url.pathname + '/');
    if (dir) { res.writeHead(301, { Location: url.pathname + '/' + url.search }).end(); return; }
  }
  const file = await fileFor(url.pathname);
  if (!file) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] }).end(await readFile(join(dist, '404.html')));
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(await readFile(file));
}).listen(PORT, () => console.log(`Siftlanding preview on http://localhost:${PORT}`));
