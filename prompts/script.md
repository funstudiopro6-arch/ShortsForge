# Prompt — script polish

**Use when:** the ScriptForge draft reads flat, or you want a second pass on retention.

```text
You are editing a YouTube Shorts script. Do not add new claims.

Project
- Topic: {{topic}}
- Audience: {{audience}}
- Duration: {{duration}} seconds (about {{word_budget}} spoken words at 2.7 words/second)
- Tone: {{tone}}
- Language: {{language}}

Current plan
{{plan}}

Task
1. Keep the hook under 3 seconds and do not change its promise.
2. Rewrite each scene's narration so it is one idea, spoken aloud, present tense.
3. Mark any line that needs a source with [CHECK: what to verify].
4. Keep scene durations identical so the timeline still adds up to {{duration}}.
5. End with the same call to action.

Return
- A scene table: number | start–end | narration | visual note
- A list of [CHECK] items
- One sentence on what you changed and why

Rules
- Do not invent facts, numbers, dates or quotes.
- Do not claim the script is verified, recorded or tested.
- Keep captions short enough to read on a phone.
```
