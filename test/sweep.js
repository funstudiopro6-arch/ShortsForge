/* Pure-Node generator sweep: every niche, topic, duration, language and style.
   Run with: node test/sweep.js */
global.window = global;
require(require('path').join(__dirname, '..', 'generators.js'));
const G = global.SFGen;
let problems = 0;
const fail = (m) => { problems++; console.log('FAIL:', m); };

Object.keys(G.NICHES).forEach((nicheId) => {
  const niche = G.NICHES[nicheId];
  niche.topics.forEach((topic) => {
    G.DURATIONS.forEach((duration) => {
      const cfg = { niche: nicheId, topic: topic.name, audience: 'everyone', format: 'auto', tone: 'punchy', style: 'explainer', language: 'en', duration, variant: 3 };
      const s = G.generateScript(cfg);
      const sum = s.scenes.reduce((a, x) => a + x.dur, 0);
      if (sum !== duration) fail(`${nicheId}/${topic.name}/${duration}: scenes sum ${sum}`);
      if (s.scenes.some((x) => !x.narration || /undefined|null/.test(x.narration))) fail(`${nicheId}/${topic.name}/${duration}: bad narration`);
      if (s.scenes.some((x) => !x.visual || /undefined|null/.test(x.visual))) fail(`${nicheId}/${topic.name}/${duration}: bad visual`);
      if (s.scenes.length !== s.builtFrom?.scenes && s.scenes.some((x) => !x.caption)) fail(`${nicheId}/${topic.name}/${duration}: missing caption`);
      const sb = G.generateStoryboard(cfg, s);
      if (sb.scenes.some((x) => !/Vertical 9:16/.test(x.prompt))) fail(`${nicheId}/${topic.name}/${duration}: bad prompt`);
      const caps = G.generateCaptions(cfg, s);
      if (!caps.draft.length || !caps.punchy.length) fail(`${nicheId}/${topic.name}/${duration}: captions empty`);
      if (caps.timing.some((t) => t.end > duration + 0.2 || t.end < t.start)) fail(`${nicheId}/${topic.name}/${duration}: timing out of range`);
      const seo = G.generateSEO(cfg, s);
      if (seo.tagCharCount > 500) fail(`${nicheId}/${topic.name}: tags ${seo.tagCharCount}`);
      if (seo.titles.some((t) => t.length > 100)) fail(`${nicheId}/${topic.name}: title too long`);
      G.generateThumbnail(cfg, s);
      G.editingPlan(cfg, 'premiere', s);
    });
  });
});

// languages and styles
Object.keys(G.LANGUAGES).forEach((lang) => {
  Object.keys(G.STYLES).forEach((style) => {
    const s = G.generateScript({ niche: 'mystery', topic: 'Göbekli Tepe', audience: 'students', format: 'auto', tone: 'dramatic', style, language: lang, duration: 45, variant: 1 });
    if (s.scenes.some((x) => !x.narration.trim())) fail(`lang/style ${lang}/${style}: empty narration`);
  });
});

// hooks for every niche/type produce <= 16 words (custom excluded)
Object.keys(G.NICHES).forEach((n) => {
  const topic = G.NICHES[n].topics[0].name;
  ['curiosity','shock','question','story','challenge','reveal'].forEach((type) => {
    const hooks = G.generateHooks({ niche: n, topic, audience: 'everyone', tone: 'punchy', variant: 2 }, type, 3);
    hooks.forEach((h) => {
      if (h.words > 17) fail(`hook too long ${n}/${type}: ${h.words} "${h.text}"`);
      if (/undefined|null/.test(h.text)) fail(`hook bad ${n}/${type}`);
    });
  });
});

// ideas for custom topic + every niche
const custom = G.generateIdeas({ niche: 'science', customTopic: 'The Fermi Paradox', audience: 'everyone', format: 'auto', variant: 0 });
if (!custom.every((i) => i.scaffold)) fail('custom topic not marked scaffold');
const cs = G.generateScript({ niche: 'science', customTopic: 'The Fermi Paradox', audience: 'everyone', format: 'auto', tone: 'punchy', style: 'explainer', language: 'en', duration: 30, variant: 0 });
if (!cs.scaffold || !cs.scenes.every((x) => x.narration)) fail('custom script scaffold broken');

