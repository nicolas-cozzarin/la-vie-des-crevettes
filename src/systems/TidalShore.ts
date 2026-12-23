import Phaser from 'phaser';
import { IMAGE_SCALE } from '../art/fit';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { Current } from '../core/movement/currents';
import { Shore, type ShoreDef } from '../core/world/shore';
import { tideAt, type TideNow } from '../core/world/tide';
import type { AreaDef } from '../data/areas/types';
import { SHORE, TIDE } from '../data/tuning';
import type { ViewRect } from './AreaLoader';

/** Design pixels between two points of the height map. */
const GRAIN = 32;
/** The heights the map can hold: a byte runs from the first to the last. */
const LOWEST = -640;
const HIGHEST = 1400;

/**
 * Draws the rock and the water's edge over the view (T220). For each pixel it
 * reads the rock's height from a small map, and compares it with how high the
 * water stands. Below nought is a pool, where the bed shows through, darker
 * the deeper it is. Rock under water is dim and green. Rock just left by the
 * sea is dark and wet, and dries paler. Froth lies along the line itself.
 */
const FRAGMENT = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uHeights;
uniform sampler2D uRock;
uniform vec4 uView;
uniform vec2 uArea;
uniform vec2 uRange;
uniform float uTile;
uniform float uGrain;
uniform float uReach;
uniform float uDamp;
uniform float uTime;
varying vec2 outTexCoord;

float heightAt(vec2 at) {
  vec2 uv = clamp(at / uArea, 0.001, 0.999);
  return mix(uRange.x, uRange.y, texture2D(uHeights, vec2(uv.x, 1.0 - uv.y)).r);
}

