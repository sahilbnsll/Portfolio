import { ArrowUpRight } from "lucide-react";
import Image from "@/components/ui/image";
import certificationsData from "@/data/certifications.json";

const hostOf = (url: string) => new URL(url).hostname.replace(/^(www|api)\./, "");

/**
 * Certificates as three tickets. Each is one link to the credential: at rest it shows the ID, and on
 * hover or focus an ink curtain opens from the middle to say what it covers. Touch screens have no
 * hover, so there the curtain is open. All CSS.
 */
export default function Certificates() {
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {certificationsData.certifications.map((c) => (
        <li key={c.credentialId} className="flex">
          <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="comic-panel-link group flex w-full flex-col bg-paper">
            <span className="flex flex-1 flex-col p-6">
              <span className="flex items-start justify-between">
                {c.organization.includes("AWS") ? (
                  <span className="grid h-12 w-16 place-items-center border-2 border-[#15171a] bg-[#fdfaf3]">
                    <Image src="/icons/tools/Aws.svg" alt="" width={40} height={24} className="h-auto w-10" />
                  </span>
                ) : (
                  <span aria-hidden className="grid h-12 place-items-center border-2 border-[#15171a] bg-[#fdfaf3] px-3 font-black italic text-[#15171a]">
                    {c.organization}
                  </span>
                )}
                <ArrowUpRight aria-hidden className="size-5 text-ink-2 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
              <span className="display mt-6 block text-2xl leading-tight">{c.name}</span>
              <span className="mt-2 block text-sm text-ink-2">
                {c.organization}, {c.issueDate}
              </span>
            </span>
            <span className="relative block h-32 border-t-2 border-dashed border-frame">
              <span className="absolute inset-0 flex flex-col justify-center px-6">
                <span className="text-sm text-ink-2">Credential ID</span>
                <span className="break-all font-mono text-sm font-semibold">{c.credentialId}</span>
              </span>
              <span className="absolute inset-0 transition-[clip-path] duration-300 ease-out [clip-path:inset(0)] group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)] motion-reduce:transition-none [@media(hover:hover)]:[clip-path:inset(0_50%)] flex flex-col justify-between bg-ink px-6 py-4 text-paper">
                <span className="text-sm leading-snug">{c.summary}</span>
                <span className="text-sm font-bold underline decoration-2 underline-offset-4">
                  Verify on {hostOf(c.credentialUrl)}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
