import { usePathname, useSelectedLayoutSegments } from "next/navigation";

/**
 * The page's path, the same on the server as in the browser.
 *
 * `usePathname()` alone is not, in two cases that both left the header hidden or doubled:
 * - the home page rebuilt by the host's timed refresh (ISR) is rendered as "/index";
 * - the prerendered 404 page is rendered as if it were the home page, though it is served at the
 *   address that was asked for. Its route segment gives it away: the home page has none.
 */
export function usePagePath(): string {
  const pathname = usePathname();
  const segments = useSelectedLayoutSegments();
  if (pathname !== "/" && pathname !== "/index") return pathname;
  return segments?.length ? "/_not-found" : "/";
}
