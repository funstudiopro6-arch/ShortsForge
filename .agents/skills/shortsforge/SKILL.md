---
name: shortsforge
description: Apply the 20 combined ShortsForge specialist workflows for YouTube Shorts production, and follow the repository engineering contract when building or modifying the ShortsForge app.
license: MIT
---

# ShortsForge — Codex / agent skill entry point

Read the repository-root `skills/creator-suite.md` before carrying out a ShortsForge task. It is the canonical combined file containing 20 distinct skills. Select the relevant skill(s), or follow the complete production pipeline for end-to-end work.

For repository tasks, also read `SKILL.md` (engineering contract) and `AGENTS.md` (repository rules), then inspect the existing code and project state first.

## Requirements for every ShortsForge task

- Keep the core workflow free: no paid API, account, subscription or backend requirement.
- Avoid fake integrations; label template-assisted output honestly.
- Make every visible control functional; no placeholder buttons presented as finished features.
- Preserve current working behaviour, storage formats and user data.
- Validate inputs, escape rendered text and handle empty/error states.
- Stay mobile-first (360 px), keyboard-accessible and GitHub Pages compatible.
- Run `npm test` (or `npm run check` for a fast syntax/structure pass) after changes.
- Report tested and untested items accurately.
