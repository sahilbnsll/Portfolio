"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import { grouped, search, type Item } from "@/lib/search";
import { cn } from "@/lib/utils";

let index: Promise<Item[]> | null = null;
/** One fetch for the visit; a failed one is tried again next time. */
export function loadIndex(): Promise<Item[]> {
  index ??= fetch("/search.json").then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<Item[]>;
  });
  index.catch(() => (index = null));
  return index;
}

const PLURAL = { Page: "Pages", Tool: "Tools", "Case study": "Case studies", Essay: "Essays", Incident: "Incidents", Skill: "Skills" } as const;

export default function SearchDialog({ asked }: { asked: number }) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    input.current?.select();
    setFailed(false);
    loadIndex().then(setItems, () => setFailed(true));
  }, [asked]);

  const groups = useMemo(() => {
    if (!items) return [];
    // nothing typed yet: the things to try, then the pages
    return grouped(
      query.trim()
        ? search(items, query)
        : items
            .filter((i) => i.kind === "Tool" || i.kind === "Page")
            .slice(0, 14)
            .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "Tool" ? -1 : 1)),
    );
  }, [items, query]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  useEffect(() => setAt(0), [query]);

  const close = () => dialog.current?.close();
  const go = (i: Item | undefined, newTab = false) => {
    if (!i) return;
    if (i.away || newTab || i.href.endsWith(".pdf")) window.open(i.href, "_blank", "noopener,noreferrer");
    else {
      close();
      router.push(i.href);
    }
  };
  const step = (to: number) => {
    if (!flat.length) return;
    const n = (to + flat.length) % flat.length;
    setAt(n);
    list.current?.querySelector(`[data-n="${n}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") step(at + 1);
    else if (e.key === "ArrowUp") step(at - 1);
    else if (e.key === "Enter") go(flat[at], e.ctrlKey || e.metaKey);
    else if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) close();
    else return;
    e.preventDefault();
  };

  let n = -1;
  return (
    <dialog
      ref={dialog}
      aria-label="Search the site"
      onClick={(e) => e.target === e.currentTarget && close()}
      className="book-dialog mx-auto mb-0 mt-[min(12svh,7rem)] w-[min(100vw-1.5rem,42rem)] max-w-none overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-[#15171a]/70"
    >
      <div className="flex max-h-[min(76svh,38rem)] flex-col border-[3px] border-[#15171a] bg-paper shadow-[8px_8px_0_#c2410c]">
        <div className="flex items-center gap-3 border-b-2 border-frame px-4">
          <Search aria-hidden className="size-5 shrink-0 text-ink-2" />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={flat.length ? `${id}-${at}` : undefined}
            aria-autocomplete="list"
            aria-label="Search projects, essays, incidents and tools"
            placeholder="Projects, essays, incidents, tools…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={keys}
            maxLength={80}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent py-4 text-lg outline-none placeholder:text-ink-2"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close search"
            className="grid size-10 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-panel hover:text-ink"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div ref={list} id={`${id}-list`} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
          {groups.map((g) => (
            <div key={g.kind} role="group" aria-label={PLURAL[g.kind]} className="py-1.5">
              <p aria-hidden className="px-4 pb-1 text-xs font-semibold text-ink-2">
                {PLURAL[g.kind]}
              </p>
              {g.items.map((i) => {
                n++;
                const mine = n;
                const on = mine === at;
                return (
                  // the input keeps the focus and reads these out (aria-activedescendant)
                  <div
                    key={i.kind + i.title}
                    id={`${id}-${mine}`}
                    data-n={mine}
                    role="option"
                    aria-selected={on}
                    onPointerMove={() => at !== mine && setAt(mine)}
                    onClick={(e) => go(i, e.ctrlKey || e.metaKey)}
                    className={cn("mx-2 flex cursor-pointer items-center gap-3 px-2.5 py-2", on && "bg-ink text-paper")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{i.title}</span>
                      <span className={cn("block truncate text-sm", on ? "text-paper/80" : "text-ink-2")}>{i.about}</span>
                    </span>
                    {i.away ? (
                      <ArrowUpRight aria-label="opens another site" className="size-4 shrink-0" />
                    ) : on ? (
                      <CornerDownLeft aria-hidden className="size-4 shrink-0" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <p role="status" className={cn("px-5 text-ink-2", flat.length ? "sr-only" : "pb-8 pt-4")}>
          {failed
            ? "Search couldn't load. Check your connection and try again."
            : !items
              ? "Loading…"
              : flat.length
                ? `${flat.length} results`
                : `Nothing here matches “${query.trim()}”.`}
        </p>
        {items && !flat.length && !failed && (
          <button
            type="button"
            className="btn-ghost mx-5 mb-6 self-start"
            onClick={() => {
              close();
              window.dispatchEvent(new CustomEvent("chat:open", { detail: query.trim() }));
            }}
          >
            Ask the assistant instead
          </button>
        )}
      </div>
    </dialog>
  );
}
