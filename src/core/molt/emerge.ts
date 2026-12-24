/**
 * How the body gets out of its old shell, step by step (doc 10, "Molting";
 * T325). As seen in prawns of the same family (VIJAYAN1997): the shell of the
 * head comes off first, apart from the rest, then flicks of the body lift it
 * out of what is left, which stays in one piece. Nothing here draws.
 *
 * All of it is told from where the shrimp was when the molt began: `ahead`
 * along its heading and `aside` to the side it comes out on, in body lengths.
 */
export interface EmergeTuning {
  /** Shares of the molt, from and to: the head shell comes off, the head and legs are drawn out, the tail comes free. */
  lift: [number, number];
  draw: [number, number];
  free: [number, number];
  /** How many pulls draw the head and legs out, and how far the body folds in each, 0 to 1. */
  pulls: number;
  pull: number;
  /** Radians the head has turned away from the old shell once it is out. */
  turn: number;
  /** BL the last flick carries the body, the way the head points. */
  leap: number;
  /** How high the body rises over the old shell, as `RigPose.height`. */
  rise: number;
}

export interface Emerging {
  ahead: number;
  aside: number;
  /** Radians the head has turned toward that side, and the bend of the abdomen back into the old shell. */
  turn: number;
  bend: number;
  /** 0 stretched out, 1 folded as in a tail flip. */
  fold: number;
  rise: number;
  /** 0 to 1: how far the head shell is off, and the legs drawn in. */
  lid: number;
  legsIn: number;
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const between = (value: number, [from, to]: readonly [number, number]): number =>
  clamp((value - from) / (to - from));
const smooth = (value: number): number => {
  const v = clamp(value);
  return v * v * (3 - 2 * v);
};

/** How much a fold shortens the abdomen, as `ShrimpRig` draws it. */
const FOLDED = 0.42;
/** The share of each pull spent pulling; the rest is a breath. */
const PULLING = 0.62;

/**
 * The body `through` the molt, 0 to 1. `segments`: the lengths of the
 * abdomen's parts, front to back, in BL. Until the tail comes free its end
 * stays where it was, in the old shell, so the head goes where the bend lets it.
 */
export function emerging(through: number, segments: readonly number[], t: EmergeTuning): Emerging {
  const lid = smooth(between(through, t.lift));
  const drawing = between(through, t.draw);
  const freeing = between(through, t.free);

  // One pull after another, each with a breath behind it.
  const at = drawing * t.pulls;
  const pull = Math.min(t.pulls - 1, Math.floor(at));
  const inPull = clamp((at - pull) / PULLING);
  const drawn = (pull + smooth(inPull)) / t.pulls;
  const turn = t.turn * drawn;
  const pulling = drawing > 0 && drawing < 1 ? Math.sin(Math.PI * inPull) * t.pull : 0;

  // The last flick folds the tail out of the old shell, then opens as the body goes.
  const flick = freeing < 0.25 ? smooth(freeing / 0.25) : 1 - smooth((freeing - 0.25) / 0.45);
  const bend = -turn * (1 - smooth(freeing / 0.3));
  const gone = 1 - (1 - clamp((freeing - 0.1) / 0.9)) ** 2;

  // Where the head is, from the tail's end still in the old shell.
  const count = segments.length;
  let ahead = 0;
  let aside = 0;
  segments.forEach((length, index) => {
    const angle = turn * (1 - (index + 1) / count);
    const drawnLength = length * (1 - FOLDED * pulling);
    ahead += Math.cos(angle) * drawnLength - length;
    aside += Math.sin(angle) * drawnLength;
  });
  return {
    ahead: ahead + Math.cos(turn) * t.leap * gone,
    aside: aside + Math.sin(turn) * t.leap * gone,
    turn,
    bend,
    fold: Math.max(pulling, freeing > 0 ? flick : 0),
    rise: t.rise * Math.max(0.5 * drawn * (1 - freeing), Math.sin(Math.PI * freeing)),
    lid,
    legsIn: smooth(drawing / 0.15) * (1 - smooth((freeing - 0.4) / 0.4)),
  };
}
