import type { NoteId } from '../../core/journal/fieldNotes';
import type { Painter, Point } from '../paint';
import { painter, WASH, type Mark, type Pen } from './icons';

/**
 * The small pencil figures of "What shrimp do" (doc 18; T130), one for each
 * entry, in the journal's hand: a shrimp seen from above and one or two marks
 * that say what it does. Never curled (rule 8), never eating anything but
 * plants (rule 1).
 */
const TAU = Math.PI * 2;
const UP = -Math.PI / 2;

function figure(seed: number, mark: Mark): Painter {
  return painter(192, 0.05, seed, mark);
}

const pt = (x: number, y: number): Point => ({ x, y });

/** A straight stroke with a small head at its end. */
function arrow(pen: Pen, from: Point, to: Point, weight = 0.9): void {
  pen.line([from, to], weight);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  for (const side of [-1, 1]) {
    const back = angle + Math.PI - side * 0.5;
    pen.line([to, pt(to.x + Math.cos(back) * 0.13, to.y + Math.sin(back) * 0.13)], weight);
  }
}

/** The bed: a low wavy line. */
function bed(pen: Pen, y: number): void {
  pen.wave(y, -0.82, 0.82, 0.025);
}

/** A hollow arch of root, as cover is drawn. */
function arch(pen: Pen, x: number, y: number, r: number): void {
  pen.arc(x, y, r, Math.PI, TAU, 1.3);
}

/** A few dots of food. */
function crumbs(pen: Pen, x: number, y: number): void {
  pen.washDisc(x, y, 0.16, WASH.taste, 0.6);
  for (const [dx, dy] of [
    [0, 0],
    [0.09, 0.05],
    [-0.08, 0.06],
    [0.04, -0.08],
    [-0.05, -0.06],
  ] as const) {
    pen.dot(x + dx, y + dy, 0.022);
  }
}

/** A sea anemone from above: a ring and its tentacles. */
function anemone(pen: Pen, x: number, y: number, r: number): void {
  pen.washDisc(x, y, r, WASH.escape, 0.4);
  pen.arc(x, y, r * 0.45, 0, TAU, 0.8);
  for (let index = 0; index < 9; index++) {
    const angle = (index / 9) * TAU;
    pen.line(
      [
        pt(x + Math.cos(angle) * r * 0.5, y + Math.sin(angle) * r * 0.5),
        pt(x + Math.cos(angle + 0.2) * r, y + Math.sin(angle + 0.2) * r),
      ],
      0.6,
    );
  }
}

