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
/** How far a label's edge stands from what it names, in BL as seen. */
const APART = 0.42;
/** Half as wide as a body with its legs, and as the shell of the head alone, in BL. */
const WIDE = { body: 0.18, lid: 0.09 };
/** Screen pixels the two bodies stand above the middle, clear of the narration. */
const ABOVE = 70;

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

  /**
   * How far the view leaves the body: to have the empty shell in it too, and
   * both above the narration. `zoom`: the camera's.
   */
  lean(body: At, zoom: number): { x: number; y: number } {
    const shell = this.molting.left;
    if (this.amount === 0) return { x: 0, y: 0 };
    // Where the two will lie, from the start, so that the view is still while she comes out.
    const middle = shell ? this.middle(shell.end ?? body, shell) : body;
    return {
      x: (middle.x - body.x) * this.amount,
      y: (middle.y - body.y + ABOVE / zoom) * this.amount,
    };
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
    const bl = this.bodyLengthPx * this.molting.growth;
    /** A point of a body, in BL along it from where the abdomen begins, and across. */
    const on = (of: At, along: number, across = 0) => {
      const cos = Math.cos(of.heading);
      const sin = Math.sin(of.heading);
      return screen(
        of.x + (cos * along - sin * across) * bl,
        of.y + (sin * along + cos * across) * bl,
      );
    };
    const wide = (share: number) => share * bl * camera.zoom;
    const { ahead, aside } = MOLT.lid;
    const lid = -shell.side * aside;
    const out = shell.end ?? body;
    const bodies = [
      { from: on(shell, 0.4), to: on(shell, -0.55), wide: wide(WIDE.body) },
      { from: on(shell, ahead, lid), to: on(shell, ahead + 0.3, lid * 1.6), wide: wide(WIDE.lid) },
      { from: on(out, 0.4), to: on(out, -0.55), wide: wide(WIDE.body) },
    ];
    // The body comes out to one side of the old shell: each label on its own, outer side.
    const label = (key: string, alpha: number, of: At, along: number, outer: number) => ({
      text: t(key),
      alpha,
      to: on(of, along),
      side: of.heading + outer * (Math.PI / 2),
      apart: APART * bl * camera.zoom,
      bodies,
    });
    return [
      label('label.molt.old', this.notes.old, shell, -0.12, -shell.side),
      label('label.molt.new', this.notes.fresh, body, 0.1, shell.side),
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
