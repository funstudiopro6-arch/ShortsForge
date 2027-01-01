# Codex / agent instructions — ShortsForge

Read [`skills/creator-suite.md`](skills/creator-suite.md) (the single combined file containing 20 specialist skills) and [`.agents/skills/shortsforge/SKILL.md`](.agents/skills/shortsforge/SKILL.md) before relevant tasks. For code work, [`SKILL.md`](SKILL.md) holds the architecture, generator API and test contract.

## Repository rules

- Inspect the current code and `git diff` before making changes.
- Preserve functional behaviour and avoid unnecessary rewrites.
- The default app must remain usable without paid APIs, accounts or backend services.
- Never expose private API keys or credentials in browser code.
- Keep the app responsive on Android-sized screens and compatible with GitHub Pages.
- Validate forms, empty states, local persistence, exports and keyboard interactions.
- Run `npm test` before finishing (`npm run check` for a fast pass); report any checks that could not be run.
- Update README/docs if setup or user-facing behaviour changes.

## Writing rules

- Templates are not research: verify claims, names, dates, maps and statistics, and cite sources when accuracy matters.
- Do not invent citations, metrics or test results.
- Keep titles, hooks and captions honest — no fabricated urgency or clickbait that the video does not pay off.
