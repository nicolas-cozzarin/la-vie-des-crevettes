import { isFree, type Life } from './life';

/** A way out of a place, as the area's data gives it. */
export interface WayOut {
  /** Closed until this story step is done. */
  needsStep?: string;
  /** Leads back the way the story came: open in the free life only. */
  back?: boolean;
  /** Leads to the coast beyond the story, or from one of its places: open in the free life only (T221). */
  coast?: boolean;
}

/**
 * Whether a way out is open to this life. In the story it opens with its
 * step, and none leads back. In the free life every one is open (doc 02,
 * "Free life"; T163).
 */
export function isWayOpen(way: WayOut, life: Pick<Life, 'generation' | 'stepsDone'>): boolean {
  if (isFree(life)) return true;
  if (way.back || way.coast) return false;
  return way.needsStep === undefined || life.stepsDone.has(way.needsStep);
}
