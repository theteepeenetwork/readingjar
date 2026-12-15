import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseBook } from "./books";
import plan from "../../data/library.json";

// Read the books from disk: import.meta.glob is Vite's, and these tests run in Node.
const root = join(__dirname, "../../books");
const books = readdirSync(root).filter((d) => d !== "pictures").flatMap((dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith(".md")).map((f) => parseBook(f.replace(/\.md$/, ""), readFileSync(join(root, dir, f), "utf8"))));

describe("the written books", () => {
  it("there are some", () => expect(books.length).toBeGreaterThan(0));
  for (const b of books) {
    describe(b.title, () => {
      it("is decodable at its level", () => expect(b.report.flags).toEqual([]));
      it("keeps tricky words scarce", () => expect(b.report.tooManyTricky).toBe(false));
      it("has a pre-read page, pages with pictures, teacher notes and a 4 to 6 question quiz", () => {
        expect(b.preRead.length).toBeGreaterThan(0);
        expect(b.pages.length).toBeGreaterThan(0);
        for (const p of b.pages) expect(p.pictureBrief).not.toBe("");
        expect(b.teacherNotes.length).toBe(3);
        expect(b.quiz.length).toBeGreaterThanOrEqual(4);
        expect(b.quiz.length).toBeLessThanOrEqual(6);
        for (const q of b.quiz) { expect(q.options.length).toBeGreaterThanOrEqual(2); expect(q.options.length).toBeLessThanOrEqual(4); }
      });
      it("fits StoryJar's limits", () => {
        for (const p of b.pages) expect(p.text.join("\n").length).toBeLessThanOrEqual(2000);
        for (const q of b.quiz) { expect(q.prompt.length).toBeLessThanOrEqual(300); for (const o of q.options) expect(o.length).toBeLessThanOrEqual(120); }
      });
      it("is in the library plan", () => {
        const s = plan.series.find((x) => x.title === b.series);
        expect(s?.books.some((x) => x.title === b.title && x.level === b.level)).toBe(true);
      });
    });
  }
});
