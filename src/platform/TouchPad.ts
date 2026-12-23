import type { Action } from '../core/input/actions';
import type { ActionState } from '../core/input/ActionState';
import type { MenuKey } from '../core/input/menuKeys';
import type { Box } from '../core/input/moveIn';
import { readStick, type StickTuning } from '../core/input/stick';
import { Swipe, type SwipeTuning } from '../core/input/swipe';
import type { TouchMode } from '../core/input/touchMode';

export interface TouchPadButton {
  action: Action;
  image: string;
  right: number;
  bottom: number;
  size: number;
}

export interface TouchPadOptions {
  buttons: readonly TouchPadButton[];
  corners: { pause: string; journal: string };
  stick: StickTuning & { size: number; restX: number; restBottom: number };
  swipe: SwipeTuning;
  /** Paints a picture by name. */
  paint: (name: string) => HTMLCanvasElement;
  /** An action's name, for a screen reader. */
  label: (action: Action) => string;
  menuKey: (key: MenuKey) => void;
  /** The phone is held upright, too narrow to play: the game waits. */
  upright: () => void;
}

/** Held upright and narrower than this, in CSS pixels, the picture is too small to read. */
const NARROW = 600;

const STYLE = `
.touch { position: fixed; inset: 0; pointer-events: none; user-select: none;
  -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
.touch[hidden], .touch [hidden] { display: none !important; }
.touch button, .touch .touch-move { position: absolute; pointer-events: auto; touch-action: none; }
.touch button { padding: 0; border: 0; border-radius: 50%; background: rgba(246, 241, 228, 0.74);
  transition: background-color 0.25s, box-shadow 0.25s; }
.touch button canvas { width: 78%; height: 78%; margin: auto; display: block; pointer-events: none; }
.touch button.held { background: rgba(191, 230, 216, 0.95); }
.touch button.asked { background: rgba(246, 241, 228, 0.95); box-shadow: 0 0 0 4px rgba(191, 230, 216, 0.75); }
.touch .touch-move { left: 0; top: 76px; bottom: 0; width: 44%; }
.touch .touch-stick { position: absolute; border-radius: 50%; background: rgba(246, 241, 228, 0.32);
  opacity: 0.75; transform: translate(-50%, -50%); pointer-events: none; }
.touch .touch-stick.held { opacity: 1; }
.touch .touch-stick canvas { width: 100%; height: 100%; display: block; }
.touch .touch-knob { position: absolute; left: 50%; top: 50%; width: 44%; height: 44%;
  margin: -22%; border-radius: 50%; background: rgba(246, 241, 228, 0.9); }
.touch .touch-turn { position: absolute; inset: 0; pointer-events: auto; background: #f6f1e4;
  display: flex; align-items: center; justify-content: center; }
.touch .touch-turn canvas { width: 220px; height: 220px; }
`;

/**
 * The controls for a finger (doc 03, "On a phone or tablet"; T162): a stick
 * that comes up where the left thumb does, painted buttons under the right,
 * and in menus a way back. They lie on the page over the game's picture, so
 * they keep the size of a thumb on every screen and may use the bands beside
 * the picture. They feed `ActionState` as the keyboard does: the game itself
 * does not know which was used.
 *
 * They show once a finger touches the screen and go when a key is pressed.
 */
export class TouchPad {
  private root: HTMLElement | null = null;
  private readonly faces = new Map<Action, HTMLElement>();
  /** Where the shown buttons stand, measured only when they change. */
  private readonly boxes = new Map<Action, Box>();
  private stick: HTMLElement | null = null;
  private knob: HTMLElement | null = null;
  private move: HTMLElement | null = null;
  private back: HTMLElement | null = null;
  private turn: HTMLElement | null = null;
  private now: TouchMode = 'off';
  private inUse: boolean;
  private stickPointer: number | null = null;
  private stickFrom = { x: 0, y: 0 };
  private swiping: { pointer: number; x: number; y: number; swipe: Swipe } | null = null;

