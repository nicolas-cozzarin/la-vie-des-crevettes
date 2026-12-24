# 05. Audio direction

Status: draft 0.2, 2026-11-13. Ambient and lo-fi (D25). No AI-generated music (D26). Free licences only (D27).

## The sound in one paragraph

Quiet, warm and slow. Ambient pads, soft piano or guitar, light lo-fi texture. Underwater room tone underneath everything. Small, close sounds for what the shrimp does. Nothing sudden, nothing loud. Silence is allowed.

## Music

- Slow or without a clear beat. 60 to 80 bpm at most. No heavy drums.
- Loops of 2 to 4 minutes that restart without a seam.
- One calm track per area, plus one low, sparse "uneasy" track shared by all areas.

The pieces are by one composer, Scott Buckley, so that the game sounds like one work (T175). Each is the quiet part of a longer piece, cut where it sounds most like itself again.

| Where | Piece |
|-------|-------|
| Drift | Meanwhile: piano and synth, "a liquid, dreamy world to float in" |
| Mangrove | Solace: strings, synth, piano and glass marimba |
| Lagoon | Petrichor: synth pads and soft piano |
| Channel, and on into the shadow | Permafrost: strings and synth that ebb |
| Open sea | Aurora: slow synths and strings |
| The coast after the story | Ephemera: a solo cello over synths, "constructed from beach field recordings" |
| Afraid, anywhere | Computations in a Snowstorm, without its cello |
| Social | Wind chimes, recorded in the wind |
| Curious | A glass harp |

The last two are in one key and move with the area's track, so that they always agree with it (`LAYER_TUNE` in `src/data/sounds.ts`). To try another piece: change its line in `tools/sound/recipes.mjs`, run `npm run sound -- <file>`, and set its key in `LAYER_TUNE`.

### Music that follows the shrimp

Open-licence tracks usually come as one finished file, not as separate instrument layers. So the music reacts by mixing, not by rearranging:

| Mood | What the music does |
|------|---------------------|
| Calm | Area track at normal level |
| Content | Slight lift in level and brightness |
| Social | A soft second sound joins: a slow chime pattern |
| Curious | A light high shimmer joins |
| Hungry | Level drops a little |
| Afraid | Area track fades down and is filtered dull, as if heard through a wall. The uneasy track fades up. All over 1.5 s |
| Hidden | Everything muffled further |
| After a threat | Uneasy track fades out over 4 s and the area track opens up again |

If a track with separate layers turns up under a suitable licence, use the layers instead.

## Ambience

One bed per area, looping, always on under the music.

| Area | Ambience |
|------|----------|
| Drift | Deep, slow water movement |
| Mangrove | Close water, muffled birds and insects from above the surface, drips |
| Lagoon | Light surf far off, and the crackle of snapping shrimp, which is the real sound of warm shallow seas |
| Channel | Moving water, a low rush |
| The shadow | The channel, plus a trawler's engine that grows with the net and fades after it. As the net passes, its weight dragged along the bed (`amb.netDrag`, T331): stone on stone slowed until it is low, sand hissing over it, now and then a dull knock |
| Open sea | Wide, very low, almost silent |
| Tide pools (the coast after the story) | The swell heard under water beside rocks, coming in, bubbling and going, and the small ticks of what lives in a rock pool |
| Cove | Small waves on sand, heard through the water, soft and even. Each wave of the surf has its own sound over it |
| Reef | The lagoon's: snapping shrimp crackle on reefs too |
| Boulders | The tide pools'. In the caves the water and the music are muffled, more the further in (`SOUND.mix.cave`) |
| Blue edge | The open sea's, with the long call now and then |
| The tank (the other life) | A pump's steady hum, the hiss of air, bubbles breaking. Made by code (T158) |
| The bag | Water heard through plastic, sloshing as the bag sways. Made by code (T158) |
| The pond | The paddle wheels' churn heard through the water, beating as their paddles hit it, and a pump's hum under it. Made by code (T158) |
| The pond, draining | The rush of water through the gate and its deep roar, laid over the pond's bed and growing with the pull. Made by code (T158) |

Rain on the surface lies over a place's bed as hard as it falls. So does an engine far off, once a life, in the lagoon. A far-off storm is not built.

