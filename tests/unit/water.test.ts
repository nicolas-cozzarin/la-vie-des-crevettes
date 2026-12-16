import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { CloudShadows } from '../../src/core/world/clouds';
import { Murk } from '../../src/core/world/murk';
import { SpeckField } from '../../src/core/world/specks';
import { CLOUDS, MURK, SPECKS } from '../../src/data/tuning';

const VIEW = { x: 0, y: 0, w: 1280, h: 720 };
const STILL = () => ({ vx: 0, vy: 0 });

describe('specks hanging in the water (section 11 of the plan)', () => {
  it('fills the view with the tuned number, each inside it', () => {
    const field = new SpeckField(SPECKS, seededRandom(1), VIEW);
    expect(field.specks).toHaveLength(SPECKS.count);
    for (const speck of field.specks) {
      expect(speck.x).toBeGreaterThanOrEqual(0);
      expect(speck.x).toBeLessThanOrEqual(1280);
    }
  });

  it('goes with the water where it runs, however slowly', () => {
    const field = new SpeckField({ ...SPECKS, wander: 0, life: [100, 100] }, seededRandom(2), VIEW);
    const before = field.specks.map((speck) => speck.x);
    field.step(1, VIEW, () => ({ vx: -8, vy: 0 }));
    field.specks.forEach((speck, index) => {
      // Those that ran out of their life came back elsewhere; the rest moved 8 px the water's way.
      if (speck.age > 0) expect(speck.x).toBeCloseTo((before[index] ?? 0) - 8, 5);
    });
  });

  it('in still water only wanders, slower than its tuned pace', () => {
    const field = new SpeckField({ ...SPECKS, life: [100, 100] }, seededRandom(3), VIEW);
    for (const speck of field.specks) {
      expect(Math.hypot(speck.wx, speck.wy)).toBeLessThanOrEqual(SPECKS.wander + 1e-9);
    }
    const before = field.specks.map((speck) => ({ x: speck.x, y: speck.y }));
    field.step(1, VIEW, STILL);
    field.specks.forEach((speck, index) => {
      const was = before[index] ?? { x: 0, y: 0 };
      if (speck.age > 0) {
        expect(Math.hypot(speck.x - was.x, speck.y - was.y)).toBeLessThanOrEqual(SPECKS.wander);
      }
    });
  });

  it('a speck carried out of view comes back inside it', () => {
    const field = new SpeckField(SPECKS, seededRandom(4), VIEW);
    for (let index = 0; index < 40; index++) field.step(0.5, VIEW, () => ({ vx: 400, vy: 0 }));
    for (const speck of field.specks) {
      expect(speck.x).toBeLessThanOrEqual(1280 + 200);
      expect(speck.x).toBeGreaterThanOrEqual(0);
    }
  });

  it('fades in and out: nothing at birth or at the end, all of it halfway', () => {
    const speck = { x: 0, y: 0, wx: 0, wy: 0, age: 0, life: 6, size: 1 };
    expect(SpeckField.fade(speck)).toBe(0);
    expect(SpeckField.fade({ ...speck, age: 3 })).toBeCloseTo(1, 5);
    expect(SpeckField.fade({ ...speck, age: 6 })).toBeCloseTo(0, 5);
  });
});

describe('cloud shadows passing over the bed (section 11 of the plan)', () => {
  const run = (shadows: CloudShadows, seconds: number, sky = true, view = VIEW) => {
    for (let t = 0; t < seconds; t += 0.5) shadows.step(0.5, sky, view);
  };

  it('none comes before the tuned wait, then one comes from beyond the view', () => {
    const shadows = new CloudShadows(CLOUDS, seededRandom(4));
    run(shadows, CLOUDS.first - 1);
    expect(shadows.clouds).toHaveLength(0);
    run(shadows, 1);
    expect(shadows.clouds).toHaveLength(1);
    const cloud = shadows.clouds[0];
    // Upwind, its near edge still outside the view.
    const reach = Math.hypot(VIEW.w, VIEW.h) / 2;
    const along =
      ((cloud?.x ?? 0) - VIEW.w / 2) * Math.cos(CLOUDS.heading) +
      ((cloud?.y ?? 0) - VIEW.h / 2) * Math.sin(CLOUDS.heading);
    expect(along).toBeLessThan(-reach + 1);
  });

  it('never comes at night or under a roof of leaves, and those passing go on their way', () => {
    const shadows = new CloudShadows(CLOUDS, seededRandom(5));
    run(shadows, 200, false);
    expect(shadows.clouds).toHaveLength(0);
    run(shadows, CLOUDS.first);
    expect(shadows.clouds.length).toBeGreaterThan(0);
    run(shadows, 120, false);
    expect(shadows.clouds).toHaveLength(0);
  });

  it('passes over the middle of the view, shading it, and leaves it in light again', () => {
    const shadows = new CloudShadows({ ...CLOUDS, every: [1000, 1000] }, () => 0.5);
    run(shadows, CLOUDS.first);
    let most = 0;
    let seconds = 0;
    while (shadows.clouds.length > 0 && seconds < 300) {
      shadows.step(0.5, true, VIEW);
      most = Math.max(most, shadows.coverAt(VIEW.w / 2, VIEW.h / 2));
      seconds += 0.5;
    }
    expect(most).toBe(1);
    expect(shadows.coverAt(VIEW.w / 2, VIEW.h / 2)).toBe(0);
    // Long enough to be seen go by, short enough not to make the day grey.
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(90);
  });

  it('is full in its middle and fades to nothing at its edge', () => {
    const shadows = new CloudShadows({ ...CLOUDS, heading: 0 }, () => 0.5);
    shadows.clouds.push({ x: 0, y: 0, length: 400, width: 200 });
    expect(shadows.coverAt(0, 0)).toBe(1);
    expect(shadows.coverAt(60, 0)).toBe(1);
    const half = shadows.coverAt(130, 0);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    expect(shadows.coverAt(200, 0)).toBe(0);
    expect(shadows.coverAt(0, 100)).toBe(0);
  });
});

describe('the murk thickens and clears (T146)', () => {
  it('stays between clear and thick, and reaches near both over a long while', () => {
    const murk = new Murk(MURK, seededRandom(3));
    let least = 1;
    let most = 0;
    for (let second = 0; second < MURK.slow * 4; second++) {
      murk.step(1);
      least = Math.min(least, murk.thickness);
      most = Math.max(most, murk.thickness);
      expect(murk.thickness).toBeGreaterThanOrEqual(0);
      expect(murk.thickness).toBeLessThanOrEqual(1);
    }
    expect(least).toBeLessThan(0.15);
    expect(most).toBeGreaterThan(0.85);
  });

  it('changes slowly: never by more than an eighth in five seconds', () => {
    const murk = new Murk(MURK, seededRandom(4));
    let before = murk.thickness;
    for (let step = 0; step < 200; step++) {
      murk.step(5);
      expect(Math.abs(murk.thickness - before)).toBeLessThan(0.125);
      before = murk.thickness;
    }
  });

  it('starts at its own point in each place', () => {
    const one = new Murk(MURK, seededRandom(5)).thickness;
    const other = new Murk(MURK, seededRandom(6)).thickness;
    expect(one).not.toBeCloseTo(other, 3);
  });
});
