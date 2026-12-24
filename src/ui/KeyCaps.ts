import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { COLORS, TINTS } from '../config';
import type { Action } from '../core/input/actions';
import { textStyle } from './text';

/** What stands for an action: a key, a gamepad's button, or a picture for a finger or a stick. */
export type Cap =
  | { kind: 'key' | 'button'; text: string }
  /** `bare`: the picture alone, with no button round it. */
  | { kind: 'picture'; image: string; bare?: true };

/** Keys that belong together: four in a cross, up first, then left, down and right; or a row. */
export interface CapGroup {
  shape: 'cross' | 'row';
  caps: readonly { cap: Cap; action: Action | null }[];
}

/** Between two keys, and between two groups with the word "or" in the middle, as shares of a key. */
const GAP = 0.12;
const APART = 0.3;
/** A round button with a picture is this much larger than a key, so that its picture can be read. */
const PICTURE = 1.4;
/** How far a key stands out from its paper, and goes down when pressed. */
const TALL = 0.08;

interface Drawn {
  action: Action | null;
  face: Phaser.GameObjects.Graphics;
  mark: Phaser.GameObjects.Text | Phaser.GameObjects.Image;
  round: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  down: boolean;
}

/**
 * The keys of an action, drawn as keys (D58, T307): what a lesson shows, and
 * the list of commands in the pause menu. Each goes down as the player presses
 * it. They are laid out from the left, about the middle of their height.
 */
export class KeyCaps {
  readonly width: number;
  readonly height: number;
  private readonly drawn: Drawn[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly parent: Phaser.GameObjects.Container,
    groups: readonly CapGroup[],
    /** The width and height of a key with one letter. */
    private readonly size: number,
    /** The word between two ways to do the same. */
    or: string,
  ) {
    const cross = groups.some((group) => group.shape === 'cross');
    const picture = groups.some((group) =>
      group.caps.some(({ cap }) => cap.kind === 'picture' && !cap.bare),
    );
    this.height = cross ? size * (2 + GAP) : picture ? size * PICTURE : size;
    let x = 0;
    groups.forEach((group, index) => {
      if (index > 0) {
        x += size * APART;
        const word = scene.add
          .text(x, 0, or, textStyle(size * 0.46, COLORS.inkSoft))
          .setOrigin(0, 0.5);
        parent.add(word);
        x += word.width + size * APART;
      }
      x += group.shape === 'cross' ? this.layCross(group, x) : this.layRow(group, x);
    });
    this.width = x;
  }

  /** Shows which keys are down now. */
  light(isDown: (action: Action) => boolean): void {
    for (const one of this.drawn) {
      const down = one.action !== null && isDown(one.action);
      if (down === one.down) continue;
      one.down = down;
      this.draw(one);
    }
  }

  private layRow(group: CapGroup, from: number): number {
    let x = from;
    for (const { cap, action } of group.caps) {
      if (x > from) x += this.size * GAP;
      x += this.add(cap, action, x, 0).w;
    }
    return x - from;
  }

  private layCross(group: CapGroup, from: number): number {
    const { size } = this;
    const step = size * (1 + GAP);
    const up = -step / 2;
    const places = [
      [1, up],
      [0, up + step],
      [1, up + step],
      [2, up + step],
    ] as const;
    group.caps.forEach(({ cap, action }, index) => {
      const [column, y] = places[index] ?? [0, 0];
      this.add(cap, action, from + column * step, y, size);
    });
    return 3 * size + 2 * size * GAP;
  }

  /** One key, its left edge at x and its middle at y. In a cross, a long name shrinks to its key. */
  private add(cap: Cap, action: Action | null, x: number, y: number, most?: number): Drawn {
    const { scene, size } = this;
    const face = scene.add.graphics();
    let mark: Drawn['mark'];
    let w = size;
    let h = size;
    if (cap.kind === 'picture') {
      if (!cap.bare) w = h = size * PICTURE;
      const wide = cap.bare ? size * 0.9 : w * 0.76;
      mark = scene.add.image(0, 0, ensureTexture(scene, cap.image)).setDisplaySize(wide, wide);
    } else {
      const text = scene.add
        .text(0, 0, cap.text, textStyle(size * 0.52, COLORS.ink))
        .setOrigin(0.5);
      const room = size * 0.5;
      if (most === undefined) w = Math.max(size, text.width + room);
      else if (text.width > most - room * 0.5) text.setScale((most - room * 0.5) / text.width);
      mark = text;
    }
    const round = cap.kind !== 'key';
    const one: Drawn = { action, face, mark, round, x, y, w, h, down: false };
    face.setVisible(cap.kind !== 'picture' || !cap.bare);
    this.parent.add([face, mark]);
    this.drawn.push(one);
    this.draw(one);
    return one;
  }

  private draw({ face, mark, round, x, y, w, h: whole, down }: Drawn): void {
    const { size } = this;
    const tall = size * TALL;
    const sunk = down ? tall * 0.8 : 0;
    const h = whole - tall;
    const top = y - whole / 2 + sunk;
    const corner = round ? h / 2 : size * 0.18;
    face.clear();
    // The side of the key, under its face.
    face.fillStyle(TINTS.ink, 0.5);
    face.fillRoundedRect(x, y - whole / 2 + tall, w, h, corner);
    face.fillStyle(down ? TINTS.paleGreen : 0xffffff, 1);
    face.lineStyle(Math.max(2, size * 0.04), TINTS.ink, 0.75);
    face.fillRoundedRect(x, top, w, h, corner);
    face.strokeRoundedRect(x, top, w, h, corner);
    mark.setPosition(x + w / 2, top + h / 2);
  }
}
