import type { ThreatStage } from '../feelings/types';
import type { ThreatKind } from '../gameEvents';
import type { ActivityName } from '../activity/Activity';
import type { MotionMode } from '../movement/ShrimpMotion';
import type { EffectName, LoopName } from './sounds';

/**
 * Which sound answers which moment, and which of them carry a caption (doc
 * 05, "Sound effects" and "Captions"; doc 13, "Captions"). Only sounds that
 * carry meaning have a caption.
 */

export type CaptionKey =
  | 'caption.shadow'
  | 'caption.step'
  | 'caption.strike'
  | 'caption.rush'
  | 'caption.relief'
  | 'caption.alarm'
  | 'caption.crackle'
  | 'caption.longSound'
  | 'caption.engineFar'
  | 'caption.engineNear';

export interface Cue {
  sound: EffectName | null;
  caption: CaptionKey | null;
}

/**
 * A threat moving to a new stage. The bird's cue is its shadow; then it steps
 * in. The net's is its engine, far off; then the hull is overhead.
 */
export function stageCue(kind: ThreatKind, stage: ThreatStage): Cue | null {
  if (kind === 'net') {
    if (stage === 'cue') return { sound: 'threatCue', caption: 'caption.engineFar' };
    if (stage === 'presence') return { sound: null, caption: 'caption.engineNear' };
    return null;
  }
  if (stage === 'cue') {
    return { sound: 'threatCue', caption: kind === 'fish' ? null : 'caption.shadow' };
  }
  if (stage === 'presence' && kind === 'bird') return { sound: 'step', caption: 'caption.step' };
  if (stage === 'chase' && kind === 'fish') return { sound: 'rush', caption: 'caption.rush' };
  return null;
}

/** A strike or a charge, hit or miss: what is heard is the same. */
export function strikeCue(kind: ThreatKind): Cue {
  if (kind === 'fish') return { sound: 'rush', caption: 'caption.rush' };
  return { sound: 'splash', caption: 'caption.strike' };
}

/**
 * How loud the trawler's engine is as the net moves to a stage, as a share of
 * its loudest: far off, then overhead, then gone. Null for any other threat.
 */
export function engineLevel(
  kind: ThreatKind,
  stage: ThreatStage,
  levels: EngineLevels,
): number | null {
  if (kind !== 'net') return null;
  if (stage === 'cue') return levels.cue;
  return stage === 'idle' || stage === 'release' ? 0 : levels.near;
}

export interface EngineLevels {
  /** Once a life in the lagoon, far off (T135). */
  far: number;
  /** The net's cue, and the hull overhead. */
  cue: number;
  near: number;
}

/** The threat has gone. */
export const RELIEF: Cue = { sound: 'relief', caption: 'caption.relief' };

/** What the shrimp is doing, for its own sounds that last. */
export interface OwnDoing {
  mode: MotionMode;
  /** Pixels per second. */
  speed: number;
  activity: ActivityName;
  /** How deep in the sand it is, 0 out to 1 dug in. */
  depth?: number;
}

/**
 * How loud each of the shrimp's own lasting sounds is, 0 to 1: tiny crunches
 * while grazing, a glassy wash while sensing, the hiss of the sand while
 * digging in or out.
 */
export function ownLoops(doing: OwnDoing): Record<LoopName, number> {
  const depth = doing.depth ?? 0;
  return {
    graze: doing.activity === 'grazing' ? 1 : 0,
    sense: doing.activity === 'sensing' ? 1 : 0,
    burrow: depth > 0 && depth < 1 ? 1 : 0,
  };
}

/** How fast she walks and swims, each as a share of its full pace: how fast her legs are heard (T181). */
export function ownPace(
  doing: OwnDoing,
  full: { walk: number; swim: number },
): { walk: number; swim: number } {
  const share = (of: number) => (of > 0 ? Math.min(1, doing.speed / of) : 0);
  return {
    walk: doing.mode === 'walk' && doing.activity !== 'grazing' ? share(full.walk) : 0,
    swim: doing.mode === 'swim' ? share(full.swim) : 0,
  };
}
