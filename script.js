/* =====================================================================
   ShortsForge — script.js
   UI controller: workflow state, localStorage persistence, rendering,
   library management, exports and event wiring.

   Depends on window.SFGen (generators.js). No frameworks, no network.
   ===================================================================== */
(function () {
  'use strict';

  const G = window.SFGen;
  const STORAGE = {
    draft: 'shortsforge:draft:v1',
    projects: 'shortsforge:projects:v1',
    prefs: 'shortsforge:prefs:v1'
  };
  const MAX_PROJECTS = 40;
  const SCHEMA = 1;

  const STAGES = [
    { id: 'idea', label: 'Idea Lab', icon: 'i-idea' },
    { id: 'hook', label: 'Hook Studio', icon: 'i-hook' },
    { id: 'script', label: 'ScriptForge', icon: 'i-script' },
    { id: 'storyboard', label: 'Storyboard', icon: 'i-storyboard' },
    { id: 'captions', label: 'Captions', icon: 'i-captions' },
    { id: 'editing', label: 'Editing', icon: 'i-editing' },
    { id: 'thumbnail', label: 'Thumbnail', icon: 'i-thumbnail' },
    { id: 'seo', label: 'SEOForge', icon: 'i-seo' },
    { id: 'qc', label: 'Quality Check', icon: 'i-qc' },
    { id: 'export', label: 'Export', icon: 'i-export' }
  ];
  const ARTIFACT_STAGES = ['script', 'storyboard', 'captions', 'editing', 'thumbnail', 'seo'];

  /* ------------------------------ DOM helpers ------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escAttr(value) {
    return esc(value).replace(/`/g, '&#96;');
  }

  function uid() {
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  function clampString(str, max) {
    const s = String(str || '');
    return s.length > max ? s.slice(0, max) : s;
  }

  /* ------------------------------ Storage ------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      console.warn('[ShortsForge] Could not read', key, err);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('[ShortsForge] Could not save', key, err);
      toast('Storage is full — export a backup and delete a few projects.', true);
      return false;
    }
  }

  const APP_VERSION = 1;

  /* ------------------------------ Project model ------------------------------ */
  function defaultMeta() {
    return {
      niche: 'science',
      topic: '',
      customTopic: '',
      audience: 'everyone',
      format: 'auto',
      duration: 30,
      tone: 'punchy',
      style: 'explainer',
      language: 'en',
      editingApp: 'capcut',
      variant: 0
    };
  }

  function createProject(name) {
    const stamp = nowISO();
    return {
      schema: SCHEMA,
      app: 'ShortsForge',
      version: APP_VERSION,
      id: uid(),
      name: name || 'Untitled Short',
      createdAt: stamp,
      updatedAt: stamp,
      stage: 'idea',
      meta: defaultMeta(),
      idea: { options: [], selected: null },
      series: null,
      hook: { type: 'all', options: [], selected: null },
      script: null,
      storyboard: null,
      captions: null,
      editing: null,
      thumbnail: null,
      seo: null,
      qc: { checks: {}, notes: '' }
    };
  }

  /**
   * Defensive normalisation for drafts, imports and older schemas.
   * Never throws on malformed input.
   */
  function normalizeProject(input) {
    const base = createProject();
    if (!input || typeof input !== 'object') return base;
    const p = Object.assign(base, input);
    p.meta = Object.assign(defaultMeta(), input.meta || {});
    p.idea = Object.assign({ options: [], selected: null }, input.idea || {});
    p.hook = Object.assign({ type: 'all', options: [], selected: null }, input.hook || {});
    p.qc = Object.assign({ checks: {}, notes: '' }, input.qc || {});
    if (!Array.isArray(p.idea.options)) p.idea.options = [];
    if (!Array.isArray(p.hook.options)) p.hook.options = [];
    if (p.series && !Array.isArray(p.series.entries)) p.series = null;
    if (!p.qc.checks || typeof p.qc.checks !== 'object') p.qc.checks = {};
    if (!STAGES.some((s) => s.id === p.stage)) p.stage = 'idea';
    if (typeof p.name !== 'string' || !p.name.trim()) p.name = 'Untitled Short';
    if (!p.id) p.id = uid();
    if (!p.createdAt) p.createdAt = nowISO();
    if (!p.updatedAt) p.updatedAt = p.createdAt;
    if (!G.DURATIONS.includes(Number(p.meta.duration))) p.meta.duration = 30;
    if (!G.NICHES[p.meta.niche]) p.meta.niche = 'science';
    if (!G.LANGUAGES[p.meta.language]) p.meta.language = 'en';
    if (!G.TONES[p.meta.tone]) p.meta.tone = 'punchy';
    if (!G.STYLES[p.meta.style]) p.meta.style = 'explainer';
    if (!G.AUDIENCES[p.meta.audience]) p.meta.audience = 'everyone';
    if (!G.EDIT_APPS[p.meta.editingApp]) p.meta.editingApp = 'capcut';
    if (!G.FORMATS[p.meta.format]) p.meta.format = 'auto';
    return p;
  }

  /* ------------------------------ State ------------------------------ */
  const state = {
    project: null,
    stage: 'idea',
    library: [],
    dirty: false,
    copyStore: Object.create(null),
    copySeq: 0,
    renamingId: null,
    search: '',
    lastSavedAt: null,
    savedToLibrary: false
  };

  /* ------------------------------ Status + toast ------------------------------ */
  let toastTimer = null;
  let saveTimer = null;

  function toast(message, isError) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-error', !!isError);
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, isError ? 4200 : 2400);
  }

  function setStatus(kind) {
    const el = $('#saveStatus');
    if (!el) return;
    el.classList.remove('is-dirty', 'is-saved');
    const text = $('.status-text', el);
    if (kind === 'dirty') {
      el.classList.add('is-dirty');
      text.textContent = 'Unsaved changes';
    } else if (kind === 'library') {
      el.classList.add('is-saved');
      text.textContent = 'Saved to library';
    } else {
      el.classList.add('is-saved');
      text.textContent = state.lastSavedAt ? 'Draft saved ' + state.lastSavedAt : 'Draft saved';
    }
  }

  function persistDraft() {
    if (!state.project) return;
    state.project.updatedAt = nowISO();
    if (writeJSON(STORAGE.draft, state.project)) {
      state.dirty = false;
      state.lastSavedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setStatus(state.savedToLibrary ? 'library' : 'draft');
    }
  }

  /** Autosave the working draft (debounced) after any change. */
  function markDirty() {
    if (!state.project) return;
    state.savedToLibrary = false;
    state.dirty = true;
    setStatus('dirty');
    scheduleDraftSave();
  }

  function scheduleDraftSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistDraft, 550);
  }

  function flushDraft() {
    clearTimeout(saveTimer);
    if (state.dirty) persistDraft();
  }

  /* ------------------------------ Clipboard + downloads ------------------------------ */
  async function copyText(text) {
    const value = String(text == null ? '' : text);
    if (!value) {
      toast('Nothing to copy yet.', true);
      return false;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        toast('Copied to clipboard');
        return true;
      }
    } catch (err) {
      /* fall through to the legacy path */
    }
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      toast(ok ? 'Copied to clipboard' : 'Copy failed — select the text manually.', !ok);
      return ok;
    } catch (err) {
      toast('Copy failed — select the text manually.', true);
      return false;
    }
  }

  function download(filename, text, mime) {
    try {
      const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('Download started: ' + filename);
    } catch (err) {
      console.error('[ShortsForge] Download failed', err);
      toast('Download failed in this browser.', true);
    }
  }

  /* ------------------------------ Copy-button registry ------------------------------ */
  function resetCopyStore() {
    state.copyStore = Object.create(null);
    state.copySeq = 0;
  }

  function copyButton(text, label, extraClass) {
    const key = 'c' + (++state.copySeq);
    state.copyStore[key] = String(text == null ? '' : text);
    return (
      '<button class="btn btn-ghost btn-sm ' + (extraClass || '') + '" data-act="copy" data-copy-key="' + key + '" type="button">' +
      '<svg class="ico" aria-hidden="true"><use href="#i-copy"/></svg> ' + esc(label || 'Copy') +
      '</button>'
    );
  }

  function copyIconButton(text, label) {
    const key = 'c' + (++state.copySeq);
    state.copyStore[key] = String(text == null ? '' : text);
    return (
      '<button class="code-copy" data-act="copy" data-copy-key="' + key + '" type="button" aria-label="' +
      escAttr(label || 'Copy') + '"><svg class="ico" aria-hidden="true"><use href="#i-copy"/></svg></button>'
    );
  }

  /* ------------------------------ Topic helpers ------------------------------ */
  function currentTopicName() {
    const p = state.project;
    if (!p) return '';
    const m = p.meta;
    if (m.customTopic || m.topic) {
      const resolved = G.resolveTopic(m);
      return resolved.topic ? resolved.topic.name : '';
    }
    if (p.idea.selected) return p.idea.selected.topic;
    const resolved = G.resolveTopic(m);
    return resolved.topic ? resolved.topic.name : '';
  }

  function currentCfg() {
    const p = state.project;
    const m = p.meta;
    let topic = m.topic;
    let customTopic = m.customTopic;
    if (!topic && !customTopic && p.idea.selected) {
      if (p.idea.selected.scaffold) customTopic = p.idea.selected.topic;
      else topic = p.idea.selected.topic;
    }
    return {
      niche: m.niche,
      topic: topic,
      customTopic: customTopic,
      audience: m.audience,
      format: m.format,
      tone: m.tone,
      style: m.style,
      language: m.language,
      duration: Number(m.duration) || 30,
      variant: Number(m.variant) || 0,
      hookText: p.hook.selected ? p.hook.selected.text : '',
      ideaTitle: p.idea.selected ? p.idea.selected.title : ''
    };
  }

  function topicLabel() {
    const p = state.project;
    if (!p.meta.topic && !p.meta.customTopic && !p.idea.selected) return 'No topic yet';
    return currentTopicName() || 'No topic yet';
  }


  /* ------------------------------ Staleness ------------------------------ */
  /** Cheap text fingerprint so regenerated scripts invalidate downstream work. */
  function signatureOf(text) {
    let h = 5381;
    const str = String(text || '');
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return String(h >>> 0);
  }

  function withSignature(script) {
    script.signature = signatureOf(script.scenes.map(function (scene) { return scene.narration; }).join('|'));
    script.builtFrom = { duration: script.duration, hook: script.hook, scenes: script.scenes.length, signature: script.signature };
    return script;
  }

  function artifactStale(stage) {
    const p = state.project;
    if (stage === 'idea') return false;
    if (stage === 'hook') {
      return !!(p.hook.selected && p.hook.selected.topic !== currentTopicName());
    }
    if (stage === 'qc') return false;
    const art = p[stage];
    if (!art) return false;
    if (art.topic && art.topic !== currentTopicName()) return true;
    if (stage === 'script') {
      if (p.hook.selected && art.hook && art.hook !== p.hook.selected.text) return true;
      if (Number(p.meta.duration) !== art.duration) return true;
      if (p.meta.tone !== art.tone || p.meta.style !== art.style || p.meta.language !== art.language) return true;
    }
    if (art.builtFrom && p.script) {
      const b = art.builtFrom;
      const script = p.script;
      if (b.duration !== script.duration || b.hook !== script.hook || b.scenes !== script.scenes.length) return true;
      if (b.signature && script.signature && b.signature !== script.signature) return true;
    }
    return false;
  }

  function qcStats() {
    const items = G.qcItems();
    const checks = (state.project.qc && state.project.qc.checks) || {};
    const passed = items.filter((i) => checks[i.id]).length;
    return { items: items, checks: checks, passed: passed, total: items.length };
  }

  function stageDone(stage) {
    const p = state.project;
    if (stage === 'export') return false;
    if (stage === 'idea') return !!(p.idea.selected) && !artifactStale('idea');
    if (stage === 'hook') return !!(p.hook.selected) && !artifactStale('hook');
    if (stage === 'qc') {
      const q = qcStats();
      return q.passed === q.total;
    }
    if (ARTIFACT_STAGES.indexOf(stage) !== -1) {
      return !!p[stage] && !artifactStale(stage);
    }
    return false;
  }

  function completedCount() {
    return STAGES.filter((s) => s.id !== 'export' && stageDone(s.id)).length;
  }

  /* ------------------------------ Select population ------------------------------ */
  function fillSelect(select, items) {
    if (!select) return;
    select.innerHTML = items
      .map(function (item) {
        return '<option value="' + escAttr(item.value) + '">' + esc(item.label) + '</option>';
      })
      .join('');
  }

  function fillTopicSelect() {
    const select = $('#ideaTopic');
    if (!select) return;
    const niche = G.getNiche(state.project.meta.niche);
    const items = [{ value: '', label: 'All curated topics (mix)' }].concat(
      niche.topics.map((t) => ({ value: t.name, label: t.name }))
    );
    fillSelect(select, items);
    const topic = state.project.meta.topic;
    select.value = niche.topics.some((t) => t.name === topic) ? topic : '';
  }

  function buildControls() {
    fillSelect($('#ideaNiche'), G.NICHE_LIST.map((n) => ({ value: n.id, label: n.label })));
    fillSelect($('#ideaAudience'), Object.keys(G.AUDIENCES).map((k) => ({ value: k, label: G.AUDIENCES[k].label })));
    fillSelect(
      $('#ideaFormat'),
      [{ value: 'auto', label: 'Auto (mix of formats)' }].concat(
        Object.keys(G.FORMATS).map((k) => ({ value: k, label: G.FORMATS[k].label }))
      )
    );
    fillSelect(
      $('#hookType'),
      [{ value: 'all', label: 'All six styles' }].concat(
        Object.keys(G.HOOK_TYPES).map((k) => ({ value: k, label: G.HOOK_TYPES[k].label }))
      )
    );
    fillSelect($('#scriptDuration'), G.DURATIONS.map((d) => ({ value: String(d), label: d + ' seconds' })));
    fillSelect($('#scriptTone'), Object.keys(G.TONES).map((k) => ({ value: k, label: G.TONES[k].label + ' — ' + G.TONES[k].desc })));
    fillSelect($('#scriptStyle'), Object.keys(G.STYLES).map((k) => ({ value: k, label: G.STYLES[k].label + ' — ' + G.STYLES[k].desc })));
    fillSelect($('#scriptLanguage'), Object.keys(G.LANGUAGES).map((k) => ({ value: k, label: G.LANGUAGES[k].label })));
    fillSelect($('#editingApp'), Object.keys(G.EDIT_APPS).map((k) => ({ value: k, label: G.EDIT_APPS[k].label + ' · ' + G.EDIT_APPS[k].platform })));
    fillTopicSelect();
  }

  function syncControls() {
    const p = state.project;
    const m = p.meta;
    $('#projectName').value = p.name;
    $('#ideaNiche').value = m.niche;
    fillTopicSelect();
    $('#ideaTopic').value = m.topic || '';
    $('#ideaAudience').value = m.audience;
    $('#ideaFormat').value = m.format;
    $('#ideaCustom').value = m.customTopic || '';
    $('#hookType').value = p.hook.type || 'all';
    $('#scriptDuration').value = String(m.duration);
    $('#scriptTone').value = m.tone;
    $('#scriptStyle').value = m.style;
    $('#scriptLanguage').value = m.language;
    $('#editingApp').value = m.editingApp;
    $('#qcNotes').value = (p.qc && p.qc.notes) || '';
    $('#hookTopicLabel').textContent = (p.idea.selected || m.topic || m.customTopic)
      ? topicLabel()
      : 'No topic selected yet — visit Idea Lab first.';
  }

  /* ------------------------------ Navigation ------------------------------ */
  function setStage(stage, opts) {
    if (!STAGES.some((s) => s.id === stage)) stage = 'idea';
    state.stage = stage;
    state.project.stage = stage;
    scheduleDraftSave();
    renderNav();
    $$('.panel').forEach(function (panel) {
      panel.hidden = panel.dataset.stage !== stage;
    });
    renderStage(stage);
    if (!opts || opts.scroll !== false) {
      const top = $('#workspace');
      if (top) {
        const y = top.getBoundingClientRect().top + window.pageYOffset - 78;
        window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
    const heading = $('#panel-' + stage + ' .panel-title');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      try { heading.focus({ preventScroll: true }); } catch (err) { /* older browsers */ }
    }
    syncHash(stage);
    renderLibraryCount();
  }

  /** Keep the URL in step with the stage so links and refreshes land in the same place. */
  function syncHash(stage) {
    const target = '#' + stage;
    if (location.hash === target) return;
    try {
      history.replaceState(null, '', target);
    } catch (err) {
      /* file:// and sandboxed frames can refuse history writes; the hash is cosmetic. */
      try { location.hash = stage; } catch (e) { /* ignore */ }
    }
  }

  function stageFromHash() {
    const raw = String(location.hash || '').replace(/^#/, '');
    return STAGES.some((s) => s.id === raw) ? raw : '';
  }

  function renderNav() {
    const list = $('#stageList');
    if (!list) return;
    list.innerHTML = STAGES.map(function (stage, index) {
      const done = stageDone(stage.id);
      const label = stage.label;
      return (
        '<li class="stage-item">' +
        '<button class="stage-btn' + (done ? ' is-done' : '') + '" data-act="stage" data-to="' + stage.id + '"' +
        (state.stage === stage.id ? ' aria-current="step"' : '') +
        ' aria-label="Step ' + (index + 1) + ': ' + escAttr(label) + '">' +
        '<span class="stage-num" aria-hidden="true">' +
        (done ? '<svg class="ico" style="width:13px;height:13px;stroke-width:2.6"><use href="#i-check"/></svg>' : index + 1) +
        '</span>' +
        '<span class="stage-label">' + esc(label) + '</span>' +
        '</button></li>'
      );
    }).join('');
    const active = list.querySelector('[aria-current="step"]');
    if (active && list.scrollWidth > list.clientWidth + 4) {
      list.scrollLeft = active.offsetLeft - list.clientWidth / 2 + active.offsetWidth / 2;
    }
    const progress = $('#stageProgress');
    if (progress) progress.textContent = completedCount() + ' / 9';
  }

  function renderLibraryCount() {
    const badge = $('#libraryCount');
    if (badge) badge.textContent = String(state.library.length);
  }

  /* ------------------------------ Render dispatcher ------------------------------ */
  function renderStage(stage) {
    resetCopyStore();
    switch (stage) {
      case 'idea': renderIdea(); renderSeries(); break;
      case 'hook': renderHook(); break;
      case 'script': renderScript(); break;
      case 'storyboard': renderStoryboard(); break;
      case 'captions': renderCaptions(); break;
      case 'editing': renderEditing(); break;
      case 'thumbnail': renderThumbnail(); break;
      case 'seo': renderSEO(); break;
      case 'qc': renderQC(); break;
      case 'export': renderExport(); break;
      default: break;
    }
    updateQcProgress();
  }

  function renderAll() {
    renderNav();
    $$('.panel').forEach(function (panel) {
      panel.hidden = panel.dataset.stage !== state.stage;
    });
    renderStage(state.stage);
    renderLibraryCount();
    syncControls();
    updateQcProgress();
  }

  /* ------------------------------ Common render pieces ------------------------------ */
  function emptyState(icon, title, text, action, actionLabel) {
    return (
      '<div class="empty-state">' +
      '<span class="empty-icon" aria-hidden="true"><svg class="ico"><use href="#' + icon + '"/></svg></span>' +
      '<p class="empty-title">' + esc(title) + '</p>' +
      '<p class="empty-text">' + esc(text) + '</p>' +
      (action
        ? '<button class="btn btn-primary btn-sm" data-act="' + escAttr(action) + '" type="button">' + esc(actionLabel) + '</button>'
        : '') +
      '</div>'
    );
  }

  function staleBanner(stage) {
    if (!artifactStale(stage)) return '';
    return (
      '<div class="card warn-card">' +
      '<h3 class="card-title">Needs a refresh</h3>' +
      '<p>This was generated for “' + esc((state.project[stage] && state.project[stage].topic) || 'an earlier idea') +
      '”. Your current topic is “' + esc(currentTopicName()) + '”. Regenerate to bring it in line.</p>' +
      '<div class="tool-actions" style="margin-top:10px">' +
      '<button class="btn btn-primary btn-sm" data-act="gen-' + stage + '" type="button">Regenerate</button>' +
      '</div></div>'
    );
  }

  function sectionIntro(title, subtitle) {
    return (
      '<div class="result-card" style="gap:6px">' +
      '<h3 class="result-title">' + esc(title) + '</h3>' +
      '<p class="result-sub">' + esc(subtitle) + '</p>' +
      '</div>'
    );
  }

  /* ------------------------------ Boot ------------------------------ */
  function init() {
    const savedPrefs = readJSON(STORAGE.prefs, {});
    const storedProjects = readJSON(STORAGE.projects, []);
    state.library = Array.isArray(storedProjects) ? storedProjects.map(normalizeProject).slice(0, MAX_PROJECTS) : [];

    const draft = readJSON(STORAGE.draft, null);
    if (draft && typeof draft === 'object') {
      state.project = normalizeProject(draft);
    } else {
      state.project = createProject();
    }
    state.stage = STAGES.some((s) => s.id === state.project.stage) ? state.project.stage : 'idea';
    const linked = stageFromHash();
    if (linked) {
      state.stage = linked;
      state.project.stage = linked;
    }

    state.savedToLibrary = state.library.some(function (p) { return p.id === state.project.id; });
    buildControls();
    bindEvents();
    renderAll();
    setStage(state.stage, { scroll: false });
    setStatus('draft');
    renderLibraryCount();

    if (savedPrefs && savedPrefs.stage && !draft && !linked) setStage(savedPrefs.stage, { scroll: false });

    window.addEventListener('hashchange', function () {
      const next = stageFromHash();
      if (next && next !== state.stage) setStage(next);
    });

    window.addEventListener('beforeunload', function () {
      if (state.dirty) persistDraft();
      writeJSON(STORAGE.prefs, { stage: state.stage });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) flushDraft();
    });

    watchInstallPrompt();
    registerServiceWorker();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:') return;
    // Skip the sandbox preview host and localhost so development reloads stay fresh.
    if (/e2b\.app$|localhost$|127\.0\.0\.1$/.test(location.hostname)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        console.warn('[ShortsForge] Service worker not registered:', err);
      });
    });
  }

  /* ------------------------------ Events ------------------------------ */
  function bindEvents() {
    document.addEventListener('click', onDocumentClick);
    $('#projectName').addEventListener('input', onProjectNameInput);
    $('#projectName').addEventListener('blur', onProjectNameBlur);

    $('#ideaNiche').addEventListener('change', function () {
      state.project.meta.niche = this.value;
      state.project.meta.topic = '';
      state.project.meta.customTopic = '';
      $('#ideaCustom').value = '';
      fillTopicSelect();
      markDirty();
      renderNav();
    });
    $('#ideaTopic').addEventListener('change', function () {
      state.project.meta.topic = this.value;
      if (this.value) {
        state.project.meta.customTopic = '';
        $('#ideaCustom').value = '';
      }
      markDirty();
    });
    $('#ideaCustom').addEventListener('input', function () {
      state.project.meta.customTopic = clampString(this.value, 80);
      if (this.value.trim()) {
        state.project.meta.topic = '';
        $('#ideaTopic').value = '';
      }
      markDirty();
    });
    $('#ideaAudience').addEventListener('change', function () {
      state.project.meta.audience = this.value;
      markDirty();
    });
    $('#ideaFormat').addEventListener('change', function () {
      state.project.meta.format = this.value;
      markDirty();
    });
    $('#hookType').addEventListener('change', function () {
      state.project.hook.type = this.value;
      markDirty();
    });
    $('#scriptDuration').addEventListener('change', function () {
      state.project.meta.duration = Number(this.value) || 30;
      afterScriptSettingsChange();
    });
    $('#scriptTone').addEventListener('change', function () {
      state.project.meta.tone = this.value;
      afterScriptSettingsChange();
    });
    $('#scriptStyle').addEventListener('change', function () {
      state.project.meta.style = this.value;
      afterScriptSettingsChange();
    });
    $('#scriptLanguage').addEventListener('change', function () {
      state.project.meta.language = this.value;
      afterScriptSettingsChange();
    });
    $('#editingApp').addEventListener('change', function () {
      state.project.meta.editingApp = this.value;
      markDirty();
    });
    $('#qcNotes').addEventListener('input', function () {
      state.project.qc.notes = clampString(this.value, 1200);
      markDirty();
    });
    $('#librarySearch').addEventListener('input', function () {
      state.search = this.value.trim().toLowerCase();
      renderLibrary();
    });
    $('#importFile').addEventListener('change', handleImportFile);
    $('#confirmDialog').addEventListener('cancel', function (e) {
      e.preventDefault();
      closeConfirm();
    });
    $('#confirmDialog').addEventListener('close', function () { resolveConfirm(false); });
  }

  function afterScriptSettingsChange() {
    markDirty();
    renderNav();
    if (state.stage === 'script') renderStage('script');
    if (state.stage === 'export') renderExport();
  }

  function onProjectNameInput() {
    state.project.name = clampString(this.value.trim() || 'Untitled Short', 70);
    markDirty();
    if (state.stage === 'export') renderExport();
  }

  function onProjectNameBlur() {
    if (!this.value.trim()) this.value = 'Untitled Short';
    state.project.name = clampString(this.value.trim() || 'Untitled Short', 70);
    markDirty();
  }

  function onDocumentClick(event) {
    const trigger = event.target.closest('[data-act]');
    if (!trigger) return;
    if (trigger.tagName === 'A') event.preventDefault();
    const act = trigger.dataset.act;
    const index = trigger.dataset.index != null ? Number(trigger.dataset.index) : null;
    const id = trigger.dataset.id || null;

    switch (act) {
      case 'stage': setStage(trigger.dataset.to); break;
      case 'gen-ideas': generateIdeas(true); break;
      case 'surprise-ideas': surpriseIdeas(); break;
      case 'gen-series': generateSeries(); break;
      case 'load-demo': loadDemoProject(); break;
      case 'install-app': installApp(); break;
      case 'download-srt': downloadCaptions('srt'); break;
      case 'download-vtt': downloadCaptions('vtt'); break;
      case 'use-idea': selectIdea(index); break;
      case 'gen-hooks': generateHookOptions(); break;
      case 'use-hook': selectHook(index); break;
      case 'gen-script': generateScript(trigger.dataset.variant === '1'); break;
      case 'gen-storyboard': generateStoryboard(); break;
      case 'gen-captions': generateCaptions(); break;
      case 'gen-editing': generateEditing(); break;
      case 'gen-thumbnail': generateThumbnail(); break;
      case 'gen-seo': generateSEO(); break;
      case 'copy': {
        const text = state.copyStore[trigger.dataset.copyKey];
        copyText(text);
        break;
      }
      case 'save': saveToLibrary(); break;
      case 'open-library': openLibrary(); break;
      case 'close-dialog': closeLibrary(); break;
      case 'new-project': startNewProject(); break;
      case 'export-txt': exportProjectTxt(); break;
      case 'export-json': exportProjectJson(); break;
      case 'copy-all': copyAll(); break;
      case 'backup-all': backupAll(); break;
      case 'import-json': $('#importFile').click(); break;
      case 'qc-all': setAllChecks(true); break;
      case 'qc-reset': resetChecks(); break;
      case 'open-project': loadProject(id); break;
      case 'rename-project': beginRename(id); break;
      case 'commit-rename': commitRename(id); break;
      case 'duplicate-project': duplicateProject(id); break;
      case 'delete-project': deleteProject(id); break;
      case 'export-project-txt': exportLibraryTxt(id); break;
      case 'export-project-json': exportLibraryJson(id); break;
      case 'close-confirm': closeConfirm(); break;
      default: break;
    }
  }

  /* confirm dialog plumbing */
  let confirmResolver = null;
  let confirmAction = null;

  function askConfirm(options) {
    const dialog = $('#confirmDialog');
    $('#confirmTitle').textContent = options.title || 'Are you sure?';
    $('#confirmBody').textContent = options.body || 'This action cannot be undone.';
    const ok = $('#confirmOk');
    ok.textContent = options.ok || 'Confirm';
    ok.className = 'btn btn-sm ' + (options.danger === false ? 'btn-primary' : 'btn-danger');
    confirmAction = options.onOk || null;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else if (window.confirm(options.title + '\n\n' + options.body)) { if (options.onOk) options.onOk(); }
    return new Promise(function (resolve) { confirmResolver = resolve; });
  }

  function resolveConfirm(value) {
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(value);
    }
  }

  function closeConfirm() {
    const dialog = $('#confirmDialog');
    if (dialog && dialog.open) dialog.close();
    resolveConfirm(false);
  }

  document.addEventListener('click', function (event) {
    if (event.target.closest('#confirmOk')) {
      const fn = confirmAction;
      confirmAction = null;
      closeConfirm();
      if (typeof fn === 'function') fn();
    }
  });

  /* =====================================================================
     RENDERERS — one per workflow stage
     ===================================================================== */

  function selectionEquals(a, b) {
    if (!a || !b) return false;
    return a.title === b.title && a.topic === b.topic;
  }

  function hookSelected(hook) {
    return !!(state.project.hook.selected && state.project.hook.selected.text === hook.text);
  }

  /* ------------------------------ 1. Idea Lab ------------------------------ */
  function renderIdea() {
    const el = $('#ideaResults');
    if (!el) return;
    const p = state.project;
    const demoCard = $('#demoCard');
    if (demoCard) {
      const touched = !!(p.script || p.storyboard || p.captions || p.thumbnail || p.seo || (p.idea.options || []).length || p.qc.notes);
      demoCard.hidden = touched;
    }
    const options = p.idea.options || [];
    if (!options.length) {
      el.innerHTML = emptyState(
        'i-idea',
        'No ideas on the table yet',
        'Choose a niche (and optionally one topic), then generate six angles with a curated fact behind each one.',
        'gen-ideas',
        'Generate ideas'
      );
      return;
    }
    const hasScaffold = options.some((o) => o.scaffold);
    const cards = options.map(function (idea, i) {
      const selected = selectionEquals(p.idea.selected, idea);
      const copy = idea.title + '\n' + idea.topic + ' · ' + idea.formatLabel + '\n\nAngle: ' + idea.angleLine + '\nWhy it works: ' + idea.why + '\nFact to build on: ' + idea.fact;
      return (
        '<article class="result-card' + (selected ? ' is-selected' : '') + '">' +
        '<div class="result-top"><div>' +
        '<h3 class="result-title">' + esc(idea.title) + '</h3>' +
        '<p class="result-sub">' + esc(idea.formatLabel) + ' · ' + esc(idea.topic) + ' · for ' + esc((G.AUDIENCES[idea.audience] || {}).label || 'everyone') + '</p>' +
        '</div><span class="badge badge-brand">Idea ' + (i + 1) + '</span></div>' +
        '<div class="result-body">' +
        '<p><strong>Angle.</strong> ' + esc(idea.angleLine) + '</p>' +
        '<p><strong>Build it on.</strong> ' + esc(idea.fact) + '</p>' +
        '<p class="muted">' + esc(idea.why) + '</p>' +
        '</div>' +
        '<div class="result-foot">' +
        '<button class="btn ' + (selected ? 'btn-ghost' : 'btn-primary') + ' btn-sm" data-act="use-idea" data-index="' + i + '" type="button">' +
        (selected ? 'Selected' : 'Use this idea') + '</button>' +
        copyButton(copy, 'Copy') +
        '</div></article>'
      );
    }).join('');
    el.innerHTML =
      (hasScaffold
        ? '<div class="card warn-card"><h3 class="card-title">Scaffold mode</h3><p>You are on a custom topic. Fact lines are research prompts, not verified claims — swap in your own sourced facts before you record.</p></div>'
        : '') +
      '<div class="results results-grid">' + cards + '</div>';
  }

  /* ------------------------------ Demo project ------------------------------ */
  /** Load a fully generated project so first-time visitors can see every stage. */
  function loadDemoProject() {
    const previous = state.project;
    if (previous && (previous.script || previous.storyboard || previous.captions || previous.thumbnail || previous.seo || (previous.idea.options || []).length)) {
      persistToLibrary({ silent: true });
    }

    const demo = createProject('Demo · The Moon in 55 seconds');
    demo.meta = Object.assign(defaultMeta(), {
      niche: 'space',
      topic: 'The Moon',
      customTopic: '',
      audience: 'beginners',
      format: 'explainer',
      tone: 'cinematic',
      style: 'explainer',
      language: 'en',
      editingApp: 'capcut',
      duration: 55,
      variant: 1
    });
    state.project = demo;

    function stamp(artifact, script) {
      artifact.topic = currentTopicName();
      artifact.builtFrom = {
        duration: script.duration,
        hook: script.hook,
        scenes: script.scenes.length,
        signature: script.signature
      };
      return artifact;
    }

    demo.idea.options = G.generateIdeas(currentCfg());
    demo.idea.selected = demo.idea.options[0];
    demo.series = G.seriesPlan(currentCfg());
    demo.hook.options = G.generateHooks(currentCfg(), 'all', 6);
    demo.hook.selected = demo.hook.options[0];

    const script = G.generateScript(currentCfg());
    script.topic = currentTopicName();
    withSignature(script);
    demo.script = script;

    demo.storyboard = stamp(G.generateStoryboard(currentCfg(), script), script);
    demo.captions = stamp(G.generateCaptions(currentCfg(), script), script);
    demo.editing = stamp(G.editingPlan(currentCfg(), demo.meta.editingApp, script), script);
    demo.thumbnail = stamp(G.generateThumbnail(currentCfg(), script, demo.idea.selected.title), script);
    demo.seo = stamp(G.generateSEO(currentCfg(), script), script);

    G.qcItems().forEach(function (item, index) {
      if (index < 12) demo.qc.checks[item.id] = true;
    });
    demo.qc.notes = 'Demo project: the first twelve checks are pre-ticked to show how the summary reads. Untick them and run your own pass before uploading.';

    state.project = demo;
    state.stage = 'idea';
    persistToLibrary({ silent: true });
    renderAll();
    setStage('idea');
    $('#projectName').value = demo.name;
    toast('Demo loaded — all ten stages are filled. Your previous draft was kept in the library.');
  }

  /* ------------------------------ Install prompt ------------------------------ */
  let installPromptEvent = null;

  function installApp() {
    if (!installPromptEvent) {
      toast('Use your browser menu → “Install app” or “Add to Home screen”.');
      return;
    }
    installPromptEvent.prompt();
    installPromptEvent.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') toast('Installing ShortsForge…');
      installPromptEvent = null;
      const button = $('#installBtn');
      if (button) button.hidden = true;
    });
  }

  function watchInstallPrompt() {
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      installPromptEvent = event;
      const button = $('#installBtn');
      if (button) button.hidden = false;
    });
    window.addEventListener('appinstalled', function () {
      installPromptEvent = null;
      const button = $('#installBtn');
      if (button) button.hidden = true;
      toast('Installed — ShortsForge now opens full-screen and works offline.');
    });
  }

  /* ------------------------------ Series planner ------------------------------ */
  function renderSeries() {
    const el = $('#seriesResults');
    if (!el) return;
    const series = state.project.series;
    if (!series || !series.entries || !series.entries.length) {
      el.innerHTML = '';
      return;
    }
    const stale = series.topic && series.topic !== currentTopicName();
    const cards = series.entries
      .map(function (entry) {
        const copy =
          'Short ' + entry.n + ' — ' + entry.title + '\n' +
          entry.role + ' · ' + entry.format + ' · ' + entry.duration + 's\n\n' +
          'Brief: ' + entry.brief + '\n' +
          'Open with: ' + entry.hook + '\n' +
          'Why it works: ' + entry.why;
        return (
          '<article class="result-card">' +
          '<div class="result-top"><div>' +
          '<h3 class="result-title">' + esc(entry.title) + '</h3>' +
          '<p class="result-sub">Short ' + entry.n + ' · ' + esc(entry.role) + ' · ' + esc(entry.format) + ' · ' + entry.duration + 's</p>' +
          '</div><span class="badge badge-muted">' + esc(entry.role) + '</span></div>' +
          '<div class="result-body">' +
          '<p><strong>Shoot this.</strong> ' + esc(entry.brief) + '</p>' +
          '<p><strong>Open with.</strong> ' + esc(entry.hook) + '</p>' +
          '<p class="muted">' + esc(entry.why) + '</p>' +
          '</div>' +
          '<div class="result-foot">' + copyButton(copy, 'Copy') + '</div>' +
          '</article>'
        );
      })
      .join('');

    el.innerHTML =
      '<div class="card series-head">' +
      '<div class="series-head-row">' +
      '<div><h3 class="card-title">Five-Short series · ' + esc(series.topic) + '</h3>' +
      '<p class="card-body">' + esc(series.note) + '</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="gen-series">' +
      '<svg class="ico" aria-hidden="true"><use href="#i-series"/></svg> Rebuild series</button>' +
      '</div>' +
      (stale
        ? '<p class="series-stale">This series was built for “' + esc(series.topic) + '”. Your current topic is “' + esc(currentTopicName()) + '” — rebuild it to match.</p>'
        : '') +
      '</div>' +
      '<div class="results results-grid">' + cards + '</div>';
  }

  function generateSeries() {
    const p = state.project;
    p.series = G.seriesPlan(currentCfg());
    afterChange('idea', 'Five linked Shorts mapped — each one reuses a curated fact from this topic.');
  }

  function downloadCaptions(kind) {
    const p = state.project;
    if (!p.captions || artifactStale('captions')) {
      toast('Generate captions first — the file is built from the estimated timings.', true);
      return;
    }
    const text = kind === 'srt' ? G.captionsSrt(p.captions) : G.captionsVtt(p.captions);
    if (!text) {
      toast('No caption timings yet — generate captions first.', true);
      return;
    }
    const base = G.slug(p.name || 'shortsforge');
    const mime = kind === 'srt' ? 'application/x-subrip;charset=utf-8' : 'text/vtt;charset=utf-8';
    download(base + '-captions.' + kind, text, mime);
    toast('.' + kind + ' downloaded — timings are estimates, re-sync before publishing.');
  }

  /* ------------------------------ 2. Hook Studio ------------------------------ */
  function renderHook() {
    const el = $('#hookResults');
    if (!el) return;
    const p = state.project;
    const options = p.hook.options || [];
    $('#hookTopicLabel').textContent = p.idea.selected || p.meta.topic || p.meta.customTopic
      ? topicLabel()
      : 'No topic selected yet — visit Idea Lab first.';

    if (!options.length) {
      el.innerHTML = emptyState(
        'i-hook',
        'No hooks yet',
        'Generate six opening lines written for retention in the first three seconds.',
        'gen-hooks',
        'Generate hooks'
      );
      return;
    }
    const cards = options.map(function (hook, i) {
      const selected = hookSelected(hook);
      const fast = hook.seconds <= 3.4;
      return (
        '<article class="result-card' + (selected ? ' is-selected' : '') + '">' +
        '<div class="result-top"><div>' +
        '<p class="hook-line">&ldquo;' + esc(hook.text) + '&rdquo;</p>' +
        '<p class="result-sub">' + esc(hook.typeDesc) + '</p>' +
        '</div><span class="badge badge-cyan">' + esc(hook.typeLabel) + '</span></div>' +
        '<div class="result-body">' +
        '<p><span class="badge ' + (fast ? 'badge-ok' : 'badge-amber') + '">≈ ' + hook.seconds + 's · ' + hook.words + ' words</span></p>' +
        '<p><strong>Why it works.</strong> ' + esc(hook.why) + '</p>' +
        '<p><strong>Delivery.</strong> ' + esc(hook.delivery) + '</p>' +
        '<p><strong>Frame one.</strong> ' + esc(hook.firstFrame) + '</p>' +
        '</div>' +
        '<div class="result-foot">' +
        '<button class="btn ' + (selected ? 'btn-ghost' : 'btn-primary') + ' btn-sm" data-act="use-hook" data-index="' + i + '" type="button">' +
        (selected ? 'Selected' : 'Use this hook') + '</button>' +
        copyButton(hook.text, 'Copy line') +
        '</div></article>'
      );
    }).join('');
    el.innerHTML = staleBanner('hook') + '<div class="results results-grid">' + cards + '</div>';
  }

  /* ------------------------------ 3. ScriptForge ------------------------------ */
  function scriptToText(s) {
    const lines = [];
    lines.push('SCRIPT — ' + s.title);
    lines.push(s.duration + 's · ' + s.scenes.length + ' scenes · ' + s.totalWords + ' words · ' + s.toneLabel + ' · ' + s.styleLabel + ' · ' + s.languageLabel);
    lines.push('');
    s.scenes.forEach(function (scene) {
      lines.push('SCENE ' + scene.n + ' — ' + scene.beatLabel.toUpperCase() + ' · ' + scene.timecode + ' (' + scene.dur + 's)');
      lines.push('  Narration: ' + scene.narration);
      lines.push('  Caption:   ' + scene.caption);
      lines.push('  Visual:    ' + scene.visual);
      lines.push('  Camera:    ' + scene.camera);
      lines.push('  SFX:       ' + scene.sfx);
      lines.push('  Music:     ' + scene.music);
      lines.push('  Transition:' + scene.transition);
      lines.push('');
    });
    return lines.join('\n');
  }

  function renderScript() {
    const el = $('#scriptResults');
    if (!el) return;
    const s = state.project.script;
    if (!s) {
      el.innerHTML = emptyState(
        'i-script',
        'The page is blank',
        'Pick a duration, tone and style — then get a full scene-by-scene script with narration, visuals, captions, SFX and transitions.',
        'gen-script',
        'Write script'
      );
      return;
    }
    const overBudget = s.totalWords > s.wordBudget * 1.2;
    const summary =
      '<div class="result-card">' +
      '<div class="result-top"><div>' +
      '<h3 class="result-title">' + esc(s.title) + '</h3>' +
      '<p class="result-sub">' + esc(s.topic) + ' · ' + s.scenes.length + ' scenes</p>' +
      '</div><span class="badge badge-brand">' + s.duration + 's script</span></div>' +
      '<div class="tag-row">' +
      '<span class="badge badge-muted">' + esc(s.toneLabel) + '</span>' +
      '<span class="badge badge-muted">' + esc(s.styleLabel) + '</span>' +
      '<span class="badge badge-muted">' + esc(s.languageLabel) + '</span>' +
      '<span class="badge badge-muted">' + esc((G.AUDIENCES[s.audience] || {}).label || s.audience) + '</span>' +
      '</div>' +
      '<div class="result-body">' +
      '<p><strong>Word budget.</strong> ' + s.totalWords + ' words written vs ' + s.wordBudget + ' target at ~' + G.WPS + ' words/second' +
      (overBudget ? ' — trim about ' + (s.totalWords - s.wordBudget) + ' words to keep the pace.' : ' — fits the cut.') + '</p>' +
      '<p><strong>Hook.</strong> ' + esc(s.hook) + '</p>' +
      '<p><strong>Tone tip.</strong> ' + esc(s.toneTip) + '</p>' +
      '</div>' +
      '<div class="result-foot">' + copyButton(scriptToText(s), 'Copy full script') +
      '<button class="btn btn-ghost btn-sm" data-act="gen-script" data-variant="1" type="button">Regenerate</button></div>' +
      '</div>';

    const notes = s.notes && s.notes.length
      ? '<div class="card info-card"><h3 class="card-title">Before you record</h3><ul class="info-list">' +
        s.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') +
        '</ul></div>'
      : '';

    const scenes = s.scenes.map(function (scene) {
      const dir = s.dir === 'rtl' ? ' dir="rtl"' : '';
      const flag = scene.wordStatus === 'long'
        ? '<span class="word-flag long">a little long — trim</span>'
        : scene.wordStatus === 'short'
          ? '<span class="word-flag short">room to add detail</span>'
          : '';
      const copy = 'Scene ' + scene.n + ' (' + scene.timecode + ')\nNarration: ' + scene.narration + '\nCaption: ' + scene.caption + '\nVisual: ' + scene.visual + '\nCamera: ' + scene.camera + '\nSFX: ' + scene.sfx + '\nMusic: ' + scene.music + '\nTransition: ' + scene.transition;
      return (
        '<article class="result-card scene-card">' +
        '<header class="scene-head">' +
        '<span class="scene-no" aria-hidden="true">' + scene.n + '</span>' +
        '<span class="badge badge-cyan">' + esc(scene.beatLabel) + '</span>' +
        '<span class="badge badge-muted">' + scene.dur + 's</span>' +
        flag +
        '<span class="scene-time">' + esc(scene.timecode) + '</span>' +
        '</header>' +
        '<div class="scene-grid">' +
        '<div class="kv" style="grid-column:1/-1"><span class="kv-label">Narration</span><div class="kv-value"' + dir + '>' + esc(scene.narration) + '</div></div>' +
        '<div class="kv"><span class="kv-label">On-screen caption</span><div class="kv-value"' + dir + '>' + esc(scene.caption) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Visual</span><div class="kv-value">' + esc(scene.visual) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Camera</span><div class="kv-value">' + esc(scene.camera) + '</div></div>' +
        '<div class="kv"><span class="kv-label">SFX</span><div class="kv-value">' + esc(scene.sfx) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Music</span><div class="kv-value">' + esc(scene.music) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Transition</span><div class="kv-value">' + esc(scene.transition) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Words</span><div class="kv-value">' + scene.words + ' / ' + scene.wordTarget + ' target</div></div>' +
        '</div>' +
        '<div class="result-foot">' + copyButton(copy, 'Copy scene') + '</div>' +
        '</article>'
      );
    }).join('');

    el.innerHTML = staleBanner('script') + summary + notes + '<div class="results">' + scenes + '</div>';
  }

  /* ------------------------------ 4. Storyboard ------------------------------ */
  function renderStoryboard() {
    const el = $('#storyboardResults');
    if (!el) return;
    const sb = state.project.storyboard;
    if (!sb) {
      el.innerHTML = emptyState(
        'i-storyboard',
        'No frames yet',
        'Turn your script into scene cards with image prompts, camera moves, overlays, SFX and transitions.',
        'gen-storyboard',
        'Build storyboard'
      );
      return;
    }
    const copyAll = sb.scenes.map(function (s) { return 'Scene ' + s.n + ' — ' + s.timecode + '\n' + s.prompt; }).join('\n\n');
    const head =
      '<div class="result-card">' +
      '<div class="result-top"><div><h3 class="result-title">Storyboard</h3>' +
      '<p class="result-sub">' + esc(sb.aspect) + ' · ' + esc(sb.resolution) + ' · ' + esc(sb.fps) + ' · ' + sb.scenes.length + ' frames</p></div>' +
      '<span class="badge badge-brand">' + esc(sb.aspect) + '</span></div>' +
      '<div class="result-body"><p><strong>Grade.</strong> ' + esc(sb.palette) + ' · ' + esc(sb.lighting) + '</p></div>' +
      '<div class="result-foot">' + copyButton(copyAll, 'Copy all prompts') + '</div></div>';

    const notes = '<div class="card info-card"><h3 class="card-title">Prompt notes</h3><ul class="info-list">' +
      sb.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';

    const cards = sb.scenes.map(function (s) {
      const copy = s.prompt + '\n\nCamera: ' + s.camera + '\nVoiceover: ' + s.vo + '\nOverlay: ' + s.overlay + '\nSFX: ' + s.sfx + '\nMusic: ' + s.music + '\nTransition: ' + s.transition;
      return (
        '<article class="result-card scene-card">' +
        '<header class="scene-head"><span class="scene-no" aria-hidden="true">' + s.n + '</span>' +
        '<span class="badge badge-cyan">' + esc(s.beatLabel) + '</span>' +
        '<span class="badge badge-muted">' + s.dur + 's</span>' +
        '<span class="scene-time">' + esc(s.timecode) + '</span></header>' +
        '<div class="code-block">' + esc(s.prompt) + copyIconButton(s.prompt, 'Copy image prompt') + '</div>' +
        '<div class="scene-grid">' +
        '<div class="kv"><span class="kv-label">Camera</span><div class="kv-value">' + esc(s.camera) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Voiceover</span><div class="kv-value">' + esc(s.vo) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Overlay</span><div class="kv-value">' + esc(s.overlay) + '</div></div>' +
        '<div class="kv"><span class="kv-label">SFX</span><div class="kv-value">' + esc(s.sfx) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Music</span><div class="kv-value">' + esc(s.music) + '</div></div>' +
        '<div class="kv"><span class="kv-label">Transition</span><div class="kv-value">' + esc(s.transition) + '</div></div>' +
        '</div>' +
        '<div class="result-foot">' + copyButton(copy, 'Copy scene') + '</div>' +
        '</article>'
      );
    }).join('');

    el.innerHTML = staleBanner('storyboard') + head + notes + '<div class="results">' + cards + '</div>';
  }

  /* ------------------------------ 5. Captions ------------------------------ */
  function marked(text) {
    return esc(text).replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
  }

  function captionBlock(title, subtitle, lines, copyLabel, renderLine) {
    const body = lines && lines.length
      ? (renderLine || function (line) { return '<div class="caption-line"><span>' + esc(line) + '</span></div>'; })
      : function () { return '<p class="muted">Nothing here yet.</p>'; };
    return (
      '<article class="result-card caption-block">' +
      '<div class="result-top"><div><h3 class="result-title">' + esc(title) + '</h3>' +
      '<p class="result-sub">' + esc(subtitle) + '</p></div>' +
      copyButton((lines || []).join('\n'), copyLabel || 'Copy') +
      '</div>' +
      '<div class="caption-lines">' +
      (lines && lines.length ? lines.map(body).join('') : '<p class="muted">Nothing here yet.</p>') +
      '</div></article>'
    );
  }

  function renderCaptions() {
    const el = $('#captionsResults');
    if (!el) return;
    const c = state.project.captions;
    if (!c) {
      el.innerHTML = emptyState(
        'i-captions',
        'No captions yet',
        'Generate subtitle drafts, punch captions, highlighted keywords and emoji variants from your script.',
        'gen-captions',
        'Generate captions'
      );
      return;
    }
    const timingBlock =
      '<article class="result-card caption-block">' +
      '<div class="result-top"><div><h3 class="result-title">Estimated timing</h3>' +
      '<p class="result-sub">Word-count estimate — not audio-synced</p></div>' +
      copyButton(c.timingText, 'Copy SRT-style list') + '</div>' +
      '<div class="caption-lines">' +
      c.timing.map(function (t) {
        return '<div class="caption-line"><span class="tc">' + esc(t.tc) + '</span><span>' + esc(t.text) + '</span></div>';
      }).join('') +
      '</div>' +
      '<p class="hint">' + esc(c.disclaimer) + '</p>' +
      '</article>';

    const keywordBlock =
      '<article class="result-card caption-block">' +
      '<div class="result-top"><div><h3 class="result-title">Highlighted keywords</h3>' +
      '<p class="result-sub">Bold one or two words per line</p></div>' +
      copyButton(c.highlightedText, 'Copy') + '</div>' +
      '<div class="caption-lines">' +
      c.highlighted.map(function (line) {
        return '<div class="caption-line"><span>' + marked(line) + '</span></div>';
      }).join('') +
      '</div>' +
      '<div class="tag-row">' + c.keywords.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') + '</div>' +
      '</article>';

    const styleCard =
      '<div class="card info-card"><h3 class="card-title">Caption style rules</h3><ul class="info-list">' +
      c.styleNotes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';

    el.innerHTML =
      staleBanner('captions') +
      '<div class="results results-grid">' +
      captionBlock('Subtitle draft', 'Split at 42 characters per line', c.draft, 'Copy subtitles') +
      captionBlock('Short-form punch captions', '2–5 words per card, uppercase energy', c.punchy, 'Copy punch captions',
        function (line) { return '<div class="caption-line"><span>' + esc(line) + '</span></div>'; }) +
      captionBlock('Emoji-enhanced', 'One emoji per line, no spam', c.emoji, 'Copy emoji captions') +
      keywordBlock +
      '</div>' +
      timingBlock +
      styleCard;
  }

  /* ------------------------------ 6. Editing ------------------------------ */
  function editingToText(plan) {
    const out = ['EDITING PLAN — ' + plan.appLabel + ' (' + plan.platform + ')', ''];
    plan.sections.forEach(function (sec) {
      out.push(sec.title);
      sec.steps.forEach(function (step) { out.push('  • ' + step); });
      out.push('');
    });
    out.push('Tips:');
    plan.tips.forEach(function (t) { out.push('  • ' + t); });
    return out.join('\n');
  }

  function renderEditing() {
    const el = $('#editingResults');
    if (!el) return;
    const plan = state.project.editing;
    if (!plan) {
      el.innerHTML = emptyState(
        'i-editing',
        'No edit plan yet',
        'Choose your editing app and get cuts, zooms, shakes, colour grade, sound design, subtitle placement and export settings.',
        'gen-editing',
        'Build edit plan'
      );
      return;
    }
    const head =
      '<div class="result-card">' +
      '<div class="result-top"><div><h3 class="result-title">' + esc(plan.appLabel) + ' edit plan</h3>' +
      '<p class="result-sub">' + esc(plan.platform) + ' · ' + esc(plan.difficulty) + ' · ' + plan.sections.length + ' sections</p></div>' +
      '<span class="badge badge-brand">' + esc(plan.appLabel) + '</span></div>' +
      '<div class="result-foot">' + copyButton(editingToText(plan), 'Copy full plan') +
      '<button class="btn btn-ghost btn-sm" data-act="gen-editing" type="button">Rebuild</button></div></div>';

    const sections = plan.sections.map(function (sec) {
      return (
        '<article class="result-card">' +
        '<h3 class="result-title" style="font-size:14.5px">' + esc(sec.title) + '</h3>' +
        '<ol class="steps">' + sec.steps.map(function (step) { return '<li>' + esc(step) + '</li>'; }).join('') + '</ol>' +
        '</article>'
      );
    }).join('');

    const tips = '<div class="card info-card"><h3 class="card-title">Edit tips</h3><ul class="info-list">' +
      plan.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';

    el.innerHTML = staleBanner('editing') + head + '<div class="results results-grid">' + sections + '</div>' + tips;
  }

  /* ------------------------------ 7. Thumbnail ------------------------------ */
  function renderThumbnail() {
    const el = $('#thumbnailResults');
    if (!el) return;
    const t = state.project.thumbnail;
    if (!t) {
      el.innerHTML = emptyState(
        'i-thumbnail',
        'No cover prompt yet',
        'Build a detailed 9:16 image prompt with subject, background, composition, lighting, palette and expression.',
        'gen-thumbnail',
        'Build thumbnail prompt'
      );
      return;
    }
    const rows = [
      ['Main subject', t.subject],
      ['Background', t.background],
      ['Composition', t.composition],
      ['Lighting', t.lighting],
      ['Colour palette', t.palette],
      ['Camera angle', t.camera],
      ['Expression', t.expression]
    ];
    el.innerHTML =
      staleBanner('thumbnail') +
      '<div class="results results-grid">' +
      '<article class="result-card" style="grid-column:1/-1">' +
      '<div class="result-top"><div><h3 class="result-title">Headline options</h3>' +
      '<p class="result-sub">Three or four words, readable at 120 px</p></div>' +
      '<span class="badge badge-amber">' + esc(t.headline) + '</span></div>' +
      '<div class="tag-row">' + t.texts.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="kv" style="margin-top:6px"><span class="kv-label">Image prompt</span></div>' +
      '<div class="code-block">' + esc(t.prompt) + copyIconButton(t.prompt, 'Copy image prompt') + '</div>' +
      '<div class="result-foot">' + copyButton(t.prompt, 'Copy prompt') + copyButton(t.negative, 'Copy negative prompt') + '</div>' +
      '</article>' +
      '<article class="result-card"><h3 class="result-title" style="font-size:14.5px">Prompt anatomy</h3>' +
      rows.map(function (r) { return '<div class="kv"><span class="kv-label">' + esc(r[0]) + '</span><div class="kv-value">' + esc(r[1]) + '</div></div>'; }).join('') +
      '</article>' +
      '<article class="result-card"><h3 class="result-title" style="font-size:14.5px">Negative prompt</h3>' +
      '<div class="code-block">' + esc(t.negative) + copyIconButton(t.negative, 'Copy negative prompt') + '</div>' +
      '<ul class="info-list">' + t.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      '</article>' +
      '</div>';
  }

  /* ------------------------------ 8. SEO ------------------------------ */
  function renderSEO() {
    const el = $('#seoResults');
    if (!el) return;
    const seo = state.project.seo;
    if (!seo) {
      el.innerHTML = emptyState(
        'i-seo',
        'No metadata yet',
        'Generate titles with character counts, three description lengths, tags, hashtags, pinned comments and search phrases.',
        'gen-seo',
        'Generate metadata'
      );
      return;
    }
    const titleCard =
      '<article class="result-card" style="grid-column:1/-1">' +
      '<div class="result-top"><div><h3 class="result-title">Title options</h3>' +
      '<p class="result-sub">Mobile shows roughly 60–70 characters. Keep the promise first.</p></div>' +
      '<span class="badge badge-cyan">' + seo.titles.length + ' options</span></div>' +
      '<div class="caption-lines">' +
      seo.titles.map(function (t) {
        return '<div class="caption-line"><span class="tc">' + t.length + ' ch</span><span>' + esc(t.text) + '</span>' +
          copyIconButton(t.text, 'Copy title') + '</div>';
      }).join('') +
      '</div></article>';

    const descCard =
      '<article class="result-card" style="grid-column:1/-1">' +
      '<div class="result-top"><div><h3 class="result-title">Descriptions</h3>' +
      '<p class="result-sub">Short / standard / rich — pick one and add your sources</p></div></div>' +
      '<div class="kv"><span class="kv-label">Short</span></div>' +
      '<div class="code-block">' + esc(seo.description.short) + copyIconButton(seo.description.short, 'Copy short description') + '</div>' +
      '<div class="kv"><span class="kv-label">Standard</span></div>' +
      '<div class="code-block">' + esc(seo.description.standard) + copyIconButton(seo.description.standard, 'Copy standard description') + '</div>' +
      '<div class="kv"><span class="kv-label">Rich</span></div>' +
      '<div class="code-block">' + esc(seo.description.rich) + copyIconButton(seo.description.rich, 'Copy rich description') + '</div>' +
      '</article>';

    const tagsCard =
      '<article class="result-card">' +
      '<div class="result-top"><div><h3 class="result-title">Tags</h3>' +
      '<p class="result-sub">' + seo.tagCharCount + ' / 500 characters</p></div>' +
      copyButton(seo.tagString, 'Copy tags') + '</div>' +
      '<div class="tag-row">' + seo.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="kv"><span class="kv-label">Hashtags</span></div>' +
      '<div class="tag-row">' + seo.hashtags.map(function (h) { return '<span class="tag">' + esc(h) + '</span>'; }).join('') + '</div>' +
      '</article>';

    const extrasCard =
      '<article class="result-card">' +
      '<h3 class="result-title" style="font-size:14.5px">Pinned comment ideas</h3>' +
      '<div class="caption-lines">' + seo.pinned.map(function (c) {
        return '<div class="caption-line"><span>' + esc(c) + '</span>' + copyIconButton(c, 'Copy comment') + '</div>';
      }).join('') + '</div>' +
      '<div class="kv"><span class="kv-label">Search phrases</span></div>' +
      '<ul class="info-list">' + seo.searchPhrases.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      '</article>';

    const notesCard =
      '<div class="card warn-card"><h3 class="card-title">Metadata notes</h3><ul class="info-list">' +
      seo.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';

    el.innerHTML = staleBanner('seo') + '<div class="results results-grid">' + titleCard + descCard + tagsCard + extrasCard + '</div>' + notesCard;
  }

  /* ------------------------------ 9. Quality check ------------------------------ */
  function renderQC() {
    const el = $('#qcResults');
    if (!el) return;
    const p = state.project;
    const checks = p.qc.checks || {};
    const hints = G.qcAutoHints({
      script: artifactStale('script') ? null : p.script,
      storyboard: artifactStale('storyboard') ? null : p.storyboard,
      captions: artifactStale('captions') ? null : p.captions,
      seo: artifactStale('seo') ? null : p.seo,
      thumbnail: artifactStale('thumbnail') ? null : p.thumbnail
    });
    const groups = G.QC_GROUPS.map(function (group) {
      const done = group.items.filter((i) => checks[i.id]).length;
      return (
        '<article class="result-card qc-group">' +
        '<h3 class="qc-group-title"><span>' + esc(group.title) + '</span><span>' + done + ' / ' + group.items.length + '</span></h3>' +
        group.items.map(function (item) {
          const checked = !!checks[item.id];
          const hint = hints[item.id];
          return (
            '<label class="qc-item' + (checked ? ' is-done' : '') + '">' +
            '<input type="checkbox" data-qc="' + item.id + '"' + (checked ? ' checked' : '') + '>' +
            '<span class="qc-box" aria-hidden="true"><svg class="ico"><use href="#i-check"/></svg></span>' +
            '<span><span class="qc-label">' + esc(item.label) + '</span>' +
            '<span class="qc-hint">' + esc(item.hint) + '</span>' +
            (hint ? '<span class="qc-auto">' + esc(hint) + '</span>' : '') +
            '</span></label>'
          );
        }).join('') +
        '</article>'
      );
    }).join('');
    el.innerHTML = '<div class="results results-grid">' + groups + '</div>';
  }

  function updateQcProgress() {
    const stats = qcStats();
    const count = $('#qcCount');
    const bar = $('#qcBar');
    const fill = $('#qcBarFill');
    if (count) count.textContent = stats.passed + ' of ' + stats.total + ' checks passed';
    if (fill) fill.style.width = Math.round((stats.passed / stats.total) * 100) + '%';
    if (bar) {
      bar.setAttribute('aria-valuenow', String(stats.passed));
      bar.setAttribute('aria-valuemax', String(stats.total));
    }
  }

  /* ------------------------------ 10. Export ------------------------------ */
  function renderExport() {
    const el = $('#exportSummary');
    if (!el) return;
    const p = state.project;
    const complete = G.completeness(p);
    const stats = qcStats();
    const doneStages = STAGES.filter((s) => s.id !== 'export' && stageDone(s.id));
    const name = p.name || 'Untitled Short';
    el.innerHTML =
      '<div class="card">' +
      '<div class="result-top"><div><h3 class="result-title" style="font-size:16px">' + esc(name) + '</h3>' +
      '<p class="result-sub">' + esc(topicLabel()) + ' · ' + (p.meta.duration || 30) + 's · ' +
      esc((G.TONES[p.meta.tone] || {}).label || '') + ' · ' + esc((G.LANGUAGES[p.meta.language] || {}).label || '') + '</p></div>' +
      '<span class="badge ' + (doneStages.length >= 7 ? 'badge-ok' : 'badge-amber') + '">' + doneStages.length + ' / 9 stages</span></div>' +
      '<p class="card-body" style="margin-top:8px">' +
      (doneStages.length >= 7
        ? 'Your plan is production-ready. Export the TXT for the shoot day and the JSON as a backup.'
        : 'Keep going — ' + (9 - doneStages.length) + ' stages still need output. You can export at any time; missing sections are marked in the file.') +
      '</p>' +
      '<div class="export-status">' +
      STAGES.filter(function (s) { return s.id !== 'export'; }).map(function (s) {
        const done = stageDone(s.id);
        return '<span class="export-stage' + (done ? ' done' : '') + '"><span class="dot"></span>' + esc(s.label) + '</span>';
      }).join('') +
      '</div>' +
      '<p class="hint" style="margin-top:10px">Quality checklist: ' + stats.passed + ' / ' + stats.total + ' passed · ' +
      (p.script ? p.script.totalWords + ' script words · ' + p.script.scenes.length + ' scenes' : 'no script yet') + '</p>' +
      '</div>';
    updateStorageMeter();
  }

  /** Honest, local-only storage readout for the export screen. */
  function updateStorageMeter() {
    const el = $('#storageMeter');
    if (!el) return;
    let bytes = 0;
    Object.keys(STORAGE).forEach(function (key) {
      try {
        const raw = window.localStorage.getItem(STORAGE[key]);
        if (raw) bytes += raw.length * 2;
      } catch (err) { /* storage blocked */ }
    });
    const kb = Math.round(bytes / 1024);
    const size = kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.max(kb, 1) + ' KB';
    const count = state.library.length;
    el.textContent = 'Browser storage: ' + size + ' · ' + count + ' saved project' + (count === 1 ? '' : 's') + ' · this device only.';
  }

  /* =====================================================================
     ACTIONS — generation, selection, library, exports
     ===================================================================== */

  function afterChange(stage, message) {
    markDirty();
    renderNav();
    renderStage(stage);
    renderLibraryCount();
    if (state.stage === 'export') renderExport();
    if (message) toast(message);
  }

  /**
   * Lock an idea into the project.
   * `explicit` (a click on "Use this idea") also pins the niche, topic,
   * audience and format; auto-selection after generation leaves those alone so
   * an "All curated topics" mix is not silently converted into one topic.
   */
  function applyIdea(idea, explicit) {
    const p = state.project;
    p.idea.selected = idea;
    if (explicit) {
      p.meta.niche = idea.niche;
      if (idea.scaffold) {
        p.meta.customTopic = idea.topic;
        p.meta.topic = '';
      } else {
        p.meta.topic = idea.topic;
        p.meta.customTopic = '';
      }
      p.meta.audience = idea.audience;
      p.meta.format = idea.format;
    }
    if (!p.name || p.name === 'Untitled Short') {
      p.name = clampString(idea.title, 60);
    }
    if (explicit) syncControls();
  }

  function ideaCfg() {
    const cfg = currentCfg();
    // Generation of ideas respects an explicitly chosen topic ("mix" when empty),
    // unlike scripts, which follow the selected idea.
    cfg.topic = state.project.meta.topic;
    cfg.customTopic = state.project.meta.customTopic;
    return cfg;
  }

  function generateIdeas(bumpVariant) {
    const p = state.project;
    p.meta.variant = (Number(p.meta.variant) || 0) + (bumpVariant === false ? 0 : 1);
    const options = G.generateIdeas(ideaCfg());
    p.idea.options = options;
    const keep = p.idea.selected && options.some((o) => selectionEquals(o, p.idea.selected));
    if (!keep) applyIdea(options[0], false);
    syncControls();
    afterChange('idea', 'Six fresh angles ready. Pick the one you can shoot today.');
  }

  function surpriseIdeas() {
    const p = state.project;
    const niches = Object.keys(G.NICHES);
    const niche = niches[Math.floor(Math.random() * niches.length)];
    const topics = G.NICHES[niche].topics;
    const topic = topics[Math.floor(Math.random() * topics.length)].name;
    const audiences = Object.keys(G.AUDIENCES);
    p.meta.niche = niche;
    p.meta.topic = topic;
    p.meta.customTopic = '';
    p.meta.audience = audiences[Math.floor(Math.random() * audiences.length)];
    p.idea.options = [];
    p.idea.selected = null;
    p.meta.variant = Math.floor(Math.random() * 997);
    $('#ideaCustom').value = '';
    syncControls();
    generateIdeas(false);
    toast('Surprise: ' + topic + ' · ' + G.AUDIENCES[p.meta.audience].label);
  }

  function selectIdea(index) {
    const options = state.project.idea.options || [];
    const idea = options[index];
    if (!idea) return;
    applyIdea(idea, true);
    afterChange('idea', 'Idea locked in: ' + idea.topic + '. Later steps can be regenerated to match.');
  }

  function generateHookOptions() {
    const p = state.project;
    p.meta.variant = (Number(p.meta.variant) || 0) + 1;
    const cfg = currentCfg();
    const options = G.generateHooks(cfg, p.hook.type || 'all', 6);
    p.hook.options = options;
    if (!p.hook.selected || !options.some((h) => h.text === p.hook.selected.text)) {
      p.hook.selected = options[0];
      p.hook.type = options[0].type;
      $('#hookType').value = p.hook.type;
    }
    afterChange('hook', 'Six hooks, six angles. Pick the line you can deliver flat and fast.');
  }

  function selectHook(index) {
    const options = state.project.hook.options || [];
    const hook = options[index];
    if (!hook) return;
    state.project.hook.selected = hook;
    state.project.hook.type = hook.type;
    $('#hookType').value = hook.type;
    afterChange('hook', 'Hook selected — it becomes scene one of your script.');
  }

  function ensureScript() {
    const p = state.project;
    if (p.script && !artifactStale('script')) return { script: p.script, created: false };
    const script = G.generateScript(currentCfg());
    script.topic = currentTopicName();
    withSignature(script);
    p.script = script;
    return { script: script, created: true };
  }

  function generateScript(bumpVariant) {
    const p = state.project;
    if (bumpVariant) p.meta.variant = (Number(p.meta.variant) || 0) + 1;
    const script = G.generateScript(currentCfg());
    script.topic = currentTopicName();
    withSignature(script);
    p.script = script;
    afterChange('script', 'Script ready — ' + script.scenes.length + ' scenes, ' + script.duration + ' seconds, ' + script.totalWords + ' words.');
  }

  function generateStoryboard() {
    const ensured = ensureScript();
    const sb = G.generateStoryboard(currentCfg(), ensured.script);
    sb.topic = currentTopicName();
    sb.builtFrom = {
      duration: ensured.script.duration,
      hook: ensured.script.hook,
      scenes: ensured.script.scenes.length,
      signature: ensured.script.signature
    };
    state.project.storyboard = sb;
    afterChange('storyboard', 'Storyboard built — ' + sb.scenes.length + ' prompts at 9:16.');
  }

  function generateCaptions() {
    const ensured = ensureScript();
    const captions = G.generateCaptions(currentCfg(), ensured.script);
    captions.topic = currentTopicName();
    captions.builtFrom = {
      duration: ensured.script.duration,
      hook: ensured.script.hook,
      scenes: ensured.script.scenes.length,
      signature: ensured.script.signature
    };
    state.project.captions = captions;
    afterChange('captions', 'Captions drafted — timings are estimates until you re-sync in your editor.');
  }

  function generateEditing() {
    const ensured = ensureScript();
    const plan = G.editingPlan(currentCfg(), state.project.meta.editingApp, ensured.script);
    plan.topic = currentTopicName();
    plan.builtFrom = {
      duration: ensured.script.duration,
      hook: ensured.script.hook,
      scenes: ensured.script.scenes.length,
      signature: ensured.script.signature
    };
    state.project.editing = plan;
    afterChange('editing', plan.appLabel + ' edit plan ready — ' + plan.sections.length + ' sections.');
  }

  function generateThumbnail() {
    const ensured = ensureScript();
    const thumb = G.generateThumbnail(currentCfg(), ensured.script, state.project.idea.selected ? state.project.idea.selected.title : '');
    thumb.topic = currentTopicName();
    thumb.builtFrom = {
      duration: ensured.script.duration,
      hook: ensured.script.hook,
      scenes: ensured.script.scenes.length,
      signature: ensured.script.signature
    };
    state.project.thumbnail = thumb;
    afterChange('thumbnail', 'Thumbnail prompt ready — copy it into your image tool.');
  }

  function generateSEO() {
    const ensured = ensureScript();
    const seo = G.generateSEO(currentCfg(), ensured.script);
    seo.topic = currentTopicName();
    seo.builtFrom = {
      duration: ensured.script.duration,
      hook: ensured.script.hook,
      scenes: ensured.script.scenes.length,
      signature: ensured.script.signature
    };
    state.project.seo = seo;
    afterChange('seo', 'Metadata drafted — ' + seo.titles.length + ' titles, ' + seo.tags.length + ' tags.');
  }

  /* ------------------------------ Quality checklist actions ------------------------------ */
  function persistChecks(message) {
    markDirty();
    updateQcProgress();
    renderNav();
    if (state.stage === 'qc') renderQC();
    if (state.stage === 'export') renderExport();
    if (message) toast(message);
  }

  function setAllChecks(value) {
    const p = state.project;
    G.qcItems().forEach(function (item) { p.qc.checks[item.id] = !!value; });
    persistChecks(value ? 'All checks marked passed — only if they are actually true.' : 'Checklist reset.');
  }

  function resetChecks() {
    state.project.qc.checks = {};
    persistChecks('Checklist reset.');
  }

  document.addEventListener('change', function (event) {
    const input = event.target.closest('input[data-qc]');
    if (!input) return;
    const id = input.getAttribute('data-qc');
    state.project.qc.checks[id] = input.checked;
    const row = input.closest('.qc-item');
    if (row) row.classList.toggle('is-done', input.checked);
    markDirty();
    updateQcProgress();
    renderNav();
    if (state.stage === 'export') renderExport();
  });

  /* ------------------------------ Library ------------------------------ */
  function hasContent(p) {
    return !!(
      p &&
      ((p.idea && (p.idea.options.length || p.idea.selected)) ||
        (p.hook && (p.hook.options.length || p.hook.selected)) ||
        p.script || p.storyboard || p.captions || p.editing || p.thumbnail || p.seo)
    );
  }

  function persistToLibrary(options) {
    const p = state.project;
    p.updatedAt = nowISO();
    if (!p.name || p.name === 'Untitled Short') {
      const topic = currentTopicName();
      if (topic) {
        p.name = clampString(topic + ' · ' + p.meta.duration + 's', 60);
        $('#projectName').value = p.name;
      }
    }
    const copy = JSON.parse(JSON.stringify(p));
    const index = state.library.findIndex(function (item) { return item.id === copy.id; });
    if (index >= 0) state.library[index] = copy;
    else state.library.unshift(copy);
    state.library = state.library.slice(0, MAX_PROJECTS);
    if (!writeJSON(STORAGE.projects, state.library)) return false;
    state.savedToLibrary = true;
    persistDraft();
    renderLibraryCount();
    if ($('#libraryDialog').open) renderLibrary();
    if (!options || options.silent !== true) {
      setStatus('library');
      toast('Saved “' + p.name + '” to your library');
    }
    return true;
  }

  function saveToLibrary() {
    persistToLibrary();
    renderNav();
    if (state.stage === 'export') renderExport();
  }

  function openLibrary() {
    renderLibrary();
    const dialog = $('#libraryDialog');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    const search = $('#librarySearch');
    if (search) setTimeout(function () { search.focus(); }, 60);
  }

  function closeLibrary() {
    const dialog = $('#libraryDialog');
    if (dialog && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  function renderLibrary() {
    const list = $('#libraryList');
    const empty = $('#libraryEmpty');
    const search = $('#librarySearch');
    if (!list) return;
    if (search && search.value !== state.search && document.activeElement !== search) search.value = state.search;

    const items = state.library
      .slice()
      .sort(function (a, b) { return new Date(b.updatedAt) - new Date(a.updatedAt); })
      .filter(function (p) {
        if (!state.search) return true;
        const hay = [p.name, p.meta.topic, p.meta.customTopic, (G.getNiche(p.meta.niche) || {}).label, p.idea.selected ? p.idea.selected.topic : '']
          .join(' ')
          .toLowerCase();
        return hay.indexOf(state.search) !== -1;
      });

    if (!items.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = state.library.length
        ? 'No projects match “' + state.search + '”.'
        : 'No projects yet. Save a plan and it will appear here.';
      return;
    }
    empty.hidden = true;
    list.innerHTML = items.map(function (p) {
      const isRenaming = state.renamingId === p.id;
      const updated = G.fmtDate(p.updatedAt);
      const topic = p.meta.topic || (p.idea.selected ? p.idea.selected.topic : '') || 'No topic yet';
      return (
        '<li class="library-item">' +
        '<div style="min-width:0">' +
        (isRenaming
          ? '<div class="library-rename"><input type="text" maxlength="70" value="' + escAttr(p.name) + '" data-rename-input="' + p.id + '" aria-label="New project name">' +
            '<button class="icon-btn" data-act="commit-rename" data-id="' + p.id + '" aria-label="Save name"><svg class="ico"><use href="#i-check"/></svg></button></div>'
          : '<p class="library-name">' + esc(p.name) + (p.id === state.project.id ? ' <span class="badge badge-ok">open</span>' : '') + '</p>') +
        '<p class="library-meta">' + esc((G.getNiche(p.meta.niche) || {}).label || '') + ' · ' + esc(topic) + ' · ' + esc(updated) + '</p>' +
        '</div>' +
        '<div class="library-actions">' +
        '<button class="btn btn-ghost btn-sm" data-act="open-project" data-id="' + p.id + '" type="button">Open</button>' +
        '<button class="icon-btn" data-act="rename-project" data-id="' + p.id + '" aria-label="Rename project" title="Rename"><svg class="ico"><use href="#i-rename"/></svg></button>' +
        '<button class="icon-btn" data-act="duplicate-project" data-id="' + p.id + '" aria-label="Duplicate project" title="Duplicate"><svg class="ico"><use href="#i-copy"/></svg></button>' +
        '<button class="icon-btn" data-act="export-project-txt" data-id="' + p.id + '" aria-label="Export as TXT" title="Export TXT"><svg class="ico"><use href="#i-script"/></svg></button>' +
        '<button class="icon-btn" data-act="export-project-json" data-id="' + p.id + '" aria-label="Export as JSON" title="Export JSON"><svg class="ico"><use href="#i-export"/></svg></button>' +
        '<button class="icon-btn" data-act="delete-project" data-id="' + p.id + '" aria-label="Delete project" title="Delete"><svg class="ico"><use href="#i-trash"/></svg></button>' +
        '</div></li>'
      );
    }).join('');

    const renameInput = list.querySelector('[data-rename-input]');
    if (renameInput) {
      renameInput.focus();
      renameInput.select();
    }
  }

  function beginRename(id) {
    state.renamingId = id;
    renderLibrary();
  }

  function commitRename(id) {
    const input = document.querySelector('[data-rename-input="' + id + '"]');
    if (!input) return;
    const name = clampString((input.value || '').trim() || 'Untitled Short', 70);
    const project = state.library.find(function (p) { return p.id === id; });
    if (project) {
      project.name = name;
      project.updatedAt = nowISO();
      writeJSON(STORAGE.projects, state.library);
      if (state.project.id === id) {
        state.project.name = name;
        $('#projectName').value = name;
        markDirty();
      }
    }
    state.renamingId = null;
    renderLibrary();
    renderLibraryCount();
    toast('Project renamed');
  }

  function findLibraryProject(id) {
    return state.library.find(function (p) { return p.id === id; });
  }

  function loadProject(id) {
    const project = findLibraryProject(id);
    if (!project) return;
    if (state.project.id === id) {
      closeLibrary();
      toast('That project is already open.');
      return;
    }
    if (hasContent(state.project) && state.project.id !== id) persistToLibrary({ silent: true });
    state.project = normalizeProject(JSON.parse(JSON.stringify(project)));
    state.savedToLibrary = true;
    state.renamingId = null;
    state.search = '';
    $('#librarySearch').value = '';
    closeLibrary();
    syncControls();
    renderAll();
    const stage = STAGES.some(function (s) { return s.id === state.project.stage; }) ? state.project.stage : 'idea';
    setStage(stage, { scroll: false });
    persistDraft();
    toast('Opened “' + state.project.name + '”');
  }

  function duplicateProject(id) {
    const project = findLibraryProject(id);
    if (!project) return;
    const clone = normalizeProject(JSON.parse(JSON.stringify(project)));
    clone.id = uid();
    clone.name = clampString(project.name + ' copy', 70);
    clone.createdAt = nowISO();
    clone.updatedAt = nowISO();
    state.library.unshift(clone);
    state.library = state.library.slice(0, MAX_PROJECTS);
    writeJSON(STORAGE.projects, state.library);
    renderLibrary();
    renderLibraryCount();
    toast('Duplicated — the copy is in your library');
  }

  function deleteProject(id) {
    const project = findLibraryProject(id);
    if (!project) return;
    askConfirm({
      title: 'Delete “' + project.name + '”?',
      body: 'The saved copy is removed from this browser. Your current working draft stays open.',
      ok: 'Delete project',
      onOk: function () {
        state.library = state.library.filter(function (p) { return p.id !== id; });
        writeJSON(STORAGE.projects, state.library);
        renderLibrary();
        renderLibraryCount();
        toast('Project deleted');
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    const input = event.target.closest('[data-rename-input]');
    if (!input) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commitRename(input.getAttribute('data-rename-input'));
    } else if (event.key === 'Escape') {
      state.renamingId = null;
      renderLibrary();
    }
  });

  /* ------------------------------ Exports ------------------------------ */
  function prepareExport(project) {
    const copy = JSON.parse(JSON.stringify(project));
    const m = copy.meta || {};
    const idea = copy.idea && copy.idea.selected;
    const resolved = G.resolveTopic({
      niche: m.niche,
      topic: m.topic || (idea && !idea.scaffold ? idea.topic : ''),
      customTopic: m.customTopic || (idea && idea.scaffold ? idea.topic : '')
    });
    m.nicheLabel = G.getNiche(m.niche).label;
    m.audienceLabel = (G.AUDIENCES[m.audience] || {}).label || m.audience;
    m.toneLabel = (G.TONES[m.tone] || {}).label || m.tone;
    m.styleLabel = (G.STYLES[m.style] || {}).label || m.style;
    m.languageLabel = (G.LANGUAGES[m.language] || {}).label || m.language;
    m.formatLabel = (G.FORMATS[m.format] || {}).label || 'Auto';
    if (resolved.topic) m.topic = resolved.topic.name;
    copy.meta = m;
    return copy;
  }

  function exportProjectTxt(project) {
    const p = project || state.project;
    flushDraft();
    download(G.slug(p.name) + '-shortsforge-plan.txt', G.exportTxt(prepareExport(p)), 'text/plain;charset=utf-8');
  }

  function exportProjectJson(project) {
    const p = project || state.project;
    flushDraft();
    download(G.slug(p.name) + '-shortsforge.json', JSON.stringify(prepareExport(p), null, 2), 'application/json');
  }

  function exportLibraryTxt(id) {
    const project = findLibraryProject(id);
    if (project) exportProjectTxt(project);
  }

  function exportLibraryJson(id) {
    const project = findLibraryProject(id);
    if (project) exportProjectJson(project);
  }

  function copyAll() {
    flushDraft();
    copyText(G.exportTxt(prepareExport(state.project)));
  }

  function backupAll() {
    const current = JSON.parse(JSON.stringify(state.project));
    let projects = state.library.slice();
    if (hasContent(state.project)) {
      const index = projects.findIndex(function (p) { return p.id === current.id; });
      if (index >= 0) projects[index] = current;
      else projects.unshift(current);
    }
    if (!projects.length) {
      toast('Nothing to back up yet.', true);
      return;
    }
    const payload = {
      app: 'ShortsForge',
      version: APP_VERSION,
      exportedAt: nowISO(),
      projects: projects
    };
    download('shortsforge-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(payload, null, 2), 'application/json');
  }

  function handleImportFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast('That file is too large for a ShortsForge backup.', true);
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        let list = [];
        if (Array.isArray(parsed)) list = parsed;
        else if (parsed && Array.isArray(parsed.projects)) list = parsed.projects;
        else if (parsed && typeof parsed === 'object' && (parsed.meta || parsed.idea)) list = [parsed];
        if (!list.length) throw new Error('No projects found');
        const imported = list.slice(0, MAX_PROJECTS).map(function (item, index) {
          const project = normalizeProject(item);
          if (state.library.some(function (p) { return p.id === project.id; }) && index > 0) project.id = uid();
          project.updatedAt = nowISO();
          return project;
        });
        imported.forEach(function (project) {
          const index = state.library.findIndex(function (p) { return p.id === project.id; });
          if (index >= 0) state.library[index] = project;
          else state.library.unshift(project);
        });
        state.library = state.library.slice(0, MAX_PROJECTS);
        writeJSON(STORAGE.projects, state.library);
        state.project = normalizeProject(JSON.parse(JSON.stringify(imported[0])));
        state.savedToLibrary = true;
        syncControls();
        renderAll();
        setStage(state.project.stage || 'idea', { scroll: false });
        persistDraft();
        closeLibrary();
        renderLibraryCount();
        toast('Imported ' + imported.length + ' project' + (imported.length > 1 ? 's' : ''));
      } catch (err) {
        console.error('[ShortsForge] Import failed', err);
        toast('Could not read that JSON backup.', true);
      }
      input.value = '';
    };
    reader.onerror = function () {
      toast('Could not read that file.', true);
      input.value = '';
    };
    reader.readAsText(file);
  }

  function startNewProject() {
    if (hasContent(state.project)) {
      persistToLibrary({ silent: true });
      toast('Previous plan saved to your library');
    }
    state.project = createProject();
    state.savedToLibrary = false;
    state.renamingId = null;
    state.search = '';
    $('#librarySearch').value = '';
    flushDraft();
    closeLibrary();
    syncControls();
    renderAll();
    setStage('idea', { scroll: false });
    persistDraft();
  }

  /* ------------------------------ Boot ------------------------------ */
  window.SFApp = { state: state, stages: STAGES };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
