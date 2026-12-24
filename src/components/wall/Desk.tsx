"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { CountEvent } from "@/lib/count";
import type { Panel } from "@/lib/wall";
import Drawing from "./Drawing";

const KEY = "desk-key";
const NAMES: Record<CountEvent, string> = {
  "savings-import": "Bills read by the estimator",
  "savings-compare": "Bills compared with an older one",
  "savings-share": "Savings plans shared",
  "savings-send": "Savings plans sent to you",
  "oncall-start": "On-call games started",
  "oncall-end": "On-call games finished",
  "plan-check": "Terraform plans checked",
  "job-match": "Job descriptions compared",
  "recruiter-view": "Recruiter mode switched on",
  "wall-post": "Drawings sent",
  booking: "Calls booked",
  "letter-sent": "Letters sent",
};
type Data = { waiting: Panel[]; up: Panel[]; totals: Partial<Record<CountEvent, number>> };

/** Sahil's desk: drawings to approve, and what was used in the last 30 days. */
export default function Desk() {
  const id = useId();
  const [key, setKey] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState("");

  const ask = useCallback(async (k: string, body?: unknown) => {
    const res = await fetch("/api/desk", {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${k}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message ?? `The server answered ${res.status}.`);
    return j;
  }, []);
  const load = useCallback(
    async (k: string) => {
      setBusy(true);
      setMessage("");
      try {
        setData(await ask(k));
        sessionStorage.setItem(KEY, k);
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "No answer.");
      }
      setBusy(false);
    },
    [ask],
  );
  useEffect(() => {
    const k = sessionStorage.getItem(KEY);
    if (k) {
      setKey(k);
      void load(k);
    }
  }, [load]);
  const act = async (panel: string, what: "approve" | "hide" | "delete") => {
    setBusy(true);
    setSure("");
    try {
      await ask(key, { id: panel, do: what });
      await load(key);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No answer.");
      setBusy(false);
    }
  };

  const list = (title: string, items: Panel[], main: "approve" | "hide", empty: string) => (
    <section aria-label={title} className="mt-14">
      <h2 className="display border-b-2 border-frame pb-3 text-3xl">
        {title} <span className="font-sans text-lg font-semibold text-ink-2">{items.length}</span>
      </h2>
      {items.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id} className="border-[3px] border-frame bg-paper">
              <Drawing strokes={p.strokes} label={`Drawing by ${p.name || "no name"}`} />
              <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-frame p-3">
                <span className="mr-auto font-semibold">{p.name || "No name"}</span>
                {sure === p.id ? (
                  <button type="button" disabled={busy} className="btn-primary" onClick={() => void act(p.id, "delete")}>
                    Delete for good
                  </button>
                ) : (
                  <>
                    <button type="button" disabled={busy} className="btn-ghost" onClick={() => setSure(p.id)}>
                      Delete
                    </button>
                    <button type="button" disabled={busy} className="btn-primary" onClick={() => void act(p.id, main)}>
                      {main === "approve" ? "Put it up" : "Take it down"}
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-ink-2">{empty}</p>
      )}
    </section>
  );

  return (
    <div aria-busy={busy}>
      {!data && (
        <form
          className="max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            void load(key);
          }}
        >
          <label htmlFor={`${id}-key`} className="block font-semibold">
            Desk key
          </label>
          <input
            id={`${id}-key`}
            type="password"
            autoComplete="current-password"
            required
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="field mt-2"
          />
          <button type="submit" disabled={busy} className="btn-primary mt-4">
            {busy ? "Opening…" : "Open"}
          </button>
        </form>
      )}
      <p role="alert" className="mt-4 font-medium text-accent empty:hidden">
        {message}
      </p>
      {data && (
        <>
          <button
            type="button"
            className="min-h-11 font-semibold underline underline-offset-4 hover:text-accent"
            onClick={() => {
              sessionStorage.removeItem(KEY);
              setData(null);
              setKey("");
            }}
          >
            Lock the desk
          </button>
          {list("Waiting", data.waiting, "approve", "Nothing to look at.")}
          <section aria-label="Used in the last 30 days" className="mt-14">
            <h2 className="display border-b-2 border-frame pb-3 text-3xl">Used in the last 30 days</h2>
            <dl className="mt-3 grid gap-x-12 sm:grid-cols-2">
              {(Object.keys(NAMES) as CountEvent[]).map((e) => (
                <div key={e} className="flex justify-between gap-4 border-b border-line py-2.5">
                  <dt>{NAMES[e]}</dt>
                  <dd className="font-mono font-bold tabular-nums">{data.totals[e] ?? 0}</dd>
                </div>
              ))}
            </dl>
          </section>
          {list("On the wall", data.up, "hide", "Nothing is up.")}
        </>
      )}
    </div>
  );
}
