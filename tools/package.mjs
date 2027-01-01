#!/usr/bin/env node
/**
 * Builds the downloadable release packages into dist/ (gitignored):
 *
 *   shortforge-<version>.zip        the whole site, ready to drop on any static host
 *   shortsforge-skill-<version>.zip SKILL.md + LICENSE for AI agents (Claude Code, etc.)
 *
 * No dependencies: a minimal STORE-only ZIP writer lives below. Files are small
 * text assets, so compression would save little and require a library.
 *
 *   node tools/package.mjs [--out dist] [--version 1.0.0]
 */
import { promises as fs } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

/* ------------------------------- ZIP writer ------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { time, date: day };
}

function buildZip(entries) {
  const now = new Date();
  const { time, date } = dosDateTime(now);
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const data = entry.data;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8); // method: store
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4); // made by: unix, zip 3.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30); // extra
    central.writeUInt16LE(0, 32); // comment
    central.writeUInt16LE(0, 34); // disk
    central.writeUInt16LE(0, 36); // internal attrs
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs: -rw-r--r--
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + data.length;
  }

  const centralSize = centrals.reduce((sum, buf) => sum + buf.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...locals, ...centrals, end]);
}

/* ------------------------------- Packaging ------------------------------- */

async function walk(dir) {
  const paths = [];
  const items = await fs.readdir(dir, { withFileTypes: true });
  for (const item of items.sort((a, b) => a.name.localeCompare(b.name))) {
    if (item.name.startsWith('.')) continue;
    const full = join(dir, item.name);
    if (item.isDirectory()) paths.push(...(await walk(full)));
    else if (item.isFile()) paths.push(full);
  }
  return paths;
}

async function collect(files) {
  const entries = [];
  for (const item of files) {
    if (item.endsWith('/')) {
      const dir = join(ROOT, item);
      const found = await walk(dir);
      for (const file of found) {
        const rel = relative(dir, file).split(sep).join('/');
        entries.push({ name: item + rel, data: await fs.readFile(file) });
      }
    } else {
      entries.push({ name: item, data: await fs.readFile(join(ROOT, item)) });
    }
  }
  return entries;
}

function parseArgs(argv) {
  const options = { out: join(ROOT, 'dist'), version: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') options.out = resolve(process.cwd(), argv[++i]);
    else if (arg.startsWith('--out=')) options.out = resolve(process.cwd(), arg.slice(6));
    else if (arg === '--version') options.version = argv[++i];
    else if (arg.startsWith('--version=')) options.version = arg.slice(10);
    else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node tools/package.mjs [--out dist] [--version 1.0.0]');
      process.exit(0);
    } else throw new Error(`Unknown option: ${arg}`);
  }
  return options;
}

const APP_FILES = [
  'index.html',
  'style.css',
  'script.js',
  'generators.js',
  'sw.js',
  'manifest.webmanifest',
  '404.html',
  'sitemap.xml',
  'robots.txt',
  'README.md',
  'LICENSE',
  'SKILL.md',
  'CLAUDE.md',
  'AGENTS.md',
  'skills/creator-suite.md',
  'skills/README.md',
  'docs/',
  'prompts/',
  'examples/',
  'assets/'
];

const SKILL_FILES = [
  'SKILL.md',
  'LICENSE',
  'skills/creator-suite.md',
  'skills/README.md',
  'skills/ShortsForge-Skill-Pack.pdf',
  'skills/prompt-cards/',
  '.claude/skills/shortsforge/SKILL.md',
  '.agents/skills/shortsforge/SKILL.md'
];

async function buildTarget({ name, prefix, files, out, version }) {
  const entries = await collect(files);
  // Zip entries live under a top-level folder so extraction never scrambles a directory.
  const prefixed = entries.map((entry) => ({ name: `${prefix}/${entry.name}`, data: entry.data }));
  const buffer = buildZip(prefixed);
  const file = join(out, name);
  await fs.writeFile(file, buffer);
  const kb = (buffer.length / 1024).toFixed(1);
  console.log(`  ${name.padEnd(36)} ${String(prefixed.length).padStart(3)} files  ${kb} kB`);
  return { file, bytes: buffer.length, entries: prefixed.length };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const pkg = JSON.parse(await fs.readFile(join(ROOT, 'package.json'), 'utf8'));
  const version = String(options.version || pkg.version || '0.0.0');
  await fs.mkdir(options.out, { recursive: true });

  console.log(`Packaging ShortsForge ${version} into ${options.out}`);
  const app = await buildTarget({
    name: `shortsforge-${version}.zip`,
    prefix: `shortsforge-${version}`,
    files: APP_FILES,
    out: options.out,
    version
  });
  const skill = await buildTarget({
    name: `shortsforge-skill-${version}.zip`,
    prefix: `shortsforge-skill-${version}`,
    files: SKILL_FILES,
    out: options.out,
    version
  });
  console.log(`Done. ${app.entries + skill.entries} files packaged.`);
}

main().catch((error) => {
  console.error(`Packaging failed: ${error.message}`);
  process.exit(1);
});
