# 16. History and reasons

Status: 2026-12-22. How the project got to where it is, and why the main choices were made. [09-decisions.md](09-decisions.md) says what is decided. This document keeps the reasons and the story, so that someone who joins later, person or assistant, does not reopen settled questions or repeat a mistake.

What was done in each session is in [log/timeline.md](log/timeline.md). Add a row there at the end of a session, and a line under "Things that cost time" here when something is worth knowing before starting.

## What the author asked for

The starting brief, 2026-11-13, in substance:

- A calm, cozy game for the web, easy to publish on GitHub Pages, with a chill look and open-licence chill music and sounds.
- You live the life of a shrimp: look for food, make links with other shrimp, explore, be afraid, enjoy things.
- The aim is that people who play come away with a good image of shrimp and a sense that they can feel.
- No shrimp and no animal product is ever consumed in the game. The author is vegan.
- A nicely illustrated world that is also fairly realistic.
- Easy to play. Space to jump. Keys that can be changed in settings.
- Design and planning first, written down in files, then building from those files.
- Many questions, so the author can challenge each choice and own it.

Everything since follows from these lines.

## Why the main choices were made

Each line gives the reason behind a decision in doc 09.

**Whiteleg shrimp (D6).** It is the species most people have eaten, so the empathy lands on the right animal. Its real life is a journey from open sea to mangrove and back, which hands the game its chapters.

**Top-down view (D16).** The first proposal was a side view. The author asked for a view "from behind, like top down". Of the options, straight top-down won because one drawing of the shrimp can turn freely in every direction, which suits a shrimp drawn by code, and because a bird, a hull and a net all read naturally as shadows crossing the bed.

**No closing card, almost no text (D3).** The first proposal had one closing card. The author removed it: play should carry the message, and facts should wait in an optional journal for those who want them.

**One short chapter about fishing (D4).** The first proposal left fishing out of play. The author wanted a brief presence: an engine, a net's shadow, an escape, and nothing explained.

**No card admitting that real shrimp eat animals (D8).** The first proposal had one honest line in the journal. The author did not want it. The balancing rule is that the game never claims shrimp eat only plants. It shows plant foods and is silent on the rest.

**Predators that chase, a player who usually gets away (D9, D10).** The author wanted real chases, because fear and escape show that shrimp are afraid and act on it, and wanted the player to get away "often", not always. Being cornered costs nothing: the player wakes in shelter, shaken.

**Challenges and an achievements page (D18).** Added by the author, so that players have things to do and a place to see what they have done. They are worded as things a shrimp does.

**The life continues after the open sea (D11).** The author wanted to keep exploring after the ending. Adult whiteleg shrimp stay at sea, so the proposal is to continue as the next generation with every area open (D11a, still proposed).

**Companions without speech (D13a, still open).** The author was unsure. The recommendation is no text speech: it would turn them into cartoon people and work against "only behaviours real shrimp show".

**Drawn by code (D24), no AI-generated music (D26), free licences only (D27).** The author's choices. Drawing by code keeps every picture original, small to download and easy to change, and a painted file can replace any of them later with no change to the game.

**Phaser, TypeScript, Vite (D30).** Builds to plain static files, includes everything a 2D game needs, and is worked on as text, which suits building with an assistant.

**A personal project (D5).** No organisation is named in the game, the code, the documents or the commit messages. The author's reading on shrimp welfare informs the journal's facts, which are cited to the studies themselves.

## Choices made while building

| Choice | Why |
|--------|-----|
| The view is enlarged 1.4 times (T19) | At 110 px the antennae and posture could not be read, and they carry the feelings |
| Movement and collision live in `src/core/`, not in the engine's physics (T20) | They can be unit-tested and do not depend on the engine |
| The game uses the true time between frames (T22) | The engine's smoothing played the game in slow motion on slow machines |
| Keys are stored by position, and named by the letters on the player's own keyboard (T11, T23) | WASD works on a French keyboard with no setup |
| The shrimp is built from parts and moved by code | One rig serves every shrimp and every stage, and reacts to speed and turning with no drawn frames |

## What was decided on 2026-11-14

All proposed, for the author to confirm. Listed in doc 09 as T24 onward.

- The five places lie along one coast, sea to the left and land to the right. The larva drifts in one way and the adult goes back the other.
- The shrimp stays about the same size on screen. The world is drawn smaller as it grows.
- The mood "content" ranks above "hungry", so that eating feels good at once.
- A "wary" state follows every fright.
- A predator notices movement. Hiding, keeping still or getting far away each end a visit without a chase.
- A discovery needs the player to come close, not merely to have the thing on screen.
- Spawning has no button.
- The bond with a companion is shown as four small stamps and lines of text, never as a bar.
- Narration lines have two weights, so the 20 s gap is kept without losing the story.

## Things that cost time

- **Work that was not pushed.** A whole step was lost when a session ended. Commit and push at the end of every part of a step, not only at the end of the step.
- **The engine's frame smoothing.** It hid behind "the game feels slow on this machine".
- **Judging feel in a headless browser.** It runs at about 7 frames a second. Screenshots show the look. Only a person playing can judge the feel.
- **Phaser 3 habits.** Phaser 4 changed effects, masks and tint. Its own guides are in `node_modules/phaser/skills/`.
- **Pictures that lose triangles in the headless browser.** Its software graphics drop parts of pictures under Phaser 4's multi-texture shader, along straight lines. It is not a game bug, and it was diagnosed twice. For screenshots, make the page report one texture unit.
- **Judging a picture alone.** A root foot looked right on its sheet and read as a stone in the scene. Compose the scene early, from the real data, and look at that.
- **Painted light and turning.** A picture with light painted in cannot be turned far. Paint several and turn each a little.
- **A session cut short twice.** Once by its end and once by a usage limit. Both times the work that had been pushed was safe.
- **A wrong credit.** The organisation mentioned in the first draft had to be removed from twelve files. The rule is now at the top of `CLAUDE.md`.
- **A failing check merged.** A pull request was merged with one red check, so `main` carried a wrong test until the next one. Doc 19 says how to make GitHub refuse such a merge.
- **Facts from memory.** Two design ideas were the wrong way round until the papers were read: shallow water is poorest in oxygen at dawn, not at midday, and mangrove loss figures had been swapped. Read the source before writing the rule.
- **A document that drifts from the code.** The art list in doc 14 still said "to paint" for pictures already built. A test now reads it.
- **A plan item kept only outside the repository.** Several accepted pieces of the November plan were never copied into these documents, and were forgotten. Write each accepted item into doc 08 or 09 the day it is accepted.
- **A count that starts again next to one that does not.** "Never cornered" was given to every second life, because the place reached was kept and the times cornered were not.
- **A rule with no test.** The player's grooming was in docs 02 and 10 for a month and was never built. Nothing failed.
