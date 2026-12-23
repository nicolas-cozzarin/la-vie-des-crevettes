import { MOOD_EXPRESSIONS, STAGE_LOOKS } from '../art/expressions';
import { COLORS, FONTS } from '../config';
import { lagoon } from '../data/areas/lagoon';
import en from '../locales/en.json';
import fr from '../locales/fr.json';
import { renderScene } from './scene';
import { drawStillShrimp, type StillShrimp } from '../art/stillShrimp';

/**
 * The two pictures that stand for the game outside it: the one shown beside a
 * shared link, and the one on the browser's tab. They are saved as files in
 * `public/`, because the pages that show them never run the game
 * (docs/14-art-production.md, "Links and tabs").
 */

/** The size that pages showing a link ask for. */
const LINK = { w: 1200, h: 630, scale: 2.5 };
const ICON = 192;
/** A lighter water than the title's: the eyes are dark. */
const ICON_WATER = '#2B6670';

/** The game's name in both languages, over a shrimp grazing in the lagoon. */
export function linkPicture(): HTMLCanvasElement {
  const film = { x: 5400, y: 2700 };
  const w = LINK.w / LINK.scale;
  const h = LINK.h / LINK.scale;
  const x = film.x - w * 0.72;
  const y = film.y - h * 0.5;
  const canvas = renderScene({
    area: lagoon,
    x,
    y,
    w,
    h,
    scale: LINK.scale,
    shrimp: [
      {
        x: film.x + 10,
        y: film.y + 5,
        heading: -2.5,
        expression: MOOD_EXPRESSIONS.content,
        look: STAGE_LOOKS.subAdult,
        curve: 0.03,
        gut: 0.8,
      },
    ],
  });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Deep water on the left, for the words.
  const shade = ctx.createLinearGradient(0, 0, LINK.w, 0);
  shade.addColorStop(0, 'rgba(11,42,58,0.94)');
  shade.addColorStop(0.45, 'rgba(11,42,58,0.72)');
  shade.addColorStop(0.8, 'rgba(11,42,58,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, LINK.w, LINK.h);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.paper;
  ctx.font = `92px ${FONTS.title}`;
  const [first, second] = splitName(fr['title.name']);
  ctx.fillText(first, 72, 270);
  ctx.fillText(second, 72, 372);
  ctx.fillStyle = COLORS.paleGreen;
  ctx.font = `40px ${FONTS.text}`;
  ctx.fillText(en['title.name'], 76, 446);
  return canvas;
}

/** "La vie" over "des crevettes". */
function splitName(name: string): [string, string] {
  const words = name.split(' ');
  return [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
}

/** One shrimp from above, corner to corner on deep teal. */
export function tabIcon(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ICON;
  canvas.height = ICON;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = ICON_WATER;
  ctx.beginPath();
  ctx.roundRect(0, 0, ICON, ICON, ICON * 0.22);
  ctx.fill();
  const shrimp: StillShrimp = {
    x: ICON * 0.46,
    y: ICON * 0.54,
    heading: -Math.PI / 4,
    expression: MOOD_EXPRESSIONS.calm,
    look: { ...STAGE_LOOKS.subAdult, bodyLengthPx: ICON * 0.94 },
  };
  drawStillShrimp(ctx, shrimp);
  return canvas;
}
