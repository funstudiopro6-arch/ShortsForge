/* Documentation integrity check — no dependencies.
   Run: node test/docs-check.js */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;
function ok(name, condition, detail) {
  if (condition) console.log('ok  - ' + name);
  else {
    failed += 1;
    console.log('FAIL - ' + name + (detail ? ' — ' + detail : ''));
  }
}

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.md$/i.test(entry.name)) out.push(full);
  });
  return out;
}

function slug(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\w\- ]+/g, '')
    .trim()
    .replace(/ +/g, '-');
}

function anchors(text) {
  const seen = new Map();
  const set = new Set();
  text.split('\n').forEach(function (line) {
    const match = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!match) return;
    const base = slug(match[2].replace(/\s+#+\s*$/, ''));
    if (!base) return;
    const count = seen.get(base) || 0;
    set.add(count ? base + '-' + count : base);
    seen.set(base, count + 1);
  });
  return set;
}

const required = [
  'README.md',
  'SKILL.md',
  'CLAUDE.md',
  'AGENTS.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
  'CITATION.cff',
  'LICENSE',
  'docs/USAGE.md',
  'docs/ARCHITECTURE.md',
  'docs/DEPLOYMENT.md',
  'docs/HONESTY.md',
  'docs/FAQ.md',
  'docs/ROADMAP.md',
  'docs/MEDIA-KIT.md',
  'examples/README.md',
  'docs/ShortsForge-Handbook.pdf',
  'skills/ShortsForge-Skill-Pack.pdf',
  'prompts/README.md',
  'prompts/script.md',
  'prompts/storyboard.md',
  'prompts/thumbnail.md',
  'prompts/seo.md',
  'prompts/qc.md',
  'prompts/series.md',
  'skills/creator-suite.md',
  'skills/README.md'
];
const missing = required.filter(function (file) {
  return !fs.existsSync(path.join(root, file));
});
ok('all documentation files exist', missing.length === 0, missing.join(', '));

const markdown = walk(root, []);
const anchorMap = new Map();
markdown.forEach(function (file) {
  anchorMap.set(file, anchors(fs.readFileSync(file, 'utf8')));
});

const known = new Set(required.concat(['assets/favicon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'manifest.webmanifest', 'sw.js', 'index.html', 'style.css', 'script.js', 'generators.js', '404.html', 'tools/serve.mjs', 'tools/package.mjs', 'test/static-check.js']));
const broken = [];
markdown.forEach(function (file) {
  const text = fs.readFileSync(file, 'utf8');
  const linkPattern = /\]\(([^)\s]+)\)/g;
  let match;
  while ((match = linkPattern.exec(text))) {
    const link = match[1];
    if (/^(https?:|mailto:|#)/.test(link)) {
      if (link.startsWith('#')) {
        const target = slug(link.slice(1));
        if (!anchorMap.get(file).has(target)) broken.push(path.relative(root, file) + ' → ' + link + ' (missing anchor)');
      }
      continue;
    }
    const [rawTarget, rawFrag] = link.split('#');
    const resolved = rawTarget ? path.resolve(path.dirname(file), decodeURIComponent(rawTarget)) : file;
    const relative = path.relative(root, resolved);
    if (relative.startsWith('..') || !fs.existsSync(resolved)) {
      broken.push(path.relative(root, file) + ' → ' + link + ' (missing file)');
      continue;
    }
    if (rawFrag && anchorMap.has(resolved)) {
      if (!anchorMap.get(resolved).has(slug(decodeURIComponent(rawFrag)))) {
        broken.push(path.relative(root, file) + ' → ' + link + ' (missing anchor)');
      }
    }
  }
});
ok('every relative markdown link resolves', broken.length === 0, broken.slice(0, 6).join(' | '));

const emptyDocs = ['docs/USAGE.md', 'docs/ARCHITECTURE.md', 'docs/DEPLOYMENT.md', 'docs/HONESTY.md', 'docs/FAQ.md', 'docs/ROADMAP.md'].filter(function (file) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  return !text.startsWith('# ') || text.length < 1200;
});
ok('docs are substantive guides', emptyDocs.length === 0, emptyDocs.join(', '));

const promptFiles = fs.readdirSync(path.join(root, 'prompts')).filter((f) => f.endsWith('.md') && f !== 'README.md');
const weakPrompts = promptFiles.filter(function (file) {
  const text = fs.readFileSync(path.join(root, 'prompts', file), 'utf8');
  return !text.includes('```') || !/\{\{[a-z_]+\}\}/.test(text) || !/(Do not|Never|Rules)/i.test(text);
});
ok('prompt templates have a fenced prompt, placeholders and rules', promptFiles.length === 6 && weakPrompts.length === 0, weakPrompts.join(', '));

const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const unlinked = ['docs/USAGE.md', 'docs/ARCHITECTURE.md', 'docs/DEPLOYMENT.md', 'docs/HONESTY.md', 'docs/FAQ.md', 'docs/ROADMAP.md', 'docs/MEDIA-KIT.md', 'examples/README.md', 'prompts/README.md'].filter(
  (file) => !readme.includes(file)
);
ok('README links the docs and prompts', unlinked.length === 0, unlinked.join(', '));

const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
ok('engineering skill references the docs', ['docs/ARCHITECTURE.md', 'docs/HONESTY.md'].every((file) => skill.includes(file)));
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
ok('changelog records the current version', fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('## [' + version + ']'), version);

const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok('page has a social preview image', /property="og:image" content="[^"]*assets\/og-image\.png"/.test(index) && fs.existsSync(path.join(root, 'assets/og-image.png')), 'og-image missing');
ok('page has structured data', /application\/ld\+json/.test(index) && /"@type": "SoftwareApplication"/.test(index));
ok('page links a sitemap', /rel="sitemap" href="sitemap\.xml"/.test(index) && fs.existsSync(path.join(root, 'sitemap.xml')));
ok('robots.txt points at the sitemap', /Sitemap: .*sitemap\.xml/.test(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8')));
ok('og image is a 1200x630 PNG', (() => {
  const buf = fs.readFileSync(path.join(root, 'assets/og-image.png'));
  return buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630;
})());

console.log('\n' + (failed ? failed + ' documentation problems' : 'DOCUMENTATION CHECKS PASS'));
process.exitCode = failed ? 1 : 0;
