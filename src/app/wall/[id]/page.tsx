import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Drawing from "@/components/wall/Drawing";
import WallItem from "@/components/wall/WallItem";
import ShareLinks from "@/components/ui/share-links";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { panelById } from "@/lib/wall-data";

export const revalidate = 3600;
/** Drawn when first asked for, then kept for an hour. */
export const generateStaticParams = async () => [];

type Props = { params: Promise<{ id: string }> };
const titleOf = (name: string) => (name ? `A panel by ${name}` : "A panel by a visitor");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const panel = await panelById(id);
  if (!panel) return { title: "No such panel", robots: { index: false } };
  return pageMetadata({
    title: titleOf(panel.name),
    description: "Drawn by hand on the wall of Sahil Bansal's portfolio. Watch it being drawn, or leave one of your own.",
    path: `/wall/${id}`,
    noindex: true,
  });
}

/** One panel from the wall on its own page, so it can be shared. */
export default async function PanelPage({ params }: Props) {
  const { id } = await params;
  const panel = await panelById(id);
  if (!panel) notFound();
  return (
    <div className="container-page pb-20 pt-24 sm:pt-28">
      <Link href="/wall" className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-accent">
        <ArrowLeft aria-hidden className="size-4" /> The whole wall
      </Link>
      <h1 className="display mt-4 text-4xl sm:text-5xl">{titleOf(panel.name)}</h1>
      <div className="mt-8 max-w-3xl">
        <WallItem {...panel} linked={false}>
          <Drawing art={panel} label={titleOf(panel.name)} />
        </WallItem>
      </div>
      <div className="mt-10 flex max-w-3xl flex-wrap items-center justify-between gap-6">
        <ShareLinks url={absoluteUrl(`/wall/${id}`)} title={titleOf(panel.name)} label="Share it" />
        <Link href="/wall" className="btn-primary">
          Draw your own
        </Link>
      </div>
    </div>
  );
}
