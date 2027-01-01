# Changelog

All notable changes to ShortsForge are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] — 2026-12-29

The downloadable production kit: handbook, media kit, worked examples, prompt cards.

### Added

- **The ShortsForge Handbook** — printable A5 PDF (`docs/ShortsForge-Handbook.pdf`) combining usage, honesty rules, architecture, deployment, FAQ and roadmap with the brand cover.
- **Media kit** — three 2160×3840 9:16 cover masters, a 1920×1080 banner, a 1080×1080 social square, a 2048 px transparent logo and a 1024 px icon, documented in `docs/MEDIA-KIT.md`.
- **Five example projects** — complete JSON plans (space, science, geography, gaming, mystery) with an import guide in `examples/README.md`.
- **Skill pack PDF and six prompt cards** — printable A5 suite plus 1350×1688 cards for script, storyboard, thumbnail, SEO, QC and series.
- **`tools/build-assets.py`** — reproducible generator for every image and PDF, with size budgets.
- **`tools/protect-main.sh`** — one-command branch protection (PR reviews, required `Tests` check, no force pushes/deletions); the same rules are documented in `docs/DEPLOYMENT.md`.

### Changed

- Release archives are now deliberately sized: **~10 MB** app kit (app + handbook + media kit + examples) and **~3 MB** skill pack (contract + suite + PDF + prompt cards). The web app itself is unchanged at ~0.6 MB and never downloads these extras.
- README documents exactly what is inside both archives, the example projects and the media kit.
- Version bumped to **2.0.0**; `CACHE_VERSION` bumped.

### Fixed

- **Packaging bug:** the ZIP writer's directory walk dropped files in nested folders (`assets/kit/`, `skills/prompt-cards/`) and crashed on recursion. Nested assets now package correctly and are covered by size/entry assertions.

## [1.3.0] — 2026-12-29

Discovery and first-run polish: demo project, install prompt, social card, FAQ.

### Added

- **Demo project** — one click in Idea Lab generates a complete 55-second plan (“The Moon”): ideas, five-Short series, hook, script, storyboard, captions, editing plan, thumbnail, SEO and a partly ticked checklist, saved as an ordinary library project.
- **Install prompt** — real `beforeinstallprompt` support with an *Install app* button and an `appinstalled` confirmation.
- **Storage readout** — the export screen reports local storage usage and saved-project count.
- **Social card and metadata** — `assets/og-image.png` (1200×630), Open Graph and Twitter tags, canonical URL, JSON-LD `SoftwareApplication`, `sitemap.xml` and `robots.txt`.
- **FAQ and roadmap** — `docs/FAQ.md` and `docs/ROADMAP.md`, linked from the README.
- **README overhaul** — hero card, live-demo link, status/version/license/PWA badges, a “Why it stands out” section, and a dedicated demo/install/deep-link section.
- **Stronger test reporting** — the jsdom suite now counts failed assertions and fails loudly; docs gate checks the social card, structured data, sitemap and robots file.

### Changed

- Version bumped to **1.3.0**; `CACHE_VERSION` bumped so installed copies refresh.
- Release zips and the Pages workflow ship `sitemap.xml`, `robots.txt` and the social card.

## [1.2.0] — 2026-12-29

Full upgrade: series planning, subtitle files, deep links, docs and prompt library.

### Added

- **Five-Short series planner** — Idea Lab now builds a linked five-part arc (Anchor, Mechanism, Myth, Comparison, Takeaway) from the current topic, reusing curated facts. Series plans are copied per entry, included in the TXT export and stored in the project JSON.
- **Subtitle file export** — `captionsSrt()` and `captionsVtt()` turn the estimated caption timings into valid `.srt` and `.vtt` files with an honesty note; download buttons live in Caption Studio and the Export stage.
- **Shareable stage links** — the URL now mirrors the active stage (`#idea`, `#captions`, …), refreshes land on the same stage, and browser back/forward moves between stages.
- **Documentation set** — `docs/USAGE.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/HONESTY.md`, linked from the README and the engineering skill.
- **Prompt library** — `prompts/` with six reusable, model-agnostic templates (script polish, storyboard, thumbnail, SEO, pre-publish QC, series) plus usage rules.
- **Docs gate** — `test/docs-check.js` verifies guides, relative links and anchors, prompt templates and README coverage; wired into `npm test`.

### Changed

- Version bumped to **1.2.0**; service-worker cache version bumped so installed copies refresh their shell.
- Release packages and the Pages workflow now include `docs/` and `prompts/`.
- README structure, TOC and stage notes updated for the new outputs.

### Fixed

- Caption timestamp rounding now carries correctly at 59.9995 s and beyond an hour (no invalid `00:00:60,000` cues).
- Series and caption-file output is covered by the generator sweep and the jsdom click-through, so grammar and structure regressions fail CI.

## [1.1.0] — 2026-12-29

Creator skill suite and multi-agent entry points.

### Added

