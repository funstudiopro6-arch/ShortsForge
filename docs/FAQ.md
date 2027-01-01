# FAQ

### Is ShortsForge really free?

Yes. MIT licensed, no account, no trial, no upsell. It runs as static files, so hosting is free on GitHub Pages too.

### Does it use AI?

No. Every plan is assembled from a curated topic bank and templates in `generators.js`. The UI says "template-driven" everywhere on purpose. Optional [prompt templates](../prompts/README.md) exist if *you* want to take a draft to a model of your choice — that is your call, not a hidden backend.

### Does it upload my ideas?

No. There are no network calls, no analytics and no fonts or scripts from third parties. Projects live in this browser's `localStorage`.

### Will it edit my video or upload to YouTube?

No. It produces the plan — script, shot list, captions, edit recipe, metadata, checklist. You shoot and edit in CapCut, Premiere, Resolve, After Effects or Alight Motion, and upload yourself.

### Why are the caption timings estimated?

The app never reads audio. Timings come from scene durations and word counts, which is close but not frame-accurate. The `.srt` and `.vtt` exports carry a NOTE saying so; re-sync in your editor (CapCut auto-captions, Premiere *Auto Transcribe*, Resolve subtitle track) before publishing.

### Can I use the output commercially?

Yes — the MIT license covers the app and the generated text. You are responsible for the facts, the footage, the music and the claims you publish. See [HONESTY.md](HONESTY.md).

### Which languages are supported?

Script framing is available in English, Hindi, Hinglish, Spanish, Portuguese, Indonesian and Arabic. Non-English modes localise scene framing and calls to action; factual lines stay in English and are labelled as such. The interface itself is English.

### How do I back up my work?

**Export → Download JSON** for one project, or **Backup all projects** for the whole library. **Import JSON** restores a backup; malformed files are rejected with a visible error. Clearing browser data deletes local projects, so export anything you care about.

### Does it work offline / as an app?

Yes. On GitHub Pages the service worker caches the shell after the first visit, and Chrome can install it to your home screen. Opening `index.html` from disk also works, minus the offline cache and install prompt.

### What if I link to a specific stage?

The URL mirrors the stage — `…/#script`, `…/#captions`, `…/#export`. Share or bookmark it and the app opens there.

### Why is the design dark-only?

It is a creator-tool aesthetic and keeps the CSS small and fast on phones. A light theme is on the [roadmap](ROADMAP.md), not promised.

### How can I help?

Star the repo, report content-bank mistakes (facts especially), or send a pull request. [CONTRIBUTING.md](../CONTRIBUTING.md) has the rules; `npm test` is the gate.
