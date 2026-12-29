#!/usr/bin/env node
/**
 * ShortsForge static server — zero dependencies.
 *
 *   npx shortsforge                 # http://127.0.0.1:8080
 *   npx shortsforge --port 3000     # custom port
 *   npx shortsforge --host 0.0.0.0  # expose on the local network (phone testing)
 *   npx shortsforge --root ./site   # serve a copied/flattened build instead
 *
 * The app is a plain static site, so any static host works. This server exists
 * because the PWA needs HTTP (service workers are blocked on file://) and
 * because `npx shortsforge` is the fastest way to preview on a phone.
 */
import { createServer } from 'node:http';
import { createReadStream, promises as fs, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(HERE, '..');
const VERSION = (() => {
  try {
    return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8')).version || '1.1.0';
  } catch {
    return '1.1.0';
  }
})();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const HELP = `ShortsForge ${VERSION} — static server with no dependencies

Usage
  shortsforge [options]

Options
  -p, --port <number>   Port to listen on (default 8080, env PORT)
  -H, --host <address>  Interface to bind (default 127.0.0.1, env HOST)
  -r, --root <path>     Directory to serve (default: the package root)
  -q, --quiet           Only print the banner, not every request
  -h, --help            Show this help
  -v, --version         Print the version

Examples
  shortsforge                          serve the app on http://127.0.0.1:8080
  shortsforge --host 0.0.0.0           open it from your phone on the same Wi-Fi
  shortsforge --root ./shortsforge-1.0.0   serve an extracted release zip
`;

function parseArgs(argv) {
  const options = { port: Number(process.env.PORT) || 8080, host: process.env.HOST || '127.0.0.1', root: PACKAGE_ROOT, quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg === '-v' || arg === '--version') options.version = true;
    else if (arg === '-q' || arg === '--quiet') options.quiet = true;
    else if (arg === '-p' || arg === '--port') options.port = Number(argv[++i]);
    else if (arg === '-H' || arg === '--host') options.host = argv[++i];
    else if (arg === '-r' || arg === '--root') options.root = resolve(process.cwd(), argv[++i] || '.');
    else if (arg.startsWith('--port=')) options.port = Number(arg.slice(7));
    else if (arg.startsWith('--host=')) options.host = arg.slice(7);
    else if (arg.startsWith('--root=')) options.root = resolve(process.cwd(), arg.slice(7));
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!Number.isInteger(options.port) || options.port < 0 || options.port > 65535) throw new Error('Port must be an integer between 0 and 65535.');
  if (!options.host) throw new Error('Host cannot be empty.');
  return options;
}

function contentType(file) {
  return MIME[extname(file).toLowerCase()] || 'application/octet-stream';
}

function isHidden(relativePath) {
  return relativePath
    .split('/')
    .some((segment) => segment.startsWith('.') && segment !== '.well-known' && segment !== '');
}

async function statFile(path) {
  try {
    const info = await fs.stat(path);
    return info.isFile() ? info : null;
  } catch {
    return null;
  }
}

function etagFor(info, mtime) {
  return `"${info.size.toString(16)}-${Math.floor(mtime / 1000).toString(16)}"`;
}

function createHandler(root, quiet) {
  return async function handler(req, res) {
    const started = Date.now();
    const send = (status, headers, body) => {
      res.writeHead(status, headers);
      if (req.method === 'HEAD' || body === undefined) res.end();
      else res.end(body);
      if (!quiet) {
        // eslint-disable-next-line no-console
        console.log(`${status} ${req.method} ${req.url} (${Date.now() - started} ms)`);
      }
    };
    const plain = (status, message) =>
      send(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, `${message}\n`);

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      send(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' }, 'Method not allowed\n');
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
    } catch {
      plain(400, 'Bad request');
      return;
    }
    if (pathname.includes('\0')) {
      plain(400, 'Bad request');
      return;
    }
    if (isHidden(pathname)) {
      plain(404, 'Not found');
      return;
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const target = resolve(root, relative);
    if (target !== root && !target.startsWith(root + sep)) {
      plain(404, 'Not found');
      return;
    }

    let file = target;
    let info = await statFile(file);
    if (!info) {
      try {
        const dir = await fs.stat(file);
        if (dir.isDirectory()) {
          file = join(file, 'index.html');
          info = await statFile(file);
        }
      } catch {
        info = null;
      }
    }

    if (!info) {
      const notFound = await statFile(join(root, '404.html'));
      if (notFound) {
        const body = await fs.readFile(join(root, '404.html'));
        send(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': String(body.length), 'Cache-Control': 'no-store' }, body);
      } else {
        plain(404, 'Not found');
      }
      return;
    }

    const mtime = info.mtimeMs;
    const etag = etagFor(info, mtime);
    const headers = {
      'Content-Type': contentType(file),
      'Content-Length': String(info.size),
      'Last-Modified': new Date(mtime).toUTCString(),
      ETag: etag,
      'Cache-Control': /\.(?:png|jpe?g|webp|svg|gif|ico|woff2?)$/i.test(file) ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    };

    const inm = req.headers['if-none-match'];
    const ims = req.headers['if-modified-since'];
    if (inm ? inm === etag : ims && Date.parse(ims) >= Math.floor(mtime / 1000) * 1000) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': headers['Cache-Control'] });
      res.end();
      if (!quiet) console.log(`304 ${req.method} ${req.url}`);
      return;
    }

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      if (!quiet) console.log(`200 HEAD ${req.url} (${Date.now() - started} ms)`);
      return;
    }
    const stream = createReadStream(file);
    stream.on('error', () => {
      res.destroy();
      if (!quiet) console.log(`500 GET ${req.url}`);
    });
    stream.pipe(res);
    if (!quiet) {
      stream.on('end', () => console.log(`200 GET ${req.url} (${Date.now() - started} ms)`));
    }
  };
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error('Run `shortsforge --help` for usage.');
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    console.log(HELP);
    return;
  }
  if (options.version) {
    console.log(VERSION);
    return;
  }

  try {
    const info = await fs.stat(options.root);
    if (!info.isDirectory()) throw new Error('not a directory');
  } catch {
    console.error(`Cannot serve ${options.root}: directory not found.`);
    process.exitCode = 1;
    return;
  }

  const server = createServer(createHandler(options.root, options.quiet));
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${options.port} is already in use. Try: shortsforge --port ${options.port + 1}`);
    } else {
      console.error(`Server error: ${error.message}`);
    }
    process.exitCode = 1;
  });
  server.listen(options.port, options.host, () => {
    const address = server.address();
    const shownHost = address.address === '::' || address.address === '0.0.0.0' ? '0.0.0.0' : address.address;
    console.log(`ShortsForge ${VERSION} — serving ${options.root}`);
    console.log(`  Local:   http://127.0.0.1:${address.port}`);
    if (shownHost === '0.0.0.0') console.log(`  Network: http://<your-lan-ip>:${address.port}`);
    console.log('  Press Ctrl+C to stop.');
  });

  const close = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
}

main();