  constructor(
    private readonly state: ActionState,
    private readonly options: TouchPadOptions,
    /** Whether the device has nothing but its screen, so that the controls show from the start. */
    alone: boolean,
  ) {
    this.inUse = alone;
  }

  attach(): void {
    window.addEventListener('pointerdown', this.onAnyDown, true);
    window.addEventListener('pointermove', this.onAnyMove, true);
    window.addEventListener('pointerup', this.onAnyUp, true);
    window.addEventListener('pointercancel', this.onAnyUp, true);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onResize);
    this.show();
  }

  /** Whether the player is using a finger, for the words that name a key. */
  get used(): boolean {
    return this.inUse;
  }

  /** The player has taken up something else, such as a gamepad: the controls go, as they do for a key. */
  putAway(): void {
    this.use(false);
  }

  /** Where an action's button stands on the page now, or null while it does not show. */
  boxOf(action: Action): Box | null {
    return this.boxes.get(action) ?? null;
  }

  /** Told on every frame what is on the screen. */
  setMode(mode: TouchMode): void {
    if (mode === this.now) return;
    this.now = mode;
    this.letGo();
    this.show();
  }

  /** Lights the button a prompt speaks of, or none. */
  ask(action: Action | null): void {
    for (const [one, face] of this.faces) face.classList.toggle('asked', one === action);
  }

  // The first finger brings the controls, and a key takes them away.

  private readonly onAnyDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') return;
    this.use(true);
    if (this.now !== 'book' || this.swiping) return;
    this.swiping = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      swipe: new Swipe(this.options.swipe),
    };
  };

  private readonly onAnyMove = (event: PointerEvent): void => {
    const swiping = this.swiping;
    if (!swiping || event.pointerId !== swiping.pointer) return;
    const keys = swiping.swipe.to(event.clientX - swiping.x, event.clientY - swiping.y);
    for (const key of keys) this.options.menuKey(key);
  };

  private readonly onAnyUp = (event: PointerEvent): void => {
    if (event.pointerId === this.swiping?.pointer) this.swiping = null;
  };

  private readonly onKey = (): void => this.use(false);

  private use(on: boolean): void {
    if (on === this.inUse) return;
    this.inUse = on;
    if (!on) this.letGo();
    this.show();
  }

  private letGo(): void {
    this.swiping = null;
    this.dropStick();
    for (const [action, face] of this.faces) {
      if (!face.classList.contains('held')) continue;
      face.classList.remove('held');
      this.state.release(action);
    }
  }

  // The page's elements, made when first needed.

  private readonly onResize = (): void => this.show();

  private show(): void {
    this.boxes.clear();
    if (!this.inUse) {
      if (this.root) this.root.hidden = true;
      return;
    }
    const root = this.root ?? this.build();
    root.hidden = false;
    const playing = this.now === 'steer' || this.now === 'play';
    for (const [action, face] of this.faces) {
      const corner = action === 'pause' || action === 'journal';
      face.hidden = !(this.now === 'play' || (playing && corner));
      // The language may have changed since.
      face.setAttribute('aria-label', this.options.label(action));
      if (!face.hidden) this.boxes.set(action, face.getBoundingClientRect());
    }
    if (this.move) this.move.hidden = !playing;
    if (this.back) this.back.hidden = this.now !== 'menu' && this.now !== 'book';
    const upright = window.innerHeight > window.innerWidth && window.innerWidth < NARROW;
    if (!this.turn || this.turn.hidden === !upright) return;
    this.turn.hidden = !upright;
    if (!upright) return;
    this.letGo();
    this.options.upright();
  }

  private build(): HTMLElement {
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.append(style);
    const root = document.createElement('div');
    root.className = 'touch';
    // A long press must not open the browser's own menu.
    root.addEventListener('contextmenu', (event) => event.preventDefault());

    this.move = this.buildStick();
    root.append(this.move);
    for (const button of this.options.buttons) {
      const { action, image, right, bottom, size } = button;
      const face = this.buildButton(action, image, size);
      face.style.right = `calc(${right - size / 2}px + env(safe-area-inset-right))`;
      face.style.bottom = `calc(${bottom - size / 2}px + env(safe-area-inset-bottom))`;
      root.append(face);
    }
    const corner = (face: HTMLElement, side: 'left' | 'right') => {
      face.style.top = 'calc(10px + env(safe-area-inset-top))';
      face.style[side] = `calc(12px + env(safe-area-inset-${side}))`;
      root.append(face);
    };
    corner(this.buildButton('pause', this.options.corners.pause, 52), 'left');
    corner(this.buildButton('journal', this.options.corners.journal, 52), 'right');

    this.back = this.buildFace('touch.back', 52);
    this.back.dataset.touch = 'back';
    this.back.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.options.menuKey('back');
    });
    corner(this.back, 'left');

    this.turn = document.createElement('div');
    this.turn.className = 'touch-turn';
    this.turn.hidden = true;
    this.turn.append(this.options.paint('touch.turn'));
    root.append(this.turn);

    document.body.append(root);
    this.root = root;
    return root;
  }

  private buildFace(image: string, size: number): HTMLButtonElement {
    const face = document.createElement('button');
    face.type = 'button';
    face.tabIndex = -1;
    face.style.width = `${size}px`;
    face.style.height = `${size}px`;
    face.append(this.options.paint(image));
    return face;
  }

  private buildButton(action: Action, image: string, size: number): HTMLElement {
    const face = this.buildFace(image, size);
    face.dataset.touch = action;
    face.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      // The finger may slide off the button and still hold it.
      face.setPointerCapture(event.pointerId);
      face.classList.add('held');
      this.state.press(action);
    });
    const up = (): void => {
      if (!face.classList.contains('held')) return;
      face.classList.remove('held');
      this.state.release(action);
    };
    face.addEventListener('pointerup', up);
    face.addEventListener('pointercancel', up);
    this.faces.set(action, face);
    return face;
  }

  private buildStick(): HTMLElement {
    const { size } = this.options.stick;
    const move = document.createElement('div');
    move.className = 'touch-move';
    move.dataset.touch = 'move';
    const stick = document.createElement('div');
    stick.className = 'touch-stick';
    stick.style.width = `${size}px`;
    stick.style.height = `${size}px`;
    const knob = document.createElement('div');
    knob.className = 'touch-knob';
    stick.append(this.options.paint('touch.stick'), knob);
    move.append(stick);
    this.stick = stick;
    this.knob = knob;
    move.addEventListener('pointerdown', (event) => {
      if (this.stickPointer !== null) return;
      event.preventDefault();
      move.setPointerCapture(event.pointerId);
      this.stickPointer = event.pointerId;
      this.stickFrom = { x: event.clientX, y: event.clientY };
      const box = move.getBoundingClientRect();
      stick.style.left = `${event.clientX - box.left}px`;
      stick.style.top = `${event.clientY - box.top}px`;
      stick.classList.add('held');
    });
    move.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.stickPointer) return;
      const { axis, knob: at } = readStick(
        event.clientX - this.stickFrom.x,
        event.clientY - this.stickFrom.y,
        this.options.stick,
      );
      knob.style.transform = `translate(${at.x}px, ${at.y}px)`;
      this.state.steer(axis.x, axis.y);
    });
    const up = (event: PointerEvent): void => {
      if (event.pointerId === this.stickPointer) this.dropStick();
    };
    move.addEventListener('pointerup', up);
    move.addEventListener('pointercancel', up);
    this.dropStick();
    return move;
  }

  /** The stick goes back to where it waits. */
  private dropStick(): void {
    this.stickPointer = null;
    this.state.steer(0, 0);
    if (!this.stick || !this.knob) return;
    const { restX, restBottom } = this.options.stick;
    this.stick.classList.remove('held');
    this.stick.style.left = `calc(${restX}px + env(safe-area-inset-left))`;
    this.stick.style.top = `calc(100% - ${restBottom}px - env(safe-area-inset-bottom))`;
    this.knob.style.transform = '';
  }
}
