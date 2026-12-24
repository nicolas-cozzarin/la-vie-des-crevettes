import type Phaser from 'phaser';
import { app, type Device } from '../app';
import { COLORS, FONTS } from '../config';
import type { Action } from '../core/input/actions';
import { t } from '../i18n';
import { actionKeys, moveKeys } from './commandKeys';
import { KeyCaps, type CapGroup } from './KeyCaps';
import { textStyle } from './text';

/** Every command, by the end of its key `command.<id>` (doc 13), the ones used most first. */
const COMMANDS: readonly { id: string; action: Action | null }[] = [
  { id: 'move', action: null },
  { id: 'eat', action: 'interact' },
  { id: 'sense', action: 'sense' },
  { id: 'hide', action: 'hide' },
  { id: 'dart', action: 'tailFlip' },
  { id: 'greet', action: 'greet' },
  { id: 'journal', action: 'journal' },
  { id: 'pause', action: 'pause' },
];

/** At the usual text size: a key, a command's name, what it does, and the space round them. */
const KEY = 42;
const NAME = 32;
const NOTE = 25;
const PAD = { x: 56, top: 128, foot: 34 };
const BETWEEN = 40;
/** The least space between two rows. */
const ROW = 14;
/** The text is made smaller, a step at a time, until every row has room. */
const STEP = 0.05;
const LEAST = 0.8;

/**
 * All the commands on one page (D58, T308): the keys of each, drawn as keys,
 * its name and what it is for. For a gamepad its buttons, and for a finger
 * the pictures on the buttons. Drawn again when another device is taken up.
 */
export class CommandList {
  private readonly page: Phaser.GameObjects.Container;
  private device: Device;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly paper: { x: number; y: number; w: number; h: number },
  ) {
    scene.add
      .text(
        paper.x + paper.w / 2,
        paper.y + 66,
        t('pause.controls'),
        textStyle(52, COLORS.ink, FONTS.title),
      )
      .setOrigin(0.5);
    this.page = scene.add.container(0, 0);
    this.device = app.device;
    this.draw();
  }

  update(): void {
    if (app.device === this.device) return;
    this.device = app.device;
    this.draw();
  }

  private draw(): void {
    for (let scale = app.settings.textScale; ; scale -= STEP) {
      this.page.removeAll(true);
      if (this.lay(scale) || scale - STEP < LEAST) return;
    }
  }

  /** Lays every row at this text size. False if they are taller than the paper. */
  private lay(scale: number): boolean {
    const { scene, page, paper } = this;
    const rows = COMMANDS.map(({ id, action }) => {
      const box = scene.add.container(0, 0);
      page.add(box);
      const groups: CapGroup[] = action === null ? moveKeys() : actionKeys(action);
      const caps = new KeyCaps(scene, box, groups, KEY * Math.min(scale, 1.3), t('lesson.or'));
      const how = action === null ? undefined : { how: app.how(action) };
      return { id, how, box, caps };
    });
    const keys = Math.max(...rows.map(({ caps }) => caps.width));
    const left = paper.x + PAD.x;
    const wordsX = left + keys + BETWEEN;
    const room = paper.x + paper.w - PAD.x - wordsX;
    const lines = rows.map(({ id, how, box, caps }) => {
      const name = scene.add.text(wordsX, 0, t(`command.${id}`), {
        ...textStyle(NAME * scale, COLORS.ink),
        fontStyle: 'bold',
      });
      const note = scene.add.text(0, 0, t(`command.${id}.note`, how), {
        ...textStyle(NOTE * scale, COLORS.inkSoft),
        wordWrap: { width: room },
      });
      page.add([name, note]);
      return { box, caps, name, note, height: Math.max(caps.height, name.height + note.height) };
    });
    const tall = lines.reduce((sum, { height }) => sum + height, 0);
    const space = (paper.h - PAD.top - PAD.foot - tall) / (lines.length - 1);
    let y = paper.y + PAD.top;
    for (const { box, caps, name, note, height } of lines) {
      const middle = y + height / 2;
      // The keys stand at the right of their column, next to their words.
      box.setPosition(wordsX - BETWEEN - caps.width, middle);
      const top = middle - (name.height + note.height) / 2;
      name.setY(top);
      note.setPosition(wordsX, top + name.height);
      y += height + Math.max(0, space);
    }
    return space >= ROW;
  }
}
