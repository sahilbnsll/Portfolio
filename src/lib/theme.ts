/**
 * Swap the theme class with transitions suppressed for one frame, so every colour changes
 * at once instead of each element easing between palettes on its own schedule (which reads
 * as flicker). Approach from Reactive Resume (MIT). Shared by the header's pull-cord switch
 * and the terminal's `theme` command.
 */
export function applyThemeClass(next: "light" | "dark") {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);

  root.classList.remove(next === "dark" ? "light" : "dark");
  root.classList.add(next);
  root.style.colorScheme = next;
  void window.getComputedStyle(root).color; // flush styles while transitions are off
  // A timer, not rAF: rAF never fires in a hidden tab, which would leave transitions off.
  window.setTimeout(() => style.remove(), 1);
}
