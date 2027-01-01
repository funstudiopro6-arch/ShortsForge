# Contributing to ShortsForge

Thanks for helping creators ship better Shorts. This project is deliberately small: a static site with no build step and no runtime dependencies, so contributing stays fast.

## Ground rules

- **Honesty first.** Never add copy that implies AI generation, audio analysis, automatic uploading or channel access. Everything the app claims must be true for a static, offline page.
- **No runtime dependencies.** The deployed app must keep working from `file://`, from GitHub Pages and offline via the service worker. Dev-only tooling is fine.
- **No keys, no tracking, no third-party requests.** Projects stay in the browser.
- **Every button works.** No dead controls, no "coming soon" placeholders, no console errors.
- **Mobile first.** Test at 360 px width before you test on desktop.

## Local setup

```bash
git clone https://github.com/funstudiopro6-arch/ShortsForge.git
cd ShortsForge
node tools/serve.mjs            # http://127.0.0.1:8080  (Node 18.17+, no install)
# or:
python3 -m http.server 8080
```

The app runs with no install at all — open `index.html` directly if you prefer.

Optional test tooling (jsdom only):

```bash
npm install
npm test
```

`npm test` runs five suites: static integrity, the generator sweep, the jsdom click-through, persistence/import, and packaging/CLI server. All of them must stay green.

## What to change where

| Change | Files |
|--------|-------|
| Niches, topics, facts, hooks, script templates, SEO copy | `generators.js` |
| Workflow stages, state, persistence, rendering, exports | `script.js` + `index.html` |
| Layout, design tokens, responsive rules | `style.css` |
| Server, packaging, CI | `tools/`, `package.json`, `.github/workflows/` |
| Usage and agent instructions | `README.md`, `SKILL.md` |

Rules of thumb:

- `generators.js` must stay pure: no DOM, no storage, deterministic output for a given config.
- Any new generated artifact belongs in `ARTIFACT_STAGES` and must go through the existing staleness rules.
- Any user-controlled text rendered into HTML must pass through `esc()` / `escAttr()`; toasts and labels use `textContent`.
- New UI strings must be escaped, sentence-cased and free of emoji in controls (emoji are allowed in caption styles).

## Writing content

- Titles and hooks must work for both singular and plural topics — avoid subject–verb agreement traps.
- Hooks must stand alone in under three seconds; never end mid-clause.
- One idea per scene; keep the 2.7 words/second budget.
- Facts should be verifiable and stated without invented numbers, dates or quotes. When you cannot source a fact, phrase it as a research prompt and mark the idea as scaffold content.
- Do not keyword-stuff titles, tags or descriptions.

## Tests before a pull request

```bash
node --check generators.js && node --check script.js
npm test
npx html-validate index.html 404.html   # optional, one-off network fetch
```

Manual pass: generate every stage, switch niche/tone/style/language/duration, save, refresh, reopen from the library, rename, duplicate, delete, export TXT and JSON, re-import the JSON, and click through a 360 px viewport.

## Commits and pull requests

- Keep commits focused and descriptive (`Add 55-second script template`, not `fix stuff`).
- One feature or fix per pull request; include what changed, why, and how you tested it.
- Use the pull-request template checklist.
- Screenshots or a short description of the mobile layout are welcome for UI changes.

## Releases

1. Update `CHANGELOG.md` and bump `version` in `package.json`.
2. Bump `CACHE_VERSION` in `sw.js` so installed clients refresh their shell.
3. Merge to `main`; the Pages workflow deploys automatically.
4. Tag `vX.Y.Z` and push the tag — the release workflow builds `dist/shortsforge-X.Y.Z.zip` and `dist/shortsforge-skill-X.Y.Z.zip` and attaches them to a GitHub release.

## Code of conduct

Participation is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Be kind, assume good intent, and keep feedback about the work.

## License

By contributing you agree that your work is released under the [MIT License](LICENSE).
