# Skills directory guide

ShortsForge intentionally keeps all **20 specialist workflows in one canonical file:** [`creator-suite.md`](creator-suite.md).

| Layer | Where | What it is for |
|-------|-------|----------------|
| Creative suite | [`skills/creator-suite.md`](creator-suite.md) | 20 combined specialist skills: strategy, research, ideas, hooks, scripts, retention, storyboards, visual prompts, thumbnails, captions, voiceover, sound, editing, SEO, quality/rights audit, series planning, analytics. |
| Claude Code entry point | [`.claude/skills/shortsforge/SKILL.md`](../.claude/skills/shortsforge/SKILL.md) | Skill manifest that loads the suite and the engineering contract. |
| Codex / compatible agents | [`.agents/skills/shortsforge/SKILL.md`](../.agents/skills/shortsforge/SKILL.md) | Same manifest for agents that read `.agents/skills/`. |
| Repository agent rules | [`CLAUDE.md`](../CLAUDE.md) and [`AGENTS.md`](../AGENTS.md) | Standalone instruction files for agents working in this repo. |
| Engineering contract | [`SKILL.md`](../SKILL.md) | App architecture, `window.SFGen` API, project model, tests and guardrails. |

The entry points reference the shared master file instead of duplicating the 20 modules, so Claude and Codex instructions stay aligned. When a skill module changes, change it in `creator-suite.md` once.

## Install for an agent

```bash
# Claude Code (project scope) — the folder is already in this repo
mkdir -p .claude/skills/shortsforge
cp .claude/skills/shortsforge/SKILL.md /path/to/project/.claude/skills/shortsforge/SKILL.md
cp skills/creator-suite.md /path/to/project/skills/creator-suite.md

# Codex / AGENTS.md-compatible agents
cp .agents/skills/shortsforge/SKILL.md /path/to/project/.agents/skills/shortsforge/SKILL.md
```

A downloadable `shortsforge-skill-<version>.zip` containing `SKILL.md`, this suite and both entry points is attached to every [release](https://github.com/funstudiopro6-arch/ShortsForge/releases) (or build it with `npm run package`).

## Using the suite

- **One specialist task** (for example "critique this hook") → open the matching `## Skill NN — …` heading in `creator-suite.md`.
- **A full production pack** → follow *Full ShortsForge Production Pipeline* at the end of the file and return the sections listed in *ShortsForge Output Contract*.
- **Changing the app** → use [`SKILL.md`](../SKILL.md) and the repository rules in [`CONTRIBUTING.md`](../CONTRIBUTING.md); the suite's *Application and Coding Mode* section is the short version.

The suite does not make claims current or verified: research must be done with real sources when accuracy matters, and templates must never be presented as researched facts or as AI-generated output.
