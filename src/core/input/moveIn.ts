/** A box on the page, by its edges, in CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Where the game's picture lies on the page, and how many CSS pixels one of its own takes. */
export interface PicturePlace {
  left: number;
  top: number;
  scale: number;
}

/** A tag in a top corner of the picture, in the picture's pixels: its outer edge, top and bottom. */
export interface CornerTag {
  side: 'left' | 'right';
  edge: number;
  top: number;
  bottom: number;
}

/**
 * How far a tag moves in from its corner, in the picture's pixels, so that a
 * button for a finger does not lie over it (doc 03, "On a phone or tablet";
 * T168). The buttons keep the size of a thumb and stand in the corners of the
 * screen, so whether they reach the tag depends on the screen: they stand
 * beside the picture on a long phone and above it on a tablet.
 */
export function moveIn(
  tag: CornerTag,
  button: Box | null,
  picture: PicturePlace,
  gap: number,
): number {
  if (!button || picture.scale <= 0) return 0;
  const across = (x: number): number => (x - picture.left) / picture.scale;
  const down = (y: number): number => (y - picture.top) / picture.scale;
  if (down(button.bottom) <= tag.top || down(button.top) >= tag.bottom) return 0;
  const by =
    tag.side === 'right'
      ? tag.edge - (across(button.left) - gap)
      : across(button.right) + gap - tag.edge;
  return Math.max(0, by);
}
