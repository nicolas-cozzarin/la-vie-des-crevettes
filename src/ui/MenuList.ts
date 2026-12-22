import type Phaser from 'phaser';
import type { MenuKey } from '../core/input/menuKeys';
import { textStyle } from './text';

export interface MenuEntry {
  label: string;
  run: () => void;
}

export interface MenuLook {
  size: number;
  gap: number;
  color: string;
  /** Colour of the line under the chosen entry. */
  marker: number;
}

/** A column of choices. Arrows or the mouse choose, Enter, a click or a tap confirms. */
export class MenuList {
  private readonly texts: Phaser.GameObjects.Text[];
  private readonly marker: Phaser.GameObjects.Graphics;
  private index = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly x: number,
    y: number,
    private readonly entries: readonly MenuEntry[],
    private readonly look: MenuLook,
    /** Called when another entry is chosen, before it is confirmed. */
    private readonly moved?: (index: number) => void,
  ) {
    this.marker = scene.add.graphics();
    this.texts = entries.map((entry, index) => {
      const text = scene.add
        .text(x, y + index * look.gap, entry.label, textStyle(look.size, look.color))
        .setOrigin(0.5);
      // The whole line answers, not only its letters: a finger is wide (T162).
      const zone = scene.add
        .zone(x, y + index * look.gap, Math.max(text.width + 80, look.gap * 5), look.gap)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => this.select(index));
      zone.on('pointerdown', () => {
        this.select(index);
        entry.run();
      });
      return text;
    });
    this.select(0);
  }

  get selected(): number {
    return this.index;
  }

  /** Where the chosen entry stands. */
  get chosen(): { x: number; y: number } | null {
    const text = this.texts[this.index];
    return text ? { x: text.x, y: text.y } : null;
  }

  /** Returns true if the key meant something to the list. */
  handle(key: MenuKey): boolean {
    if (key === 'up') this.select((this.index + this.entries.length - 1) % this.entries.length);
    else if (key === 'down') this.select((this.index + 1) % this.entries.length);
    else if (key === 'accept') this.entries[this.index]?.run();
    else return false;
    return true;
  }

  select(index: number): void {
    if (index !== this.index) this.moved?.(index);
    this.index = index;
    this.texts.forEach((text, at) => text.setAlpha(at === index ? 1 : 0.62));
    const chosen = this.texts[index];
    if (!chosen) return;
    const width = chosen.width + 24;
    this.marker.clear();
    this.marker.fillStyle(this.look.marker, 1);
    this.marker.fillRoundedRect(
      this.x - width / 2,
      chosen.y + chosen.height / 2 + 2,
      width,
      5,
      2.5,
    );
  }
}
