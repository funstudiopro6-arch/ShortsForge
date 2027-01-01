/* =====================================================================
   ShortsForge — generators.js
   Local, template-driven content engine for YouTube Shorts planning.

   Everything here runs offline in the browser. No APIs, no keys, no
   network calls. Output is a *draft scaffold* built from curated content
   banks + deterministic templates — always verify facts, rights and
   claims before publishing.

   Exposed as window.SFGen.
   ===================================================================== */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------
     1. Small utilities + deterministic random
     --------------------------------------------------------------- */

  /** Fast string hash (FNV-1a) so "Regenerate" is reproducible per seed. */
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** mulberry32 PRNG — tiny, fast, good enough for text variation. */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rngFor() {
    return mulberry32(hashSeed(Array.prototype.join.call(arguments, '|')));
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function cap(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  function wordCount(s) {
    const t = String(s || '').trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function mmss(sec) {
    const s = Math.max(0, Math.round(sec));
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  }

  /** Speech rate used for every estimate in the app (words per second). */
  const WPS = 2.7;

  function secondsFor(text) {
    return Math.round((wordCount(text) / WPS) * 10) / 10;
  }

  const STOPWORDS = new Set(
    ('the a an and or but if then than that this these those is are was were be been being to of in on at by for with from as it its ' +
      'you your we our they their he she his her not no yes do does did done can could would should will just about into over under more most ' +
      'very really actually because while when what which who whom how why all any some each every other another such only also there here ' +
      'have has had i me my mine us them up down out off so now new one two usually around often sometimes always never almost nearly ' +
      'exactly roughly quite even still much many less more another something anything everything thing things part parts way ways ' +
      'make makes made get gets got goes going come comes came take takes took said says say see sees seen look looks looking')
      .split(' ')
  );

  /* ---------------------------------------------------------------
     2. Languages, tones, styles, formats, audiences
     --------------------------------------------------------------- */

  /* Languages localise the *frames* of a script: lead-ins, transitions,
     CTAs and caption labels. Curated fact lines stay in English (the
     source language of the content banks). The UI says this plainly. */
  const LANGUAGES = {
    en: {
      label: 'English',
      dir: 'ltr',
      lead: {
        context: ['Here is what actually happens.', 'Start with the setup.', 'This is the part people skip.'],
        payload: ['And it gets better.', 'Then there is this.', 'Here is the detail that lands.'],
        twist: ['But here is the part that flips it.', 'And that is the twist.', 'Then the story turns.'],
        listicle: ['Number {n}.', 'Point {n}.', 'Idea {n}.']
      },
      cta: ['Follow for more like this.', 'Save this one — you will want it later.', 'Comment which one surprised you.'],
      myth: 'Everyone says the opposite.',
      know: 'Did you know?',
      outro: 'Forge better Shorts.'
    },
    hi: {
      label: 'Hindi (Hinglish)',
      dir: 'ltr',
      lead: {
        context: ['Yeh hai asli baat.', 'Pehle setup samajh lo.', 'Yeh part log skip kar dete hain.'],
        payload: ['Aur yeh interesting part hai.', 'Ab yeh dekho.', 'Yeh detail sabse zyada chalti hai.'],
        twist: ['Lekin twist yeh hai.', 'Aur yahan kahani palat jaati hai.', 'Ab asli baat.']
      },
      cta: ['Aisi videos ke liye follow karo.', 'Save karo, baad mein kaam aayega.', 'Comment karo — aapko kya laga?'],
      myth: 'Log ulta kehte hain.',
      know: 'Kya aap jaante the?',
      outro: 'Forge better Shorts.'
    },
    es: {
      label: 'Spanish',
      dir: 'ltr',
      lead: {
        context: ['Esto es lo que realmente pasa.', 'Primero, el contexto.', 'Esto es lo que casi nadie cuenta.'],
        payload: ['Y aquí viene lo interesante.', 'Ahora mira esto.', 'Este detalle lo cambia todo.'],
        twist: ['Pero aquí está el giro.', 'Y ahí cambia la historia.', 'Ahora la parte inesperada.']
      },
      cta: ['Sígueme para más.', 'Guarda este video.', 'Comenta qué te sorprendió.'],
      myth: 'Muchos dicen lo contrario.',
      know: '¿Sabías que...?',
      outro: 'Forge better Shorts.'
    },
    pt: {
      label: 'Portuguese',
      dir: 'ltr',
      lead: {
        context: ['É isso que realmente acontece.', 'Primeiro, o contexto.', 'Esse é o detalhe que quase ninguém conta.'],
        payload: ['E aqui vem a parte interessante.', 'Agora olha isso.', 'Esse detalhe muda tudo.'],
        twist: ['Mas o detalhe é esse.', 'E aí a história vira.', 'Agora a parte inesperada.']
      },
      cta: ['Segue para mais.', 'Salva esse vídeo.', 'Comenta o que te surpreendeu.'],
      myth: 'Muita gente diz o contrário.',
      know: 'Você sabia?',
      outro: 'Forge better Shorts.'
    },
    id: {
      label: 'Indonesian',
      dir: 'ltr',
      lead: {
        context: ['Ini yang sebenarnya terjadi.', 'Mulai dari konteksnya.', 'Ini bagian yang sering dilewatkan.'],
        payload: ['Dan ini bagian menariknya.', 'Sekarang lihat ini.', 'Detail ini mengubah semuanya.'],
        twist: ['Tapi ini twist-nya.', 'Dan di sini ceritanya berubah.', 'Sekarang bagian tak terduga.']
      },
      cta: ['Follow untuk konten lain.', 'Simpan video ini.', 'Komentar apa yang paling mengejutkan.'],
      myth: 'Banyak orang bilang sebaliknya.',
      know: 'Tahukah kamu?',
      outro: 'Forge better Shorts.'
    },
    ar: {
      label: 'Arabic',
      dir: 'rtl',
      lead: {
        context: ['إليك ما يحدث فعلاً.', 'أولاً، السياق.', 'هذه هي التفصيلة التي يغفلها الكثيرون.'],
        payload: ['والجزء المثير هو هذا.', 'الآن انظر إلى هذا.', 'هذه التفصيلة تغيّر كل شيء.'],
        twist: ['لكن المفاجأة هنا.', 'وهنا تنقلب القصة.', 'الآن الجزء غير المتوقع.']
      },
      cta: ['تابعني للمزيد.', 'احفظ هذا الفيديو.', 'علّق بما أدهشك.'],
      myth: 'الكثيرون يقولون العكس.',
      know: 'هل كنت تعلم؟',
      outro: 'Forge better Shorts.'
    }
  };

  /* Tone changes delivery language, pacing and CTA flavour. */
  const TONES = {
    punchy: {
      label: 'Punchy',
      desc: 'Short sentences, hard cuts, zero filler.',
      pace: 1.06,
      leads: {
        context: ['Quick context.', 'Straight to it.', 'Here is the setup.'],
        payload: ['Watch this.', 'Then there is this.', 'Here is the detail.'],
        twist: ['Plot twist.', 'And then it flips.', 'But here is the catch.']
      },
      cta: ['Follow for more in under a minute.', 'Save it. Thank me later.'],
      tips: 'Cut every 1.5–2s, land a new fact before the viewer can scroll.'
    },
    cinematic: {
      label: 'Cinematic',
      desc: 'Big visuals, deliberate pacing, film-trailer energy.',
      pace: 0.94,
      leads: {
        context: ['Every story starts somewhere.', 'It begins quietly.', 'Set the scene.'],
        payload: ['Look closer.', 'And then this.', 'Follow the light.'],
        twist: ['Then the frame shifts.', 'And the picture changes.', 'One detail breaks the pattern.']
      },
      cta: ['Follow for the next frame.', 'Save this for your next watch.'],
      tips: 'Hold wide shots a beat longer, let the score carry the first second.'
    },
    documentary: {
      label: 'Documentary',
      desc: 'Calm authority, evidence first, no hype.',
      pace: 0.97,
      leads: {
        context: ['The record tells a different story.', 'Start with what is documented.', 'The facts come first.'],
        payload: ['The evidence goes further.', 'There is more on record.', 'Here is what the data shows.'],
        twist: ['Only part of the picture is public.', 'And that is where it gets complicated.', 'The obvious answer is incomplete.']
      },
      cta: ['Follow for more from the archive.', 'Save this if you want the sources.'],
      tips: 'Name the source on screen for one beat — it buys trust in seconds.'
    },
    friendly: {
      label: 'Friendly',
      desc: 'Warm, plain-spoken, talking-to-a-friend energy.',
      pace: 1,
      leads: {
        context: ['Okay, quick context.', 'Real quick.', 'So here is the setup.'],
        payload: ['Here is the fun part.', 'And this bit is great.', 'Then there is this.'],
        twist: ['And here is where it gets weird.', 'Which makes no sense, until it does.', 'Then it gets strange.']
      },
      cta: ['Follow if you like these.', 'Send this to the friend who needs it.'],
      tips: 'Smile in the voiceover, keep captions conversational.'
    },
    dramatic: {
      label: 'Dramatic',
      desc: 'Stakes-first, slow reveal, cinematic pauses.',
      pace: 0.92,
      leads: {
        context: ['Nobody expected this.', 'It started with a warning.', 'Everything looked normal.'],
        payload: ['And it got worse.', 'Then they looked closer.', 'That was only the beginning.'],
        twist: ['Then everything changed.', 'And that is when it broke.', 'No one saw the turn coming.']
      },
      cta: ['Follow before part two drops.', 'Save this — it matters later.'],
      tips: 'Pause 0.4s before the reveal and drop the music out completely.'
    },
    funny: {
      label: 'Funny',
      desc: 'Dry humour, absurd comparisons, self-aware captions.',
      pace: 1.04,
      leads: {
        context: ['So, funny story.', 'This is ridiculous.', 'Okay, hear me out.'],
        payload: ['Naturally, it got worse.', 'Of course it did.', 'And it gets better.'],
        twist: ['Plot twist nobody ordered.', 'This is the part that broke me.', 'And then it spiralled.']
      },
      cta: ['Follow, or do not. I am not your dad.', 'Save it and pretend you found it first.'],
      tips: 'Land the joke visually, not with an extra sentence.'
    },
    educational: {
      label: 'Educational',
      desc: 'Teach one idea well — definitions, examples, payoff.',
      pace: 0.96,
      leads: {
        context: ['Here is the basic idea.', 'Start with the definition.', 'First, the concept.'],
        payload: ['Here is an example.', 'Now apply it.', 'And this is how it works.'],
        twist: ['And here is the catch.', 'But there is a limit.', 'That leads to one problem.']
      },
      cta: ['Follow for one useful idea a day.', 'Save this for revision later.'],
      tips: 'Show the term on screen once, then use it plain.'
    },
    motivational: {
      label: 'Motivational',
      desc: 'Momentum, direct address, second-person framing.',
      pace: 1.02,
      leads: {
        context: ['Here is what nobody tells you.', 'Start here.', 'This is the part that matters.'],
        payload: ['Now the part you can use.', 'Put this into practice.', 'This is where you start.'],
        twist: ['And that changes the whole game.', 'That is the advantage.', 'Which is why most people miss it.']
      },
      cta: ['Follow if you are building something.', 'Save it. Use it today.'],
      tips: 'End on a command, not a summary.'
    }
  };

  const STYLES = {
    explainer: { label: 'Explainer', desc: 'Setup → proof → payoff.' },
    listicle: { label: 'Listicle', desc: 'Numbered rapid-fire points.' },
    story: { label: 'Story', desc: 'Character, tension, turn, resolution.' },
    mythbust: { label: 'Myth-buster', desc: 'Common belief vs reality.' },
    pov: { label: 'POV', desc: 'Second-person, in-the-moment framing.' },
    visual: { label: 'Visual Odyssey', desc: 'B-roll-led, minimal narration.' }
  };

  const FORMATS = {
    explainer: { label: 'Explainer' },
    listicle: { label: 'Listicle' },
    story: { label: 'Story' },
    mythbust: { label: 'Myth-buster' },
    pov: { label: 'POV' },
    comparison: { label: 'Comparison' },
    countdown: { label: 'Countdown' },
    visual: { label: 'Visual-only / ASMR' }
  };

  const AUDIENCES = {
    everyone: { label: 'Everyone', note: 'Assume zero prior knowledge. Explain every term once.' },
    genz: { label: 'Gen Z', note: 'Fast cuts, native slang, no lecture tone.' },
    students: { label: 'Students', note: 'Clear definitions, exam-friendly examples.' },
    beginners: { label: 'Absolute beginners', note: 'Define jargon before using it.' },
    enthusiasts: { label: 'Enthusiasts', note: 'Skip the basics, go straight to the surprising detail.' },
    professionals: { label: 'Professionals', note: 'Specific numbers, sources, consequences.' }
  };

  const DURATIONS = [15, 30, 45, 55, 60];

  const HOOK_TYPES = {
    curiosity: { label: 'Curiosity', desc: 'Opens a loop the viewer has to close.' },
    shock: { label: 'Shocking fact', desc: 'Lead with the single strangest true detail.' },
    question: { label: 'Question', desc: 'Ask something the viewer cannot answer instantly.' },
    story: { label: 'Storytelling', desc: 'Drop the viewer into a moment.' },
    challenge: { label: 'Challenge', desc: 'Dare the viewer to keep up.' },
    reveal: { label: 'Unexpected reveal', desc: 'Promise the thing they were never told.' }
  };

  /* ---------------------------------------------------------------
     3. Content banks
     Niche → topics → facts / angles / visuals / keywords.
     Facts are short, widely documented claims. The app tells creators
     to re-verify before publishing.
     --------------------------------------------------------------- */

  const NICHES = {
    science: {
      label: 'Science & Technology',
      blurb: 'Chips, energy, machines and the physics hiding in plain sight.',
      palette: 'electric cyan, deep navy, white highlights',
      lighting: 'cool rim light with a hard key',
      emoji: ['🔬', '⚡', '🧪', '🤖', '🔋'],
      topics: [
        {
          name: 'Quantum computing',
          kw: 'quantum computing, qubit, cryostat, superposition',
          facts: [
            'A quantum chip usually runs colder than deep space — around 15 millikelvin.',
            'Qubits can hold 0 and 1 at the same time, which is why certain problems are handled differently.',
            'These machines are fragile: a stray vibration or a little extra heat can wipe out a calculation.',
            'In 2019 Google reported that its Sycamore chip finished a sampling task in minutes that a classical supercomputer would need thousands of years for, by its own estimate.'
          ],
          angles: ['the fridge is the real engineering miracle', 'error rates matter more than headline speed', "'faster' does not mean faster at everything"],
          visuals: ['a gold-plated cryostat chandelier glowing inside a lab', 'a macro shot of a quantum chip in a golden frame', 'laser beams crossing a spotless cleanroom']
        },
        {
          name: 'Smartphone batteries',
          kw: 'smartphone battery, lithium ion, charge cycles, battery health',
          facts: [
            'A lithium-ion cell has a limited number of charge cycles, and heat burns through them faster than anything else.',
            'These cells age fastest when they sit at 100% charge and high temperature.',
            'Most phones deliberately slow charging near 80% to reduce stress on the cell.',
            'A battery that has been through 200 cycles is not dead, but it may already hold noticeably less charge.'
          ],
          angles: ['your charging habits matter more than the charger', 'why 100% is not the goal', 'the heat is the real enemy'],
          visuals: ['a macro shot of a phone battery swelling under a thermal camera', 'a phone charging on a hot car dashboard', 'an exploded view of lithium-ion cells']
        },
        {
          name: 'CRISPR gene editing',
          kw: 'CRISPR, Cas9, gene editing, DNA, sickle cell',
          facts: [
            'CRISPR started as a bacterial immune system — bacteria keep a memory of viruses they survived.',
            'Cas9 works like molecular scissors guided to one exact DNA sequence.',
            'In late 2023 the first CRISPR-based therapy was approved for sickle cell disease.',
            'That treatment costs millions of dollars per patient, which is now the practical bottleneck.'
          ],
          angles: ['bacteria invented the tool first', 'the price tag is the real story', 'what the guide RNA actually does'],
          visuals: ['a stylised DNA helix unwinding under a microscope light', 'a glowing Cas9 protein model docking onto DNA', 'a lab freezer full of edited cell samples']
        },
        {
          name: 'Solar power',
          kw: 'solar panel, photovoltaic, efficiency, renewable energy',
          facts: [
            'Most rooftop panels convert only about 18 to 22% of the sunlight that hits them into electricity.',
            'On a clear day, sunlight delivers roughly 1,000 watts per square metre at the surface.',
            'Panels lose only around 0.5% of their output per year, so many still work after 25 years.',
            'Heat actually makes most panels slightly less efficient, not more.'
          ],
          angles: ['the 20% number sounds bad until you do the maths', 'why panels last longer than people expect', 'heat is the quiet performance killer'],
          visuals: ['a drone shot of a solar farm at golden hour', 'a close-up of monocrystalline cells reflecting clouds', 'a thermal view of panels with hot spots']
        },
        {
          name: 'Deep-sea engineering',
          kw: 'deep sea, Mariana Trench, pressure, submersible',
          facts: [
            'Pressure grows by about one atmosphere for every 10 metres of depth.',
            'At the bottom of the Mariana Trench, pressure is over 1,000 times what you feel at sea level.',
            'In 1960 the bathyscaphe Trieste reached Challenger Deep with two people inside a steel sphere.',
            'Deep-sea vehicles survive the squeeze using thick titanium and syntactic foam.'
          ],
          angles: ['a steel sphere is safer than a big window', 'the pressure maths is wild at 1,000 atmospheres', 'why deep-sea exploration is still rare'],
          visuals: ['a submersible descending through black water with headlights on', 'a titanium sphere being lowered onto a ship deck', 'bioluminescent creatures drifting past a porthole']
        },
        {
          name: 'Drones and robotics',
          kw: 'drone, robotics, lidar, sim-to-real, autonomy',
          facts: [
            'Most humanoid robots still struggle to open a normal door at human speed.',
            'A drone\u2019s flight time is limited by battery weight — a bigger battery is also more weight to lift.',
            'Sim-to-real training lets robots learn in a physics simulator, then adapt to the physical world.',
            'Lidar measures distance by timing laser pulses; it does not "see" like a camera.'
          ],
          angles: ['battery weight is the hidden ceiling', 'simulation is cheaper than breaking real robots', 'lidar vs camera is a data problem'],
          visuals: ['a humanoid robot mid-step in a testing lab', 'a drone hovering over a field with lidar dots on screen', 'a warehouse robot navigating pallets']
        }
      ]
    },

    geography: {
      label: 'Geography & Countries',
      blurb: 'Borders, deserts, rivers and the maps that lie to you.',
      palette: 'satellite teal, sand gold, sunset orange',
      lighting: 'warm directional sunlight, long shadows',
      emoji: ['🌍', '🗺️', '📍', '🏔️', '🌊'],
      topics: [
        {
          name: 'Strange borders',
          kw: 'borders, enclave, Baarle, Bir Tawil, Diomede',
          facts: [
            'The town of Baarle is split into dozens of Belgian and Dutch enclaves, some nested inside each other.',
            'Bir Tawil is a patch of desert that neither Egypt nor Sudan claims.',
            'The Diomede Islands sit about two miles apart but on opposite sides of the date line — roughly 21 hours apart in local time.',
            'Alaska is both the westernmost and easternmost US state, because the Aleutian Islands cross the 180th meridian.'
          ],
          angles: ['a house can have two front doors in two countries', 'the land nobody wants', 'two islands, one calendar day apart'],
          visuals: ['an aerial view of a town where painted border lines cross a street', 'a stone marker in empty desert sand', 'two rugged islands separated by icy water']
        },
        {
          name: 'Deserts',
          kw: 'desert, Antarctica, Sahara, Atacama, climate',
          facts: [
            'Antarctica is the largest desert on Earth — it just happens to be frozen.',
            'The Sahara is roughly the size of the United States.',
            'Parts of the Atacama Desert have gone years with essentially no recorded rain.',
            'A desert is defined by moisture, not by sand or heat.'
          ],
          angles: ['the biggest desert is made of ice', 'the Sahara was green once', 'deserts are a rainfall statistic, not a landscape'],
          visuals: ['an ice sheet stretching to the horizon under pale sun', 'dunes patterned by wind ripples', 'cracked earth with a single shadow line']
        },
        {
          name: 'Rivers',
          kw: 'Amazon river, Nile, river discharge, bridges',
          facts: [
            'The Amazon carries roughly one fifth of all river water that reaches the ocean.',
            'Researchers still argue whether the Nile or the Amazon is longer, because measuring a winding river is harder than it sounds.',
            'There is no bridge across the main stem of the Amazon River.',
            'During the wet season, the Amazon can be wide enough that the far bank is out of sight.'
          ],
          angles: ['a river with no bridges', 'the length debate nobody can settle', 'one fifth of the world\u2019s river water'],
          visuals: ['a satellite view of a braided river delta', 'a boat crossing a river so wide it looks like a sea', 'a riverbank village at sunset']
        },
        {
          name: 'Islands',
          kw: 'islands, Indonesia, Greenland, Pacific, New Guinea',
          facts: [
            'Indonesia is made up of more than 17,000 islands.',
            'Greenland is the largest island that is not a continent.',
            'New Guinea is shared by two countries: Indonesia and Papua New Guinea.',
            'Some Pacific islands sit so low that high tide reaches the houses.'
          ],
          angles: ['the country that is mostly water', 'one island, two governments', 'what "sea level rise" looks like at home'],
          visuals: ['an aerial ring of turquoise reef around a tiny island', 'a village walkway flooded at high tide', 'a satellite mosaic of thousands of islands']
        },
        {
          name: 'Time zones',
          kw: 'time zones, UTC, China, Nepal, Kiribati',
          facts: [
            'China spans five geographical time zones but officially uses only one.',
            'Nepal is one of the only places offset by 45 minutes, at UTC +5:45.',
            'Kiribati reaches UTC +14 — the earliest clock on Earth.',
            'Russia has 11 time zones, more than any other country.'
          ],
          angles: ['a country where the sun rises at 10pm locally', 'why 45-minute offsets exist', 'lines on a map decide your morning'],
          visuals: ['a world map at night with city lights and time labels', 'a sundial shadow moving over a wall', 'a clock tower at dusk']
        },
        {
          name: 'Mountains',
          kw: 'Everest, Mauna Kea, Andes, tectonics',
          facts: [
            'Mount Everest grows a few millimetres each year as the Indian plate pushes into Asia.',
            'Measured from its base on the seafloor, Mauna Kea is taller than Everest.',
            'The Andes is the longest continental mountain range on Earth.',
            'The Himalayas exist because two continents are still colliding.'
          ],
          angles: ['the tallest mountain is not the highest', 'a mountain that is still growing', 'the collision that never stopped'],
          visuals: ['a snow plume blowing off a summit ridge', 'a volcano rising out of the Pacific', 'a satellite view of crumpled mountain folds']
        }
      ]
    },

    history: {
      label: 'History & Civilizations',
      blurb: 'Empires, engineering and the details textbooks leave out.',
      palette: 'amber, bronze, charcoal, worn parchment',
      lighting: 'golden hour with deep shadows',
      emoji: ['🏺', '📜', '⚔️', '🏛️', '👑'],
      topics: [
        {
          name: 'Ancient Roman engineering',
          kw: 'Roman concrete, aqueduct, engineering, volcanic ash',
          facts: [
            'Roman concrete can get stronger over time as seawater reacts with its minerals.',
            'Roman aqueducts moved water using gravity alone — some ran on gradients as shallow as 1 in 4,800.',
            'At its peak, the city of Rome may have held around a million people.',
            'Volcanic ash is a big reason Roman concrete survived for two thousand years.'
          ],
          angles: ['their concrete is still curing', 'a city of a million people, no pumps', 'the recipe we lost and then rediscovered'],
          visuals: ['sunlight through arches of a Roman aqueduct', 'close-up of ancient concrete with lime chunks', 'a marble relief of engineers at work']
        },
        {
          name: 'The Aztec capital',
          kw: 'Tenochtitlan, Aztec, chinampa, Mexico City',
          facts: [
            'Tenochtitlan was built on an island in a lake and connected to the shore by long causeways.',
            'Aztec farmers grew crops on chinampas — artificial islands of mud and reeds.',
            'Cacao beans were valuable enough to be used as currency.',
            'By 1519, Tenochtitlan was larger than most cities in Europe.'
          ],
          angles: ['a capital city built on water', 'the money you could eat', 'the city that became Mexico City'],
          visuals: ['an illustrated lake city with causeways and canals', 'rows of crops on floating garden beds', 'carved stone showing cacao pods']
        },
        {
          name: 'The Great Pyramid',
          kw: 'Great Pyramid, Giza, limestone, ancient Egypt',
          facts: [
            'The Great Pyramid was built from roughly 2.3 million stone blocks.',
            'Its sides are aligned to the cardinal directions with remarkable precision.',
            'It was originally covered in smooth white limestone that was later stripped away.',
            'Workers were organised in crews and fed bread and beer — not slaves in chains.'
          ],
          angles: ['it looked completely different', 'the alignment is the real mystery', 'payroll records from a pyramid site'],
          visuals: ['the pyramid catching low sunset light', 'a macro shot of limestone casing fragments', 'papyrus records and ancient tools']
        },
        {
          name: 'The Indus Valley',
          kw: 'Indus Valley, Mohenjo-daro, Harappa, drains, script',
          facts: [
            'Mohenjo-daro had covered drains and indoor bathing areas around 4,500 years ago.',
            'Its streets were laid out on a grid and its bricks were standardised.',
            'The Indus script has never been deciphered — thousands of signs and no confirmed reading.',
            'The cities were abandoned gradually as rivers shifted.'
          ],
          angles: ['plumbing before palaces', 'a civilisation with standardised bricks', 'the script nobody can read'],
          visuals: ['a brick street with covered drains in ruins', 'an ancient bathing pool in stone', 'seals covered in unread symbols']
        },
        {
          name: 'The Vikings',
          kw: 'Vikings, L\u2019Anse aux Meadows, Norse, helmets',
          facts: [
            'Norse explorers reached North America around 1000 CE, centuries before Columbus.',
            'Archaeologists found the remains of a Norse site at L\u2019Anse aux Meadows in Newfoundland.',
            'There is no evidence Vikings wore horned helmets into battle — the image came much later.',
            'The Norse settlements in Greenland died out in the 15th century.'
          ],
          angles: ['they arrived, then left', 'the horned helmet is theatre, not history', 'what a Greenland winter cost them'],
          visuals: ['a reconstructed turf longhouse under grey skies', 'a clinker-built ship on cold water', 'archaeologists brushing soil at a dig']
        },
        {
          name: 'Mansa Musa of Mali',
          kw: 'Mansa Musa, Mali, Timbuktu, gold, manuscripts',
          facts: [
            'Mansa Musa ruled Mali in the 14th century and is often described as the richest person in history.',
            'On his pilgrimage to Mecca in 1324 he gave away so much gold that prices in Cairo reportedly shifted for years.',
            'Timbuktu became a centre of learning with large libraries of manuscripts.',
            'His exact wealth is impossible to calculate — the numbers come from estimates.'
          ],
          angles: ['the pilgrimage that moved a gold market', 'libraries in the desert', 'the richest person we cannot measure'],
          visuals: ['a gold-laden caravan crossing the Sahara', 'ancient manuscripts open beside a lamp', 'mud-brick architecture in Timbuktu']
        }
      ]
    },

    ai: {
      label: 'AI & Future Tech',
      blurb: 'Models, robots and the future people are arguing about.',
      palette: 'violet, neon magenta, graphite',
      lighting: 'neon rim light with soft volumetric haze',
      emoji: ['🧠', '🤖', '✨', '⚙️', '🚀'],
      topics: [
        {
          name: 'Large language models',
          kw: 'LLM, tokens, training, hallucination, context window',
          facts: [
            'An LLM is trained to predict the next token, over and over, at enormous scale.',
            'It does not look answers up — it generates the most likely continuation, which is why it can sound confident and still be wrong.',
            'Most models are trained on text and then tuned with human feedback to be more useful.',
            'Context windows limit how much a model can hold in mind at once.'
          ],
          angles: ['prediction is not knowledge', 'confidence is a style, not a signal', 'why context windows change what you can ask'],
          visuals: ['rows of server racks glowing in a dark data hall', 'a network of connected tokens floating in violet light', 'a scientist watching training charts on a wall of screens']
        },
        {
          name: 'Self-driving cars',
          kw: 'autonomous driving, lidar, robotaxi, levels of autonomy',
          facts: [
            'Driving autonomy is graded from 0 to 5; level 5 means no human needed anywhere, any time.',
            'Robotaxis mix cameras, radar and lidar with detailed maps.',
            'The hardest part is not the highway — it is an unpredictable city street.',
            'Each new road behaviour a system learns must be tested without breaking the ones it already handles.'
          ],
          angles: ['level 5 is a definition, not a product', 'city streets are the boss level', 'why perception is easier than prediction'],
          visuals: ['a car roof sensor spinning with lidar points drawn in the air', 'a dash view of a city street full of pedestrians', 'a control room of robotaxi feeds']
        },
        {
          name: 'Humanoid robots',
          kw: 'humanoid robots, actuators, balance, sim-to-real',
          facts: [
            'A humanoid shape lets robots use tools and spaces designed for people.',
            'Balance is the real challenge: every step is a controlled fall.',
            'Actuators that are strong, fast and light are still expensive to build.',
            'Most humanoid demos are carefully staged and repeated many times.'
          ],
          angles: ['walking is falling with style', 'hands are harder than legs', 'the cost of every joint'],
          visuals: ['a humanoid robot stepping onto a low platform', 'a close-up of an articulated robotic hand', 'an engineer holding a severed actuator assembly']
        },
        {
          name: 'Brain-computer interfaces',
          kw: 'BCI, EEG, implant, neural signal, motor cortex',
          facts: [
            'BCIs read electrical signals from the brain and translate them into commands.',
            'Non-invasive headsets use EEG, which is safe but noisy.',
            'Implants can record individual neurons, which gives far sharper control.',
            'In 2024 the first human received a Neuralink implant and used it to control a computer cursor.'
          ],
          angles: ['reading the brain is an engineering problem first', 'non-invasive vs implanted trade-offs', 'what "control with thought" actually takes'],
          visuals: ['an EEG cap with glowing electrode lines', 'a microscopic electrode array on a chip', 'a cursor moving across a screen with no hands visible']
        },
        {
          name: 'AI in medicine',
          kw: 'AI medicine, AlphaFold, radiology, protein folding',
          facts: [
            'AlphaFold has predicted structures for over 200 million proteins.',
            'AI tools can flag suspicious scans, but a radiologist still reviews the images.',
            'Medical AI is regulated as a device in most countries.',
            'Protein structure prediction is a search problem with an astronomically large space.'
          ],
          angles: ['the computer proposes, the doctor disposes', '200 million structures in a few years', 'regulation is the slow part'],
          visuals: ['a protein ribbon model rotating on a dark screen', 'a radiologist reviewing flagged scans', 'a lab freezer of protein samples']
        },
        {
          name: 'Deepfakes and provenance',
          kw: 'deepfake, synthetic media, watermark, C2PA',
          facts: [
            'A deepfake is generated media that swaps or synthesises a face, voice or scene.',
            'Provenance standards such as C2PA aim to mark AI-generated media at the source.',
            'Detection is a moving target: detectors struggle once generators change.',
            'The cheapest defence is the boring one: check the original source.'
          ],
          angles: ['detection loses the arms race', 'provenance moves the fight upstream', 'your eyes are not a detector'],
          visuals: ['a face splitting into pixel fragments', 'metadata tags attached to a video file', 'a magnifying glass over a blurry timeline frame']
        }
      ]
    },

    education: {
      label: 'Education & Facts',
      blurb: 'Body, brain, weather, money — facts you can use today.',
      palette: 'teal, warm cream, coral accents',
      lighting: 'soft studio light with clean shadows',
      emoji: ['📚', '💡', '🧠', '⚡', '🌍'],
      topics: [
        {
          name: 'The human body',
          kw: 'cells, stomach acid, bones, human body',
          facts: [
            'Your body is built from roughly 37 trillion cells.',
            'Stomach acid is strong enough to dissolve metal — the lining replaces itself constantly.',
            'Babies are born with about 300 bones; adults have 206 because many fuse together.',
            'Your body replaces millions of cells every second.'
          ],
          angles: ['the lining is the real hero', 'you had more bones as a baby', 'a machine that rebuilds itself'],
          visuals: ['a stylised cutaway of the human torso glowing', 'a microscopic view of cells dividing', 'a soft-lit anatomical model on a dark background']
        },
        {
          name: 'Sleep and the brain',
          kw: 'sleep, REM, memory, deep sleep',
          facts: [
            'During deep sleep the brain clears waste products faster than when you are awake.',
            'REM sleep is when most vivid dreaming happens.',
            'Most adults need 7 to 9 hours, though the range varies by person.',
            'Sleep loss hits reaction time before you notice it yourself.'
          ],
          angles: ['sleep is maintenance, not downtime', 'why you forget dreams', 'the cost of four hours a night'],
          visuals: ['a sleeper under a slow-moving projection of waves', 'a brain scan lighting up in blue', 'a bedside clock at 3am']
        },
        {
          name: 'Lightning',
          kw: 'lightning, thunder, plasma, weather',
          facts: [
            'A lightning channel can reach around 30,000 kelvin — several times hotter than the surface of the sun.',
            'Thunder is the sound of air expanding explosively along the bolt.',
            'Lightning strikes Earth millions of times a day.',
            'You can estimate a storm\u2019s distance by counting seconds between flash and thunder — roughly 3 seconds per kilometre.'
          ],
          angles: ['hotter than the sun\u2019s surface', 'the sound is a shockwave', 'a free distance calculator'],
          visuals: ['a fork of lightning over a dark city skyline', 'slow-motion plasma filaments in a lab', 'a storm over a field lit blue']
        },
        {
          name: 'Languages',
          kw: 'languages, endangered languages, whistled language, Silbo',
          facts: [
            'There are around 7,000 living languages in the world.',
            'Roughly 40% of languages are endangered, many with only a few hundred speakers.',
            'Silbo Gomero is a whistled language from the Canary Islands that carries across valleys.',
            'Some languages have no word for "left" or "right" and use compass directions instead.'
          ],
          angles: ['a language you can whistle', 'why languages disappear so quietly', 'absolute direction instead of left and right'],
          visuals: ['a whistler on a volcanic ridge at dusk', 'a map of the world dotted with language points', 'old dictionaries stacked in an archive']
        },
        {
          name: 'Money and decisions',
          kw: 'loss aversion, anchoring, cognitive bias, defaults',
          facts: [
            'Losses feel roughly twice as painful as equivalent gains feel good — that is loss aversion.',
            'Anchoring means the first number you see shapes every estimate after it.',
            'Default options are powerful: organ donation rates swing massively between opt-in and opt-out systems.',
            'Scarcity thinking measurably reduces cognitive performance in experiments.'
          ],
          angles: ['the first number wins', 'defaults do the deciding', 'your brain prices losses differently'],
          visuals: ['a price tag with a crossed-out number', 'two glowing scales tipping to one side', 'a form with one box pre-ticked']
        },
        {
          name: 'Food science',
          kw: 'honey, capsaicin, wasabi, food facts',
          facts: [
            'Honey can last for thousands of years because it is low in water and acidic.',
            'Chili heat comes from capsaicin, which triggers pain receptors that normally sense heat.',
            'Much of the "wasabi" served with sushi is horseradish with colouring.',
            'Milk dulls chili burn because fat and casein help wash capsaicin away.'
          ],
          angles: ['the food that never spoils', 'your tongue is being hacked', 'the wasabi you have never tasted'],
          visuals: ['honey pouring in slow motion against black', 'chilis sliced under hard light', 'a sushi counter with a tiny green mound']
        }
      ]
    },

    gaming: {
      label: 'Gaming & Entertainment',
      blurb: 'Speedruns, engines and the psychology of "one more run".',
      palette: 'neon lime, hot pink, midnight blue',
      lighting: 'RGB glow with high contrast',
      emoji: ['🎮', '🕹️', '⚡', '🏆', '🎬'],
      topics: [
        {
          name: 'Speedrunning',
          kw: 'speedrun, world record, glitch, TAS, RTA',
          facts: [
            'Speedrunners cut full games down to minutes using better routes, glitches and frame-perfect inputs.',
            'Tool-assisted runs allow frame-by-frame precision and are tracked separately from human runs.',
            'A single missed frame can cost a world record.',
            'Most categories are defined by the community, not the developer.'
          ],
          angles: ['a frame is worth more than an hour', 'runners rewrite the game with its own physics', 'why categories keep splintering'],
          visuals: ['a runner\u2019s hands on a controller lit by RGB', 'a game frame with an input display overlay', 'a leaderboard glowing on a dark screen']
        },
        {
          name: 'Game engines',
          kw: 'game engine, Unreal, Unity, frame budget',
          facts: [
            'At 60 frames per second, each frame has about 16.6 milliseconds of budget for everything.',
            'Unreal and Unity bundle physics, lighting and audio into one pipeline.',
            'Most studios ship custom tools built on top of the engine.',
            'A single unoptimised light can erase a frame budget.'
          ],
          angles: ['16.6 milliseconds for everything', 'engines are toolboxes, not games', 'the frame budget always wins'],
          visuals: ['a game scene with debug wireframes overlaid', 'a profiler graph spiking red', 'a developer\u2019s dual-monitor setup at night']
        },
        {
          name: 'Esports',
          kw: 'esports, tournament, pro team, reaction time',
          facts: [
            'Esports tournaments can fill arenas and pay out millions in prize money.',
            'Pro teams employ coaches, analysts and sports psychologists.',
            'Reaction time matters less than decision-making under pressure.',
            'Patch changes can reset a team\u2019s entire strategy overnight.'
          ],
          angles: ['the coach nobody films', 'reaction time is not the skill', 'one patch can end a career'],
          visuals: ['a packed arena with a giant screen', 'players behind glass with headsets', 'a whiteboard of strategy arrows']
        },
        {
          name: 'Game design psychology',
          kw: 'game design, variable reward, flow state, difficulty curve',
          facts: [
            'Variable rewards — unpredictable drops — hold attention longer than fixed ones.',
            'A good difficulty curve keeps challenge slightly above current skill.',
            'Flow state happens when skill and challenge are balanced.',
            'Playtesting reveals where players quit, which is often not where designers expect.'
          ],
          angles: ['the drop table is the design', 'difficulty is a conversation', 'playtest data beats intuition'],
          visuals: ['a loot chest opening in slow motion', 'a difficulty graph drawn over gameplay', 'sticky notes covering a design wall']
        },
        {
          name: 'Retro games',
          kw: 'retro games, sprites, chiptune, cartridge battery',
          facts: [
            'Older consoles had tight memory limits, so composers wrote tiny loops that still get stuck in your head.',
            'Sprite limits forced artists to reuse tiles to build huge worlds.',
            'Cartridge batteries kept saves alive — and many have now died.',
            'Some classic games fit in less memory than a single modern photo.'
          ],
          angles: ['constraint created the sound', 'your childhood save file is gone', 'a whole world out of reused tiles'],
          visuals: ['a CRT television glowing with pixel art', 'a cartridge circuit board with a coin cell battery', 'chiptune waveforms on an oscilloscope']
        },
        {
          name: 'Indie game development',
          kw: 'indie games, Steam, wishlist, solo dev',
          facts: [
            'Many hit indie games were built by teams of one to five people.',
            'Steam wishlists are a key signal before launch.',
            'Most indie games earn very little; discoverability is the biggest problem.',
            'A short, polished demo often outperforms a long, rough one.'
          ],
          angles: ['discoverability is the real boss', 'one person can ship a hit', 'why demos outperform trailers'],
          visuals: ['a solo developer\u2019s desk at 2am', 'a Steam page mock-up with wishlist numbers', 'pixel art assets laid out on a grid']
        }
      ]
    },

    space: {
      label: 'Space & Astronomy',
      blurb: 'Black holes, rovers and the physics of the very large.',
      palette: 'deep indigo, ion blue, gold dust',
      lighting: 'single-source starlight with volumetric glow',
      emoji: ['🌌', '🪐', '🚀', '🌕', '⭐'],
      topics: [
        {
          name: 'Black holes',
          kw: 'black hole, event horizon, Sagittarius A*, time dilation',
          facts: [
            'The black hole at the centre of our galaxy, Sagittarius A*, has a mass about four million times the sun\u2019s.',
            'Nothing escapes once you cross the event horizon.',
            'Near a black hole, clocks tick slower relative to clocks far away.',
            'We detect black holes through the light and motion of matter around them, not by seeing the hole itself.'
          ],
          angles: ['the edge is a one-way door', 'time is not the same everywhere', 'we only see what falls in'],
          visuals: ['a glowing accretion disc bending around a black sphere', 'star trails warping near a gravity well', 'an artist\u2019s view of Sagittarius A*']
        },
        {
          name: 'Mars',
          kw: 'Mars, Olympus Mons, rover, Martian day',
          facts: [
            'Olympus Mons on Mars is about 22 km tall — roughly two and a half Everests.',
            'A Martian day lasts 24 hours and 37 minutes.',
            'The Martian atmosphere is about 95% carbon dioxide and extremely thin.',
            'Dust storms on Mars can wrap the entire planet for weeks.'
          ],
          angles: ['the solar system\u2019s tallest volcano', 'a day that is almost ours', 'a sky that cannot hold heat'],
          visuals: ['a rover selfie on rust-red terrain', 'a volcano rising above the horizon curve', 'a global dust storm seen from orbit']
        },
        {
          name: 'The Moon',
          kw: 'Moon, Apollo, lunar samples, tides',
          facts: [
            'The Moon drifts about 3.8 cm farther from Earth every year.',
            'Twelve people have walked on the lunar surface.',
            'Apollo samples are still being studied decades after collection.',
            'Moon dust smells like spent gunpowder to astronauts who tracked it inside.'
          ],
          angles: ['our nearest neighbour is leaving', 'the samples that keep giving', 'the smell of the Moon'],
          visuals: ['footprints in grey lunar dust', 'Earthrise over a cratered horizon', 'a sample box under lab lighting']
        },
        {
          name: 'The Voyager probes',
          kw: 'Voyager, interstellar space, Golden Record, deep space',
          facts: [
            'Voyager 1 and 2 launched in 1977 and are still sending data back.',
            'Voyager 1 entered interstellar space in 2012; Voyager 2 followed in 2018.',
            'Each probe carries a Golden Record with sounds and images of Earth.',
            'Their power supply loses a few watts every year, so instruments are switched off one by one.'
          ],
          angles: ['a 1977 computer still talking', 'the message for whoever finds it', 'we are trading instruments for time'],
          visuals: ['a probe against the black of deep space', 'a gold record with engraved diagrams', 'a radio dish listening at night']
        },
        {
          name: 'Jupiter',
          kw: 'Jupiter, Great Red Spot, moons, gas giant',
          facts: [
            'Jupiter holds more mass than every other planet in the solar system combined.',
            'The Great Red Spot is a storm wider than Earth — and it is shrinking.',
            'Jupiter has dozens of confirmed moons, and new ones are still being found.',
            'Its gravity shapes the orbits of everything around it.'
          ],
          angles: ['the planet that is almost a star', 'a storm older than telescopes', 'the moon count keeps rising'],
          visuals: ['Jupiter\u2019s bands swirling in close-up', 'the Great Red Spot in false colour', 'a moon transiting across the disc']
        },
        {
          name: 'Exoplanets',
          kw: 'exoplanets, TRAPPIST-1, Proxima Centauri b, light-years',
          facts: [
            'More than 5,000 exoplanets have been confirmed.',
            'TRAPPIST-1 has seven rocky planets orbiting a small red star.',
            'The nearest known exoplanet, Proxima Centauri b, is about 4.2 light-years away.',
            'Most exoplanets are found by watching a star dim as a planet crosses it.'
          ],
          angles: ['we find planets by watching shadows', 'seven worlds around one small star', 'four light-years is not close'],
          visuals: ['a transit dip graph beside a star field', 'seven planets in a tight orbit illustration', 'a red dwarf glowing over a rocky surface']
        }
      ]
    },

    mystery: {
      label: 'Mystery & Storytelling',
      blurb: 'Unsolved cases, strange objects and stories with a catch.',
      palette: 'emerald, smoke grey, ember orange',
      lighting: 'low-key fog with a single hard light',
      emoji: ['🔍', '🕵️', '🌫️', '🧩', '❓'],
      topics: [
        {
          name: 'Flight MH370',
          kw: 'MH370, disappearance, Indian Ocean, satellite handshake',
          facts: [
            'Malaysia Airlines flight MH370 disappeared in March 2014 with 239 people on board.',
            'Satellite handshakes suggested it kept flying for hours after its last radar contact.',
            'Searches covered vast areas of the Indian Ocean, and the main wreckage has never been found.',
            'A few confirmed pieces of debris washed up on African coastlines years later.'
          ],
          angles: ['what the satellite pings actually prove', 'the search area kept moving', 'the debris that confirmed the story'],
          visuals: ['a dark ocean seen from altitude with an aircraft silhouette', 'a search grid drawn over the sea', 'a piece of barnacle-covered debris on a beach']
        },
        {
          name: 'The Voynich Manuscript',
          kw: 'Voynich, undeciphered script, medieval, manuscript',
          facts: [
            'The Voynich Manuscript is a 15th-century book written in an unknown script.',
            'Its pages include plants that do not match any known species.',
            'Professional codebreakers have failed to read it for over a century.',
            'Some researchers argue it is a hoax; others believe it encodes a real language.'
          ],
          angles: ['a book that refuses to be read', 'plants that do not exist', 'the hoax theory is still alive'],
          visuals: ['an old manuscript page with strange botanical drawings', 'faded ink under UV light', 'a library vault with a single book on a stand']
        },
        {
          name: 'Göbekli Tepe',
          kw: 'Göbekli Tepe, Neolithic, megalith, archaeology',
          facts: [
            'Göbekli Tepe in Turkey was built around 9500 BCE, before farming villages appeared in the region.',
            'Its stone pillars are carved with animal reliefs.',
            'The site was deliberately buried, which helped preserve it.',
            'Its builders had no metal tools and no wheel.'
          ],
          angles: ['hunter-gatherers built a monument first', 'the burial saved it', 'construction without metal'],
          visuals: ['carved T-shaped pillars in an excavation pit', 'animal reliefs on weathered stone', 'an archaeological dig at golden hour']
        },
        {
          name: 'The Antikythera Mechanism',
          kw: 'Antikythera, ancient computer, gears, shipwreck',
          facts: [
            'The Antikythera Mechanism is a bronze geared device from around 100 BCE.',
            'It modelled the movement of the sun, moon and possibly the planets.',
            'It was found in a shipwreck in 1901 and took decades to fully understand.',
            'Its bronze gears were cut with teeth smaller than a millimetre.'
          ],
          angles: ['a gearbox from 2,000 years ago', 'the shipwreck that kept a secret', 'astronomy in a wooden box'],
          visuals: ['a corroded bronze gear mechanism under raking light', 'a 3D reconstruction of interlocking gears', 'a diver\u2019s lamp over a wreck site']
        },
        {
          name: 'Sailing stones',
          kw: 'sailing stones, Racetrack Playa, Death Valley, solved mystery',
          facts: [
            'Rocks at Racetrack Playa in Death Valley leave long trails across the desert floor.',
            'Researchers found that the rocks move when thin ice sheets break and wind pushes them.',
            'The puzzle was solved in 2014 using GPS trackers and time-lapse cameras.',
            'No one has ever filmed the rocks moving in real time.'
          ],
          angles: ['the mystery was solved and got better', 'ice plus wind, not magic', 'the trail without a witness'],
          visuals: ['rocks leaving trails on a cracked dry lake bed', 'thin ice sheets on desert water', 'a time-lapse frame with a GPS logger']
        },
        {
          name: 'The Bermuda Triangle',
          kw: 'Bermuda Triangle, myth, insurance data, ocean',
          facts: [
            'The Bermuda Triangle covers a busy stretch of ocean between Florida, Bermuda and Puerto Rico.',
            'Insurance data does not show a higher-than-normal loss rate there.',
            'Many "mystery" stories come from exaggerated newspaper accounts.',
            'The area sits on major shipping lanes, so it sees heavy traffic and heavy weather.'
          ],
          angles: ['the statistics are boring', 'how a legend gets manufactured', 'traffic explains more than mystery'],
          visuals: ['a storm cell over a shipping lane seen from orbit', 'a compass needle drifting on an old chart', 'a cargo ship in grey weather']
        }
      ]
    }
  };

  const NICHE_LIST = Object.keys(NICHES).map((id) => ({
    id,
    label: NICHES[id].label,
    blurb: NICHES[id].blurb,
    emoji: NICHES[id].emoji[0]
  }));

  /* ---------------------------------------------------------------
     4. Shared phrase banks
     --------------------------------------------------------------- */

  const CAMERAS = [
    'slow push-in', 'handheld drift', 'locked-off wide', 'top-down orbit',
    'whip pan', 'low-angle tilt up', 'macro creep', 'rack focus', 'fast zoom punch'
  ];

  const B_ROLL = [
    'Extreme close-up', 'Overhead view', 'Backlit silhouette', 'Slow-motion detail',
    'Grainy archival still', 'Split-screen comparison', 'Texture macro', 'Wide establishing shot'
  ];

  const TRANSITIONS = [
    'hard cut', 'whip pan', 'speed ramp', 'match cut', 'flash frame',
    'smooth zoom transition', 'mask wipe', 'light leak'
  ];

  const HOOK_TRANSITIONS = ['hard cut', 'flash frame', 'speed ramp', 'light leak'];
  const TWIST_TRANSITIONS = ['whip pan', 'speed ramp', 'match cut', 'flash frame'];

  const SFX = {
    hook: ['deep sub boom', 'vinyl riser into silence', 'glitch hit + bass drop', 'camera shutter slam'],
    context: ['soft whoosh', 'low pulse', 'paper slide', 'UI tick'],
    payload: ['crisp whoosh', 'notification tick', 'bass pluck', 'reverse swell'],
    twist: ['vinyl scratch stop', 'metal impact', 'record rewind', 'impact + reverb tail'],
    cta: ['sparkle chime', 'soft pop', 'short riser', 'tap click']
  };

  const MUSIC = [
    'low pulsing synth, no drums for the first 3s',
    'tense cinematic drone with ticking percussion',
    'clean trap beat at 90 BPM, drop at the twist',
    'documentary strings, sparse and warm',
    'lo-fi keys with soft vinyl noise',
    'dark techno pulse, sidechained bass'
  ];

  const MUSIC_BEAT_NOTES = {
    hook: 'start awkwardly quiet, then hit on the first cut',
    context: 'bring in the pulse, keep it under the voice',
    payload: 'add percussion every 2 bars to keep momentum',
    twist: 'drop drums out for one beat before the reveal',
    cta: 'let the last chord ring under the CTA'
  };

  const WHY_IDEA = [
    'It has a clear promise and a payoff the viewer cannot guess from the thumbnail.',
    'It is specific enough to feel researched, and strange enough to stop a thumb.',
    'The topic is searchable, but the framing is not the obvious one.',
    'It fits the first three seconds: the claim lands before anyone can scroll.',
    'It gives you natural visual variety, so cuts come from the story instead of random zooms.',
    'It sets up a follow-up Shorts series without repeating this one.'
  ];

  const WHY_HOOK = {
    curiosity: 'Opens a loop. The viewer stays to close it.',
    shock: 'A concrete, checkable detail hits before scepticism loads.',
    question: 'A question the viewer cannot answer instantly forces a pause.',
    story: 'Drops the viewer mid-scene, so they need the next line.',
    challenge: 'A dare creates a tiny ego stake — they stay to prove you wrong.',
    reveal: 'Promises information they were never given, without pure clickbait.'
  };

  const DELIVERY = [
    'Say it flat and fast, then pause for 0.4s on the last word.',
    'Start on a hard cut — no intro, no logo, no "hey guys".',
    'Keep the first frame visually different from the second; movement stops the scroll.',
    'Put the key noun on screen as text before you say it.',
    'Speak 10% faster than feels natural, then slow down on the payoff.',
    'Look straight into the lens for the first line.'
  ];

  const FIRST_FRAME = [
    'the most absurd visual from the story, already on screen at frame one',
    'a tight close-up of the object with the caption over it',
    'a number or date filling the frame',
    'you mid-reaction, not mid-greeting',
    'a before/after split already showing the change'
  ];

  /* ---------------------------------------------------------------
     5. Topic helpers
     --------------------------------------------------------------- */

  function getNiche(id) {
    return NICHES[id] || NICHES.science;
  }

  function nicheTopics(nicheId) {
    return getNiche(nicheId).topics;
  }

  function findTopic(nicheId, topicName) {
    if (!topicName) return null;
    const list = nicheTopics(nicheId);
    const needle = String(topicName).toLowerCase().trim();
    return (
      list.find((t) => t.name.toLowerCase() === needle) ||
      list.find((t) => t.name.toLowerCase().indexOf(needle) !== -1) ||
      null
    );
  }

  /**
   * Resolve the working context into a topic object.
   * Custom topics get an honest "scaffold" mode: fact lines become
   * research prompts instead of invented claims.
   */
  function resolveTopic(cfg) {
    const niche = getNiche(cfg.niche);
    const custom = (cfg.customTopic || '').trim();
    if (custom) {
      const curated = findTopic(cfg.niche, custom);
      if (curated) return { topic: curated, custom: false };
      const name = custom;
      return {
        custom: true,
        topic: {
          name,
          kw: name.toLowerCase() + ', ' + niche.label.toLowerCase(),
          facts: [
            'Add your strongest verified fact about ' + name + ' here.',
            'Add one number, date or comparison that proves the point.',
            'Add the detail most people miss about ' + name + '.',
            'Add the consequence: why ' + name + ' actually matters.'
          ],
          angles: ['find the assumption most people start from, then challenge it', 'follow the numbers instead of the narrative', 'look for the part of the story that is still unresolved'],
          visuals: ['a wide establishing shot of ' + name, 'macro detail of ' + name, 'archival-style still related to ' + name],
          scaffold: true
        }
      };
    }
    const curated = cfg.topic ? findTopic(cfg.niche, cfg.topic) : null;
    return { topic: curated || niche.topics[0], custom: false };
  }

  /* ---------------------------------------------------------------
     6. Idea Lab
     --------------------------------------------------------------- */

  /* Titles are written to survive plural and singular topics ("deserts"
     and "the Moon"), so no pattern depends on subject-verb agreement. */
  const TITLE_PATTERNS = [
    'The truth about {topic} is stranger than it looks',
    'The detail about {topic} almost nobody mentions',
    '{topic}, explained in {dur} seconds',
    'What actually happens with {topic}',
    'The strange truth about {topic}',
    '{n} things about {topic} that sound fake',
    'Everyone gets {topic} wrong — here is why',
    'Everything you know about {topic} is half true',
    'What the textbooks skip about {topic}',
    'What most people miss about {topic}',
    '{topic}: the detail that changes everything',
    'What nobody told you about {topic}'
  ];

  const ANGLE_PATTERNS = [
    'The payoff: {angle}.',
    'The turn in the middle: {angle}.',
    'The idea the ending should land on: {angle}.',
    'What the video is really about: {angle}.',
    'The claim worth repeating: {angle}.'
  ];

  const AUDIENCE_NOTE = {
    everyone: 'Assume the viewer knows nothing; define the topic in one line.',
    genz: 'Skip the lecture voice. One idea per cut, native rhythm.',
    students: 'Give a definition, one example, one takeaway they can repeat.',
    beginners: 'Name the jargon, then never use it again without context.',
    enthusiasts: 'They already know the basics — start at the surprising detail.',
    professionals: 'Numbers, sources and consequences over vibes.'
  };

  const PROPER_FIRST = new Set([
    'mars', 'jupiter', 'saturn', 'venus', 'mercury', 'neptune', 'uranus',
    'mansa', 'gobekli', 'göbekli', 'apollo', 'voynich', 'antikythera', 'babylon', 'rome', 'flight'
  ]);

  /** Lowercase a curated topic name for mid-sentence use, without breaking proper nouns. */
  function lowerTopicName(name) {
    const first = String(name).split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (PROPER_FIRST.has(first) || /^[A-Z]{2,}/.test(name)) return name;
    return name.charAt(0).toLowerCase() + name.slice(1);
  }

  /** Insert a topic name with correct casing for its position in a template. */
  function topicSlot(pattern, topicName) {
    return pattern.indexOf('{topic}') === 0 ? cap(topicName) : lowerTopicName(topicName);
  }

  function ideaTitle(rng, topicName, duration) {
    let t = pick(rng, TITLE_PATTERNS);
    const n = 3 + Math.floor(rng() * 4);
    const slot = topicSlot(t, topicName);
    return t
      .replace(/\{topic\}/g, slot)
      .replace(/\{dur\}/g, String(duration || 30))
      .replace(/\{n\}/g, String(n));
  }

  function generateIdeas(cfg) {
    const niche = getNiche(cfg.niche);
    const resolved = resolveTopic(cfg);
    const pool = resolved.custom || cfg.topic ? [resolved.topic] : shuffle(rngFor(cfg.niche, cfg.variant, 'topics'), niche.topics);
    const count = 6;
    const out = [];
    for (let i = 0; i < count; i++) {
      const topic = pool[i % pool.length];
      const rng = rngFor(cfg.niche, topic.name, cfg.format, cfg.audience, cfg.variant, i);
      const fact = pick(rng, topic.facts);
      const angle = topic.angles[i % topic.angles.length];
      const formatKey = cfg.format && cfg.format !== 'auto' ? cfg.format : pick(rng, Object.keys(FORMATS));
      const format = FORMATS[formatKey] || FORMATS.explainer;
      const title = ideaTitle(rng, topic.name, cfg.duration);
      const why = pick(rng, WHY_IDEA) + ' ' + (AUDIENCE_NOTE[cfg.audience] || AUDIENCE_NOTE.everyone);
      out.push({
        id: 'idea-' + i,
        index: i,
        topic: topic.name,
        topicFacts: topic.facts,
        topicAngles: topic.angles,
        topicVisuals: topic.visuals,
        keywords: topic.kw,
        niche: cfg.niche,
        nicheLabel: niche.label,
        format: formatKey,
        formatLabel: format.label,
        audience: cfg.audience || 'everyone',
        title,
        angle,
        angleLine: pick(rng, ANGLE_PATTERNS).replace('{angle}', angle),
        fact,
        why,
        scaffold: !!topic.scaffold
      });
    }
    return out;
  }

  /* ---------------------------------------------------------------
     7. Hook Studio
     --------------------------------------------------------------- */

  /** Trim to a word boundary without leaving a dangling connector. */
  const DANGLING = new Set([
    'which', 'and', 'that', 'but', 'or', 'of', 'with', 'in', 'on', 'at', 'is', 'are', 'was', 'were',
    'to', 'for', 'from', 'the', 'a', 'an', 'as', 'because', 'why', 'how', 'when', 'while', 'if',
    'than', 'this', 'these', 'those', 'it', 'its', 'by', 'into', 'over', 'under', 'about', 'so', 'then'
  ]);

  function trimWords(text, max) {
    const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
    const cut = words.length <= max ? words.slice() : words.slice(0, max);
    while (cut.length && DANGLING.has(cut[cut.length - 1].toLowerCase().replace(/[^a-z]/g, ''))) cut.pop();
    return cut.join(' ').replace(/[\s,;:—–-]+$/, '');
  }

  /** A short, self-contained fragment of a fact — used for 3-second hooks. */
  function shortFact(fact, max) {
    const t = String(fact).replace(/\.$/, '').trim();
    if (wordCount(t) <= max) return t;
    const clauses = t.split(/[;:]|\s[—–]\s/).map((x) => x.trim()).filter(Boolean);
    const fit = clauses.filter((c) => wordCount(c) >= 5 && wordCount(c) <= max);
    if (fit.length) return fit[0];
    return trimWords(t, max);
  }

  /**
   * A fact fragment that works as a complete spoken line.
   * Prefers a whole short fact, then a leading clause — never a mid-clause chop.
   */
  function hookFact(topic, rng, max) {
    const limit = max || 13;
    const fitting = topic.facts.filter((f) => wordCount(f) <= limit);
    if (fitting.length) return pick(rng, fitting).replace(/\.$/, '');
    const clauses = [];
    topic.facts.forEach((f) => {
      f.split(/[,;:]|\s[—–]\s/).forEach((clause) => {
        const c = clause.trim().replace(/\.$/, '');
        if (wordCount(c) >= 5 && wordCount(c) <= limit) clauses.push(c);
      });
    });
    return clauses.length ? pick(rng, clauses) : '';
  }

  /** Hard ceiling for a spoken hook, cutting only at sentence boundaries. */
  function limitHook(text, max) {
    if (wordCount(text) <= max) return text;
    const sentences = String(text)
      .replace(/([.!?])\s+/g, '$1\u0001')
      .split('\u0001')
      .map((x) => x.trim())
      .filter(Boolean);
    let out = '';
    for (let i = 0; i < sentences.length; i++) {
      const joined = (out ? out + ' ' : '') + sentences[i];
      if (wordCount(joined) > max) break;
      out = joined;
    }
    return out || trimWords(text, max - 1) + '.';
  }

  function generateHooks(cfg, type, count) {
    const niche = getNiche(cfg.niche);
    const resolved = resolveTopic(cfg);
    const topic = resolved.topic;
    const types = type && type !== 'all' ? [type] : Object.keys(HOOK_TYPES);
    const sayTopic = lowerTopicName(topic.name);
    const out = [];
    const total = count || 6;
    for (let i = 0; i < total; i++) {
      const t = types[i % types.length];
      const rng = rngFor(cfg.niche, topic.name, cfg.audience, cfg.tone, cfg.variant, type, i);
      const fact = pick(rng, topic.facts);
      const factShort = hookFact(topic, rng, 13);
      const angle = pick(rng, topic.angles);
      let text;
      switch (t) {
        case 'shock':
          text = factShort
            ? factShort + (wordCount(factShort) <= 9 && i % 2 === 1 ? '. And that is not even the strange part.' : '.')
            : 'One detail about ' + sayTopic + ' sounds made up — and it is not.';
          break;
        case 'question':
          text = pick(rng, [
            'Can you explain ' + sayTopic + ' in one sentence? Most people cannot.',
            'What if everything you know about ' + sayTopic + ' is backwards?',
            'Which detail about ' + sayTopic + ' do experts still argue about?',
            'Why does nobody mention this about ' + sayTopic + '?'
          ]);
          break;
        case 'story':
          text = pick(rng, [
            'This started as a routine detail. Then it stopped making sense.',
            'For years the standard answer on ' + sayTopic + ' sounded fine. Then someone checked.',
            'The story of ' + sayTopic + ' has one turn nobody sees coming.'
          ]);
          break;
        case 'challenge':
          text = pick(rng, [
            'You have seen ' + sayTopic + ' a hundred times. Bet you cannot answer this.',
            'Try to explain ' + sayTopic + ' without using the textbook sentence. Most people fail.',
            'Watch this and then tell me you knew it already.'
          ]);
          break;
        case 'reveal':
          text = pick(rng, [
            'The real story of ' + sayTopic + ' is not what the headline says. It is this.',
            'Nobody told you this about ' + sayTopic + '. Here it is.',
            'There is a version of ' + sayTopic + ' that never makes the videos. This is it.'
          ]);
          break;
        default:
          text = pick(rng, [
            'There is a detail inside ' + sayTopic + ' that changes the whole picture.',
            'Everyone talks about ' + sayTopic + '. Almost nobody mentions this.',
            'There is more to ' + sayTopic + ' than you were taught.',
            'One detail about ' + sayTopic + ' breaks the usual explanation.'
          ]);
      }
      text = limitHook(text, 16);
      if (resolved.custom) {
        text = 'Your opening line goes here: the single most surprising verified fact about ' + topic.name + '.';
      }
      out.push({
        id: 'hook-' + t + '-' + i,
        type: t,
        typeLabel: HOOK_TYPES[t].label,
        typeDesc: HOOK_TYPES[t].desc,
        text,
        why: WHY_HOOK[t],
        delivery: pick(rng, DELIVERY),
        firstFrame: pick(rng, FIRST_FRAME),
        seconds: secondsFor(text),
        words: wordCount(text),
        nicheLabel: niche.label,
        topic: topic.name
      });
    }
    return out;
  }


  /* ---------------------------------------------------------------
     8. ScriptForge
     Scene plans are fixed beat maps so every duration lands exactly
     on the selected length. Narration is assembled from curated fact
     lines plus language/tone frames.
     --------------------------------------------------------------- */

  const BEAT_PLANS = {
    15: [['hook', 3], ['context', 4], ['payload', 6], ['cta', 2]],
    30: [['hook', 3], ['context', 5], ['payload', 7], ['payload', 7], ['twist', 5], ['cta', 3]],
    45: [['hook', 3], ['context', 5], ['payload', 7], ['payload', 7], ['payload', 7], ['twist', 7], ['payload', 7], ['cta', 2]],
    55: [['hook', 3], ['context', 6], ['payload', 8], ['payload', 8], ['payload', 8], ['twist', 8], ['payload', 8], ['cta', 6]],
    60: [['hook', 3], ['context', 6], ['payload', 9], ['payload', 9], ['payload', 9], ['payload', 8], ['twist', 9], ['payload', 4], ['cta', 3]]
  };

  const BEAT_LABELS = {
    hook: 'Hook',
    context: 'Context',
    payload: 'Payload',
    twist: 'Twist',
    cta: 'Call to action'
  };

  const BEAT_NOTES = {
    hook: 'Land the promise before the first cut. No greeting, no logo.',
    context: 'One sentence of setup, then move. Do not explain the whole topic.',
    payload: 'One idea per scene. If it needs two sentences, it is two scenes.',
    twist: 'Change the direction or raise the stakes. This is the re-hook.',
    cta: 'Single, specific, low-effort ask. Keep it under 3 seconds.'
  };

  const CAMERA_BY_BEAT = {
    hook: ['fast zoom punch', 'handheld push-in', 'locked-off extreme close-up'],
    context: ['slow push-in', 'wide establishing tilt', 'rack focus reveal'],
    payload: ['macro creep', 'top-down orbit', 'handheld drift', 'slow lateral slide'],
    twist: ['whip pan', 'fast zoom out', 'low-angle tilt up'],
    cta: ['locked-off medium shot', 'slow pull-back', 'static to-camera']
  };

  function leadFor(kind, rng, toneKey, langKey, n) {
    if (langKey !== 'en') {
      const pack = LANGUAGES[langKey] || LANGUAGES.en;
      if (kind === 'listicle') return (pack.lead.listicle || 'Number {n}.').replace('{n}', n || 1);
      const lines = pack.lead[kind];
      if (lines && lines.length) return pick(rng, lines);
      return '';
    }
    const tone = TONES[toneKey] || TONES.punchy;
    const lines = tone.leads[kind];
    return lines && lines.length ? pick(rng, lines) : '';
  }

  function ctaFor(rng, toneKey, langKey) {
    if (langKey !== 'en') {
      const pack = LANGUAGES[langKey] || LANGUAGES.en;
      return pick(rng, pack.cta);
    }
    const tone = TONES[toneKey] || TONES.punchy;
    return pick(rng, tone.cta);
  }

  function sentence(s) {
    const t = String(s || '').trim();
    if (!t) return '';
    return /[.!?]$/.test(t) ? t : t + '.';
  }

  function lowerFirst(s) {
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  }

  /** Short, readable on-screen caption from a narration line. */
  function captionFrom(text, max) {
    const limit = max || 46;
    let t = String(text).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    if (t.length <= limit) return t;
    const cut = t.slice(0, limit);
    const space = cut.lastIndexOf(' ');
    return (space > 12 ? cut.slice(0, space) : cut).replace(/[,;:.]$/, '') + '…';
  }

  function generateScript(cfg) {
    const niche = getNiche(cfg.niche);
    const resolved = resolveTopic(cfg);
    const topic = resolved.topic;
    const langKey = cfg.language || 'en';
    const lang = LANGUAGES[langKey] || LANGUAGES.en;
    const toneKey = cfg.tone || 'punchy';
    const tone = TONES[toneKey] || TONES.punchy;
    const styleKey = cfg.style || 'explainer';
    const style = STYLES[styleKey] || STYLES.explainer;
    const duration = BEAT_PLANS[cfg.duration] ? Number(cfg.duration) : 30;
    const plan = BEAT_PLANS[duration];
    const rng = rngFor(cfg.niche, topic.name, duration, toneKey, styleKey, langKey, cfg.variant, 'script');

    /* Hook line: use the selected hook if we have one, otherwise write one. */
    let hookText = (cfg.hookText || '').trim();
    if (!hookText) {
      const autoHooks = generateHooks(
        { niche: cfg.niche, topic: cfg.topic, customTopic: cfg.customTopic, audience: cfg.audience, tone: toneKey, variant: cfg.variant },
        'curiosity',
        1
      );
      hookText = autoHooks[0] ? autoHooks[0].text : 'There is a detail here that changes the whole picture.';
    }

    const scenes = [];
    let elapsed = 0;
    let factIndex = 0;
    let angleIndex = 0;
    let payloadCount = 0;
    let listNumber = 0;
    const music = pick(rng, MUSIC);
    const palette = niche.palette;
    const lighting = niche.lighting;

    plan.forEach((item, i) => {
      const beat = item[0];
      const dur = item[1];
      const start = elapsed;
      elapsed += dur;

      const fact = topic.facts[factIndex];
      const angle = topic.angles[angleIndex % topic.angles.length];
      const visualSeed = pick(rng, topic.visuals);
      const broll = pick(rng, B_ROLL);
      let narration = '';
      let caption = '';
      let source = '';
      let visual = '';
      let wordTarget = Math.max(4, Math.round(dur * WPS * tone.pace));

      if (beat === 'hook') {
        narration = hookText;
        source = hookText;
        caption = captionFrom(hookText, 42);
        visual = cap(visualSeed) + '. ' + broll + '. Text on screen at frame one.';
      } else if (beat === 'context') {
        const lead = styleKey === 'mythbust' ? (langKey === 'en' ? 'Everyone says the opposite.' : lang.myth) : leadFor('context', rng, toneKey, langKey);
        narration = [lead, sentence(fact)].filter(Boolean).join(' ');
        source = sentence(fact);
        caption = captionFrom(fact, 44);
        visual = cap(visualSeed) + '. ' + broll + '. Let the environment explain before the narration does.';
        factIndex += 1;
      } else if (beat === 'payload') {
        listNumber += 1;
        if (fact) {
          /* A fresh fact for this scene. */
          if (styleKey === 'listicle') {
            const num = leadFor('listicle', rng, toneKey, langKey, listNumber);
            narration = num + ' ' + sentence(fact);
          } else if (styleKey === 'pov') {
            narration = langKey === 'en'
              ? 'POV: you just found out ' + lowerFirst(fact.replace(/\.$/, '')) + '.'
              : sentence(fact);
          } else if (styleKey === 'visual') {
            narration = sentence(fact);
          } else if (styleKey === 'story') {
            narration = langKey === 'en'
              ? ['Picture this.', 'Now hold that image.', 'Here is the scene.'][payloadCount % 3] + ' ' + sentence(fact)
              : sentence(fact);
          } else {
            const leads = tone.leads.payload || [];
            const lead = langKey === 'en' && leads.length ? leads[payloadCount % leads.length] : '';
            narration = [lead, sentence(fact)].filter(Boolean).join(' ');
          }
          source = sentence(fact);
          caption = captionFrom(fact, 46);
          factIndex += 1;
        } else {
          /* Fact bank exhausted (long durations): land an insight from the
             topic's angles instead of repeating a fact. */
          const angleLine = cap(angle) + '.';
          narration = [leadFor('payload', rng, toneKey, langKey), 'The part that matters: ' + angleLine]
            .filter(Boolean)
            .join(' ');
          source = angleLine;
          caption = captionFrom(angleLine, 46);
          angleIndex += 1;
        }
        visual = cap(visualSeed) + '. ' + broll + '. ' + (payloadCount % 2 === 0 ? 'Cut on the keyword.' : 'Add a graphic or arrow to point at the detail.');
        payloadCount += 1;
      } else if (beat === 'twist') {
        const lead = leadFor('twist', rng, toneKey, langKey);
        const angleLine = cap(angle) + '.';
        narration = styleKey === 'mythbust'
          ? [lead, 'Reality: ' + angleLine].filter(Boolean).join(' ')
          : [lead, angleLine].filter(Boolean).join(' ');
        source = angleLine;
        caption = captionFrom(angleLine, 44);
        angleIndex += 1;
        visual = cap(visualSeed) + '. ' + broll + '. Change the lighting or background here so the cut is felt.';
      } else {
        narration = ctaFor(rng, toneKey, langKey);
        source = narration;
        caption = langKey === 'en' ? 'Save this for later' : packCaption(langKey);
        visual = 'Creator to camera or clean end card with the title. Leave the bottom 20% clear for platform UI.';
      }

      narration = narration.replace(/\s+/g, ' ').trim();
      const words = wordCount(narration);

      scenes.push({
        n: i + 1,
        beat,
        beatLabel: BEAT_LABELS[beat] || cap(beat),
        note: BEAT_NOTES[beat],
        start,
        dur,
        end: start + dur,
        timecode: mmss(start) + '–' + mmss(start + dur),
        narration,
        source,
        caption,
        visual,
        camera: pick(rng, CAMERA_BY_BEAT[beat] || CAMERAS),
        sfx: pick(rng, SFX[beat] || SFX.payload),
        music: music + ' — ' + (MUSIC_BEAT_NOTES[beat] || ''),
        transition: beat === 'hook' ? pick(rng, HOOK_TRANSITIONS) : beat === 'twist' ? pick(rng, TWIST_TRANSITIONS) : beat === 'cta' ? 'fade to end card' : pick(rng, TRANSITIONS),
        words,
        wordTarget,
        wordStatus:
          beat === 'hook'
            ? words > 14 ? 'long' : 'ok'
            : words > wordTarget * 1.35 ? 'long' : words < wordTarget * 0.55 ? 'short' : 'ok'
      });
    });

    const totalWords = scenes.reduce((sum, s) => sum + s.words, 0);
    return {
      title: cfg.ideaTitle || (cfg.title || topic.name),
      topic: topic.name,
      niche: cfg.niche,
      nicheLabel: niche.label,
      duration,
      durationActual: elapsed,
      tone: toneKey,
      toneLabel: tone.label,
      toneTip: tone.tips,
      style: styleKey,
      styleLabel: style.label,
      language: langKey,
      languageLabel: lang.label,
      dir: lang.dir,
      audience: cfg.audience || 'everyone',
      audienceNote: AUDIENCE_NOTE[cfg.audience] || AUDIENCE_NOTE.everyone,
      palette,
      lighting,
      music,
      hook: hookText,
      scenes,
      totalWords,
      wordBudget: Math.round(duration * WPS * tone.pace),
      scaffold: resolved.custom,
      custom: resolved.custom,
      notes: [
        'Template narration — rewrite the lines in your own voice before recording.',
        langKey !== 'en' ? 'Narration frames and CTAs are localised; curated fact lines stay in English. Re-record or translate them before publishing.' : 'Pacing estimates assume ~' + WPS + ' words per second.',
        resolved.custom ? 'Custom topic detected: fact lines are research prompts, not verified claims.' : 'Verify every fact against a primary source before publishing.'
      ]
    };
  }

  function packCaption(langKey) {
    const map = { hi: 'Save karo', es: 'Guarda esto', pt: 'Salva isso', id: 'Simpan ini', ar: 'احفظ الفيديو' };
    return map[langKey] || 'Save this';
  }

  /* ---------------------------------------------------------------
     9. Storyboard Studio
     --------------------------------------------------------------- */

  function storyboardPrompt(scene, script) {
    const niche = getNiche(script.niche);
    return (
      'Vertical 9:16 cinematic still — ' +
      scene.visual +
      ' Camera: ' + scene.camera + '. ' +
      'Lighting: ' + niche.lighting + '. ' +
      'Colour: ' + niche.palette + ' grade. ' +
      'Ultra-detailed, sharp focus, high dynamic range, no text, no watermark. ' +
      'Keep the top third uncluttered for the caption overlay.'
    );
  }

  function generateStoryboard(cfg, script) {
    const s = script || generateScript(cfg);
    const niche = getNiche(s.niche);
    const scenes = s.scenes.map((scene) => ({
      n: scene.n,
      beat: scene.beat,
      beatLabel: scene.beatLabel,
      dur: scene.dur,
      timecode: scene.timecode,
      prompt: storyboardPrompt(scene, s),
      camera: scene.camera,
      vo: scene.narration,
      overlay: scene.caption,
      sfx: scene.sfx,
      music: scene.music,
      transition: scene.transition,
      visual: scene.visual
    }));
    return {
      aspect: '9:16',
      resolution: '1080 × 1920',
      fps: '30 fps (60 fps if you have the light)',
      palette: niche.palette,
      lighting: niche.lighting,
      scenes,
      notes: [
        'Image prompts are written for text-to-image tools (Midjourney, DALL·E, Stable Diffusion, Firefly, Ideogram).',
        'Generate each scene separately in 9:16; do not ask one prompt for a whole video.',
        'Generated images can contain artefacts — check hands, text and faces before using them.',
        'If a tool refuses a prompt, remove brand names and celebrity likenesses.'
      ]
    };
  }

  /* ---------------------------------------------------------------
     10. Caption Studio
     Splits narration into readable caption lines and *estimates*
     timings from scene durations. It never claims audio sync.
     --------------------------------------------------------------- */

  function splitIntoChunks(text, max) {
    const limit = max || 42;
    const clean = String(text).replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= limit) return [clean];
    const words = clean.split(' ');
    const chunks = [];
    let line = '';
    words.forEach((w) => {
      if (!line) {
        line = w;
      } else if ((line + ' ' + w).length <= limit) {
        line += ' ' + w;
      } else {
        chunks.push(line);
        line = w;
      }
    });
    if (line) chunks.push(line);
    return chunks;
  }

  const EMOJI_BY_NICHE = {
    science: ['⚡', '🔬', '🤯', '🧠'],
    geography: ['🌍', '📍', '🗺️', '👀'],
    history: ['🏺', '📜', '⚔️', '🤯'],
    ai: ['🤖', '🧠', '✨', '🚀'],
    education: ['💡', '📚', '🧠', '✅'],
    gaming: ['🎮', '⚡', '🏆', '🔥'],
    space: ['🌌', '🪐', '🚀', '🤯'],
    mystery: ['🔍', '🕵️', '❓', '🌫️']
  };

  function keywordsFrom(text, extra, limit) {
    const counts = Object.create(null);
    const push = (w) => {
      if (!w) return;
      const t = w.toLowerCase().replace(/[^a-z0-9\-']/g, '');
      if (t.length < 4 || STOPWORDS.has(t) || /^\d+$/.test(t)) return;
      counts[t] = (counts[t] || 0) + 1;
    };
    String(text).split(/\s+/).forEach(push);
    if (extra) String(extra).split(/[,\s]+/).forEach((w) => push(w));
    return Object.keys(counts)
      .sort((a, b) => counts[b] - counts[a] || b.length - a.length)
      .slice(0, limit || 8);
  }

  function highlight(text, words) {
    let out = String(text);
    words.forEach((w) => {
      if (!w) return;
      const re = new RegExp('\\b(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'gi');
      out = out.replace(re, '**$1**');
    });
    return out;
  }

  function keyPhrase(fact) {
    const t = String(fact).replace(/\.$/, '');
    const num = t.match(/(\b\d[\d,\.]*\s?(?:%|percent|km|kg|millikelvin|kelvin|metres|meters|miles|years|people|times|tonnes|tons|degrees)\b)/i);
    if (num) return num[1].toUpperCase();
    const words = t.split(/\s+/).filter((w) => w.length > 4 && !STOPWORDS.has(w.toLowerCase()));
    return (words.slice(0, 2).join(' ') || t.split(' ').slice(0, 3).join(' ')).toUpperCase();
  }

  const PUNCH_STARTERS = ['WAIT FOR IT', 'LOOK CLOSER', 'NOBODY TOLD YOU', 'THIS CHANGES IT', 'STAY WITH ME', 'WATCH THIS'];
  const PUNCH_CTA = ['FOLLOW FOR MORE', 'SAVE THIS ONE', 'PART 2?'];

  /** Pick a short, quotable fragment of a sentence for a punch caption. */
  function punchClause(text) {
    const t = String(text).replace(/[.…]$/, '').trim();
    if (t.length <= 30) return cap(t);
    const parts = t.split(/[,;:]|\s[—–]\s/).map((x) => x.trim()).filter(Boolean);
    const withNum = parts.find((pt) => /\d/.test(pt) && pt.length <= 32 && pt.length >= 6);
    if (withNum) return cap(withNum);
    const short = parts.find((pt) => pt.length >= 10 && pt.length <= 34);
    if (short && short.length <= 30) return cap(short);
    const words = t.split(' ');
    let out = '';
    for (let i = 0; i < words.length; i++) {
      if ((out + ' ' + words[i]).trim().length > (short ? 30 : 28)) break;
      out = (out + ' ' + words[i]).trim();
    }
    let cut = (out || short || t.slice(0, 28)).split(' ');
    while (cut.length > 2 && DANGLING.has(cut[cut.length - 1].toLowerCase().replace(/[^a-z]/g, ''))) cut.pop();
    return cap(cut.join(' '));
  }

  function punchLine(scene, rng) {
    if (scene.beat === 'hook') {
      const h = String(scene.narration).replace(/[.…]$/, '').trim();
      return h.length <= 30 ? h.toUpperCase() : pick(rng, PUNCH_STARTERS);
    }
    if (scene.beat === 'cta') return pick(rng, PUNCH_CTA);
    return punchClause(scene.source || scene.caption || scene.narration).replace(/\.$/, '');
  }

  function generateCaptions(cfg, script) {
    const s = script || generateScript(cfg);
    const rng = rngFor(s.topic, s.duration, 'captions');
    const emojis = EMOJI_BY_NICHE[s.niche] || EMOJI_BY_NICHE.education;
    const draft = [];
    const punchy = [];
    const emojiLines = [];
    const timing = [];

    s.scenes.forEach((scene) => {
      const chunks = splitIntoChunks(scene.narration, 42);
      const sceneWords = Math.max(1, scene.words);
      let t = scene.start;
      chunks.forEach((chunk) => {
        const share = wordCount(chunk) / sceneWords;
        const dur = Math.max(0.6, Math.round(scene.dur * share * 10) / 10);
        const end = Math.min(scene.end, Math.round((t + dur) * 10) / 10);
        draft.push(chunk);
        timing.push({
          start: Math.round(t * 10) / 10,
          end,
          tc: mmss(t) + '–' + mmss(end),
          text: chunk,
          scene: scene.n
        });
        t = end;
      });

      /* Short-form punch captions come from the scene's key idea. */
      const phrase = punchLine(scene, rng);
      punchy.push(phrase);
      emojiLines.push(pick(rng, emojis) + ' ' + phrase);
    });

    const allText = s.scenes.map((x) => x.narration).join(' ');
    const keywords = keywordsFrom(allText, s.topic + ' ' + (cfg && cfg.customTopic ? '' : ''), 8);
    const highlighted = s.scenes
      .filter((x) => x.beat === 'payload' || x.beat === 'twist')
      .map((x) => highlight(x.narration, keywords.slice(0, 4)));

    return {
      draft,
      draftText: draft.join('\n'),
      punchy,
      punchyText: punchy.join('\n'),
      emoji: emojiLines,
      emojiText: emojiLines.join('\n'),
      keywords,
      highlighted,
      highlightedText: highlighted.join('\n\n'),
      timing,
      timingText: timing.map((t) => t.tc + '  ' + t.text).join('\n'),
      estimated: true,
      disclaimer:
        'Timing is estimated from scene durations and word counts — no audio was processed or analysed. Re-sync captions in your editor (CapCut auto-captions, Premiere Auto Transcribe, Resolve Subtitle track) before publishing.',
      styleNotes: [
        'Keep caption lines under 42 characters so they read at a glance on a phone.',
        'Highlight 1–2 keywords per line, never the whole sentence.',
        'Place captions above the bottom 220 px — platform UI covers that area.',
        'Use sentence case, not ALL CAPS, for long lines; ALL CAPS only for 2–3 word punches.'
      ]
    };
  }

  /* ---------------------------------------------------------------
     11. Editing Studio
     Per-app, tool-specific instructions with project data injected.
     --------------------------------------------------------------- */

  function editingContext(cfg, script) {
    const s = script || generateScript(cfg);
    const niche = getNiche(s.niche);
    const hook = s.scenes[0];
    const twist = s.scenes.find((x) => x.beat === 'twist') || s.scenes[Math.floor(s.scenes.length / 2)];
    return {
      s,
      niche,
      hook,
      twist,
      cutEvery: s.duration <= 20 ? '1.2–1.8s' : s.duration <= 35 ? '1.5–2.2s' : '2–3s',
      twistTime: twist ? twist.timecode : 'mid-video',
      palette: niche.palette,
      scenes: s.scenes.length
    };
  }

  const EDIT_APPS = {
    capcut: { label: 'CapCut', platform: 'Android · iOS · Desktop', difficulty: 'Easiest' },
    alight: { label: 'Alight Motion', platform: 'Android · iOS', difficulty: 'Intermediate' },
    premiere: { label: 'Premiere Pro', platform: 'Desktop', difficulty: 'Pro' },
    aftereffects: { label: 'After Effects', platform: 'Desktop', difficulty: 'Advanced' },
    davinci: { label: 'DaVinci Resolve', platform: 'Desktop · iPad', difficulty: 'Pro' }
  };

  function editingPlan(cfg, appId, script) {
    const ctx = editingContext(cfg, script);
    const s = ctx.s;
    const app = EDIT_APPS[appId] || EDIT_APPS.capcut;
    const id = EDIT_APPS[appId] ? appId : 'capcut';
    const sections = [];

    const baseSetup = {
      capcut: 'New project → import your clips → set the canvas to 9:16 (1080 × 1920) → 30 fps. Turn on "Auto beat" markers if you are cutting to music.',
      alight: 'Create composition 1080 × 1920 at 30 fps. Set background to your darkest hex colour, then import clips as elements on separate layers.',
      premiere: 'New Sequence → Settings → Custom: 1080 × 1920, 30 fps, square pixels. Set preview resolution to 1/4 while editing, then back to Full.',
      aftereffects: 'New Composition: 1080 × 1920, 30 fps, duration ' + s.duration + 's. Import assets, then build a master pre-comp for the edit.',
      davinci: 'Project Settings → Custom: 1080 × 1920, 30 fps. Use the Cut page for speed and the Edit page for precision.'
    }[id];

    sections.push({
      title: '1 · Project setup',
      steps: [
        baseSetup,
        'Lay the voiceover first on the audio track, then cut picture to it — never the other way round.',
        'Drop your hook frame at 0:00. No intro card, no logo animation.',
        'Total timeline length: ' + s.duration + 's across ' + ctx.scenes + ' scenes.'
      ]
    });

    const cutSteps = {
      capcut: [
        'Split with the Split button (or B) on every beat change. Aim for a cut every ' + ctx.cutEvery + '.',
        'Delete silences: select the audio → "Remove silence" or trim manually at each pause.',
        'Right-click a clip → Speed → Curves for speed ramps into the twist at ' + ctx.twistTime + '.'
      ],
      alight: [
        'Use the playhead + "Split layer" on every beat change; keep cuts around ' + ctx.cutEvery + '.',
        'Trim audio by dragging layer edges; set the layer end to the exact beat so nothing drifts.',
        'Use Time remapping → Speed graph for ramps at ' + ctx.twistTime + '.'
      ],
      premiere: [
        'Set In/Out in the Source monitor, then press comma / period to insert — or use the Razor tool (C) on the timeline.',
        'Use Ripple Edit (B) to close gaps fast; aim for a cut every ' + ctx.cutEvery + '.',
        'Right-click → Speed/Duration for ramps (or Time Remapping → Speed with the Pen tool).'
      ],
      aftereffects: [
        'Pre-cut each beat in a separate layer, then stagger their in-points on the timeline.',
        'Trim layers with Alt + [ and Alt + ] to hold the cut rhythm (' + ctx.cutEvery + ').',
        'Use Time Remapping (Ctrl+Alt+T) with the Pen tool for speed ramps at ' + ctx.twistTime + '.'
      ],
      davinci: [
        'In the Cut page, use Blade (B) on beat markers and Delete to ripple out the gap.',
        'Use the Speed Editor or JKL keys to scrub; set a cut every ' + ctx.cutEvery + '.',
        'Right-click clip → Change Clip Speed (or Retime Controls) for the ramp at ' + ctx.twistTime + '.'
      ]
    }[id];
    sections.push({ title: '2 · Cuts & pacing', steps: cutSteps });

    const motionSteps = {
      capcut: [
        'Keyframe Scale 100 → 108 over 6–8 frames ("punch-in") on each payload scene.',
        'Add "Shake" effect at low intensity on the twist, or keyframe rotation ±1.5° for 3 frames.',
        'Set every keyframe curve to Ease Out so stops feel intentional, not robotic.'
      ],
      alight: [
        'Keyframe Scale 100 → 112 with the Graph editor on "Ease Out".',
        'Add Motion Blur (5–10) and a slight rotation wobble (±1°) for the shake.',
        'Parent your text layer to the footage layer so captions ride the zoom.'
      ],
      premiere: [
        'Use Transform → Scale keyframes 100 → 108 with temporal easing (Ease Out).',
        'For shake, keyframe Position ±6 px for 3–4 frames, then add a subtle Rotation wobble.',
        'Enable Optical Flow under Time Interpolation if you slow any footage down.'
      ],
      aftereffects: [
        'Animate Scale 100 → 108 with Easy Ease (F9) on each payload scene.',
        'Add wiggle(6, 8) to Position on the twist layer, then mute it after 6 frames with keyframes.',
        'Use Motion Tile + Transform for a seamless push-in without quality loss.'
      ],
      davinci: [
        'Use the Inspector → Transform → Zoom keyframes 1.00 → 1.08 with Ease Out.',
        'Add a Camera Shake effect (Fusion → Camera Shake) at low strength for the twist.',
        'Enable Optical Flow in Retime Controls for smooth slow motion.'
      ]
    }[id];
    sections.push({ title: '3 · Zooms, shakes & motion', steps: motionSteps });

    const transitionSteps = {
      capcut: [
        'Transitions → "Flash White" at 0.15s into the twist. Hard cuts everywhere else.',
        'Never use a transition longer than 0.3s in a Short — it reads as dead air.',
        'Add a light leak overlay at 30% opacity for the final scene change.'
      ],
      alight: [
        'Use Scale/Fade keyframes rather than transition presets — they render faster.',
        'For a whip pan, offset the next clip horizontally and ease it in over 4 frames.',
        'Add motion blur to the transition so the movement reads as speed, not a glitch.'
      ],
      premiere: [
        'Default to hard cuts. Use a Dip to White (0.12s) only at the twist at ' + ctx.twistTime + '.',
        'Build a whip pan with Transform keyframes instead of a preset for cleaner frames.',
        'Add Adjustment Layers for effects you reuse across scenes.'
      ],
      aftereffects: [
        'Cut with opacity pops (2-frame fade) instead of transitions — cleaner and faster.',
        'For a whip transition, animate Position with a 3-frame ease and add Directional Blur.',
        'Use Adjustment Layers for the grade so you can mute it instantly.'
      ],
      davinci: [
        'Cuts → add a 4-frame Cross Dissolve only where the story jumps time.',
        'Use Fusion for a whip pan with Directional Blur rather than a stock transition.',
        'Keep the first and last frames of each clip clean — they are your cut points.'
      ]
    }[id];
    sections.push({ title: '4 · Transitions', steps: transitionSteps });

    sections.push({
      title: '5 · Colour grade',
      steps: [
        'Target palette: ' + ctx.palette + '. Keep skin tones neutral and let the background carry the colour.',
        {
          capcut: 'Adjust: Contrast +8, Saturation +6, Sharpen 10–15, Temperature −5. Then a "Cinematic" filter at 40%.',
          alight: 'Add "Colour Balance" + "Curves" effects: lift shadows slightly blue, brighten highlights, keep mids neutral.',
          premiere: 'Lumetri → Basic Correction: contrast +10, saturation 105; Creative → Look at 30%; add a vignette at −0.3.',
          aftereffects: 'Lumetri Color on an adjustment layer: contrast +10, saturation 105, vignette −0.3, subtle sharpen.',
          davinci: 'Color page: primary balance to neutral, then push shadows toward the deep tone. Use a serial node for a soft vignette.'
        }[id],
        'Grade one scene, copy the grade to the rest, then trim per scene. Consistency beats intensity.'
      ]
    });

    sections.push({
      title: '6 · Sound design & music',
      steps: [
        'Music bed: ' + s.music + '. Keep it at 15–22% under the voice.',
        'SFX on every cut from scene 2 onward — ' + (s.scenes[2] ? s.scenes[2].sfx : 'soft whoosh') + ', ' + (s.scenes[4] ? s.scenes[4].sfx : 'crisp whoosh') + '.',
        'Duck the music by 3–4 dB whenever the voice is speaking (auto-ducking in CapCut/Premiere; manual automation in Resolve).',
        'Drop all music for 0.5s before the twist at ' + ctx.twistTime + ' — silence is the cheapest attention spike.',
        'Normalise the voice to about −14 LUFS integrated and check on phone speakers, not headphones.'
      ]
    });

    sections.push({
      title: '7 · Subtitles & text',
      steps: [
        {
          capcut: 'Text → Auto captions → English (or your language) → check line breaks → apply a bold template. Size ~8–10, bottom offset above the UI.',
          alight: 'Add text layers manually per caption line (or import an SRT). Keep them inside the safe area.',
          premiere: 'Window → Text → Captions → Auto Transcribe Sequence, then fix errors and style the caption track.',
          aftereffects: 'Use Essential Graphics text layers, or import an SRT as a caption track. Parent text to your zoom layers.',
          davinci: 'Fairlight or Edit page → Subtitle track → Auto Transcribe. Style once in the Inspector, then apply to all.'
        }[id],
        'Keep lines under 42 characters, two lines maximum, and highlight only 1–2 keywords.',
        'Add a 2px shadow or a semi-opaque backdrop so captions survive a bright background.',
        'Keep all text inside the middle 80% of the frame — the platform UI eats the edges.'
      ]
    });

    sections.push({
      title: '8 · Export settings',
      steps: [
        {
          capcut: 'Export → 1080p, 30 fps, "Recommended" bitrate. Turn off any watermark option; keep HDR off unless you shot HDR.',
          alight: 'Export → MP4, 1080 × 1920, 30 fps, high bitrate. Longer comps render slowly — keep effects minimal.',
          premiere: 'Export → H.264 → Match Source, target bitrate 12–16 Mbps, audio AAC 320 kbps, 48 kHz.',
          aftereffects: 'Add to Media Encoder → H.264 → 1080 × 1920, VBR 2-pass, 12–16 Mbps, AAC 320 kbps.',
          davinci: 'Deliver → MP4 (H.264), 1080 × 1920, 30 fps, quality "Restrict to 16,000 kb/s", audio AAC 320 kbps.'
        }[id],
        'File name: ' + slug(s.title) + '-1080x1920.mp4',
        'Play the exported file on your phone before uploading — not just in the editor preview.'
      ]
    });

    return {
      app: id,
      appLabel: app.label,
      platform: app.platform,
      difficulty: app.difficulty,
      sections,
      tips: [
        'Cut the video to ' + s.duration + 's exactly before adding captions.',
        'Keep a copy of the clean voiceover — you will reuse it for the next Short.',
        'Export once at 1080 × 1920. Do not upscale a 720p file to "fix" quality.'
      ]
    };
  }

  function slug(s) {
    return String(s || 'shortsforge-project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'shortsforge-project';
  }

  /* ---------------------------------------------------------------
     12. Thumbnail Studio
     --------------------------------------------------------------- */

  const EXPRESSIONS = [
    'wide-eyed disbelief, mouth slightly open',
    'calm confidence with a raised eyebrow',
    'genuine shock, hand near the face',
    'focused curiosity, leaning toward the camera',
    'half-smile that says "you are not ready"'
  ];

  const COMPOSITIONS = [
    'subject on the right third, headline space on the left, strong diagonal leading into the subject',
    'extreme close-up centre frame, high-contrast bokeh background, negative space at the top for text',
    'subject low in frame pointing up at the key object, layered depth foreground/midground',
    'split composition: reality on the left, the strange detail on the right',
    'centred subject with a circular highlight behind the head to separate it from the background'
  ];

  const THUMB_TEXTS = [
    'NOBODY TOLD YOU',
    'THIS CHANGES IT',
    'WAIT FOR IT',
    'NOT WHAT YOU THINK',
    'THE REAL STORY',
    'LOOK CLOSER',
    'THIS IS WEIRD',
    '99% MISS THIS'
  ];

  function generateThumbnail(cfg, script, seoTitle) {
    const s = script || generateScript(cfg);
    const niche = getNiche(s.niche);
    const rng = rngFor(s.topic, 'thumb', cfg && cfg.variant);
    const subject = s.scaffold
      ? 'the most visually striking object or location related to ' + s.topic
      : pick(rng, [s.topic + ' rendered as a dramatic hero object', 'a person reacting to ' + s.topic.toLowerCase(), 'the defining detail of ' + s.topic.toLowerCase() + ' in extreme close-up']);
    const background = pick(rng, [
      'dark studio background with a subtle ' + niche.palette.split(',')[0].trim() + ' glow',
      'blurred real-world environment related to the topic, heavily defocused',
      'clean gradient backdrop with floating particles and depth haze',
      'night scene with practical lights blown out into bokeh'
    ]);
    const composition = pick(rng, COMPOSITIONS);
    const lighting = niche.lighting + ', strong subject separation, one accent colour rim';
    const camera = pick(rng, ['85mm portrait lens, shallow depth of field', 'wide 24mm angle for drama and depth', 'macro lens, texture-level detail', 'low-angle hero shot']);
    const expression = pick(rng, EXPRESSIONS);
    const texts = shuffle(rng, THUMB_TEXTS).slice(0, 3);

    const prompt =
      'Vertical 9:16 YouTube Shorts thumbnail image: ' + subject + '. ' +
      'Background: ' + background + '. ' +
      'Composition: ' + composition + '. ' +
      'Lighting: ' + lighting + '. ' +
      'Colour palette: ' + niche.palette + '. ' +
      'Camera: ' + camera + '. ' +
      'Expression: ' + expression + '. ' +
      'Ultra-detailed, high contrast, punchy colour, crisp focus, no text, no watermark, no logos. ' +
      'Leave clear negative space at the top for a short headline.';

    return {
      subject,
      background,
      composition,
      lighting,
      palette: niche.palette,
      camera,
      expression,
      texts,
      prompt,
      negative:
        'Avoid: blurry faces, extra fingers, distorted hands, garbled text, watermarks, brand logos, celebrity likenesses, cluttered composition, low contrast.',
      headline: texts[0],
      notes: [
        'Shorts covers are small — one subject, one idea, three or four words maximum.',
        'Do not put important details in the bottom 20% (platform UI) or the very top edge.',
        'If you use a generated image, disclose synthetic media in the description where required.',
        'Keep the thumbnail readable at 120 px wide — squint test before uploading.'
      ],
      title: seoTitle || s.title
    };
  }

  /* ---------------------------------------------------------------
     13. SEOForge
     --------------------------------------------------------------- */

  function titleCaseTopic(t) {
    return String(t).replace(/\b\w/g, (m) => m.toUpperCase());
  }

  function generateSEO(cfg, script) {
    const s = script || generateScript(cfg);
    const topic = s.topic;
    const niche = getNiche(s.niche);
    const rng = rngFor(topic, 'seo');
    const shortTopic = topic.length > 34 ? topic.slice(0, 32).trim() + '…' : topic;
    const tLower = lowerTopicName(topic);
    const sLower = lowerTopicName(shortTopic);
    const titleCandidates = [
      cap(topic) + ' — the detail nobody mentions #shorts',
      'The truth about ' + sLower + ' #shorts',
      cap(topic) + ' explained in ' + s.duration + ' seconds',
      'The strangest thing about ' + sLower,
      cap(topic) + ': what the textbook skips',
      'You have been wrong about ' + sLower,
      'The fact about ' + sLower + ' that sounds fake',
      'What textbooks get wrong about ' + sLower,
      cap(topic) + ' in ' + s.duration + 's'
    ];
    const seen = new Set();
    const titles = [];
    titleCandidates.forEach((t) => {
      const clean = t.replace(/\s+/g, ' ').trim();
      if (seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      titles.push({ text: clean, length: clean.length, safe: clean.length <= 70 });
    });

    const kw = keywordsFrom(
      s.scenes.map((x) => x.narration).join(' ') + ' ' + topic + ' ' + niche.label,
      niche.topics.map((t) => t.name).slice(0, 3).join(' '),
      12
    );
    const keywords = Array.from(new Set([].concat(topic.split(' '), kw))).filter(Boolean).slice(0, 12);

    const hashtags = Array.from(
      new Set(
        ['#shorts', '#youtubeshorts', '#' + slug(topic).replace(/-/g, ''), '#' + s.niche + 'shorts', '#facts', '#learnonreels']
          .filter((h) => h.length > 2)
      )
    ).slice(0, 5);

    const tagBase = Array.from(
      new Set(
        [topic, topic + ' facts', topic + ' explained', s.nicheLabel, 'shorts', 'youtube shorts', 'facts', 'did you know'].concat(keywords.slice(0, 8))
      )
    ).map((x) => String(x).toLowerCase().trim()).filter(Boolean);
    const tags = [];
    let tagChars = 0;
    tagBase.forEach((t) => {
      if (t.length < 3 || t.length > 30) return;
      // Skip single words that are already covered by a multi-word tag.
      if (tags.some((existing) => existing !== t && existing.indexOf(t) !== -1 && existing.split(' ').length > 1)) return;
      if (tagChars + t.length + 1 > 480) return;
      tags.push(t);
      tagChars += t.length + 1;
    });

    const hookLine = s.hook.replace(/\s+/g, ' ').trim();
    const descriptionShort =
      hookLine + '\n\n' + 'Full breakdown in the video. Follow for more like this.';
    const descriptionStandard =
      hookLine + '\n\n' +
      'In this Short: ' + s.scenes.filter((x) => x.beat === 'payload').map((x) => x.caption).slice(0, 3).join(' · ') + '\n\n' +
      'Sources and further reading go here — add them before you publish.\n\n' +
      hashtags.join(' ');
    const descriptionRich =
      hookLine + '\n\n' +
      'What is covered:\n' + s.scenes.map((x) => '• ' + x.beatLabel + ': ' + x.caption).slice(0, 7).join('\n') + '\n\n' +
      'Chapters are not used on Shorts — keep this description short and useful.\n' +
      'Sources: add your primary sources here.\n\n' +
      hashtags.join(' ');

    const searchPhrases = [
      topic.toLowerCase() + ' explained',
      topic.toLowerCase() + ' facts shorts',
      'why is ' + topic.toLowerCase() + ' like that',
      topic.toLowerCase() + ' explained in 60 seconds',
      'interesting facts about ' + topic.toLowerCase(),
      topic.toLowerCase() + ' for beginners'
    ];

    return {
      titles,
      description: { short: descriptionShort, standard: descriptionStandard, rich: descriptionRich },
      keywords,
      tags,
      tagString: tags.join(', '),
      tagCharCount: tags.join(', ').length,
      hashtags,
      hashtagString: hashtags.join(' '),
      pinned: [
        'What did you already know? Be honest 👇',
        'Want a part 2 on ' + topic.toLowerCase() + '? Say the word.',
        'Which part surprised you more: the ' + (s.scenes[1] ? s.scenes[1].beatLabel.toLowerCase() : 'setup') + ' or the twist?'
      ],
      searchPhrases,
      notes: [
        'These are drafts. Rewrite titles in your own voice — duplicated metadata is a ranking risk.',
        'YouTube shows about 60–70 characters of a Shorts title on mobile. Keep the important words first.',
        'Tags have a 500-character total limit. This set uses ' + tags.join(', ').length + ' characters and avoids repeats.',
        'Use 3–5 hashtags; #shorts is the only one you actually need.',
        'Never promise something the video does not deliver — misleading metadata gets distribution limited.'
      ]
    };
  }

  /* ---------------------------------------------------------------
     14. Upload Quality Checker
     --------------------------------------------------------------- */

  const QC_GROUPS = [
    {
      id: 'format',
      title: 'Format & technical',
      items: [
        { id: 'ratio', label: '9:16 vertical aspect ratio', hint: 'Reels/Shorts feed is vertical. Anything else gets letterboxed.' },
        { id: 'resolution', label: '1080 × 1920 resolution', hint: 'Shoot or export at 1080p minimum. Do not upscale a 720p file.' },
        { id: 'framerate', label: '30 or 60 fps, consistent', hint: 'Mixed frame rates cause stutter on phones.' },
        { id: 'duration', label: 'Duration is intentional', hint: 'ShortsForge plans 15–60s. YouTube now also accepts longer Shorts, but tighter cuts usually retain better.' },
        { id: 'audiolevel', label: 'Audio clarity and level', hint: 'Voice around −14 LUFS, no clipping, no room rumble.' }
      ]
    },
    {
      id: 'content',
      title: 'Content & retention',
      items: [
        { id: 'hook', label: 'Hook lands in the first 3 seconds', hint: 'No greeting, no logo, no "in this video".' },
        { id: 'pacing', label: 'A visual change every 2–3 seconds', hint: 'Cut, zoom, new object or new text — movement stops the scroll.' },
        { id: 'captions', label: 'Captions readable on a phone', hint: 'Under 42 characters per line, high contrast, inside the safe area.' },
        { id: 'visual', label: 'Visual quality holds up on a phone', hint: 'Sharp focus, no noise, no crushed blacks, consistent lighting between scenes.' },
        { id: 'payoff', label: 'The promised payoff is actually delivered', hint: 'The first line is a contract. Keep it.' },
        { id: 'cta', label: 'One clear call to action', hint: 'Follow, save or comment — pick one.' }
      ]
    },
    {
      id: 'rights',
      title: 'Rights & accuracy',
      items: [
        { id: 'copyright', label: 'Music and footage cleared for use', hint: 'Use the platform library or licensed tracks. Save the licence reference.' },
        { id: 'factcheck', label: 'Every factual claim verified', hint: 'Two independent sources minimum for numbers and dates.' },
        { id: 'synthetic', label: 'AI-generated media disclosed if required', hint: 'Label realistic synthetic media; do not imply real footage.' },
        { id: 'metadata', label: 'Title and description match the video', hint: 'No clickbait that the video does not pay off.' }
      ]
    },
    {
      id: 'final',
      title: 'Final review',
      items: [
        { id: 'mobile', label: 'Watched end-to-end on a phone', hint: 'Check on the device your audience uses, at low brightness too.' },
        { id: 'watermark', label: 'No watermarks or editor branding', hint: 'TikTok/CapCut watermarks hurt reach on YouTube.' },
        { id: 'trim', label: 'First and last frames are clean', hint: 'No black frames, no half-words, no dead air at the end.' }
      ]
    }
  ];

  function qcItems() {
    return QC_GROUPS.reduce((acc, g) => acc.concat(g.items.map((i) => Object.assign({ group: g.id }, i))), []);
  }

  /** Contextual hints that describe what the plan already includes. */
  function qcAutoHints(project) {
    const hints = {};
    const p = project || {};
    if (p.script && p.script.scenes) {
      hints.duration = 'Your script targets ' + p.script.duration + 's (limit is 60s).';
      hints.hook = 'Hook line: "' + (p.script.hook || '').slice(0, 90) + '"';
      hints.pacing = 'Scene plan: ' + p.script.scenes.length + ' scenes across ' + p.script.duration + 's.';
      hints.captions = (p.captions ? 'Caption draft exists — ' : '') + 'Regenerate captions at 42 characters per line.';
    }
    if (p.storyboard) hints.ratio = 'Storyboard is set to ' + p.storyboard.aspect + ' at ' + p.storyboard.resolution + '.';
    if (p.seo) hints.metadata = 'SEO drafts exist, including ' + (p.seo.titles ? p.seo.titles.length : 0) + ' title options.';
    if (p.thumbnail) hints.mobile = 'Thumbnail prompt is ready — check it at 120 px wide.';
    return hints;
  }

  /* ---------------------------------------------------------------
     15. Project completeness + plain-text export
     --------------------------------------------------------------- */

  const STAGE_ORDER = ['idea', 'hook', 'script', 'storyboard', 'captions', 'editing', 'thumbnail', 'seo', 'qc', 'export'];

  function completeness(project) {
    const p = project || {};
    const done = {
      idea: !!(p.idea && p.idea.selected),
      hook: !!(p.hook && p.hook.selected),
      script: !!(p.script && p.script.scenes && p.script.scenes.length),
      storyboard: !!(p.storyboard && p.storyboard.scenes && p.storyboard.scenes.length),
      captions: !!(p.captions && p.captions.draft && p.captions.draft.length),
      editing: !!(p.editing && p.editing.sections && p.editing.sections.length),
      thumbnail: !!(p.thumbnail && p.thumbnail.prompt),
      seo: !!(p.seo && p.seo.titles && p.seo.titles.length),
      qc: !!(p.qc && p.qc.checks && Object.keys(p.qc.checks).some((k) => p.qc.checks[k])),
      export: false
    };
    const count = STAGE_ORDER.filter((s) => s !== 'export' && done[s]).length;
    return { done, count, total: STAGE_ORDER.length - 1 };
  }

  const LINE = '────────────────────────────────────────────────────────';

  /* ---------------------------------------------------------------
     13. Series planner
     One topic, five Shorts. Deterministic, honest, no invented facts.
     --------------------------------------------------------------- */

  const SERIES_LENSES = [
    {
      role: 'Anchor',
      pattern: '{topic}: one claim worth the watch',
      duration: 30,
      format: 'Explainer',
      brief: 'Frame the promise: what the viewer will be able to say after one watch.',
      why: 'Establishes the claim the rest of the series pays off.'
    },
    {
      role: 'Mechanism',
      pattern: 'The part of {topic} that actually explains it',
      duration: 45,
      format: 'Explainer',
      brief: 'Walk through the mechanism in three moves: setup, turn, result.',
      why: 'Turns curiosity into understanding — the strongest save-and-share driver.'
    },
    {
      role: 'Myth',
      pattern: 'The popular myth about {topic}',
      duration: 30,
      format: 'Myth vs fact',
      brief: 'State the popular belief, then the correction, then the proof.',
      why: 'Correcting a belief invites comments without baiting anyone.'
    },
    {
      role: 'Comparison',
      pattern: '{topic}, compared honestly',
      duration: 45,
      format: 'Comparison',
      brief: 'Put two cases side by side and let the difference carry the story.',
      why: 'A verdict held back until the end keeps viewers to the last second.'
    },
    {
      role: 'Payoff',
      pattern: 'The takeaway from {topic}',
      duration: 15,
      format: 'Mini-story',
      brief: 'Give the viewer one action or one sentence they can repeat to a friend.',
      why: 'Closes the loop and gives a reason to follow for the next Short.'
    }
  ];

  /**
   * Build a five-Short series around the current topic.
   * Facts come from the curated bank (or scaffold prompts for custom topics),
   * so the output never invents a claim.
   */
  function seriesPlan(cfg) {
    const c = cfg || {};
    const resolved = resolveTopic(c);
    const topic = resolved.topic;
    const rng = rngFor(topic.name, c.duration, 'series' + (Number(c.variant) || 0));
    const facts = shuffle(rng, topic.facts.slice());
    const entries = SERIES_LENSES.map(function (lens, index) {
      const slot = lens.pattern.indexOf('{topic}') === 0 ? cap(topic.name) : lowerTopicName(topic.name);
      const fact = facts[index % Math.max(1, facts.length)];
      const hook = hookFact(topic, rng, 14) || ('Open with the detail most people miss about ' + lowerTopicName(topic.name) + '.');
      return {
        n: index + 1,
        role: lens.role,
        title: lens.pattern.replace(/\{topic\}/g, slot),
        format: lens.format,
        duration: lens.duration,
        brief: lens.brief,
        hook: resolved.custom ? 'Research prompt: ' + fact : fact,
        why: lens.why,
        scaffold: !!resolved.custom
      };
    });
    return {
      topic: topic.name,
      niche: c.niche || '',
      custom: !!resolved.custom,
      entries: entries,
      note: resolved.custom
        ? 'Scaffold mode: series lines are research prompts. Add a verified fact to each one before you record.'
        : 'Series lines reuse curated facts from the selected topic — verify numbers, dates and names yourself.'
    };
  }

  /* ---------------------------------------------------------------
     14. Caption files (estimated)
     SRT / VTT built from word-count timings, never from audio.
     --------------------------------------------------------------- */

  function pad2(value) {
    return (value < 10 ? '0' : '') + value;
  }

  /** seconds → 00:00:00,000 (SRT) or 00:00:00.000 (VTT) */
  function cueTimestamp(seconds, separator) {
    const totalMs = Math.max(0, Math.round((Number(seconds) || 0) * 1000));
    const hours = Math.floor(totalMs / 3600000);
    const minutes = Math.floor((totalMs % 3600000) / 60000);
    const secs = Math.floor((totalMs % 60000) / 1000);
    const millis = totalMs % 1000;
    return pad2(hours) + ':' + pad2(minutes) + ':' + pad2(secs) + separator + String(millis).padStart(3, '0');
  }

  function cueList(captions) {
    const cues = captions && Array.isArray(captions.timing) ? captions.timing : [];
    return cues
      .map(function (cue) {
        const start = Math.max(0, Number(cue.start) || 0);
        const end = Math.max(start + 0.4, Number(cue.end) || start + 0.4);
        return { start: start, end: end, text: String(cue.text || '').replace(/\s+/g, ' ').trim() };
      })
      .filter(function (cue) {
        return cue.text;
      });
  }

  /** Build a valid .srt file from estimated caption timings. */
  function captionsSrt(captions) {
    const cues = cueList(captions);
    if (!cues.length) return '';
    return (
      cues
        .map(function (cue, index) {
          return [
            String(index + 1),
            cueTimestamp(cue.start, ',') + ' --> ' + cueTimestamp(cue.end, ','),
            cue.text
          ].join('\n');
        })
        .join('\n\n') + '\n'
    );
  }

  /** Build a valid .vtt file (with an honesty note) from estimated timings. */
  function captionsVtt(captions) {
    const cues = cueList(captions);
    if (!cues.length) return '';
    const header = [
      'WEBVTT',
      '',
      'NOTE Timing is estimated by ShortsForge from scene durations and word counts.',
      'NOTE No audio was analysed. Re-sync in your editor before publishing.',
      ''
    ].join('\n');
    return (
      header +
      cues
        .map(function (cue, index) {
          return [
            'cue-' + (index + 1),
            cueTimestamp(cue.start, '.') + ' --> ' + cueTimestamp(cue.end, '.'),
            cue.text
          ].join('\n');
        })
        .join('\n\n') + '\n'
    );
  }

  function exportTxt(project) {
    const p = project || {};
    const out = [];
    const push = function () {
      out.push(Array.prototype.join.call(arguments, ''));
    };

    push('SHORTSFORGE — SHORTS PRODUCTION PLAN', '\n');
    push(LINE, '\n');
    push('Project:   ', (p.name || 'Untitled Short'), '\n');
    push('Created:   ', fmtDate(p.createdAt), '\n');
    push('Updated:   ', fmtDate(p.updatedAt), '\n');
    const meta = p.meta || {};
    push('Niche:     ', meta.nicheLabel || meta.niche || '—', '\n');
    push('Topic:     ', meta.topic || (p.idea && p.idea.selected ? p.idea.selected.topic : '—'), '\n');
    push('Audience:  ', meta.audienceLabel || meta.audience || '—', '\n');
    push('Duration:  ', meta.duration ? meta.duration + ' seconds' : '—', '\n');
    push('Tone:      ', meta.toneLabel || meta.tone || '—', '\n');
    push('Style:     ', meta.styleLabel || meta.style || '—', '\n');
    push('Language:  ', meta.languageLabel || meta.language || '—', '\n');
    push(LINE, '\n\n');

    push('1 · IDEA\n');
    if (p.idea && p.idea.selected) {
      const i = p.idea.selected;
      push('Title:  ', i.title, '\n');
      push('Format: ', i.formatLabel, '\n');
      push('Angle:  ', i.angle, '\n');
      push('Why:    ', i.why, '\n');
      push('Fact:   ', i.fact, '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('1b · SERIES PLAN\n');
    if (p.series && p.series.entries && p.series.entries.length) {
      push('Topic: ', p.series.topic, '\n');
      p.series.entries.forEach(function (entry) {
        push('  ', String(entry.n), '. [', entry.role, '] ', entry.title, '  (', entry.format, ', ', String(entry.duration), 's)\n');
        push('     Brief: ', entry.brief, '\n');
        push('     Line:  ', entry.hook, '\n');
      });
      push('Note: ', p.series.note, '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('2 · HOOK\n');
    if (p.hook && p.hook.selected) {
      const h = p.hook.selected;
      push('Type:     ', h.typeLabel, '  (≈', String(h.seconds), 's)\n');
      push('Line:     ', h.text, '\n');
      push('Delivery: ', h.delivery, '\n');
      push('Frame 1:  ', h.firstFrame, '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('3 · SCRIPT — ', p.script ? p.script.duration + 's · ' + p.script.scenes.length + ' scenes · ' + p.script.totalWords + ' words\n' : '(not generated yet)\n');
    if (p.script && p.script.scenes) {
      p.script.scenes.forEach((s) => {
        push('SCENE ', String(s.n), ' — ', s.beatLabel.toUpperCase(), ' · ', s.timecode, ' (', String(s.dur), 's)\n');
        push('  Narration: ', s.narration, '\n');
        push('  Caption:   ', s.caption, '\n');
        push('  Visual:    ', s.visual, '\n');
        push('  Camera:    ', s.camera, '\n');
        push('  SFX:       ', s.sfx, '\n');
        push('  Music:     ', s.music, '\n');
        push('  Transition:', s.transition, '\n\n');
      });
      if (p.script.notes) p.script.notes.forEach((n) => push('NOTE: ', n, '\n'));
    }
    push('\n');

    push('4 · STORYBOARD\n');
    if (p.storyboard && p.storyboard.scenes) {
      push('Format: ', p.storyboard.aspect, ' · ', p.storyboard.resolution, ' · ', p.storyboard.fps, '\n\n');
      p.storyboard.scenes.forEach((s) => {
        push('SCENE ', String(s.n), ' · ', s.timecode, ' — ', s.beatLabel, '\n');
        push('  Image prompt: ', s.prompt, '\n');
        push('  Camera:       ', s.camera, '\n');
        push('  Voiceover:    ', s.vo, '\n');
        push('  Overlay:      ', s.overlay, '\n');
        push('  SFX:          ', s.sfx, '\n');
        push('  Music:        ', s.music, '\n');
        push('  Transition:   ', s.transition, '\n\n');
      });
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('5 · CAPTIONS\n');
    if (p.captions) {
      push('Subtitle draft:\n', p.captions.draftText, '\n\n');
      push('Short-form captions:\n', p.captions.punchyText, '\n\n');
      push('Emoji captions:\n', p.captions.emojiText, '\n\n');
      push('Highlighted keywords:\n', p.captions.highlightedText, '\n\n');
      push('Estimated timing (NOT audio-synced):\n', p.captions.timingText, '\n\n');
      push('Note: ', p.captions.disclaimer, '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('6 · EDITING PLAN\n');
    if (p.editing) {
      push('App: ', p.editing.appLabel, ' (', p.editing.platform, ')\n\n');
      p.editing.sections.forEach((sec) => {
        push(sec.title, '\n');
        sec.steps.forEach((st) => push('  • ', st, '\n'));
        push('\n');
      });
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('7 · THUMBNAIL\n');
    if (p.thumbnail) {
      push('Subject:    ', p.thumbnail.subject, '\n');
      push('Background: ', p.thumbnail.background, '\n');
      push('Composition:', p.thumbnail.composition, '\n');
      push('Lighting:   ', p.thumbnail.lighting, '\n');
      push('Palette:    ', p.thumbnail.palette, '\n');
      push('Camera:     ', p.thumbnail.camera, '\n');
      push('Expression: ', p.thumbnail.expression, '\n');
      push('Text ideas: ', p.thumbnail.texts.join(' / '), '\n');
      push('Prompt:\n', p.thumbnail.prompt, '\n');
      push('Negative:\n', p.thumbnail.negative, '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('8 · SEO\n');
    if (p.seo) {
      push('Titles:\n');
      p.seo.titles.forEach((t) => push('  • ', t.text, '  (', String(t.length), ' chars)\n'));
      push('\nDescription (standard):\n', p.seo.description.standard, '\n\n');
      push('Tags:\n', p.seo.tagString, '\n\n');
      push('Hashtags:\n', p.seo.hashtagString, '\n\n');
      push('Keywords:\n', p.seo.keywords.join(', '), '\n\n');
      push('Pinned comment ideas:\n');
      p.seo.pinned.forEach((c) => push('  • ', c, '\n'));
      push('\nSearch phrases:\n', p.seo.searchPhrases.join('\n'), '\n');
    } else {
      push('(not generated yet)\n');
    }
    push('\n');

    push('9 · QUALITY CHECK\n');
    const items = qcItems();
    const checks = (p.qc && p.qc.checks) || {};
    const passed = items.filter((i) => checks[i.id]);
    push(passed.length + ' / ' + items.length + ' checks passed\n');
    items.forEach((i) => push((checks[i.id] ? '[x] ' : '[ ] ') + i.label + '\n'));
    if (p.qc && p.qc.notes) push('\nNotes:\n', p.qc.notes, '\n');
    push('\n');

    push(LINE, '\n');
    push('Generated locally by ShortsForge — template-driven drafts, no AI API.\n');
    push('Verify facts, rights and metadata before publishing.\n');

    return out.join('');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
        ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '—';
    }
  }

  /* ---------------------------------------------------------------
     16. Export surface
     --------------------------------------------------------------- */

  global.SFGen = {
    // config
    LANGUAGES,
    TONES,
    STYLES,
    FORMATS,
    AUDIENCES,
    DURATIONS,
    HOOK_TYPES,
    NICHES,
    NICHE_LIST,
    EDIT_APPS,
    QC_GROUPS,
    STAGE_ORDER,
    // helpers
    WPS,
    wordCount,
    secondsFor,
    mmss,
    cap,
    slug,
    fmtDate,
    pick,
    rngFor,
    shuffle,
    nicheTopics,
    getNiche,
    findTopic,
    resolveTopic,
    splitIntoChunks,
    keywordsFrom,
    qcItems,
    qcAutoHints,
    completeness,
    // generators
    generateIdeas,
    generateHooks,
    generateScript,
    generateStoryboard,
    generateCaptions,
    editingPlan,
    generateThumbnail,
    generateSEO,
    seriesPlan,
    captionsSrt,
    captionsVtt,
    cueTimestamp,
    exportTxt
  };
})(window);
