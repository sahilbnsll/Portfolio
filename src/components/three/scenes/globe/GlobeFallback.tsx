/**
 * The still globe: shown on the server, while the 3D code loads, and wherever WebGL is off. A CSS
 * sphere the same size and place as the 3D one: a dotted, softly lit disc with an accent rim and a
 * pin roughly where India sits in the 3D view.
 */
export default function GlobeFallback() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center [container-type:size]">
      <div className="relative size-[74.6cqmin] rounded-full">
        {/* atmosphere */}
        <div
          className="absolute -inset-[16%] rounded-full"
          style={{
            background:
              "radial-gradient(circle closest-side, transparent 74%, hsl(var(--primary) / 0.2) 76%, hsl(var(--primary) / 0.06) 86%, transparent 100%)",
          }}
        />
        {/* body, lit from the upper left, with a dotted surface */}
        <div
          className="absolute inset-0 overflow-hidden rounded-full border border-primary/25"
          style={{
            background:
              "radial-gradient(circle at 34% 30%, hsl(var(--card)) 0%, hsl(var(--card)) 45%, hsl(var(--muted-foreground) / 0.12) 100%)",
            boxShadow: "inset 0 0 2.5rem hsl(var(--primary) / 0.22)",
          }}
        >
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage: "radial-gradient(hsl(var(--primary) / 0.55) 0.9px, transparent 1.3px)",
              backgroundSize: "7px 7px",
              maskImage: "radial-gradient(circle at 45% 42%, black 25%, transparent 72%)",
              WebkitMaskImage: "radial-gradient(circle at 45% 42%, black 25%, transparent 72%)",
            }}
          />
        </div>
        {/* pin */}
        <span className="absolute left-1/2 top-[44%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_0_6px_hsl(var(--primary)/0.18),0_0_18px_4px_hsl(var(--primary)/0.35)]" />
      </div>
    </div>
  );
}
