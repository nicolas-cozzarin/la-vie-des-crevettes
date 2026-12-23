# 09. Decisions

Status: 2026-12-22. One row per decision. Change a decision here first, then in the document it affects. The reasons behind the main decisions are in [16-history.md](16-history.md).

- **Decided**: the author chose it.
- **Proposed**: Claude's default. Stands until the author says otherwise.
- **Open**: needs the author.

## Design decisions

| # | Topic | Decision | Status | Docs |
|---|-------|----------|--------|------|
| D1 | Audience | General public, teens and adults | Decided | 01 |
| D2 | Aim | Players see shrimp differently and learn as much as they can about them by playing (D38). No pledge, no appeal | Decided | 01, 07, 18 |
| D3 | Message | Play never preaches. Little written text. Facts sit in an optional journal, and since D48 the narrator says each one in short when it comes. No closing card | Decided. Changed by D48 | 01, 07 |
| D4 | Fishing | One short chapter: an engine and a net shadow that the player escapes. Nothing more is shown or explained | Decided | 01, 02 |
| D5 | Ownership and timing | The author's personal project, tied to no organisation. None is named anywhere, the About page included. Wanted as soon as possible, so it ships in stages | Decided | 01, 07, 08 |
| D5a | About page | Sources, credits and the visit-count note. Nothing else, but for the way to the page for teachers (D56, open 116) | Decided. The last part proposed | 01, 07 |
| D6 | Species | Whiteleg shrimp | Decided | 01 |
| D7 | Realism | Only behaviours real shrimp show, simplified. One exception: they are never shown eating animals | Decided | 01, 02 |
| D8 | Admitting simplifications | No journal card for this. The game also never claims shrimp eat only plants | Decided | 07 |
| D9 | Predators | They appear and chase. The player gets away most of the time. Nobody is caught on screen | Decided | 02 |
| D10 | Cornered | The player wakes in the nearest shelter, shaken, with nothing lost | Decided | 02 |
| D11 | Ending | Reaching the open sea as an adult, then free play continues | Decided | 01 |
| D11a | Form of free play | The player continues as the next generation, with every area open | Decided 2026-11-15 | 01, 02 |
| D12 | Reproduction | Shown gently: spawning and drifting larvae | Decided | 01 |
| D13 | Other shrimp | Recognisable individuals with their own temperaments | Decided | 01, 02 |
| D13a | Do they speak in text? | No, for now. Narration describes them, their bodies do the rest | Decided 2026-11-15 | 01 |
| D14 | Other species | A few: pistol shrimp and goby, green turtle, background life | Decided | 01 |
| D15 | Shape | One life in chapters, then an endless sandbox | Decided | 01 |
| D16 | View | Top-down, straight from above | Decided | 01, 04 |
| D17 | Feelings | Body language, colour, music and screen mood. No bars. Must be clear | Decided | 02 |
| D18 | Goals | A journal of discoveries and friends, plus challenges and an achievements page | Decided | 01, 02 |
| D19 | Words | Sparse second-person narration | Decided | 07 |
| D20 | Devices | Keyboard, and since 2026-12-22 a finger too (D49), and since 2026-12-23 a gamepad (D55) | Decided | 03 |
| D21 | Default keys | WASD or arrows, Space, E, Q, Shift, F, J, Esc. All rebindable | Decided | 03 |
| D22 | Art style | Watercolour and gouache, anatomically correct | Decided | 04 |
| D23 | Shrimp face | Realistic. Emotion by posture and antennae | Decided | 04 |
| D24 | Who makes the art | Code-drawn pictures and open-licence assets. The author has nothing more to send: the look painted so far is right (2026-11-15) | Decided | 04 |
| D25 | Music | Ambient and lo-fi | Decided | 05 |
| D26 | AI-generated music | No | Decided | 05 |
| D26a | AI-generated images | Avoid | Proposed | 04 |
| D27 | Asset licences | Free licences only: CC0 and CC BY | Decided | 04, 05 |
| D27a | Code licence | MIT, in the name the author gave: Nicolas. See `LICENSE` | Decided 2026-11-15 | 06 |
| D28 | Languages | French and English | Decided | 06, 07 |
| D29 | Who builds | The author, with Claude Code, from these documents | Decided | 08 |
| D30 | Engine | Phaser with TypeScript and Vite | Decided | 06 |
| D31 | Repository | Public, on the author's personal GitHub account: `nicolas-cozzarin/la-vie-des-crevettes` | Decided | 06 |
| D31a | Web address | `https://nicolas-cozzarin.github.io/la-vie-des-crevettes/` once deployed | Decided | 06 |
| D32 | Counting players | Yes | Decided | 06 |
| D32a | How | GoatCounter: no cookies, no personal data | Proposed | 06 |
| D33 | Title | La vie des crevettes. In English, The Life of Shrimp | Decided | 01 |
| D34 | New creatures and things | All of them come in: hermit crab, barnacles, mud balls, breathing roots, a glass hopper and a drifting bell in Drift, sand mound, shed shell, a long call at sea, sea star, sea fan. The author wants as many as possible, so that there is a lot to find. More are listed in doc 17. None is eaten or harmed | Decided 2026-11-15 | 11, 17 |
| D35 | Man-made things | In the wild: the hull and the net (D4), and the pond's wall and outlet seen from the channel (D39). Litter, rare in the mangrove and growing toward the farm (D43). In the pond life: the farm itself, its tanks, bags, pond, aerators and gate | Changed by D39 and D43, 2026-11-16 | 11, 18 |
| D36 | New goals | Two challenges (walk up to a hermit crab, find a shed shell) and three achievements (Clean antennae, Stone still, Gentle) | Decided 2026-11-16 by the author | 12 |
| D37 | Size of the world | As large as possible, with as much to explore and find as possible, above all after the story. Proposed form: the long coast, a map of places that grows release by release. See doc 17 | Goal decided 2026-11-15. Form proposed | 17 |
| D38 | Learning | The player learns as much as possible about shrimp biology, behaviour and suffering during the story, by playing. Each item rests on a source. Play still never preaches (D3). Form: doc 18. The author said yes on 2026-11-16 to its thirty cards, `pulse`, `gutLine`, `fewArrive` and `card.wildVirus`, and "ok for now" to the texts of "Among humans" | Goal decided 2026-11-15. Form decided 2026-11-16 | 18 |
| D39 | What people do to shrimp | Level 4 of doc 18, which holds levels 2 and 3. A journal page, "Among humans", with neutral sourced facts. The pond's wall and outlet passed in the channel, with others behind the mesh. After the story, a second and separate life in a farm pond, from the hatchery tank to the draining, ending in a cut to white before anything is shown. Play still never preaches (D3) and no animal product is eaten (rule 1). The design is in doc 18 | Decided 2026-11-16 by the author | 07, 11, 18 |
| D40 | Guardrails | It must be easy to change things later without breaking others. Each kind of change has one place to make it and a test that says what broke. See doc 19. Built: content tests for the art list, the documents, the script and the hard rules, and `npm run check`. The coast's mirror setting comes with step 3 | Decided 2026-11-15 | 19 |
| D41 | Tone | Realistic. Calm in how it plays, not a calm life: neither the wild nor the farm is shown as idyllic. Hunger, murk, crowding, fear and loss are shown as they are. Nothing gory, and never so hard that people stop playing. Rule 2 of `CLAUDE.md` stands unless D42 changes it | Decided 2026-11-16 by the author | 01, 04, 07, 18 |
| D42 | Losses in the shoal | Unnamed shrimp of the shoal can go missing off-screen, as happens in life: after the bird, the hunting fish or the net, the shoal is a few smaller. It is never shown and never explained. Named companions always come back. Rules in doc 10, "The shoal" | Decided 2026-11-16 by the author | 01, 10, `CLAUDE.md` |
| D43 | Litter | Human litter lies in the wild, as on real coasts: rare in the mangrove, more in the lagoon, most along the channel and at the pond's outlet. A bottle, a bag, rope, a sandal, broken foam, and near the farm an empty sack and a length of pipe. Worn and silted, with no print, word or mark. Never mentioned: no text, journal card, narration or sound refers to it. The shrimp never eats from it and is never caught in it. Changes D35. See doc 11, "Litter" | Decided 2026-11-16 by the author | 04, 11, 14, 17 |
| D44 | Hunters of the long coast | All eight come in: ray, octopus, swimming crab, mantis shrimp, spoonbill, skimmer, fishing bat, paws. For now they never catch anyone, as rule 2 says. The author on 2026-11-16: "we will make them catch lives later on", meaning other shrimp, on screen, not the one the player lives. How is not designed yet, and rule 2 stands until it is | Decided 2026-11-16 by the author. How they catch: later | 17, `CLAUDE.md` |
| D45 | Foods of the long coast | Sea lettuce, turf on rock and the film on drifting wood join `FoodKind` when the long coast is built. All three are algae. Nothing else is added | Decided 2026-11-16 by the author | 02, 17 |
| D46 | The sting | Built (the author, 2026-11-16: yes, with the journal naming the animal each step was seen in). A sea anemone's tentacles sting the shrimp when it brushes them: a jolt, a tail flip, then long grooming of the touched antenna. It hurts for a few seconds and leaves no wound. Each step rests on a source, each in another animal. See doc 18, "One item apart: the sting" | Decided 2026-11-16 by the author | 18, `CLAUDE.md` |
| D47 | Spoken narration | The narration is spoken as well as shown, in English and in French. A deep, calm woman's voice, the same in both languages and as human as possible, made with a free voice tool. The text shows while she speaks. The voice is on from the start and has its own volume. The game plays a line's recording when there is one, and shows the text alone when there is not. The author's own recordings may take the place of any line. As simple as possible, never glitchy. See doc 05, "Voice" | Decided 2026-11-16 by the author. Changed 2026-12-22 by the author: until then the author was to record every line, with no generated voice | 05, 12, 13 |
| D48 | Facts said in play | Players leave knowing about shrimp biology, how shrimp feel and live, the hardships of a wild life and those of farms and fishing, even without opening the journal. When a card comes, the narrator says its fact in short, as a subtitle now and as voice later (D47); the card in the journal keeps the full text and its reference. Card texts state the fact plainly, without "in a study". Numbers and the word "suffering" may be said where a source supports them. Still no appeals, no telling the player what to do, and rule 2 is unchanged. Play stays somewhat fun, and nature is not shown as idyllic (D41). Every card held back is released, its sources checked online first and its text fixed where they did not support it. Changes D3 and rule 3 of `CLAUDE.md` | Decided 2026-11-28 by the author | 07, 13, 18, `CLAUDE.md` |
| D49 | Touch | The whole game can be played with fingers, on a tablet or on a phone held sideways, with a stick and painted buttons over the picture (T162) | Decided 2026-12-22 | 03 |
| D50 | The farm life made clear | Each place of the farm has one aim. The narrator says it, and it stays small on the screen until it is done, on the farm only. Each aim done ends with a fact. The pond lasts three nights, and the whole life about six minutes. The pond is more crowded and better animated, and its shrimp are drawn like the wild ones, darker, with short broken antennae. The carnet has a double page, "Two lives", that sets the wild life beside the farm and opens by itself at the end. That about four in ten farmed shrimp die early is said in the carnet only, never in play. A pond that changes each night may come later. Changes D39, where the farm was lived and not told | Decided 2026-12-23. The author judges the double page once it can be seen (open 50) | 11, 12, 13, 18 |
| D51 | Another pond | The farm's pond can be lived again, once its life has been lived to the end. After each night the player picks one of four things to change: fewer shrimp, a floor of sand, sheets to hide under, more air in the water. The changes add up. Each lets the shrimp do one thing that could not be done before, and brings one fact with its source. After the four comes one calm day, then the same gate. The farm life itself is unchanged. No text says which is better | Ordered 2026-12-23 by the author ("a different pond each night"). Its lines and facts accepted as written the same day. How it goes: Claude's defaults, open 70 to 72 | 07, 10 to 14, 18 |
| D53 | Five facts of the coast | Five more facts come in play, each with its card and its source: a parasite in the gills, the mangrove at high tide, the marks a trawl leaves, young shrimp caught on the coast for farms, what a pond lets out. The net leaves its marks on the bed (T250) | Decided 2026-12-23: yes to all five, as written | 18 |
| D55 | Gamepad | The whole game can be played with a gamepad, menus and carnet included. What each button does: Claude's default, open 110 | Ordered 2026-12-23 by the author, with the features planned for later | 03 |
| D56 | A page for teachers | Beside the game, in French and in English: what it takes, what pupils will see, what is true and what is made up, two lessons, questions to talk about, and twelve of the carnet's questions with their answers and sources. It asks nothing of anyone, and names no organisation but as a source | Ordered 2026-12-23 by the author. Its text and form: open 115 to 119 | 07, 13 |
| D52 | The coast after the story | A much larger coast to explore once the story has been told, from doc 17. No story leads to it and nothing in the story needs it. It is built in parts that can each be played, the rocky coast first: tide pools, cove, reef, boulders, blue edge. Its places are made by hand and filled by rule between. The tide covers and leaves the rock. Where doc 17 leaves a choice open its default is taken, and listed under "Still open". The nineteen names, the ten lines and the twelve notes of the coast are accepted as written (doc 13, T229) | Asked for by the author 2026-12-23, to be played after the story. Changes D37 from a proposal to work under way | 02, 08, 11, 17 |

