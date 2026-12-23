import type { DayPhase } from '../core/feelings/types';
import { TIDE_PHASES, type TidePhase } from '../core/world/tide';

/**
 * What the page's address asks for. Only this file reads it.
 *
 * `?explore=<area>` opens one place with no story, to look round it and say
 * what should change. It is a tool for the author, not part of the game, so it
 * has no menu entry and no text of its own.
 */
export function exploreRequest(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('explore');
}

/** `&at=x,y`: where to start in explore mode, in design pixels. */
export function exploreStart(): { x: number; y: number } | null {
  if (typeof window === 'undefined') return null;
  const at = new URLSearchParams(window.location.search).get('at');
  const match = at ? /^(\d+),(\d+)$/.exec(at) : null;
  return match ? { x: Number(match[1]), y: Number(match[2]) } : null;
}

/**
 * `&changes=fewer,sand`: with `?explore=pond`, the pond of "Another pond" with
 * these changes made (D51). Empty, its first night, before any. Null, the
 * pond as the farm's life has it.
 */
export function exploreChanges(): string[] | null {
  if (typeof window === 'undefined') return null;
  const changes = new URLSearchParams(window.location.search).get('changes');
  return changes === null ? null : changes.split(',').filter((one) => one !== '');
}

/** `?debug`: debug keys for the author, such as cycling the mood. Never in the game's menus. */
export function debugRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('debug');
}

/** Leaves the game for a page beside it, such as the one for teachers. The browser's Back returns. */
export function openPage(file: string): void {
  window.location.assign(file);
}

/** `&drawn`: every picture drawn by code, none from its painted file (D54), to compare the two. */
export function drawnRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('drawn');
}

/** `&time=dusk`: in explore mode, the time of day a place with a day cycle opens at. */
export function exploreTime(): DayPhase | null {
  if (typeof window === 'undefined') return null;
  const time = new URLSearchParams(window.location.search).get('time');
  return time === 'day' || time === 'dusk' || time === 'night' || time === 'dawn' ? time : null;
}

/** `&tide=low`: in explore mode, the part of the tide a place on the open coast opens at. */
export function exploreTide(): TidePhase | null {
  if (typeof window === 'undefined') return null;
  const asked = new URLSearchParams(window.location.search).get('tide');
  return TIDE_PHASES.find((phase) => phase === asked) ?? null;
}
