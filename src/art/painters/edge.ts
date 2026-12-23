import { seededRandom } from '../../core/random';
import { blob, glow, hex, rgba, tracePath, type Painter } from '../paint';

/** The blue edge (doc 17, "Rocky coast"; doc 11): the cold green water that wells up from the deep. */

const COLD = hex('#5FA896');
const PALE = hex('#A9D8C4');

/** A cloud of cold green water, soft all round, streaked outward from its middle. Shown very large, turning slowly. */
const cold: Painter = {
  width: 640,
  height: 640,
  paint(ctx, size) {
    const random = seededRandom(2651);
    const mid = size / 2;
    glow(ctx, mid, mid, mid, COLD, 0.62, 0.15);
    // Billows, larger and fainter outward.
    for (let index = 0; index < 70; index++) {
      const angle = random() * Math.PI * 2;
      const away = Math.pow(random(), 0.7) * mid * 0.62;
      const r = 22 + away * 0.24 + random() * 18;
      const x = mid + Math.cos(angle) * away;
      const y = mid + Math.sin(angle) * away;
      const fades = 1 - away / (mid * 0.72);
      ctx.save();
      ctx.filter = 'blur(12px)';
      tracePath(ctx, blob(random, x, y, r, 0.3, 11));
      ctx.fillStyle = rgba(random() < 0.55 ? PALE : COLD, 0.06 + 0.16 * fades);
      ctx.fill();
      ctx.restore();
    }
    // Nothing of it reaches the picture's edge.
    ctx.globalCompositeOperation = 'destination-in';
    const round = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    round.addColorStop(0, 'rgba(0,0,0,1)');
    round.addColorStop(0.5, 'rgba(0,0,0,0.85)');
    round.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = round;
    ctx.fillRect(0, 0, size, size);
  },
};

export const edgePainters: Readonly<Record<string, Painter>> = {
  'edge.cold': cold,
};
