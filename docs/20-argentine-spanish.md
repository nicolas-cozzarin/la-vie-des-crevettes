# 20. Argentine Spanish

Status: written on 2026-12-23 and 24 (D64, T335 to T339). The words are the author's to judge (doc 09, open 143).

The game's third language is Spanish as it is spoken in Argentina, for the menus, the prompts, the aims, the narration, the facts and the carnet. The page for teachers stays in French and English.

## Where it lives

`src/locales/es.json` is its only home. Doc 13 has no column for it. It holds every key of the other two files, but for the texts of the page for teachers: of those, only the button on About.

It is written from the English and the French of a line together. Where they differ, it follows the one that says it more plainly.

## When a line changes

A line added or changed in doc 13 has to be written again in Spanish, in the same commit. `spanish.test.ts` fails until it is.

```
npm run spanish                      the lines to write or to look at again, in the three languages
npm run spanish -- done <key ...>    these lines now say what the others say
npm run spanish -- done all          every line does
```

`tools/spanish/written-from.json` keeps, for each line, a mark of the English and the French it was written from. Do not edit it by hand, and do not mark a line that has not been read.

## How it speaks

- "Vos", with its verbs: *podés, tenés, seguí, buscá, escondete*. "Ustedes" for several. Never *tú, ti, aquí*: *vos, acá*.
- Never *coger*. *Agarrar*.
- A line is understood the first time it is heard, by someone who has not read the English (T189). Say who does what: *Si algo le irrita una antena, un camarón se la frota*, not *Con un irritante en una antena*. Say what a thing is before what happens to it: *Un cangrejo ermitaño vive en un caracol vacío*.
- Short, plain, in the present. What has just happened is in the simple past: *Creciste*, not *Has crecido*.
- The narrator speaks to a female shrimp, and her companions are female: *Estás escondida*. A fact speaks of the species: *un camarón*.
- An aim is an order to "vos": *Buscá comida*. A challenge or a control is an infinitive: *Encontrar un caparazón vacío*.
- Each question opens with "¿". No exclamation mark, as in the other languages.
- Numbers: *440.000 millones*, *1,5 cm*, *95%*. An English billion is *mil millones*, and a trillion is *un billón*.
- A fact keeps the limits its source sets: *unos, hasta, es probable, en algunas granjas* (doc 07).

## Its words

| English | Spanish | Note |
|---------|---------|------|
| shrimp | camarón | Whiteleg shrimp: *camarón patiblanco*, the FAO's name for it |
| tiger prawn, brown shrimp, king prawn | camarón tigre, camarón café, camarón real | |
| crayfish, hermit crab | cangrejo de río, cangrejo ermitaño | The hermit crab's shell is a *caracol* |
| shell, to molt | caparazón, cambiar el caparazón | *Muda* in a fact |
| tail flip | coletazo | *Pegar un coletazo* |
| to sense | oler | |
| to hide, cover | esconderse, reparo | |
| to dig, to burrow | cavar, enterrarse | |
| jellyfish | aguaviva | |
| barnacles | dientes de perro | To check with the author |
| snowy egret | garcita blanca | To check with the author |
| tide pool | poza | |
| farm, pond, tank, hatchery | granja, estanque, tanque, criadero de larvas | |
| gate | compuerta | |
| trawl, its doors | red de arrastre, portones | |
| carnet | cuaderno | |
| settings | configuración | |
| gamepad, stick | joystick, palanca | |

The companions keep their names: Nacre, Brise, Écume.

## Who gets it

A browser set to any Spanish opens the game in this one, and it can be chosen in the settings as "Español". The page says it is `es-AR`, so that a screen reader can take an Argentine voice.

## The voice

The Spanish narrator has an Argentine accent (D64): a gentle grandmother from Buenos Aires, chosen by the author out of five calmer voices (T188). A line whose words change shows as text alone until it is recorded again. `npm run voice -- list es` prints what there is to say, with the numbers in words.
