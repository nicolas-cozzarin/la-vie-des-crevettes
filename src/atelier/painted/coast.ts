import type { Rgb } from '../../art/paint';
import { blend, LIGHT, setColour, TAU } from './kit';
import { clamp, ease, layered, noise, type Lighting, type Relief } from './relief';
import type { RockSkin } from './rocks';

/**
 * What the painted places of the larger coast share (doc 17): old lava, the
 * pink crust that grows on it, barnacles, and broken shell. Clear water by
 * day, light from the upper left.
 */
export const LAVA_WARM: Rgb = [122, 108, 92];
export const LAVA_GREY: Rgb = [108, 104, 98];
export const LAVA_DARK: Rgb = [50, 46, 45];
export const LAVA_PALE: Rgb = [176, 164, 144];
export const CRUST: Rgb = [170, 116, 122];
export const CRUST_PALE: Rgb = [212, 176, 174];
export const CRUST_DARK: Rgb = [116, 68, 82];
export const SHELL: Rgb = [206, 192, 166];
export const SHELL_PALE: Rgb = [238, 229, 210];
export const SHELL_DARK: Rgb = [134, 116, 92];
export const TURF: Rgb = [92, 104, 50];
export const TURF_BROWN: Rgb = [98, 82, 50];

export const LAVA: RockSkin = {
  pale: LAVA_PALE,
  dark: LAVA_DARK,
  dust: [164, 152, 126],
  turf: [108, 84, 76],
  turfBrown: [92, 80, 54],
};

export const DAY: Lighting = {
  ...LIGHT,
  steep: 0.95,
  light: [1.12, 1.07, 0.96],
  shade: [0.78, 0.89, 1.03],
};

/**
 * Pink crust: thin hard sheets that spread over rock, each with a pale rim
 * where it grows. `amount` is how much of a spot it covers, about -0.5 to 0.5.
 */
export function encrust(
  relief: Relief,
  seed: number,
  scale: number,
  amount: (x: number, y: number, i: number) => number,
  strength = 0.8,
): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((relief.cover[i] as number) === 0) continue;
      const share = amount(x, y, i);
      if (share < -0.6) continue;
      const grown = layered(x / (34 * scale), y / (34 * scale), seed, 3) + share;
      if (grown <= 0) continue;
      const lumps = noise(x / (5 * scale), y / (5 * scale), seed + 7);
      const age = noise(x / (26 * scale), y / (26 * scale), seed + 9);
      out.r = relief.r[i] as number;
      out.g = relief.g[i] as number;
      out.b = relief.b[i] as number;
      blend(out, CRUST, strength);
      blend(out, CRUST_DARK, ease(-0.05, 0.5, age) * 0.55 * strength);
      blend(out, CRUST_PALE, (ease(0.05, 0.6, lumps) * 0.4 + ease(0, 0.5, -age) * 0.25) * strength);
      const rim = ease(0, 0.035, grown) * (1 - ease(0.05, 0.13, grown));
      blend(out, CRUST_PALE, rim * 0.75 * strength);
      setColour(relief, i, out);
      relief.z[i] = (relief.z[i] as number) + (ease(0, 0.06, grown) * 1.6 + lumps * 0.8) * scale;
    }
  }
}

/** Calls back for each pixel round a point, in the piece's own directions: along it, and across. */
export function pieceIn(
  relief: Relief,
  cx: number,
  cy: number,
  reach: number,
  turn: number,
  wrap: boolean,
  put: (u: number, v: number, i: number) => void,
): void {
  const { w, h } = relief;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const far = Math.ceil(reach);
  for (let dy = -far; dy <= far; dy++) {
    for (let dx = -far; dx <= far; dx++) {
      let x = Math.round(cx) + dx;
      let y = Math.round(cy) + dy;
      if (wrap) {
        x = ((x % w) + w) % w;
        y = ((y % h) + h) % h;
      } else if (x < 0 || y < 0 || x >= w || y >= h) continue;
      put(dx * cos + dy * sin, -dx * sin + dy * cos, y * w + x);
    }
  }
}