## Smaller choices

T1 onward, one row each, are in [log/choices.md](log/choices.md), a log to search and not to read through: `grep '^| T123 ' docs/log/choices.md`. The next free number is at its end.

## Still open

The numbers are kept, since other documents name them.

### Waiting for the author

| # | What | Until then |
|---|------|------------|
| 8 | D32a, the counter: the author makes the GoatCounter account and gives its code | The game counts nothing, and About does not mention counting |
| 9 | The playtest: five people who have not seen the game play it while the author watches without helping (doc 08). The author says when | Nothing waits for it |
| 50 | The double page "Two lives" (D50): the author judges it once it can be played | It is as shown to the author on 2026-12-23 |

### Still to check

| # | What | Until then |
|---|------|------------|
| 2 | D44: how other shrimp are caught on screen, later | Rule 2 stands |
| 3 | T50: whether a lined pond behind a channel bank is usual on this coast | It stays there, by the author's choice of 2026-11-16 |
| 15 | T135: giving way at a patch (doc 18, `giveWay`). The source found does not show it | Left out |

### Asked, and going by the default

The author was asked, and said to go on. Say so if any is wrong.

| # | Default in use |
|---|----------------|
| 1 | T49: the pond's pellets are shown and never eaten |
| 4 | T58: hiding walks in at its own pace, about 1 to 1.6 s |
| 5 | T88: the French titles Vers la lumière, Douze stades, Portée par la marée, Un battement manqué, Un grain de sable |
| 6 | T90: Sea star, Étoile de mer |
| 7 | T89: New life keeps the carnet, and the counts with it |
| 10, 11 | T129 to T131: the questions in pencil, "What shrimp do" and "Your body", in both languages |
| 12 to 14, 16, 17 | T133 to T137: the texts of "Getting used to it", "Weighing it up", "The far engine", "The first sleep" and "The first dusk" |
| 18 to 20 | T149, T150: rain, cloud shadows only seen, brown water after rain |
| 21, 22 | T151: the bag floats before it opens. "Another life" shows once a life has ended in spawning |
| 23 to 27 | T151 to T157: the farm life's five cards, their fact lines, their questions and when they come, and how the last night goes |
| 28 | T158: the farm's sounds as made by code, and a quiet title |
| 29 | T159: the five challenges that teach, and "With the tide" in place of "Carried in" |
| 70 to 72 | D51: "Another pond" is its own line on the title, once the farm's life has been lived to its end, and that life stays as it is; four changes, in any order, which add up; the same gate at the end, after one calm day |
| 90 to 92 | D53: the net's marks stay on the bed for the visit and on later ones (90); the mangrove's edges do not drain at low tide, since the new coast's tide pools show it (91); the shoal does not drift with the rain, and fear lasts no longer after the net than after any other fright (92) |

