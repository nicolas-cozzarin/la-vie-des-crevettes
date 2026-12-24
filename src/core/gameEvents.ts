import type { Mood } from './feelings/mood';
import type { BondStage, Condition, DayPhase, StimulusKind, ThreatStage } from './feelings/types';
import type { FoodKind, PlaceId } from './world/kinds';

/**
 * Every event the game's systems send each other, on one `EventBus`. This
 * is the list: a new event is added here first (docs/15-implementation-guide.md,
 * "The game's events").
 */

/** `player`, a companion's name, or the id of an unnamed shrimp. */
export type ShrimpId = string;
export type ThreatKind = 'bird' | 'fish' | 'net';
export type MoltPhase = 'signal' | 'shelter' | 'molt' | 'soft';
/** Within the molt itself: the old shell opens, and the tail comes free of it (T325). */
export type MoltMoment = 'opens' | 'free';

export type GameEvents = {
  'mood:changed': { who: ShrimpId; from: Mood; to: Mood };
  'condition:changed': { who: ShrimpId; condition: Condition; on: boolean };
  stimulus: { who: ShrimpId; kind: StimulusKind };
  'food:eaten': {
    who: ShrimpId;
    kind: FoodKind;
    first: boolean;
    full: boolean;
    patchId: string;
    /** The patch was eaten to nothing. */
    cleared?: boolean;
    /** At night (doc 12, `nightGrazer`). */
    night?: boolean;
    /** At night, among the thick glowing plankton of the shallows (doc 12, `c2.glow`; T109). */
    glowing?: boolean;
    /** Eaten on the move: how many of this food in one unbroken swim, this one included (T112). */
    onTheMove?: number;
  };
  'sense:used': { seconds: number };
  'ribbon:followed': { kind: FoodKind; patchId: string };
  tailflip: { who: ShrimpId };
  'cover:entered': { who: ShrimpId; coverId: string };
  'cover:left': { who: ShrimpId; coverId: string; wary: boolean };
  groomed: { who: ShrimpId };
  greeting: { a: ShrimpId; b: ShrimpId };
  'bond:changed': { with: ShrimpId; value: number; stage: BondStage };
  'threat:stage': { kind: ThreatKind; stage: ThreatStage };
  'threat:strike': { kind: ThreatKind; hit: boolean };
  'threat:escaped': { kind: ThreatKind; clean: boolean; still: boolean };
  cornered: { kind: ThreatKind };
  'molt:phase': { who: ShrimpId; phase: MoltPhase };
  'molt:moment': { who: ShrimpId; moment: MoltMoment };
  'molt:done': { who: ShrimpId; molts: number };
  discovery: { id: string };
  'step:done': { id: string };
  'challenge:progress': { id: string; value: number; target: number };
  'challenge:done': { id: string };
  achievement: { id: string };
  'card:unlocked': { id: string };
  'area:entered': { area: PlaceId };
  'zone:entered': { area: PlaceId; zone: string };
  'day:phase': { phase: DayPhase };
  spawned: { generation: number };
};
