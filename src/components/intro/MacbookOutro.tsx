import "./macbook-intro.css";
import Laptop from "./Laptop";
import OutroCard from "./OutroCard";
import IntroLaptop3DLoader from "./IntroLaptop3DLoader";

/**
 * The home page's closing, the intro played backwards: scroll on past the footer and the page
 * shrinks back into Safari on the same MacBook, Safari quits, the screen sleeps, the lid closes,
 * and a thank-you note with ways to get in touch appears. Scrolling back up opens it again.
 *
 * It only exists once the intro has finished (html.mb-finished), on the same screens the intro runs
 * on. Rendered by the root layout after the page column, with its scroll room first, so the column
 * can stay pinned (its bottom at the window's bottom) while the outro plays. Motion: macbook-intro.css.
 */
export default function MacbookOutro() {
  return (
    <>
      <div className="mb-outro-track" aria-hidden="true" />
      <div className="mb-outro">
        <div className="mb-backdrop" aria-hidden="true" />
        <div className="mb-outro-scene" aria-hidden="true">
          <Laptop id="mb-out" />
          {/* the same 3D laptop as the intro, once loaded (html.mb-3d-out) */}
          <IntroLaptop3DLoader mode="outro" />
        </div>
        <OutroCard />
      </div>
    </>
  );
}
