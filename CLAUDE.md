# CLAUDE.md

Instructions for Claude Code working in this repository.

## What this is

**La vie des crevettes** (The Life of Shrimp): a calm top-down browser game in which the player lives the life of a whiteleg shrimp. A personal project, made to help people see shrimp as animals that feel. Static site on GitHub Pages. Phaser 4, TypeScript, Vite.

It is not affiliated with any organisation. Do not add an organisation's name, logo, colours or links anywhere in the game, the code, the docs or commit messages.

## Read first

| For | Read |
|-----|------|
| What the game is | `docs/01-game-design.md` |
| Rules and numbers | `docs/02-mechanics.md` |
| Keys, rebinding, settings | `docs/03-controls.md` |
| Look | `docs/04-art-direction.md` |
| Sound | `docs/05-audio-direction.md` |
| Code structure, deployment | `docs/06-architecture.md` |
| Facts, journal texts, narration, wording | `docs/07-science-and-message.md` |
| What is built and what is next | `docs/08-roadmap.md` |
| What the author decided, and what is still open | `docs/09-decisions.md` |
| Exact rules for feelings, moods, predators, other shrimp, molting | `docs/10-feelings-and-states.md` |
| Every place, thing and creature, with positions and sizes | `docs/11-world-catalogue.md` |
| Story steps, challenges, achievements, journal and HUD layout | `docs/12-goals-and-journal.md` |
| Every line of text, with its key | `docs/13-script.md` |
| How pictures are painted, rig postures, the list of images | `docs/14-art-production.md` |
| How to work: folders, patterns, Phaser 4 | `docs/15-implementation-guide.md` |
| Why things are the way they are, and what cost time | `docs/16-history.md` |
| A much larger world after the story, in part built | `docs/17-the-long-coast.md` |
| Facts the player learns by playing, mostly built | `docs/18-learning-by-playing.md` |
| Where each thing lives, and the checks that guard it | `docs/19-changing-things-safely.md` |
| How the Spanish is written, and kept in step | `docs/20-argentine-spanish.md` |

Start with docs 08, 09 and 15: they are short. Then find the row in doc 19 for what you will change: it names the one place to change and what else must follow. Read the section of a long document that the row names, not the whole document. Docs 10 to 13 are the detail and docs 01 to 07 the overview.

`docs/log/` is for searching, not for reading through:

- `choices.md`: one row for each T number. `grep '^| T123 ' docs/log/choices.md`
- `steps-built.md`: how each finished step was built, with its pitfalls
- `timeline.md`: what each session did
- `answers.md`: what the author has answered, by date

If code and docs disagree, stop and ask which is right. If a decision in `docs/09-decisions.md` must change, change it there first.

## Rules that never bend

1. **No animal is eaten.** No shrimp, no other animal and no animal product is consumed by any character, in play, images, text or sound. `FoodKind` is a closed list of algae and plants. Do not add to it.
2. **No death or injury on screen.** Nobody is caught on screen, by a predator or by the net. Named companions always escape. Unnamed shrimp of the shoal, and larvae of the Drift, can go missing off-screen, or lost from sight in the net's dust, never shown and never explained (D42, T54, D63). A sting may hurt for a few seconds and leaves no wound (D46). The pond life ends in a cut to white before anything is shown (D39).
3. **No preaching.** No text tells the player what to think or do. No appeals and no moral words such as cruel or victim. Facts are said in short by the narrator when their card comes, and in full in the journal with their source, worded by the rules in doc 07 (D48). "Suffering" may be said where a source supports it.
4. **No unsourced facts.** A journal card needs a source key from doc 07. Do not write new facts from memory. Propose them with a source, marked "to check".
5. **Never say shrimp eat only plants.** The game shows plant foods and is silent on the rest.
6. **Assets are original, CC0 or CC BY.** Each third-party file gets a row in `CREDITS.md` in the same commit. No AI-generated music.
7. **No bars or meters for feelings.**
8. **The shrimp has no human features and is never pink or curled like a cooked one.**

## Code rules

- `src/core/` never imports Phaser. Game rules go there, with unit tests.
- Numbers go in `src/data/tuning.ts`. Content goes in `src/data/`. `src/core/` takes them as arguments and never imports `src/data/`.
- No player-facing string in code. Use `t('key')` and add the key to `fr.json`, `en.json` and `es.json` (Spanish: doc 20).
- No key codes in game code. Use `ActionInput`, reached as `app.actions`. Only `src/platform/` touches the browser's keyboard and storage.
- Request images by name. If there is no file for a name, `TextureFactory` draws one.
- No asset path starts with `/`. The game is served from a sub-path.
- This is Phaser 4. Do not rely on Phaser 3 examples. Check the types in `node_modules/phaser`, the guides in `node_modules/phaser/skills/` and the notes in doc 15.
- A picture is a painter in `src/art/painters/`, registered in `TextureFactory`. When you add or change one, look at it on the atelier page (`atelier.html`) and update the manifest in doc 14.
- Text comes from doc 13. Copy the line and its key. Do not write new player-facing text without asking.
- TypeScript strict. No `any` without a comment saying why.
- Keep engine-facing code thin. Put decisions in `core`, drawing in `entities` and `systems`.

## Commands

```
npm run dev        local server
npm run build      type-check and build
npm run preview    serve the build
npm test           unit and content tests
npm run test:e2e   browser test
npm run lint       lint and format check
npm run check      lint, tests and build together
npm run voice      which narrated lines to record again
npm run spanish    which Spanish lines to write again
npm run sound      make the sound files from their recordings
npm run paint      paint the pictures kept as files
```

## Done means

- What `docs/08-roadmap.md` asks of the part holds.
- `npm run check` passes: lint, tests and build. Never skip or loosen a test to pass it (doc 19).
- New rules have unit tests. New text exists in the three languages. New assets are credited.
- Played in the browser, not only compiled.
- Work is on a branch. Merging to `main` publishes the game.
- Commit and push at the end of every part of a step. Work that is not pushed is lost when the session ends.
- `docs/log/timeline.md` has a new row for the session: the date, what was done, what was learned. A new T row is in `docs/log/choices.md`.
- What the author accepts is written into doc 08 or 09 the same day, not only in a message or a shared document.

## Ask before

- Adding a dependency.
- Adding any creature, food or behaviour not in the docs, or building anything marked **new** in docs 11 and 12 before doc 09 says it is decided.
- Writing or changing journal facts.
- Changing default keys, the save format, or anything under "Rules that never bend".

## Writing style for game text

Short. Plain. Present tense. No exclamation marks. French addresses the player as "tu". See the narration rules and samples in doc 07.
