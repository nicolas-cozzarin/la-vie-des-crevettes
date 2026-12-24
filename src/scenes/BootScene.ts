import Phaser from 'phaser';
import { app } from '../app';
import { loadBody } from '../art/paintedFiles';
import { isPondChange } from '../core/farm/changes';
import { LANG_TAGS } from '../core/i18n';
import { isPlayableArea } from '../data/areas';
import { PAINTED_BODY, paintedFile } from '../data/painted';
import { drawnRequested, exploreChanges, exploreRequest, exploreStart } from '../platform/address';
import { loadFonts } from '../platform/fonts';

/** The longest the first screen waits for the fonts and for the shrimp's painted body. */
const WAIT_MS = 3000;

/** First scene. Sets up what every later scene relies on, then hands over. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    document.documentElement.lang = LANG_TAGS[app.settings.lang];
    const body = drawnRequested() ? [] : PAINTED_BODY;
    void Promise.all([loadFonts(WAIT_MS), loadBody(this, body, paintedFile, WAIT_MS)]).then(() =>
      this.next(),
    );
  }

  private next(): void {
    // Explore mode goes straight to the place asked for. See src/platform/address.ts.
    const explore = exploreRequest();
    if (explore === 'drift') {
      this.scene.start('Drift', { explore: true, at: exploreStart() ?? undefined });
      return;
    }
    // The other life's tank and bag are scenes of their own; its pond is a place.
    if (explore === 'tank' || explore === 'bag') {
      this.scene.start(explore === 'tank' ? 'Tank' : 'Bag', { explore: true });
      return;
    }
    if (explore !== null && isPlayableArea(explore)) {
      this.scene.start('Play', {
        area: explore,
        explore: true,
        at: exploreStart() ?? undefined,
        // "Another pond", with what has changed so far.
        changes: exploreChanges()?.filter(isPondChange),
      });
      return;
    }
    this.scene.start('Title');
  }
}