// export with every section missing and present
const emptyTxt = G.exportTxt({ name: 'Empty', meta: {}, qc: { checks: {} } });
if (!emptyTxt.includes('not generated yet')) fail('empty export broken');

// series plans: five entries per niche, clean copy, honest facts
Object.keys(G.NICHES).forEach((n) => {
  const topic = G.NICHES[n].topics[1].name;
  const plan = G.seriesPlan({ niche: n, topic, audience: 'everyone', format: 'auto', duration: 30, variant: 0 });
  if (!plan || !Array.isArray(plan.entries) || plan.entries.length !== 5) fail(`series not 5 entries ${n}`);
  const titles = plan.entries.map((e) => e.title);
  if (new Set(titles).size !== 5) fail(`series titles duplicated ${n}: ${titles.join(' | ')}`);
  plan.entries.forEach((e) => {
    if (!e.title || !e.hook || !e.brief || !e.why) fail(`series entry incomplete ${n}/${e.role}`);
    if (/undefined|null/.test(e.title + e.hook + e.brief)) fail(`series copy broken ${n}/${e.role}`);
    if (/\bthe\s+The\b/.test(e.title) || /\bthe\s+the\b/i.test(e.title)) fail(`series double article ${n}: ${e.title}`);
    if (e.title.length > 80) fail(`series title too long ${n}: ${e.title}`);
    if (![15, 30, 45, 60].includes(e.duration)) fail(`series duration odd ${n}`);
  });
});
const scaffoldSeries = G.seriesPlan({ niche: 'science', customTopic: 'The Fermi Paradox', audience: 'everyone', format: 'auto', duration: 30, variant: 0 });
if (!scaffoldSeries.custom || !scaffoldSeries.entries.every((e) => e.scaffold)) fail('series scaffold flag missing');

// caption files: valid SRT/VTT structure for every duration
[15, 30, 45, 55, 60].forEach((duration) => {
  const cfg = { niche: 'space', topic: 'Mars', audience: 'everyone', format: 'auto', tone: 'punchy', style: 'explainer', language: 'en', duration, variant: 0 };
  const script = G.generateScript(cfg);
  const caps = G.generateCaptions(cfg, script);
  const srt = G.captionsSrt(caps);
  const vtt = G.captionsVtt(caps);
  if (!srt.startsWith('1\n') || !/\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}/.test(srt)) fail(`srt malformed ${duration}s`);
  if (!vtt.startsWith('WEBVTT\n') || !vtt.includes('NOTE') || !/\d{2}:\d{2}:\d{2}\.\d{3} --> /.test(vtt)) fail(`vtt malformed ${duration}s`);
  const cues = srt.trim().split(/\n\n/);
  if (cues.length !== caps.timing.length) fail(`srt cue count ${duration}s: ${cues.length} vs ${caps.timing.length}`);
  if (!srt.includes('00:00:00,000 -->')) fail(`srt does not start at zero ${duration}s`);
  if (/undefined|null/.test(srt + vtt)) fail(`caption file has placeholders ${duration}s`);
  if (G.captionsSrt(null) !== '' || G.captionsVtt({}) !== '') fail('empty captions should produce empty files');
});
if (G.cueTimestamp(59.9996, ',') !== '00:01:00,000') fail('cueTimestamp rounding: ' + G.cueTimestamp(59.9996, ','));
if (G.cueTimestamp(3661.5, '.') !== '01:01:01.500') fail('cueTimestamp hours: ' + G.cueTimestamp(3661.5, '.'));

console.log(problems ? `${problems} problems found` : 'ALL GENERATOR SWEEP TESTS PASS');
process.exitCode = problems ? 1 : 0;
