import Scene from "@/components/manga/Scene";

/** A line between chapters whose words are inked in one by one as it crosses the screen. */
export default function Beat({ children }: { children: string }) {
  const words = children.split(" ");
  return (
    <Scene as="p" className="bt-line display container-page" style={{ "--n": words.length } as React.CSSProperties}>
      {words.map((w, i) => (
        <span key={i} style={{ "--i": i } as React.CSSProperties}>
          {w}{" "}
        </span>
      ))}
    </Scene>
  );
}
