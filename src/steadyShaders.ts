import Phaser from 'phaser';

/** The nodes of the renderer that draw pictures. */
const NODES = [
  'BatchHandlerQuad',
  'BatchHandlerQuadSingle',
  'BatchHandlerStrip',
  'BatchHandlerTileSprite',
];

/** The kind of tint, read by each pixel. */
const TINT = 'float tintMode = outTintEffect.a;';
const TINT_ROUNDED = 'float tintMode = floor(outTintEffect.a + 0.5);';

/** Which of the pictures drawn together this one is. */
const PICTURE = 'outTexDatum';
const PICTURE_SENT = 'sentTexDatum';
const PICTURE_READ = `varying float ${PICTURE};`;
const PICTURE_ROUNDED = `varying float ${PICTURE_SENT};\n#define ${PICTURE} floor(${PICTURE_SENT} + 0.5)`;

/** What a program manager holds of its shader. The types say only that it is an object. */
interface Held {
  base: { name: string; vertexShader: string; fragmentShader: string };
}

/**
 * Phaser 4 sends each pixel two whole numbers as values between those of the
 * picture's corners, and asks whether they are exactly equal to others: the
 * kind of tint, and which of the pictures drawn together this one is. On some
 * machines they come out a hair off. Then a tint is missing from parts of a
 * body, or a part of the body is, in triangles (T193). Rounded, they are the
 * same everywhere. To be taken out once Phaser rounds them itself.
 */
export function steadyShaders(game: Phaser.Game): void {
  const renderer = game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  for (const name of NODES) {
    const node = renderer.renderNodes.getNode(name);
    if (!(node instanceof Phaser.Renderer.WebGL.RenderNodes.BatchHandler)) continue;
    const manager = node.programManager;
    const tint = manager.getAddition('Tint')?.additions as { fragmentHeader?: string } | undefined;
    if (tint?.fragmentHeader) tint.fragmentHeader = tint.fragmentHeader.replace(TINT, TINT_ROUNDED);
    const { base } = manager.currentConfig as Held;
    if (!base.fragmentShader.includes(PICTURE_READ)) continue;
    // A name of its own, so that a shader made before is not taken for it.
    manager.setBaseShader(
      `${base.name}_STEADY`,
      base.vertexShader.replaceAll(PICTURE, PICTURE_SENT),
      base.fragmentShader.replace(PICTURE_READ, PICTURE_ROUNDED),
    );
  }
}
