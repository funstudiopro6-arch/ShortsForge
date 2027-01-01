---
name: shortsforge
description: Operate and extend ShortsForge — a dependency-free, offline-first YouTube Shorts planning studio (idea, hook, script, storyboard, captions, editing plan, thumbnail prompt, SEO, quality checklist, export). Use when a user asks for a complete Shorts content plan, wants help inside the ShortsForge app, or asks to modify the ShortsForge repository.
license: MIT
version: 1.0.0
compatibility: Any static host (GitHub Pages, Netlify, local file://). Node 18+ only for the optional CLI server and tests.
---

# ShortsForge skill

ShortsForge turns one idea into a complete YouTube Shorts production plan: **IDEA → HOOK → SCRIPT → STORYBOARD → CAPTIONS → EDITING PLAN → THUMBNAIL → SEO → QUALITY CHECK → EXPORT**. Tagline: *Forge Better Shorts.*

It is a static site: HTML5 + CSS3 + vanilla JavaScript, no build step, no framework, no network calls, no AI API, no keys, no tracking. Projects live in `localStorage`.

This file tells an agent how the app works, how to use it for a creator, and how to change it without breaking its invariants.

---

## 0. Install this skill

This file is the **engineering contract** and quick production playbook. The **20-module creative suite** lives in [`skills/creator-suite.md`](skills/creator-suite.md); the repository also ships ready-made agent entry points at `.claude/skills/shortsforge/SKILL.md` (Claude Code) and `.agents/skills/shortsforge/SKILL.md` (Codex-style agents), plus [`CLAUDE.md`](CLAUDE.md) and [`AGENTS.md`](AGENTS.md).

The skill is plain Markdown with YAML frontmatter, so it works with any agent that loads a `SKILL.md`.

**Claude Code / compatible agents**

```bash
# project-scoped
mkdir -p .claude/skills/shortsforge && cp SKILL.md .claude/skills/shortsforge/SKILL.md
# or user-scoped
mkdir -p ~/.claude/skills/shortsforge && cp SKILL.md ~/.claude/skills/shortsforge/SKILL.md
```

**Downloadable package**

`npm run package` (or the release workflow on a `v*` tag) builds two archives in `dist/`:

- `shortsforge-<version>.zip` — the full site, ready for any static host;
- `shortsforge-skill-<version>.zip` — `SKILL.md`, `skills/creator-suite.md`, both agent entry points and `LICENSE`.

**npm**

`npx shortsforge` serves the app locally (Node 18.17+, zero dependencies). `npm i -g shortsforge` installs the same CLI.

---

## 1. When to use this skill

Use it when the user wants to:

- plan a Short end-to-end (idea, hook, script, scenes, captions, edit instructions, thumbnail prompt, metadata, upload checklist);
- generate or critique Shorts hooks, scripts or metadata;
- add or correct content in the ShortsForge topic bank;
- extend the UI (new stage, new generator output, new export format);
- debug the app (state, persistence, rendering, exports).

Do **not** use it to claim the app generates real AI content, analyses audio, edits video, or uploads to YouTube. It does none of those things.

---

## 2. Short-form strategy playbook

When a user asks for a Shorts plan, produce content that survives the first three seconds and the 60-second attention span. These are the rules the app encodes:

**Structure (any duration)**

1. **0–3s Hook.** No greeting, no logo, no channel intro. One claim, question or visual surprise. ≤ 8 spoken words is comfortable at ~2.7 words/second.
2. **Setup.** One sentence of context, then move. Never explain the whole topic.
3. **Payload.** One idea per scene. If a line needs two sentences, it is two scenes.
4. **Twist / re-hook at ~60–70%.** Change direction or raise the stakes; drop the music out for half a second.
5. **Payoff.** Keep the promise made in the hook. An unkept hook is a retention cliff.
6. **CTA.** One specific ask, under 3 seconds: follow, save or comment — not all three.

**Craft rules**

- Cut or change the frame every 1.5–3 seconds: new object, zoom, overlay or angle.
- Captions: ≤ 42 characters per line, two lines maximum, one or two keywords highlighted, kept out of the bottom 220 px (platform UI).
- Scripts at ~2.7 words/second: 15s ≈ 40 words, 30s ≈ 80, 60s ≈ 160. The app's word budgets use this rate.
- Write for the ear: short sentences, concrete nouns, present tense. No "in this video".
- Facts: one verifiable, surprising detail beats five vague ones. Never invent numbers, dates or quotes. If a claim cannot be verified, turn it into a question or a research prompt.
- Meta: title ≤ 70 characters with the promise first; description honest; 3–5 hashtags; tags under 500 characters total, no stuffing.
- Thumbnail/cover: one subject, 3–4 words, readable at 120 px; keep details out of the bottom 20%.

**Using the app to deliver a plan**

1. Idea Lab → pick a niche and topic, generate six angles, lock one.
2. Hook Studio → choose a hook style, pick the line, check the ~3s estimate.
3. ScriptForge → duration, tone, style, language; generate; skim the word budget and twist.
4. Storyboard → build prompts scene by scene.
5. Captions → take the subtitle draft, then re-sync in the editor (timings are estimates).
6. Editing → pick the user's app; export the plan.
7. Thumbnail → copy the prompt into an image tool.
8. SEO → choose a title, paste description + tags (add sources).
9. Quality Check → run the checklist honestly, add notes.
10. Export → TXT for the shoot, JSON as a backup.

**What to tell the user, plainly**

- The plan is a template-driven draft, not AI-generated truth.
- Verify facts, rights and metadata before publishing.
- Caption timing is estimated; no audio is analysed.
- Non-English modes localise frames, not facts.

---

## 3. Repository map

| File | Responsibility |
|------|----------------|
| `index.html` | App shell, all ten workflow panels, dialogs, inline SVG icon sprite, metadata/PWA tags. |
| `style.css` | Design tokens in `:root`, layout, components, responsive breakpoints, reduced-motion + print rules. |
| `script.js` | State, storage, rendering, event delegation, library management, exports, service-worker registration. Exposes `window.SFApp.state`. |
| `generators.js` | Curated niche/topic bank + template engine. Pure functions, exposed as `window.SFGen`. No DOM access. |
| `sw.js` | Offline shell (network-first navigation, stale-while-revalidate assets). `CACHE_VERSION` must be bumped on release. |
| `manifest.webmanifest` | PWA metadata + icons. |
| `assets/` | Favicon (SVG) and PNG app icons. |
| `test/` | Optional dev tests: static integrity, generator sweep, jsdom click-through, persistence/import, packaging + CLI server. |
| `tools/serve.mjs` | Zero-dependency static server behind `npx shortsforge` / `npm start`. |
| `tools/package.mjs` | Builds the app and skill zips in `dist/` (minimal ZIP writer, no deps). |
| `404.html` | GitHub Pages fallback page (styled, self-contained). |
| `skills/creator-suite.md` | Canonical 20-skill creator suite (strategy → analytics), agent-facing. |
| `skills/README.md` | Skills index, layer map and install instructions. |
| `.claude/skills/shortsforge/SKILL.md`, `.agents/skills/shortsforge/SKILL.md` | Agent entry points that load the suite plus this contract. |
| `CLAUDE.md`, `AGENTS.md` | Standalone repository instructions for Claude Code and Codex-style agents. |
| `docs/USAGE.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/HONESTY.md` | User guide, architecture/data flow, deployment options, honesty and verification rules. |
| `prompts/` | Six reusable prompt templates (script, storyboard, thumbnail, SEO, QC, series) that pair with the workflow. |
| `examples/` | Five complete project JSONs for import and study. |
| `assets/kit/`, `docs/ShortsForge-Handbook.pdf`, `skills/ShortsForge-Skill-Pack.pdf`, `skills/prompt-cards/` | Downloadable media kit, printable handbook and prompt cards (produced by `tools/build-assets.py`). |
| `tools/protect-main.sh` | Applies branch protection once an admin token is available. |
| `README.md` | User-facing docs, install, deployment, limitations, acceptance test. |
| `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CITATION.cff` | Release history, contribution rules, security policy, community standard, citation metadata. |
| `.github/workflows/` | `test.yml` (CI), `deploy-pages.yml` (GitHub Pages), `release.yml` (tag → zips + release). |

Load order in `index.html`: `generators.js` **before** `script.js`.

---

## 4. Run and verify

```bash
# no install needed to use the app
python3 -m http.server 8080        # http://localhost:8080

# optional dev checks (jsdom is a devDependency only)
npm install
npm run check                      # fast: syntax, ids, icons, asset paths
npm test                           # static + sweep + DOM + persistence + docs + packaging
node --check generators.js && node --check script.js
```

Docs gate: `node test/docs-check.js` verifies the guides exist, every relative Markdown link and anchor resolves, prompt templates keep their rules, and the README links the docs.

Manual pass: generate every stage, change niche/tone/style/language, save, refresh, reopen from the library, rename/duplicate/delete, export TXT + JSON, re-import, and click through on a narrow (360 px) viewport.

---

## 5. Content engine API (`window.SFGen`)

All generators are deterministic given the config (seeded PRNG) and never touch the DOM.

### Config object (`cfg`)

```js
{
  niche: 'science',        // key of SFGen.NICHES
  topic: 'Quantum computing', // curated topic name, or ''
  customTopic: '',         // free text → scaffold mode (facts become research prompts)
  audience: 'everyone',    // key of SFGen.AUDIENCES
  format: 'auto',          // key of SFGen.FORMATS or 'auto'
  duration: 30,            // one of SFGen.DURATIONS = [15, 30, 45, 55, 60]
  tone: 'punchy',          // key of SFGen.TONES
  style: 'explainer',      // key of SFGen.STYLES
  language: 'en',          // key of SFGen.LANGUAGES
  variant: 0,              // integer; increment to reshuffle phrasing
  hookText: '',            // optional selected hook, becomes script scene 1
  ideaTitle: ''            // optional title carried into the script
}
```

### Calls

```js
const ideas   = SFGen.generateIdeas(cfg);            // 6 idea objects
const hooks   = SFGen.generateHooks(cfg, 'shock', 6); // type or 'all'
const script  = SFGen.generateScript(cfg);            // scenes + word budget + notes
const board   = SFGen.generateStoryboard(cfg, script);
const caps    = SFGen.generateCaptions(cfg, script);
const plan    = SFGen.editingPlan(cfg, 'capcut', script); // capcut | alight | premiere | aftereffects | davinci
const thumb   = SFGen.generateThumbnail(cfg, script);
const seo     = SFGen.generateSEO(cfg, script);
const txt     = SFGen.exportTxt(project);
```

### Key output shapes

- **Script scene:** `{ n, beat, beatLabel, note, start, dur, end, timecode, narration, source, caption, visual, camera, sfx, music, transition, words, wordTarget, wordStatus }`. Beat durations are fixed per duration in `BEAT_PLANS` and always sum to the selected length.
- **Storyboard scene:** `{ n, beatLabel, dur, timecode, prompt, camera, vo, overlay, sfx, music, transition, visual }`.
- **Captions:** `{ draft, punchy, emoji, keywords, highlighted, timing, disclaimer, styleNotes, … }`. Timing is an estimate; never present it as audio-synced.
- **SEO:** `{ titles[{text,length,safe}], description{short,standard,rich}, keywords, tags, tagString, tagCharCount, hashtags, pinned, searchPhrases, notes }`. Tags stay under 500 characters by construction.
- **QC:** `SFGen.QC_GROUPS` (4 groups, 18 items), `SFGen.qcItems()`, `SFGen.qcAutoHints(project)`.
- **Helpers:** `wordCount`, `secondsFor`, `mmss`, `slug`, `fmtDate`, `splitIntoChunks`, `keywordsFrom`, `resolveTopic`, `completeness`, `STAGE_ORDER`.

---

## 6. Project model

```js
{
  schema: 1, app: 'ShortsForge', version: 1,
  id, name, createdAt, updatedAt, stage,
  meta: { niche, topic, customTopic, audience, format, duration, tone, style, language, editingApp, variant },
  idea: { options: [], selected: null },
  hook: { type: 'all', options: [], selected: null },
  script, storyboard, captions, editing, thumbnail, seo,   // null or artifact objects (with .topic + .builtFrom)
  qc: { checks: { [itemId]: true }, notes: '' }
}
```

`builtFrom = { duration, hook, scenes }` lets the app mark downstream artifacts **stale** when the idea, hook or duration changes. Preserve this when adding stages: set `.topic` and `.builtFrom`, and extend `artifactStale()` in `script.js`.

Storage keys:

- `shortsforge:draft:v1` — working draft (autosaved, debounced)
- `shortsforge:projects:v1` — saved library (max 40)
- `shortsforge:prefs:v1` — stage/preferences

Every read goes through `readJSON` / `normalizeProject`, which must remain defensive: imported files and old drafts are untrusted.

---

## 7. Non-negotiable product rules

1. **No fake AI.** Do not add "AI-powered" labels, model names, API keys, or network calls. Optional integrations may only be separate, user-supplied, and disabled by default.
2. **No invented facts.** Every new fact line must be a short, widely documented claim you can stand behind. If unsure, put the topic in scaffold mode instead.
3. **Label limitations in the UI**, not just the README: template-driven output, language scope, estimated caption timing, self-reported checklist.
4. **No audio/visual processing claims.** The app does not read media files.
5. **No tracking, analytics, third-party fonts or CDNs.** The app must work offline and from `file://`.
6. **No paid services.** Deployment target is GitHub Pages.
7. **No build step.** Three runtime files + assets. Keep it that way.

---

## 8. UI and design conventions

- Design tokens live in `:root` (`--bg`, `--surface`, `--brand`, `--brand-2`, `--grad`, radii, shadows). Reuse them; avoid hard-coded hex in components.
- Panels follow: `.panel-head` (eyebrow + title + lede) → `.card.tool-card` (controls) → `.results` (output) → `.panel-foot` (prev/next).
- Render output as escaped HTML strings. **Always** wrap data in `esc()` / `escAttr()`; never interpolate raw user or generated text.
- Copy actions use the registry: `copyButton(text, label)` / `copyIconButton(text, label)`, then `data-act="copy" data-copy-key`. Call `resetCopyStore()` at the start of a render.
- New interactive controls must have `type="button"`, an accessible name, and a handler in the `onDocumentClick` switch (or a dedicated listener).
- Mobile-first CSS, breakpoints at 560/720/900/1024/1280 px. Keep touch targets ≥ 36–42 px and inputs at 15–16 px to avoid iOS zoom.
- Respect `prefers-reduced-motion`; keep animations short and GPU-friendly.
- Preserve dark-only styling, the violet→cyan gradient identity and the lightning mark.

---

## 9. Recipes

### Add a niche

1. Add an entry to `NICHES` in `generators.js` with `label`, `blurb`, `palette`, `lighting`, `emoji`, and at least four `topics`.
2. Each topic needs `name`, `kw`, `facts` (3–4), `angles` (3), `visuals` (3).
3. Nothing else is required — selects, idea generation, SEO and storyboards read from the bank.
4. Run `node test/sweep.js` to generate every duration for the new niche.

### Add a topic to an existing niche

Append to `topics` with the same shape. Facts must be verifiable; angles are lowercase noun phrases that complete a sentence like "The turn in the middle: …".

### Add a hook style

1. Add to `HOOK_TYPES`.
2. Add a `case` in `generateHooks()` and a `WHY_HOOK` entry.
3. Keep hooks ≤ 16 words; the engine soft-trims anything longer.

### Add an editing app

Extend `EDIT_APPS` and add a branch to each `{...}[id]` map in `editingPlan()` (setup, cuts, motion, transitions, grade, subtitles, export). Keep instructions tool-specific and honest.

### Add a quality-check item

Add `{ id, label, hint }` to the right group in `QC_GROUPS`. Counts and progress are dynamic; do not hard-code totals in HTML.

### Add an export format

Build a string in `generators.js` (pure), then call `download()` from `script.js`. Enrich metadata with `prepareExport()` so labels resolve.

### Change the accent colour

Edit `--brand`, `--brand-2`, `--grad` and `--grad-soft` in `style.css`; the logo SVG uses its own gradient (`#logoGrad`) and icons are `currentColor`.

---

## 10. Testing contract

Before handing back changes:

```bash
node --check generators.js && node --check script.js
node test/static-check.js     # ids, icon symbols, data-act handlers, local assets
node test/sweep.js            # all niches × topics × durations × languages × styles
node test/dom-smoke.js        # full click-through, library, exports (needs jsdom)
node test/persistence-test.js # reload from localStorage, backup import, malformed import
node test/docs-check.js       # docs, prompt templates, relative links and anchors
```

Definition of done:

- every stage generates content with no `undefined`/`null` in output;
- scene durations sum exactly to the selected duration;
- fact lines contain no placeholders unless the project is in scaffold mode;
- saving, refreshing, reopening, renaming, duplicating and deleting work;
- TXT and JSON exports contain every stage and survive re-import;
- no console errors, no third-party network requests;
- 360 px mobile layout usable (nav chips, fields, dialogs).

---

## 11. Guardrails for agents

- Never delete working features to "simplify". Extend existing patterns.
- Never commit credentials, API keys or user data.
- Never add a dependency that the deployed app needs at runtime.
- Never claim the checklist is objective verification — it is self-reported.
- If you add a language, localise **frames and CTAs only** and keep the English-fact caveat visible in the UI and docs.
- Keep README limitations in sync with reality; honesty is a feature of this project.
- Commit on the current branch only, with descriptive messages.
- Bump `version` in `package.json` and add a `CHANGELOG.md` entry for releases; bump `CACHE_VERSION` in `sw.js` whenever the app shell changes.
- Keep both skill layers truthful: this file for engineering, `skills/creator-suite.md` for creative workflows — do not duplicate the 20 modules elsewhere.

*ShortsForge — Forge Better Shorts.*
