import { DEPTH } from '../config';
import type { Round } from '../core/farm/tankMotion';
import { FARM } from '../data/tuning';
import { FarmRoomScene, type RoomLook } from './FarmRoomScene';

/** Dim, beyond the bag. */
const OUTSIDE = '#1C2426';
/** The cold water in the bag, and the plastic round it. */
const WATER = 0x41575a;
const PLASTIC = 0x9fb2ae;

/**
 * The other life's second part, the bag (doc 18, level 4): a little cold
 * water in plastic, 3 BL across, where the cold slows everything. Then the
 * pond. Until part 3 of release 1.1 paints the bag, it is a plain round.
 */
export class BagScene extends FarmRoomScene {
  protected readonly part = 'bag' as const;
  protected readonly gameKey = 'Bag' as const;

  constructor() {
    super('Bag');
  }

  protected roomLook(): RoomLook {
    return {
      length: FARM.bag.length,
      radius: FARM.bag.radius,
      zoom: FARM.bag.zoom,
      slow: FARM.bag.cold,
      background: OUTSIDE,
      follows: false,
      bodyTint: null,
      edges: 0,
    };
  }

  protected paintRoom(room: Round): void {
    const bag = this.add.graphics().setDepth(DEPTH.bed);
    bag.fillStyle(WATER, 1);
    bag.fillCircle(room.x, room.y, room.r);
    bag.lineStyle(8, PLASTIC, 0.45);
    bag.strokeCircle(room.x, room.y, room.r);
  }

  protected next(): void {
    this.scene.start('Play', {
      area: 'pond',
      life: this.life,
      explore: this.explore,
      arriving: true,
    });
  }
}
