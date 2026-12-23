import type Phaser from 'phaser';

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