- **Creator skill suite** — `skills/creator-suite.md`: 20 combined specialist workflows (strategy, topic research, idea generation, audience positioning, hooks, scripting, retention editing, storyboards, visual prompts, thumbnails, captions, voiceover, sound design, editing, maps/geography, fact-checking, SEO, quality/rights audit, series planning, analytics) with an operating-principles section, full production pipeline and output contract.
- **Skills index** — `skills/README.md` maps the creative suite, engineering contract, entry points and install steps.
- **Claude Code entry point** — `.claude/skills/shortsforge/SKILL.md` (loads the suite plus the engineering contract).
- **Codex / agent entry point** — `.agents/skills/shortsforge/SKILL.md`.
- **Repository agent instructions** — `CLAUDE.md` and `AGENTS.md`: free/static-only rules, no secrets, functional controls, honest labelling, `npm test` gate.
- **`npm run check`** — fast syntax, ID, icon and asset-path gate for agents and quick local runs.

### Changed

- Version bumped to **1.1.0**; `npx shortsforge --version` now reads the version from `package.json`.
- Release packages include `skills/`, `CLAUDE.md` and `AGENTS.md`; the skill zip now bundles the full skill package (contract, suite, both entry points, license).
- README documents the two skill layers and the agent entry points.

### Not adopted

- Standalone markdown issue templates and a second Pages workflow were not added: this repository already ships richer YAML issue forms and a Pages workflow that stages only the app files, so duplicates would split maintenance and double-deploy.

## [1.0.0] — 2026-12-29

First public release: **Forge Better Shorts.**

### Added

- **Guided 10-stage workflow** — Idea Lab, Hook Studio, ScriptForge, Storyboard Studio, Caption Studio, Editing Studio, Thumbnail Studio, SEOForge, Upload Quality Checker and Export, with stage navigation, progress and per-stage completion state.
- **Idea Lab** — 8 niches (science/tech, geography, history, AI/future, education/facts, gaming, space, mystery), curated topics plus custom-topic scaffold mode, audience and video-format selection, six generated angles per run.
- **Hook Studio** — six hook styles (curiosity, shock, question, story, challenge, reveal), read-time estimates against the three-second window, rationale and first-frame suggestions.
- **ScriptForge** — 15/30/45/55/60-second scripts with hook, scene-by-scene narration, visuals, voiceover notes, captions, SFX, music, transitions and CTA; English, Hindi, Hinglish and Spanish framing; word-budget feedback.
- **Storyboard Studio** — scene number, duration, image prompt, camera move, VO, overlay, SFX, music, transition, copy-as-prompt.
- **Caption Studio** — subtitle draft, short captions, highlighted keywords and emoji captions with clearly-labelled *estimated* timing (no audio analysis, no sync claims).
- **Editing Studio** — plans for CapCut, Alight Motion, Premiere Pro, After Effects and DaVinci Resolve covering cuts, zooms, shakes, transitions, grading, sound and subtitle placement.
- **Thumbnail Studio** — subject, background, composition, lighting, palette, angle, expression and text prompt.
- **SEOForge** — title candidates, description, keywords, tags, hashtags, pinned comment and search phrases, without keyword stuffing.
- **Upload Quality Checker** — 18 interactive checks across format, audio/subtitles, retention and metadata, with notes and completeness scoring.
- **Project library** — save, rename, duplicate, delete, search, open; autosaved draft and preferences; max 40 projects in `localStorage`.
- **Exports** — full TXT production plan and JSON project/backup export, JSON import, copy-to-clipboard, print stylesheet.
- **Offline PWA** — service worker offline shell, web app manifest, SVG and PNG icons, installable on Android.
- **Packaging** — publishable npm package (`npx shortsforge`, zero-dependency static server in `tools/serve.mjs`) and `npm run package` release zips for the app and the skill (`tools/package.mjs`, no dependencies).
- **Agent skill** — `SKILL.md` with YAML frontmatter: short-form strategy playbook, content-engine API, project model, recipes, testing contract and guardrails.
- **Docs and community files** — README, CHANGELOG, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, CITATION.cff, MIT LICENSE, issue and pull-request templates, CI, GitHub Pages and release workflows.
- **Tests** — static integrity check, niche × topic × duration × language × style generator sweep, jsdom click-through, persistence/import test and packaging/CLI-server test.

### Fixed

- Mixed-topic projects no longer lose their curated topic when ideas are generated; an explicitly chosen idea still drives the script, storyboard and exports.
- Regenerating a script now invalidates downstream storyboard, captions, SEO, thumbnail and editing plans instead of leaving stale content behind.
- Hook and title templates are agreement-neutral, so plural and singular topics both read correctly; hooks no longer end mid-clause.
- Fact banks are consumed once per script, with topic-angle fallbacks instead of repeated lines.
- Backup export always includes the newest draft; brand links no longer jump the page; the manifest no longer declares an `id` that breaks GitHub Pages scopes.

### Notes

- Generation is **template-driven**, not AI. Facts, rights and metadata must be verified by the creator; the UI says so on every relevant panel.
- Caption timing is an estimate derived from duration and word count — the app does not read audio.
- Non-English modes localise framing and calls to action; factual lines stay in English and are labelled as such.

[2.0.0]: https://github.com/funstudiopro6-arch/ShortsForge/releases/tag/v2.0.0
[1.3.0]: https://github.com/funstudiopro6-arch/ShortsForge/releases/tag/v1.3.0
[1.2.0]: https://github.com/funstudiopro6-arch/ShortsForge/releases/tag/v1.2.0
[1.1.0]: https://github.com/funstudiopro6-arch/ShortsForge/releases/tag/v1.1.0
[1.0.0]: https://github.com/funstudiopro6-arch/ShortsForge/releases/tag/v1.0.0
