---
name: shortsforge
description: Use the 20-skill ShortsForge creator suite for Shorts strategy, research, ideas, hooks, scripts, storyboards, visuals, captions, voiceover, sound, editing, SEO, quality checks, analytics, and for extending the ShortsForge app itself.
license: MIT
---

# ShortsForge — Claude skill entry point

When this skill is relevant, read the repository-root [`skills/creator-suite.md`](../../../skills/creator-suite.md). It is the canonical combined source and contains all 20 specialist skills in one document; do not create 20 separate skill files unless the user explicitly asks for that migration.

- **Creative or production work:** pick the matching `## Skill NN — …` module, or follow *Full ShortsForge Production Pipeline* for end-to-end assignments, and answer in the *ShortsForge Output Contract* format.
- **Code work:** read [`SKILL.md`](../../../SKILL.md) (architecture, `window.SFGen` API, project model, tests) and the repository rules in [`CLAUDE.md`](../../../CLAUDE.md).

Follow the operating principles, quality gates and capability labels in the suite: never present a template as researched fact or as AI output, never invent citations, and never claim media was generated, rendered or uploaded unless it actually was. For current information, research with real sources and cite them. For code changes, inspect the repository first, preserve working features, keep the basic product free and static-hostable, and run `npm test` before claiming completion.