### Asked on 2026-12-23, waiting

| # | Question | Default in use |
|---|----------|----------------|
| 40 | The narrator's voice: one of three (T177) | The first, the deepest |
| 41 | T177: the About page says that the voice is generated, and with what (`about.voice`) | It says so |
| 51 | D50: the five new facts and cards of the farm (`greenWater`, `paleDark`, `shortAntennae`, `softAmong`, `howYoung`). Shown to the author, who answered the other questions and not this one | As shown |
| 100 | T260: `card.grooming` and `fact.grooming` say "far less" under an anaesthetic. The abstract of the 2008 paper says "inhibited", not by how much. "Less" in place of "far less". The spoken line is then recorded again | As it was |
| 101 | T260: `card.balance` names common prawns beside crayfish, with LOVELL2007 in place of KREIDL1893, known at second hand only | As it was |
| 102 | T260: `card.whereMangrove` says since when: the 1970s | As it was |
| 103 | T260: `note.drift.copepod` says "can jump" in place of "jumps": the speed changes with the species | As it was |
| 93 | T254: at the first spawning, the view follows the egg about 24 s longer, so that its three facts are heard before the next life begins. The author has not seen it yet, and judges it when playing | Longer |

| 110 | D55: what each button of a gamepad does (doc 03, "With a gamepad") | As in the table there |
| 111 | T275: the gamepad's buttons cannot be changed in the game, as the keys can | They stay as they are |
| 112 | T276, T278: the five texts for a gamepad: `title.keys.pad`, `journal.help.pad`, `controls.column.pad`, `controls.help.pad`, `hint.sound` | As written |
| 115 | D56: the words of the page for teachers, in both languages | As in doc 13. Not published before the author's yes |
| 116 | D56: how teachers find it. A button on About, which changes D5a | The button is there |
| 117 | D56: whether the page says that whiteleg shrimp also eat small animals, which the game never says (D8) | It does not say it |
| 118 | D56: the page's link that opens the farm life at once, by `?explore=tank` | The link is there |
| 119 | D56: the age it gives | From about 12 |
| 80 | D52: the shape of the coast: named places made by hand on a map that grows, not a world drawn by chance (doc 17, question 1) | As doc 17 |
| 81 | T221: the way there: a creek at the bottom of the mangrove, open in the free life only | As built |
| 82 | T220: the one clock also runs in the story's five places once the story is over. The tide shows only on the rocky coast (doc 17, question 4) | It runs |
| 83 | T220: a tide of 2 minutes, with 26 s of low water. A pool joined to nothing holds the shrimp until the sea is back | As built |
| 85 | T223: the tide pools play the lagoon's music and the open sea's ambience until they have their own | They do |
| 87 | T227: what the octopus's arm does when it touches her: she jumps out of the hole with a fright, and it draws back. It never takes hold. In gentle mode it stays in its den | As built |
| 89 | T230: in a cave of the boulders she counts as hidden: the hunting fish does not see her there, and she is at ease. An octopus lives in one of the caves all the same | As built |
| 88 | T226: the gardener fish leaves its lawn for 9 to 13 s, every 22 to 36 s. A bump is a surprise, not a hurt | As built |

