import type { Painter } from '../paint';
import { painter, type Pen } from './icons';

/**
 * What a finger uses and a keyboard does not (doc 03, "On a phone or tablet";
 * T162), in the journal's hand: the stick, its knob, the pause, the way back
 * out of a menu, and a phone being turned on its side.
 */
const TAU = Math.PI * 2;

/** A small open arrowhead at a point, looking along `angle`. */
function head(pen: Pen, x: number, y: number, angle: number, size: number, weight = 1): void {
  const back = (side: number) => ({
    x: x + Math.cos(angle + Math.PI - side * 0.7) * size,
    y: y + Math.sin(angle + Math.PI - side * 0.7) * size,
  });
  pen.line([back(-1), { x, y }, back(1)], weight);
}

/** A phone's outline, `w` by `h`, about a middle. */
function phone(pen: Pen, x: number, y: number, w: number, h: number, weight: number): void {
  const r = Math.min(w, h) * 0.16;
  const [l, t, right, b] = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
  pen.line(
    [
      { x: l + r, y: t },
      { x, y: t },
      { x: right - r, y: t },
      { x: right, y: t + r },
      { x: right, y },
      { x: right, y: b - r },
      { x: right - r, y: b },
      { x, y: b },
      { x: l + r, y: b },
      { x: l, y: b - r },
      { x: l, y },
      { x: l, y: t + r },
    ],
    weight,
    true,
  );
}

export const touchPainters: Record<string, Painter> = {
  // A ring, and a small arrowhead each way.
  'touch.stick': painter(256, 0.022, 501, (pen) => {
    pen.arc(0, 0, 0.93, 0, TAU, 1);
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      head(pen, Math.cos(angle) * 0.8, Math.sin(angle) * 0.8, angle, 0.13, 1.4);
    }
  }),
  // The same in few strokes, to be read as small as a key: a knob, and an arrowhead each way.
  'touch.stick.small': painter(96, 0.1, 505, (pen) => {
    pen.arc(0, 0, 0.2, 0, TAU, 1.2);
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      head(pen, Math.cos(angle) * 0.86, Math.sin(angle) * 0.86, angle, 0.32, 1);
    }
  }),
  'touch.pause': painter(96, 0.11, 502, (pen) => {
    pen.line(
      [
        { x: -0.24, y: -0.46 },
        { x: -0.24, y: 0.46 },
      ],
      1.5,
    );
    pen.line(
      [
        { x: 0.24, y: -0.46 },
        { x: 0.24, y: 0.46 },
      ],
      1.5,
    );
  }),
  'touch.back': painter(96, 0.1, 503, (pen) => {
    pen.line([
      { x: 0.55, y: 0 },
      { x: -0.5, y: 0 },
    ]);
    head(pen, -0.52, 0, Math.PI, 0.42);
  }),
  // A phone upright, faint in its line, and the same phone on its side.
  'touch.turn': painter(320, 0.022, 504, (pen) => {
    phone(pen, -0.42, 0.02, 0.62, 1.2, 0.7);
    phone(pen, 0.24, 0.34, 1.2, 0.62, 1.5);
    pen.arc(-0.02, 0.06, 0.72, -Math.PI * 0.46, -Math.PI * 0.12, 1.1);
    head(pen, 0.65, -0.2, Math.PI * 0.42, 0.18, 1.1);
  }),
};
