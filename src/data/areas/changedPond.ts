import type { PondChange } from '../../core/farm/changes';
import { seededRandom, seedOf } from '../../core/random';
import { FARM } from '../tuning';
import type { AreaDef, CoverDef, FarmPondDef } from './types';

/**
 * The farm's pond with some things changed (doc 11, "Another pond"; D51,
 * T211): a floor of sand laid on the plastic, sheets of fabric hung in the
 * water, more wheels and faster water. Fewer shrimp is not here: the
 * strangers are not data. As the data file writes it, before any mirror.
 */

/** BL between the sheets, in both directions; how far each is off that; and the shelter of one, in BL. */
const SHEETS = { step: 5.5, off: 1, r: 1.25, turn: 0.45 };
/** BL kept clear of sheets round the gate, and along the banks. */
const CLEAR = { gate: 8, bank: 2.5 };

/** The sheets, over the whole pond but the sludge and the gate. Seeded, so they hang where they hung before. */
function sheets(area: AreaDef, pond: FarmPondDef, bl: number): CoverDef[] {
  const random = seededRandom(seedOf('pond:sheets'));
  const bank = Math.max(0, ...(area.walls ?? []).map((wall) => wall.depth));
  const margin = bank + CLEAR.bank * bl;
  const step = SHEETS.step * bl;
  const hung: CoverDef[] = [];
  for (let y = margin; y <= area.size.h - margin; y += step) {
    for (let x = margin; x <= area.size.w - margin; x += step) {
      const at = {
        x: Math.round(x + (random() - 0.5) * 2 * SHEETS.off * bl),
        y: Math.round(y + (random() - 0.5) * 2 * SHEETS.off * bl),
      };
      const rotation = Math.round((random() - 0.5) * 2 * SHEETS.turn * 100) / 100;
      const { sludge, gate } = pond;
      if (Math.hypot(at.x - sludge.x, at.y - sludge.y) < sludge.r) continue;
      if (Math.hypot(at.x - gate.x, at.y - gate.y) < CLEAR.gate * bl) continue;
      if (Math.min(at.x, at.y, area.size.w - at.x, area.size.h - at.y) < margin) continue;
      hung.push({
        id: `sheet.${hung.length + 1}`,
        kind: 'sheet',
        ...at,
        r: SHEETS.r * bl,
        image: 'farm.pond.sheet',
        rotation,
      });
    }
  }
  return hung;
}

export function changedPond(area: AreaDef, changes: readonly PondChange[]): AreaDef {
  const pond = area.farmPond;
  if (!pond || changes.length === 0) return area;
  const bl = area.bodyLengthPx ?? 110;
  const changed: AreaDef = { ...area };
  if (changes.includes('sand')) {
    changed.ground = 'farm.pond.sand';
    changed.sand = true;
    changed.silt = { strength: 0.5, tint: 0x9a9272 };
  }
  if (changes.includes('sheets')) changed.cover = sheets(area, pond, bl);
  if (changes.includes('air')) {
    const { stir } = FARM.changed.air;
    changed.currents = (area.currents ?? []).map((one) => ({
      ...one,
      vx: one.vx * stir,
      vy: one.vy * stir,
    }));
    // One more wheel on each side, a third of the side further along its way.
    const on = area.size.w / 3;
    const more = pond.wheels.map((wheel) => ({
      ...wheel,
      x: Math.round(wheel.x + Math.cos(wheel.heading) * on),
      y: Math.round(wheel.y + Math.sin(wheel.heading) * on),
    }));
    changed.farmPond = { ...pond, wheels: [...pond.wheels, ...more] };
  }
  return changed;
}
