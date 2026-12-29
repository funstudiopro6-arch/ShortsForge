# ShortsForge

**Forge Better Shorts.** A free, open-source YouTube Shorts creation studio that turns one idea into a complete, production-ready plan — idea, hook, script, storyboard, captions, editing plan, thumbnail prompt, SEO metadata, quality checklist and export.

No login. No subscription. No build step. No API keys. Everything runs in your browser and your projects stay on your device.

---

## Table of contents

- [What it does](#what-it-does)
- [Quick start](#quick-start)
- [Deploy to GitHub Pages](#deploy-to-github-pages)
- [Install on Android](#install-on-android)
- [How the generation works (and what it cannot do)](#how-the-generation-works-and-what-it-cannot-do)
- [Your data and privacy](#your-data-and-privacy)
- [Project structure](#project-structure)
- [Workflow and shortcuts](#workflow-and-shortcuts)
- [Accessibility and performance](#accessibility-and-performance)
- [Manual acceptance test](#manual-acceptance-test)
- [Known limitations](#known-limitations)
- [Roadmap ideas](#roadmap-ideas)
- [Agent skill file](#agent-skill-file)
- [Contributing](#contributing)
- [License](#license)

---

## What it does

ShortsForge is a ten-stage studio. Every stage feeds the next, and you can jump between them at any time without losing work.

| # | Stage | What you get |
|---|-------|--------------|
| 1 | **Idea Lab** | Six angles per niche with a curated fact, format and audience note. 8 niches, 48 topics, or your own topic in scaffold mode. |
| 2 | **Hook Studio** | Curiosity, shocking-fact, question, storytelling, challenge and unexpected-reveal hooks with a delivery tip, first-frame idea and a ~3-second estimate. |
| 3 | **ScriptForge** | Scene-by-scene narration with visuals, on-screen captions, SFX, music, transitions, camera moves and word budgets. 15 / 30 / 45 / 55 / 60 seconds, 8 tones, 6 styles, 6 languages. |
| 4 | **Storyboard Studio** | Each scene becomes a 9:16 image-generation prompt plus camera, voiceover, overlay, SFX, music and transition notes. |
| 5 | **Caption Studio** | Subtitle drafts split at 42 characters, punch captions, emoji variants, highlighted keywords and **estimated** timing — with an explicit note that no audio is analysed. |
| 6 | **Editing Studio** | App-specific plans for CapCut, Alight Motion, Premiere Pro, After Effects and DaVinci Resolve: cuts, zooms, shakes, transitions, colour grade, sound design, subtitle placement and export settings. |
| 7 | **Thumbnail Studio** | A full image prompt (subject, background, composition, lighting, palette, camera, expression), negative prompt and short headline options. |
| 8 | **SEOForge** | Titles with character counts, three description lengths, a de-duplicated tag set under 500 characters, hashtags, pinned-comment ideas and search phrases. |
| 9 | **Quality Checker** | An 18-point interactive checklist (format, retention, rights, final review) with contextual hints pulled from your plan, plus review notes. |
| 10 | **Export & Library** | Download TXT or JSON, copy the full plan, save/rename/edit/duplicate/delete/search projects, and back up or import every project. |

A running **workflow progress counter** shows which stages are complete. If you change the idea after writing a script, affected stages are flagged as stale instead of silently keeping mismatched content.

---

## Quick start

It is a static site — three files do the work.

```bash
git clone https://github.com/funstudiopro6-arch/ShortsForge.git
cd ShortsForge
```

Then either:

1. **Open `index.html` directly** in Chrome, Edge, Firefox or Safari — everything works from `file://` (the service worker is skipped there).
2. Or serve it locally (recommended for testing the PWA/offline shell):

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

No `npm install`, no bundler, no build output.

---

## Deploy to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then **Save**.
5. Your site appears at `https://<username>.github.io/ShortsForge/` within a minute or two.

Notes:

- All asset paths are **relative**, so the app works from a sub-path (required for project Pages).
- `.nojekyll` is included so files starting with `_` are served.
- `manifest.webmanifest` and `sw.js` make the deployed app installable and offline-capable. If you update the app, bump `CACHE_VERSION` in `sw.js` so returning visitors get the new shell.

---

## Install on Android

ShortsForge is a PWA and installs from Chrome without an app store.

1. Open your deployed URL in **Chrome on Android**.
2. Tap the **⋮** menu → **Add to Home screen** (on newer versions: **Install app**).
3. Launch it from your home screen — it opens full-screen, works offline after the first visit, and keeps your projects in local storage.

Desktop browsers support the same flow ("Install" icon in the address bar). If you only have the files locally, open `index.html` in Chrome — the app still works; the installable/offline shell needs HTTPS (GitHub Pages or any static host).

---

## How the generation works (and what it cannot do)

ShortsForge is **not** an AI wrapper. There is no model, no API, no network request.

- Content is assembled by a deterministic, template-driven engine (`generators.js`) from a curated bank of 48 topics. Each topic ships with short, widely documented facts, angles and visual cues.
- "Regenerate" changes a seeded random variation, so output shifts without any randomness in the facts themselves.
- Facts are drafts. **Verify every number, date and claim** against a primary source before publishing. The app repeats this in the script notes and the checklist.
- Custom topics run in **scaffold mode**: instead of inventing claims, narration lines become research prompts ("Add your strongest verified fact about …").
- Language mode localises narration frames, CTAs and caption labels (English, Hindi/Hinglish, Spanish, Portuguese, Indonesian, Arabic). The curated fact lines stay in English — the UI and README say so, and the script notes repeat it. Translate them before recording if you publish in another language.
- Caption timing is an arithmetic estimate from word counts and scene durations. No audio is read, uploaded or processed. Re-sync in your editor before publishing.
- Editing instructions are practical starting points, not a substitute for learning your editor's interface.

If you want optional AI help later, keep it **separate and off by default** — there are deliberately no keys, no endpoints and no "AI" branding here.

---

## Your data and privacy

- Projects are stored in **`localStorage`** under:
  - `shortsforge:draft:v1` — the current working draft (autosaved ~0.5s after each change)
  - `shortsforge:projects:v1` — your saved library (up to 40 projects)
  - `shortsforge:prefs:v1` — last stage and small preferences
- Nothing is uploaded, tracked or telemetry-logged. There are zero third-party requests, fonts or analytics.
- Clearing site data erases projects. Use **Export → Download JSON** per project or **Backup all projects** before switching browsers or devices.
- Exports are plain files created locally with `Blob` + `URL.createObjectURL`.
- JSON backups can be re-imported from **Export → Import JSON** (single project, array, or a full backup envelope).

---

## Project structure

```
ShortsForge/
├── index.html            # App shell, 10 workflow panels, dialogs, SVG icon sprite
├── style.css             # Design system, layout, components, responsive rules
├── script.js             # State, persistence, rendering, events, exports
├── generators.js         # Content banks + template engine (window.SFGen)
├── manifest.webmanifest  # PWA manifest
├── sw.js                 # Offline shell service worker (cache versioned)
├── assets/
│   ├── favicon.svg
│   ├── apple-touch-icon.png
│   ├── icon-192.png
│   ├── icon-512.png      # maskable
│   └── icon-maskable.svg
├── test/                 # Optional dev tests (static, generator sweep, DOM smoke)
├── package.json          # Dev tooling only — the site has no runtime dependency
├── SKILL.md              # Agent skill: how to use/extend ShortsForge
├── README.md
├── LICENSE               # MIT
├── .gitignore
└── .nojekyll             # GitHub Pages
```

**Design tokens** live at the top of `style.css` (`:root`). The aesthetic is a dark creator dashboard: near-black canvas, violet→cyan brand gradient, glassy top bar, rounded cards, restrained motion and a phone-first layout that scales to a desktop sidebar.

---

## Workflow and shortcuts

- Use the **sidebar on desktop** or the **scrolling step chips on mobile** to move between stages. Every panel also has Previous/Next buttons.
- **Save** writes the current plan into the library. Even without saving, the draft survives a refresh.
- **New project** saves the current plan to the library first (if it has content), then starts a clean draft.
- **Copy** buttons copy the exact text of a card, scene, prompt, description or the entire plan.
- **Checklist** ticks and review notes are stored inside the project.
- Keyboard: everything is reachable with Tab, buttons show a visible focus ring, `Enter` commits an inline library rename, `Esc` closes dialogs and cancels a rename. Dialogs are native `<dialog>` elements with a backdrop and focus handling.
- Theme: dark only, by design.

---

## Accessibility and performance

- Landmarks (`header`, `nav`, `main`, `footer`), a skip link, labelled form fields, `aria-current="step"` on the workflow, `aria-live` result regions, progressbar semantics on the checklist and screen-reader labels on icon buttons.
- Touch targets are ≥ 36–42 px, inputs use a 16 px base on mobile to prevent iOS zoom.
- No external fonts, images or scripts — first load is ~250 KB of text (HTML + CSS + JS), and the SVG icon sprite is inlined.
- `prefers-reduced-motion` disables animations and smooth scrolling.
- The service worker only registers on HTTPS and is skipped on localhost/preview hosts so development never serves stale files.

---

## Development tests (optional)

The app itself needs no install. A jsdom-based smoke test is included for contributors:

```bash
npm install            # installs jsdom (dev-only)
npm test               # static integrity + generator sweep + DOM click-through
```

- `test/static-check.js` — duplicate IDs, missing icon symbols, unhandled `data-act` buttons, broken local asset paths.
- `test/sweep.js` — generates every niche × topic × duration × language × style combination and asserts scene durations, prompts, captions, tags and exports.
- `test/dom-smoke.js` — boots the real page in jsdom and clicks through every stage, saves, refreshes, reopens, renames, duplicates, deletes, exports and imports.
- `test/persistence-test.js` — reloads the app from saved `localStorage`, verifies stage/content restore, then tests JSON backup import (including malformed files) and localised narration.

`node_modules/` is gitignored; nothing from the test stack ships to the browser.

---

## Manual acceptance test

The automated suites used while building are described in [SKILL.md](SKILL.md#testing). For a human pass:

1. Generate ideas for each niche, pick one, then generate hooks.
2. Generate a 60s script, check the scene times add up to 60 and each scene has narration/visual/caption/SFX/music/transition.
3. Switch tone/style/language and regenerate; confirm frames change and the fact lines stay readable.
4. Build storyboard, captions, editing plan (test all five apps), thumbnail and SEO.
5. Tick every checklist item, add a note, switch stages and come back — state must persist.
6. Save the project, refresh the page, confirm it reopens on the same stage with the same content.
7. Rename, duplicate, search, reopen and delete a library project.
8. Export TXT and JSON; re-import the JSON and confirm it opens.
9. Test on an Android phone: nav chips, form controls, dialogs, scrolling, copy and download.
10. Open DevTools and confirm there are no console errors or network requests to third parties.

---

## Known limitations

Honest list — these are not hidden behind "coming soon":

- **No video rendering.** ShortsForge plans the Short; you shoot and edit it in your editor.
- **No upload to YouTube.** No OAuth, no API.
- **No AI generation.** All text is template-driven from curated banks; the output is a scaffold, not a finished voiceover script.
- **Facts are drafts.** They are short, widely documented claims, but they are not sourced inline and must be verified.
- **Non-English modes localise frames only.** Fact lines remain English; there is no machine translation.
- **Caption timing is estimated.** No audio analysis, no forced alignment, no SRT file export (copy the timing list instead).
- **One project open at a time.** The library stores multiple projects, but there is no tabs/split view.
- **Storage is per browser.** No account, no cloud sync; use JSON backups to move between devices.
- **40-project cap** to stay inside typical `localStorage` quotas; older entries are trimmed after the newest 40.
- **Thumbnail images are prompts only.** The app does not generate or store images.
- **No dark/light toggle.** The design is dark-only on purpose.
- **Editing plans are generic per app**, then injected with your timings and palette; they do not know your footage.

---

## Roadmap ideas

- SRT/VTT caption export with proper subtitle formatting.
- Multi-language fact packs (with translations reviewed by native speakers).
- Optional, user-supplied AI endpoint layer (bring-your-own-key, disabled by default, never in the shipped bundle).
- Series planning: split one topic into a 5-Short arc.
- IndexedDB storage for larger libraries and binary assets.
- Import a script and run the downstream stages from it.

---

## Agent skill file

`SKILL.md` at the repository root is a self-contained skill description for AI coding agents: repository map, generator API, content-bank rules, design constraints and test commands. Point an agent at it before asking for changes so it extends the app instead of rewriting it.

---

## Contributing

1. Fork the repo and create a branch.
2. Keep the stack dependency-free: HTML, CSS, vanilla JS. No build step, no framework, no external CDN.
3. Follow the existing patterns: content and templates in `generators.js`, UI/state in `script.js`, tokens and components in `style.css`.
4. Run `node --check generators.js && node --check script.js` and click through all ten stages before opening a PR.
5. Do not add claims you cannot verify, fake AI integrations, tracking, or API keys in the frontend.

Bug reports and content-bank corrections (especially factual ones) are welcome.

---

## License

MIT © 2026 funstudiopro6-arch. See [LICENSE](LICENSE).

ShortsForge — **Forge Better Shorts.**
