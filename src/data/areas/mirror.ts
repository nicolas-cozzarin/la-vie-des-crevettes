import type { Obstacle } from '../../core/movement/collision';
import type { AreaDef, WallDef, Zone } from './types';

/**
 * The same area with the coast turned round: what was on the left is on the
 * right. Positions, turns and headings are mirrored. Pictures are not, so
 * their light still comes from the upper left. A picture that faces a way is
 * flipped where it is drawn (`faces` in `src/art/fit.ts`). See
 * docs/19-changing-things-safely.md, "Turning the coast round".
 */
export function mirrorArea(area: AreaDef): AreaDef {
  const w = area.size.w;
  const x = (value: number): number => w - value;
  const zone = (z: Zone): Zone => ({ ...z, x: w - z.x - z.w });
  const turn = (rotation: number | undefined): number | undefined =>
    rotation === undefined ? undefined : -rotation;
  const heading = (value: number | undefined): number | undefined =>
    value === undefined ? undefined : Math.PI - value;
  const obstacle = <T extends Obstacle>(o: T): T =>
    o.shape === 'circle' ? { ...o, x: x(o.x) } : { ...o, x: w - o.x - o.w };
  const wall = (strip: WallDef): WallDef => {
    if (strip.side === 'left') return { ...strip, side: 'right' };
    if (strip.side === 'right') return { ...strip, side: 'left' };
    return { ...strip, from: w - strip.to, to: w - strip.from };
  };

  const shore = area.shore && {
    ...area.shore,
    turned: !area.shore.turned,
    pools: area.shore.pools.map((pool) => ({ ...pool, x: x(pool.x) })),
    gullies: area.shore.gullies.map((gully) => ({
      ...gully,
      from: { ...gully.from, x: x(gully.from.x) },
      to: { ...gully.to, x: x(gully.to.x) },
    })),
    mouths: area.shore.mouths.map((mouth) => {
      if (mouth.side === 'left') return { ...mouth, side: 'right' as const };
      if (mouth.side === 'right') return { ...mouth, side: 'left' as const };
      return { ...mouth, from: w - mouth.to, to: w - mouth.from };
    }),
  };

  return {
    ...area,
    shore,
    spawn: { ...area.spawn, x: x(area.spawn.x), heading: heading(area.spawn.heading ?? 0) },
    groundPatches: area.groundPatches?.map((patch) => ({ ...patch, zone: zone(patch.zone) })),
    obstacles: area.obstacles.map((o) => ({ ...obstacle(o), rotation: turn(o.rotation) })),
    blocks: area.blocks?.map(obstacle),
    walls: area.walls?.map(wall),
    scatter: area.scatter.map((scatter) => ({ ...scatter, zone: zone(scatter.zone) })),
    cover: area.cover?.map((cover) => ({
      ...cover,
      x: x(cover.x),
      rotation: turn(cover.rotation),
      drift: cover.drift && {
        x: -cover.drift.x,
        y: cover.drift.y,
        within: zone(cover.drift.within),
      },
    })),
    food: area.food?.map((food) => ({ ...food, x: x(food.x), rotation: turn(food.rotation) })),
    landmarks: area.landmarks?.map((landmark) => ({
      ...landmark,
      x: x(landmark.x),
      rotation: turn(landmark.rotation),
      drift: landmark.drift && {
        x: -landmark.drift.x,
        y: landmark.drift.y,
        within: zone(landmark.drift.within),
      },
    })),
    creatures: area.creatures?.map((creature) => ({
      ...creature,
      x: x(creature.x),
      heading: heading(creature.heading ?? 0),
    })),
    shrimp: area.shrimp?.map((one) => ({
      ...one,
      x: x(one.x),
      heading: heading(one.heading ?? 0),
    })),
    currents: area.currents?.map((current) => ({
      ...current,
      zone: zone(current.zone),
      vx: -current.vx,
    })),
    drifting: area.drifting?.map((one) => ({ ...one, run: zone(one.run) })),
    journey: area.journey?.map((point) => ({ ...point, x: x(point.x) })),
    bed: area.bed && {
      ...area.bed,
      zone: zone(area.bed.zone),
      lobes: area.bed.lobes?.map((lobe) => ({ ...lobe, x: x(lobe.x) })),
    },
    washes: area.washes?.map((wash) => ({ ...wash, x: x(wash.x) })),
    pond: area.pond && {
      ...area.pond,
      gate: { ...area.pond.gate, x: x(area.pond.gate.x) },
      plume: {
        ...area.pond.plume,
        from: { ...area.pond.plume.from, x: x(area.pond.plume.from.x) },
        to: { ...area.pond.plume.to, x: x(area.pond.plume.to.x) },
      },
    },
    farmPond: area.farmPond && {
      wheels: area.farmPond.wheels.map((wheel) => ({
        ...wheel,
        x: x(wheel.x),
        heading: Math.PI - wheel.heading,
      })),
      sludge: { ...area.farmPond.sludge, x: x(area.farmPond.sludge.x) },
      gate: { ...area.farmPond.gate, x: x(area.farmPond.gate.x) },
    },
    blowhole: area.blowhole && { ...area.blowhole, x: x(area.blowhole.x) },
    coast: area.coast && {
      ...area.coast,
      surf: area.coast.surf && zone(area.coast.surf),
      sandCrabs: area.coast.sandCrabs?.map((crab) => ({ ...crab, x: x(crab.x) })),
      turtleHollow: area.coast.turtleHollow && {
        ...area.coast.turtleHollow,
        x: x(area.coast.turtleHollow.x),
        heading: Math.PI - area.coast.turtleHollow.heading,
      },
      pelican: area.coast.pelican && zone(area.coast.pelican),
      gardeners: area.coast.gardeners?.map((lawn) => ({ ...lawn, x: x(lawn.x) })),
      dens: area.coast.dens?.map((den) => ({ ...den, x: x(den.x) })),
      lobsters: area.coast.lobsters?.map((one) => ({
        ...one,
        x: x(one.x),
        heading: Math.PI - one.heading,
      })),
      caves: area.coast.caves?.map((cave) => ({
        ...cave,
        x: x(cave.x),
        doors: cave.doors.map((angle) => Math.PI - angle),
        rotation: turn(cave.rotation),
      })),
      cucumbers: area.coast.cucumbers?.map((round) => ({
        ...round,
        x: x(round.x),
        from: Math.PI - round.from,
        way: round.way === 1 ? (-1 as const) : (1 as const),
      })),
      wells: area.coast.wells?.map((well) => ({ ...well, x: x(well.x) })),
      farCall: area.coast.farCall && zone(area.coast.farCall),
      bubbles: area.coast.bubbles?.map((one) => ({
        ...one,
        x: x(one.x),
        heading: Math.PI - one.heading,
      })),
    },
    anemones: area.anemones?.map((one) => ({ ...one, x: x(one.x) })),
    thinWater: area.thinWater?.map((thin) => ({ ...thin, zone: zone(thin.zone) })),
    leaves: area.leaves && { heading: Math.PI - area.leaves.heading },
    zones: area.zones?.map((named) => ({ ...named, zone: zone(named.zone) })),
    tufts: area.tufts?.map((tuft) => ({ ...tuft, x: x(tuft.x), turn: Math.PI - tuft.turn })),
    shedShells: area.shedShells?.map((shell) => ({
      ...shell,
      x: x(shell.x),
      heading: Math.PI - shell.heading,
    })),
    triggers: area.triggers?.map((trigger) => ({ ...trigger, zone: zone(trigger.zone) })),
    exits: area.exits?.map((exit) => ({ ...exit, zone: zone(exit.zone) })),
  };
}
