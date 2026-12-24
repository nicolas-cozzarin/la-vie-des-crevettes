# 13. Script

Status: draft 0.1, 2026-11-14. Every line of text the player can read, with its key, in English and French. All **proposed**. The narrator's lines were put in plain words on 2026-12-23 (D59).

Journal fact cards are not here. Their texts and sources stay in doc 07, and they are not to be written or changed without the author.

To build: copy a key and its two texts into `src/locales/en.json` and `fr.json`. The content test checks that both files have the same keys and the same `{placeholders}`, and that no text has an exclamation mark. The Spanish has no column here: it is written from the two others in `src/locales/es.json`, its only home (doc 20).

## Rules for the words

From doc 07 and `CLAUDE.md`. They apply to every line below.

- Short. Plain. Present tense. No exclamation marks.
- Narration: second person. Twelve words at most, in everyday words: someone who has never seen the game understands it at first hearing. No images, no riddles (D59). It says what is happening, or what to do now. It names no key, since keys can be changed: the prompt shows them. No numbers, no opinions. Facts are the narrator's other voice, below (D48).
- A line is true on the screen when it is said. It names nothing that may not be there, such as food where nothing grows.
- The narration never says "shrimp". It does not know it is one.
- French says "tu". The player's shrimp is female, and so are the three companions: "elle", "toute petite", "seule".
- Nothing tells the player what to think or do outside the game. No appeals. "Suffering" may be said where it is true (D48); "cruel", "victim" and "innocent" are not.
- Prompts always show the player's own key through `{key}`.
- Goals are worded as things a shrimp does. French uses the infinitive: "Saluer trois crevettes".

Before release, the author, a French speaker, reads every French line aloud (doc 07).

## Narration

`when` is the event that shows the line. Each line shows once per save unless marked "each time".

There are more lines here than a life has room for, on purpose. Lines are of two weights:

- **Must** lines carry the story or name a mood for the first time. They wait their turn and always show.
- Every other line is dropped if another line showed in the last 20 s. A dropped line gets another chance the next time its event happens.
- **Warnings** are must lines that go ahead of all others: `narr.c1.bird`, `narr.c2.faces`, `narr.c4.hull`, `narr.c5.fish`, `narr.coast.arm` and `narr.cornered`. So are `narr.c4.all` and `narr.c4.some`, and the way to the open sea waits until they have been said. So are `narr.c5.edge` and `narr.c5.spawn`, whose moments are short (T320, T323). A card's fact on the screen is cut short for one, and told again from its start afterwards. Any other line goes as soon as its voice has ended, or once there has been time to read it (T311).

A line that has to wait is left out if its moment has passed when its turn comes, and may be said another time (T310). A card's fact waits 2 s, so that the line of what brought it goes first. `fact.molt` does not wait: `narr.c1.molt` has just told what brings it (T328). While a hunter is there, no card's fact begins.

The must lines, besides the warnings below and those of the farm: `narr.c0.start`, `narr.c0.land`, `narr.c1.arrive`, `narr.c1.senseHint`, `narr.c1.sensed`, `narr.c1.cover`, `narr.c1.birdGone`, `narr.c1.meet`, `narr.c1.greet`, `narr.c1.nacre`, `narr.c1.tight`, `narr.c1.notHere`, `narr.c1.molt`, `narr.c1.soft`, `narr.c1.hard`, `narr.c1.salt`, `narr.c1.closed`, `narr.c2.arrive`, `narr.c2.sand`, `narr.c2.burrowed`, `narr.c2.dusk`, `narr.c2.glow`, `narr.c2.brise`, `narr.c2.ecume`, `narr.c2.turtle`, `narr.c2.door`, `narr.c2.call`, `narr.c2.fishGone`, `narr.c2.alarm`, `narr.c2.herMolt`, `narr.c2.lean`, `narr.c3.start`, `narr.c3.taste`, `narr.c3.many`, `narr.c3.stay`, `narr.c4.sound`, `narr.c4.after`, `narr.c4.alone`, `narr.c5.last`, `narr.c5.carried`, `narr.c5.grown`, `narr.c5.others`, `narr.c5.notYet`, `narr.c5.one`, `narr.frozen`, `narr.favourite`, `narr.tooFast`, `narr.sensedDanger`, and the six `narr.mood.*` lines.

### Chapter 0. Drift

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c0.start` | You have just hatched. The tide carries you. | Tu viens d'éclore. La marée te porte. | Start |
| `narr.c0.yolk` | You do not need to eat yet. | Tu n'as pas encore besoin de manger. | 5 s in |
| `narr.c0.taste` | It is good. | C'est bon. | First mote |
| `narr.c0.change` | Your body has changed shape. | Ton corps a changé de forme. | The larva changes shape |
| `narr.c0.others` | Others are drifting with you. | D'autres dérivent avec toi. | First touch of another larva |
| `narr.c0.brown` | The water turns brown. The coast is near. | L'eau devient brune. La côte est proche. | Entering the haze |
| `narr.c0.land` | You reach the roots, and hold on. | Tu atteins les racines et tu t'accroches. | Landfall |

### Chapter 1. Mangrove

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c1.arrive` | You have grown. You can walk on the mud now. | Tu as grandi. Tu peux marcher sur la vase, maintenant. | Start |
| `narr.c1.full` | You are not hungry any more. | Tu n'as plus faim. | `s1.fill` done |
| `narr.c1.senseHint` | You can smell food, and others, in the water. | Dans l'eau, tu peux sentir la nourriture et les autres. | 5 s after `s1.fill`, with the Sense prompt |
| `narr.c1.sensed` | Each trail leads to something you smell. | Chaque trace mène à quelque chose que tu sens. | 1 s into holding Sense, a trail on the screen |
| `narr.c1.plop` | It was only something falling. | Quelque chose est tombé dans l'eau, c'est tout. | After the first seed pod startle |
| `narr.c1.bird` | A shadow is hunting you. Hide, quickly. | Une ombre te chasse. Cache-toi vite. | A bird is near, the first time, and she is not hidden. A warning |
| `narr.c1.cover` | You are hidden here. | Ici, tu es cachée. | First time hidden |
| `narr.c1.birdGone` | The shadow is gone. You can move again. | L'ombre est partie. Tu peux repartir. | `s1.bird` done |
| `narr.c1.wary` | The danger is gone, but you are still afraid. | Le danger est parti, mais tu as encore peur. | 8 s into the first wary time |
| `narr.c1.meet` | Another one, like you. You can greet her. | Une autre, comme toi. Tu peux la saluer. | First shrimp within 4 BL, no hunter near |
| `narr.c1.greet` | Her antennae touch yours. You know her now. | Ses antennes touchent les tiennes. Tu la connais, maintenant. | `s1.greet` done |
| `narr.c1.nacre` | You have a friend. You call her Nacre. | Tu as une amie. Tu l'appelles Nacre. | Nacre reaches Familiar |
| `narr.c1.tight` | Your shell is too small. Hide to change it. | Ta carapace est trop petite. Cache-toi pour en changer. | Molt signal |
| `narr.c1.notHere` | You are in the open. Find cover to change your shell. | Tu es à découvert. Trouve un abri pour changer de carapace. | 20 s into premolt, in the open. Each time, at most every 40 s |
| `narr.c1.molt` | You slide out of your old shell. | Tu sors de ton ancienne carapace. | During the molt |
| `narr.c1.soft` | Your new shell is still soft. Stay hidden. | Ta nouvelle carapace est encore molle. Reste cachée. | Soft begins |
| `narr.c1.hard` | Your shell is hard again. You have grown. | Ta carapace est dure de nouveau. Tu as grandi. | Hardened |
| `narr.c1.salt` | Now you can leave. Follow the taste of salt. | Tu peux partir, maintenant. Suis le goût du sel. | 10 s after hardened, in the mangrove's story |
| `narr.c1.closed` | Not yet. You still have something to do here. | Pas encore. Il te reste quelque chose à faire ici. | At the way out before the molt, at the edges of the open sea, which nothing shows (T303), and where its water holds her back before the last molt (T324). Each time, at most every 40 s |

### Chapter 2. Lagoon

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c2.arrive` | It is very bright here. You are easy to see. | Il y a beaucoup de lumière ici. On te voit facilement. | Start |
| `narr.c2.sand` | You can dig into the sand, and hide there. | Tu peux creuser dans le sable et t'y cacher. | 8 s in, with the burrow prompt |
| `narr.c2.burrowed` | You are hidden. Only your eyes stick out. | Tu es cachée. Seuls tes yeux dépassent. | First time burrowed |
| `narr.c2.dusk` | Night is coming. The others come out to eat. | La nuit vient. Les autres sortent pour manger. | First dusk |
| `narr.c2.graze` | You eat with the others. | Tu manges avec les autres. | `s2.dusk` done |
| `narr.c2.glow` | The water lights up where you move. | L'eau s'allume là où tu passes. | First glowing plankton |
| `narr.c2.brise` | This one always goes first. You call her Brise. | Celle-ci passe toujours devant. Tu l'appelles Brise. | Brise reaches Familiar |
| `narr.c2.ecume` | This small one never stays still. You call her Écume. | Cette petite ne tient pas en place. Tu l'appelles Écume. | Écume reaches Familiar |
| `narr.c2.turtle` | Something very big passes above. It will not hurt you. | Quelque chose de très grand passe au-dessus. Il ne te fera rien. | The turtle's first shadow |
| `narr.c2.door` | Two different animals live in this hole. | Deux animaux différents vivent dans ce trou. | Finding the pistol shrimp and goby |
| `narr.c2.call` | You are friends. When you call, she comes. | Vous êtes amies. Quand tu l'appelles, elle vient. | `s2.bond` done |
| `narr.c2.alarm` | Nacre has stopped. She has felt danger. | Nacre s'est arrêtée. Elle a senti un danger. | Nacre's first early alarm |
| `narr.c2.faces` | The fish has seen you. Hide, or flip your tail. | Le poisson t'a vue. Cache-toi, ou donne un coup de queue. | The fish's first pause. A warning |
| `narr.c2.fishGone` | The fish is gone. You can move again. | Le poisson est parti. Tu peux repartir. | `s2.fish` done |
| `narr.c2.herMolt` | {name} has just changed her shell. Stay near her. | {name} vient de changer de carapace. Reste près d'elle. | A companion molts with the player within 3 BL |
| `narr.c2.notAlone` | A friend stays near you while your shell is soft. | Une amie reste près de toi tant que ta carapace est molle. | The player's molt with a companion close |
| `narr.c2.lean` | Now you can leave. The current leads to the sea. | Tu peux partir, maintenant. Le courant mène à la mer. | 10 s after `s2.molt` |

### Chapter 3. Channel

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c3.start` | The tide is going out. It carries you to the sea. | La marée descend. Elle te porte vers la mer. | Start |
| `narr.c3.food` | Seaweed drifts past. You can eat it. | Des algues passent dans le courant. Tu peux en manger. | First seaweed |
| `narr.c3.narrows` | The channel gets narrow. The water goes faster. | Le chenal se resserre. L'eau va plus vite. | Entering the narrows |
| `narr.c3.pool` | The water is calm here. You can rest. | L'eau est calme ici. Tu peux te reposer. | `s3.tide` done |
| `narr.c3.bar` | The channel ends here. Beyond it is the sea. | Le chenal finit ici. Après, c'est la mer. | Reaching the bar |
| `narr.c3.taste` | The water tastes wrong here. | L'eau a mauvais goût ici. | In the pond's water. doc 18, "Level 3" |
| `narr.c3.many` | Behind this mesh, there are many others like you. | Derrière ce grillage, il y en a beaucoup d'autres, comme toi. | At the pond's mesh, one of them there |
| `narr.c3.stay` | They cannot get out. | Elles ne peuvent pas sortir. | Leaving the mesh once the tide pulls |

The pond's three lines come from doc 18, "Level 3" (T124), in plainer words since D59.

### Chapter 4. The shadow

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c4.sound` | You hear a noise. It is coming closer. | Tu entends un bruit. Il se rapproche. | Cue |
| `narr.c4.hull` | A boat pulls a net. Swim aside, or hide in the rock. | Un bateau tire un filet. Écarte-toi, ou cache-toi dans la roche. | The hull's shadow comes in, after the cue. A warning |
| `narr.c4.after` | The net has passed. The water is full of dust. | Le filet est passé. L'eau est pleine de poussière. | `s4.net` done |
| `narr.c4.alone` | You cannot see the others any more. Find them. | Tu ne vois plus les autres. Retrouve-les. | 6 s later |
| `narr.c4.all` | You have found the others. They are all here. | Tu as retrouvé les autres. Elles sont toutes là. | `s4.shoal` done, nobody missing |
| `narr.c4.some` | You have found the others. Some are missing. | Tu as retrouvé les autres. Il en manque. | `s4.shoal` done, with someone missing |

### Chapter 5. Open sea

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.c5.edge` | The current carries you out to sea. The others are ahead. | Le courant te porte au large. Les autres sont devant toi. | Entering the blue, full grown, where the current takes hold (T320) |
| `narr.c5.fish` | A fish is after you. Swim to the others. | Un poisson te poursuit. Nage vers les autres. | The hunting fish begins to chase her in the open sea. A warning (T321) |
| `narr.c5.carried` | You got away. The current has carried you on. | Tu t'es échappée. Le courant t'a portée plus loin. | She wakes further along the current, caught in the blue. Each time |
| `narr.c5.last` | One last time, hide to change your shell. | Une dernière fois, cache-toi pour changer de carapace. | Molt signal |
| `narr.c5.grown` | You are an adult now. | Tu es adulte, maintenant. | Hardened |
| `narr.c5.deep` | It is dark and quiet down here. | Tout en bas, il fait sombre et calme. | The deepest point |
| `narr.c5.others` | The others are here to lay their eggs. Stay still with them. | Les autres viennent pondre ici. Reste immobile avec elles. | Entering the gathering |
| `narr.c5.notYet` | Not yet. You are still growing. | Pas encore. Tu grandis encore. | The free life only: keeping still in the gathering before she is full grown. Each time, at most every 40 s (T167) |
| `narr.c5.spawn` | You lay your eggs. They spread in the water. | Tu ponds tes œufs. Ils se répandent dans l'eau. | Spawning |
| `narr.c5.one` | One of the eggs hatches. | L'un des œufs éclôt. | The egg hatches |

The next generation begins with `narr.c0.start` again, and lands with `narr.c0.land`. In its free life `narr.c1.tight` is said at each molt and `narr.c5.grown` at the third. The other lines are said only if no life before has heard them (T163). `narr.c1.salt` is not said there, as no way is closed.

### The farm