const FIGURES: Record<NoteId, Mark> = {
  // Legs down on the bed.
  walk: (pen) => {
    pen.shrimp(0, -0.12, 1.1, 0, WASH.life);
    for (const x of [-0.12, 0, 0.12, 0.24]) {
      pen.line([pt(x, 0.0), pt(x - 0.06, 0.28)], 0.7);
    }
    bed(pen, 0.34);
  },
  // Off the bed, the swimming legs beating under the tail.
  swim: (pen) => {
    pen.shrimp(0, -0.22, 1.1, 0, WASH.curiosity);
    for (const x of [-0.32, -0.2, -0.08]) pen.arc(x, -0.06, 0.07, 0.3, 2.6, 0.7);
    pen.wave(0.32, -0.6, 0.6, 0.04);
    pen.wave(0.5, -0.35, 0.35, 0.03);
  },
  // The fan open, thrown backward: the lines are where it was.
  tailFlip: (pen) => {
    pen.shrimp(-0.2, 0, 0.95, 0, WASH.escape, false);
    pen.fan(-0.44, 0, 0.32, Math.PI, 1);
    for (const y of [-0.16, 0, 0.16]) pen.line([pt(0.42, y), pt(0.82, y)], 0.8);
  },
  // Facing into the water, holding on.
  holdCurrent: (pen) => {
    pen.shrimp(0.2, -0.05, 0.95, Math.PI, WASH.life);
    for (const y of [-0.32, -0.05, 0.22]) arrow(pen, pt(-0.88, y), pt(-0.48, y), 0.7);
    bed(pen, 0.4);
  },
  // Up in the water, going where it goes.
  rideTide: (pen) => {
    pen.shrimp(-0.05, -0.28, 0.9, 0, WASH.curiosity);
    pen.wave(0.12, -0.85, 0.85, 0.1);
    arrow(pen, pt(-0.5, 0.48), pt(0.55, 0.48));
  },
  // The short antennae, close up, flicking.
  flick: (pen) => {
    pen.shrimp(0, 0.42, 1.0, UP, WASH.curiosity, false);
    for (const side of [-1, 1]) {
      pen.line([pt(side * 0.04, -0.08), pt(side * 0.16, -0.32)], 0.8);
      pen.line([pt(side * 0.16, -0.32), pt(side * 0.2, -0.46)], 0.7);
      pen.arc(
        side * 0.22,
        -0.4,
        0.14,
        side > 0 ? -1.2 : Math.PI + 1.2,
        side > 0 ? 0.2 : Math.PI - 0.2,
        0.5,
      );
    }
  },
  // Picking at a patch of algae.
  pick: (pen) => {
    crumbs(pen, 0.38, -0.4);
    pen.shrimp(-0.15, 0.18, 0.95, -Math.PI / 4, WASH.life);
  },
  // Its own food: the patch washed in the colour of company.
  favourite: (pen) => {
    pen.washDisc(0.3, -0.35, 0.3, WASH.company, 0.55);
    crumbs(pen, 0.3, -0.35);
    pen.shrimp(-0.18, 0.2, 0.95, -Math.PI / 4, WASH.life);
  },
  // An antenna drawn through the bent front legs.
  clean: (pen) => {
    pen.line([pt(-0.75, 0.55), pt(-0.2, 0.05), pt(0.25, -0.3), pt(0.75, -0.62)], 0.8);
    pen.arc(-0.05, -0.05, 0.2, 0.4, 3.6, 1.2);
    for (const at of [0.35, 0.5]) {
      pen.line([pt(at, -0.28 - (at - 0.35)), pt(at + 0.06, -0.18 - (at - 0.35))], 0.6);
    }
  },
  // The old shell left behind, the new one beside it.
  molt: (pen) => {
    pen.shrimp(-0.25, 0.12, 0.95, UP);
    pen.shrimp(0.28, -0.05, 0.95, UP, WASH.life);
  },
  // Soft and pale, under a root.
  hideSoft: (pen) => {
    arch(pen, 0, 0.42, 0.72);
    pen.shrimp(0, 0.2, 0.8, 0, [236, 230, 214], false);
    bed(pen, 0.44);
  },
  // Under the sand, only the eyes and antennae out.
  burrow: (pen) => {
    pen.wave(0.05, -0.82, 0.82, 0.03);
    pen.dot(-0.07, -0.02, 0.04);
    pen.dot(0.07, -0.02, 0.04);
    pen.antennae(0, -0.04, 0.6, UP, 0.4);
    for (const [x, y] of [
      [-0.5, 0.3],
      [-0.2, 0.42],
      [0.15, 0.32],
      [0.45, 0.45],
      [0.62, 0.25],
      [-0.65, 0.5],
    ] as const) {
      pen.dot(x, y, 0.018);
    }
  },
  // Asleep by day on the sand, the antennae laid back past the tail.
  sleep: (pen) => {
    pen.arc(0.6, -0.6, 0.11, 0, TAU, 0.8);
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * TAU;
      const from = pt(0.6 + Math.cos(angle) * 0.17, -0.6 + Math.sin(angle) * 0.17);
      const to = pt(0.6 + Math.cos(angle) * 0.25, -0.6 + Math.sin(angle) * 0.25);
      pen.line([from, to], 0.5);
    }
    pen.shrimp(0.05, 0.08, 0.9, 0, WASH.life, false);
    pen.antennae(0.46, 0.08, 1.15, Math.PI, 0.12);
    bed(pen, 0.3);
    for (const [x, y] of [
      [-0.55, 0.5],
      [-0.2, 0.58],
      [0.2, 0.48],
      [0.55, 0.56],
    ] as const) {
      pen.dot(x, y, 0.018);
    }
  },
  // Still as a stone.
  freeze: (pen) => {
    pen.shrimp(0, 0.08, 0.95, UP, WASH.escape);
    for (const side of [-1, 1]) {
      for (const dx of [0.36, 0.46]) pen.line([pt(side * dx, -0.2), pt(side * dx, 0.3)], 0.6);
    }
  },
  // Tucked under a root.
  hide: (pen) => {
    arch(pen, 0, 0.42, 0.72);
    arch(pen, 0, 0.42, 0.56);
    pen.shrimp(0, 0.22, 0.8, 0, WASH.life, false);
  },
  // A jolt.
  startle: (pen) => {
    pen.shrimp(0, 0.12, 0.9, UP, WASH.escape);
    for (let index = 0; index < 6; index++) {
      const angle = -Math.PI / 2 + (index - 2.5) * 0.42;
      pen.line(
        [
          pt(Math.cos(angle) * 0.6, 0.05 + Math.sin(angle) * 0.6),
          pt(Math.cos(angle) * 0.78, 0.05 + Math.sin(angle) * 0.78),
        ],
        0.8,
      );
    }
  },
  // Near cover, watching all round.
  wary: (pen) => {
    arch(pen, -0.38, 0.6, 0.36);
    pen.shrimp(0.15, 0.28, 0.8, UP, WASH.escape);
    pen.arc(0.15, -0.1, 0.32, -2.6, -0.5, 0.6);
    pen.arc(0.15, -0.1, 0.5, -2.5, -0.6, 0.5);
  },
  // Going round the place that hurt.
  keepAway: (pen) => {
    anemone(pen, -0.45, 0.25, 0.32);
    pen.line([pt(-0.55, -0.45), pt(-0.05, -0.35), pt(0.2, -0.05)], 0.5);
    pen.shrimp(0.42, 0.2, 0.75, Math.PI / 3, WASH.life);
  },
  // A leaf's shadow slides over; the shrimp goes on grazing.
  stopMinding: (pen) => {
    const shade: Point[] = [];
    for (let index = 0; index < 14; index++) {
      const angle = (index / 14) * Math.PI * 2;
      shade.push(pt(-0.05 + Math.cos(angle) * 0.46, 0.18 + Math.sin(angle) * 0.2));
    }
    pen.wash(shade, WASH.escape, 0.3);
    const leaf = [pt(-0.75, -0.55), pt(-0.45, -0.78), pt(-0.05, -0.8), pt(-0.3, -0.55)];
    pen.wash(leaf, WASH.taste);
    pen.line(leaf, 0.8, true);
    arrow(pen, pt(0.1, -0.68), pt(0.55, -0.68), 0.6);
    pen.shrimp(0, 0.2, 0.85, 0, WASH.life);
    bed(pen, 0.55);
  },
  // Antenna to antenna.
  touch: (pen) => {
    pen.shrimp(-0.38, 0.22, 0.8, -Math.PI / 3, WASH.company, false);
    pen.shrimp(0.38, 0.22, 0.8, -Math.PI + Math.PI / 3, WASH.company, false);
    pen.line([pt(-0.18, -0.12), pt(-0.06, -0.42), pt(0.04, -0.62)], 0.7);
    pen.line([pt(0.18, -0.12), pt(0.06, -0.42), pt(-0.04, -0.62)], 0.7);
  },
  // One behind the other.
  follow: (pen) => {
    pen.shrimp(0.28, -0.25, 0.7, -Math.PI / 4, WASH.company, false);
    pen.shrimp(-0.3, 0.35, 0.7, -Math.PI / 4, undefined, false);
  },
  // Two at one patch.
  grazeTogether: (pen) => {
    crumbs(pen, 0, -0.45);
    pen.shrimp(-0.28, 0.25, 0.8, UP + 0.3, WASH.company);
    pen.shrimp(0.28, 0.25, 0.8, UP - 0.3, WASH.company);
  },
  // A fright that goes from one to the next.
  alarm: (pen) => {
    for (const x of [-0.58, 0, 0.58]) pen.shrimp(x, 0.25, 0.48, UP, WASH.escape, false);
    for (const x of [-0.29, 0.29]) {
      pen.arc(x - 0.08, 0.05, 0.12, -0.9, 0.9, 0.6);
      pen.arc(x - 0.08, 0.05, 0.22, -0.8, 0.8, 0.5);
    }
  },
  // A cloud of eggs, and the one who let them go.
  spawn: (pen) => {
    for (const [x, y] of [
      [-0.5, -0.55],
      [-0.2, -0.65],
      [0.15, -0.6],
      [0.45, -0.5],
      [-0.35, -0.3],
      [0.0, -0.35],
      [0.32, -0.25],
      [-0.6, -0.1],
      [0.6, -0.12],
    ] as const) {
      pen.arc(x, y, 0.06, 0, TAU, 0.5);
    }
    pen.shrimp(0, 0.4, 0.85, UP, WASH.life);
  },
};

export const notePainters: Record<string, Painter> = Object.fromEntries(
  Object.entries(FIGURES).map(([id, mark], index) => [`icon.do.${id}`, figure(201 + index, mark)]),
);
