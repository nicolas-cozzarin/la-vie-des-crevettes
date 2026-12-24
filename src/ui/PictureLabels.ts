import type Phaser from 'phaser';
import { COLORS, GAME_WIDTH, TINTS } from '../config';
import { textStyle } from './text';

/** A few words on a paper tag, with a line to what they name in the picture, in screen pixels. */
export interface PictureLabel {
  text: string;
  alpha: number;
  /** The middle of the tag. */
  x: number;
  y: number;
  /** What it names. */
  to: { x: number; y: number };
}

const SIZE = 28;
const TALL = 54;
const PAD = 24;
/** Pixels the tags keep from the sides, and the band between the top lines and the narration. */
const SIDE = 60;
const TOP = 170;
const BOTTOM = 700;

/**
 * Labels on the picture while the narrator explains what it shows (doc 12,
 * "What shows over play"; T326): dark words on a paper tag, as the aims are,
 * and a pale line that ends in a dot on what is named.
 */
export class PictureLabels {
  private readonly shown: {
    line: Phaser.GameObjects.Graphics;
    text: Phaser.GameObjects.Text;
  }[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** What shows now, for the browser test. */
  get texts(): string[] {
    return this.shown.filter(({ text }) => text.alpha > 0).map(({ text }) => text.text);
  }

  show(labels: readonly PictureLabel[], scale: number): void {
    labels.forEach((label, index) => this.draw(this.at(index), label, scale));
    for (const { line, text } of this.shown.slice(labels.length)) {
      if (text.alpha === 0) continue;
      line.clear();
      text.setAlpha(0);
    }
  }

  private at(index: number) {
    return (this.shown[index] ??= {
      line: this.scene.add.graphics(),
      text: this.scene.add.text(0, 0, '', textStyle(SIZE, COLORS.ink)).setOrigin(0.5).setAlpha(0),
    });
  }

  private draw(
    { line, text }: { line: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text },
    label: PictureLabel,
    scale: number,
  ): void {
    if (label.alpha === 0 && text.alpha === 0) return;
    line.clear();
    text.setAlpha(label.alpha);
    if (label.alpha === 0) return;
    if (text.text !== label.text) text.setText(label.text);
    text.setFontSize(Math.max(20, SIZE * scale));
    const w = text.width + PAD * 2;
    const h = TALL * scale;
    const x = Math.max(SIDE + w / 2, Math.min(GAME_WIDTH - SIDE - w / 2, label.x));
    const y = Math.max(TOP + h / 2, Math.min(BOTTOM - h / 2, label.y));
    text.setPosition(x, y);
    // From the tag's edge, on the side of what it names.
    const dx = label.to.x - x;
    const dy = label.to.y - y;
    const edge = Math.min(w / 2 / Math.max(1, Math.abs(dx)), h / 2 / Math.max(1, Math.abs(dy)), 1);
    line.lineStyle(3 * scale, TINTS.paper, 0.9 * label.alpha);
    line.lineBetween(x + dx * edge, y + dy * edge, label.to.x, label.to.y);
    line.fillStyle(TINTS.paper, 0.95 * label.alpha);
    line.fillCircle(label.to.x, label.to.y, 6 * scale);
    line.fillStyle(TINTS.paper, 0.9 * label.alpha);
    line.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  }
}
