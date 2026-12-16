import { describe, expect, it } from "vitest";
import { BOOKS, seriesOf } from "./library";
import { bookToActivity, hasAllPictures, MIN_WORDS_PX, pupilPreRead, sendToStoryjar, storyLayout, STORYJAR_BOOKS, SAFE, wordRows, WORD_ROWS_SPACE } from "./toStoryjar";

const tapTap = BOOKS.filter((b) => b.series === "Tap! Tap!").sort((a, b) => a.order - b.order);

describe("a book as a StoryJar activity", () => {
  it("has all six Tap! Tap! books, each with a picture for every page", () => {
    expect(tapTap).toHaveLength(6);
    for (const b of tapTap) expect(hasAllPictures(b), b.slug).toBe(true);
  });

  it("gives the pupil the sounds, the words to sound out and the tricky words, and keeps the teacher's notes back", () => {
    const sat = pupilPreRead(tapTap[0]);
    expect(sat).toEqual({ sounds: ["s", "a", "t", "p"], words: ["sat", "tap", "Pat"], tricky: [] });
    const kit = pupilPreRead(tapTap[5]);
    expect(kit.tricky).toEqual(["the", "no"]);
    for (const b of BOOKS) {
      const p = pupilPreRead(b);
      expect(p.sounds.length, b.slug).toBeGreaterThan(0);
      const a = bookToActivity(b);
      expect(a.pages[0].alt).not.toMatch(/Vocabulary|Read 1/);
    }
  });

  it("is Before you read, one page per story page, then the quiz, within StoryJar's limits", () => {
    for (const book of tapTap) {
      const a = bookToActivity(book, seriesOf(book)?.title);
      expect(a.pages[0].kind).toBe("preread");
      expect(a.pages).toHaveLength(book.pages.length + 1);
      expect(a.pages.slice(1).every((p) => p.kind === "story" && p.url)).toBe(true);
      expect(a.pages.length + Math.ceil(a.questions.length / 2)).toBeLessThanOrEqual(30);
      for (const p of a.pages) expect(p.alt.length).toBeLessThanOrEqual(300);
      for (const q of a.questions) {
        expect(q.prompt.length).toBeLessThanOrEqual(300);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options.length).toBeLessThanOrEqual(4);
        for (const o of q.options) expect(o.length).toBeLessThanOrEqual(120);
        // A question never sends a child hunting for a page number.
        expect(q.prompt, book.slug).not.toMatch(/\bpage\b/i);
      }
      // Quiz pages hold two questions each, so an even count leaves no half-empty page.
      expect(a.questions.length % 2, book.slug).toBe(0);
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it("keeps the picture and the words inside the safe area, and the words big", () => {
    expect(SAFE).toMatchObject({ top: 130, bottom: 550 });
    const measure = (t: string, px: number) => t.length * px * 0.52;
    expect(storyLayout(["Pat sat."], measure).px).toBe(64);
    for (const book of BOOKS) for (const p of book.pages) {
      const lay = storyLayout(p.text, measure);
      const where = `${book.slug} page ${p.number}`;
      expect(lay.px, where).toBeGreaterThanOrEqual(MIN_WORDS_PX);
      for (const b of [lay.picture, lay.words]) {
        expect(b.y).toBeGreaterThanOrEqual(SAFE.top);
        expect(b.y + b.h).toBeLessThanOrEqual(SAFE.bottom);
        expect(b.x + b.w).toBeLessThanOrEqual(SAFE.right);
      }
      expect(lay.height, where).toBeLessThanOrEqual(lay.words.h);
      for (const r of lay.rows) expect(measure(r, lay.px), where).toBeLessThanOrEqual(lay.words.w);
    }
  });
  it("keeps the words to sound out on the page, however many a book has", () => {
    const measure = (t: string, px: number) => t.length * px * 0.52;
    const width = SAFE.right - SAFE.left;
    const nine = ["moon", "far", "dark", "night", "high", "air", "hear", "cow", "now"];
    const w9 = wordRows(nine, measure);
    expect(w9.rows).toHaveLength(2);
    for (const book of [...BOOKS.map((b) => pupilPreRead(b).words), nine]) {
      if (!book.length) continue;
      const w = wordRows(book, measure);
      expect(w.px, book.join(" ")).toBeGreaterThanOrEqual(24);
      expect(w.rows.join(" ").split(/\s+/)).toEqual(book);
      expect(w.rows.length * w.rowHeight + 8, book.join(" ")).toBeLessThanOrEqual(WORD_ROWS_SPACE);
      for (const r of w.rows) expect(measure(r, w.px), r).toBeLessThanOrEqual(width);
    }
  });
});

describe("sending to StoryJar", () => {
  const draft = bookToActivity(tapTap[0]);
  const ok = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("posts JSON with a picture for every page and returns the activity's path", async () => {
    let sent: { url: string; init?: RequestInit } | undefined;
    const r = await sendToStoryjar(draft, async () => "data:image/jpeg;base64,AAAA", async (url, init) => {
      sent = { url, init };
      return ok(201, { id: "a1", path: "/teacher/activities/a1", created: true })();
    });
    expect(r).toEqual({ ok: true, path: "/teacher/activities/a1", created: true });
    expect(sent!.url).toBe(STORYJAR_BOOKS);
    const body = JSON.parse(String(sent!.init!.body));
    expect(body.page_content).toHaveLength(tapTap[0].pages.length + 1);
    expect(body.page_content.every((c: { image?: unknown; heading?: unknown }) => c.image && !c.heading)).toBe(true);
  });

  it("says when the teacher is signed out, and passes StoryJar's own words on", async () => {
    expect(await sendToStoryjar(draft, async () => "x", ok(401, { error: { message: "no" } }))).toMatchObject({ ok: false, signedOut: true });
    expect(await sendToStoryjar(draft, async () => "x", ok(400, { error: { message: "Too long." } }))).toEqual({ ok: false, message: "Too long." });
  });

  it("never follows a path that is not a StoryJar activity", async () => {
    expect((await sendToStoryjar(draft, async () => "x", ok(200, { path: "https://evil.example/" }))).ok).toBe(false);
  });
});
