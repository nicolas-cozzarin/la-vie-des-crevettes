# 08. Roadmap

Status: 2026-12-22. What is built, what is next, and how to know that a piece is done. How the finished steps were planned and built is in [log/steps-built.md](log/steps-built.md).

## Releases

| Release | Contains | State |
|---------|----------|-------|
| 0.1 Mangrove | Drift and Mangrove, and every core system: movement, feelings, food, sense, cover, other shrimp, bonds, the bird, the molt, narration, the carnet, saving, settings | Built and published. Left: the counter's code (D32a), the playtest |
| 0.2 Lagoon | Day and night, burrowing, the shoal, companions in full, the turtle, the hunting fish | Built and published |
| 0.3 To the sea | Channel, The shadow, Open sea, spawning, the pond's gate, "Among humans" | Built and published |
| More to learn | "Your body", "What shrimp do", questions in pencil, thin water, the sting, sleep, habit and the rest of doc 18, a livelier look, challenges that teach | Built and published |
| 1.1 Another life | The farm: the tank, the bag, the pond, the last night (D39, doc 18) | Built and published. To be made clearer (doc 09, open 31) |
| 1.0 Free life | Every place open, the next generation | Not built |
| Later | Painted art, a gamepad, more languages, the long coast (doc 17), a page for teachers | |

## Next

The author's yes of 2026-12-22, in this order. Each part is committed and pushed, and ends with its checks.

| Part | What | Done when |
|------|------|-----------|
| The farm life made clear | What the author chooses among the three ways of doc 09, open 31. The lines go to the author first | Someone new can say what they were trying to do in each place, and one thing they learned |
| Touch | The whole game played with a finger, on a phone held sideways and on a tablet (doc 03) | One life can be played to its end with touch only |
| The free life | Release 1.0, below | Its checks below |
| The pieces dropped from the plan | A note under each discovery. The carnet's key, said once. The cards `footTaste`, `rightSand`, `notAllSame` and `ebb` (doc 18). The texts go to the author first | Each shows in play, in both languages |
| Sound, music and the voice | In five parts, beside the rest, each its own pull request: the base (built, T170, T171); the wild life's sounds (built, T172); the narrator; the music; levels and credits. Doc 05 and D47 | Every name in `SILENT` (`src/data/sounds.ts`) has its sound, `npm run voice` lists nothing to record, and the author has listened to one whole life |

**Release 1.0, the free life.** Rules in doc 02, "Free life".

- After the first spawning, the next generation begins with every place open.
- Ways out lead both ways between places.
- Molts come by time and feeding, one after every 12 meals (T37). No story steps.
- The companions of the new generation keep their names and marks. Bonds carry over.
- Every "to check" in doc 07 confirmed or removed.
- Loading times and frame rate against the budgets in doc 06.

Checks: from the open sea, a life can walk back to the mangrove and out again. Twelve meals bring a molt. A save from the story loads.

**Planned, and not in the list above.** Danger remembered as a scent in Sense (doc 02; the ribbons' `dangers` is always empty). `stillSense` and `giveWay` of doc 18, the second without a source.

## Playtests

After 0.1 and after each release, with three to five new people each time.

Watch for:
- Where they stop or look lost.
- Whether they notice the mood changes without being told.
- Whether they open the journal on their own.
- Whether the chases feel fair.

Ask afterwards, in this order:
1. What is a shrimp like?
2. What did your shrimp feel? When?
3. Was there anything you did not understand?
4. Did anything feel like a lesson?

## Risks

| Risk | What to do |
|------|------------|
| Moving the shrimp is not pleasant | The gate at step 2. Do not build on top of movement that feels wrong |
| Moods are not clear without bars | Step 4 check with sound off. Add the "name feelings" setting early |
| Phaser 4 habits from Phaser 3 examples | Read the v4 docs and types. Keep engine code thin |
| Code-drawn art looks cheap | Paper grain, soft edges and a tight palette carry a lot. Painted art comes later |
| Open-licence music does not fit | Start the search at step 2, not step 10 |
| Facts not checked in time | Cards marked "to check" stay out of a release until confirmed |
| Chases upset some players | Gentle mode from the first release |
| Scope grows | Each release must be playable and public before the next starts |
