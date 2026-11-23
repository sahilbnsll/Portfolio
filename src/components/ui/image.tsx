"use client";

import { forwardRef } from "react";
import NextImage, { type ImageProps } from "next/image";
import imageLoader from "@/lib/image-loader";

/**
 * next/image with the site's own loader (src/lib/image-loader.ts): pictures come from the resized
 * copies built into public/img-opt, never the host's metered optimiser. next.config sets
 * `loader: "custom"`, so an Image used without this wrapper fails loudly instead of quietly
 * going back to the optimiser. (The loader is passed here rather than through `loaderFile`, which
 * the Turbopack dev server does not support.)
 */
const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(props, ref) {
  return <NextImage ref={ref} loader={imageLoader} {...props} />;
});
export default Image;
export type { ImageProps };
