# Using ShortsForge

A practical walkthrough from a blank project to a shootable plan. Written for a phone first, because that is where most Shorts get planned.

## 1. Open the app

- **Deployed:** `https://<your-user>.github.io/ShortsForge/` (install it from Chrome's menu → *Add to Home screen*).
- **Local:** open `index.html`, or run `npx shortsforge` / `npm start` and visit `http://127.0.0.1:8080`.

No account, no sign-in, no upload. Everything you type stays in this browser.

## 2. The ten stages

The left rail (bottom chips on a phone) is the workflow. Each stage writes into the same project, so nothing is lost when you move around.

| Stage | What it gives you | What to do next |
|---|---|---|
| **01 Idea Lab** | Six angles with a curated fact behind each, plus an optional five-Short series | Pick one idea — it follows every later stage |
| **02 Hook Studio** | Six opening lines across curiosity, shock, question, story, challenge and reveal | Choose one that reads in under three seconds |
| **03 ScriptForge** | Scene-by-scene narration, visuals, captions, SFX, music, transitions and a CTA, timed to your duration | Read it out loud once and fix anything that trips you |
| **04 Storyboard** | Shot list: duration, image prompt, camera move, VO, overlay, SFX, music, transition | Copy prompts into your image tool or your shot notes |
| **05 Caption Studio** | Subtitle draft, punch captions, emoji variants, keywords, estimated timings, `.srt`/`.vtt` | Re-sync captions in your editor — the timings are estimates |
| **06 Editing Studio** | Cuts, zooms, shakes, transitions, grade, sound and subtitle placement for your editor | Follow it while you edit |
| **07 Thumbnail Studio** | Subject, background, composition, lighting, palette, angle, expression, text | Generate the image elsewhere; the app writes the brief |
| **08 SEOForge** | Title options, description, keywords, tags, hashtags, pinned comment | Choose one honest title |
| **09 Quality Check** | 18 checks across format, audio/captions, retention and metadata, plus notes | Tick honestly; unresolved items are shown in the summary |
| **10 Export** | TXT for the shoot, JSON backup, caption files, library tools | Save to library before you close the tab |

## 3. A 10-minute path

1. **Idea Lab** → pick a niche → *Generate ideas* → *Use this idea*.
2. **Hook Studio** → *Generate hooks* → *Use this hook*.
3. **ScriptForge** → duration 30s → *Write script* → read the word budget line.
4. **Storyboard** → *Build storyboard* → copy the first prompt.
5. **Caption Studio** → *Generate captions* → download `.srt`.
6. **Editing** → choose your app → skim the timeline.
7. **Thumbnail** → *Generate brief* → copy the prompt.
8. **SEO** → pick a title → copy description + tags.
9. **Quality Check** → tick what is genuinely done → add a note about what is blocked.
10. **Export** → *Download TXT* → *Save to library*.

## 4. Project library and backups

- **Save to library** takes a snapshot. Rename, duplicate, delete and search from the library dialog.
- **Download JSON** is a full backup, including checklist state. **Import JSON** restores it; malformed files are rejected with a visible error.
- **Backup all projects** exports the whole library as one file — do this before clearing browser data or switching phones.
- Storage keys: `shortsforge:draft:v1`, `shortsforge:projects:v1`, `shortsforge:prefs:v1`. The library caps at 40 projects.

## 5. Phone tips

- Install the PWA: it opens full-screen and works offline after the first visit.
- Captions and results are long — the stage chips at the top stay reachable, and each stage ends with a *Next* button.
- Use the browser's share sheet to send the TXT export to yourself, or copy the plan to your notes app.
- Turning the phone sideways keeps the same layout; nothing is hidden behind hover.

## 6. If something looks wrong

| Symptom | Cause | Fix |
|---|---|---|
| "Draft not saved" status | Storage full or private mode | Export JSON, delete old projects |
| Project vanished | Site data cleared, different browser/profile | Import your JSON backup |
| Captions drift | No audio analysis exists | Re-sync in your editor |
| Script ignores my topic | The script follows the *selected idea* | Pick an idea, or clear it and regenerate |
| Old version after an update | Service worker cache | Reload twice, or unregister the SW in DevTools |

## 7. What the app does not do

It does not call an AI model, read your audio, render video, generate images or upload to YouTube. See [HONESTY.md](HONESTY.md) for the full list and the verification checklist.
