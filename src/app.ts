import type { Action } from './core/input/actions';
import { ActionState } from './core/input/ActionState';
import { guessLayout, keyLabel } from './core/input/keyLabels';
import { loadSettings, saveSettings, type SettingsV1 } from './core/save/settings';
import type { KeyValueStore } from './core/save/store';
import { LANG_TAGS } from './core/i18n';
import { i18n, t } from './i18n';
import { openBrowserStore } from './platform/browserStore';
import { readLayoutMap } from './platform/keyboardLayout';
import { GamepadSource } from './platform/GamepadSource';
import { KeyboardSource } from './platform/KeyboardSource';
import { SoundOut } from './platform/SoundOut';
import { TouchPad } from './platform/TouchPad';
import { phoneSized, touchOnly } from './platform/device';
import { paintImage } from './art/paintImage';
import { TOUCH_BUTTONS, TOUCH_CORNERS, touchImage } from './data/touch';
import { MADE_SOUNDS, soundFiles } from './data/sounds';
import { PAD_LAYOUT, padMenuName, padNames } from './data/gamepad';
import { PAD, SOUND, TOUCH } from './data/tuning';
import type { Cap } from './ui/KeyCaps';

/** What the player plays with: the last of them used. */
export type Device = 'keys' | 'finger' | 'pad';

/** The keys that say a menu's words, where the player has no gamepad in hand. */
const MENU_KEYS = { accept: 'Enter', back: 'Escape', clear: 'Backspace' } as const;

/** Two wide spaces: what a prompt holds where a button's picture goes. */
export const PICTURE_GAP = '\u2003\u2003';
/** What a stick is asked for, in the first hints. */
const ARROW: Partial<Record<Action, string>> = {
  moveUp: '↑',
  moveDown: '↓',
  moveLeft: '←',
  moveRight: '→',
};

/**
 * The parts of the game that outlive any one scene: settings, storage, the
 * keyboard, the controls for a finger, the gamepad and the sound. Scenes
 * reach them through the `app` export.
 */
class App {
  readonly store: KeyValueStore;
  /** False when the browser will not keep settings after the page closes. */
  readonly persistent: boolean;
  /** Actions for the game to read. Never read keys. */
  readonly actions: ActionState;
  readonly keyboard: KeyboardSource;
  /** The controls on the screen, for a finger (T162). */
  readonly touch: TouchPad;
  /** The gamepad, if there is one (T275). */
  readonly pad: GamepadSource;
  /** The browser's sound. Systems ask it for sounds by name. */
  readonly sound: SoundOut;

  private current: SettingsV1;
  private layout: ReadonlyMap<string, string> | null = null;

  constructor() {
    const opened = openBrowserStore();
    this.store = opened.store;
    this.persistent = opened.persistent;

    this.current = loadSettings(this.store, {
      lang: i18n.lang,
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      hideMode: touchOnly() ? 'toggle' : 'hold',
      textScale: touchOnly() && phoneSized() ? 1.5 : 1,
    });
    i18n.setLang(this.current.lang);

    this.actions = new ActionState(this.current.bindings);
    this.actions.setMode('sense', this.current.senseMode);
    this.actions.setMode('hide', this.current.hideMode);

    this.keyboard = new KeyboardSource(this.actions, {
      bindings: () => this.current.bindings,
      onLetter: (code, letter) => this.rememberLetter(code, letter),
    });
    this.keyboard.attach();
    this.touch = new TouchPad(
      this.actions,
      {
        buttons: TOUCH_BUTTONS,
        corners: TOUCH_CORNERS,
        stick: TOUCH.stick,
        swipe: TOUCH.swipe,
        paint: paintImage,
        label: (action) => t(`action.${action}`),
        menuKey: (key) => this.keyboard.sayMenuKey(key),
        upright: () => this.keyboard.leavePage(),
      },
      touchOnly(),
    );
    this.touch.attach();

    this.sound = new SoundOut(
      soundFiles,
      SOUND,
      this.current.volume,
      (name) => MADE_SOUNDS[name] ?? null,
    );
    this.sound.attach();

    this.pad = new GamepadSource(this.actions, {
      layout: PAD_LAYOUT,
      tuning: PAD,
      menuKey: (key) => this.keyboard.sayMenuKey(key),
      inMenu: () => this.keyboard.inMenu,
      taken: () => this.touch.putAway(),
      pressed: () => {
        if (!this.sound.started) this.sound.unlock();
      },
      lost: () => this.keyboard.leavePage(),
    });
    this.pad.attach();

    void readLayoutMap().then((layout) => {
      this.layout = layout;
    });
  }

