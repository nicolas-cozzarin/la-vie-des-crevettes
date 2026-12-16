import { ensureTexture } from '../art/TextureFactory';
import { IMAGE_SCALE } from '../art/fit';
import { TANK_RIM, TANK_WALL_FOOT, TANK_WHITE } from '../art/painters/farm';
import { DEPTH } from '../config';
import type { Round } from '../core/farm/tankMotion';
import { FARM } from '../data/tuning';
import { FarmRoomScene, type RoomLook } from './FarmRoomScene';

/** How deep the wall is drawn, from its outer lip to the shade on the floor, in pixels. */
const WALL_DEPTH = 150;
/** Stretches of wall round the tank: enough that the straight pieces read as one curve. */
const WALL_PIECES = 180;
/** The postlarva is clear: against white, what shows is the dark of its edges and gut. */
const BODY_ON_WHITE = 0x4f5c59;

/**
 * The other life's first part, the hatchery's tank (doc 18, level 4): a
 * round white floor under hard light that never changes, and the same white
 * wall whichever way the postlarva swims. Then dark, and the bag.
 */
export class TankScene extends FarmRoomScene {
  protected readonly part = 'tank' as const;
  protected readonly gameKey = 'Tank' as const;

  constructor() {
    super('Tank');
  }

  protected roomLook(): RoomLook {
    return {
      length: FARM.tank.length,
      radius: FARM.tank.radius,
      zoom: 1,
      slow: 1,
      background: TANK_WHITE,
      follows: true,
      bodyTint: BODY_ON_WHITE,
      edges: 1,
    };
  }

  protected paintRoom(room: Round): void {
    // The rim picture's wall stands at `TANK_RIM` of its half-width.
    const size = (room.r * 2) / TANK_RIM;
    this.add
      .tileSprite(room.x, room.y, size, size, ensureTexture(this, 'farm.tank.floor'))
      .setTileScale(1 / IMAGE_SCALE)
      .setDepth(DEPTH.bed);
    // White beyond the wall, then the wall itself over its edge, in
    // stretches turned to face the middle, its foot on the round. Both lie
    // under the postlarva, which never swims past the foot.
    this.add
      .image(room.x, room.y, ensureTexture(this, 'farm.tank.rim'))
      .setDisplaySize(size, size)
      .setDepth(DEPTH.bed + 1);
    const middle = room.r + (TANK_WALL_FOOT - 0.5) * WALL_DEPTH;
    const width = ((Math.PI * 2 * middle) / WALL_PIECES) * 1.03;
    const key = ensureTexture(this, 'farm.tank.wall');
    for (let index = 0; index < WALL_PIECES; index++) {
      const angle = (index / WALL_PIECES) * Math.PI * 2;
      this.add
        .image(room.x + Math.cos(angle) * middle, room.y + Math.sin(angle) * middle, key)
        .setDisplaySize(width, WALL_DEPTH)
        .setRotation(angle + Math.PI / 2)
        .setDepth(DEPTH.bed + 2);
    }
  }

  protected next(): void {
    this.scene.start('Bag', { life: this.life, explore: this.explore });
  }
}
