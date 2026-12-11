// Marigold Hollow — a tiny static server for local playtesting.
//
// Serves the files of game/ on localhost so the game can be opened in
// a desktop browser with no build step and no network:
//
//   node serve.ts          (then open http://localhost:8123)
//
// Node standard library only. It serves files, nothing else: it never
// imports or runs the game's code.

import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// The folder served: game/ beside this file.
const gameDir = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const port = Number(process.env.PORT) || 8123;

// Content types for the extensions the game uses; anything else is
// served as a generic download so no file is ever sniffed as a script.
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

/** The file a request path names under game/, or null when it escapes. */
function fileFor(requestPath: string): string | null {
  let clean: string;
  try {
    clean = decodeURIComponent(requestPath.split('?')[0] ?? '/');
  } catch {
    return null;
  }
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const resolved = resolve(join(gameDir, normalize(rel)));
  if (resolved !== gameDir && !resolved.startsWith(gameDir + sep)) return null;
  return resolved;
}

const server = createServer(async (request: IncomingMessage, response: ServerResponse) => {
  const path = fileFor(request.url ?? '/');
  if (path === null) {
    response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('forbidden\n');
    return;
  }
  try {
    const bytes = await readFile(path);
    const type = contentTypes[extname(path).toLowerCase()] ?? 'application/octet-stream';
    response.writeHead(200, { 'content-type': type, 'content-length': bytes.length });
    response.end(bytes);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('not found\n');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Marigold Hollow at http://localhost:${port}/`);
});
