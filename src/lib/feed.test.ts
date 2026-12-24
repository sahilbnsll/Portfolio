import { describe, expect, it } from "vitest";
import { GET as rss } from "@/app/feed.xml/route";
import { GET as json } from "@/app/feed.json/route";
import { feedPosts } from "./feed";

describe("feeds", () => {
  it("carry every post, newest first, with full text and full addresses", async () => {
    const posts = await feedPosts();
    expect(posts.length).toBeGreaterThan(10);
    expect(posts.map((p) => +p.date)).toEqual(posts.map((p) => +p.date).sort((a, b) => b - a));
    for (const p of posts) {
      expect(p.url).toMatch(/^https:\/\//);
      expect(p.html ?? "").not.toMatch(/(href|src)="\//);
    }
    expect(posts.some((p) => (p.html?.length ?? 0) > 2000)).toBe(true);
  });

  it("say the same thing in both formats", async () => {
    const xml = await (await rss()).text();
    const feed = (await (await json()).json()) as { items: { url: string }[] };
    expect(xml.match(/<item>/g)).toHaveLength(feed.items.length);
    for (const i of feed.items) expect(xml).toContain(i.url);
  });
});
