import type { Painter } from '../../art/paint';
import { rgba } from '../../art/paint';
import { TUFT_ROOT, TUFTS, tuftBlades } from '../../art/painters/shadow';
import { seededRandom } from '../../core/random';
import { layDown, LIGHT, SAND_PALE, shadeOnBed, TAU } from './kit';
import { BLADE_PASSES, bladeSkin, bladeTube } from './lagoon';
import { addTube, lightUp, makeRelief } from './relief';

/**
 * The bed where the net passes, painted (doc 14, "Painted files"): its few
 * small tufts of seagrass, whole, and as stubs once the net has torn them
 * (D63, T333). On the same blades as the drawn ones, so that each stub stands
 * where its blade stood.
 */
function tuft([seed, count]: readonly [number, number], torn: boolean): Painter {
  return {
    width: 320,
    height: 320,
    paint(ctx, size) {
      const random = seededRandom(seed + 1);
      const relief = makeRelief(size, size);
      tuftBlades(seed, count, size, torn).forEach((blade, index) => {
        const long = blade.line.reduce((sum, point, at) => {
          const before = blade.line[at - 1];
          return before ? sum + Math.hypot(point.x - before.x, point.y - before.y) : 0;
        }, 0);
        const old = random() < 0.4;
        const light = blade.depth * 0.8 + (random() - 0.5) * 0.4;
        addTube(
          relief,
          bladeTube(blade.line, blade.width * (torn ? 0.95 : 0.85), blade.depth),
          // A stub keeps the green of the blade's foot, and browns where it broke.
          bladeSkin(seed + index * 7, torn ? long * 1.15 : long, torn || old, light),
        );
      });
      const lit = lightUp(relief, { ...LIGHT, steep: 1.2, reach: 46, hollow: 0.9 });
      const rootX = size * TUFT_ROOT.x;
      const rootY = size * TUFT_ROOT.y;
      // The sand darker where it stands.
      const mat = ctx.createRadialGradient(rootX, rootY, 0, rootX, rootY, size * 0.17);
      mat.addColorStop(0, 'rgba(34,40,42,0.6)');
      mat.addColorStop(0.5, 'rgba(38,44,48,0.36)');
      mat.addColorStop(1, 'rgba(40,48,54,0)');
      ctx.fillStyle = mat;
      ctx.fillRect(0, 0, size, size);
      shadeOnBed(ctx, relief, lit, 0.62, seed);
      layDown(ctx, random, relief, lit, BLADE_PASSES, seed, undefined, false);
      for (let index = 0; index < 50; index++) {
        const around = random() * TAU;
        const far = Math.sqrt(random()) * size * 0.13;
        ctx.fillStyle = rgba(SAND_PALE, 0.2 + random() * 0.4);
        ctx.fillRect(
          rootX + Math.cos(around) * far,
          rootY + Math.sin(around) * far * 1.2,
          1.4,
          1.4,
        );
      }
    },
  };
}

export const SHADOW_BED: Readonly<Record<string, Painter>> = {
  'shadow.tuft.a': tuft(TUFTS.a, false),
  'shadow.tuft.b': tuft(TUFTS.b, false),
  'shadow.tuft.a.torn': tuft(TUFTS.a, true),
  'shadow.tuft.b.torn': tuft(TUFTS.b, true),
};