void main() {
  vec2 at = uView.xy + vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uView.zw;
  vec2 tile = fract(at / uTile);
  vec3 rock = texture2D(uRock, vec2(tile.x, 1.0 - tile.y)).rgb;
  float light = dot(rock, vec3(0.3, 0.59, 0.11));
  float smoothHeight = heightAt(at);
  // The rock's own knobs and pits break up its edge and the water's.
  float height = smoothHeight + (light - 0.4) * 190.0;

  // The rim of a pool is worn round: lit where it faces the upper left, shaded where it faces away.
  vec2 slope = vec2(
    heightAt(at + vec2(uGrain, 0.0)) - heightAt(at - vec2(uGrain, 0.0)),
    heightAt(at + vec2(0.0, uGrain)) - heightAt(at - vec2(0.0, uGrain))
  ) / (2.0 * uGrain);
  float rim = exp(-pow((height - 26.0) / 52.0, 2.0));
  float facing = dot(slope, vec2(-0.6, -0.8));
  rock *= 1.0 - rim * facing * 0.5;

  // The water lifts and falls a little along its edge, all the time.
  float lap = 9.0 * sin(at.x / 210.0 + uTime * 0.9) + 7.0 * sin(at.y / 160.0 - uTime * 0.7);
  float above = height - uReach - lap;

  // Under water: rock where it is rock, and the pools darker with depth.
  float isRock = smoothstep(-26.0, 22.0, height);
  vec3 wetRock = rock * vec3(0.62, 0.80, 0.74) + vec3(0.0, 0.028, 0.03);
  float turf = smoothstep(0.0, 160.0, height) * (1.0 - smoothstep(420.0, 760.0, height));
  wetRock = mix(wetRock, wetRock * vec3(0.84, 1.04, 0.70), turf * 0.5);
  float under = smoothstep(20.0, 460.0, uReach - height);
  wetRock = mix(wetRock, vec3(0.10, 0.27, 0.30), under * 0.30);
  float deep = smoothstep(-20.0, -520.0, height) * 0.42 + smoothstep(0.0, 800.0, uReach) * 0.10;
  float foot = exp(-pow((height + 40.0) / 34.0, 2.0)) * 0.34;
  vec4 water = mix(vec4(0.05, 0.20, 0.25, max(deep, foot)), vec4(wetRock, 1.0), isRock);
  // Thin water over rock near the edge catches the sky.
  float thin = exp(-pow(above / 62.0, 2.0));
  water = mix(water, vec4(0.70, 0.84, 0.80, 1.0), thin * 0.16);

  // Above water: dark where it is still wet, paler as it dries, salt in the hollows.
  float wet = 1.0 - smoothstep(uDamp - 90.0, uDamp + 70.0, height);
  vec3 dry = rock * vec3(1.34, 1.27, 1.16) + vec3(0.035, 0.028, 0.012);
  vec3 damp = rock * vec3(0.74, 0.76, 0.76);
  vec3 bare = mix(dry, damp, wet);

  float out_ = smoothstep(-5.0, 7.0, above);
  vec4 color = mix(water, vec4(bare, 1.0), out_);

  // Froth: a broken line along the edge, and a fainter one the last wave left.
  float broken = 0.55 + 0.45 * sin(at.x / 23.0 + sin(at.y / 31.0 + uTime * 0.6) * 2.4);
  float line = exp(-pow((above + 4.0) / 7.0, 2.0)) * broken;
  float left_ = exp(-pow((above + 34.0) / 6.0, 2.0)) * (1.0 - broken) * 0.45;
  color = mix(color, vec4(0.95, 0.98, 0.96, 1.0), clamp(line * 0.72 + left_, 0.0, 0.85));

  gl_FragColor = vec4(color.rgb * color.a, color.a);
}
`;

/**
 * The rocky shore of a place: the tide that covers and leaves it, what the
 * water holds, and how it all looks (doc 17, "The shore"; T220). The rules are
 * in `core/world/shore` and `core/world/tide`.
 */
export class TidalShore {
  readonly shore: Shore;
  tide: TideNow;
  /** How high the rock is still wet: it follows the water up at once and dries slowly. */
  private damp: number;
  private time = 0;
  private view: ViewRect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly quad: Phaser.GameObjects.Shader | null;
  /** The currents that run with the tide, as they run now, and at the full ebb. */
  private readonly runs: { now: Current; full: { vx: number; vy: number } }[] = [];

  constructor(scene: Phaser.Scene, area: AreaDef, def: ShoreDef, seconds: number) {
    this.shore = new Shore(def, area.size);
    this.tide = tideAt(seconds, TIDE);
    this.shore.level = this.tide.level;
    this.damp = this.shore.reach();
    for (const current of area.currents ?? []) {
      if (current.tide) this.runs.push({ now: current, full: { vx: current.vx, vy: current.vy } });
    }
    this.run();
    this.quad = this.draw(scene, area);
  }

  /** Lay the rock and the water under the view. Call after the camera moves. */
  place(view: ViewRect): void {
    this.view = view;
    this.quad?.setPosition(view.x, view.y).setSize(view.w, view.h);
  }

  /** The clock has moved on: the water stands where the tide has it. */
  update(dt: number, seconds: number): void {
    this.tide = tideAt(seconds, TIDE);
    this.shore.level = this.tide.level;
    const reach = this.shore.reach();
    this.damp = Math.max(reach, this.damp - SHORE.drying * dt);
    this.time += dt;
    this.run();
  }

  /** The gullies' currents: out with the ebb, in with the flood, still when the sea stands. */
  private run(): void {
    for (const { now, full } of this.runs) {
      now.vx = -this.tide.run * full.vx;
      now.vy = -this.tide.run * full.vy;
    }
  }

  private draw(scene: Phaser.Scene, area: AreaDef): Phaser.GameObjects.Shader | null {
    if (!(scene.sys.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return null;
    const heights = this.heightMap(scene, area);
    const rock = ensureTexture(scene, 'pools.rock');
    const tile = scene.textures.getFrame(rock).width / IMAGE_SCALE;
    return scene.add
      .shader(
        {
          name: 'TidalShore',
          fragmentSource: FRAGMENT,
          setupUniforms: (set: (name: string, value: unknown) => void) => {
            const { x, y, w, h } = this.view;
            set('uHeights', 0);
            set('uRock', 1);
            set('uView', [x, y, w, h]);
            set('uArea', [area.size.w, area.size.h]);
            set('uRange', [LOWEST, HIGHEST]);
            set('uTile', tile);
            set('uGrain', GRAIN);
            set('uReach', this.shore.reach());
            set('uDamp', this.damp);
            set('uTime', this.time);
          },
        },
        0,
        0,
        1,
        1,
        [heights, rock],
      )
      .setOrigin(0)
      .setDepth(DEPTH.bed + 0.6);
  }

  /** The rock's heights as a small grey picture, which the shader reads smoothly between its points. */
  private heightMap(scene: Phaser.Scene, area: AreaDef): string {
    const key = `shore.${area.id}`;
    if (scene.textures.exists(key)) return key;
    const w = Math.ceil(area.size.w / GRAIN);
    const h = Math.ceil(area.size.h / GRAIN);
    const texture = scene.textures.createCanvas(key, w, h);
    if (!texture) throw new Error(`Could not create the image "${key}"`);
    const ctx = texture.context;
    const picture = ctx.createImageData(w, h);
    for (let row = 0; row < h; row++) {
      for (let column = 0; column < w; column++) {
        const x = ((column + 0.5) / w) * area.size.w;
        const y = ((row + 0.5) / h) * area.size.h;
        const share = (this.shore.height(x, y) - LOWEST) / (HIGHEST - LOWEST);
        const grey = Math.round(255 * Math.max(0, Math.min(1, share)));
        const at = (row * w + column) * 4;
        picture.data[at] = grey;
        picture.data[at + 1] = grey;
        picture.data[at + 2] = grey;
        picture.data[at + 3] = 255;
      }
    }
    ctx.putImageData(picture, 0, 0);
    texture.refresh();
    return key;
  }
}
