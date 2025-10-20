#!/usr/bin/env node
import http from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, resolve } from 'node:path';

function parseRootArg() {
  const args = process.argv.slice(2);
  let resolved = resolve('apps/frontend');
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '--root' || token === '-r') {
      const next = args[i + 1];
      if (!next) {
        console.error('Missing value for --root flag.');
        process.exit(1);
      }
      resolved = resolve(next);
      i += 1;
    }
  }
  return resolved;
}

const root = parseRootArg();
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const filePath = resolve(join(root, pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const fileStat = await stat(filePath);
    if (fileStat.isDirectory()) {
      const indexPath = join(filePath, 'index.html');
      const indexStat = await stat(indexPath);
      res.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
      createReadStream(indexPath).pipe(res);
      return;
    }
    const type = mimeTypes[extname(filePath)] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

async function ensureRootExists() {
  try {
    const info = await stat(root);
    if (!info.isDirectory()) {
      console.error('The provided root is not a directory:', root);
      process.exit(1);
    }
  } catch (err) {
    console.error('Unable to read from the provided root directory:', root);
    console.error(err.message);
    process.exit(1);
  }
}

await ensureRootExists();

server.listen(port, () => {
  console.log(`Static dev server running at http://localhost:${port}`);
  console.log('Serving directory:', root);
  console.log('Use Ctrl+C to stop.');
});
