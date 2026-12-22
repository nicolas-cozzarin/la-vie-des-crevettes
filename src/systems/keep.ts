import {
  loadSave,
  saveOf,
  withCarnet,
  withOtherLife,
  writeSave,
  type SavePlace,
} from '../core/save/save';
import type { KeyValueStore } from '../core/save/store';
import type { Life } from '../core/progress/life';
import { OTHER_LIFE_PLACES } from '../data/discoveries';

/** Keeps the life in the one save slot. Returns false if the browser would not keep it. */
export function keepLife(store: KeyValueStore, life: Life, place: SavePlace): boolean {
  return writeSave(store, saveOf(life, place));
}

/** Brings the save's carnet up to the life under way, and leaves its story where it was kept (T160). */
export function keepCarnet(store: KeyValueStore, life: Life): boolean {
  const save = loadSave(store);
  if (!save) return false;
  return writeSave(store, withCarnet(save, life));
}

/**
 * Adds what the other life has found to the save: its cards and its places,
 * nothing else (T158). With no save there is nothing to add to. Returns
 * false if nothing was kept.
 */
export function keepOtherLife(store: KeyValueStore, life: Life): boolean {
  const save = loadSave(store);
  if (!save) return false;
  return writeSave(store, withOtherLife(save, life, OTHER_LIFE_PLACES));
}
