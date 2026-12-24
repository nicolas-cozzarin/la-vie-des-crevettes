/**
 * How far into a text its sentence number `index` begins, 0 to 1 by letters
 * (T326). A text with fewer sentences gives 0. A voice goes through a text at
 * an even pace, so this is also when it is said.
 */
export function sentenceStart(text: string, index: number): number {
  const ends = [...text.matchAll(/[.?!…]+\s+(?=\S)/g)];
  const end = ends[index - 1];
  return end ? (end.index + end[0].length) / text.length : 0;
}
