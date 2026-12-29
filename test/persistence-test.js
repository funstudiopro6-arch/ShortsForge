/* Persistence, backup import and language rendering test (jsdom).
   Run: npm install && npm run test:persist */
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const root = path.join(__dirname, '..');
const { JSDOM, VirtualConsole } = require('jsdom');
const dir = root + path.sep;

const htmlRaw = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script src="generators.js"><\/script>/, '')
  .replace(/<script src="script.js"><\/script>/, '');

function boot(storage) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.message));
  vc.on('error', (...a) => errors.push(a.join(' ')));
  const dom = new JSDOM(htmlRaw, {
    url: 'https://example.com/shortsforge/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc
  });
  const w = dom.window;
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; this.setAttribute('open', ''); };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.removeAttribute('open');
    this.dispatchEvent(new w.Event('close'));
  };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.URL.createObjectURL = () => 'blob:mock';
  w.URL.revokeObjectURL = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  w.isSecureContext = true;
  let copied = '';
  Object.defineProperty(w.navigator, 'clipboard', {
    value: { writeText: async (t) => { copied = t; } },
    configurable: true
  });
  if (storage) Object.keys(storage).forEach((k) => w.localStorage.setItem(k, storage[k]));
  vm.runInContext(fs.readFileSync(path.join(root, 'generators.js'), 'utf8'), dom.getInternalVMContext(), { filename: 'generators.js' });
  vm.runInContext(fs.readFileSync(path.join(root, 'script.js'), 'utf8'), dom.getInternalVMContext(), { filename: 'script.js' });
  return { dom, w, d: w.document, errors, get copied() { return copied; } };
}

const waitReady = (w) =>
  w.document.readyState === 'loading'
    ? new Promise((resolve) => w.document.addEventListener('DOMContentLoaded', resolve))
    : Promise.resolve();

const clickSel = (d, w, sel) => {
  const el = d.querySelector(sel);
  if (!el) throw new Error('Missing element: ' + sel);
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
};
const act = (d, w, a) => clickSel(d, w, '[data-act="' + a + '"]');
let failures = 0;
const assert = (cond, msg) => {
  if (!cond) { console.log('FAIL:', msg); failures++; } else console.log('ok  -', msg);
};

(async () => {
  /* ---- run 1: create work and save it ---- */
  const a = boot(null);
  await waitReady(a.w);
  act(a.d, a.w, 'gen-ideas');
  clickSel(a.d, a.w, '[data-act="stage"][data-to="script"]');
  act(a.d, a.w, 'gen-script');
  act(a.d, a.w, 'save');
  const snapshot = {};
  for (let i = 0; i < a.w.localStorage.length; i++) {
    const key = a.w.localStorage.key(i);
    snapshot[key] = a.w.localStorage.getItem(key);
  }
  assert(!!snapshot['shortsforge:draft:v1'] && !!snapshot['shortsforge:projects:v1'], 'draft and library written');

  /* ---- run 2: same storage, fresh page ---- */
  const b = boot(snapshot);
  await waitReady(b.w);
  const S = b.w.SFApp.state;
  assert(!!S.project.script && S.project.script.scenes.length >= 3, 'script restored from localStorage');
  assert(b.d.querySelectorAll('#scriptResults .scene-card').length === S.project.script.scenes.length, 'restored script rendered');
  assert(S.library.length === 1, 'library restored');
  assert(b.d.querySelector('#stageProgress').textContent.trim() === '2 / 9', 'progress restored (idea + script)');
  assert(S.project.stage === 'script' && !b.d.querySelector('#panel-script').hidden, 'last stage restored');
  assert(b.errors.length === 0, 'no console errors after reload');

  /* ---- import a backup ---- */
  const now = new Date().toISOString();
  const payload = {
    app: 'ShortsForge',
    version: 1,
    exportedAt: now,
    projects: [
      {
        id: 'imp-1', name: 'Imported One', createdAt: now, updatedAt: now, stage: 'hook',
        meta: { niche: 'space', topic: 'Mars', duration: 45, tone: 'cinematic', style: 'story', language: 'es', audience: 'students', format: 'story' },
        idea: { options: [], selected: null }, hook: { options: [], selected: null },
        qc: { checks: { hook: true }, notes: 'imported' }
      },
      {
        id: 'imp-2', name: 'Imported Two',
        meta: { niche: 'gaming', duration: 15 }, idea: { options: [], selected: null },
        hook: { options: [], selected: null }
      }
    ]
  };
  const input = b.d.querySelector('#importFile');
  const importFile = (text) => {
    const file = new b.w.File([text], 'backup.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new b.w.Event('change', { bubbles: true }));
  };
  importFile(JSON.stringify(payload));
  await new Promise((r) => setTimeout(r, 250));
  assert(S.library.length === 3, 'import added two projects to the library');
  assert(S.project.name === 'Imported One', 'imported first project opened');
  assert(b.d.querySelector('#projectName').value === 'Imported One', 'project name field synced after import');

  /* ---- malformed import ---- */
  importFile('{not json');
  await new Promise((r) => setTimeout(r, 200));
  assert(b.d.querySelector('#toast').textContent.includes('Could not read'), 'malformed import reports an error');

  /* ---- localised narration still renders ---- */
  clickSel(b.d, b.w, '[data-act="stage"][data-to="script"]');
  const lang = b.d.querySelector('#scriptLanguage');
  lang.value = 'ar';
  lang.dispatchEvent(new b.w.Event('change', { bubbles: true }));
  act(b.d, b.w, 'gen-script');
  assert(!!b.d.querySelector('#scriptResults .scene-card .kv-value'), 'localised script renders');

  console.log('\nconsole output:', b.errors.length ? b.errors.join(' | ') : '(none)');
  console.log(failures ? failures + ' failures' : 'PERSISTENCE TESTS PASS');
  process.exitCode = failures ? 1 : 0;
})().catch((err) => {
  console.error('Test crashed:', err);
  process.exitCode = 1;
});
