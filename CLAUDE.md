# Claude Code instructions — ShortsForge

- Read [`skills/creator-suite.md`](skills/creator-suite.md) for the combined 20-skill creator manual before creative or product work.
- Use [`.claude/skills/shortsforge/SKILL.md`](.claude/skills/shortsforge/SKILL.md) as the Claude skill entry point; [`SKILL.md`](SKILL.md) is the engineering contract for the app.
- Inspect the repository before edits; preserve existing working features and user data formats.
- Keep the default product free, static-hostable, mobile-first, and free of mandatory API keys.
- Do not put secrets in frontend files or commit `.env` files.
- Make every visible control functional; avoid placeholder buttons presented as finished features.
- Run `npm test` after JavaScript changes (`npm run check` is the fast subset), and update docs when behaviour changes.
- Clearly distinguish generated templates from researched facts and real AI integrations.
- Keep `CACHE_VERSION` in `sw.js` bumped when the app shell changes, and bump `version` in `package.json` for releases.
