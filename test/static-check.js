/* Static integrity check: ids, icon symbols, data-act handlers, local assets.
   Run with: node test/static-check.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL:', m); };

// unique ids
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) fail('duplicate ids: ' + [...new Set(dupes)].join(', '));

// icon symbols referenced vs defined
const defined = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map(m => m[1]));
const refs = new Set([
  ...[...(html + js).matchAll(/#(i-[a-z-]+)/g)].map(m => m[1]),
  ...[...(html + js).matchAll(/'(i-[a-z-]+)'/g)].map(m => m[1])
]);
[...refs].forEach(r => { if (!defined.has(r)) fail('missing icon symbol: ' + r); });
[...defined].forEach(d => { if (!refs.has(d)) fail('unused icon symbol: ' + d); });

// data-act coverage
const acts = new Set([...(html + js).matchAll(/data-act="([a-z-]+)"/g)].map(m => m[1]));
const cases = new Set([...js.matchAll(/case '([a-z-]+)':/g)].map(m => m[1]));
acts.forEach(a => { if (!cases.has(a)) fail('data-act without handler: ' + a); });
cases.forEach(c => { if (!acts.has(c)) console.log('note: handler with no button in current templates:', c); });

// label for -> id
[...html.matchAll(/<label[^>]*for="([^"]+)"/g)].forEach(m => { if (!ids.includes(m[1])) fail('label for missing id: ' + m[1]); });

// local asset refs exist
const assets = new Set([...(html + fs.readFileSync(path.join(root, 'manifest.webmanifest'),'utf8')).matchAll(/(?:href|src)="((?:assets|style|manifest|script|generators|sw)[^"]*|\.\/[^"]*)"/g)].map(m => m[1]));
assets.forEach(a => {
  const clean = a.replace(/^\.\//, '');
  if (!fs.existsSync(path.join(root, clean))) fail('missing local asset: ' + a);
});

// CSS classes used in HTML/JS that are never styled (rough check, informational)
const usedClasses = new Set();
[...(html + js).matchAll(/class="([^"$]+)"/g)].forEach(m => {
  m[1].split(/\s+/).filter(Boolean).forEach(c => { if (!c.includes("'") && !c.includes('+')) usedClasses.add(c); });
});
const missing = [...usedClasses].filter(c => !new RegExp('\\.' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(css));
if (missing.length) console.log('note: classes with no CSS rule:', missing.join(', '));

// scripts referenced exist
['generators.js', 'script.js', 'style.css', 'sw.js', 'manifest.webmanifest', 'assets/favicon.svg'].forEach(f => { if (!fs.existsSync(path.join(root, f))) fail('missing file: ' + f); });

// html sanity
if (!/lang="en"/.test(html)) fail('missing lang attribute');
if (!/<meta name="viewport"/.test(html)) fail('missing viewport');
if (html.includes('http://')) fail('insecure absolute URL present');
const external = [...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
if (external.length) console.log('note: external URLs in HTML:', external.join(', '));

console.log(bad ? bad + ' static problems' : 'STATIC CHECKS PASS');
process.exitCode = bad ? 1 : 0;
