import Phaser from 'phaser';
import { labelPlace, type Along, type Band } from '../core/molt/labelPlace';
import { COLORS, GAME_WIDTH, TINTS } from '../config';
import { textStyle } from './text';

/** A few words on a paper tag, with a line to what they name in the picture. Screen pixels. */
export interface PictureLabel {
  text: string;
  alpha: number;
  /** What it names. */
  to: { x: number; y: number };
  /** The side of it the tag would stand on, in radians, and how far its edge. */
  side: number;
  apart: number;
  /** What the tag must not cover. */
  bodies: readonly Along[];
}

interface Shown {
  line: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  /** From what it names to the middle of the tag, chosen as the label comes and kept until it has gone. */
  off: { x: number; y: number } | null;
}

const SIZE = 28;
const TALL = 54;
const PAD = 24;
/** Where the tags may stand: between the top lines and the narration. */
const BAND: Band = { left: 60, right: GAME_WIDTH - 60, top: 170, bottom: 740 };

/**
 * Labels on the picture while the narrator explains what it shows (doc 12,
 * "What shows over play"; T326): dark words on a paper tag, as the aims are,
 * and a pale line that ends in a dot on what is named.
 */
export class PictureLabels {
  private readonly shown: Shown[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** What shows now, for the browser test. */
  get texts(): string[] {
    return this.shown.filter(({ text }) => text.alpha > 0).map(({ text }) => text.text);
  }

  show(labels: readonly PictureLabel[], scale: number): void {
    labels.forEach((label, index) => this.draw(this.at(index), label, scale));
    for (const shown of this.shown.slice(labels.length)) {
      if (shown.text.alpha > 0) shown.line.clear();
      shown.text.setAlpha(0);
      shown.off = null;
    }
  }

  private at(index: number): Shown {
    return (this.shown[index] ??= {
      line: this.scene.add.graphics(),
      text: this.scene.add.text(0, 0, '', textStyle(SIZE, COLORS.ink)).setOrigin(0.5).setAlpha(0),
      off: null,
    });
  }

  private draw(shown: Shown, label: PictureLabel, scale: number): void {
    const { line, text } = shown;
    if (label.alpha === 0) {
      if (text.alpha > 0) line.clear();
      text.setAlpha(0);
      shown.off = null;
      return;
    }
    line.clear();
    text.setAlpha(label.alpha);
    if (text.text !== label.text) text.setText(label.text);
    const size = Math.max(20, SIZE * scale);
    if (text.style.fontSize !== `${size}px`) text.setFontSize(size);
    const w = text.width + PAD * 2;
    const h = TALL * scale;
    const { to } = label;
    if (!shown.off) {
      const at = labelPlace(to, label.side, label.apart, { w, h }, label.bodies, BAND);
      shown.off = { x: at.x - to.x, y: at.y - to.y };
    }
    const x = Phaser.Math.Clamp(to.x + shown.off.x, BAND.left + w / 2, BAND.right - w / 2);
    const y = Phaser.Math.Clamp(to.y + shown.off.y, BAND.top + h / 2, BAND.bottom - h / 2);
    text.setPosition(x, y);
    // From the tag's edge, on the side of what it names.
    const dx = to.x - x;
    const dy = to.y - y;
    const edge = Math.min(w / 2 / Math.max(1, Math.abs(dx)), h / 2 / Math.max(1, Math.abs(dy)), 1);
    line.lineStyle(3 * scale, TINTS.paper, 0.9 * label.alpha);
    line.lineBetween(x + dx * edge, y + dy * edge, to.x, to.y);
    line.fillStyle(TINTS.paper, 0.95 * label.alpha);
    line.fillCircle(to.x, to.y, 6 * scale);
    line.fillStyle(TINTS.paper, 0.9 * label.alpha);
    line.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  }
}