### Answered

2026-12-23: the four facts that said more than their sources (`feel`, `withThem`, `howMany`, `wildVirus`), corrected as sent, with the question of the card "Around the farms" (T200, T201). This was item 30.

2026-12-23: the 24 texts of the pieces dropped from the plan, accepted as sent: nineteen notes under discoveries, four cards with their facts and questions, and two lines in play (T165 to T167). Two of the cards then lost "In a 2020 study" and "In a 2013 study", by the author's own rule of 2026-11-28 (D48).

2026-11-15: speech for companions (D13a), the next generation (D11a), the art information (D24), the licence (D27a), the direction of the coast (T24), the new creatures and things (D34), the third taste (T34), the length of wariness (T27), the egret and the snook (T38).

2026-11-16: the pond life's farm, shape and entry (T50 to T52), litter (T53), the Drift (T54), the sting (D46), the hunters (D44), the foods (D45), the "How many" card (T17), the new goals (D36), the pistol shrimp and goby (D14), T35, T36, T40, `pulse` and `gutLine` (T55), thirty cards and those of "Among humans" (D38), the shoal's line (T56), naming each companion once, spoken narration (D47), the French reader (the author).

2026-12-23, danger remembered as a scent (doc 08): yes to building it, and yes to its line, "You remember the danger, and the place." / "Tu te souviens du danger, et de l'endroit." (T207).

2026-12-23, "Another pond": the eleven lines, the words on the title and the page, and the four facts with their cards, accepted as written (73, 74; D51).

2026-12-23, five facts of the coast: `parasite`, `highTide`, `netMarks`, `wildYoung` and `pondOut`, accepted as written, each with its line, card, title and question (D53, T252).

2026-12-23, the farm life: an aim in each place, said and shown; three nights; the narrator's lines; the double page and its opening at the end; the pond more crowded and better animated (D50).

2026-12-22, sound: a generated voice for the narrator, deep, calm and a woman's, with a free tool (D47); music only by human composers under free licences (D26); recordings in the public domain wherever there are good ones; the voice on from the start, with the text always shown.

2026-12-22: the review's ten choices. Yes to the fixes (T160), shorter documents, sound made by code, the title's shrimp and link picture, touch controls, the free life and the pieces dropped from the plan (doc 08, "Next").