  get settings(): Readonly<SettingsV1> {
    return this.current;
  }

  /** What the player used last, for the words that name a key or a button. */
  get device(): Device {
    if (this.pad.used) return 'pad';
    return this.touch.used ? 'finger' : 'keys';
  }

  /** Change settings, apply them and store them. Returns false if storing failed. */
  update(patch: Partial<SettingsV1>): boolean {
    this.current = { ...this.current, ...patch };
    if (patch.bindings) this.actions.setBindings(patch.bindings);
    if (patch.senseMode) this.actions.setMode('sense', patch.senseMode);
    if (patch.hideMode) this.actions.setMode('hide', patch.hideMode);
    if (patch.volume) this.sound.setVolumes(patch.volume);
    if (patch.lang) {
      i18n.setLang(patch.lang);
      document.documentElement.lang = LANG_TAGS[patch.lang];
    }
    return saveSettings(this.store, this.current);
  }

  /** What to print for a key, as it reads on the player's own keyboard. */
  keyName(code: string | null): string {
    if (code === null) return '';
    const numpad = /^Numpad(\d)$/.exec(code);
    if (numpad) return t('key.numpad', { n: numpad[1] ?? '' });
    const nameKey = `key.${code}`;
    return keyLabel(code, {
      named: i18n.has(nameKey) ? { [code]: t(nameKey) } : undefined,
      layout: this.layout,
      observed: this.current.keyLabels,
      guessed: this.layout ? null : guessLayout(navigator.languages, this.current.keyLabels),
    });
  }

  /**
   * The key to show in a prompt for an action: its first slot that has one.
   * For a finger, room for the button's picture, which the HUD lays there
   * (T162). For a gamepad, what is printed on its button (T276).
   */
  actionKey(action: Action): string {
    if (this.pad.used) return this.padButtons(action)[0] ?? '';
    if (this.touch.used) return touchImage(action) ? PICTURE_GAP : (ARROW[action] ?? '');
    const [first, second] = this.current.bindings[action];
    return this.keyName(first ?? second);
  }

  /**
   * Everything that does an action on the device in hand, to be drawn (T307):
   * its keys, the gamepad's buttons, or the picture on the button for a finger.
   * Moving has its own, in `ui/commandKeys.ts`.
   */
  capsOf(action: Action): Cap[] {
    if (this.device === 'keys') {
      return this.current.bindings[action]
        .filter((code) => code !== null)
        .map((code) => ({ kind: 'key', text: this.keyName(code) }));
    }
    if (this.device === 'pad') {
      return this.padButtons(action).map((text) => ({ kind: 'button', text }));
    }
    const image = touchImage(action);
    return image === null ? [] : [{ kind: 'picture', image }];
  }

  /** Whether an action is held or pressed, in a word: Sense and Hide are as the settings say. */
  how(action: Action): string {
    const mode =
      action === 'sense'
        ? this.current.senseMode
        : action === 'hide'
          ? this.current.hideMode
          : action === 'interact'
            ? 'hold'
            : 'toggle';
    return t(mode === 'hold' ? 'how.hold' : 'how.press');
  }

  /** The gamepad's buttons for an action, as printed on it, the one to name first. */
  padButtons(action: Action): string[] {
    const arrow = ARROW[action];
    return arrow ? [arrow] : padNames(action, this.pad.family);
  }

  /** The key, or the gamepad's button, that says a menu's word. */
  menuName(key: keyof typeof MENU_KEYS): string {
    return this.pad.used ? padMenuName(key, this.pad.family) : this.keyName(MENU_KEYS[key]);
  }

  private rememberLetter(code: string, letter: string): void {
    if (this.current.keyLabels[code] === letter) return;
    this.current = {
      ...this.current,
      keyLabels: { ...this.current.keyLabels, [code]: letter },
    };
    saveSettings(this.store, this.current);
  }
}

export const app = new App();
