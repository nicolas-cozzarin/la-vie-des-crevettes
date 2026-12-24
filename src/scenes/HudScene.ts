import Phaser from 'phaser';
import { app, PICTURE_GAP, type Device } from '../app';
import { ensureTexture } from '../art/TextureFactory';
import type { Action } from '../core/input/actions';
import { moveIn, type CornerTag } from '../core/input/moveIn';
import { touchImage } from '../data/touch';
import { TOUCH } from '../data/tuning';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, TINTS } from '../config';
import { debugState } from '../debug';
import { t } from '../i18n';
import type { SmallLine } from '../core/progress/SmallLines';
import type { LessonCard } from '../systems/KeyTeacher';
import { KeyCaps } from '../ui/KeyCaps';
import { PictureLabels, type PictureLabel } from '../ui/PictureLabels';
import { textStyle } from '../ui/text';

const HINT_Y = GAME_HEIGHT - 90;
/** The foot of a lesson's paper, the space inside it, and between the keys and the words (T307). */
const LESSON_FOOT = GAME_HEIGHT - 28;
const LESSON_PAD = { x: 34, y: 18 };
const LESSON_KEY = 58;
const LESSON_WORDS = 36;
/** Seconds a lesson takes to come and to go. */
const LESSON_FADE = 0.3;
/** The mood's name at the top left, the caption at the top middle (doc 12, "What shows over play"). */
const WORD_X = 60;
const WORD_Y = 70;
const CAPTION_Y = 70;
/** Seconds at most that a line says how to start the sound (T278). */
const SOUND_HINT = 8;
/** How far below its place the mood's name goes while an aim shows (D50, D57). */
const WORD_BELOW_AIM = 76;
/** The aim's paper, from top to bottom. */
const AIM_TALL = 56;
/** Captions show at 85%. */
const CAPTION_ALPHA = 0.85;
/** An activity's prompt sits above the line of hints, further up the larger the text. */
const promptY = (scale: number): number => HINT_Y - 72 * scale;
/** The narration sits above the prompt (T82). */
const narrationY = (scale: number): number => promptY(scale) - 100 * Math.sqrt(scale);
/** Pixels the labels on the picture keep above the middle of the narration, for two lines of it. */
const ABOVE_LINE = 78;
/** The carnet's mark beside a fact the narrator says (D48). */
const MARK_SIZE = 44;
/** A place's name, alone, high in the view. */
const PLACE_Y = 300;
/** The small line's right edge and middle (doc 12, "What shows over play"). */
const LINE_RIGHT = GAME_WIDTH - 60;
const LINE_Y = 70;
const LINE_ICON = 48;
/** How tall their paper is, at the usual text size. */
const WORD_TALL = 56;
const LINE_TALL = 68;
/** Seconds the mood's name takes to come and to go. */
const WORD_FADE = 0.5;
/** The colour fear's edges are drawn in: the deep water, almost black. */
const FEAR_EDGE = 0x0a1418;

/**
 * What lies over the play scene and stays with the screen: the colour of the
 * water, darker edges, paper grain, one prompt or one lesson at the bottom,
 * and, with "Name feelings on screen", the mood's name at the top. The mood
 * sets how dark the edges are (`MoodPresenter`).
 */
