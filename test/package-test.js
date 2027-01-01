/* Packaging + CLI server test (no extra dependencies).
   Run: node test/package-test.js */
const { spawn, spawnSync } = require('child_process');
const net = require('net');
const { mkdtempSync, rmSync, readFileSync, existsSync, readdirSync } = require('fs');
const { tmpdir } = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

let passed = 0;
const failures = [];
function ok(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log('ok  - ' + name);
  } else {
    failures.push(name + (detail ? ' — ' + detail : ''));
    console.log('FAIL - ' + name + (detail ? ' — ' + detail : ''));
  }
}

async function waitFor(url, attempts) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (res.ok) return res;
    } catch {
      /* server not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  throw new Error('server did not start: ' + url);
}

/* Raw HTTP over a socket: fetch() normalises ".." segments before sending. */
function rawRequest(port, requestPath) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, '127.0.0.1');
    let response = '';
    socket.setEncoding('utf8');
    socket.setTimeout(3000);
    socket.on('connect', () => {
      socket.write('GET ' + requestPath + ' HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n');
    });
    socket.on('data', (chunk) => (response += chunk));
    socket.on('end', () => resolve(response));
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('timeout'));
    });
    socket.on('error', reject);
  });
}

function zipEntryNames(buffer) {
  // Read the end-of-central-directory record, then walk the central directory.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const names = [];
  for (let i = 0; i < count; i += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) return null;
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    names.push(buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8'));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return names;
}

(async function main() {
  /* 1. package.json is a complete, installable package */
  ok('package name is shortforge', pkg.name === 'shortsforge');
  ok('version is semver', /^\d+\.\d+\.\d+$/.test(pkg.version), pkg.version);
  ok('license is MIT', pkg.license === 'MIT');
  ok('bin entry exists', !!(pkg.bin && pkg.bin.shortsforge) && existsSync(path.join(root, pkg.bin.shortsforge)));
  ok('repository and bugs are set', !!(pkg.repository && pkg.repository.url) && !!(pkg.bugs && pkg.bugs.url));
  ok('no runtime dependencies', !pkg.dependencies || Object.keys(pkg.dependencies).length === 0);
  ok('engines declares node', !!(pkg.engines && pkg.engines.node));

  const filesMissing = [];
  (pkg.files || []).forEach(function (entry) {
    const full = path.join(root, entry.replace(/\/$/, ''));
    if (!existsSync(full)) filesMissing.push(entry);
  });
  ok('every published file exists', filesMissing.length === 0, filesMissing.join(', '));
  ok('files list ships the skill', (pkg.files || []).includes('SKILL.md'));
  ok('files list ships the creator suite', (pkg.files || []).includes('skills/creator-suite.md'));
  ok('files list ships example projects', (pkg.files || []).includes('examples/'));

  /* 1b. two skill layers and their agent entry points */
  const suitePath = path.join(root, 'skills/creator-suite.md');
  const suite = existsSync(suitePath) ? readFileSync(suitePath, 'utf8') : '';
  const modules = (suite.match(/^## Skill \d{2} — /gm) || []).length;
  ok('creator suite exists', suite.length > 10000, String(suite.length));
  ok('creator suite contains 20 skill modules', modules === 20, String(modules));
  ok('creator suite declares frontmatter', suite.startsWith('---\nname: shortsforge-creator-suite'));
  ok('skills index exists', existsSync(path.join(root, 'skills/README.md')));

  ['.claude/skills/shortsforge/SKILL.md', '.agents/skills/shortsforge/SKILL.md'].forEach(function (entry) {
    const full = path.join(root, entry);
    const text = existsSync(full) ? readFileSync(full, 'utf8') : '';
    ok(entry + ' exists with frontmatter', text.startsWith('---\nname: shortsforge') && /description:\s*\S/.test(text), text.slice(0, 40));
    ok(entry + ' points at the creator suite', text.includes('creator-suite.md'));
  });

  const exampleFiles = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
  ok('five example projects ship', exampleFiles.length === 5, exampleFiles.join(', '));
  const brokenExamples = exampleFiles.filter(function (file) {
    try {
      const project = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
      return !(project.name && project.script && project.storyboard && project.captions && project.seo && project.editing && project.thumbnail && project.idea.selected);
    } catch {
      return true;
    }
  });
  ok('every example project has a complete plan', brokenExamples.length === 0, brokenExamples.join(', '));

  ok('media kit ships 9:16 covers', existsSync(path.join(root, 'assets/kit/cover-9x16-01.jpg')));
  ok('handbook PDF is present', existsSync(path.join(root, 'docs/ShortsForge-Handbook.pdf')) && readFileSync(path.join(root, 'docs/ShortsForge-Handbook.pdf')).length > 80000);
  ok('skill pack PDF is present', existsSync(path.join(root, 'skills/ShortsForge-Skill-Pack.pdf')) && readFileSync(path.join(root, 'skills/ShortsForge-Skill-Pack.pdf')).length > 80000);
  ok('prompt cards ship', readdirSync(path.join(root, 'skills/prompt-cards')).filter((f) => f.endsWith('.jpg')).length === 6);

  ['CLAUDE.md', 'AGENTS.md'].forEach(function (file) {
    const full = path.join(root, file);
    const text = existsSync(full) ? readFileSync(full, 'utf8') : '';
    ok(file + ' is present and references the suite', text.includes('creator-suite.md'), String(text.length));
    ok(file + ' requires the test gate', text.includes('npm test'));
  });

  /* 2. the CLI server behaves */
  const port = 8791;
  const child = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), '--port', String(port), '--host', '127.0.0.1', '--quiet'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let serverLog = '';
  child.stdout.on('data', (d) => (serverLog += d));
  child.stderr.on('data', (d) => (serverLog += d));

  try {
    const base = 'http://127.0.0.1:' + port;
    const index = await waitFor(base + '/', 60);
    const html = await index.text();
    ok('server returns the app shell', index.status === 200 && /ShortsForge/.test(html));
    ok('html content type', (index.headers.get('content-type') || '').includes('text/html'));
    ok('etag header present', !!index.headers.get('etag'));
    ok('nosniff header present', index.headers.get('x-content-type-options') === 'nosniff');

    const manifest = await fetch(base + '/manifest.webmanifest');
    ok('manifest served as JSON', manifest.status === 200 && (manifest.headers.get('content-type') || '').includes('manifest+json'));

    const head = await fetch(base + '/style.css', { method: 'HEAD' });
    ok('HEAD is supported', head.status === 200 && (head.headers.get('content-length') || '0') !== '0');

    const cached = await fetch(base + '/style.css', { headers: { 'If-None-Match': head.headers.get('etag') } });
    ok('conditional request returns 304', cached.status === 304);

    const missing = await fetch(base + '/does-not-exist.html');
    const missingBody = await missing.text();
    ok('missing page returns 404 with the 404 document', missing.status === 404 && /Page not found|ShortsForge/i.test(missingBody));

    const traversal = await rawRequest(port, '/../../../../etc/passwd');
    ok('path traversal is blocked', /^HTTP\/1\.1 404/.test(traversal) && !/root:x:/.test(traversal), traversal.split('\r\n')[0]);
    const encodedTraversal = await rawRequest(port, '/%2e%2e/%2e%2e/etc/passwd');
    ok('encoded traversal is blocked', /^HTTP\/1\.1 404/.test(encodedTraversal), encodedTraversal.split('\r\n')[0]);

    const hidden = await fetch(base + '/.git/config');
    ok('dotfiles are not served', hidden.status === 404, String(hidden.status));

    const skill = await fetch(base + '/SKILL.md');
    ok('skill file is served', skill.status === 200 && (skill.headers.get('content-type') || '').includes('text/markdown'));

    const post = await fetch(base + '/', { method: 'POST' });
    ok('unsupported methods are rejected', post.status === 405, String(post.status));
  } catch (error) {
    ok('CLI server responded', false, error.message + (serverLog ? ' | ' + serverLog.trim() : ''));
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      child.once('exit', resolve);
      setTimeout(resolve, 1500);
    });
  }

  /* 3. release packaging */
  const out = mkdtempSync(path.join(tmpdir(), 'shortsforge-zip-'));
  try {
    const run = spawnSync(process.execPath, [path.join(root, 'tools/package.mjs'), '--out', out], { encoding: 'utf8' });
    ok('packaging script exits cleanly', run.status === 0, (run.stderr || '').trim());
    const built = readdirSync(out).sort();
    const appZip = 'shortsforge-' + pkg.version + '.zip';
    const skillZip = 'shortsforge-skill-' + pkg.version + '.zip';
    ok('app zip built', built.includes(appZip), built.join(', '));
    ok('skill zip built', built.includes(skillZip), built.join(', '));

    if (built.includes(appZip)) {
      const buffer = readFileSync(path.join(out, appZip));
      ok('app zip has the local header signature', buffer.readUInt32LE(0) === 0x04034b50);
      const names = zipEntryNames(buffer);
      ok('app zip central directory parses', Array.isArray(names) && names.length > 10, names ? String(names.length) : 'null');
      if (names) {
        const required = ['index.html', 'style.css', 'script.js', 'generators.js', 'sw.js', 'manifest.webmanifest', 'README.md', 'LICENSE', 'SKILL.md', 'CLAUDE.md', 'AGENTS.md', 'skills/creator-suite.md', 'assets/favicon.svg', 'assets/kit/cover-9x16-01.jpg', 'docs/ShortsForge-Handbook.pdf', 'examples/moon-55s.json'];
        const missingEntries = required.filter(function (file) {
          return !names.includes('shortsforge-' + pkg.version + '/' + file);
        });
        ok('app zip contains the whole site', missingEntries.length === 0, missingEntries.join(', '));
        ok('app zip stores the data uncompressed', buffer.readUInt16LE(8) === 0);
      }
    }

    [appZip, skillZip].forEach(function (name, index) {
      if (!built.includes(name)) return;
      const bytes = readFileSync(path.join(out, name)).length;
      const mb = bytes / 1e6;
      const target = index === 0 ? 10 : 3;
      ok(name + ' is about ' + target + ' MB', Math.abs(mb - target) / target < 0.12, mb.toFixed(2) + ' MB');
    });

    if (built.includes(skillZip)) {
      const buffer = readFileSync(path.join(out, skillZip));
      const names = zipEntryNames(buffer) || [];
      const prefix = 'shortsforge-skill-' + pkg.version + '/';
      const requiredSkillEntries = ['SKILL.md', 'LICENSE', 'skills/creator-suite.md', 'skills/README.md', 'skills/ShortsForge-Skill-Pack.pdf', 'skills/prompt-cards/card-01-script.jpg', '.claude/skills/shortsforge/SKILL.md', '.agents/skills/shortsforge/SKILL.md'];
      const missingSkillEntries = requiredSkillEntries.filter(function (entry) {
        return !names.includes(prefix + entry);
      });
      ok('skill zip bundles the whole skill package', missingSkillEntries.length === 0, missingSkillEntries.join(', '));
    }
  } catch (error) {
    ok('packaging ran', false, error.message);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }

  /* 4. the skill is a well-formed agent skill */
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  ok('skill starts with YAML frontmatter', skill.startsWith('---\n'));
  const front = skill.slice(0, skill.indexOf('\n---', 4) + 4);
  ok('skill declares name', /^name:\s*shortsforge$/m.test(front));
  ok('skill declares a description', /^description:\s*\S.{20,}/m.test(front));
  ok('skill declares the license', /^license:\s*MIT$/m.test(front));

  console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
  if (failures.length) {
    console.log('PACKAGE TESTS FAIL');
    process.exitCode = 1;
  } else {
    console.log('PACKAGE TESTS PASS');
  }
})();
