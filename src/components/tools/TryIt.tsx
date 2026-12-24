import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOLS, TRY_IT, type ToolPath } from "@/data/try-it";
import { cn } from "@/lib/utils";

/** Tools that go with a page: by its path, or a list. Renders nothing when there are none. */
export default function TryIt({
  path,
  tools = (path && TRY_IT[path]) || [],
  title = "Try it yourself",
  className,
}: {
  path?: string;
  tools?: readonly ToolPath[];
  title?: string;
  className?: string;
}) {
  if (!tools.length) return null;
  return (
    <section aria-labelledby="try-it" className={className}>
      <h2 id="try-it" className="display text-3xl">
        {title}
      </h2>
      <ul className={cn("mt-5 border-t-2 border-frame", tools.length > 2 && "grid gap-x-12 md:grid-cols-2")}>
        {tools.map((t) => (
          <li key={t}>
            <Link href={t} className="group flex h-full items-center gap-5 border-b-2 border-frame/15 py-4 hover:border-frame">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold group-hover:text-accent">{TOOLS[t].name}</span>
                <span className="block text-ink-2">{TOOLS[t].says}</span>
              </span>
              <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
