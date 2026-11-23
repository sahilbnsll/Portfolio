/** The 404 scene as a still drawing: the server render, the placeholder while the 3D part loads,
 *  and what devices without WebGL keep. No three.js here, so it costs every page nothing. */
export function StillPicture() {
  const left: [number, number][] = [[120, 92], [80, 50], [62, 130], [30, 80], [96, 160], [40, 26]];
  const right: [number, number][] = [[360, 92], [400, 54], [414, 134], [452, 86], [380, 160]];
  const link = (a: [number, number], b: [number, number], k: string, cls: string) => (
    <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={cls} strokeWidth={1.5} />
  );
  return (
    <svg viewBox="0 0 480 190" className="h-full w-full" aria-hidden="true">
      <g className="stroke-muted-foreground/40">
        {[[1, 0], [2, 0], [4, 0], [3, 1], [3, 2], [5, 1], [5, 3], [4, 2]].map(([a, b], i) =>
          link(left[a], left[b], `l${i}`, ""),
        )}
      </g>
      <g className="stroke-muted-foreground/20" strokeDasharray="4 5">
        {[[1, 0], [2, 0], [4, 0], [3, 1], [3, 2], [4, 2]].map(([a, b], i) => link(right[a], right[b], `r${i}`, ""))}
      </g>
      {link(left[0], [218, 98], "bl", "stroke-primary")}
      {link(right[0], [266, 86], "br", "stroke-muted-foreground/40")}
      <circle cx={232} cy={128} r={3.5} className="fill-primary/60" />
      <circle cx={238} cy={156} r={2.5} className="fill-primary/30" />
      {left.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} className="fill-card stroke-primary" strokeWidth={2.5} />
      ))}
      {right.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} className="fill-card stroke-muted-foreground/40" strokeWidth={2.5} />
      ))}
    </svg>
  );
}
