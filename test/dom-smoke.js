/* DOM smoke test with jsdom (dev-only dependency).
   Run: npm install && npm run test:dom */
const path = require('path');
const root = path.join(__dirname, '..');
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const dir = root + path.sep;

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push('jsdomError: ' + e.message));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
vc.on('warn', (...a) => { const s = a.join(' '); if (!/Could not read/.test(s)) errors.push('console.warn: ' + s); });

let html = fs.readFileSync(dir + 'index.html', 'utf8')
  .replace(/<script src="generators.js"><\/script>/, '')
  .replace(/<script src="script.js"><\/script>/, '');

const dom = new JSDOM(html, { url: 'https://example.com/shortsforge/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
const { window } = dom;
const { document } = window;

// --- jsdom gaps used by the app ---
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; this.setAttribute('open', ''); };
window.HTMLDialogElement.prototype.close = function () { this.open = false; this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.scrollTo = () => {};
if (!window.URL.createObjectURL) window.URL.createObjectURL = () => 'blob:mock';
if (!window.URL.revokeObjectURL) window.URL.revokeObjectURL = () => {};
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} }));

let clipboard = '';
let installPromptShown = false;
Object.defineProperty(window.navigator, 'clipboard', {
  value: { writeText: async (t) => { clipboard = t; } }, configurable: true
});
window.isSecureContext = true;

// load the two scripts in the same window context
const vm = require('vm');
vm.runInContext(fs.readFileSync(dir + 'generators.js', 'utf8'), dom.getInternalVMContext(), { filename: 'generators.js' });
vm.runInContext(fs.readFileSync(dir + 'script.js', 'utf8'), dom.getInternalVMContext(), { filename: 'script.js' });

const click = (sel) => {
  const el = document.querySelector(sel);
  if (!el) throw new Error('Missing element for click: ' + sel);
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  return el;
};
const clickAct = (act, extra) => click('[data-act="' + act + '"]' + (extra || ''));
const change = (sel, value) => {
  const el = document.querySelector(sel);
  if (!el) throw new Error('Missing element for change: ' + sel);
  el.value = value;
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
};
let failures = 0;
const assert = (cond, msg) => { if (!cond) { failures += 1; console.log('FAIL:', msg); process.exitCode = 1; } else console.log('ok  -', msg); };

/* The app boots on DOMContentLoaded (correct browser behaviour), which is
   asynchronous in jsdom 24 — so the click-through runs after it fires. */