The other life has a voice since D50. Every line here is a must line. An aim is said and stays small on the screen until it is done, then comes its fact. `narr.c0.taste` is said again at the first mote, as a must line here (T190).

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.f.start` | You hatched on a farm. This tank is all you know. | Tu es née dans un élevage. Tu ne connais que cette cuve. | The tank opens |
| `narr.f.eat` | You are hungry. Something good drifts in the water. | Tu as faim. Quelque chose de bon flotte dans l'eau. | The aim to eat |
| `narr.f.edge` | How far does this water go? | Jusqu'où va cette eau ? | The aim to find the edge |
| `narr.f.wall` | Hard and smooth. It goes all the way round. | Dur et lisse. Ça fait tout le tour. | The wall is touched |
| `narr.f.drain` | The tank is emptying. The water takes you with it. | La cuve se vide. L'eau t'emporte. | The drain opens |
| `narr.f.cold` | The water is cold. You can hardly move. | L'eau est froide. Tu peux à peine bouger. | The bag |
| `narr.f.warm` | The water warms. You can move again. | L'eau se réchauffe. Tu peux bouger à nouveau. | The bag floats on the pond |
| `narr.f.pond` | So much water. Is there somewhere to hide? | Toute cette eau. Y a-t-il un endroit où se cacher ? | The pond, day 1 |
| `narr.f.liner` | You cannot dig here. This is not sand. | Tu ne peux pas creuser ici. Ce n'est pas du sable. | The legs have scraped the plastic |
| `narr.f.others` | Others, very close. One is right beside you. | D'autres, tout près. L'une est juste à côté de toi. | Night 1 |
| `narr.f.short` | Their antennae are short. Some are broken. | Leurs antennes sont courtes. Certaines sont cassées. | Another has been greeted |
| `narr.f.dark` | You were pale. Here, you have turned dark. | Tu étais pâle. Ici, tu es devenue foncée. | Dawn of day 2 |
| `narr.f.rest` | You want to rest. Is there room? | Tu voudrais te reposer. Y a-t-il de la place ? | Day 2 |
| `narr.f.noRoom` | Another one, and another. You cannot lie still. | Une autre, puis une autre. Tu ne peux pas rester immobile. | Bumped three times while lying still |
| `narr.f.thin` | It is hard to breathe. Find where the water moves. | Tu respires mal. Cherche où l'eau bouge. | Night 2, as the water thins |
| `narr.f.breathe` | Here, you can breathe. | Ici, tu respires. | Beside a paddle wheel |
| `narr.f.tight` | Your shell has become too small. | Ta carapace est devenue trop petite. | The shell is too small |
| `narr.f.soft` | You are soft. They keep bumping into you. | Tu es molle. Elles te heurtent sans arrêt. | The old shell is off |
| `narr.f.gate` | That way, the water tastes of the sea. | Par là, l'eau a le goût de la mer. | The last night |
| `narr.f.wild` | Another, like you. She is outside. | Une autre, comme toi. Elle est dehors. | The wild shoal at the screen |
| `narr.f.pull` | The water pulls. There is nothing to hold on to. | L'eau t'emporte. Rien où t'accrocher. | The gate opens |

### Another pond

The farm's pond lived again, one thing changed after each night (D51). Lines come back from the farm too: `narr.f.wild`, `narr.f.pull` and `fact.lastMinutes`. Accepted by the author on 2026-12-23.

| Key | English | French | When |
|-----|---------|--------|------|
| `narr.p.start` | The same pond. Night is coming. | Le même bassin. La nuit vient. | At dusk, before anything has changed |
| `narr.p.fewer` | So much room. The others are far off. | Toute cette place. Les autres sont loin. | Fewer shrimp. Says the aim |
| `narr.p.still` | You lie still. Nobody bumps into you. | Tu ne bouges plus. Personne ne te heurte. | Six seconds lying still |
| `narr.p.sand` | Something soft, under your legs. | Quelque chose de doux, sous tes pattes. | A floor of sand. Says the aim |
| `narr.p.dug` | Here, you can dig. This is sand. | Ici, tu peux creuser. C'est du sable. | Dug in |
| `narr.p.sheets` | Something hangs in the water. There is shade beneath. | Quelque chose pend dans l'eau. Dessous, il y a de l'ombre. | Sheets to hide under. Says the aim |
| `narr.p.under` | Here, nobody sees you. | Ici, personne ne te voit. | Tucked in under a sheet |
| `narr.p.air` | The water moves, everywhere. | L'eau bouge, partout. | More air, at dusk |
| `narr.p.ate` | It is night, and you can breathe. You eat. | C'est la nuit, et tu respires. Tu manges. | Has eaten, by night |
| `narr.p.last` | You could stay here. | Tu pourrais rester ici. | The last morning, all four changed |
| `narr.p.gate` | The gate is the same. | La vanne est la même. | The last night. Says the aim |

### The coast after the story

In the free life only (doc 17; T229). Each is said once in a line of shrimp. The author accepted them on 2026-12-23.

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.coast.door` | Past these roots, there is another coast. | Derrière ces racines, il y a une autre côte. | In the free life, near the creek at the bottom of the mangrove |
| `narr.coast.pools` | This is rock. The sea covers it, then leaves it dry. | De la roche. La mer la couvre, puis la laisse à sec. | Arriving in the tide pools |
| `narr.coast.ebb` | The water is leaving. Go down with it. | L'eau s'en va. Descends avec elle. | The first time the tide goes out |
| `narr.coast.alone` | This pool is cut off. Wait for the sea to come back. | Ce bassin est coupé de la mer. Attends qu'elle revienne. | Low tide, in a pool joined to nothing |
| `narr.coast.passing` | Your kind lives over mud. Here, you are passing through. | Les tiennes vivent sur la vase. Ici, tu es de passage. | 75 s in the tide pools. SEALIFEBASE |
| `narr.coast.cove` | Sand again. The waves pull at it. | Du sable, de nouveau. Les vagues le tirent. | Arriving in the cove |
| `narr.coast.reef` | There is an animal in every hole here. | Ici, il y a un animal dans chaque trou. | Arriving on the reef |
| `narr.coast.arm` | An arm is reaching in to find you. Leave this hole. | Un bras entre pour te trouver. Quitte ce trou. | The first time an octopus's arm comes into her shelter |
| `narr.coast.boulders` | Under these rocks, it is dark even by day. | Sous ces rochers, il fait sombre même le jour. | Arriving among the boulders |
| `narr.coast.edge` | Cold water, coming up from far below. | De l'eau froide, montée de très bas. | Arriving at the blue edge |

### Any chapter

| Key | English | Français | When |
|-----|---------|----------|------|
| `narr.mood.calm` | There is no danger. You are calm. | Il n'y a pas de danger. Tu es calme. | First calm that lasts 10 s |
| `narr.mood.hungry` | You are hungry. Look for something to eat. | Tu as faim. Cherche quelque chose à manger. | First hungry, where something can be eaten |
| `narr.mood.content` | Your body relaxes. You feel good. | Ton corps se détend. Tu te sens bien. | First content, after `narr.c0.taste` has shown |
| `narr.mood.curious` | This is something new. You are curious. | Voilà quelque chose de nouveau. Tu es curieuse. | First curious |
| `narr.mood.social` | You are not alone. It makes you feel good. | Tu n'es pas seule. Ça te fait du bien. | First social |
| `narr.mood.afraid` | You are afraid. Your whole body is tense. | Tu as peur. Tout ton corps se crispe. | First afraid |
| `narr.veryHungry` | You are very hungry. Find something to eat. | Tu as très faim. Trouve quelque chose à manger. | Hunger at 0.9, where something can be eaten and no hunter is near. At most every 90 s |
| `narr.tired` | Your tail is tired. Wait a little. | Ta queue est fatiguée. Attends un peu. | First time tired |
| `narr.groom` | You clean your antennae with your legs. | Tu nettoies tes antennes avec tes pattes. | First grooming |
| `narr.frozen` | You stay still. You are harder to see. | Tu ne bouges plus. On te voit moins bien. | First time still and afraid while a hunter is near |
| `narr.favourite` | This is your favourite food. | C'est ce que tu préfères manger. | First taste of the player's favourite food |
| `narr.current` | The current pushes you. | Le courant te pousse. | First current |
| `narr.rain` | It is raining on the water above you. | Il pleut sur l'eau, au-dessus de toi. | First rain |
| `narr.tooFast` | You moved too fast. She is afraid of you. | Tu es allée trop vite. Elle a peur de toi. | First time the player startles a stranger |
| `narr.sensedDanger` | The purple trail leads to a place where you were in danger. | La trace violette mène là où tu as été en danger. | First violet ribbon seen with Sense, once the danger has gone. A must line (T207) |
| `narr.hermit` | It has gone inside its shell. | Il est rentré dans sa coquille. | First time a hermit crab pulls in. New |
| `narr.fewer` | There are fewer of you than before. | Vous êtes moins nombreuses qu'avant. | The first time the regrouped shoal is smaller (D42, T56) |
| `narr.cornered` | You got away. You are hidden, and not hurt. | Tu t'es échappée. Tu es cachée, et tu n'as rien. | Waking after being cornered. Each time |

`narr.c1.plop`, `narr.current`, `narr.rain` and `narr.hermit` are not built: the game does not say them yet.

`narr.cornered` is the one line that must always show. It tells the player that nothing was lost.

## Labels on the picture

Shown beside what they name while the narrator explains it (doc 12, "What shows over play"; T326). Not spoken.

| Key | English | Français | When |
|-----|---------|----------|------|
| `label.molt.old` | The old shell | L'ancienne carapace | The first molt, from `narr.c1.molt` until `fact.molt` is over |
| `label.molt.new` | The new one, still soft | La nouvelle, encore molle | The first molt, from the second sentence of `fact.molt` |

## Prompts

Shown the first three times an action is possible, and each time while an aim asks for it (T301). `{how}` is `how.hold` or `how.press`, as the settings say for Hide and Sense (T307).

| Key | English | Français |
|-----|---------|----------|
| `hint.sound` | For the sound, click once or press a key. | Pour le son, clique une fois ou appuie sur une touche. |
| `prompt.graze` | Hold {key} to eat | Maintiens {key} pour manger |
| `prompt.taste` | {key} to taste | {key} pour goûter |
| `prompt.sense` | {how} {key} to smell the water | {how} {key} pour sentir l'eau |
| `prompt.hide` | {how} {key} to hide | {how} {key} pour te cacher |
| `prompt.burrow` | {how} {key} to dig into the sand | {how} {key} pour t'enfouir dans le sable |
| `prompt.greet` | {key} to greet this shrimp | {key} pour saluer cette crevette |
| `prompt.call` | Hold {key} to call the shrimp you know | Maintiens {key} pour appeler celles que tu connais |
| `prompt.examine` | {key} to feel it | {key} pour toucher |
| `prompt.rest` | {key} to rest until dusk | {key} pour te reposer jusqu'au soir |
| `prompt.journal` | {key} for the carnet | {key} pour le carnet |

## Lessons

One button at a time, the first time it is of use, with its key drawn beside the words (D58, T306; doc 03, "Lessons"). `lesson.or` stands between two keys that do the same.

| Key | English | Français |
|-----|---------|----------|
| `how.hold` | Hold | Maintiens |
| `how.press` | Press | Appuie |
| `lesson.or` | or | ou |
| `lesson.steer` | Swim up and down | Nage vers le haut ou vers le bas |
| `lesson.grains` | Touch the green grains to eat them | Touche les grains verts pour les manger |
| `lesson.move` | Walk and swim | Marche et nage |
| `lesson.eat` | {how} to eat | {how} pour manger |
| `lesson.sense` | {how} to smell the water | {how} pour sentir l'eau |
| `lesson.hide` | {how} to hide | {how} pour te cacher |
| `lesson.burrow` | {how} to dig into the sand | {how} pour t'enfouir dans le sable |
| `lesson.greet` | {how} to greet this shrimp | {how} pour saluer cette crevette |
| `lesson.dart` | {how} to dart away from danger | {how} pour filer loin du danger |
| `lesson.journal` | {how} to open your carnet: all you have found | {how} pour ouvrir ton carnet : tout ce que tu as trouvé |
| `lesson.pause` | {how} for the menu and all the commands | {how} pour le menu et toutes les commandes |

## The commands, in the pause menu

Each with its keys, or its buttons, drawn beside it (T308). The heading is `pause.controls`.

| Key | English | Français |
|-----|---------|----------|
| `command.move` | Move | Te déplacer |
| `command.move.note` | Walk on the bottom. Keep going to swim. | Marche sur le fond. Continue pour nager. |
| `command.eat` | Eat | Manger |
| `command.eat.note` | {how}, with food in front of you. | {how}, devant de la nourriture. |
| `command.sense` | Smell the water | Sentir l'eau |
| `command.sense.note` | {how}. Trails lead to food, other shrimp, danger, and the way to go. | {how}. Des traînées mènent à la nourriture, aux autres crevettes, au danger, et là où aller. |
| `command.hide` | Hide | Te cacher |
| `command.hide.note` | {how}, beside roots, plants or rocks, or on sand. Also to change your shell. | {how}, près de racines, de plantes ou de rochers, ou sur le sable. Aussi pour changer de carapace. |
| `command.dart` | Dart away | Filer |
| `command.dart.note` | {how}. A flick of the tail throws you backward. | {how}. Un coup de queue te projette en arrière. |
| `command.greet` | Greet | Saluer |
| `command.greet.note` | {how}, close to another shrimp. Hold to call the ones you know. | {how}, tout près d'une autre crevette. Maintiens pour appeler celles que tu connais. |
| `command.journal` | Carnet | Carnet |
| `command.journal.note` | {how}. All you have found and learned. | {how}. Tout ce que tu as trouvé et appris. |
| `command.pause` | Menu | Menu |
| `command.pause.note` | {how}. This page. | {how}. Cette page. |

## Small lines

| Key | English | Français | When |
|-----|---------|----------|------|
| `line.discovery` | New in the carnet: {name} | Nouveau dans le carnet : {name} | A discovery |
| `line.card` | A new page: {name} | Une nouvelle page : {name} | A fact card unlocks |
| `line.firstCard` | A new page in the carnet: {name}. | Une nouvelle page dans le carnet : {name}. | The first card ever found (T167) |
| `line.progress` | {name} {value}/{target} | {name} {value}/{target} | A challenge moves |
| `line.done` | Done: {name} | Fait : {name} | A challenge is completed |
| `line.achievement` | {name} | {name} | An achievement, with its stamp |
| `line.pinned` | Pinned: {name} | Épinglé : {name} | Pinning |

## The aims of the farm

Shown small at the top left while an aim holds, and never spoken (D50, T190). Worded like the goals: a thing a shrimp does.

| Key | English | Français |
|-----|---------|----------|
| `line.aim.eat` | Find food | Trouver à manger |
| `line.aim.edge` | Find the edge | Trouver le bord |
| `line.aim.warm` | Wait for the warmth | Attendre la chaleur |
| `line.aim.hide` | Find a place to hide | Trouver où se cacher |
| `line.aim.greet` | Greet another shrimp | Saluer une autre crevette |
| `line.aim.rest` | Find room to rest | Trouver la place de se reposer |
| `line.aim.dig` | Dig into the sand | S'enfouir dans le sable |
| `line.aim.breathe` | Find water you can breathe | Trouver une eau où respirer |
| `line.aim.molt` | Find room to change shell | Trouver la place de muer |
| `line.aim.gate` | Go to the gate | Aller à la vanne |
| `line.aim.hold` | Hold against the water | Résister au courant |

## The aims of the wild life

Shown small at the top left during the story, one at a time, and never spoken (D57, T300). None in the free life. Doc 12, "The aim", says when each comes. `line.aim.greet`, above, is used here too.

| Key | English | Français | When |
|-----|---------|----------|------|
| `line.aim.brown` | Follow the tide to the brown water | Suivre la marée jusqu'à l'eau brune | Drift: from the start |
| `line.aim.roots` | Reach the roots | Atteindre les racines | Drift: in the brown water, until landfall |
| `line.aim.fill` | Eat your fill | Manger à sa faim | Mangrove: arriving |
| `line.aim.sense` | Sense the water | Sentir l'eau | Mangrove: full |
| `line.aim.deeper` | Go further in, to the clearing | S'avancer jusqu'à la clairière | Mangrove: Sense used, until the bird comes |
| `line.aim.shadow` | Hide from the shadow | Se cacher de l'ombre | While the bird is there |
| `line.aim.look` | Look around while you grow | Explorer le temps de grandir | While there is only to wait, before a molt |
| `line.aim.shell` | Hide under cover to change shell | Se cacher sous un abri pour muer | From the molt's signal |
| `line.aim.soft` | Stay hidden until you are firm | Rester à l'abri le temps de durcir | Soft after the molt |
| `line.aim.salt` | Follow the taste of salt | Suivre le goût du sel | Mangrove: after the molt |
| `line.aim.sand` | Dig into the sand until dusk | S'enfouir dans le sable jusqu'au soir | Lagoon: by day |
| `line.aim.dusk` | Eat with the others | Manger avec les autres | Lagoon: at dusk |
| `line.aim.bond` | Spend time with another shrimp | Passer du temps avec une autre crevette | Lagoon: at night, until one is a companion |
| `line.aim.dawn` | Look around until dawn | Explorer jusqu'à l'aube | Lagoon: at night, once one is |
| `line.aim.fish` | Hide from the fish | Se cacher du poisson | While the hunting fish is there |
| `line.aim.sea` | Go toward the sea | Aller vers le large | When the way on is all that is left |
| `line.aim.tide` | Follow the tide with the others | Suivre la marée avec les autres | Channel: arriving, until the fish has gone twice |
| `line.aim.net` | Swim aside, or hide in the rock | S'écarter, ou se cacher dans la roche | The shadow: from the hull until the net has passed |
| `line.aim.others` | Find the others again | Retrouver les autres | The shadow: after the net |
| `line.aim.blue` | Swim down into the blue | Descendre dans le bleu | Open sea: full grown |
| `line.aim.join` | Join the others | Rejoindre les autres | Open sea: in the blue |
| `line.aim.still` | Stay still among them | Rester immobile parmi elles | Open sea: among them, until the spawning |

## Captions

With "Captions for sounds" on.

