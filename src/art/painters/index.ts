import type { Painter } from '../paint';
import { channelPainters } from './channel';
import { creaturePainters } from './creatures';
import { driftPainters } from './drift';
import { effectPainters } from './effects';
import { farmPainters } from './farm';
import { farmChangePainters } from './farmChanges';
import { bodyPainters } from './body';
import { iconPainters } from './icons';
import { notePainters } from './notes';
import { lagoonPainters } from './lagoon';
import { lagoonAnimalPainters } from './lagoonAnimals';
import { mangrovePainters } from './mangrove';
import { mapPainters } from './map';
import { pondPainters } from './pond';
import { boulderPainters } from './boulders';
import { edgePainters } from './edge';
import { covePainters } from './cove';
import { poolPainters } from './pools';
import { reefPainters } from './reef';
import { seaPainters } from './sea';
import { shadowPainters } from './shadow';
import { shrimpPainters } from './shrimp';
import { touchPainters } from './touch';
import { wastePainters } from './waste';
import { worldPainters } from './world';

/** Every painter, by image name. See docs/14-art-production.md. */
export const PAINTERS: Readonly<Record<string, Painter>> = {
  ...shrimpPainters,
  ...worldPainters,
  ...driftPainters,
  ...mangrovePainters,
  ...lagoonPainters,
  ...creaturePainters,
  ...lagoonAnimalPainters,
  ...channelPainters,
  ...pondPainters,
  ...farmPainters,
  ...farmChangePainters,
  ...shadowPainters,
  ...seaPainters,
  ...poolPainters,
  ...covePainters,
  ...reefPainters,
  ...boulderPainters,
  ...edgePainters,
  ...wastePainters,
  ...effectPainters,
  ...iconPainters,
  ...notePainters,
  ...bodyPainters,
  ...mapPainters,
  ...touchPainters,
};

/** Painters by family, for the atelier. `ground` is the colour shown behind them. */
export interface PainterGroup {
  id: string;
  title: string;
  ground: string;
  names: string[];
}

export const PAINTER_GROUPS: PainterGroup[] = [
  { id: 'shrimp', title: 'Shrimp parts', ground: '#5C4630', names: Object.keys(shrimpPainters) },
  { id: 'world', title: 'Shared', ground: '#E3D5AD', names: Object.keys(worldPainters) },
  { id: 'drift', title: 'Drift', ground: '#12394A', names: Object.keys(driftPainters) },
  { id: 'mangrove', title: 'Mangrove', ground: '#5C4630', names: Object.keys(mangrovePainters) },
  { id: 'lagoon', title: 'Lagoon', ground: '#E3D5AD', names: Object.keys(lagoonPainters) },
  { id: 'creatures', title: 'Creatures', ground: '#5C4630', names: Object.keys(creaturePainters) },
  {
    id: 'lagoonAnimals',
    title: 'Lagoon animals',
    ground: '#E3D5AD',
    names: Object.keys(lagoonAnimalPainters),
  },
  { id: 'channel', title: 'Channel', ground: '#33434A', names: Object.keys(channelPainters) },
  { id: 'pond', title: 'Pond (D39)', ground: '#33434A', names: Object.keys(pondPainters) },
  { id: 'farm', title: 'The other life', ground: '#E9ECE6', names: Object.keys(farmPainters) },
  {
    id: 'farmChanges',
    title: 'Another pond',
    ground: '#1E2418',
    names: Object.keys(farmChangePainters),
  },
  { id: 'shadow', title: 'The net', ground: '#4A5058', names: Object.keys(shadowPainters) },
  { id: 'sea', title: 'Open sea', ground: '#0A2E6E', names: Object.keys(seaPainters) },
  {
    id: 'pools',
    title: 'Tide pools (doc 17)',
    ground: '#6F675E',
    names: Object.keys(poolPainters),
  },
  {
    id: 'cove',
    title: 'The cove (doc 17)',
    ground: '#CDBE99',
    names: Object.keys(covePainters),
  },
  {
    id: 'reef',
    title: 'The reef (doc 17)',
    ground: '#DDD3BC',
    names: Object.keys(reefPainters),
  },
  {
    id: 'boulders',
    title: 'The boulders (doc 17)',
    ground: '#B4A992',
    names: Object.keys(boulderPainters),
  },
  {
    id: 'edge',
    title: 'The blue edge (doc 17)',
    ground: '#0A2E6E',
    names: Object.keys(edgePainters),
  },
  { id: 'waste', title: 'Litter (D43)', ground: '#A89C7C', names: Object.keys(wastePainters) },
  { id: 'effects', title: 'Effects', ground: '#3F4E52', names: Object.keys(effectPainters) },
  { id: 'icons', title: 'Journal marks', ground: '#F6F1E4', names: Object.keys(iconPainters) },
  {
    id: 'notes',
    title: 'What shrimp do (T130)',
    ground: '#F6F1E4',
    names: Object.keys(notePainters),
  },
  { id: 'body', title: 'Your body (T131)', ground: '#F6F1E4', names: Object.keys(bodyPainters) },
  { id: 'map', title: 'The coast (T235)', ground: '#F6F1E4', names: Object.keys(mapPainters) },
  {
    id: 'touch',
    title: 'For a finger (T162)',
    ground: '#F6F1E4',
    names: Object.keys(touchPainters),
  },
];