Every wild sound is cut from recordings by people, in the public domain. `npm run sound` makes the files from `tools/sound/recipes.mjs`, which says for each file which recording, from which second, through which filters and how loud. Change a line there and run it again.

The other life has no music, not even the uneasy track (doc 18, level 4). Its beds are made by code in `src/core/audio/farmBeds.ts`, as the heartbeat is, so they need no file and no credit; a file can take a bed's place later. At the white that ends it nothing is heard. The title is quiet.

## Sound effects

All small and soft.

| Event | Sound |
|-------|-------|
| Walking | Many tiny soft taps, one for each foot, slower as she slows (T181) |
| Swimming | The same in the water: a soft beat for each pair of swimmerets |
| Tail flip | A short whoosh with one click |
| Grazing | Tiny crunches |
| First taste, favourite food | One warm note |
| Sense, hold | A soft, glassy wash while held |
| Greeting | Two light taps |
| Hiding under cover | A rustle |
| Burrowing | Sand hiss, while digging in or out |
| Molting | A soft crack as the shell of the head comes off, then a long breath-like release as the tail comes free (T325) |
| Discovery, challenge done | A single low bell |
| Achievement | Two low bells |
| Threat cue | A low swell. Not a sting |
| Bird stepping in | One soft, heavy step in the water |
| Bird strike | A splash, muffled |
| Fish charge | A fast rush passing |
| Cornered | Sound drops out, then returns slowly |
| Relief | A falling, settling tone |
| The long call in the deep | One low call, far away, never explained (doc 11, `thing.longSound`) |
| The blowhole | A burst of water out of rock, heard through the water, louder the nearer it is (T180) |
| The cove's surf | A small wave that runs up the sand and drains back, in time with the one on screen (T180) |
| Spiny lobster | A short, dry rasp, louder the nearer it is. No recording of one is in the public domain, so a small wooden scraper stands in for it |
| Heartbeat | Two soft low thumps on each beat, heard only while the heart beats fast: wary, afraid, or racing after a fright. Made by code, not a file (doc 18, `pulse`; T128) |
| Menus | Paper, soft taps |

### Steps

Her legs are heard one by one, not as a loop. The three back pairs each tap once a stride, when the rig sets the foot down, so what is heard is what is seen: about 22 taps a second at a full walk, a few when she creeps. Slow steps are softer too. The five pairs of swimmerets beat one after the other, the last first. The rule is `src/core/audio/patter.ts`, its numbers `SOUND.steps` and `SOUND.strokes`. Each tap is one of six, a little higher or lower each time.

### Near and far

Most sounds are the shrimp's own or are cues, and are heard as they are. The blowhole, the surf and the lobster come from one spot: they are full beside it and fall away to nothing at `SOUND.reach`, in body lengths (`src/core/audio/near.ts`).

## Levels

- The effects are quiet: `SOUND.bus.effects` is 0.4, less than half of what it was, since the author found them too loud (2026-12-23, T181). The splash, the charge and the bird's step are softer still. Ambience sits under the music.
- No sound reaches full scale. Peaks stay below -6 dBFS: a limiter at the end holds them there, whatever the sliders say.
- As played with the sliders where they start: a calm place at about -30 LUFS, a fright at about -20, the voice at about -22 (T176).
- The threat cue is felt more than heard. There are no jump scares.
- Five volume sliders: master, music, ambience, effects, voice.
- Sound pauses when the browser tab is hidden.

## Captions

With "Captions for sounds" on, sounds that carry meaning show one short line: "[a shadow passes]", "[an engine, far off]", "[Nacre is alarmed]".

## Licences

| Licence | Use it? | Note |
|---------|---------|------|
| CC0, public domain | Yes | Preferred. No conditions |
| CC BY 3.0 or 4.0 | Yes | Credit the author in `CREDITS.md` and on the credits screen |
| CC BY-SA | No | Share-alike terms are unclear for a game that mixes many works |
| CC BY-NC, any NC | No | Conflicts with an open repository |
| Any ND | No | Looping, trimming and filtering are changes |
| "Royalty free" site licences | No | Many forbid sharing the raw file, and a public repository does exactly that |
| AI-generated | No | Decided for music (D26) |

## Where to look

Check the licence on each file's own page on the day of download.