export class HudScene extends Phaser.Scene {
  private ready = false;
  /** Whether the narrator's words are dark, over a white floor (T191). */
  private dark = false;
  /** How to start the sound, for a gamepad (T278): its line, and the seconds it has shown, or null. */
  private hintText!: Phaser.GameObjects.Text;
  private hintPlate!: Phaser.GameObjects.Graphics;
  private soundHint: number | null = null;
  /** The lesson on screen (D58), its card as drawn, and how far it has come in, 0 to 1. */
  private lessonNow: LessonCard | null = null;
  private lessonDone = false;
  private lessonTag!: Phaser.GameObjects.Container;
  private lessonCaps: KeyCaps | null = null;
  private lessonShown = 0;
  private edges!: Phaser.GameObjects.Image;
  /** Glare's pale edges (doc 18, `nightEyes`; T137). */
  private glareEdges!: Phaser.GameObjects.Image;
  private fearEdges: Phaser.GameObjects.Image[] = [];
  private word!: Phaser.GameObjects.Text;
  private wordPlate!: Phaser.GameObjects.Graphics;
  /** The mood's name and the small line, each with its paper, moved in from a corner button (T168). */
  private wordTag!: Phaser.GameObjects.Container;
  private lineTag!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private promptPlate!: Phaser.GameObjects.Graphics;
  /** For a finger, a button's picture stands in the line where a key would be named (T162). */
  private promptPicture!: Phaser.GameObjects.Image;
  private promptAction: Action | null = null;
  /** What the prompt says, asked again when the player takes up another device (T276). */
  private promptSays: (() => string) | null = null;
  /** The device the lesson and the prompt speak of now. */
  private device: Device = 'keys';
  private narration!: Phaser.GameObjects.Text;
  private narrationPlate!: Phaser.GameObjects.Graphics;
  private narrationMark!: Phaser.GameObjects.Image;
  /** The aim of the farm or of the story, small at the top left, and its stroke once done (D50, D57). */
  private aimText!: Phaser.GameObjects.Text;
  private aimPlate!: Phaser.GameObjects.Graphics;
  private aimStroke!: Phaser.GameObjects.Graphics;
  /** All three, moved in from the corner button as the mood's name is (T168). */
  private aimTag!: Phaser.GameObjects.Container;
  private aimStruck = 0;
  /** An aim holds the corner, even at the moment one gives way to the next. */
  private aimHeld = false;
  private captionText!: Phaser.GameObjects.Text;
  private place!: Phaser.GameObjects.Text;
  /** What names things on the picture while the narrator explains it (T326). */
  private labels!: PictureLabels;
  private lineText!: Phaser.GameObjects.Text;
  private lineIcon!: Phaser.GameObjects.Image;
  private linePlate!: Phaser.GameObjects.Graphics;
  private lineNow: SmallLine | null = null;
  /** Where the small line's plate begins, for the caption to keep clear of it. */
  private lineLeft = GAME_WIDTH;
  private captionLow = false;
  /** The lesson and the prompt, together, so the dark of being cornered can take them away. */
  private lines!: Phaser.GameObjects.Container;
  /** The prompt's alpha, eased toward 1 while one is asked for. */
  private promptShown = 0;
  private promptWanted = false;
  /** Seconds since the word came, or -1 when none shows. */
  private wordAge = -1;
  private wordHold = 0;
  private wordWidth = 0;
  /** "Text size" in the settings: 1, 1.25 or 1.5. */
  private textScale = 1;

  constructor() {
    super('Hud');
  }

  init(data: { dark?: boolean }): void {
    this.dark = data.dark === true;
  }

