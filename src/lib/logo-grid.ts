// Geometry of the skills "logo cloud": a bordered grid of cells with a "+" where four cells meet,
// like the logo-cloud reference. The grid is always a full rectangle (empty filler cells complete the
// last row), so every junction has four cells around it. Pure, so it is unit-tested in Node.

/** Number of cells in the rectangle: `n` skills rounded up to whole rows of `cols`. */
export function totalCells(n: number, cols: number): number {
  if (n <= 0 || cols <= 0) return 0;
  return Math.ceil(n / cols) * cols;
}

/** Empty cells needed after `n` skills to finish the last row. */
export function fillerCount(n: number, cols: number): number {
  return totalCells(n, cols) - Math.max(0, n);
}

/**
 * Does the bottom-right corner of cell `i` (0-based, reading order) sit on a junction of four cells?
 * Cells on the last column or last row have no cell to the right or below, so no junction there.
 */
export function hasJunction(i: number, n: number, cols: number): boolean {
  const total = totalCells(n, cols);
  if (i < 0 || i >= total) return false;
  const rows = total / cols;
  return i % cols < cols - 1 && Math.floor(i / cols) < rows - 1;
}

/** Vendor words that many skills start with; skipped so "Amazon EKS" and "Amazon ECS" tell apart. */
const VENDOR = new Set(["amazon", "aws"]);

/**
 * Two letters for a skill with no logo: "n8n" -> "N8", "Jira Service Management" -> "JS",
 * "Incident Response" -> "IR", and past a vendor prefix: "Amazon EKS" -> "EK", "AWS CloudWatch" -> "CL".
 */
export function initials(name: string): string {
  let words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1 && VENDOR.has(words[0].toLowerCase())) words = words.slice(1);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
