import type Phaser from 'phaser';
import { CloseView } from '../core/molt/closeView';
import { MoltNotes } from '../core/molt/MoltNotes';
import { sentenceStart } from '../core/narration/sentences';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { MOLT } from '../data/tuning';
import { t } from '../i18n';
import type { PictureLabel } from '../ui/PictureLabels';
import type { Molting } from './Molting';
import type { Narrator } from './Narrator';

/** The lines that explain the shell (doc 13): as it comes off, then the card's fact. */
const LEAVING = 'narr.c1.molt';
const FACT = 'fact.molt';
/** How far from the middle of the two bodies a label stands, in screen pixels. */
const APART = { x: 500, y: 270 };

interface At {
  x: number;
  y: number;
  heading: number;
}

/**
 * The player's molt from close (doc 10, "Molting"; T325, T326): how near the
 * view comes, where it looks, and the two labels that name the old shell and
 * the new one while the narrator explains them.
 */
export class MoltView {
  private readonly close = new CloseView(MOLT.near);
  private readonly notes = new MoltNotes(MOLT.notes);

  constructor(
    private readonly molting: Molting,
    private readonly bodyLengthPx: number,
    private readonly reducedMotion: () => boolean,
  ) {}

  update(dt: number, moving: boolean, narrator: Narrator | null): void {
    const { stage } = this.molting.molt;
    const telling = narrator !== null && (narrator.tells(LEAVING) || narrator.tells(FACT));
    this.close.step(dt, { stage, moving, telling });
    const line = narrator?.showing;
    const second = line === FACT && narrator !== null;
    this.notes.step(dt, {
      line: line === LEAVING ? 'leaving' : line === FACT ? 'fact' : null,
      second: second && narrator.said >= sentenceStart(t(FACT), 1),
      open: this.molting.opened,
      near: this.amount > 0.6,
    });
  }

  /** 0 for the usual view, 1 for the nearest. */
  get amount(): number {
    return this.close.amount;
  }

  get zoom(): number {
    const nearest = this.reducedMotion() ? MOLT.near.reduced : MOLT.near.zoom;
    return 1 + (nearest - 1) * this.amount;
  }

  /** How far the view leaves the body, to have the empty shell in it too. */
  lean(body: At): { x: number; y: number } {
    const shell = this.molting.left;
    if (!shell || this.amount === 0) return { x: 0, y: 0 };
    const middle = this.middle(body, shell);
    return { x: (middle.x - body.x) * this.amount, y: (middle.y - body.y) * this.amount };
  }

  /** The cover over the old shell clears with the one over the body. */
  get clear(): { amount: number; x: number; y: number } | null {
    const shell = this.molting.left;
    return shell && this.amount > 0 ? { amount: this.amount, x: shell.x, y: shell.y } : null;
  }

  /** The labels, where they stand on the screen. */
  labels(body: At, camera: Phaser.Cameras.Scene2D.Camera): PictureLabel[] {
    const shell = this.molting.left;
    if (!shell || (this.notes.old === 0 && this.notes.fresh === 0)) return [];
    const screen = (x: number, y: number) => ({
      x: (x - camera.midPoint.x) * camera.zoom + GAME_WIDTH / 2,
      y: (y - camera.midPoint.y) * camera.zoom + GAME_HEIGHT / 2,
    });
    // The body comes out ahead of the old shell, to its side: each label on its own side.
    const way = shell.heading + shell.side * (Math.PI / 2 - 0.35);
    const middle = this.middle(body, shell);
    const centre = screen(middle.x, middle.y);
    const label = (key: string, alpha: number, side: 1 | -1, of: At, back: number) => {
      const along = back * this.bodyLengthPx * this.molting.growth;
      return {
        text: t(key),
        alpha,
        x: centre.x + Math.cos(way) * APART.x * side,
        y: centre.y + Math.sin(way) * APART.y * side,
        to: screen(of.x + Math.cos(of.heading) * along, of.y + Math.sin(of.heading) * along),
      };
    };
    return [
      label('label.molt.old', this.notes.old, -1, shell, -0.12),
      label('label.molt.new', this.notes.fresh, 1, body, 0.1),
    ];
  }

  private middle(body: At, shell: At): { x: number; y: number } {
    // Of each, its own middle: a little behind where the head joins the abdomen.
    const back = 0.08 * this.bodyLengthPx * this.molting.growth;
    const x =
      (body.x - Math.cos(body.heading) * back + shell.x - Math.cos(shell.heading) * back) / 2;
    const y =
      (body.y - Math.sin(body.heading) * back + shell.y - Math.sin(shell.heading) * back) / 2;
    return { x, y };
  }
}
