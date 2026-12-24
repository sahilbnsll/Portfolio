import type { Metadata } from "next";
import Desk from "@/components/wall/Desk";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({ title: "Desk", description: "A private page for running this site. It opens only with a key.", path: "/desk" }),
  robots: { index: false, follow: false },
};

/** /desk: Sahil's own page. Nothing links here, and without the key there is nothing on it. */
export default function DeskPage() {
  return (
    <div className="container-page pb-20 pt-28">
      <h1 className="display mb-8 text-5xl">Desk</h1>
      <Desk />
    </div>
  );
}