  create(): void {
    this.textScale = app.settings.textScale;
    this.aimHeld = false;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;

    this.add.rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, TINTS.water, 0.14);
    this.edges = this.add
      .image(centerX, centerY, ensureTexture(this, 'fx.vignette'))
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    // Glare pales the edges, in the colour of sunlit sand (T137).
    this.glareEdges = this.add
      .image(centerX, centerY, ensureTexture(this, 'fx.glare'))
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setAlpha(0);
    // Fear darkens the edges: the same picture twice more, in near black.
    // Both cover the whole screen, since a smaller one would show its border.
    this.fearEdges = [0, 1].map(() =>
      this.add
        .image(centerX, centerY, ensureTexture(this, 'fx.vignette'))
        .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
        .setTint(FEAR_EDGE)
        .setAlpha(0),
    );
    this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, ensureTexture(this, 'fx.grain'))
      .setOrigin(0)
      .setTileScale(2)
      .setAlpha(0.07);

    this.soundHint = this.silent ? 0 : null;
    this.hintPlate = this.add.graphics().setAlpha(0);
    this.hintText = this.add
      .text(centerX, HINT_Y, '', textStyle(30 * this.textScale, COLORS.deepTeal))
      .setOrigin(0.5)
      .setAlpha(0);
    if (this.soundHint !== null) this.showSoundHint();
    this.lessonTag = this.add.container(0, 0).setAlpha(0);
    this.lessonNow = null;
    this.lessonDone = false;
    this.lessonCaps = null;
    this.lessonShown = 0;

    this.wordPlate = this.add.graphics().setAlpha(0);
    this.word = this.add
      .text(WORD_X + 28, WORD_Y, '', textStyle(28 * this.textScale, COLORS.deepTeal))
      .setOrigin(0, 0.5);
    this.word.setAlpha(0);
    this.wordTag = this.add.container(0, 0, [this.wordPlate, this.word]);
    this.wordAge = -1;

    this.aimPlate = this.add.graphics().setAlpha(0);
    this.aimText = this.add
      .text(WORD_X + 24, WORD_Y, '', textStyle(26 * this.textScale, COLORS.ink))
      .setOrigin(0, 0.5)
      .setAlpha(0);
    this.aimStroke = this.add.graphics().setAlpha(0);
    this.aimTag = this.add.container(0, 0, [this.aimPlate, this.aimText, this.aimStroke]);
    this.aimStruck = 0;

    this.promptPlate = this.add.graphics().setAlpha(0);
    this.promptText = this.add
      .text(centerX, promptY(this.textScale), '', textStyle(30 * this.textScale, COLORS.deepTeal))
      .setOrigin(0.5)
      .setAlpha(0);
    this.promptPicture = this.add
      .image(0, promptY(this.textScale), ensureTexture(this, 'touch.pause'))
      .setAlpha(0);
    this.promptAction = null;
    this.promptSays = null;
    this.device = app.device;
    this.promptShown = 0;
    this.promptWanted = false;
    this.narration = this.add
      .text(centerX, narrationY(this.textScale), '', {
        ...textStyle(36 * this.textScale, this.dark ? COLORS.deepTeal : COLORS.paper, FONTS.title),
        align: 'center',
        wordWrap: { width: 1400 },
      })
      .setOrigin(0.5)
      .setShadow(0, this.dark ? 0 : 2, this.dark ? '#FFFFFF' : '#000000', 10, false, true)
      .setAlpha(0);
    this.narrationPlate = this.add.graphics().setAlpha(0);
    this.narrationMark = this.add
      .image(0, narrationY(this.textScale), ensureTexture(this, 'icon.tab.feel'))
      .setAlpha(0);
    this.captionText = this.add
      .text(centerX, CAPTION_Y, '', textStyle(26 * this.textScale, COLORS.paper))
      .setOrigin(0.5)
      .setShadow(0, 2, '#000000', 8, false, true)
      .setAlpha(0);
    this.place = this.add
      .text(centerX, PLACE_Y, '', textStyle(56 * this.textScale, COLORS.paper, FONTS.title))
      .setOrigin(0.5)
      .setShadow(0, 2, '#000000', 12, false, true)
      .setAlpha(0);

    this.labels = new PictureLabels(this);
    this.linePlate = this.add.graphics().setAlpha(0);
    this.lineIcon = this.add.image(0, LINE_Y, ensureTexture(this, 'icon.type.find')).setAlpha(0);
    this.lineText = this.add
      .text(LINE_RIGHT - 24, LINE_Y, '', textStyle(26 * this.textScale, COLORS.ink))
      .setOrigin(1, 0.5)
      .setAlpha(0);
    this.lineTag = this.add.container(0, 0, [this.linePlate, this.lineIcon, this.lineText]);
    this.lineNow = null;
    this.keepClear();

    this.lines = this.add.container(0, 0, [
      this.hintPlate,
      this.hintText,
      this.promptPlate,
      this.promptText,
      this.promptPicture,
      this.lessonTag,
    ]);

    this.ready = true;
    debugState.hud = () => {
      const { line, word, aim } = this.corners();
      const [atLine, atWord, atAim] = [this.lineTag.x, this.wordTag.x, this.aimTag.x];
      return {
        lesson: this.lessonNow?.id ?? null,
        lessonDone: this.lessonDone,
        line: this.lineNow && { ...line, left: this.lineLeft + atLine, right: line.edge + atLine },
        word:
          this.wordAge < 0
            ? null
            : { ...word, left: word.edge + atWord, right: word.edge + this.wordWidth + atWord },
        labels: this.labels.texts,
        aim: !this.aimShown
          ? null
          : { ...aim, left: aim.edge + atAim, right: aim.edge + this.aimText.width + 48 + atAim },
      };
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.ready = false;
      debugState.hud = null;
    });
  }

  /** Played with a gamepad, in a browser that does not start the sound for one (T278). */
  private get silent(): boolean {
    return app.device === 'pad' && !app.sound.started;
  }

  /**
   * The button being taught, or null (D58, T306): its keys as drawn keys, and
   * a few words. `done`: the player has just done it. While one shows, the
   * prompt waits, so that only one thing is asked at a time.
   */
  lesson(card: LessonCard | null, done: boolean): void {
    if (!this.ready) return;
    if (card === this.lessonNow && done === this.lessonDone) return;
    const another = card !== null && card !== this.lessonNow;
    this.lessonNow = card;
    this.lessonDone = done;
    if (another) this.lessonShown = 0;
    if (card) this.drawLesson(card);
    this.askTouch();
  }

  /** The card: the keys on the left, the words on the right, and a tick at its corner once done. */
  private drawLesson(card: LessonCard): void {
    const scale = this.textScale;
    this.lessonTag.removeAll(true);
    const plate = this.add.graphics();
    this.lessonTag.add(plate);
    const caps = new KeyCaps(this, this.lessonTag, card.keys(), LESSON_KEY * scale, t('lesson.or'));
    const words = this.add
      .text(0, 0, card.words(), textStyle(LESSON_WORDS * scale, COLORS.ink))
      .setOrigin(0, 0.5);
    this.lessonTag.add(words);
    const pad = { x: LESSON_PAD.x * scale, y: LESSON_PAD.y * scale };
    const between = caps.width > 0 ? 24 * scale : 0;
    const width = pad.x * 2 + caps.width + between + words.width;
    const height = pad.y * 2 + Math.max(caps.height, words.height);
    words.setX(caps.width + between);
    plate.fillStyle(this.lessonDone ? TINTS.paleGreen : TINTS.paper, 0.94);
    const corner = 22 * scale;
    plate.fillRoundedRect(-pad.x, -height / 2, width, height, corner);
    if (this.lessonDone) this.drawTick(width - pad.x, -height / 2);
    this.lessonCaps = caps;
    this.lessonTag.setPosition((GAME_WIDTH - width) / 2 + pad.x, LESSON_FOOT - height / 2);
  }

  /** A tick in a small round of paper, about (x, y). */
  private drawTick(x: number, y: number): void {
    const r = 24 * this.textScale;
    const tick = this.add.graphics();
    tick.fillStyle(TINTS.paper, 1);
    tick.fillCircle(x, y, r);
    tick.lineStyle(r * 0.2, TINTS.deepTeal, 1);
    tick.strokeCircle(x, y, r);
    tick.beginPath();
    tick.moveTo(x - r * 0.42, y + r * 0.04);
    tick.lineTo(x - r * 0.1, y + r * 0.36);
    tick.lineTo(x + r * 0.46, y - r * 0.34);
    tick.strokePath();
    this.lessonTag.add(tick);
  }

  /** On a touch screen, the button that the lesson or the prompt speaks of lights up. */
  private askTouch(): void {
    if (this.lessonNow) app.touch.ask(this.lessonDone ? null : this.lessonNow.action);
    else app.touch.ask(this.promptWanted ? this.promptAction : null);
  }

  /**
   * How dark the edges are. `dark` 0 is the area's own edges and 1 is fear's,
   * reaching about a third into the picture. `lighter` takes some of the
   * usual edges away.
   */
  setEdges(dark: number, lighter: number, glare = 0): void {
    if (!this.ready) return;
    this.edges.setAlpha((1 - lighter) * (1 - glare));
    this.glareEdges.setAlpha(glare);
    for (const image of this.fearEdges) image.setAlpha(dark);
  }

  /** The mood's name, for a while, with "Name feelings on screen". */
  showWord(text: string, seconds: number): void {
    if (!this.ready) return;
    this.word.setText(text);
    const width = this.word.width + 56;
    this.wordWidth = width;
    this.wordPlate.clear();
    this.wordPlate.fillStyle(TINTS.paper, 0.72);
    const h = WORD_TALL * this.textScale;
    this.wordPlate.fillRoundedRect(WORD_X, WORD_Y - h / 2, width, h, h / 2);
    // A word already showing is replaced where it stands, without going dark first.
    this.wordAge = this.wordAge >= 0 ? this.word.alpha * WORD_FADE : 0;
    this.wordHold = seconds;
  }

  /**
   * The aim of the farm or of the story, or null, how visible it is, and how
   * far the pencil stroke is through it, 0 to 1 (D50, D57). The mood's name
   * makes room for it.
   */
  aim(text: string | null, alpha: number, struck: number): void {
    if (!this.ready) return;
    const shown = text === null ? 0 : alpha;
    this.aimHeld = text !== null;
    if (text !== null && text !== this.aimText.text) {
      this.aimText.setText(text);
      const width = this.aimText.width + 48;
      const h = AIM_TALL * this.textScale;
      this.aimPlate.clear();
      this.aimPlate.fillStyle(TINTS.paper, 0.88);
      this.aimPlate.fillRoundedRect(WORD_X, WORD_Y - h / 2, width, h, 10);
      this.aimStruck = 0;
      this.aimStroke.clear();
    }
    if (struck !== this.aimStruck) {
      this.aimStruck = struck;
      this.strikeAim(struck);
    }
    this.aimPlate.setAlpha(shown);
    this.aimText.setAlpha(shown);
    this.aimStroke.setAlpha(shown);
    const wordY = this.wordDown;
    this.word.setY(WORD_Y + wordY);
    this.wordPlate.setY(wordY);
  }

  private get aimShown(): boolean {
    return this.aimText.alpha > 0;
  }

  /** How far down the mood's name stands, to leave room for an aim. */
  private get wordDown(): number {
    return this.aimHeld ? WORD_BELOW_AIM * this.textScale : 0;
  }

  /** One pencil stroke through the words, a little uneven, as far as `share` of the way. */
  private strikeAim(share: number): void {
    this.aimStroke.clear();
    if (share <= 0) return;
    const from = WORD_X + 14;
    const length = (this.aimText.width + 20) * share;
    const steps = Math.max(2, Math.round(length / 14));
    this.aimStroke.lineStyle(3.2 * this.textScale, TINTS.ink, 0.8);
    this.aimStroke.beginPath();
    for (let step = 0; step <= steps; step++) {
      const along = (length * step) / steps;
      const y = WORD_Y + 3 + Math.sin(along * 0.021) * 2.2 - along * 0.008;
      if (step === 0) this.aimStroke.moveTo(from + along, y);
      else this.aimStroke.lineTo(from + along, y);
    }
    this.aimStroke.strokePath();
  }

  /**
   * The line of narration, or null, and how visible it is. The narrator
   * decides when. A fact comes with `mark`, the tab of its page, on a paper
   * disc to its left: the long version is in the carnet (D48).
   */
  narrate(text: string | null, alpha: number, mark: string | null = null): void {
    if (!this.ready) return;
    const changed = text !== null && text !== this.narration.text;
    if (changed) this.narration.setText(text);
    const shown = text === null ? 0 : alpha;
    this.narration.setAlpha(shown);
    if (mark === null || text === null) {
      this.narrationPlate.setAlpha(0);
      this.narrationMark.setAlpha(0);
      return;
    }
    if (changed || this.narrationMark.texture.key !== mark) {
      const size = MARK_SIZE * this.textScale;
      const x = GAME_WIDTH / 2 - this.narration.width / 2 - 20 - size / 2;
      this.narrationPlate.clear();
      this.narrationPlate.fillStyle(TINTS.paper, 0.85);
      this.narrationPlate.fillCircle(x, narrationY(this.textScale), size * 0.66);
      this.narrationMark
        .setTexture(ensureTexture(this, mark))
        .setDisplaySize(size, size)
        .setPosition(x, narrationY(this.textScale));
    }
    this.narrationPlate.setAlpha(shown);
    this.narrationMark.setAlpha(shown);
  }

  /** The caption of a sound that carries meaning, or null, and how visible it is. */
  caption(text: string | null, alpha: number): void {
    if (!this.ready) return;
    if (text !== null && text !== this.captionText.text) this.captionText.setText(text);
    this.captionText.setAlpha(text === null ? 0 : alpha * CAPTION_ALPHA);
    // A long caption beside a small line goes just under it, so the two never overlap.
    const lineShown = this.lineNow !== null && this.linePlate.alpha > 0;
    const left = this.lineLeft + this.lineTag.x;
    const clash = lineShown && this.captionText.getBounds().right > left - 24;
    // Once lowered, it stays there until it goes, rather than jumping back.
    this.captionLow = text !== null && (this.captionLow || clash);
    this.captionText.setY(this.captionLow ? CAPTION_Y + 80 * this.textScale : CAPTION_Y);
  }

  /** Labels on the picture, each with a line to what it names (T326). None hides them. */
  label(labels: readonly PictureLabel[]): void {
    if (!this.ready) return;
    this.labels.show(
      labels,
      this.textScale,
      narrationY(this.textScale) - ABOVE_LINE * this.textScale,
    );
  }

  /** A place's name, or null, and how visible it is. */
  placeName(text: string | null, alpha: number): void {
    if (!this.ready) return;
    if (text !== null && text !== this.place.text) this.place.setText(text);
    this.place.setAlpha(text === null ? 0 : alpha);
  }

  /**
   * The small line at the top right, or null, and how visible it is: a
   * paper tag with its mark and a few words. The queue decides which.
   */
  smallLine(line: SmallLine | null, alpha: number): void {
    if (!this.ready) return;
    if (line !== this.lineNow) {
      this.lineNow = line;
      if (line) {
        this.lineText.setText(line.text);
        const iconRoom = line.icon ? LINE_ICON + 14 : 0;
        const width = this.lineText.width + 48 + iconRoom;
        this.lineLeft = LINE_RIGHT - width;
        if (line.icon) {
          this.lineIcon
            .setTexture(ensureTexture(this, line.icon))
            .setDisplaySize(LINE_ICON, LINE_ICON)
            .setPosition(LINE_RIGHT - 24 - this.lineText.width - 14 - LINE_ICON / 2, LINE_Y);
        }
        this.lineIcon.setVisible(line.icon !== null);
        this.linePlate.clear();
        this.linePlate.fillStyle(TINTS.paper, 0.9);
        const h = LINE_TALL * this.textScale;
        this.linePlate.fillRoundedRect(LINE_RIGHT - width, LINE_Y - h / 2, width, h, 10);
      }
    }
    const shown = line ? alpha : 0;
    this.linePlate.setAlpha(shown);
    this.lineIcon.setAlpha(shown);
    this.lineText.setAlpha(shown);
  }

  /** How dark the picture is, from 0 to 1: the lesson and the prompt go with it. */
  hush(dark: number): void {
    if (!this.ready) return;
    this.lines.setAlpha(1 - dark);
  }

  /**
   * An activity's prompt, such as "Hold E to graze", or null to let it go.
   * The play scene decides when, and counts the first three times (doc 03).
   */
  prompt(says: (() => string) | null, action: Action | null = null): void {
    if (!this.ready) return;
    this.promptWanted = says !== null;
    const before = this.promptAction;
    if (says !== null) this.promptAction = action;
    this.askTouch();
    if (says === null) return;
    this.promptSays = says;
    const text = says();
    if (text === this.promptText.text && action === before) return;
    this.promptText.setText(text);
    this.layPicture(this.promptPicture, this.promptText, action);
    const width = this.promptText.width + 56;
    this.promptPlate.clear();
    this.promptPlate.fillStyle(TINTS.paper, 0.72);
    const h = 56 * this.textScale;
    this.promptPlate.fillRoundedRect(
      GAME_WIDTH / 2 - width / 2,
      promptY(this.textScale) - h / 2,
      width,
      h,
      h / 2,
    );
  }

  override update(_time: number, deltaMs: number): void {
    if (!this.ready) return;
    if (app.settings.textScale !== this.textScale) this.rescale(app.settings.textScale);
    if (app.device !== this.device) this.speakOf(app.device);
    this.keepClear();
    this.standAside();
    const dt = deltaMs / 1000;
    this.stepSoundHint(dt);
    this.stepLesson(dt);
    const prompt = this.promptWanted && !this.lessonNow ? 1 : 0;
    if (this.promptShown !== prompt) {
      const step = dt / 0.3;
      this.promptShown =
        prompt > this.promptShown
          ? Math.min(1, this.promptShown + step)
          : Math.max(0, this.promptShown - step);
      this.promptText.setAlpha(this.promptShown);
      this.promptPicture.setAlpha(this.promptShown);
      this.promptPlate.setAlpha(this.promptShown);
    }
    if (this.wordAge < 0) return;
    // The word comes in over half a second, stays, and goes in half a second.
    this.wordAge += dt;
    const out = this.wordAge - WORD_FADE - this.wordHold;
    const alpha = Math.max(0, Math.min(1, this.wordAge / WORD_FADE, 1 - out / WORD_FADE));
    this.word.setAlpha(alpha);
    this.wordPlate.setAlpha(alpha);
    if (out >= WORD_FADE) this.wordAge = -1;
  }

  /** Over the paused game stand the menu and all the commands: what is told below them would show through. */
  private standAside(): void {
    const paused = this.scene.isActive('Pause') || this.scene.isActive('Settings');
    const told = [
      this.lines,
      this.lineTag,
      this.narration,
      this.narrationPlate,
      this.narrationMark,
    ];
    for (const one of told) {
      one.setVisible(!paused);
    }
  }

  /** The lesson comes and goes, and its keys go down as they are pressed. */
  private stepLesson(dt: number): void {
    // The line about the sound stands in the same place, and comes first.
    const want = this.lessonNow && this.soundHint === null ? 1 : 0;
    const step = dt / LESSON_FADE;
    this.lessonShown =
      want > this.lessonShown
        ? Math.min(1, this.lessonShown + step)
        : Math.max(want, this.lessonShown - step);
    this.lessonTag.setAlpha(this.lessonShown);
    if (this.lessonShown > 0) this.lessonCaps?.light((action) => app.actions.isDown(action));
  }

  /** Where the lines of the top corners stand with nothing in their way. */
  private corners(): { line: CornerTag; word: CornerTag; aim: CornerTag } {
    const line = (LINE_TALL * this.textScale) / 2;
    const word = (WORD_TALL * this.textScale) / 2;
    const aim = (AIM_TALL * this.textScale) / 2;
    const wordY = WORD_Y + this.wordDown;
    return {
      line: { side: 'right', edge: LINE_RIGHT, top: LINE_Y - line, bottom: LINE_Y + line },
      word: { side: 'left', edge: WORD_X, top: wordY - word, bottom: wordY + word },
      aim: { side: 'left', edge: WORD_X, top: WORD_Y - aim, bottom: WORD_Y + aim },
    };
  }

  /** On a touch screen, those lines stand beside the buttons there, never under them (T168). */
  private keepClear(): void {
    const { left, top, width } = this.scale.canvasBounds;
    const picture = { left, top, scale: width / GAME_WIDTH };
    const { line, word, aim } = this.corners();
    const pause = app.touch.boxOf('pause');
    this.lineTag.setX(-moveIn(line, app.touch.boxOf('journal'), picture, TOUCH.beside));
    this.aimTag.setX(moveIn(aim, pause, picture, TOUCH.beside));
    // Under an aim, the mood's name stands in line with it.
    const inLine = this.aimHeld ? this.aimTag.x : 0;
    this.wordTag.setX(Math.max(inLine, moveIn(word, pause, picture, TOUCH.beside)));
  }

  /** The player has taken up the keys, the pad or the screen: what shows now names its buttons (T276). */
  private speakOf(device: Device): void {
    this.device = device;
    if (this.promptWanted) this.prompt(this.promptSays, this.promptAction);
    if (this.lessonNow) this.drawLesson(this.lessonNow);
  }

  /** "Text size" changed from the pause menu's settings: every line takes its new size. */
  private rescale(scale: number): void {
    this.textScale = scale;
    this.hintText.setFontSize(Math.max(20, 30 * scale));
    this.word.setFontSize(Math.max(20, 28 * scale));
    this.promptText.setFontSize(Math.max(20, 30 * scale));
    this.narration.setFontSize(Math.max(20, 36 * scale));
    this.captionText.setFontSize(Math.max(20, 26 * scale));
    this.place.setFontSize(Math.max(20, 56 * scale));
    this.lineText.setFontSize(Math.max(20, 26 * scale));
    // Its plate and stroke are drawn again with its words.
    this.aimText.setFontSize(Math.max(20, 26 * scale)).setText('');
    this.promptText.setY(promptY(scale));
    this.narration.setY(narrationY(scale));
    // The plates are drawn again at their new size when next shown.
    this.lineNow = null;
    this.promptText.setText('');
    if (this.promptWanted) this.prompt(this.promptSays, this.promptAction);
    if (this.lessonNow) this.drawLesson(this.lessonNow);
  }

  private showSoundHint(): void {
    const line = t('hint.sound');
    this.hintText.setText(line);
    this.hintPlate.clear();
    const width = this.hintText.width + 56;
    this.hintPlate.fillStyle(TINTS.paper, 0.72);
    const h = 56 * this.textScale;
    this.hintPlate.fillRoundedRect(GAME_WIDTH / 2 - width / 2, HINT_Y - h / 2, width, h, h / 2);
    this.tweens.add({ targets: [this.hintText, this.hintPlate], alpha: 1, duration: 600 });
  }

  /** The line about the sound goes once the sound has started, or after a while. */
  private stepSoundHint(dt: number): void {
    if (this.soundHint === null) return;
    this.soundHint += dt;
    if (this.silent && this.soundHint <= SOUND_HINT) return;
    this.soundHint = null;
    this.tweens.add({ targets: [this.hintText, this.hintPlate], alpha: 0, duration: 500 });
  }

  /** Lays a button's picture in the room a line keeps for it, or hides it where there is none. */
  private layPicture(
    picture: Phaser.GameObjects.Image,
    line: Phaser.GameObjects.Text,
    action: Action | null,
  ): void {
    const at = line.text.indexOf(PICTURE_GAP);
    const image = action === null ? null : touchImage(action);
    picture.setVisible(at >= 0 && image !== null);
    if (at < 0 || image === null) return;
    // The line has just been drawn, so its canvas still holds its font.
    const before = line.context.measureText(line.text.slice(0, at)).width;
    const gap = line.context.measureText(PICTURE_GAP).width;
    const size = 52 * this.textScale;
    picture
      .setTexture(ensureTexture(this, image))
      .setDisplaySize(size, size)
      .setPosition(line.x - line.width / 2 + before + gap / 2, line.y);
  }
}