function runTests() {
const S = window.SFApp.state;

// 1. boot
assert(document.querySelectorAll('#stageList .stage-btn').length === 10, 'ten workflow stages rendered');
assert(!document.querySelector('#panel-idea').hidden, 'idea panel visible on boot');
assert(S.project && S.project.meta.niche === 'science', 'project state initialised');

// 2. idea lab
clickAct('gen-ideas');
assert(S.project.idea.options.length === 6, 'generated six ideas');
assert(S.project.idea.selected, 'first idea auto-selected');
assert(document.querySelectorAll('#ideaResults .result-card').length >= 6, 'idea cards rendered');
assert(document.querySelector('#projectName').value.length > 3, 'project auto-named from idea');
assert(window.location.hash === '#idea', 'url hash tracks the stage');

// series planner
clickAct('gen-series');
assert(S.project.series && S.project.series.entries.length === 5, 'series plan has five entries');
assert(document.querySelectorAll('#seriesResults .result-card').length === 5, 'series cards rendered');
assert(document.querySelector('#seriesResults').textContent.includes('series'), 'series heading rendered');

// 3. hook studio
click('[data-act="stage"][data-to="hook"]');
assert(!document.querySelector('#panel-hook').hidden && document.querySelector('#panel-idea').hidden, 'stage switch to hooks');
assert(window.location.hash === '#hook', 'url hash follows stage changes');
clickAct('gen-hooks');
assert(S.project.hook.options.length === 6, 'generated six hooks');
assert(S.project.hook.selected, 'hook auto-selected');
assert(document.querySelectorAll('#hookResults .result-card').length === 6, 'hook cards rendered');

// 4. script
click('[data-act="stage"][data-to="script"]');
change('#scriptDuration', '60');
change('#scriptTone', 'cinematic');
clickAct('gen-script');
assert(S.project.script && S.project.script.duration === 60, 'script generated at 60s');
assert(S.project.script.scenes.length === 9, 'nine scenes for 60s');
assert(S.project.script.scenes.reduce((a, s) => a + s.dur, 0) === 60, 'scene durations sum to 60');
assert(document.querySelectorAll('#scriptResults .scene-card').length === 9, 'scene cards rendered');

// 5-8 downstream
click('[data-act="stage"][data-to="storyboard"]');
clickAct('gen-storyboard');
assert(S.project.storyboard.scenes.length === 9, 'storyboard built');
assert(document.querySelectorAll('#storyboardResults .scene-card').length === 9, 'storyboard cards rendered');
click('[data-act="stage"][data-to="captions"]');
clickAct('gen-captions');
assert(S.project.captions.draft.length > 5, 'caption draft lines generated');
assert(S.project.captions.timing.length === S.project.captions.draft.length, 'timing rows match caption lines');
click('[data-act="stage"][data-to="editing"]');
change('#editingApp', 'davinci');
clickAct('gen-editing');
assert(S.project.editing.app === 'davinci' && S.project.editing.sections.length === 8, 'Resolve edit plan generated');
click('[data-act="stage"][data-to="thumbnail"]');
clickAct('gen-thumbnail');
assert(S.project.thumbnail.prompt.length > 100, 'thumbnail prompt generated');
click('[data-act="stage"][data-to="seo"]');
clickAct('gen-seo');
assert(S.project.seo.titles.length >= 6, 'seo titles generated');
assert(S.project.seo.tagCharCount <= 500, 'tags under 500 chars');

// 9. QC
click('[data-act="stage"][data-to="qc"]');
clickAct('qc-all');
const qcTotal = window.SFGen.qcItems().length;
assert(Object.values(S.project.qc.checks).filter(Boolean).length === qcTotal, 'all QC checks set');
assert(document.querySelector('#qcCount').textContent.includes(String(qcTotal)), 'QC counter updated');
assert(document.querySelectorAll('#qcResults .qc-item').length === qcTotal, 'QC items rendered');
const first = document.querySelector('#qcResults input[data-qc]');
first.checked = false;
first.dispatchEvent(new window.Event('change', { bubbles: true }));
assert(Object.values(S.project.qc.checks).filter(Boolean).length === qcTotal - 1, 'unchecking one QC item updates state');
first.checked = true;
first.dispatchEvent(new window.Event('change', { bubbles: true }));

// theme + language variation
change('#scriptLanguage', 'hi');
change('#scriptStyle', 'listicle');
click('[data-act="stage"][data-to="script"]');
clickAct('gen-script');
assert(S.project.script.language === 'hi' && S.project.script.scenes.some(s => /Yeh|Aur|number|Number/.test(s.narration)), 'Hindi/listicle frames applied');

// stale detection: change idea topic then check script is marked stale
const before = window.SFApp.state.project.script.hook;
click('[data-act="stage"][data-to="idea"]');
change('#ideaNiche', 'space');
clickAct('gen-ideas');
assert(S.project.script.hook === before, 'script preserved when topic changes');
click('[data-act="stage"][data-to="script"]');
assert(document.querySelector('#scriptResults .warn-card'), 'stale script warning shown');
clickAct('gen-script');
assert(!document.querySelector('#scriptResults .warn-card'), 'regenerating clears stale warning');

// mix mode: "All curated topics" survives generation and scripts follow the selected idea
click('[data-act="stage"][data-to="idea"]');
change('#ideaNiche', 'geography');
change('#ideaTopic', '');
clickAct('gen-ideas');
assert(document.querySelector('#ideaTopic').value === '', 'mix mode keeps "All curated topics" selected');
const chosen = S.project.idea.options[3];
click('[data-act="use-idea"][data-index="3"]');
click('[data-act="stage"][data-to="script"]');
clickAct('gen-script');
assert(S.project.script.topic === chosen.topic, 'script follows the explicitly selected idea');
assert(!document.querySelector('#scriptResults .warn-card'), 'no stale warning after selecting an idea');

// auto-selected idea in mix mode also drives the script
click('[data-act="stage"][data-to="idea"]');
change('#ideaTopic', '');
clickAct('gen-ideas');
const autoIdea = S.project.idea.selected;
click('[data-act="stage"][data-to="script"]');
clickAct('gen-script');
assert(S.project.script.topic === autoIdea.topic, 'auto-selected idea drives the script topic');

// 10. save + library
clickAct('save');
assert(S.library.length === 1, 'project saved to library');
assert(window.localStorage.getItem('shortsforge:projects:v1').includes(S.project.id), 'library persisted to localStorage');
assert(document.querySelector('#libraryCount').textContent === '1', 'library badge updated');
assert(JSON.parse(window.localStorage.getItem('shortsforge:draft:v1')).id === S.project.id, 'draft persisted');

clickAct('open-library');
assert(document.querySelector('#libraryDialog').open, 'library dialog opens');
assert(document.querySelectorAll('#libraryList .library-item').length === 1, 'library row rendered');
const search = document.querySelector('#librarySearch');
search.value = 'zzzz';
search.dispatchEvent(new window.Event('input', { bubbles: true }));
assert(document.querySelectorAll('#libraryList .library-item').length === 0, 'library search filters');
search.value = '';
search.dispatchEvent(new window.Event('input', { bubbles: true }));

// rename
click('[data-act="rename-project"]');
const renameInput = document.querySelector('[data-rename-input]');
assert(renameInput, 'rename input appears');
renameInput.value = 'Renamed Plan';
renameInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
assert(S.library[0].name === 'Renamed Plan', 'rename committed');

// duplicate
click('[data-act="duplicate-project"]');
assert(S.library.length === 2, 'duplicate created');
// export library json triggers download (stubbed)
let downloaded = [];
document.body.appendChild = document.body.appendChild.bind(document.body);

// copy
const copyBtn = document.querySelector('[data-act="copy"]');
assert(copyBtn, 'copy buttons rendered');

// new project
click('[data-act="new-project"]');
assert(S.project.script === null && S.project.id !== S.library[0].id, 'new project resets the draft');
assert(S.library.length === 2, 'previous plan updated in library before reset');
assert(document.querySelectorAll('#stageList .stage-btn').length === 10, 'nav intact after reset');

// load a project back
clickAct('open-library');
document.querySelector('[data-act="open-project"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
assert(S.project.script !== null, 'saved project re-opened with content');

// delete with confirm
const libraryId = S.project.id;
clickAct('open-library');
const delBtn = document.querySelector('[data-act="delete-project"][data-id="' + libraryId + '"]');
delBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
assert(document.querySelector('#confirmDialog').open, 'delete asks for confirmation');
document.querySelector('#confirmOk').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
assert(!S.library.some(p => p.id === libraryId), 'project deleted after confirm');

// storage meter + install prompt plumbing
click('[data-act="stage"][data-to="export"]');
const meter = document.querySelector('#storageMeter');
assert(meter && /Browser storage: .*saved project/.test(meter.textContent), 'storage meter reports local usage');
const installEvent = new window.Event('beforeinstallprompt', { cancelable: true });
installEvent.prompt = () => { installPromptShown = true; };
installEvent.userChoice = Promise.resolve({ outcome: 'accepted' });
window.dispatchEvent(installEvent);
assert(!document.querySelector('#installBtn').hidden, 'install button appears when the browser offers it');
clickAct('install-app');
assert(installPromptShown, 'install button triggers the browser prompt');

// demo project fills every stage
click('[data-act="stage"][data-to="idea"]');
assert(document.querySelector('#demoCard').hidden, 'demo card hidden once a project has content');
clickAct('load-demo');
assert(S.project.script && S.project.storyboard && S.project.captions, 'demo generates script, storyboard and captions');
assert(S.project.editing && S.project.thumbnail && S.project.seo, 'demo generates editing, thumbnail and SEO');
assert(S.project.series && S.project.series.entries.length === 5, 'demo includes a five-Short series');
assert(Object.keys(S.project.qc.checks).length === 12, 'demo pre-ticks twelve checks');
assert(document.querySelectorAll('#stageList .stage-btn.is-done').length >= 8, 'demo completes most stages in the nav');
assert(document.querySelector('#demoCard').hidden, 'demo card hides once the project has content');
assert(S.library.some(p => p.name.indexOf('Demo') === 0), 'demo is saved into the library');

// export TXT/JSON builders
const txt = window.SFGen.exportTxt(S.project);
assert(txt.includes('SHORTSFORGE') && txt.includes('QUALITY CHECK'), 'TXT export contains sections');
assert(txt.length > 3000, 'TXT export is substantial');
const json = JSON.stringify(S.project);
assert(JSON.parse(json).meta.niche, 'JSON export round-trips');

// copy-all
click('[data-act="stage"][data-to="export"]');
clickAct('copy-all');
assert(clipboard.includes('SHORTSFORGE'), 'copy-all copies the full plan');

// reload persistence
const draftBefore = window.localStorage.getItem('shortsforge:draft:v1');
assert(draftBefore && JSON.parse(draftBefore).id === S.project.id, 'draft saved after reload-worthy changes');

console.log('\n--- console errors ---');
console.log(errors.length ? errors.join('\n') : '(none)');
if (errors.length || failures) {
  process.exitCode = 1;
  console.log('DOM SMOKE TESTS FAIL — ' + failures + ' failed assertion(s), ' + errors.length + ' console error(s)');
} else {
  console.log('DOM SMOKE TESTS PASS');
}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runTests);
} else {
  runTests();
}
