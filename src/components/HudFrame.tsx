/**
 * Four thin corner brackets that frame the viewport, the instrument-panel edge many award-winning
 * 3D sites wear. Decorative only: never takes the pointer, hidden from assistive tech, wide screens
 * only, and not drawn over the home page's laptop intro (globals.css).
 */
export default function HudFrame() {
  const corner = "absolute size-3.5 border-foreground/25";
  return (
    <div aria-hidden="true" className="hud-frame pointer-events-none fixed inset-3 z-30 hidden xl:block">
      <span className={`${corner} left-0 top-0 border-l border-t`} />
      <span className={`${corner} right-0 top-0 border-r border-t`} />
      <span className={`${corner} bottom-0 left-0 border-b border-l`} />
      <span className={`${corner} bottom-0 right-0 border-b border-r`} />
    </div>
  );
}