| Key | English | Français |
|-----|---------|----------|
| `caption.shadow` | [a shadow passes] | [une ombre passe] |
| `caption.step` | [something steps into the water] | [quelque chose entre dans l'eau] |
| `caption.strike` | [a splash, close] | [une éclaboussure, tout près] |
| `caption.rush` | [something fast goes by] | [quelque chose passe très vite] |
| `caption.relief` | [the water settles] | [l'eau se calme] |
| `caption.alarm` | [{name} is alarmed] | [{name} est inquiète] |
| `caption.plop` | [something falls into the water] | [quelque chose tombe dans l'eau] |
| `caption.rain` | [rain on the surface] | [la pluie sur la surface] |
| `caption.crackle` | [a fine crackling, all around] | [un fin crépitement, partout] |
| `caption.engineFar` | [an engine, far off] | [un moteur, au loin] |
| `caption.engineNear` | [the engine, overhead] | [le moteur, juste au-dessus] |
| `caption.longSound` | [a long call, very far away] | [un long appel, très loin] |

## Mood words

With "Name feelings on screen" on.

| Key | English | Français |
|-----|---------|----------|
| `mood.calm` | Calm | Calme |
| `mood.hungry` | Hungry | Affamée |
| `mood.content` | Content | Bien |
| `mood.curious` | Curious | Curieuse |
| `mood.social` | In company | En compagnie |
| `mood.afraid` | Afraid | Effrayée |

## Names

### Places

| Key | English | Français |
|-----|---------|----------|
| `name.place.drift` | The drift | La dérive |
| `name.place.mangrove` | The mangrove | La mangrove |
| `name.place.hollow` | The hollow | Le creux |
| `name.place.lagoon` | The lagoon | La lagune |
| `name.place.seagrass` | The seagrass | L'herbier |
| `name.place.channel` | The channel | Le chenal |
| `name.place.wall` | The wall | Le mur |
| `name.place.shadow` | The shadow | L'ombre |
| `name.place.openSea` | The open sea | Le large |
| `name.place.deep` | The deep | Le fond |
| `name.place.tidePools` | The tide pools | Les bassins de marée |
| `name.place.tank` | The tank | La cuve |
| `name.place.bag` | The bag | Le sac |
| `name.place.pond` | The pond | Le bassin |
| `name.place.gate` | The gate | La vanne |
| `name.place.cove` | The cove | L'anse |
| `name.place.reef` | The reef | Le récif |
| `name.place.boulders` | The boulders | Les rochers |
| `name.place.blueEdge` | The blue edge | Le bord du bleu |

A place name shows alone for 3 s, in Fraunces 56 px, when the player first enters it.

### Foods

| Key | English | Français |
|-----|---------|----------|
| `name.food.microalgae` | Microalgae | Microalgues |
| `name.food.algaeFilm` | Algae film | Voile d'algues |
| `name.food.mangroveLeaf` | Fallen leaf | Feuille tombée |
| `name.food.seagrassFuzz` | Seagrass fuzz | Duvet d'herbier |
| `name.food.sandFilm` | Golden film | Voile doré |
| `name.food.seaweed` | Drifting seaweed | Algue dérivante |
| `name.food.seaLettuce` | Sea lettuce | Laitue de mer |
| `name.food.turf` | Turf | Gazon d'algues |

### Creatures and things

| Key | English | Français |
|-----|---------|----------|
| `name.creature.shrimp` | Another one, like you | Une autre, comme toi |
| `name.creature.fiddlerCrab` | Fiddler crab | Crabe violoniste |
| `name.creature.snail` | Snail | Escargot |
| `name.creature.smallFish` | Small fish | Petits poissons |
| `name.creature.bird` | The shadow with legs | L'ombre à pattes |
| `name.creature.turtle` | Green turtle | Tortue verte |
| `name.creature.pistolAndGoby` | Pistol shrimp and goby | Crevette-pistolet et gobie |
| `name.creature.huntingFish` | The long fish | Le long poisson |
| `name.thing.seedPod` | Mangrove seedling | Plantule de palétuvier |
| `name.thing.sunkenBranch` | Sunken branch | Branche engloutie |
| `name.thing.glowingPlankton` | Glowing plankton | Plancton lumineux |
| `name.thing.crackle` | The crackle | Le crépitement |
| `name.thing.eggs` | The next ones | Les suivantes |
| `name.creature.hermitCrab` | Hermit crab | Bernard-l'ermite |
| `name.creature.barnacles` | Barnacles | Balanes |
| `name.creature.anemone` | Sea anemone | Anémone de mer |
| `name.thing.crabPellets` | Mud balls | Boulettes de vase |
| `name.thing.breathingRoots` | Breathing roots | Racines qui respirent |
| `name.drift.copepod` | Glass hopper | Sauteur de verre |
| `name.drift.bell` | Drifting bell | Cloche à la dérive |
| `name.thing.sandVolcano` | Sand mound | Petit volcan de sable |
| `name.thing.shedShell` | A shed shell | Une mue |
| `name.thing.longSound` | A long call | Un long appel |
| `name.creature.seaStar` | Sea star | Étoile de mer |
| `name.creature.urchin` | Sea urchin | Oursin |
| `name.creature.chiton` | Chiton | Chiton |
| `name.thing.den` | A den | Une tanière |
| `name.thing.blowhole` | The blowhole | Le trou souffleur |
| `name.creature.sandCrab` | Sand crab | Crabe de sable |
| `name.thing.turtleHollow` | Where the turtle sleeps | Là où dort la tortue |
| `name.creature.gardener` | The gardener fish | Le poisson jardinier |
| `name.creature.longSpines` | Long-spined urchin | Oursin à longs piquants |
| `name.creature.lobster` | Spiny lobster | Langouste |
| `name.creature.arm` | The arm | Le bras |
| `name.creature.seaCucumber` | Sea cucumber | Concombre de mer |
| `name.creature.parrotfish` | The fish in its bubble | Le poisson dans sa bulle |

The bird and the fish are named as the shrimp knows them. The last nine belong to the new things in doc 11. The sea star was added to the lagoon later (doc 11); its name is proposed, for the author to confirm (T90).

### Notes

One line under the name of a discovery, in the carnet, once it is found, with its source under it (T165). The author accepted them on 2026-12-23. A note is a fact: it is not changed without the author, and its sources are in doc 07, "Sources". The snail, the lagoon, the open sea, the deep, the hollow, the wall, the channel, the shadow, the other shrimp, the foods and the farm's places have none, by choice.

| Key | English | Français |
|-----|---------|----------|
| `note.drift.copepod` | A copepod, a crustacean like you. Startled, it can jump at half a metre a second. | Un copépode, un crustacé comme toi. Surpris, il peut bondir à un demi-mètre par seconde. |
| `note.drift.bell` | A small jellyfish. It has no brain and no heart, yet it senses light. | Une petite méduse. Elle n'a ni cerveau ni cœur, et pourtant elle sent la lumière. |
| `note.creature.fiddlerCrab` | The male waves his large claw to court the females. | Le mâle agite sa grande pince pour séduire les femelles. |
| `note.creature.smallFish` | Sensors along their sides let them feel their neighbours move, and stay together. | Des capteurs le long de leurs flancs leur font sentir les mouvements des voisins, et rester ensemble. |
| `note.creature.bird` | A snowy egret: black legs, bright yellow feet. It lives among mangroves and mudflats. | Une aigrette neigeuse : pattes noires, doigts jaune vif. Elle vit dans les mangroves et les vasières. |
| `note.creature.hermitCrab` | Its belly is soft. An empty snail shell protects it, and it trades shells for a better fit. | Son ventre est mou. Une coquille d'escargot vide le protège, et il en change pour une mieux ajustée. |
| `note.creature.barnacles` | Relatives of shrimp, cemented in place. They comb the water with feathery limbs. | Des parentes des crevettes, cimentées sur place. Elles peignent l'eau avec des membres en plumes. |
| `note.creature.anemone` | An animal, not a flower. Corals and jellyfish are its relatives. | Un animal, pas une fleur. Les coraux et les méduses sont ses parents. |
| `note.creature.turtle` | Adult green turtles graze on seagrass. | Adultes, les tortues vertes broutent les herbiers. |
| `note.creature.pistolAndGoby` | They share a burrow. The shrimp digs. The fish, which sees better, keeps watch. | Ils partagent un terrier. La crevette creuse. Le poisson, qui voit mieux, monte la garde. |
| `note.creature.huntingFish` | The dark line along its side is a sense: it feels the water move. | La ligne sombre sur son flanc est un sens : elle sent l'eau bouger. |
| `note.creature.seaStar` | It has no blood. Seawater runs through its body, and it walks on tiny tube feet. | Elle n'a pas de sang. L'eau de mer circule dans son corps, et elle marche sur de minuscules pieds. |
| `note.place.drift` | Plankton means drifter. Young fish drift too, until they can swim against the current. | Plancton veut dire « errant ». Les jeunes poissons dérivent aussi, jusqu'à pouvoir nager contre le courant. |
| `note.place.mangrove` | Many young sea animals find shelter among mangrove roots. | Beaucoup de jeunes animaux marins s'abritent entre les racines des palétuviers. |
| `note.place.seagrass` | Seagrass is a flowering plant, not a seaweed. Its meadows shelter the young too. | L'herbier est fait de plantes à fleurs, pas d'algues. Il abrite aussi des jeunes. |
| `note.thing.seedPod` | It sprouts on the tree, falls, floats for days, then sinks and takes root. | Elle germe sur l'arbre, tombe, flotte des jours, puis coule et prend racine. |
| `note.thing.breathingRoots` | These roots stand up out of the mud to take in air for the roots below. | Ces racines sortent de la vase et prennent de l'air pour celles du dessous. |
| `note.thing.glowingPlankton` | Some plankton light up when the water around them moves. | Certains planctons s'allument quand l'eau bouge autour d'eux. |
| `note.thing.crackle` | The crackling of warm, shallow seas comes from snapping shrimp. | Le crépitement des mers chaudes et peu profondes vient des crevettes-pistolets. |
| `note.place.tidePools` | When the sea is out, the water of a pool warms and its oxygen runs low. | Quand la mer s'est retirée, l'eau d'un bassin se réchauffe et l'oxygène y baisse. |
| `note.creature.urchin` | Urchins of this family wear holes in the rock, and shelter in them. | Les oursins de cette famille creusent des trous dans la roche, et s'y abritent. |
| `note.creature.chiton` | A mollusc that grazes the rocks between the tides. This one lives only on the Pacific coast of Mexico. | Un mollusque qui broute les rochers entre deux marées. Celui-ci ne vit que sur la côte pacifique du Mexique. |
| `note.thing.den` | An octopus lives here. Its suckers taste what they touch. | Une pieuvre vit ici. Ses ventouses goûtent ce qu'elles touchent. |
| `note.creature.sandCrab` | It digs in tail first where the waves run up, and sifts the water with feathery antennae. | Il s'enfonce à reculons là où montent les vagues, et filtre l'eau avec ses antennes en plumes. |
| `note.thing.turtleHollow` | Young green turtles rest on the bottom, mostly at night. | Les jeunes tortues vertes se reposent au fond, surtout la nuit. |
| `note.creature.gardener` | It tends a garden of algae on the rock, and chases other fish out of it. | Il entretient un jardin d'algues sur la roche, et en chasse les autres poissons. |
| `note.creature.longSpines` | Small crustaceans and fish shelter among its spines. The longer the spines, the more of them. | De petits crustacés et des poissons s'abritent entre ses piquants. Plus ils sont longs, plus il y a de monde. |
| `note.creature.lobster` | A relative of shrimp. It rasps with the base of its antennae, mostly when a predator comes. | Une parente des crevettes. Elle crisse avec la base de ses antennes, surtout quand un prédateur approche. |
| `note.creature.seaCucumber` | Sand goes in one end and out the other, and is stirred and aired on the way. | Le sable entre d'un côté et ressort de l'autre, remué et aéré au passage. |
| `note.creature.parrotfish` | A parrotfish. At night it sleeps in its own mucus, and far fewer parasites reach it. | Un poisson-perroquet. La nuit, il dort dans son propre mucus, et bien moins de parasites l'atteignent. |
| `note.place.blueEdge` | Deep, cold water rises here. It carries what algae need to grow. | De l'eau froide et profonde remonte ici. Elle porte ce qu'il faut aux algues pour pousser. |

### Companions

| Key | English | Français |
|-----|---------|----------|
| `companion.brise.look` | Her left antenna is shorter than the right. | Son antenne gauche est plus courte que la droite. |
| `companion.brise.way` | First out, last under cover. | Première sortie, dernière à l'abri. |
| `companion.brise.more` | She goes in straight lines and does not look back. | Elle va tout droit et ne se retourne pas. |
| `companion.nacre.look` | Her tail fan is almost white. | Son éventail est presque blanc. |
| `companion.nacre.way` | She stops often and listens with her whole body. | Elle s'arrête souvent et écoute de tout son corps. |
| `companion.nacre.more` | She knows before anyone that something is coming. | Elle sait avant tout le monde que quelque chose approche. |
| `companion.ecume.look` | Smaller than the others, and quicker. | Plus petite que les autres, et plus vive. |
| `companion.ecume.way` | She wanders off. She comes back. | Elle s'éloigne. Elle revient. |
| `companion.ecume.more` | Nothing new stays unknown to her for long. | Rien de nouveau ne lui reste longtemps inconnu. |
| `companion.brise.name` | Brise | Brise |
| `companion.nacre.name` | Nacre | Nacre |
| `companion.ecume.name` | Écume | Écume |
| `companion.met` | Met: {place} | Rencontrée : {place} |
| `companion.favourite` | Likes best: {food} | Préfère : {food} |
| `companion.memory.fled` | You fled {threat} together. | Vous avez fui {threat} ensemble. |
| `companion.memory.yourMolt` | She stayed while you were soft. | Elle est restée quand tu étais molle. |
| `companion.memory.herMolt` | You stayed while she was soft. | Tu es restée quand elle était molle. |
| `companion.memory.threat.bird` | the shadow with legs | l'ombre à pattes |
| `bond.stranger` | Stranger | Inconnue |
| `bond.familiar` | Familiar | Familière |
| `bond.companion` | Companion | Compagne |
| `bond.close` | Close | Proche |

In `companion.memory.fled`, `{threat}` takes the creature's name with a lower-case article: "the shadow with legs", "l'ombre à pattes". Keep a second key per creature for that form if the article cannot be made by code: `companion.memory.threat.<kind>`, one per threat as it is built.

## Challenges

`challenge.<id>.name` and `challenge.<id>.what`.

| Id | Name | What | Nom | Quoi |
|----|------|------|-----|------|
| `c0.motes` | Fifteen motes | Eat 15 green motes | Quinze grains | Manger 15 grains verts |
| `c0.larva` | Not the only one | Touch another larva | Pas la seule | Toucher une autre larve |
| `c0.tide` | With the tide | Reach the coast without swimming against the water | Avec la marée | Gagner la côte sans nager contre l'eau |
| `c1.tastes` | Three tastes | Try every food of the mangrove | Trois goûts | Goûter à tout ce qui se mange dans la mangrove |
| `c1.branch` | The sunken branch | Find it, at the far side | La branche engloutie | La trouver, tout au fond |
| `c1.crab` | The waving claw | Watch a fiddler crab wave | La pince qui salue | Regarder un crabe violoniste agiter sa pince |
| `c1.clean` | Out of the shadow | Let the shadow with legs leave without striking | Hors de l'ombre | Laisser repartir l'ombre à pattes sans qu'elle frappe |
| `c1.greet3` | Three greetings | Greet three different shrimp | Trois saluts | Saluer trois crevettes différentes |
| `c1.together` | Side by side | Hide beside another shrimp | Côte à côte | Se cacher à côté d'une autre crevette |
| `c1.gentle` | Slowly | Walk up to a hermit crab without sending it into its shell | Tout doucement | Approcher un bernard-l'ermite sans qu'il rentre dans sa coquille |
| `c1.foot` | On foot | Find five patches of food by walking onto them | À pied | Trouver cinq coins de nourriture en marchant dessus |
| `c1.notAgain` | Not again | Once stung, keep away from that anemone until leaving the place | Pas deux fois | Une fois piquée, rester loin de cette anémone jusqu'à quitter l'endroit |
| `c2.neighbours` | Two at one door | Find the pistol shrimp and its goby | Deux à la même porte | Trouver la crevette-pistolet et son gobie |
| `c2.glow` | Lit water | Graze under the glowing plankton | L'eau allumée | Brouter sous le plancton lumineux |
| `c2.turtle` | In the turtle's wake | Follow the turtle for a while | Dans le sillage de la tortue | Suivre la tortue un moment |
| `c2.favourites` | What they like | Learn each companion's favourite food | Ce qu'elles aiment | Découvrir la nourriture préférée de chaque compagne |
| `c2.molt` | Staying | Stay with a companion through her molt | Rester | Rester près d'une compagne pendant sa mue |
| `c2.sidestep` | Sidestep | Let a charge go past with a tail flip | Le pas de côté | Laisser passer une charge d'un coup de queue |
| `c2.shell` | An empty shape | Find a shed shell | Une forme vide | Trouver une mue |
| `c2.daySleep` | A day's sleep | Sleep dug into the sand from morning to dusk | Une journée de sommeil | Dormir enfouie dans le sable du matin au crépuscule |
| `c2.breath` | Out of breath | Leave water short of oxygen three times | À bout de souffle | Quitter trois fois une eau qui manque d'oxygène |
| `c3.uncornered` | Clean run | Reach the sea without being cornered | Sans accroc | Atteindre la mer sans être acculée |
| `c3.together` | All four | Keep all three companions close for a minute | Toutes les quatre | Garder les trois compagnes tout près pendant une minute |
| `c3.seaweed` | On the move | Eat drifting seaweed without stopping | Sans s'arrêter | Manger des algues dérivantes sans s'arrêter |
| `c4.edge` | By the edge | Leave the grid by its side | Par le bord | Quitter la grille par le côté |
| `c4.crevice` | In the rock | Wait in a crevice until it has passed | Dans la roche | Attendre dans une fente qu'elle soit passée |
| `c5.deep` | The deepest point | Find it | Le point le plus profond | Le trouver |
| `c5.rest` | Touching | Rest against a close companion | Tout contre | Se reposer contre une compagne proche |

The word "shrimp" appears here. That is allowed: this is the journal speaking, not the narration.

## Achievements

`ach.<id>.name` and `ach.<id>.how`.

| Id | Name | How | Nom | Comment |
|----|------|-----|-----|---------|
| `landfall` | Landfall | Reach the mangrove | Toucher terre | Atteindre la mangrove |
| `newShell` | New shell | Molt for the first time | Nouvelle carapace | Muer pour la première fois |
| `fullGrown` | Full grown | Molt for the third time | Adulte | Muer pour la troisième fois |
| `antenna` | Antenna to antenna | Greet another shrimp | Antenne contre antenne | Saluer une autre crevette |
| `familiar` | Familiar faces | Become familiar with all three companions | Têtes connues | Devenir familière des trois compagnes |
| `shoal` | Shoal | Become close to all three companions | Le banc | Devenir proche des trois compagnes |
| `everyTaste` | Every taste | Taste all six foods | Tous les goûts | Goûter aux six nourritures |
| `nose` | Nose for it | Follow a scent to food ten times | Du flair | Suivre dix fois une odeur jusqu'à la nourriture |
| `quickTail` | Quick tail | Fifty tail flips | Queue vive | Cinquante coups de queue |
| `unseen` | Unseen | Finish a chapter without one chase beginning | Ni vue ni connue | Finir un chapitre sans qu'une poursuite commence |
| `neverCornered` | Never cornered | Reach the open sea without once being cornered | Jamais acculée | Atteindre le large sans jamais être acculée |
| `underGrid` | Under the grid | Come through the shadow | Sous la grille | Traverser l'ombre |
| `nightGrazer` | Night grazer | Eat at night ten times | Brouteuse de nuit | Manger dix fois la nuit |
| `neighbour` | Good neighbour | Find the pistol shrimp and its goby | Bonne voisine | Trouver la crevette-pistolet et son gobie |
| `slowCompany` | Slow company | Follow the turtle | Lente compagnie | Suivre la tortue |
| `openWater` | Open water | Reach the open sea | Pleine eau | Atteindre le large |
| `nextOnes` | The next ones | Spawn | Les suivantes | Pondre |
| `secondTide` | Second tide | Begin a second life | Deuxième marée | Commencer une deuxième vie |
| `fifthTide` | Fifth tide | Begin a fifth life | Cinquième marée | Commencer une cinquième vie |
| `fullCarnet` | Full carnet | Find every discovery | Carnet plein | Trouver toutes les découvertes |
| `allOfIt` | All of it | Complete every challenge | Tout | Réussir tous les défis |
| `fieldNotes` | Field notes | Do or see everything on What shrimp do | Notes de terrain | Faire ou voir tout ce que liste Ce que font les crevettes |
| `cleanAntennae` | Clean antennae | Groom ten times | Antennes propres | Se nettoyer les antennes dix fois |
| `stoneStill` | Stone still | Stay in the open without moving until a hunter leaves | Comme une pierre | Rester à découvert sans bouger jusqu'au départ d'un chasseur |
| `gentle` | Gentle | Walk up to a hermit crab | En douceur | Approcher un bernard-l'ermite |

## The journal

| Key | English | Français |
|-----|---------|----------|
| `journal.title` | The carnet | Le carnet |
| `journal.tab.discoveries` | Discoveries | Découvertes |
| `journal.tab.coast` | The coast | La côte |
| `journal.tab.companions` | Companions | Compagnes |
| `journal.tab.body` | Your body | Ton corps |
| `journal.tab.do` | What shrimp do | Ce que font les crevettes |
| `journal.tab.feel` | What shrimp feel | Ce que ressentent les crevettes |
| `journal.tab.wild` | A wild life | Une vie sauvage |
| `journal.tab.humans` | Among humans | Parmi les humains |
| `journal.tab.lives` | Two lives | Deux vies |
| `journal.tab.challenges` | Challenges | Défis |
| `journal.tab.achievements` | Achievements | Succès |
| `journal.group.foods` | Foods | Nourritures |
| `journal.group.places` | Places | Lieux |
| `journal.group.creatures` | Creatures | Animaux |
| `journal.group.things` | Things | Choses |
| `journal.count` | {found} / {total} | {found} / {total} |
| `journal.where` | Found: {place} | Trouvé : {place} |
| `journal.source` | Source: {source} | Source : {source} |
| `journal.notYet` | Not found yet | Pas encore trouvé |
| `journal.noCompanion` | No one yet | Personne encore |
| `journal.remaining` | {n} more to find | Encore {n} à trouver |
| `journal.best` | Best so far: {value}/{target} | Meilleur essai : {value}/{target} |
| `journal.later` | Later in the life | Plus tard dans la vie |
| `journal.help` | Arrows to move. {pin} to pin. {close} to close. | Flèches pour se déplacer. {pin} pour épingler. {close} pour fermer. |
| `journal.help.pad` | Stick to move. {pin} to pin. {close} to close. | Stick pour se déplacer. {pin} pour épingler. {close} pour fermer. |
| `journal.notUsed` | Not used yet | Pas encore servi |
| `journal.notDone` | Not done or seen yet | Pas encore fait ni vu |
| `journal.done` | Done | Fait |
| `journal.didIn` | Done: {place} | Fait : {place} |
| `journal.sawIn` | Seen: {place} | Vu : {place} |
| `journal.inCarnet` | In the carnet: {name} | Dans le carnet : {name} |

### Facts, said short

Decided by the author on 2026-11-28 (D48): when a card comes, the narrator says its fact in short, as a must line that lets the moment's own must lines go first, with the tab of the card's page on a paper disc beside it. The long version, with its reference, is the card in the carnet. A fact is one or two plain sentences, 18 words at most, present tense, with no "in a study". It names the animal the fact was seen in when that is not a whiteleg shrimp. Proposed in the doc of 2026-11-28; the author reads the French.

| Key | English | Français |
|-----|---------|----------|
| `fact.toLight` | Newly hatched, a shrimp lives on its yolk and swims toward the light. | À peine éclose, une crevette vit sur ses réserves et nage vers la lumière. |
| `fact.shapes` | Twelve stages in three forms, before a larva looks like a shrimp. | Douze stades en trois formes, avant qu'une larve ressemble à une crevette. |
| `fact.rideTide` | Young shrimp rise on the incoming tide and rest when it runs out. | Les jeunes crevettes montent avec la marée qui rentre et se posent quand elle repart. |
| `fact.scent` | Shrimp taste the water with their antennae, and know a female by the taste of her shell. | Les crevettes goûtent l'eau avec leurs antennes, et reconnaissent une femelle au goût de sa carapace. |
| `fact.footTaste` | A shrimp finds food with its short antennae, and tastes it with its legs and mouth. | Une crevette trouve sa nourriture avec ses antennules, et la goûte avec ses pattes et sa bouche. |
| `fact.heart` | Startled, a crayfish's heart slows for a few beats, then races. | Quand on surprend une écrevisse, son cœur ralentit quelques battements, puis s'emballe. |
| `fact.fear` | Crabs avoid the place where they were hurt, even if it means leaving a good shelter. | Les crabes évitent l'endroit où ils ont eu mal, quitte à abandonner un bon abri. |
| `fact.wary` | After a fright, crayfish stay anxious for about an hour. A human anxiety drug calms them. | Après une frayeur, les écrevisses restent anxieuses environ une heure. Un anxiolytique pour humains les apaise. |
| `fact.notAllSame` | Tested several times, prawns each keep their own ways. The active ones stay active. | Testées plusieurs fois, des crevettes gardent chacune leur manière. Les actives restent actives. |
| `fact.habit` | A crayfish touched again and again, with nothing bad following, soon hardly flips its tail. | Une écrevisse touchée encore et encore, sans que rien ne suive, ne fuit bientôt presque plus. |
| `fact.weigh` | Shocked inside their shell, hermit crabs left it less often when it was the kind they prefer. | Sous une décharge, les bernard-l'ermite quittent moins souvent leur coquille quand elle est du type qu'ils préfèrent. |
| `fact.rightSand` | Whiteleg shrimp bury themselves mostly by day, and they prefer fine sand. | Les crevettes à pattes blanches s'enfouissent surtout le jour, et préfèrent le sable fin. |
| `fact.sleep` | Crayfish sleep. Asleep, they are harder to wake, and their brain waves slow. | Les écrevisses dorment. Endormies, elles sont plus difficiles à réveiller, et leurs ondes cérébrales ralentissent. |
| `fact.nightEyes` | A prawn's eye works one way in daylight and another in the dark, where its facets work together. | L'œil d'une crevette fonctionne d'une façon au jour et d'une autre dans le noir, où ses facettes travaillent ensemble. |
| `fact.noise` | Under the noise of boats, prawns meet each other less, and signs of stress rise in their bodies. | Sous le bruit des bateaux, les crevettes se rencontrent moins, et des signes de stress montent dans leur corps. |
| `fact.tailflip` | One snap of the tail throws a brown shrimp backward at almost 2 metres a second. | Un coup de queue projette une crevette grise en arrière à près de 2 mètres par seconde. |
| `fact.grooming` | An irritant on one antenna, and a prawn rubs it for a long time. Numbed, far less. | Un irritant sur une antenne, et une crevette la frotte longtemps. Anesthésiée, beaucoup moins. |
| `fact.molt` | To grow, a shrimp leaves its shell behind. The new one takes days to harden. | Pour grandir, une crevette quitte sa carapace. La nouvelle met des jours à durcir. |
| `fact.balance` | Grains of sand in a pocket by the antennae tell a crayfish which way is down. | Des grains de sable près des antennules disent à l'écrevisse où est le bas. |
| `fact.seeThrough` | A whiteleg shrimp is almost see-through. Its tint follows the ground. | La crevette à pattes blanches est presque transparente. Sa teinte suit le fond. |
| `fact.gut` | A shrimp's gut shows through its body. Empty, it can be a sign of stress or infection. | L'intestin d'une crevette se voit à travers son corps. Vide, il peut signaler un stress ou une infection. |
| `fact.highTide` | In French Guiana, young shrimp come into the mangrove only at high tide, and leave as it turns. | En Guyane, les jeunes crevettes n'entrent dans la mangrove qu'à marée haute, et repartent quand elle baisse. |
| `fact.ebb` | Young pink shrimp rise near the surface when the tide runs out to sea. | Les jeunes crevettes roses montent près de la surface quand la marée descend vers la mer. |
| `fact.journey` | Born at sea, grown in mangroves and lagoons, back to sea at six months. | Née en mer, grandie dans la mangrove et la lagune, de retour au large à six mois. |
| `fact.nextOnes` | Up to 250,000 eggs at once. They hatch in about sixteen hours. | Jusqu'à 250 000 œufs d'un coup. Ils éclosent en seize heures environ. |
| `fact.feel` | Since 2022, British law has recognised shrimp, crabs and lobsters as sentient, able to feel. | Depuis 2022, la loi britannique reconnaît crevettes, crabes et homards comme des êtres sensibles, capables de ressentir. |
| `fact.thinWater` | Young brown shrimp can tell when water holds too little oxygen, and move away from it. | Les jeunes crevettes brunes sentent quand l'eau manque d'oxygène, et s'en éloignent. |
| `fact.parasite` | Some wild prawns carry a parasite in their gills. The ovaries of infested females do not develop. | Certaines crevettes sauvages portent un parasite dans leurs branchies. Les ovaires des femelles atteintes ne se développent pas. |
| `fact.wildYoung` | Before hatcheries, many farms filled their ponds with young shrimp netted along the coast. | Avant les écloseries, beaucoup d'élevages remplissaient leurs bassins de jeunes crevettes pêchées sur la côte. |
| `fact.whereMangrove` | In eight countries, half the mangrove is gone, more than a quarter of it to farm ponds. | Dans huit pays, la moitié de la mangrove a disparu, plus d'un quart pour des bassins d'élevage. |
| `fact.inPonds` | Right now, about 230 billion shrimp are living in farm ponds. | En ce moment, environ 230 milliards de crevettes vivent dans des bassins d'élevage. |
| `fact.wildVirus` | Around shrimp farms on Mexico's Pacific coast, one in five wild animals tested carried a shrimp virus. | Autour des élevages de la côte pacifique du Mexique, un animal sauvage testé sur cinq portait un virus de crevette. |
| `fact.pondOut` | Water let out of shrimp farms carries nitrogen and fine particles. More algae grow where it flows. | L'eau rejetée par les élevages porte de l'azote et de fines particules. Il y pousse plus d'algues. |
| `fact.fromSea` | About 25 trillion wild shrimp were caught in 2020 alone. | Rien qu'en 2020, environ 25 000 milliards de crevettes sauvages ont été pêchées. |
| `fact.netMarks` | A trawl leaves furrows in the seabed. In sand they can last days, in mud, years. | Un chalut creuse des sillons. Ils peuvent durer des jours dans le sable, des années dans la vase. |
| `fact.withThem` | More than half of what shrimp trawls catch is thrown back into the sea, alive or dead. | Plus de la moitié de ce que prennent les chaluts à crevettes est rejetée à la mer, vivante ou morte. |
| `fact.howMany` | Shrimp are the animals most often killed for food. On farms alone, about 440 billion each year. | Les crevettes sont les animaux les plus tués pour l'alimentation. Rien que dans les élevages, environ 440 milliards chaque année. |
| `fact.oneEye` | In hatcheries, breeding females usually lose one eyestalk, so their eggs ripen sooner. | Dans les écloseries, on retire en général un œil aux femelles reproductrices, pour que leurs œufs mûrissent plus vite. |
| `fact.pondWater` | On farms, disease, water short of oxygen and crowding are among what weighs most on shrimp. | En élevage, maladies, manque d'oxygène et entassement sont parmi ce qui pèse le plus sur les crevettes. |
| `fact.tankToPond` | Young shrimp leave the hatchery about three weeks after hatching, in bags of cooled water. | Les jeunes crevettes quittent l'écloserie environ trois semaines après l'éclosion, dans des sacs d'eau refroidie. |
| `fact.howDense` | On farms, from about 4 to more than 300 young shrimp go in each square metre. | En élevage, on met de 4 à plus de 300 jeunes crevettes par mètre carré. |
| `fact.noSand` | Many farm ponds are lined with plastic or concrete. Many have no shelter. | Beaucoup de bassins d'élevage sont tapissés de plastique ou de béton. Beaucoup n'ont aucun abri. |
| `fact.nightWater` | In farm ponds, the water often runs short of oxygen at night. | Dans les bassins d'élevage, l'eau manque souvent d'oxygène la nuit. |
| `fact.lastMinutes` | On many farms, shrimp are killed in iced water as soon as they leave the pond. | Dans beaucoup d'élevages, les crevettes sont tuées dans de l'eau glacée dès leur sortie du bassin. |
| `fact.greenWater` | Hatcheries grow algae to feed their young shrimp. | Les écloseries cultivent des algues pour nourrir leurs jeunes crevettes. |
| `fact.paleDark` | Shrimp turn darker in dark surroundings, and paler in pale ones. | Les crevettes deviennent plus foncées dans un lieu sombre, et plus pâles dans un lieu clair. |
| `fact.shortAntennae` | On some farms, more than 95% of shrimp had damaged antennae. | Dans certains élevages, plus de 95 % des crevettes avaient les antennes abîmées. |
| `fact.softAmong` | Just after a molt, a shrimp is soft, and easily hurt by the others. | Juste après la mue, une crevette est molle, et facilement blessée par les autres. |
| `fact.howYoung` | Farmed shrimp are killed at three to six months, most before they could breed. | Les crevettes d'élevage sont tuées entre trois et six mois, la plupart avant d'avoir pu se reproduire. |
| `fact.fewerOthers` | With fewer others in the tank, more shrimp live, and their antennae are less damaged. | Avec moins d'autres dans la cuve, plus de crevettes vivent, et leurs antennes sont moins abîmées. |
| `fact.earthFloor` | Some farm ponds have a floor of earth, where shrimp can probably burrow. | Certains bassins d'élevage ont un fond de terre, où les crevettes peuvent sans doute s'enfouir. |
| `fact.hangingSheets` | In crowded tanks, more shrimp live where sheets of fabric hang in the water. | Dans des cuves très peuplées, plus de crevettes vivent là où des toiles pendent dans l'eau. |
| `fact.moreAir` | Short of oxygen, young white shrimp eat less and grow more slowly. | Quand l'oxygène manque, les jeunes crevettes blanches mangent moins et grandissent moins vite. |

## Journal cards

The cards of "What shrimp feel" built so far, first copied from doc 07 and from doc 18's drafts. On 2026-11-28 the author asked for each fact to be said plainly, without "in a 2008 study" and the like, and the texts below were changed to match (D48). Some were changed again to say only what their source supports: the tail flip, the new shell and the grain of sand. `card.<id>.name` is the title and `card.<id>.text` the card. What unlocks each, and its sources, are in doc 12 and `src/data/journal.ts`. Every card is shown to players: the author released those whose sources were not all read in full (D48). With `?debug` all of them unlock, for the author to read (T88).

The titles of the five cards from doc 18 are proposed: doc 18 gives English names only, and the French titles are new, for the author to confirm (T88).

| Key | English | Français |
|-----|---------|----------|
| `card.toLight.name` | To the light | Vers la lumière |
| `card.toLight.text` | A whiteleg shrimp hatches as a nauplius. It lives on its yolk and swims toward light. | La crevette à pattes blanches naît sous forme de nauplius. Elle vit sur ses réserves et nage vers la lumière. |
| `card.shapes.name` | Twelve stages | Douze stades |
| `card.shapes.text` | Before it looks like a shrimp, a larva passes through twelve stages: six as a nauplius, three as a protozoea, three as a mysis. | Avant de ressembler à une crevette, la larve passe par douze stades : six de nauplius, trois de protozoé, trois de mysis. |
| `card.rideTide.name` | Carried in | Portée par la marée |
| `card.rideTide.text` | Young pink shrimp rise into the water at night when the tide runs toward the coast, and rest near the bottom when it runs back. The tide does the travelling. | De jeunes crevettes roses montent dans l'eau, la nuit, quand la marée porte vers la côte, et se posent près du fond quand elle repart. C'est la marée qui fait le voyage. |
| `card.scent.name` | Scent | L'odorat |
| `card.scent.text` | A shrimp's antennae are covered in sensors that taste the water. They lead it to food in the dark, and let a male know a female by the taste of her shell. | Les antennes d'une crevette sont couvertes de capteurs qui goûtent l'eau. Elles la guident vers sa nourriture dans le noir, et permettent au mâle de reconnaître une femelle au goût de sa carapace. |
| `card.footTaste.name` | Taste in the legs | Le goût dans les pattes |
| `card.footTaste.text` | A shrimp does not taste with its mouth alone. Whiteleg shrimp found food with their short antennae, and the sensors on their legs and mouthparts governed how much they ate. | Une crevette ne goûte pas qu'avec la bouche. Des crevettes à pattes blanches trouvaient leur nourriture avec leurs antennules, et les capteurs de leurs pattes et de leurs pièces buccales réglaient la quantité qu'elles mangeaient. |
| `card.heart.name` | A skipped beat | Un battement manqué |
| `card.heart.text` | When something startles a crayfish, its heart slows for a few beats, then races. The heart shows that an animal has noticed something, even when it does not move. | Quand quelque chose surprend une écrevisse, son cœur ralentit le temps de quelques battements, puis s'emballe. Le cœur montre qu'un animal a remarqué quelque chose, même s'il ne bouge pas. |
| `card.fear.name` | Fear | La peur |
| `card.fear.text` | Crabs and hermit crabs learn to avoid a place where something hurt them, and will give up a good shelter to stay away from it. | Les crabes et les bernard-l'ermite apprennent à éviter un endroit où quelque chose leur a fait mal, quitte à abandonner un bon abri. |
| `card.wary.name` | Still wary | Encore inquiète |
| `card.wary.text` | After a bad moment, crayfish keep to dark corners for about an hour. Given a medicine that eases anxiety in people, they go exploring again. | Après un mauvais moment, les écrevisses restent environ une heure dans les coins sombres. Avec un médicament qui calme l'anxiété chez l'humain, elles repartent explorer. |
| `card.notAllSame.name` | Each her own way | Chacune sa manière |
| `card.notAllSame.text` | Rock pool prawns tested several times each kept their own ways. The active ones stayed active and the explorers went on exploring. | Des crevettes de flaques, testées plusieurs fois, gardaient chacune leur manière. Les actives restaient actives, les exploratrices continuaient d'explorer. |
| `card.habit.name` | Getting used to it | S'y habituer |
| `card.habit.text` | A crayfish touched again and again, with nothing bad following, flips its tail less and less, until it hardly flips at all. After a day's rest, it flips again. | Une écrevisse touchée encore et encore, sans que rien de mauvais ne suive, donne de moins en moins de coups de queue, jusqu'à presque plus. Après un jour de repos, elle fuit de nouveau. |
| `card.weigh.name` | Weighing it up | Peser le pour et le contre |
| `card.weigh.text` | Given a small shock inside their shell, fewer hermit crabs left a shell of the kind they like best. What they stood to lose counted. | Sous une petite décharge dans leur coquille, moins de bernard-l'ermite quittaient une coquille du type qu'ils préfèrent. Ce qu'ils avaient à perdre comptait. |
| `card.rightSand.name` | The right sand | Le bon sable |
| `card.rightSand.text` | Whiteleg shrimp buried themselves mostly while it was light and swam mostly in the dark. Given the choice, they settled on fine sand. | Des crevettes à pattes blanches s'enfouissaient surtout à la lumière et nageaient surtout dans le noir. Quand elles avaient le choix, elles s'installaient sur du sable fin. |
| `card.noise.name` | The far engine | Le moteur au loin |
| `card.noise.text` | Common prawns played the noise of boats for half an hour met each other less and stayed out of their shelter more. Signs of stress rose in their bodies. | Des crevettes bouquet exposées une demi-heure à des bruits de bateaux se rencontraient moins et restaient davantage hors de leur abri. Les signes de stress montaient dans leur corps. |
| `card.sleep.name` | The first sleep | Le premier sommeil |
| `card.sleep.text` | Crayfish sleep. At rest in one posture they are harder to rouse and their brain waves slow, and after being kept awake they rest more. | Les écrevisses dorment. Au repos dans une certaine posture, elles sont plus difficiles à réveiller et leurs ondes cérébrales ralentissent, et après avoir été tenues éveillées elles se reposent davantage. |
| `card.nightEyes.name` | The first dusk | Le premier crépuscule |
| `card.nightEyes.text` | A tiger prawn's eye works in two ways. In daylight, pigment keeps each facet to itself. In the dark the pigment draws back and the facets work together. Going over to the dark takes about an hour and a half; back to the light, four minutes. Tiger prawns are active mostly at night. | L'œil de la crevette tigrée fonctionne de deux façons. À la lumière du jour, un pigment isole chaque facette. Dans le noir, le pigment se retire et les facettes travaillent ensemble. Passer au noir prend environ une heure et demie, revenir à la lumière, quatre minutes. Les crevettes tigrées sont surtout actives la nuit. |
| `card.tailflip.name` | The tail flip | Le coup de queue |
| `card.tailflip.text` | One snap of the tail throws a shrimp backward. A large brown shrimp travels up to 9 cm in one flip, at almost 2 metres a second. | D'un coup de queue, une crevette se projette en arrière. Une grande crevette grise parcourt jusqu'à 9 cm en un coup, à près de 2 mètres par seconde. |
| `card.grooming.name` | More than a reflex | Plus qu'un réflexe |
| `card.grooming.text` | Stung by an anemone it is not yet used to, an anemone shrimp jerks back. Prawns touched on one antenna by an irritant groom and rub it for a long time, and far less under a local anaesthetic. | Piquée par une anémone dont elle n'a pas encore l'habitude, une crevette d'anémone recule d'un coup. Touchées à une antenne par un produit irritant, des crevettes la nettoient et la frottent longuement, et beaucoup moins sous anesthésique local. |
| `card.molt.name` | A new shell | Une nouvelle carapace |
| `card.molt.text` | To grow, a shrimp leaves its shell behind. In pink shrimp the new one is very soft at first, and takes about three days to harden. | Pour grandir, une crevette quitte sa carapace. Chez la crevette rose, la nouvelle est très molle au début, et met environ trois jours à durcir. |
| `card.balance.name` | A grain of sand | Un grain de sable |
| `card.balance.text` | Crayfish and common prawns keep their balance with grains of sand held in a small pocket at the base of the short antennae. The grains leave with the old shell, and new ones are put in after each molt. | Les écrevisses et les crevettes bouquet tiennent leur équilibre grâce à des grains de sable logés dans une petite poche à la base des antennules. Ils partent avec l'ancienne carapace, et de nouveaux sont remis après chaque mue. |
| `card.seeThrough.name` | See-through | Presque transparente |
| `card.seeThrough.text` | A whiteleg shrimp is nearly transparent. Its tint shifts with the ground beneath it and the water around it. | La crevette à pattes blanches est presque transparente. Sa teinte change selon le fond et l'eau qui l'entoure. |
| `card.gut.name` | Seen from outside | Vu du dehors |
| `card.gut.text` | A shrimp's body lets the light through, so its gut can be seen from outside: dark brown when it has eaten, clear when it has not. An empty gut can come with the molt, or with stress or infection. On the farms checked, about 3 shrimp in 10 had a gut partly empty. | Le corps d'une crevette laisse passer la lumière : on voit son intestin du dehors, brun foncé quand elle a mangé, clair sinon. Un intestin vide peut venir avec la mue, ou avec le stress ou une infection. Dans les élevages examinés, environ 3 crevettes sur 10 avaient l'intestin en partie vide. |
| `card.highTide.name` | Only at high tide | Seulement à marée haute |
| `card.highTide.text` | In French Guiana, young shrimp, most of them southern brown shrimp, go in among the mangroves only at high tide, for three to four hours. In Australia, young king prawns wait out the low tide by day in shallow pools that stingrays have dug in the sand. | En Guyane, de jeunes crevettes, surtout des crevettes café, n'entrent dans la mangrove qu'à marée haute, pour trois à quatre heures. En Australie, de jeunes crevettes royales attendent le retour de la mer, le jour, dans des flaques que des raies ont creusées dans le sable. |
| `card.ebb.name` | When the tide runs out | Quand la marée descend |
| `card.ebb.text` | When the time came to leave for the sea, young pink shrimp were found near the surface almost only while the tide ran out. | Au moment de gagner la mer, de jeunes crevettes roses se tenaient près de la surface presque uniquement quand la marée descendait. |
| `card.journey.name` | The journey | Le voyage |
| `card.journey.text` | Whiteleg shrimp are born in the open ocean. The larvae drift to the coast, grow up in lagoons and mangroves, and return to sea as adults at six or seven months. | Les crevettes à pattes blanches naissent en pleine mer. Les larves dérivent vers la côte, grandissent dans les lagunes et les mangroves, puis regagnent le large, adultes, à six ou sept mois. |
| `card.nextOnes.name` | The next ones | Les suivantes |
| `card.nextOnes.text` | A female releases between 100,000 and 250,000 eggs at a time. They hatch about sixteen hours later. | Une femelle libère entre 100 000 et 250 000 œufs à la fois. Ils éclosent environ seize heures plus tard. |
| `card.feel.name` | Able to feel | Capable de ressentir |
| `card.feel.text` | Since 2022, British law has recognised decapods, the group of shrimp, crabs and lobsters, as sentient: able to have feelings such as pain, pleasure or hunger. The evidence is strong in crabs, while whiteleg shrimp and their close relatives have barely been studied. | Depuis 2022, la loi britannique reconnaît les décapodes, le groupe des crevettes, des crabes et des homards, comme des êtres sensibles, capables de ressentir la douleur, le plaisir ou la faim. Les preuves sont solides chez les crabes, alors que la crevette à pattes blanches et ses proches parentes ont à peine été étudiées. |
| `card.howMany.name` | How many | Combien |
| `card.howMany.text` | Shrimp are the animals most often killed for food, and most of them are wild. On farms alone, about 440 billion are killed each year, around six times the number of chickens. | Les crevettes sont les animaux les plus tués pour l'alimentation, et la plupart sont sauvages. Rien que dans les élevages, environ 440 milliards sont tuées chaque année, soit environ six fois le nombre de poulets. |

### A wild life

The page "A wild life" holds the hard parts of a life in the wild, each card unlocked on the moment it belongs to, as proposed in the doc of 2026-11-28 with yes as the default (T126). It comes between "What shrimp feel" and "Among humans", once its first card unlocks. Its first card comes on leaving thin water in the lagoon. Doc 18's draft named brown and white shrimp; the text below adds when the water runs short, from TYLER2009. The titles, and the French, are proposed, for the author to confirm.

| Key | English | Français |
|-----|---------|----------|
| `card.thinWater.name` | Short of breath | Le souffle court |
| `card.thinWater.text` | In shallow coastal water, oxygen can run short from the middle of the night into the morning. Young brown and white shrimp can tell when the water holds too little, and move away from it. | Dans les eaux côtières peu profondes, l'oxygène peut manquer du milieu de la nuit jusqu'au matin. Les jeunes crevettes brunes et blanches sentent quand l'eau n'en contient plus assez, et s'en éloignent. |
| `card.parasite.name` | In the gills | Dans les branchies |
| `card.parasite.text` | A small crustacean can live as a parasite in a prawn's gill chamber. On the east coast of India, in all of the 1,064 prawns found with one, tiger prawns among them, the reproductive organs had degenerated, and the females' ovaries had not developed. | Un petit crustacé peut vivre en parasite dans la chambre branchiale d'une crevette. Sur la côte est de l'Inde, chez les 1 064 crevettes trouvées avec un tel parasite, dont des crevettes tigrées, les organes reproducteurs avaient dégénéré, et les ovaires des femelles ne s'étaient pas développés. |

### Among humans

The cards of the page "Among humans" (D39), copied word for word from doc 18, "Level 2". "How many", above, is on this page too. Doc 18 gives no titles but "From the sea" and "What comes up with them" (its pacing table), and no French title for the page: the others, and every French title, are proposed, for the author to confirm (T124). "Pond water" comes on leaving thin water, just after the player has felt short of breath; its text is doc 18's said plainly, and its title is proposed (T126).

| Key | English | Français |
|-----|---------|----------|
| `card.wildYoung.name` | Caught on the coast | Pêchées sur la côte |
| `card.wildYoung.text` | In Ecuador, 61% of the ponds surveyed were stocked with young wild shrimp in 1995, and 6% in 2000. In Bangladesh, about 2 billion young tiger prawns were netted for farms in one year, 1989 to 1990, and with them about 187 billion other small creatures. | En Équateur, 61 % des bassins étudiés étaient peuplés de jeunes crevettes sauvages en 1995, et 6 % en 2000. Au Bangladesh, environ 2 milliards de jeunes crevettes tigrées ont été pêchées pour les élevages en un an, de 1989 à 1990, et avec elles environ 187 milliards d'autres petits êtres. |
| `card.whereMangrove.name` | Where the mangrove was | Là où était la mangrove |
| `card.whereMangrove.text` | Since the 1970s, eight countries have lost about half of their mangrove. Ponds for aquaculture account for 28% of that loss. | Depuis les années 1970, huit pays ont perdu environ la moitié de leur mangrove. Les bassins d'aquaculture comptent pour 28 % de cette perte. |
| `card.inPonds.name` | In ponds | Dans les bassins |
| `card.inPonds.text` | About 230 billion shrimp are alive in farm ponds at any moment. | À tout moment, environ 230 milliards de crevettes vivent dans des bassins d'élevage. |
| `card.wildVirus.name` | Around the farms | Autour des élevages |
| `card.wildVirus.text` | Around shrimp farms on the Pacific coast of Mexico, a shrimp virus was found in 344 of 1,736 wild animals, among them crabs and shrimp. | Autour d'élevages de crevettes de la côte pacifique du Mexique, un virus de crevette a été trouvé chez 344 animaux sauvages sur 1 736, dont des crabes et des crevettes. |
| `card.pondOut.name` | What a pond lets out | Ce qui sort d'un bassin |
| `card.pondOut.text` | Off Sonora, in Mexico, water let out of shrimp farms raised nitrogen, suspended particles and algae up to 300 m from the outlet. The levels stayed under the legal limits, but by the end of the season the load was more than the coast could absorb. | Au large du Sonora, au Mexique, l'eau rejetée par des élevages de crevettes augmentait l'azote, les particules en suspension et les algues jusqu'à 300 m de la sortie. Les valeurs restaient sous les limites légales, mais en fin de saison, la charge dépassait ce que la côte pouvait absorber. |
| `card.fromSea.name` | From the sea | De la mer |
| `card.fromSea.text` | About 25 trillion wild shrimp were caught in 2020. Most belong to one very small species. | Environ 25 000 milliards de crevettes sauvages ont été pêchées en 2020. La plupart appartiennent à une seule espèce, très petite. |
| `card.netMarks.name` | Marks on the bed | Des traces sur le fond |
| `card.netMarks.text` | A shrimp trawl pulled across a muddy bay in Texas dug up to 1.5 cm into the bed, and the silt it lifted took about 14 minutes to settle. The furrows cut by a trawl's doors can go in a few days from shallow sand. In mud, one could still be seen after almost five years. | Un chalut à crevettes tiré dans une baie vaseuse du Texas a creusé le fond jusqu'à 1,5 cm, et la vase soulevée a mis environ 14 minutes à retomber. Les sillons des panneaux d'un chalut peuvent disparaître en quelques jours dans le sable peu profond. Dans la vase, l'un d'eux se voyait encore après presque cinq ans. |
| `card.withThem.name` | What comes up with them | Ce qui remonte avec elles |
| `card.withThem.text` | Shrimp trawls bring up more than shrimp. Between 2010 and 2014, about 55% of their catch by weight was thrown back into the sea, alive or dead. | Les chaluts à crevettes ne remontent pas que des crevettes. Entre 2010 et 2014, environ 55 % de leurs prises, en poids, ont été rejetées à la mer, vivantes ou mortes. |
| `card.oneEye.name` | One eye | Un seul œil |
| `card.oneEye.text` | In hatcheries worldwide, one eyestalk is usually removed from each breeding female, because her eggs then ripen sooner. Females that keep both have bred in a commercial hatchery, and their young grew as well. | Dans les écloseries du monde entier, on retire en général un pédoncule oculaire à chaque femelle reproductrice, car ses œufs mûrissent alors plus vite. Des femelles qui gardent les deux se sont reproduites dans une écloserie commerciale, et leurs petits ont grandi aussi bien. |
| `card.pondWater.name` | Pond water | L'eau des bassins |
| `card.pondWater.text` | On shrimp farms, what most affects the animals is disease, the oxygen and ammonia in the water, how many share a pond, handling, transport, and the way they are killed. | Dans les élevages de crevettes, ce qui affecte le plus les animaux : les maladies, l'oxygène et l'ammoniac dans l'eau, le nombre de crevettes par bassin, les manipulations, le transport, et la façon dont on les tue. |
| `card.tankToPond.name` | From the tank to the pond | De la cuve au bassin |
| `card.tankToPond.text` | Young shrimp leave the hatchery about three weeks after hatching. They travel to the pond in plastic bags or tanks of cooled water. | Les jeunes crevettes quittent l'écloserie environ trois semaines après l'éclosion. Elles voyagent jusqu'au bassin dans des sacs en plastique ou des cuves d'eau refroidie. |
| `card.howDense.name` | How many to a square metre | Combien au mètre carré |
| `card.howDense.text` | Depending on the farm, from about 4 to more than 300 young shrimp are put in each square metre. | Selon l'élevage, on met de 4 à plus de 300 jeunes crevettes par mètre carré. |
| `card.noSand.name` | Nowhere to dig | Nulle part où s'enfouir |
| `card.noSand.text` | Many farm ponds are lined with plastic or concrete, where a shrimp probably cannot burrow. Many have no shelter. | Beaucoup de bassins d'élevage sont tapissés de plastique ou de béton, où une crevette ne peut sans doute pas s'enfouir. Beaucoup n'ont aucun abri. |
| `card.nightWater.name` | Night water | L'eau de la nuit |
| `card.nightWater.text` | In farm ponds the water often runs short of oxygen at night, when the algae have no light. Shrimp short of oxygen rise toward the surface. | Dans les bassins d'élevage, l'eau manque souvent d'oxygène la nuit, quand les algues n'ont plus de lumière. Les crevettes qui en manquent montent vers la surface. |
| `card.lastMinutes.name` | After the pond | Après le bassin |
| `card.lastMinutes.text` | On many farms, shrimp are killed as soon as they leave the pond, in iced water at 0 to 4 °C. | Dans beaucoup d'élevages, les crevettes sont tuées dès leur sortie du bassin, dans de l'eau glacée entre 0 et 4 °C. |
| `card.greenWater.name` | Green water | L'eau verte |
| `card.greenWater.text` | Hatcheries grow microscopic algae in tanks, to feed shrimp in their first weeks. | Les écloseries cultivent des algues microscopiques dans des cuves, pour nourrir les crevettes pendant leurs premières semaines. |
| `card.paleDark.name` | Pale or dark | Pâle ou foncée |
| `card.paleDark.text` | A shrimp's colour changes with her surroundings. After a month in black tanks, whiteleg shrimp were darker than others kept in white tanks. | La couleur d'une crevette change avec ce qui l'entoure. Après un mois dans des cuves noires, des crevettes à pattes blanches étaient plus foncées que d'autres, gardées dans des cuves blanches. |
| `card.shortAntennae.name` | Short antennae | Des antennes courtes |
| `card.shortAntennae.text` | Of 129 shrimp checked on commercial farms, more than 95% had damaged antennae, and more than half were badly damaged. The cause is not certain: perhaps the walls, or the other shrimp. | Sur 129 crevettes examinées dans des élevages, plus de 95 % avaient les antennes abîmées, et plus de la moitié gravement. La cause n'est pas certaine : peut-être les parois, ou les autres crevettes. |
| `card.softAmong.name` | Soft, among the others | Molle, parmi les autres |
| `card.softAmong.text` | Until her new shell hardens, a shrimp is more open to disease, and to being hurt in conflicts with others. | Tant que sa nouvelle carapace n'a pas durci, une crevette est plus exposée aux maladies, et aux blessures lors de conflits avec d'autres. |
| `card.howYoung.name` | Three to six months | Trois à six mois |
| `card.howYoung.text` | Shrimp are raised for three to six months in all, and most are killed before they are mature. An estimated four in ten whiteleg shrimp die before that. | Les crevettes sont élevées trois à six mois en tout, et la plupart sont tuées avant d'être adultes. On estime que quatre crevettes à pattes blanches sur dix meurent avant. |
| `card.fewerOthers.name` | With fewer others | Avec moins d'autres |
| `card.fewerOthers.text` | At three densities in tanks, more shrimp lived at the lowest, and their antennae were in the best state. Once the crowding ended, the injured ones recovered. | À trois densités, en cuve, plus de crevettes ont vécu à la plus basse, et leurs antennes y étaient en meilleur état. Une fois l'entassement fini, les blessées se sont remises. |
| `card.earthFloor.name` | A floor of earth | Un fond de terre |
| `card.earthFloor.text` | Some farm ponds have a floor of earth, where shrimp can probably burrow if it is not packed too hard. In a trial in tanks, sand alone did not help more of them to live. | Certains bassins d'élevage ont un fond de terre, où les crevettes peuvent sans doute s'enfouir s'il n'est pas trop tassé. Lors d'un essai en cuve, le sable seul n'en a pas fait vivre davantage. |
| `card.hangingSheets.name` | Hanging sheets | Des toiles suspendues |
| `card.hangingSheets.text` | In crowded tanks, 86.5% of the shrimp lived where three sheets of fabric hung in the water, and 63.5% where there were none. | Dans des cuves très peuplées, 86,5 % des crevettes ont vécu là où trois toiles pendaient dans l'eau, et 63,5 % là où il n'y en avait pas. |
| `card.moreAir.name` | Enough air | Assez d'air |
| `card.moreAir.text` | Raised for fifty days in water short of oxygen, young Atlantic white shrimp grew more slowly. They also seemed to eat less. | Élevées cinquante jours dans une eau pauvre en oxygène, de jeunes crevettes blanches de l'Atlantique ont grandi moins vite. Elles semblaient aussi manger moins. |

### Questions in pencil

A card not found yet is listed on its page as its question, in pencil, under the cards found (doc 18, "Questions"; T129). The right page shows the question and `journal.notYet`. A question is about shrimp and never addresses the player. Six come from doc 18. The others, and every French one, are proposed, for the author to confirm. In French a no-break space comes before the question mark, so that it never starts a line.

| Key | English | Français |
|-----|---------|----------|
| `card.toLight.question` | What does a shrimp do on its first day? | Que fait une crevette le premier jour de sa vie ? |
| `card.shapes.question` | How many shapes does a larva take before it looks like a shrimp? | Combien de formes prend une larve avant de ressembler à une crevette ? |
| `card.rideTide.question` | How does something so small reach the coast? | Comment un être si petit atteint-il la côte ? |
| `card.scent.question` | How does a shrimp find food in the dark? | Comment une crevette trouve-t-elle sa nourriture dans le noir ? |
| `card.footTaste.question` | Where is a shrimp's sense of taste? | Où est le goût, chez une crevette ? |
| `card.heart.question` | What does a fright do to a heart? | Que fait une frayeur au cœur ? |
| `card.fear.question` | Does a crab remember where it was hurt? | Un crabe se souvient-il de l'endroit où il a eu mal ? |
| `card.wary.question` | How long does a fright last? | Combien de temps dure une frayeur ? |
| `card.notAllSame.question` | Are all shrimp alike? | Les crevettes sont-elles toutes pareilles ? |
| `card.habit.question` | Does a harmless fright stay frightening when it comes again? | Une frayeur sans danger fait-elle toujours peur quand elle revient ? |
| `card.weigh.question` | Does an animal that is hurting weigh what it would lose? | Un animal qui a mal pèse-t-il ce qu'il perdrait ? |
| `card.rightSand.question` | Where does a shrimp spend the day? | Où une crevette passe-t-elle la journée ? |
| `card.noise.question` | What does the noise of boats do to a prawn? | Que fait le bruit des bateaux à une crevette ? |
| `card.sleep.question` | Do shrimp sleep? | Les crevettes dorment-elles ? |
| `card.nightEyes.question` | Is a shrimp's eye made for the day? | L'œil d'une crevette est-il fait pour le jour ? |
| `card.tailflip.question` | How fast can a shrimp get away? | À quelle vitesse une crevette peut-elle s'enfuir ? |
| `card.grooming.question` | Is pulling away from a sting only a reflex? | Reculer devant une piqûre, est-ce seulement un réflexe ? |
| `card.molt.question` | How does an animal in a shell grow? | Comment grandit un animal enfermé dans une carapace ? |
| `card.balance.question` | How does a shrimp know which way is down? | Comment une crevette sait-elle où est le bas ? |
| `card.seeThrough.question` | Why is a shrimp so hard to see? | Pourquoi une crevette est-elle si difficile à voir ? |
| `card.gut.question` | Can a shrimp's meal be seen from outside? | Le repas d'une crevette se voit-il du dehors ? |
| `card.highTide.question` | When do young shrimp go in among the mangroves? | Quand les jeunes crevettes entrent-elles dans la mangrove ? |
| `card.ebb.question` | How does a young shrimp leave for the sea? | Comment une jeune crevette part-elle vers la mer ? |
| `card.journey.question` | Where does a shrimp spend its life? | Où une crevette passe-t-elle sa vie ? |
| `card.nextOnes.question` | How many eggs does a female release at once? | Combien d'œufs une femelle libère-t-elle à la fois ? |
| `card.feel.question` | Can a shrimp feel pain? | Une crevette peut-elle ressentir la douleur ? |
| `card.thinWater.question` | What does a shrimp do when the water is poor? | Que fait une crevette quand l'eau devient pauvre ? |
| `card.parasite.question` | What can live in a shrimp's gills? | Qui peut vivre dans les branchies d'une crevette ? |
| `card.wildYoung.question` | Where did farms find their young shrimp? | Où les élevages trouvaient-ils leurs jeunes crevettes ? |
| `card.whereMangrove.question` | Where did the mangroves go? | Où sont passées les mangroves ? |
| `card.inPonds.question` | How many shrimp live in farm ponds? | Combien de crevettes vivent dans les bassins d'élevage ? |
| `card.wildVirus.question` | What do wild animals around shrimp farms carry? | Que portent les animaux sauvages autour des élevages de crevettes ? |
| `card.pondOut.question` | What comes out through a pond's gate? | Que sort-il par la vanne d'un bassin ? |
| `card.fromSea.question` | How many wild shrimp are caught? | Combien de crevettes sauvages sont pêchées ? |
| `card.netMarks.question` | What does a trawl leave on the seabed? | Que laisse un chalut sur le fond de la mer ? |
| `card.withThem.question` | What else comes up in a shrimp trawl? | Que remonte d'autre un chalut à crevettes ? |
| `card.howMany.question` | Which animal is killed for food most often? | Quel animal est le plus souvent tué pour l'alimentation ? |
| `card.oneEye.question` | What is done to breeding females in hatcheries? | Que fait-on aux femelles reproductrices dans les écloseries ? |
| `card.pondWater.question` | What weighs most on a farmed shrimp? | Qu'est-ce qui pèse le plus sur une crevette d'élevage ? |
| `card.tankToPond.question` | How do young shrimp reach a farm pond? | Comment les jeunes crevettes arrivent-elles au bassin d'élevage ? |
| `card.howDense.question` | How many shrimp are put in a farm pond? | Combien de crevettes met-on dans un bassin d'élevage ? |
| `card.noSand.question` | Can a shrimp burrow in a farm pond? | Une crevette peut-elle s'enfouir dans un bassin d'élevage ? |
| `card.nightWater.question` | What happens to pond water at night? | Que devient l'eau d'un bassin la nuit ? |
| `card.lastMinutes.question` | What happens to farmed shrimp when the pond is drained? | Que deviennent les crevettes d'élevage quand on vide le bassin ? |
| `card.greenWater.question` | Where does a farmed shrimp find her first food? | Où une crevette d'élevage trouve-t-elle sa première nourriture ? |
| `card.paleDark.question` | Why are some shrimp pale and others dark? | Pourquoi certaines crevettes sont-elles pâles et d'autres foncées ? |
| `card.shortAntennae.question` | Why do farmed shrimp have short antennae? | Pourquoi les crevettes d'élevage ont-elles les antennes courtes ? |
| `card.softAmong.question` | What does a soft shell change in a crowd? | Que change une carapace molle au milieu des autres ? |
| `card.howYoung.question` | How long does a farmed shrimp live? | Combien de temps vit une crevette d'élevage ? |
| `card.fewerOthers.question` | What does a little more room change? | Que change un peu plus de place ? |
| `card.earthFloor.question` | Are all farm ponds lined with plastic? | Tous les bassins d'élevage sont-ils tapissés de plastique ? |
| `card.hangingSheets.question` | Does something hanging in the water help? | Des toiles dans l'eau, est-ce que ça aide ? |
| `card.moreAir.question` | What does too little oxygen do to a shrimp? | Que fait le manque d'oxygène à une crevette ? |

### Two lives

The double page of D50 (T194). On the left what a shrimp does in the wild, on the right the same on a farm. The farm side is a question in pencil until its card has come: the card's own question, but for "Hide", which has one of its own. The sources of the line chosen show at the foot.

| Key | English | Français |
|-----|---------|----------|
| `lives.wild` | In the wild | À l'état sauvage |
| `lives.farm` | On the farm | À l'élevage |
| `lives.eat.name` | Eat | Manger |
| `lives.eat.wild` | Their short antennae follow a smell to its source. | Leurs petites antennes suivent une odeur jusqu'à sa source. |
| `lives.eat.farm` | Hatcheries grow algae for them. In ponds, they also graze the film that grows on plastic. | Les écloseries cultivent des algues pour elles. Dans les bassins, elles broutent aussi le film qui pousse sur le plastique. |
| `lives.hide.name` | Hide | Se cacher |
| `lives.hide.wild` | The young grow up in estuaries, lagoons and mangroves. | Les jeunes grandissent dans les estuaires, les lagunes et les mangroves. |
| `lives.hide.farm` | Many ponds have no shelter. | Beaucoup de bassins n'ont aucun abri. |
| `lives.hide.question` | Where does a farmed shrimp hide? | Où se cache une crevette d'élevage ? |
| `lives.dig.name` | Dig | S'enfouir |
| `lives.dig.wild` | They bury themselves in fine sand, mostly by day. | Elles s'enfouissent dans le sable fin, surtout le jour. |
| `lives.dig.farm` | On plastic or concrete, they probably cannot. | Sur du plastique ou du béton, elles ne peuvent sans doute pas. |
| `lives.room.name` | Find room | Trouver de la place |
| `lives.room.wild` | In one lagoon in Mexico, at most about 5 to a square metre. | Dans une lagune du Mexique, au plus 5 environ par mètre carré. |
| `lives.room.farm` | From about 4 to more than 300 to a square metre. In the densest ponds, grown shrimp cannot all reach the bottom at once. | De 4 à plus de 300 par mètre carré. Dans les bassins les plus denses, les grandes ne peuvent pas toutes toucher le fond en même temps. |
| `lives.meet.name` | Meet | Se rencontrer |
| `lives.meet.wild` | Their long antennae touch and taste the others. | Leurs longues antennes touchent et goûtent les autres. |
| `lives.meet.farm` | On some farms, more than 95% had damaged antennae. | Dans certains élevages, plus de 95 % avaient les antennes abîmées. |
| `lives.shell.name` | Change shell | Muer |
| `lives.shell.wild` | Where there is sand, tiger prawns lie still for about six hours after a molt, then bury themselves. | Là où il y a du sable, les crevettes tigrées restent immobiles environ six heures après la mue, puis s'enfouissent. |
| `lives.shell.farm` | Soft after a molt, they are easily hurt by the others. | Molles après la mue, elles sont facilement blessées par les autres. |
| `lives.breathe.name` | Breathe | Respirer |
| `lives.breathe.wild` | Young brown and white shrimp sense water short of oxygen, and leave it. | Les jeunes crevettes brunes et blanches sentent l'eau pauvre en oxygène, et la quittent. |
| `lives.breathe.farm` | At night the water often runs short of oxygen. There is no other water to go to. | La nuit, l'eau manque souvent d'oxygène. Il n'y a pas d'autre eau où aller. |
| `lives.end.name` | How it ends | Comment ça finit |
| `lives.end.wild` | Even more probably die young than on farms. Those that live go to sea and breed there. | Sans doute plus encore meurent jeunes qu'en élevage. Celles qui survivent gagnent la mer et s'y reproduisent. |
| `lives.end.farm` | An estimated four in ten die early. The others are killed at three to six months, most before they could breed. | On estime que quatre sur dix meurent tôt. Les autres sont tuées entre trois et six mois, la plupart avant d'avoir pu se reproduire. |

### Your body, and What shrimp do

Two pages of the carnet from doc 18, built on 2026-12-10 (T130, T131). "What shrimp do" lists, by group, what the game's shrimp do, under doc 18's plain names; an entry is inked when the player's shrimp does it, or sees another do it within 4 BL. "Your body" names the fifteen parts of the drawing; a part's note shows once it has been used, with how it was used. Each note says only what its sources say (`body.<id>` in `src/data/body.ts`). The English names are doc 18's. The notes, the lines on how each part was used, and every French text are proposed, for the author to confirm.

| Key | English | Français |
|-----|---------|----------|
| `do.group.moving` | Moving | Se déplacer |
| `do.group.sensing` | Sensing | Sentir |
| `do.group.eating` | Eating | Manger |
| `do.group.body` | Looking after the body | Prendre soin de son corps |
| `do.group.danger` | With danger | Face au danger |
| `do.group.others` | With others | Avec les autres |
| `do.walk` | Walk | Marcher |
| `do.swim` | Swim | Nager |
| `do.tailFlip` | Tail flip | Coup de queue |
| `do.holdCurrent` | Hold against a current | Tenir contre le courant |
| `do.rideTide` | Ride a tide | Se laisser porter par la marée |
| `do.flick` | Flick the short antennae | Agiter les antennules |
| `do.pick` | Pick with the pincers | Picorer avec les pinces |
| `do.favourite` | Favourite food | Nourriture préférée |
| `do.clean` | Clean the antennae | Nettoyer les antennes |
| `do.molt` | Molt | Muer |
| `do.hideSoft` | Hide while soft | Se cacher, encore molle |
| `do.burrow` | Burrow | S'enfouir |
| `do.sleep` | Sleep by day | Dormir le jour |
| `do.freeze` | Freeze | Se figer |
| `do.hide` | Hide | Se cacher |
| `do.startle` | Startle | Sursauter |
| `do.wary` | Stay wary | Rester sur ses gardes |
| `do.keepAway` | Keep away from a place | Éviter un endroit |
| `do.stopMinding` | Stop minding what is harmless | Ne plus craindre ce qui est sans danger |
| `do.touch` | Touch antennae | Se toucher des antennes |
| `do.follow` | Follow | Suivre |
| `do.grazeTogether` | Graze side by side | Brouter côte à côte |
| `do.alarm` | Pass on an alarm | Faire passer l'alerte |
| `do.spawn` | Spawn | Pondre |
| `body.antennae.name` | Long antennae | Longues antennes |
| `body.antennae.note` | Each ends in a long whip that senses. | Chacune se termine par un long fouet sensible. |
| `body.antennae.how` | They felt a threat coming. | Elles ont senti venir une menace. |
| `body.antennules.name` | Short antennae | Antennules |
| `body.antennules.note` | Short, with two small whips each. They smell the water. | Courtes, avec deux petits fouets chacune. Elles sentent l'eau. |
| `body.antennules.how` | They smelled the way to food. | Elles ont flairé le chemin de la nourriture. |
| `body.balance.name` | Balance organ | Organe de l'équilibre |
| `body.balance.note` | A small pocket at the base of the short antennae. It tells which way is down. | Une petite poche à la base des antennules. Elle indique où est le bas. |
| `body.balance.how` | It found down again after the molt. | Il a retrouvé le bas après la mue. |
| `body.eyes.name` | Eyes on stalks | Yeux pédonculés |
| `body.eyes.note` | On stalks that move. Each eye is made of many tiny lenses. | Sur des pédoncules mobiles. Chaque œil est fait d'une multitude de petites lentilles. |
| `body.eyes.how` | They kept watch from cover. | Ils ont guetté depuis un abri. |
| `body.rostrum.name` | Rostrum | Rostre |
| `body.rostrum.note` | A blade with 7 to 10 teeth above and 2 to 4 below. | Une lame avec 7 à 10 dents dessus et 2 à 4 dessous. |
| `body.rostrum.how` | It came out new at the first molt. | Il est ressorti neuf à la première mue. |
| `body.shell.name` | Shell | Carapace |
| `body.shell.note` | It covers the head and chest, and does not grow. To grow, a shrimp leaves it behind. | Elle couvre la tête et le thorax, et ne grandit pas. Pour grandir, la crevette la quitte. |
| `body.shell.how` | The old one was left behind at the first molt. | L'ancienne est restée derrière, à la première mue. |
| `body.heart.name` | Heart | Cœur |
| `body.heart.note` | It lies under the shell, at the back of the chest. | Il se trouve sous la carapace, à l'arrière du thorax. |
| `body.heart.how` | It skipped a beat, then raced, at your first fright. | Il a manqué un battement, puis s'est emballé, à ta première frayeur. |
| `body.gills.name` | Gills | Branchies |
| `body.gills.note` | Feathery, under the sides of the shell. A small paddle beats to pump water across them. | Plumeuses, sous les côtés de la carapace. Une petite palette bat pour y faire passer l'eau. |
| `body.gills.how` | They worked hard in thin water. | Elles ont peiné dans une eau pauvre. |
| `body.gut.name` | Gut | Intestin |
| `body.gut.note` | It runs the length of the body, and can be seen through it. | Il parcourt tout le corps, et se voit au travers. |
| `body.gut.how` | It filled, dark, during a meal. | Il s'est rempli, sombre, pendant un repas. |
| `body.pincers.name` | Small pincers | Petites pinces |
| `body.pincers.note` | The first three pairs of legs end in tiny pincers. | Les trois premières paires de pattes se terminent par de minuscules pinces. |
| `body.pincers.how` | They picked up your first food. | Elles ont saisi ta première nourriture. |
| `body.walkingLegs.name` | Walking legs | Pattes marcheuses |
| `body.walkingLegs.note` | Five pairs. The last two have no pincers. | Cinq paires. Les deux dernières n'ont pas de pince. |
| `body.walkingLegs.how` | They walked along the bottom. | Elles ont marché sur le fond. |
| `body.swimmingLegs.name` | Swimming legs | Pattes nageuses |
| `body.swimmingLegs.note` | Five pairs under the tail, fringed with hairs, for swimming forward. | Cinq paires sous la queue, frangées de soies, pour nager vers l'avant. |
| `body.swimmingLegs.how` | They beat, and you swam. | Elles ont battu, et tu as nagé. |
| `body.tailMuscle.name` | Tail muscle | Muscle de la queue |
| `body.tailMuscle.note` | Six segments of strong muscle. They fold the tail in one fast snap. | Six segments de muscle puissant. Ils replient la queue d'un coup sec. |
| `body.tailMuscle.how` | It snapped at your first tail flip. | Il s'est contracté à ton premier coup de queue. |
| `body.tailFan.name` | Tail fan | Éventail caudal |
| `body.tailFan.note` | A narrow blade in the middle and two flat paddles on each side. It spreads to push on the water. | Une lame étroite au milieu et deux palettes plates de chaque côté. Il s'ouvre pour pousser l'eau. |
| `body.tailFan.how` | It opened wide by your third tail flip. | Il s'est ouvert en grand à ton troisième coup de queue. |
| `body.colourCells.name` | Colour cells | Cellules de couleur |
| `body.colourCells.note` | Small stars of pigment in the skin. They change its colour. | De petites étoiles de pigment dans la peau. Elles en changent la couleur. |
| `body.colourCells.how` | They took the tint of three grounds. | Elles ont pris la teinte de trois fonds. |

## Sources shown

The line under a card, `journal.source`, names its sources. Each is `source.<key>`, with the keys of doc 07 and doc 18. Several are joined with "; ".

| Key | English | Français |
|-----|---------|----------|
| `source.LSE2021` | Birch and others (2021), London School of Economics | Birch et al. (2021), London School of Economics |
| `source.BARR2008` | Barr and others (2008), Animal Behaviour | Barr et al. (2008), Animal Behaviour |
| `source.RP2023` | Waldhorn and Autric (2023), Rethink Priorities | Waldhorn et Autric (2023), Rethink Priorities |
| `source.FAO` | FAO, fact sheet on Penaeus vannamei | FAO, fiche sur Penaeus vannamei |
| `source.UK2022` | Animal Welfare (Sentience) Act 2022, United Kingdom | Animal Welfare (Sentience) Act 2022, Royaume-Uni |
| `source.FOSSAT2014` | Fossat and others (2014), Science | Fossat et al. (2014), Science |
| `source.ELWOOD2009` | Elwood and Appel (2009), Animal Behaviour | Elwood et Appel (2009), Animal Behaviour |
| `source.ARNOTT1998` | Arnott, Neil and Ansell (1998), Journal of Experimental Biology | Arnott, Neil et Ansell (1998), Journal of Experimental Biology |
| `source.MAGEE2013` | Magee and Elwood (2013), Journal of Experimental Biology | Magee et Elwood (2013), Journal of Experimental Biology |
| `source.CHEMO2020` | Eap and others (2020), The Biological Bulletin | Eap et al. (2020), The Biological Bulletin |
| `source.GUTIERREZ2024` | Gutiérrez-Vera and others (2024), Animals | Gutiérrez-Vera et al. (2024), Animals |
| `source.CRIALES2011` | Criales and others (2011), Journal of Crustacean Biology | Criales et al. (2011), Journal of Crustacean Biology |
| `source.SCHAPKER2002` | Schapker and others (2002), Comparative Biochemistry and Physiology | Schapker et al. (2002), Comparative Biochemistry and Physiology |
| `source.LOVELL2007` | Lovell and others (2007), Proceedings of the Institute of Acoustics | Lovell et al. (2007), Proceedings of the Institute of Acoustics |
| `source.GILMAN2020` | Gilman and others (2020), Scientific Reports | Gilman et al. (2020), Scientific Reports |
| `source.HAMILTON2013` | Hamilton (2013), Bulletin of Marine Science | Hamilton (2013), Bulletin of Marine Science |
| `source.MACIAS2014` | Macías-Rodríguez and others (2014), Journal of Invertebrate Pathology | Macías-Rodríguez et al. (2014), Journal of Invertebrate Pathology |
| `source.GSA2024` | Nicholls (2024), Global Seafood Alliance | Nicholls (2024), Global Seafood Alliance |
| `source.ZACARIAS2019` | Zacarias and others (2019), Aquaculture | Zacarias et al. (2019), Aquaculture |
| `source.RPW2023` | McKay, McAuliffe and Waldhorn (2023), Rethink Priorities | McKay, McAuliffe et Waldhorn (2023), Rethink Priorities |
| `source.BARR2024` | Barr and Elwood (2024), Animals | Barr et Elwood (2024), Animals |
| `source.LEVINE1980` | Levine and Blanchard (1980), Bulletin of Marine Science | Levine et Blanchard (1980), Bulletin of Marine Science |
| `source.CRAWFORD1992` | Crawford (1992), Bulletin of Marine Science | Crawford (1992), Bulletin of Marine Science |
| `source.GAMBERONI2026` | Gamberoni and others (2026), IGB, Berlin | Gamberoni et al. (2026), IGB, Berlin |
| `source.SCHAFER` | Schafer, World Scientific Conference on the Biology and Culture of Shrimps and Prawns, FAO | Schafer, conférence mondiale sur la biologie et l'élevage des crevettes, FAO |
| `source.FINLEY2000` | Finley and MacMillan (2000), Biological Bulletin | Finley et MacMillan (2000), Biological Bulletin |
| `source.HUNER1991` | Huner and Barr (1991), Red Swamp Crawfish | Huner et Barr (1991), Red Swamp Crawfish |
| `source.WINE1975` | Wine, Krasne and Chen (1975), Journal of Experimental Biology | Wine, Krasne et Chen (1975), Journal of Experimental Biology |
| `source.FILICIOTTO2016` | Filiciotto and others (2016), Journal of Experimental Marine Biology and Ecology | Filiciotto et al. (2016), Journal of Experimental Marine Biology and Ecology |
| `source.RAMON2004` | Ramón and others (2004), Proceedings of the National Academy of Sciences | Ramón et al. (2004), Proceedings of the National Academy of Sciences |
| `source.NICOL1982` | Nicol and Yan (1982), Bulletin of the Institute of Zoology, Academia Sinica | Nicol et Yan (1982), Bulletin of the Institute of Zoology, Academia Sinica |
| `source.SANTOS2013` | Santos, Freire and Pontes (2013), Pesquisa Agropecuária Brasileira | Santos, Freire et Pontes (2013), Pesquisa Agropecuária Brasileira |
| `source.CHAPMAN2013` | Chapman, Hegg and Ljungberg (2013), PLoS ONE | Chapman, Hegg et Ljungberg (2013), PLoS ONE |
| `source.TYLER2009` | Tyler, Brady and Targett (2009), Estuaries and Coasts | Tyler, Brady et Targett (2009), Estuaries and Coasts |
| `source.WANNAMAKER2000` | Wannamaker and Rice (2000), Journal of Experimental Marine Biology and Ecology | Wannamaker et Rice (2000), Journal of Experimental Marine Biology and Ecology |
| `source.STICKLE1989` | Stickle and others (1989), Biological Bulletin | Stickle et al. (1989), Biological Bulletin |
| `source.FOX2001` | Fox (2001), Invertebrate Anatomy OnLine, brown shrimp | Fox (2001), Invertebrate Anatomy OnLine, crevette brune |
| `source.KIORBOE2010` | Kiørboe and others (2010), Journal of the Royal Society Interface | Kiørboe et al. (2010), Journal of the Royal Society Interface |
| `source.WHOICOPEPOD` | Woods Hole Oceanographic Institution, Copepod | Woods Hole Oceanographic Institution, Copepod |
| `source.NHMJELLYFISH` | Natural History Museum, London, Jellyfish | Natural History Museum, Londres, Jellyfish |
| `source.MURAI2006` | Murai and Backwell (2006), Behavioral Ecology and Sociobiology | Murai et Backwell (2006), Behavioral Ecology and Sociobiology |
| `source.UTFISHSENSE` | University of Texas Marine Science Institute, Fish Sense | University of Texas Marine Science Institute, Fish Sense |
| `source.ADWEGRET` | Weslosky (2002), Animal Diversity Web | Weslosky (2002), Animal Diversity Web |
| `source.SIHERMITCRAB` | Smithsonian Ocean, Hermit Crab Without a Shell | Smithsonian Ocean, Hermit Crab Without a Shell |
| `source.NOAABARNACLES` | NOAA, What are barnacles? | NOAA, What are barnacles? |
| `source.SIANEMONES` | Smithsonian Ocean, Sea Anemones | Smithsonian Ocean, Sea Anemones |
| `source.NOAATURTLE` | NOAA, What makes the green turtle green? | NOAA, What makes the green turtle green? |
| `source.UTCOOPERATION` | University of Texas Marine Science Institute, Cooperation | University of Texas Marine Science Institute, Cooperation |
| `source.FWCSNOOK` | Florida Fish and Wildlife, Snook | Florida Fish and Wildlife, Snook |
| `source.NOAASTARFISH` | NOAA, Are starfish really fish? | NOAA, Are starfish really fish? |
| `source.NOAAPLANKTON` | NOAA, What are plankton? | NOAA, What are plankton? |
| `source.NOAAMANGROVE` | NOAA, Florida Keys, Mangrove Forest | NOAA, Florida Keys, Mangrove Forest |
| `source.NOAASEAGRASS` | NOAA, Seagrass Meadows | NOAA, Seagrass Meadows |
| `source.SIPROPAGULES` | Smithsonian Ocean, Floating Propagules | Smithsonian Ocean, Floating Propagules |
| `source.FLMANGROVE` | Florida Museum, Adaptations of mangroves | Florida Museum, Adaptations of mangroves |
| `source.SCRIPPS2015` | Scripps Institution of Oceanography (2015), The Force behind Nature's Light | Scripps Institution of Oceanography (2015), The Force behind Nature's Light |
| `source.HATCH2021` | Hatch (2021), NOAA, National Marine Sanctuaries | Hatch (2021), NOAA, National Marine Sanctuaries |
| `source.PARISENTI2011` | Parisenti and others (2011), Boletim do Instituto de Pesca | Parisenti et al. (2011), Boletim do Instituto de Pesca |
| `source.RIVERA2008` | Rivera-Velázquez and others (2008), Revista de Biología Tropical | Rivera-Velázquez et al. (2008), Revista de Biología Tropical |
| `source.WASSENBERG1984` | Wassenberg and Hill (1984), Australian Journal of Marine and Freshwater Research | Wassenberg et Hill (1984), Australian Journal of Marine and Freshwater Research |
| `source.RPM2024` | McKay and McAuliffe (2024), Rethink Priorities | McKay et McAuliffe (2024), Rethink Priorities |
| `source.GAMBERONI2026B` | Gamberoni and others (2026), Scientific Reports | Gamberoni et al. (2026), Scientific Reports |
| `source.BRATVOLD2001` | Bratvold and Browdy (2001), Global Aquaculture Advocate | Bratvold et Browdy (2001), Global Aquaculture Advocate |
| `source.ZHANG2010` | Zhang and others (2010), Turkish Journal of Fisheries and Aquatic Sciences | Zhang et al. (2010), Turkish Journal of Fisheries and Aquatic Sciences |
| `source.ROSAS1998` | Rosas and others (1998), Marine Ecology Progress Series | Rosas et al. (1998), Marine Ecology Progress Series |
| `source.LALITHADEVI1982` | Lalitha Devi (1982), Journal of the Marine Biological Association of India | Lalitha Devi (1982), Journal of the Marine Biological Association of India |
| `source.DUMAS2006` | Dumas (2006), Annales de Limnologie | Dumas (2006), Annales de Limnologie |
| `source.KUSKIE2026` | Kuskie and others (2026), Marine and Freshwater Research | Kuskie et al. (2026), Marine and Freshwater Research |
| `source.DELLAPENNA2006` | Dellapenna and others (2006), Estuarine, Coastal and Shelf Science | Dellapenna et al. (2006), Estuarine, Coastal and Shelf Science |
| `source.LOKKEBORG2005` | Løkkeborg (2005), FAO Fisheries Technical Paper 472 | Løkkeborg (2005), FAO Fisheries Technical Paper 472 |
| `source.DURAN2023` | Durán and others (2023), Frontiers in Marine Science | Durán et al. (2023), Frontiers in Marine Science |
| `source.SONNENHOLZNER2002` | Sonnenholzner, Massaut and Boyd (2002), Global Aquaculture Advocate | Sonnenholzner, Massaut et Boyd (2002), Global Aquaculture Advocate |
| `source.PAUL1993` | Paul and others (1993), Bay of Bengal Programme | Paul et al. (1993), Bay of Bengal Programme |
| `source.BARRAZA2014` | Barraza-Guardado and others (2014), Ciencias Marinas | Barraza-Guardado et al. (2014), Ciencias Marinas |
| `source.DIRINGER2010` | Diringer and others (2010), Global Aquaculture Advocate | Diringer et al. (2010), Global Aquaculture Advocate |
| `source.NOAATIDEPOOL` | NOAA, What is a tide pool? | NOAA, What is a tide pool? |
| `source.HAYES2025` | Hayes, Robles and Duncan (2025), Revista de Biología Tropical | Hayes, Robles et Duncan (2025), Revista de Biología Tropical |
| `source.AGUILAR2022` | Aguilar-Estrada and others (2022), Revista Mexicana de Biodiversidad | Aguilar-Estrada et autres (2022), Revista Mexicana de Biodiversidad |
| `source.VANGIESEN2020` | van Giesen and others (2020), Cell | van Giesen et autres (2020), Cell |
| `source.FWCMOLECRAB` | Florida Fish and Wildlife, Mole crab | Florida Fish and Wildlife, Mole crab |
| `source.HART2016` | Hart and others (2016), Endangered Species Research | Hart et autres (2016), Endangered Species Research |
| `source.DISANTO2020` | Di Santo and others (2020), Marine Biology | Di Santo et autres (2020), Marine Biology |
| `source.HAYES2022` | Hayes and others (2022), Revista de Biología Tropical | Hayes et autres (2022), Revista de Biología Tropical |
| `source.PATEKLAB` | Patek Lab, Duke University, Spiny lobsters | Patek Lab, Duke University, Spiny lobsters |
| `source.EOSCUCUMBER` | Eos, The Excremental Heroes of Coral Reef Ecosystems | Eos, The Excremental Heroes of Coral Reef Ecosystems |
| `source.GRUTTER2011` | Grutter and others (2011), Biology Letters | Grutter et autres (2011), Biology Letters |
| `source.NOAAUPWELLING` | NOAA, What is upwelling? | NOAA, What is upwelling? |

## Menus and settings

Keys that exist already (`title.*`, `pause.*`, `controls.*`, `action.*`, `key.*`, `notice.notKept`) are not repeated.

`{key}` is Enter, or the button that confirms on the gamepad in hand (T276). The three texts for a gamepad among those keys:

| Key | English | Français |
|-----|---------|----------|
| `title.keys.pad` | Stick to choose, {key} to confirm | Stick pour choisir, {key} pour valider |
| `controls.column.pad` | Gamepad | Manette |
| `controls.help.pad` | {accept} changes a key, {clear} clears it, {back} goes back. The gamepad's buttons stay as they are. | {accept} change une touche, {clear} la vide, {back} revient en arrière. Les boutons de la manette ne changent pas. |

| Key | English | Français |
|-----|---------|----------|
| `title.menu.continue` | Continue | Continuer |
| `title.menu.newLife` | New life | Nouvelle vie |
| `title.newLife.confirm` | This ends the life under way. The carnet stays. Press {key} again. | Cela met fin à la vie en cours. Le carnet reste. Appuie encore sur {key}. |
| `title.newLife.confirm.touch` | This ends the life under way. The carnet stays. Tap once more. | Cela met fin à la vie en cours. Le carnet reste. Touche encore une fois. |
| `title.menu.settings` | Settings | Réglages |
| `title.menu.about` | About | À propos |
| `title.generation` | Life {n} | Vie {n} |
| `title.otherLife` | Another life | Une autre vie |
| `title.otherLife.note` | The same kind of shrimp, born on a farm. | La même espèce de crevette, née dans un élevage. |
| `title.otherPond` | Another pond | Un autre bassin |
| `title.otherPond.note` | The same farm. After each night, you change one thing. | Le même élevage. Après chaque nuit, tu changes une chose. |
| `changes.ask` | What will change? | Qu'est-ce qui va changer ? |
| `changes.fewer` | Fewer shrimp | Moins de crevettes |
| `changes.sand` | A floor of sand | Un fond de sable |
| `changes.sheets` | Sheets to hide under | Des toiles où se cacher |
| `changes.air` | More air in the water | Plus d'air dans l'eau |
| `changes.done` | What changed | Ce qui a changé |
| `pause.journal` | Carnet | Carnet |
| `pause.settings` | Settings | Réglages |
| `settings.title` | Settings | Réglages |
| `settings.group.language` | Language | Langue |
| `settings.group.controls` | Controls | Commandes |
| `settings.group.sound` | Sound | Son |
| `settings.group.comfort` | Comfort | Confort |
| `settings.group.data` | Data | Données |
| `settings.sense` | Sense | Sentir |
| `settings.hide` | Hide | Se cacher |
| `settings.hold` | Hold | Maintenir |
| `settings.toggle` | Toggle | Bascule |
| `settings.volume.master` | Master volume | Volume général |
| `settings.volume.music` | Music | Musique |
| `settings.volume.ambience` | Ambience | Ambiance |
| `settings.volume.effects` | Effects | Effets |
| `settings.volume.voice` | Voice | Voix |
| `settings.captions` | Captions for sounds | Sous-titres des sons |
| `settings.gentle` | Gentle mode | Mode doux |
| `settings.gentle.help` | Hunters pass by and never chase. | Les chasseurs passent sans jamais poursuivre. |
| `settings.reducedMotion` | Reduced motion | Mouvements réduits |
| `settings.textScale` | Text size | Taille du texte |
| `settings.nameFeelings` | Name feelings on screen | Nommer les émotions à l'écran |
| `settings.on` | On | Oui |
| `settings.off` | Off | Non |
| `settings.startOver` | Start over | Tout recommencer |
| `settings.startOver.confirm` | This erases the life, the carnet and the companions. Press {key} again to start over. | Cela efface la vie, le carnet et les compagnes. Appuie encore sur {key} pour tout recommencer. |
| `settings.startOver.confirm.touch` | This erases the life, the carnet and the companions. Tap once more to start over. | Cela efface la vie, le carnet et les compagnes. Touche encore une fois pour tout recommencer. |
| `settings.startOver.done` | Started over. | C'est recommencé. |
| `about.title` | About | À propos |
| `about.personal` | La vie des crevettes is a personal project. | La vie des crevettes est un projet personnel. |
| `about.sources` | Sources for the carnet | Sources du carnet |
| `about.credits` | Credits | Crédits |
| `about.voice` | The narrator's voice is generated by computer, with VoxCPM2 (OpenBMB, Apache 2.0). | La voix de la narratrice est générée par ordinateur, avec VoxCPM2 (OpenBMB, Apache 2.0). |
| `about.counter` | This site counts visits anonymously. No cookies. | Ce site compte les visites de façon anonyme. Aucun cookie. |
| `notice.saved` | Kept. | Gardé. |
| `end.continued` | The rest of the life is being made. Stay here as long as you like. | La suite de la vie est en préparation. Reste ici autant que tu veux. |

`end.continued` stands at the last way out that leads nowhere yet: the creek mouth in release 0.1, the lagoon's pass from release 0.2 until the channel exists (T100), the channel's bar until the shadow's story exists, and the shadow's edge toward the open sea until the open sea exists (T121). With the open sea's story (T123) every way out leads on, and the life goes on as the next generation, so the line waits for a place that leads nowhere yet.

## The page for teachers

Beside the game, at `enseignants.html` and `teachers.html` (D56, T280). It speaks to teachers, so French says "vous" where it must, and pupils are "tu" in the questions put to them. What the game already says is not repeated here: the questions, the answers, the places and the sources are the carnet's own keys.

| Key | English | Français |
|-----|---------|----------|
| `teach.title` | For teachers | Pour les enseignants |
| `teach.description` | The Life of Shrimp in class: what it takes, two lessons, questions, answers and their sources. | La vie des crevettes en classe : le matériel, deux séances, des questions, leurs réponses et leurs sources. |
| `teach.otherLang` | En français | In English |
| `teach.intro` | In this game, the player lives the life of a whiteleg shrimp, from a drifting larva to an adult in the open sea. A second, shorter life then takes place on a farm. | Dans ce jeu, on est une crevette à pattes blanches, de la larve qui dérive à l'adulte en pleine mer. Une deuxième vie, plus courte, se passe ensuite dans un élevage. |
| `teach.aim` | It is a personal project, made to help people see shrimp as animals that feel. The game tells nobody what to think or do, and each fact in it has a source. | C'est un projet personnel, fait pour aider à voir les crevettes comme des animaux qui ressentent. Le jeu ne dit à personne quoi penser ni quoi faire, et chaque fait y a sa source. |
| `teach.play` | Open the game | Ouvrir le jeu |
| `teach.farm` | Open the farm life | Ouvrir la vie en élevage |
| `teach.glance` | In short | En bref |
| `teach.age.name` | Age | Âge |
| `teach.age.text` | From about 12. | À partir de 12 ans environ. |
| `teach.time.name` | Time | Durée |
| `teach.time.text` | About 20 minutes for the wild life, 6 for the farm. | Environ 20 minutes pour la vie sauvage, 6 pour l'élevage. |
| `teach.subjects.name` | Subjects | Matières |
| `teach.subjects.text` | Biology, geography, civics and ethics, languages. | Sciences de la vie, géographie, enseignement moral et civique, langues. |
| `teach.gear.name` | Equipment | Matériel |
| `teach.gear.text` | A computer with a keyboard, or a tablet or phone held sideways, and an internet connection. One between two pupils is enough. | Un ordinateur avec un clavier, ou une tablette ou un téléphone tenu à l'horizontale, et une connexion internet. Un appareil pour deux élèves suffit. |
| `teach.cost.name` | Cost | Prix |
| `teach.cost.text` | Free. No account, no advertising, nothing to install. | Gratuit. Ni compte, ni publicité, rien à installer. |
| `teach.languages.name` | Languages | Langues |
| `teach.languages.text` | French, English and Spanish. The game follows the browser's language, and "{settings}" changes it. | Français, anglais et espagnol. Le jeu suit la langue du navigateur, et elle se change dans « {settings} ». |
| `teach.before` | Before the lesson | Avant la séance |
| `teach.before.keys` | The keys: arrows to move, Space for a tail flip, E to eat, Q to sense, Left Shift to hide, F to greet, J to open the carnet, which is the game's notebook, Esc to pause. On a touch screen, buttons take their place. | Les touches : flèches pour se déplacer, Espace pour le coup de queue, E pour manger, A pour sentir (Q sur un clavier QWERTY ou QWERTZ), Maj gauche pour se cacher, F pour saluer, J pour ouvrir le carnet, Échap pour la pause. Sur un écran tactile, des boutons les remplacent. |
| `teach.before.sound` | A narrator speaks, and her words are always written on the screen, so the sound can stay off. | Une narratrice parle, et ses mots sont toujours écrits à l'écran : le son peut rester coupé. |
| `teach.before.kept` | The life under way is kept in the browser, on that device only, and can go on at the next lesson if the browser keeps its data. On a shared device, "{startOver}", in "{settings}", erases it. | La vie en cours est gardée dans le navigateur, sur cet appareil seulement, et peut reprendre à la séance suivante si le navigateur garde ses données. Sur un appareil partagé, « {startOver} », dans « {settings} », l'efface. |
| `teach.before.comfort` | Also in "{settings}": "{gentle}" keeps hunters from chasing, "{names}" writes the shrimp's mood as a word, and the text can be made larger. | Dans « {settings} » aussi : « {gentle} » empêche les chasseurs de poursuivre, « {names} » écrit l'humeur de la crevette en un mot, et le texte peut être agrandi. |
| `teach.before.farm` | The farm life is offered on the title screen, as "{otherLife}", once the wild life has been lived to its end. The link above opens it at once, and keeps nothing. | La vie en élevage est proposée à l'écran titre, sous le nom « {otherLife} », une fois la vie sauvage vécue jusqu'au bout. Le lien ci-dessus l'ouvre tout de suite, sans rien garder. |
| `teach.see` | What pupils will see | Ce que les élèves verront |
| `teach.see.wild` | Hunters chase the shrimp, an anemone can sting her, and a fishing net passes over. Nobody is caught on screen, and no wound is shown. | Des chasseurs poursuivent la crevette, une anémone peut la piquer, et un filet de pêche passe au-dessus d'elle. Personne n'est pris à l'écran, et aucune blessure n'est montrée. |
| `teach.see.farm` | On the farm the shrimp are crowded, and their antennae are short and broken. That life ends in white while the pond is drained, before anything is shown. | Dans l'élevage, les crevettes sont serrées, et leurs antennes sont courtes et abîmées. Cette vie finit sur un écran blanc pendant que le bassin se vide, avant que rien ne soit montré. |
| `teach.see.words` | The carnet says in words how many shrimp are killed each year, and how, and that breeding females usually have one eyestalk removed. | Le carnet dit avec des mots combien de crevettes sont tuées chaque année, et comment, et qu'on retire en général un pédoncule oculaire aux femelles reproductrices. |
| `teach.true` | True, and made up | Le vrai et l'inventé |
| `teach.true.real` | What the shrimp in the game do, real shrimp do too. It is made simpler. | Ce que font les crevettes du jeu, les vraies le font aussi. C'est simplifié. |
| `teach.true.madeUp` | Made up: three companions with names and a lasting friendship, fear that eases beside them, and hunters and a net that never take anyone on screen. | Ce qui est inventé : trois compagnes qui ont un nom et une amitié qui dure, la peur qui s'apaise à côté d'elles, et des chasseurs et un filet qui ne prennent jamais personne à l'écran. |
| `teach.true.others` | Shrimp have been studied less than crabs. Some facts come from crabs, crayfish or other kinds of shrimp, and the carnet says which. | Les crevettes ont été moins étudiées que les crabes. Certains faits viennent de crabes, d'écrevisses ou d'autres espèces de crevettes, et le carnet dit lesquels. |
| `teach.lessons` | Two lessons of 55 minutes | Deux séances de 55 minutes |
| `teach.minutes` | {n} min | {n} min |
| `teach.one` | The wild life | La vie sauvage |
| `teach.one.before` | Each pupil writes a few lines: what is a shrimp's life like? | Chaque élève écrit quelques lignes : à quoi ressemble la vie d'une crevette ? |
| `teach.one.play` | In pairs, from the title screen. One plays, the other notes what the shrimp feels and how it shows. They swap in the lagoon. | À deux, depuis l'écran titre. L'un joue, l'autre note ce que ressent la crevette et à quoi ça se voit. On échange dans la lagune. |
| `teach.one.after` | Back to the first lines: what would pupils change in them? Then the questions to talk about. | Retour aux premières lignes : qu'est-ce que les élèves y changeraient ? Puis les questions pour en parler. |
| `teach.two` | The farm | L'élevage |
| `teach.two.play` | The farm life, from the link above. It ends on a double page of the carnet, "{lives}". | La vie en élevage, par le lien ci-dessus. Elle finit sur une double page du carnet, « {lives} ». |
| `teach.two.lives` | The double page sets the wild and the farm side by side. Pupils note what is the same and what is not. | La double page met côte à côte la vie sauvage et l'élevage. Les élèves notent ce qui est pareil et ce qui ne l'est pas. |
| `teach.two.facts` | Each pair picks one of the twelve answers below, finds who observed it, in which animal and how, and tells the class. | Chaque binôme choisit une des douze réponses ci-dessous, cherche qui l'a observé, chez quel animal et comment, et le raconte à la classe. |
| `teach.talk` | To talk about | Pour en parler |
| `teach.talk.felt` | What did your shrimp feel? How could you tell? | Qu'a ressenti ta crevette ? À quoi l'as-tu vu ? |
| `teach.talk.needs` | What did she need in the wild? When could she not find it? | De quoi avait-elle besoin dans la nature ? Quand ne le trouvait-elle pas ? |
| `teach.talk.others` | Some facts are about crabs or crayfish. What do they tell us about shrimp, and what do they leave open? | Certains faits parlent de crabes ou d'écrevisses. Que nous disent-ils des crevettes, et que laissent-ils ouvert ? |
| `teach.talk.pain` | What would you want to observe before saying that an animal feels pain? | Que voudrais-tu observer avant de dire qu'un animal ressent la douleur ? |
| `teach.talk.law` | Since 2022, British law has recognised shrimp as sentient. What can a law like that change? | Depuis 2022, la loi britannique reconnaît les crevettes comme des êtres sensibles. Que peut changer une loi comme celle-là ? |
| `teach.talk.madeUp` | What in the game is made up? How would you check? | Qu'est-ce qui est inventé dans le jeu ? Comment le vérifier ? |
| `teach.facts` | Twelve questions and their answers | Douze questions et leurs réponses |
| `teach.facts.intro` | They are the carnet's own. Each answer comes while playing, in the place named under it. | Ce sont celles du carnet. Chaque réponse arrive en jouant, dans le lieu indiqué dessous. |
| `teach.facts.life` | A shrimp's life | La vie d'une crevette |
| `teach.facts.place` | In the game: {place} | Dans le jeu : {place} |
| `teach.sources` | All the game's sources are listed in "{about}", on its title screen. | Toutes les sources du jeu sont dans « {about} », à l'écran titre. |

## Counts

| Group | Lines |
|-------|-------|
| Narration | 76, of which 28 must show |
| Prompts | 14 |
| Small lines | 6 |
| Captions | 12 |
| Mood words | 6 |
| Names | 38 |
| Companions and bonds | 21 |
| Challenges | 23, two texts each |
| Achievements | 24, two texts each |
| Journal | 19 |
| Journal cards | 16, two texts each |
| Sources shown | 14 |
| Menus and settings | 40 |

With the 20 s gap, a life of twenty minutes has room for sixty lines at the very most. In practice a player sees the 28 must lines and perhaps fifteen of the others: about one line every thirty seconds, most of them in the first two chapters.
