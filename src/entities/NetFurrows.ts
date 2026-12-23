import type Phaser from 'phaser';
import { IMAGE_SCALE } from '../art/fit';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { NetPass, NetTrail } from '../core/threat/netTrail';
import { NET } from '../data/tuning';

/** Above the bed and its second ground, below everything that lies on it. */
const ON_BED = DEPTH.bed + 0.5;

/** One picture of the strip: the part that lies there, and its end, thinning out ahead of it. */
interface Piece {
  body: Phaser.GameObjects.TileSprite;
  end: Phaser.GameObjects.TileSprite;
}

interface Strip {
  pieces: Piece[];
  /** Where the strip was last drawn to, so that nothing is resized while it stands. */
  drawn: number | null;
}

/**
 * The marks the net leaves on the bed (doc 10, "The net"; doc 11,
 * `shadow.furrow`, `shadow.swept`; T250): swept sand between two furrows,
 * growing at the grid's back edge. Rocks and all that lies on the bed stand
 * over them.
 */
export class NetFurrows {
  private readonly strips = new Map<NetPass, Strip>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bl: number,
  ) {}

  update(trail: NetTrail): void {
    for (const pass of trail.passes) {
      let strip = this.strips.get(pass);
      if (!strip) {
        strip = { pieces: this.lay(pass), drawn: null };
        this.strips.set(pass, strip);
      }
      if (strip.drawn === pass.to) continue;
      strip.drawn = pass.to;
      const ahead = pass.to + pass.way * NET.trail.end * this.bl;
      for (const { body, end } of strip.pieces) {
        stretch(body, pass.from, pass.to);
        stretch(end, pass.to, ahead);
      }
    }
  }

  private lay(pass: NetPass): Piece[] {
    const across = NET.grid.across * this.bl;
    const wide = NET.trail.furrow * this.bl;
    const top = pass.lane - across / 2;
    // The swept sand ends under the furrows' banks.
    return [
      this.piece(pass, 'shadow.swept', top, across, NET.trail.swept, ON_BED),
      this.piece(pass, 'shadow.furrow', top - wide / 2, wide, 1, ON_BED + 0.1),
      this.piece(pass, 'shadow.furrow', top + across - wide / 2, wide, 1, ON_BED + 0.1),
    ];
  }

  private piece(
    pass: NetPass,
    image: string,
    y: number,
    height: number,
    alpha: number,
    depth: number,
  ): Piece {
    const tile = () =>
      this.scene.add
        .tileSprite(0, y, 1, height, ensureTexture(this.scene, image))
        .setOrigin(0)
        .setTileScale(1 / IMAGE_SCALE)
        .setDepth(depth);
    const end = pass.way > 0 ? ([alpha, 0] as const) : ([0, alpha] as const);
    return { body: tile().setAlpha(alpha), end: tile().setAlpha(...end, ...end) };
  }

  destroy(): void {
    for (const { pieces } of this.strips.values()) {
      for (const { body, end } of pieces) {
        body.destroy();
        end.destroy();
      }
    }
    this.strips.clear();
  }
}

/** Lays a piece from one x to another. Its picture stays where it lies in the place as it grows. */
function stretch(tile: Phaser.GameObjects.TileSprite, from: number, to: number): void {
  const left = Math.min(from, to);
  tile
    .setPosition(left, tile.y)
    .setSize(Math.max(1, Math.abs(to - from)), tile.height)
    .setTilePosition(left * IMAGE_SCALE, tile.tilePositionY);
}