/** One half of an empty shell, ribbed outside, smooth and hollow inside; often a piece of it is gone. */
export function addShell(
  relief: Relief,
  shell: {
    x: number;
    y: number;
    r: number;
    turn: number;
    inside: boolean;
    tone: Rgb;
    seed: number;
    /** What it lies on. */
    level: number;
    /** 0 for a whole one, 1 for a mere splinter. */
    broken: number;
  },
  wrap = false,
): void {
  const { r, seed, inside, tone, level, broken } = shell;
  const out = { r: 0, g: 0, b: 0 };
  pieceIn(relief, shell.x, shell.y, r * 1.2, shell.turn, wrap, (u, v, i) => {
    // The hinge is at the left, the lip at the right.
    const px = u / r + 0.55;
    const py = v / r;
    const angle = Math.atan2(py, px);
    const far = Math.hypot(px, py);
    const rib = Math.cos(angle * 15);
    const lip = (1.5 - Math.abs(angle) * 0.34) * (1 + (inside ? 0.012 : 0.025) * rib);
    if (Math.abs(angle) > 1.02 || far >= lip) return;
    const gone = noise(u / (r * 0.7) + 3, v / (r * 0.7) + 5, seed) + broken * 1.1 - 0.62;
    if (gone > 0) return;
    const deep = far / lip;
    const edge = Math.min(1 - deep, (1.02 - Math.abs(angle)) * deep * 0.9);
    const dome = Math.pow(clamp(edge * 2.2), 0.6);
    out.r = tone[0] / 255;
    out.g = tone[1] / 255;
    out.b = tone[2] / 255;
    const growth = noise(deep * 9, 3.3, seed + 3);
    if (inside) {
      blend(out, SHELL_DARK, dome * 0.42);
      blend(out, SHELL_PALE, (1 - ease(0.03, 0.14, edge)) * 0.8);
      relief.z[i] = level + r * 0.24 * (1.1 - dome) + 0.8;
    } else {
      blend(out, SHELL_PALE, ease(-0.2, 0.7, rib) * 0.45);
      blend(out, SHELL_DARK, ease(0.1, 0.9, -rib) * 0.35 + ease(0.1, 0.6, growth) * 0.35);
      relief.z[i] = level + r * 0.36 * dome + rib * r * 0.025 * deep + 0.8;
    }
    setColour(relief, i, out);
    relief.cover[i] = 1;
    relief.fx[i] = Math.cos(shell.turn + angle);
    relief.fy[i] = Math.sin(shell.turn + angle);
  });
}

/** A barnacle: a low cone of ridged plates, and the shut lid at the top. */
export function addBarnacle(
  relief: Relief,
  x: number,
  y: number,
  r: number,
  seed: number,
  /** What it sits on: a height, or the rock as it is there when not given. */
  level?: number,
): void {
  const out = { r: 0, g: 0, b: 0 };
  const own = noise(seed * 0.37, 0.5, 4001);
  const base = level ?? (relief.z[Math.round(y) * relief.w + Math.round(x)] as number);
  pieceIn(relief, x, y, r * 1.25, seed * 1.7, false, (u, v, i) => {
    const angle = Math.atan2(v, u);
    const edge =
      r *
      (1 +
        Math.sin(angle * 11 + own * 9) * 0.05 +
        noise(Math.cos(angle) * 1.6 + seed, Math.sin(angle) * 1.6, 4003) * 0.2);
    const far = Math.hypot(u, v) / edge;
    if (far >= 1) return;
    const rib = Math.sin(angle * 15 + noise(u / (r * 0.4), v / (r * 0.4), seed) * 1.3);
    const plate = 1 - ease(0.05, 0.24, Math.abs(Math.sin(angle * 3 + 0.4)));
    out.r = (186 + own * 20) / 255;
    out.g = (176 + own * 20) / 255;
    out.b = (158 + own * 20) / 255;
    blend(out, [230, 224, 208], ease(0.1, 1, rib) * 0.5);
    blend(out, [104, 94, 80], plate * 0.65 + ease(0.3, 1, -rib) * 0.3);
    blend(out, [96, 92, 66], ease(0.6, 1, far) * 0.35);
    let z = base + r * 0.62 * Math.pow(1 - far, 0.7) + rib * r * 0.03;
    const lid = Math.hypot(u / (r * 0.44), v / (r * 0.3));
    if (lid < 1) {
      out.r = 104 / 255;
      out.g = 94 / 255;
      out.b = 78 / 255;
      const line = Math.min(Math.abs(v), Math.abs(u) * 0.8 + r * 0.06) / r;
      blend(out, [38, 32, 28], (1 - ease(0.02, 0.09, line)) * 0.9 + ease(0.7, 1, lid) * 0.8);
      z = base + r * 0.3 + (1 - lid) * r * 0.1;
    }
    if (z <= (relief.z[i] as number) - r * 0.1) return;
    relief.z[i] = z;
    setColour(relief, i, out);
    relief.cover[i] = 1;
    relief.fx[i] = Math.cos(angle + seed * 1.7);
    relief.fy[i] = Math.sin(angle + seed * 1.7);
  });
}

/** Barnacles crowded round a point, big and small, none over another. */
export function barnaclesRound(
  relief: Relief,
  random: () => number,
  at: { x: number; y: number; rx: number; ry: number },
  most: number,
  size: readonly [number, number],
  level?: number,
): void {
  const placed: { x: number; y: number; r: number }[] = [];
  for (let tries = 0; tries < most * 20 && placed.length < most; tries++) {
    const angle = random() * TAU;
    const away = Math.sqrt(random());
    const x = at.x + Math.cos(angle) * away * at.rx;
    const y = at.y + Math.sin(angle) * away * at.ry;
    const r = size[0] + random() * (size[1] - size[0]) * (1.15 - away);
    if (placed.some((one) => Math.hypot(one.x - x, one.y - y) < (one.r + r) * 0.9)) continue;
    const i = Math.round(y) * relief.w + Math.round(x);
    if (level === undefined && !((relief.cover[i] as number) > 0)) continue;
    placed.push({ x, y, r });
  }
  placed.forEach((one, index) =>
    addBarnacle(relief, one.x, one.y, one.r, index * 7 + Math.round(at.x), level),
  );
}
