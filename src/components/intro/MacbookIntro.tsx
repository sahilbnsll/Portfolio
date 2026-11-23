import "./macbook-intro.css";
import IntroControls from "./IntroControls";
import IntroLaptop3DLoader from "./IntroLaptop3DLoader";
import IntroLoader from "./IntroLoader";

/**
 * The home page's opening: a closed MacBook that opens as you scroll, wakes to the macOS desktop,
 * opens Safari, types sahilbansal.net, and zooms in until the Safari window is the page you are on.
 * The page shown in Safari is the live page itself (see src/lib/intro.ts), so the hand-over has
 * nothing to swap. All motion is scroll-driven CSS in macbook-intro.css.
 *
 * Rendered by the root layout before the page column (IntroGate: home page only). The scroll room
 * it needs (`.mb-track`) is rendered after the column, by `IntroTrack`.
 */
export default function MacbookIntro() {
  return (
    <>
      <IntroLoader />
      <div className="mb-overlay" aria-hidden="true">
        <div className="mb-backdrop" />
        <div className="mb-title">
          <p className="mb-kicker">~/sahilbansal.net</p>
          <p className="mb-name">Sahil Bansal</p>
          <p className="mb-role">DevOps &amp; Cloud Engineer</p>
        </div>
        {/* The 3D laptop (real model), shown once loaded (html.mb-3d). It renders the CSS laptop itself
            where it has to fall back to it, so that markup is not in every page load. */}
        <IntroLaptop3DLoader />
      </div>
      <IntroControls />
    </>
  );
}

/** The scroll room the intro plays over; sits after the page column so the column can stay sticky. */
export function IntroTrack() {
  return <div className="mb-track" aria-hidden="true" />;
}
