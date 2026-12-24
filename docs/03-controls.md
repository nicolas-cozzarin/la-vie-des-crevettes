# 03. Controls and settings

Status: 2026-12-23. Keyboard (D20), fingers on a phone or tablet (D49), and a gamepad (D55). Default keys confirmed by the author (D21).

## Default bindings

Each action has two keyboard slots.

| Action id | Slot 1 | Slot 2 |
|-----------|--------|--------|
| `moveUp` | W | Arrow up |
| `moveDown` | S | Arrow down |
| `moveLeft` | A | Arrow left |
| `moveRight` | D | Arrow right |
| `tailFlip` | Space | |
| `interact` | E | Enter |
| `sense` | Q | |
| `hide` | Left Shift | C |
| `greet` | F | |
| `journal` | J | Tab |
| `pause` | Escape | P |

## Physical keys, not letters

Bindings are stored by physical key position (`KeyboardEvent.code`), not by the letter printed on the key. On a French AZERTY keyboard the default movement keys are therefore Z Q S D without any setup, and the sense key sits where A is printed.

The settings screen and all prompts show the letter printed on the player's own keyboard. Use `navigator.keyboard.getLayoutMap()` where the browser has it. Elsewhere (Firefox and Safari), show the letter recorded when the key was last pressed. For a key not pressed yet, guess: AZERTY if Q, W, A or Z has already shown it, or, before any of them is pressed, if the browser's first language is the French of France or Belgium. Otherwise the US label (T160).

## Rebinding

Location: Pause > Settings > Controls, and Title > Settings > Controls. Escape goes back to Settings (T95).

The screen lists every action with its two slots.

1. Select a slot with the arrow keys and press Enter, or click it.
2. The slot shows "Press a key".
3. The next key pressed is stored. Escape cancels. Backspace or Delete clears the slot, so these two keys cannot be bound.
4. If the key is already used by another action, the two swap, and a line says so: "E was Eat. Eat is now unbound in slot 1."
5. Changes save at once.

