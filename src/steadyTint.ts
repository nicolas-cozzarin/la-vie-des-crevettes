import Phaser from 'phaser';

/** The nodes of the renderer that draw tinted pictures. */
const NODES = ['BatchHandlerQuad', 'BatchHandlerQuadSingle', 'BatchHandlerStrip'];
const READ = 'float tintMode = outTintEffect.a;';
const ROUNDED = 'float tintMode = floor(outTintEffect.a + 0.5);';

/**
 * Phaser 4 sends the kind of tint to each pixel as a number between those of
 * the picture's corners, and asks whether it is exactly 7. On some machines
 * it comes out a hair off, and the tint is missing from parts of a body, in
 * triangles, or from all of it (T193). Rounded, it is the same everywhere.
 * To be taken out once Phaser rounds it itself: then nothing is replaced.
 */
export function steadyTint(game: Phaser.Game): void {
  const renderer = game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  for (const name of NODES) {
    const node = renderer.renderNodes.getNode(name);
    const manager = node instanceof Phaser.Renderer.WebGL.RenderNodes.BatchHandler ? node : null;
    // The types say only that this is an object.
    const tint = manager?.programManager.getAddition('Tint')?.additions as
      { fragmentHeader?: string } | undefined;
    if (tint?.fragmentHeader) tint.fragmentHeader = tint.fragmentHeader.replace(READ, ROUNDED);
  }
}
