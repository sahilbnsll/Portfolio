"use client";

/** Mutes or unmutes the site's sounds (lib/sfx.ts). The choice is remembered on this device. */

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { onSoundChange, setSound, soundOn } from "@/lib/sfx";

export default function SoundToggle({ className }: { className?: string }) {
  // null until mounted: the server cannot know the stored choice, so the icon waits for the browser
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    setOn(soundOn());
    return onSoundChange(setOn);
  }, []);
  return (
    <button
      type="button"
      onClick={() => setSound(!(on ?? true))}
      aria-pressed={on ?? true}
      aria-label="Sound effects"
      title={on === false ? "Sound is off" : "Sound is on"}
      className={cn(
        "grid size-10 place-items-center rounded-md text-ink-2 transition-colors hover:bg-panel hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
        className,
      )}
    >
      {on === false ? <VolumeX key="off" className="icon-swap size-[18px]" aria-hidden /> : <Volume2 key="on" className="icon-swap size-[18px]" aria-hidden />}
    </button>
  );
}