Rules:
- Every action must keep at least one key. Clearing the last one is refused with a short message.
- Escape always opens the pause menu, whatever else is bound, so nobody can lock themselves out.
- Keys the browser owns cannot be bound: F1 to F12, the Windows or Command key, and any combination with Ctrl, Alt or Command.
- "Reset to defaults" restores the table above after a confirmation.
- Presets: "WASD" (movement on the letter keys only, shown as the letters on the player's own keyboard, so "ZQSD" on a French one), "Arrows" (movement on the arrows only), "Left hand" and "Right hand" (every action within reach of one hand).

## Hold or toggle

Sense and Hide are held by default. Each can be switched to toggle (press once to start, again to stop) in settings. A tail flip also ends what was toggled on.

## Prompts

Prompts in the game always show the player's current binding. They never hard-code a key. Example: "Hold [E] to graze", where E is replaced by whatever is bound.

A prompt for an action appears the first three times the action is possible, then stops. While an aim of the story asks for the action, its prompt comes each time (doc 12, "The aim"; T301).

## Lessons

The buttons are taught one at a time, each the first time it is of use (D58, T306). A lesson is a small card at the foot of the picture: the keys, drawn as keys, and a few words. The keys go down as the player presses them. Once it has been done the card turns green with a tick, and goes.

| Lesson | Comes when | Is learned by |
|--------|------------|---------------|
| `steer` | The Drift begins. The player's own larva is lit more brightly meanwhile | Steering for 1 s |
| `grains` | The larva can eat, and green grains are near | Eating three |
| `move` | The mangrove begins | Moving for 1.5 s |
| `eat` | Food is in reach | Eating for 0.8 s |
| `sense` | The story asks for it | Sensing for 0.8 s |
| `hide` | Beside cover, once she has eaten. At once when a hunter is there | Tucking in |
| `burrow` | The story asks for it, on sand | Digging in |
| `greet` | Another shrimp is close enough | Greeting one |
| `dart` | A quiet moment. At once when a hunter chases her in the open | One tail flip |
| `journal`, `pause` | A quiet moment. `pause` first in the light of the Drift | Opening it |

- Doing it unasked counts, so nobody is taught what they already do.
- A lesson stays until it is learned, or until it cannot be done here any more. Those that nothing in the story needs (`steer`, `grains`, `dart`, `journal`, `pause`) go by themselves after 8 to 16 s, and come once more at most, in another place.
- One at a time, with 1.5 s between two. A hunter's lesson takes the place of any other. While a prompt asks for another button, no lesson covers it. While a lesson shows, the prompt waits.
- They come in the free life and in explore mode too, and not on the farm, where each aim brings its own key.
- What has been learned is kept with the life, and the next generation keeps it. "New life" teaches again: it may be someone else's turn.
- For a finger the card shows the picture on the button, and the button lights up. For a gamepad it shows its button.

**All the commands.** The pause menu lists every command beside its lines: its keys, its name and what it is for (T308). It follows the player's own keys, the device in hand, and Hold or Toggle.

A key held to eat goes on to the next patch in reach when one is eaten bare (T309).

## Keyboard behaviour in the page

- The game takes keyboard focus after the player clicks "Play". The same click unlocks audio, which browsers block until a first interaction.
- While the game has focus, bound keys do not scroll or tab the page.
- If the tab loses focus, the game pauses and all held keys are released.
- Menus work with arrows, Enter and Escape. The mouse also works in menus but is never required.

## On a phone or tablet

The whole game can be played with fingers (D49, T162). The controls come over the picture when a finger touches the screen, and from the start on a device that has nothing else. A key press puts them away.

| Control | Where | Does |
|---------|-------|------|
| The stick | Comes up under the left thumb, wherever it lands on the left of the screen | Moves, in any direction. How far the thumb goes makes no difference to the speed, as with the keys |
| Five buttons | Under the right thumb: eat (the largest), tail flip, hide, sense, greet | The same as the keys, pressed or held |
| Pause, the carnet | The top corners | The same as the keys |
| The way back | The top left corner, in the settings, the carnet and About | Escape |

- The buttons carry the painted figures of "What shrimp do", and no words. A prompt shows the button's picture where it would name a key, and the button lights up.
- They are measured in CSS pixels, not in the picture's own, so that they are as wide as a thumb on every screen. They may stand on the dark bands beside the picture.
- On a screen shaped like the picture there is no band, and the corner buttons reach into it. The small line at the top right, and the mood's name and the aim at the top left, then move in beside them (T168, T190).
- The Drift, the tank and the bag have only the stick, pause and the carnet: nothing else is asked for there.
- Menus: a tap on a line chooses it. In the settings, the left arrow of a value lowers it. In the carnet, a slide up or down goes through the entries and a slide sideways turns the page.
- On a device with nothing but its screen, Hide starts as a toggle, since both thumbs are busy, and pushing the stick comes out of it. The list of keys is not offered.
- On a phone, the text starts at 150%, and beginning or continuing a life asks the browser for the whole screen, held sideways. An iPhone's browser does not allow it, and the game goes on in the page.
- A phone held upright is too narrow to read: the game pauses and shows a phone being turned.

## With a gamepad

The whole game can be played with a gamepad, menus and carnet included (D55, T275). Browsers hide a gamepad until one of its buttons is pressed. That press already counts: on the title it begins the game.

| Button, by its place | Xbox | PlayStation | Nintendo | In play | In menus and the carnet |
|----------------------|------|-------------|----------|---------|-------------------------|
| Left stick, or the four arrows | | | | Move, in any direction. How far the stick goes makes no difference to the speed, as with the keys | Choose. Held, it goes on by itself |
| Bottom | A | ✕ | B | Eat / interact | Confirm |
| Right | B | ○ | A | Tail flip | Go back |
| Left | X | □ | Y | Greet | Clears a key, on the Controls screen |
| Top | Y | △ | X | Carnet | Closes the carnet |
| Right trigger, or the button above it | RT, RB | R2, R1 | ZR, R | Sense | The button above it: right, the next page |
| Left trigger, or the button above it | LT, LB | L2, L1 | ZL, L | Hide | The button above it: left, the page before |
| Small, on the right | ☰ | Options | + | Pause | Closes the pause menu and the carnet |
| Small, on the left | | | | Carnet | Closes the carnet |

- A button acts for the game or for the menu that is open when it goes down, never for both. The one that chose Resume does not also eat, and turning a page does not also hide.
- A stick held while a menu opens chooses nothing until it is let go.
- What the player used last is what the texts name: the keys, the buttons as printed on the pad in hand, or for a finger none (T276). A key, a click or a finger puts the pad down, and a button or a clear push of the stick takes it up again. A worn stick that never quite rests takes nothing over.
- Its make is read from the name the browser gives. One that is not known shows the letters of an Xbox pad.
- One pad at a time is read, the one last pressed.
- If the pad in hand goes, by its battery or its cable, the game pauses, as it does when the page loses focus (T277).
- Its buttons cannot be changed in the game. The Controls screen shows what they do, in a third column, while a pad is there.
- Some browsers do not start the sound for a gamepad's button. A line then says how to start it, on the title and at the start of play (T278).
- "Hold or toggle" goes for its buttons too.

## Settings

| Group | Setting | Values | Default |
|-------|---------|--------|---------|
| Language | Language | Français, English, Español | From the browser |
| Controls | Bindings | As above | As above |
| Controls | Sense | Hold, Toggle | Hold |
| Controls | Hide | Hold, Toggle | Hold |
| Sound | Master, Music, Ambience, Effects, Voice | 0 to 100 | 80, 70, 80, 80, 90 |
| Sound | Captions for sounds | On, Off | Off |
| Comfort | Gentle mode (no chases) | On, Off | Off |
| Comfort | Reduced motion | On, Off | From the browser |
| Comfort | Text size | 100%, 125%, 150% | 100% |
| Comfort | Name feelings on screen | On, Off | Off |
| Data | Start over | Button | |

Notes:
- **Captions for sounds** show a short line for sounds that carry meaning: "[a shadow passes]", "[an engine, far off]".
- **Reduced motion** removes camera sway, the shaking and the tumbling as the net passes, the narrowing view when afraid and the blur when cornered. Darkened edges stay.
- **Name feelings on screen** shows the mood as one word in a corner whenever it changes. For players who want the feelings spelled out.

## Input code contract

Game code asks about actions and never about keys.

```ts
export type Action =
  | 'moveUp' | 'moveDown' | 'moveLeft' | 'moveRight'
  | 'tailFlip' | 'interact' | 'sense' | 'hide' | 'greet'
  | 'journal' | 'pause';

export interface ActionInput {
  isDown(action: Action): boolean;
  justPressed(action: Action): boolean;
  justReleased(action: Action): boolean;
  /** Movement as a vector, each axis from -1 to 1, normalised on diagonals. */
  axis(): { x: number; y: number };
}

export type Bindings = Record<Action, [string | null, string | null]>; // KeyboardEvent.code values
```

The keyboard (`KeyboardSource`), the screen (`TouchPad`) and a gamepad (`GamepadSource`) all feed `ActionState`, which is the `ActionInput` the game reads. From the screen and the pad, `axis()` may point any way.
