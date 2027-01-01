# ShortsForge

![ShortsForge — Forge Better Shorts](assets/og-image.png)

[![Tests](https://github.com/funstudiopro6-arch/ShortsForge/actions/workflows/test.yml/badge.svg)](https://github.com/funstudiopro6-arch/ShortsForge/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-7c5cff.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-2.0.0-ff4f78.svg)](CHANGELOG.md)
[![Runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-0-2fd4a7.svg)](#install-as-a-package)
[![PWA](https://img.shields.io/badge/PWA-offline%20ready-9a4dff.svg)](sw.js)
[![No API keys](https://img.shields.io/badge/API%20keys-not%20required-2fd4a7.svg)](#how-the-generation-works-and-what-it-cannot-do)

**[▶ Open the studio](https://funstudiopro6-arch.github.io/ShortsForge/)** · **[Load the demo project](https://funstudiopro6-arch.github.io/ShortsForge/#idea)** · **[Download v2.0.0](https://github.com/funstudiopro6-arch/ShortsForge/releases/latest)** (10 MB kit · 3 MB skill pack)

**Forge Better Shorts.** A free, open-source YouTube Shorts creation studio that turns one idea into a complete, production-ready plan — idea, hook, script, storyboard, captions, editing plan, thumbnail prompt, SEO metadata, quality checklist and export.

No login. No subscription. No build step. No API keys. Everything runs in your browser and your projects stay on your device.

---

## Table of contents

- [What it does](#what-it-does)
- [Quick start](#quick-start)
- [Install as a package](#install-as-a-package)
- [Deploy to GitHub Pages](#deploy-to-github-pages)
- [Install on Android](#install-on-android)
- [How the generation works (and what it cannot do)](#how-the-generation-works-and-what-it-cannot-do)
- [Your data and privacy](#your-data-and-privacy)
- [Project structure](#project-structure)
- [Workflow and shortcuts](#workflow-and-shortcuts)
- [Accessibility and performance](#accessibility-and-performance)
- [Development tests](#development-tests)
- [Build release packages](#build-release-packages)
- [Documentation](#documentation)
- [Prompt templates](#prompt-templates)
- [What's in the download](#whats-in-the-download)
- [Example projects](#example-projects)
- [Media kit and handbook](#media-kit-and-handbook)
- [Demo, install and deep links](#demo-install-and-deep-links)
- [FAQ and roadmap](#faq-and-roadmap)
- [Manual acceptance test](#manual-acceptance-test)
- [Known limitations](#known-limitations)
- [Roadmap ideas](#roadmap-ideas)
- [Agent skills](#agent-skills)
- [Creator skill suite (20 skills)](#creator-skill-suite-20-skills)
- [AI agent entry points](#ai-agent-entry-points)
- [Community files](#community-files)
- [Contributing](#contributing)
- [License](#license)

---

## Why it stands out

- **A complete workflow, not a prompt box.** Ten connected stages keep one project from idea to upload checklist — script timings, storyboard, captions, editing recipe and metadata all agree with each other.
- **Honest by design.** Template-driven content is labelled as such, facts are marked for verification, captions are "estimated" (never "synced"), and the app never pretends to call an AI model, read audio or upload video.
- **Genuinely private and offline.** No accounts, cookies, analytics, fonts or API keys. Install it as a PWA and it works with the network off.
- **Phone-first, not phone-tolerable.** 360 px layouts, tap-sized controls, focus management, reduced-motion support and a dark creator-dashboard aesthetic.
- **Fast to verify.** Six test suites (200+ assertions) run on Node 20 and 22: static integrity, a full generator sweep, a jsdom click-through, persistence/import, docs links and packaging.
- **Agent-ready.** Two skill layers (`SKILL.md` + a 20-skill creator suite), Claude/Codex entry points, `CLAUDE.md`/`AGENTS.md`, a docs set and six reusable prompt templates.
- **Ship anywhere.** Open `index.html`, use GitHub Pages, run `npx shortsforge`, or download a release zip — no build step in any path.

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
npm start                 # node tools/serve.mjs → http://127.0.0.1:8080 (no install needed)
# or, with nothing but Python:
python3 -m http.server 8080
```

No `npm install`, no bundler, no build output.

---

## Install as a package

ShortsForge is published as an npm package with **zero runtime dependencies**. The package ships the whole site plus a tiny static server so you can preview it from anywhere — including your phone.

```bash
npx shortsforge                        # http://127.0.0.1:8080
npx shortsforge --port 3000            # different port
npx shortsforge --host 0.0.0.0         # reachable from your phone on the same Wi-Fi
npx shortsforge --root ./mysite        # serve an extracted release zip instead
```

Global install works the same way:

```bash
npm i -g shortsforge && shortsforge --port 8080
```

The server is deliberately boring: GET/HEAD only, ETag + `304` revalidation, directory traversal blocked, dotfiles hidden, correct MIME types, a styled `404.html`, and no dependency tree. Node **18.17+** is required for the CLI; the app itself needs no Node at all.

**Prefer a plain archive?** Download `shortsforge-<version>.zip` from [Releases](https://github.com/funstudiopro6-arch/ShortsForge/releases) (or build it yourself — see [Build release packages](#build-release-packages)), unzip it, and open `index.html` or drop the folder on any static host.

---

## Deploy to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then **Save**.
5. Your site appears at `https://<username>.github.io/ShortsForge/` within a minute or two.

Or skip the settings: the included workflow (`.github/workflows/deploy-pages.yml`) stages the app files and publishes them on every push to `main`. Choose **Source → GitHub Actions** once and it takes over. The `Tests` workflow runs the full suite on Node 20 and 22 for every push and pull request.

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
├── 404.html              # Styled GitHub Pages fallback
├── assets/
│   ├── favicon.svg
│   ├── apple-touch-icon.png
│   ├── icon-192.png
│   ├── icon-512.png      # maskable
│   ├── icon-maskable.svg
│   ├── og-image.png      # 1200×630 social card
│   └── kit/              # Media kit: covers, banner, square, logo, icon
├── docs/
│   ├── USAGE.md          # Stage-by-stage walkthrough and troubleshooting
│   ├── ARCHITECTURE.md   # Data flow, state model, staleness, rendering, tests
│   ├── DEPLOYMENT.md     # GitHub Pages, npm, archives, custom domains
│   ├── HONESTY.md        # What is template vs fact, verification checklist
│   ├── FAQ.md            # Short answers for creators
│   └── ROADMAP.md        # Shipped, next, later, not planned
├── examples/              # Five complete projects (JSON) + import guide
├── prompts/
│   ├── README.md         # How to pair reusable prompts with the workflow
│   ├── script.md, storyboard.md, thumbnail.md, seo.md, qc.md, series.md
├── skills/
│   ├── creator-suite.md  # 20 combined specialist skills (creative + production)
│   ├── ShortsForge-Skill-Pack.pdf  # Printable skill pack
│   ├── prompt-cards/     # Six 1350×1688 prompt cards
│   └── README.md         # Skills index and install notes
├── .claude/skills/shortsforge/SKILL.md   # Claude Code skill entry point
├── .agents/skills/shortsforge/SKILL.md   # Codex / agent skill entry point
├── CLAUDE.md             # Claude Code repository instructions
├── AGENTS.md             # Codex / agent repository instructions
├── tools/
│   ├── serve.mjs         # Zero-dependency static server (`npx shortsforge`)
│   ├── package.mjs       # Builds dist/ app + skill zips (minimal ZIP writer)
│   ├── build-assets.py   # Rebuilds the media kit, prompt cards and PDFs (dev-only)
│   └── protect-main.sh   # Applies branch protection with an admin token
├── test/                 # Optional dev tests (static, sweep, DOM, persistence, packaging)
├── .github/
│   ├── workflows/        # test.yml, deploy-pages.yml, release.yml
│   └── ISSUE_TEMPLATE/   # Bug and feature forms, PR template
├── package.json          # Publishable package: bin + files + dev scripts
├── SKILL.md              # Agent skill (YAML frontmatter): playbook, API, guardrails
├── README.md             # This file
├── CHANGELOG.md          # Release history (Keep a Changelog)
├── CONTRIBUTING.md       # Setup, style, content rules, release process
├── SECURITY.md           # Threat model and private reporting
├── CODE_OF_CONDUCT.md    # Contributor Covenant 2.1
├── CITATION.cff          # Citation metadata
├── LICENSE               # MIT
├── .editorconfig
├── .gitattributes
├── .nvmrc                # Node 20 for tooling
├── sitemap.xml, robots.txt  # Search-friendly metadata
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
- **Deep links:** the address bar mirrors the stage (`…/#idea`, `…/#captions`). Refresh, bookmark or share a link and the app opens on that stage; browser back/forward moves between stages.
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

## Development tests

The app itself needs no install. The only dev dependency is jsdom, used to boot the real page in Node:

```bash
npm install            # jsdom, dev-only
npm test               # all six suites
```

- `test/static-check.js` — duplicate IDs, missing icon symbols, unhandled `data-act` buttons, broken local asset paths.
- `test/sweep.js` — generates every niche × topic × duration × language × style combination and asserts scene durations, prompts, captions, tags and exports.
- `test/dom-smoke.js` — boots the real page in jsdom and clicks through every stage, saves, refreshes, reopens, renames, duplicates, deletes, exports and imports.
- `test/persistence-test.js` — reloads the app from saved `localStorage`, verifies stage/content restore, then tests JSON backup import (including malformed files) and localised narration.
- `test/docs-check.js` — verifies the guides and prompt templates exist, every relative Markdown link and anchor resolves, the README links the docs, and the changelog records the current release.
- `test/package-test.js` — validates the npm package metadata, boots `tools/serve.mjs` and checks status codes, headers, 304s, 404s, traversal blocking and method rejection, then builds the release zips and reads their central directory.

Run one at a time with `npm run test:static`, `test:sweep`, `test:dom`, `test:persist`, `test:docs` or `test:package`. CI (`.github/workflows/test.yml`) runs the whole suite on Node 20 and 22.

`node_modules/` is gitignored; nothing from the test stack ships to the browser.

---

## Build release packages

`tools/package.mjs` writes two dependency-free archives into `dist/` (gitignored):

```bash
npm run package
#   dist/shortsforge-2.0.0.zip         full app + handbook + media kit + examples (~10 MB)
#   dist/shortsforge-skill-2.0.0.zip   contract + 20-skill suite + PDF + prompt cards (~3 MB)
```

Both archives extract into their own top-level folder. On a `v*` tag, `.github/workflows/release.yml` runs the tests, builds both zips and attaches them to a GitHub release with generated notes.

---

## Documentation

| Guide | What it covers |
|-------|----------------|
| [docs/USAGE.md](docs/USAGE.md) | Ten-stage walkthrough, a 10-minute path, phone tips, library/backup rules, troubleshooting table. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | File roles, data flow, project schema, staleness rules, hash routing, storage keys, engine API, test harness notes. |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Pages from a branch, Pages with Actions, npm CLI, release archives, custom domains, cache/version updates. |
| [docs/HONESTY.md](docs/HONESTY.md) | What each generator actually does, the eight-point verification checklist, and wording rules for contributors. |
| [docs/FAQ.md](docs/FAQ.md) | Free? AI? uploads? languages? backups? offline? — short answers. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Shipped, next, later and explicitly not planned. |

---

## Prompt templates

[`prompts/`](prompts/README.md) holds six reusable, model-agnostic prompts matched to the workflow — script polish, storyboard and image prompts, thumbnail concept, honest metadata, pre-publish review and a five-Short series. Every template forbids invented facts and asks the model to flag what needs checking instead of pretending to verify it. They are optional enrichment; the app itself never calls a model.

---

## What's in the download

Two archives ship with every [release](https://github.com/funstudiopro6-arch/ShortsForge/releases):

**[`shortsforge-2.0.0.zip`](https://github.com/funstudiopro6-arch/ShortsForge/releases/latest) — ~10 MB**

- the whole static app (still ~0.6 MB on the wire — the page loads nothing from this archive);
- **The ShortsForge Handbook** — printable A5 PDF: usage, honesty rules, architecture, deployment, FAQ, roadmap;
- **media kit** — three 2160×3840 9:16 cover masters, a 1920×1080 banner, a 1080×1080 social square, 2048 px logo and 1024 px icon;
- **five example projects** — complete JSON plans across space, science, geography, gaming and mystery;
- all docs, six prompt templates, the skill suite and an installable PWA.

**[`shortsforge-skill-2.0.0.zip`](https://github.com/funstudiopro6-arch/ShortsForge/releases/latest) — ~3 MB**

- `SKILL.md` engineering contract and `skills/creator-suite.md` (20 specialist workflows);
- **The ShortsForge Skill Pack** PDF (printable A5);
- six 1350×1688 **prompt cards** for script, storyboard, thumbnail, SEO, QC and series;
- `.claude/skills/shortsforge/SKILL.md` and `.agents/skills/shortsforge/SKILL.md` entry points.

Sizes are deliberate and reproducible: `python3 tools/build-assets.py` rebuilds every asset, and `npm run package` rebuilds the archives.

---

## Example projects

[`examples/`](examples/README.md) contains five finished plans — 15 s punch, 30 s mythbust, 45 s list, 55 s cinematic and 60 s mystery. Import any of them through **Export → Import JSON** to study a complete project, or use them as starting points. They are template-generated exemplars, so facts and caption timings still need your check.

---

## Media kit and handbook

[`docs/MEDIA-KIT.md`](docs/MEDIA-KIT.md) documents every asset and how to use the covers (safe zones, text size, export sizes). The printable [handbook PDF](docs/ShortsForge-Handbook.pdf) bundles the docs into one file for offline reading or a print-out; the [skill pack PDF](skills/ShortsForge-Skill-Pack.pdf) does the same for the 20-skill creator suite.

---

## Demo, install and deep links

- **Demo project.** On a fresh project the Idea Lab shows *Load demo*. One click builds a complete 55-second plan for “The Moon” — ideas, series, hook, script, storyboard, captions, editing plan, thumbnail, SEO and a partly ticked checklist — saved as a normal library project you can delete.
- **Install prompt.** When the browser offers installation, an *Install app* button appears in **Export → Library & backups**; it uses the real `beforeinstallprompt` event, with a hint fallback.
- **Storage readout.** The same card reports how much this browser is using (`Browser storage: 84 KB · 3 saved projects`), so the 40-project cap never surprises anyone.
- **Deep links.** The URL mirrors the stage (`…/#idea`, `…/#captions`); refresh, bookmark or share and it opens there. Browser back/forward moves between stages.
- **Social preview.** `assets/og-image.png` (1200×630) plus Open Graph, Twitter card and JSON-LD `SoftwareApplication` metadata make shared links look intentional.

---

## FAQ and roadmap

Short answers live in [docs/FAQ.md](docs/FAQ.md): is it free, does it use AI, does it upload anything, commercial use, languages, backups, offline install, why timings are estimates. What is coming — and what is deliberately not — is in [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Manual acceptance test

The automated suites used while building are described in [SKILL.md](SKILL.md#10-testing-contract). For a human pass:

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

## Agent skills

ShortsForge ships **two complementary skill layers** plus ready-made entry points:

| Layer | File | Purpose |
|-------|------|---------|
| Engineering contract | [`SKILL.md`](SKILL.md) | Repo map, `window.SFGen` API, project model, recipes, test contract, guardrails. |
| Creative suite | [`skills/creator-suite.md`](skills/creator-suite.md) | 20 specialist creator workflows — strategy, research, ideas, hooks, scripts, retention, storyboards, visual prompts, thumbnails, captions, voiceover, sound, editing, SEO, quality/rights audit, series planning, analytics. |
| Claude Code entry | [`.claude/skills/shortsforge/SKILL.md`](.claude/skills/shortsforge/SKILL.md) | Loads both layers; already in this repository. |
| Codex / agent entry | [`.agents/skills/shortsforge/SKILL.md`](.agents/skills/shortsforge/SKILL.md) | Same, for agents that read `.agents/skills/`. |

`SKILL.md` is a self-contained [agent skill](https://docs.claude.com/en/docs/claude-code/skills) with YAML frontmatter (`name`, `description`, `license`, `version`, `compatibility`). The 20 modules live in one canonical file so the Claude and Codex entry points cannot drift apart.

Or take `shortsforge-skill-<version>.zip` from [Releases](https://github.com/funstudiopro6-arch/ShortsForge/releases) — it bundles `SKILL.md`, the creator suite, both entry points and the license. `npm run package` builds the same archive locally.

---

## Creator skill suite (20 skills)

[`skills/creator-suite.md`](skills/creator-suite.md) is a single operating manual, not 20 scattered prompts. Open the heading you need, or follow the production pipeline at the end of the file for a full pack.

1. Shorts Strategy Architect
2. Topic and Trend Researcher
3. Idea Lab Generator
4. Audience and Niche Positioning Specialist
5. Hook Architect
6. Shorts Scriptwriter
7. Retention and Story-Structure Editor
8. Storyboard and Shot-List Designer
9. AI Visual Prompt Engineer
10. Thumbnail and Cover Art Director
11. Caption and Subtitle Formatter
12. Voiceover and Narration Coach
13. Music and Sound-Design Planner
14. Editing Workflow Specialist
15. Maps, Geography, and Countryball Shorts Specialist
16. Science and Education Fact-Checker
17. YouTube SEO and Metadata Specialist
18. Upload Quality, Accessibility, and Rights Auditor
19. Series, Repurposing, and Content Calendar Planner
20. Analytics and Iteration Coach

The suite enforces the same honesty rules as the app: templates are not research, claims need real sources when accuracy matters, and nothing may be described as generated, rendered or uploaded unless it actually was.

---

## AI agent entry points

| Agent | Entry point | Repository instructions |
|-------|-------------|-------------------------|
| Claude Code | [`.claude/skills/shortsforge/SKILL.md`](.claude/skills/shortsforge/SKILL.md) | [`CLAUDE.md`](CLAUDE.md) |
| OpenAI Codex / compatible agents | [`.agents/skills/shortsforge/SKILL.md`](.agents/skills/shortsforge/SKILL.md) | [`AGENTS.md`](AGENTS.md) |

Both entry points reference `skills/creator-suite.md` rather than copying it. Install project-scoped by keeping these folders, or user-scoped:

```bash
mkdir -p ~/.claude/skills/shortsforge
cp .claude/skills/shortsforge/SKILL.md ~/.claude/skills/shortsforge/SKILL.md
mkdir -p ~/shortsforge-skills && cp skills/creator-suite.md ~/shortsforge-skills/
```

`CLAUDE.md` and `AGENTS.md` are standalone files: agents that do not support skills still get the repository rules (free/static-only, no secrets, every control functional, `npm test` before claiming done, honest labelling).

---

## Community files

| File | Purpose |
|------|---------|
| [CHANGELOG.md](CHANGELOG.md) | Every release, in Keep a Changelog format. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, what lives where, content rules, test gates, release steps. |
| [SECURITY.md](SECURITY.md) | Threat model (static, local storage, untrusted imports) and private reporting. |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1. |
| [CITATION.cff](CITATION.cff) | How to cite the project. |
| [SKILL.md](SKILL.md) | Engineering skill: architecture, generator API, project model, tests. |
| [skills/creator-suite.md](skills/creator-suite.md) | 20-skill creator suite for planning and producing Shorts. |
| [CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md) | Repository instructions for Claude Code and Codex-style agents. |

GitHub issue forms (bug report, feature request) and a pull-request checklist live in `.github/`.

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
