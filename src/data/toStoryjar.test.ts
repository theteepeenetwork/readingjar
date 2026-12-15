import { describe, expect, it } from "vitest";
import { BOOKS, seriesOf } from "./library";
import { bookToActivity, hasAllPictures, pictureBox, PAGE_H, sendToStoryjar, STORYJAR_BOOKS } from "./toStoryjar";

const tapTap = BOOKS.filter((b) => b.series === "Tap! Tap!").sort((a, b) => a.order - b.order);

describe("a book as a StoryJar activity", () => {
  it("has all six Tap! Tap! books, each with a picture for every page", () => {
    expect(tapTap).toHaveLength(6);
    for (const b of tapTap) expect(hasAllPictures(b), b.slug).toBe(true);
  });

  it("is Before you read, one page per story page, then the quiz, within StoryJar's limits", () => {
    for (const book of tapTap) {
      const a = bookToActivity(book, seriesOf(book)?.title);
      expect(a.pageContent[0].heading).toBe("Before you read");
      expect(a.pageContent[0].passage).not.toMatch(/\*/);
      expect(a.pageContent).toHaveLength(book.pages.length + 1);
      // Every page up to the last story page has a background, with no gap
      // (StoryJar blanks everything after the first page without one).
      expect(a.pictures.map((p) => p.page)).toEqual([0, ...book.pages.map((_, i) => i + 1)]);
      expect(a.pictures[0].url).toBeUndefined();
      expect(a.pictures.slice(1).every((p) => p.url)).toBe(true);
      expect(a.pageContent.length + Math.ceil(a.questions.length / 2)).toBeLessThanOrEqual(30);
      for (const c of a.pageContent) expect((c.passage ?? "").length).toBeLessThanOrEqual(2000);
      for (const q of a.questions) {
        expect(q.prompt.length).toBeLessThanOrEqual(300);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options.length).toBeLessThanOrEqual(4);
        for (const o of q.options) expect(o.length).toBeLessThanOrEqual(120);
      }
      expect(a.tags.length).toBeLessThanOrEqual(11);
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it("leaves room under the words for a picture", () => {
    for (const lines of [1, 2, 3]) {
      const box = pictureBox(lines);
      expect(box.y).toBeGreaterThan(24 + lines * 40);
      expect(box.y + box.h).toBeLessThanOrEqual(PAGE_H);
      expect(box.h).toBeGreaterThan(400);
    }
  });
});

describe("sending to StoryJar", () => {
  const draft = bookToActivity(tapTap[0]);
  const ok = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("posts JSON with every picture and returns the activity's path", async () => {
    let sent: { url: string; init?: RequestInit } | undefined;
    const r = await sendToStoryjar(draft, async () => "data:image/jpeg;base64,AAAA", async (url, init) => {
      sent = { url, init };
      return ok(201, { id: "a1", path: "/teacher/activities/a1", created: true })();
    });
    expect(r).toEqual({ ok: true, path: "/teacher/activities/a1", created: true });
    expect(sent!.url).toBe(STORYJAR_BOOKS);
    expect((sent!.init!.headers as Record<string, string>)["content-type"]).toBe("application/json");
    const body = JSON.parse(String(sent!.init!.body));
    expect(body.page_content.filter((c: { image?: unknown }) => c.image)).toHaveLength(tapTap[0].pages.length + 1);
  });

  it("says when the teacher is signed out, and passes StoryJar's own words on", async () => {
    expect(await sendToStoryjar(draft, async () => "x", ok(401, { error: { message: "no" } }))).toMatchObject({ ok: false, signedOut: true });
    expect(await sendToStoryjar(draft, async () => "x", ok(400, { error: { message: "Too long." } }))).toEqual({ ok: false, message: "Too long." });
  });

  it("never follows a path that is not a StoryJar activity", async () => {
    const r = await sendToStoryjar(draft, async () => "x", ok(200, { path: "https://evil.example/" }));
    expect(r.ok).toBe(false);
  });
});
