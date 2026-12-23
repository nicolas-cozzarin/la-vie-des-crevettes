import type Phaser from 'phaser';
import { ensureTexture } from './TextureFactory';

/** The pencil, and the paper it is drawn on (doc 04, "Le carnet"). */
const PENCIL = [58, 58, 56] as const;
const PAPER = [246, 240, 226] as const;

/**
 * A picture as a pencil sketch of itself: the same drawing in greys on the
 * carnet's paper. Made once, under the picture's name and `.pencil`.
 */
export function ensurePencil(scene: Phaser.Scene, name: string): string {
  const key = `${name}.pencil`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures
    .get(ensureTexture(scene, name))
    .getSourceImage() as HTMLCanvasElement;
  const texture = scene.textures.createCanvas(key, source.width, source.height);
  if (!texture) throw new Error(`Could not create the image "${key}"`);
  const ctx = texture.context;
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, source.width, source.height);
  const data = image.data;
  let least = 255;
  let most = 0;
  const grey = (at: number) =>
    0.3 * (data[at] ?? 0) + 0.59 * (data[at + 1] ?? 0) + 0.11 * (data[at + 2] ?? 0);
  for (let at = 0; at < data.length; at += 16) {
    least = Math.min(least, grey(at));
    most = Math.max(most, grey(at));
  }
  for (let at = 0; at < data.length; at += 4) {
    // The darkest of a dark picture is still only a soft grey on paper.
    const light = (grey(at) - least) / Math.max(1, most - least);
    const share = 0.34 + 0.66 * Math.sqrt(light);
    for (const part of [0, 1, 2] as const) {
      data[at + part] = PENCIL[part] + (PAPER[part] - PENCIL[part]) * share;
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();
  return key;
}
