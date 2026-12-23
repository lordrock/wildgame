// Tiny static server for the demo (ES modules do not load from file://).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/') return res.writeHead(302, { Location: '/demo/index.html' }).end();
  if (!/^\/(demo|dist|styles)\//.test(path)) return res.writeHead(404).end();
  try {
    const name = normalize(path).slice(1) + (extname(path) ? '' : '.js');
    const body = await readFile(join(root, name));
    res.writeHead(200, { 'Content-Type': types[extname(name)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5173, () => console.log('Demo: http://localhost:5173'));
