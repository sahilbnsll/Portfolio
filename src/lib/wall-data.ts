import { cache } from "react";
import { db, dbReady, logDb } from "@/lib/db";
import { toPanels, type Panel } from "@/lib/wall";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The newest approved panels. Empty when the database is missing or not answering: the page still opens. */
export async function newestPanels(limit = 60, revalidate = 3600): Promise<Panel[]> {
  if (!dbReady()) return [];
  try {
    return toPanels(await db(`wall?select=id,name,strokes,look,hearts&approved=is.true&order=created_at.desc&limit=${limit}`, { revalidate }));
  } catch (e) {
    logDb("wall", e);
    return [];
  }
}

/** One approved panel, or null when there is none by that id. Throws when the database doesn't answer. */
export const panelById = cache(async (id: string): Promise<Panel | null> => {
  if (!UUID.test(id) || !dbReady()) return null;
  return toPanels(await db(`wall?select=id,name,strokes,look,hearts&approved=is.true&id=eq.${id}`, { revalidate: 3600 }))[0] ?? null;
});
