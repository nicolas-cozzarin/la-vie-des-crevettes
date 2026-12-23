import { PAINTERS } from './painters';

const cache = new Map<string, HTMLCanvasElement>();

/** Use these pictures, loaded from files, in place of the painters of the same name. */
export async function useFiles(files: Readonly<Record<string, string>>): Promise<void> {
  await Promise.all(
    Object.entries(files).map(async ([name, address]) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d')?.drawImage(image, 0, 0);
      cache.set(name, canvas);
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
