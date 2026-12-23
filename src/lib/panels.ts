/**
 * How many columns each panel of a manga page takes, given how wide it would like to be. A panel
 * that doesn't fit in what is left of its row, or that would leave a hole at the end of the page,
 * is widened to fill the gap: the gutters are ink, so an empty cell shows as a black block.
 */
export function packPanels(count: number, columns: number, want: (i: number) => number): number[] {
  const spans: number[] = [];
  let used = 0;
  for (let i = 0; i < count; i++) {
    const left = columns - used;
    let span = Math.min(want(i), left);
    const next = i + 1 < count ? want(i + 1) : Infinity;
    if (left - span > 0 && next > left - span) span = left;
    spans.push(span);
    used = (used + span) % columns;
  }
  return spans;
}
