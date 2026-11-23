/**
 * next/image loader for the site's own pictures: serves the resized WebP copies that
 * scripts/optimize-images.mjs writes to public/img-opt at build time, instead of the host's image
 * optimiser (metered: past its quota every new size failed with 402 and the pictures went blank).
 *
 * Anything else (SVGs, other folders, remote URLs) is served as it is.
 */
export const IMAGE_WIDTHS = [64, 128, 256, 384, 640, 828, 1200, 1920] as const;

const RESIZABLE = /^\/img\/(?!og\/)[^?#]+\.(?:jpe?g|png|webp|avif)$/i;

export function optimizedImageUrl(src: string, width: number): string {
  if (!RESIZABLE.test(src)) return src;
  const w = IMAGE_WIDTHS.find((x) => x >= width) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1];
  return `/img-opt/${src.slice("/img/".length)}-${w}.webp`;
}

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return optimizedImageUrl(src, width);
}
