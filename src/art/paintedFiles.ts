import type Phaser from 'phaser';
import { fetchImage, keepImage } from './paintImage';

/** The pictures now in place that came from a file. */
const fromFile = new Set<string>();

/**
 * Before a place opens, load the painted pictures it lists (D54) and put away
 * those of another place that it does not. Places are painted one at a time
 * and share some pictures, such as the algae: each place looks the same
 * whichever way the player came to it. A file that does not come leaves its
 * name free, and `ensureTexture` draws the picture.
 */
export function loadPainted(
  scene: Phaser.Scene,
  names: readonly string[],
  fileOf: (name: string) => string,
): void {
  for (const name of [...fromFile]) {
    if (names.includes(name)) continue;
    scene.textures.remove(name);
    fromFile.delete(name);
  }
  for (const name of names) {
    if (fromFile.has(name)) continue;
    // Drawn by code for another place.
    if (scene.textures.exists(name)) scene.textures.remove(name);
    scene.load.once(`filecomplete-image-${name}`, () => fromFile.add(name));
    scene.load.image(name, fileOf(name));
  }
}

/** The files on their way, so that a picture shown twice is asked for once. */
const coming = new Map<string, Promise<boolean>>();

/**
 * One painted picture, brought while a scene is open: the carnet shows things
 * from every place (T345). Says whether it is there. The next place puts it
 * away again, as it does all those it does not list. One that comes after the
 * scene has closed is not kept, since a place may be loading its own by then.
 */
export function bringPainted(scene: Phaser.Scene, name: string, address: string): Promise<boolean> {
  const known = coming.get(name);
  if (known) return known;
  const one = fetchImage(address)
    .then((image) => {
      if (scene.scene.isActive() && !scene.textures.exists(name)) {
        scene.textures.addImage(name, image);
        fromFile.add(name);
      }
      return true;
    })
    .catch(() => false)
    .finally(() => coming.delete(name));
  coming.set(name, one);
  return one;
}

/**
 * The shrimp's own body, once, as the game starts: every scene shows it. All
 * of its parts or none, so that it is never half painted and half drawn. If
 * one does not come in time, the parts drawn by code are used.
 */
export async function loadBody(
  scene: Phaser.Scene,
  names: readonly string[],
  fileOf: (name: string) => string,
  waitMs: number,
): Promise<void> {
  const parts = Promise.all(names.map((name) => fetchImage(fileOf(name)))).catch(() => null);
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs));
  const images = await Promise.race([parts, late]);
  images?.forEach((image, index) => {
    const name = names[index] as string;
    scene.textures.addImage(name, image);
    keepImage(name, image);
  });
}
