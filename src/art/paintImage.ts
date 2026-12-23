import { PAINTERS } from './painters';

const cache = new Map<string, HTMLCanvasElement>();

/** Use a picture that came from a file in place of the painter of that name. */
export function keepImage(name: string, image: HTMLImageElement): void {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d')?.drawImage(image, 0, 0);
  cache.set(name, canvas);
}

/** One picture from its file, ready to draw. */
export async function fetchImage(address: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = address;
  await image.decode();
  return image;
}

/** Use these pictures, loaded from files, in place of the painters of the same name. */
export async function useFiles(files: Readonly<Record<string, string>>): Promise<void> {
  await Promise.all(
    Object.entries(files).map(async ([name, address]) => {
      keepImage(name, await fetchImage(address));
    }),
  );
}

/** Paint a picture once and keep it. */
export function paintImage(name: string): HTMLCanvasElement {
  const kept = cache.get(name);
  if (kept) return kept;
  const painter = PAINTERS[name];
  if (!painter) throw new Error(`No painter for "${name}"`);
  const canvas = document.createElement('canvas');
  canvas.width = painter.width;
  canvas.height = painter.height;
  painter.paint(canvas.getContext('2d') as CanvasRenderingContext2D, painter.width, painter.height);
  cache.set(name, canvas);
  return canvas;
}