| Source | Licence | Good for |
|--------|---------|----------|
| Freesound | Per file. Filter to CC0 | Water, sand, small natural sounds, ambience |
| OpenGameArt | Per file. Filter to CC0 and CC BY | Ambient and lo-fi loops, effects |
| Kenney | CC0 | Menu and interface sounds |
| Free Music Archive | Per track. Filter to CC BY and CC0 | Ambient and lo-fi music |
| ccMixter | Mostly CC BY | Ambient music |
| Incompetech (Kevin MacLeod) | CC BY 4.0 | Calm instrumental tracks |
| Musopen | Per recording | Public-domain piano recordings, if a Satie or Debussy piece suits an area |

Search words that help: ambient, underwater, lofi, calm, drone, pad, kalimba, felt piano, hydrophone, snapping shrimp.

## Voice (D47)

Decided by the author on 2026-11-16 and changed on 2026-12-22: the narration is spoken as well as shown, in English and in French, by a deep, calm woman's voice, as human as possible, made with a free voice tool. "As simple as possible without being glitchy."

- One voice for all narration, the same in English and in French. The Spanish narrator is another woman, a gentle grandmother from Buenos Aires (D64, T188). Low, close, unhurried, as if from inside. Never acted.
- The text shows while she speaks. It holds until the voice ends, plus 1 s (doc 12).
- The "Voice" volume is in the settings beside music and effects. At zero, the text shows alone, for its usual time.
- The music and the ambience stand back while she speaks. Fear and hiding muffle the shrimp's world, not her.
- Never two voices at once. A new line waits for the one being spoken. She stops with the pause menu and goes on from the same word.
- The voice is generated with VoxCPM2 from a description, not from anyone's voice (T177). `tools/voice/speak.py` says new lines as the same woman, by the reference kept in `tools/voice/reference/`. Spanish lines are given to it with "ll" and "y" written "sh", as Buenos Aires says them (`tools/voice/spoken.json`). A voice described with a Spanish text comes out tense, so hers was described with an English one, and that recording then said the Spanish (T188). The About page says that the voice is generated.
- A recording made by a person can take the place of any line, in the same way.

**When a line changes.** Each recording keeps a mark of the exact words it says (`src/data/voice.json`). Change the words in the locale files and the recording is no longer played: the line shows as text alone until it is recorded again. Nothing else has to be done, and nothing breaks. A new line needs nothing either.

```
npm run voice                      what is recorded, changed or missing, in each language
npm run voice -- list fr           what is left to record in French, with numbers in words
npm run voice -- add fr <folder>   take in a folder of recordings, one file per line
npm run voice -- prune             drop the recordings of lines that are gone
```

`tools/voice/README.md` says how to record. Lines whose words are not settled wait in `tools/voice/waiting.json`. The files are `public/assets/audio/voice/<language>/<line>.mp3`, mono, all as loud as each other. A line with a companion's name in it has one file for each name. About 5 to 7 MB per language. A chapter's lines load when it begins, and only in the language played.

## Credits process

A sound file is not added to the game until it has a row in `CREDITS.md` with: file name, title, author, source link, licence, and what was changed. The build fails if a file under `public/assets/audio/` has no row. See [06-architecture.md](06-architecture.md).

## Files

- Two encodings of each file so every browser can play it: OGG and M4A.
- Effects and the two music layers: mono. Ambience: stereo, about 112 kbps. Music: stereo, about 90 kbps.
- Budget: 16 MB of audio in total in one encoding, 3 MB for the first release. It was 12 MB for the story and grew with the coast after it (T180). Spent: 14.1 MB on 2026-12-23, of which 8.6 MB is music. A place loads about 2 MB, so the total does not slow the game's start.
- Each area's music and ambience load when the area loads, not at start-up, and are let go of when it is left. The small sounds load as soon as sound may play, so that the first of each is heard.
- A small sound heard often has two or three files, and strays a little in speed and level each time.
- A name with nothing to play yet is on the `SILENT` list in `src/data/sounds.ts`, with what it waits for. A test fails on a name that is silent and not listed.
- The voice is MP3 alone, which every browser plays. It is counted apart from the budget: about 5 to 7 MB per language, of which a player loads one.

## Sounds for the first release

- Music: one Drift track, one Mangrove track, the uneasy track.
- Ambience: Drift, Mangrove.
- Effects: walking, swimming, tail flip, grazing, warm note, sense, greeting, rustle, molt, bell, threat cue, splash, cornered, relief, menu taps.
