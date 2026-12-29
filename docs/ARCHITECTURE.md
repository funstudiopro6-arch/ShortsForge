# Architecture

ShortsForge is a static, dependency-free single-page app. This document explains how the pieces fit so changes stay small and testable.

## Files

| File | Role |
|---|---|
| `index.html` | App shell, ten panels, dialogs, SVG sprite, PWA metadata. Loads `generators.js` then `script.js`. |
| `style.css` | Design tokens (`:root`), layout, components, breakpoints 420/560/720/900/1024/1280, reduced-motion and print rules. |
| `script.js` | State, storage, rendering, event delegation, library CRUD, exports, stage routing, service-worker registration. Exposes `window.SFApp.state`. |
| `generators.js` | Pure content engine (`window.SFGen`): topic bank, templates, timings, SRT/VTT, series planner, TXT export. No DOM access. |
| `sw.js` | Offline shell. Stale-while-revalidate assets, network-first navigation. Bump `CACHE_VERSION` on shell changes. |
| `404.html` | Self-contained GitHub Pages fallback. |
| `tools/` | Zero-dependency dev server and release packager. |

## Data flow

```
controls ──▶ state.project.meta ──▶ currentCfg() ──▶ SFGen.generate*() ──▶ artifact on project ──▶ render*()
                    │                                        ▲
                    └── idea.selected / hook.selected ───────┘
```

1. A control change writes to `state.project.meta` (or an artifact field) and calls `markDirty()`.
2. A generate action calls a `SFGen` function with `currentCfg()` and stores the result on the project (`script`, `storyboard`, `captions`, `editing`, `thumbnail`, `seo`, `series`).
3. `afterChange(stage, message)` re-renders the nav, the active stage and the library count, then shows a toast.
4. `renderStage(stage)` dispatches to one renderer per stage. Every renderer is idempotent: it rebuilds its container from state.

## Project model

```js
{
  id, name, createdAt, updatedAt, stage,
  meta: { niche, topic, customTopic, audience, format, tone, style, language, duration, variant },
  idea: { options: [...], selected },
  series: { topic, entries: [ { n, role, title, format, duration, brief, hook, why } ] } | null,
  hook: { type, options: [...], selected },
  script, storyboard, captions, editing, thumbnail, seo,
  qc: { checks: { [itemId]: true }, notes }
}
```

`normalizeProject()` is the only place that trusts user or imported data. It fills defaults, validates enums, caps strings and drops malformed artifacts.

## Staleness

Downstream artifacts record what they were built from (`builtFrom: { duration, hook, scenes, signature }`). `artifactStale(stage)` returns true when:

- the selected hook no longer matches the script's hook,
- the duration, tone, style or language changed since the script was generated,
- the script was regenerated (its text signature differs).

Stale stages show a warning banner and a regenerate button instead of silently shipping old content. Regenerating a script therefore invalidates storyboard, captions, editing, thumbnail and SEO.

## Stage routing

`setStage(id)` shows the matching panel, updates `aria-current`, moves focus to the panel heading, and writes `#id` with `history.replaceState` (guarded for `file://`). On boot, a valid hash wins over the saved stage, and a `hashchange` listener follows browser back/forward. That makes `…/#captions` a shareable deep link.

## Rendering rules

- All user or generated text goes through `esc()` / `escAttr()` before `innerHTML`; toasts and labels use `textContent`.
- Results containers carry `aria-live="polite"`; the toast is `role="status"`.
- Copy buttons store their payload in `state.copyStore` keyed per render, so no JSON is smuggled through data attributes.
- Icons come from one inline SVG sprite (`#i-*`); `test/static-check.js` fails on missing symbols.

## Storage

| Key | Contents |
|---|---|
| `shortsforge:draft:v1` | The open project, saved on a debounce and on `beforeunload`. |
| `shortsforge:projects:v1` | Library snapshots, newest first, capped at 40. |
| `shortsforge:prefs:v1` | Last stage and UI preferences. |

Writes are wrapped in `try/catch`; quota errors surface as a toast instead of a silent data loss.

## Content engine (`window.SFGen`)

Pure, deterministic functions seeded by topic/duration/type:

- `generateIdeas(cfg)`, `generateHooks(cfg, type, count)`, `generateScript(cfg)`, `generateStoryboard(cfg, script)`, `generateCaptions(cfg, script)`, `editingPlan(cfg, script)`, `generateThumbnail(cfg, script)`, `generateSEO(cfg, script)`.
- `seriesPlan(cfg)` builds five linked Shorts from the curated fact bank.
- `captionsSrt(captions)` / `captionsVtt(captions)` convert estimated timings into subtitle files.
- `exportTxt(project)` walks a prepared project into the production document.

Determinism makes the sweep test possible: every niche × topic × duration × language × style combination is generated and checked for timing sums, placeholders and grammar traps.

## Testing

`npm test` runs, in order: static integrity (`test/static-check.js`), generator sweep (`test/sweep.js`), jsdom click-through (`test/dom-smoke.js`), persistence and import (`test/persistence-test.js`), packaging and CLI server (`test/package-test.js`), documentation links (`test/docs-check.js`).

jsdom notes: DOMContentLoaded fires asynchronously, so assertions run after the event; `HTMLDialogElement.showModal`, `scrollIntoView`, `matchMedia` and `URL.createObjectURL` are stubbed in the harness.

## Extending safely

1. Add generated content in `generators.js` and export it from `window.SFGen`.
2. Add the artifact to the project factory and `normalizeProject()`.
3. Add a renderer and a `renderStage` case; add an empty state and a stale banner where relevant.
4. Extend `builtFrom` if the artifact depends on the script.
5. Add sweep assertions and one jsdom assertion.
6. Update `SKILL.md`, `README.md` and `CHANGELOG.md`.
