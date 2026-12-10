import Image from "@/components/ui/image";
import Scene from "@/components/manga/Scene";
import { PHOTOS } from "@/data/photos";
import { cn } from "@/lib/utils";

/**
 * A photo of Sahil, printed like a snapshot taped into the volume: white border, inked edge, a
 * strip of tape, a handwritten caption. It drops in and settles at its tilt when it comes into view
 * (see .polaroid in globals.css). Alt text comes from data/photos.ts.
 */
export default function Polaroid({
  src,
  caption,
  tilt = -3,
  sizes = "(min-width: 1024px) 18rem, 60vw",
  className,
  priority = false,
}: {
  src: string;
  /** a line about the work, never the photo's place name */
  caption: string;
  tilt?: number;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  const photo = PHOTOS.find((p) => p.src === src);
  return (
    <Scene progress={false} className={cn("polaroid", className)} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <figure className="polaroid-card">
        <span aria-hidden className="polaroid-tape" />
        <span className="relative block aspect-[4/5] overflow-hidden bg-panel">
          <Image src={src} alt={photo?.alt ?? "Sahil Bansal"} fill sizes={sizes} priority={priority} className="object-cover" />
        </span>
        <figcaption className="polaroid-caption">{caption}</figcaption>
      </figure>
    </Scene>
  );
}
