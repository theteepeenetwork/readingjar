import { describe, expect, it } from "vitest";
import { addEntry, booksRead, classSummary, completeBooks, daysBetween, fetchClassLog, initials, newestFirst, removeEntry, shortDate, type LogEntry } from "./readingLog";

const e = (id: string, pupilId: string, bookSlug: string, readOn: string, readWell = false): LogEntry =>
  ({ id, pupilId, bookSlug, readOn, readNumber: null, fit: null, readWell });

const log = {
  pupils: [{ id: "a", firstName: "Amara" }, { id: "b", firstName: "Ben" }, { id: "c", firstName: "Cal" }],
  entries: [
    e("1", "a", "sat", "2026-12-01"),
    e("2", "a", "sat", "2026-12-03", true),
    e("3", "a", "pat", "2026-12-15"),
    e("4", "b", "sat", "2026-11-20", true),
  ],
};

describe("reading log rules", () => {
  it("counts days and writes short dates", () => {
    expect(daysBetween("2026-12-01", "2026-12-16")).toBe(15);
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2); // across the clocks changing
    expect(shortDate("2026-12-16", "2026-12-16")).toBe("16 Dec");
    expect(shortDate("2025-07-04", "2026-12-16")).toBe("4 Jul 2025");
  });

  it("a book is complete once any read of it was read well", () => {
    expect([...completeBooks(log.entries, "a")]).toEqual(["sat"]);
    expect(completeBooks(log.entries, "c").size).toBe(0);
  });

  it("lists the books a pupil has read, latest first, with when each was completed", () => {
    expect(booksRead(log.entries, "a")).toEqual([
      { slug: "pat", reads: 1, lastRead: "2026-12-15", complete: false, completedOn: null },
      { slug: "sat", reads: 2, lastRead: "2026-12-03", complete: true, completedOn: "2026-12-03" },
    ]);
  });

  it("puts the longest wait first, never-heard at the top, and shows the book being read", () => {
    const s = classSummary(log, "2026-12-16");
    expect(s.map((x) => x.pupil.firstName)).toEqual(["Cal", "Ben", "Amara"]);
    expect(s[0]).toMatchObject({ lastHeard: null, daysSince: null, readsRecent: 0, currentBook: null, completeCount: 0 });
    expect(s[1]).toMatchObject({ daysSince: 26, currentBook: null, completeCount: 1 }); // finished sat
    expect(s[2]).toMatchObject({ lastHeard: "2026-12-15", daysSince: 1, readsRecent: 3, currentBook: "pat", completeCount: 1 });
  });

  it("orders entries newest first, keeping the server's order within a day", () => {
    const same = [e("x", "a", "sat", "2026-12-01"), e("y", "a", "pat", "2026-12-01"), e("z", "a", "pat", "2026-11-01")];
    expect(newestFirst(same).map((x) => x.id)).toEqual(["y", "x", "z"]);
  });

  it("makes initials, never anything more", () => {
    expect(initials("Amara")).toBe("A");
    expect(initials("Sam T")).toBe("ST");
  });
});

describe("talking to StoryJar", () => {
  const reply = (status: number, body?: unknown) => async () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("sends a new read as same-origin JSON", async () => {
    let seen: RequestInit | undefined;
    const r = await addEntry({ pupilId: "a", bookSlug: "sat", readOn: "2026-12-16", readNumber: 1, fit: "right", readWell: true },
      async (_i, init) => { seen = init; return new Response(JSON.stringify({ entry: e("9", "a", "sat", "2026-12-16", true) }), { status: 201 }); });
    expect(r.ok).toBe(true);
    expect(seen?.method).toBe("POST");
    expect(seen?.credentials).toBe("same-origin");
    expect((seen?.headers as Record<string, string>)["content-type"]).toBe("application/json");
  });

  it("passes StoryJar's own sentence on, and spots a signed-out teacher", async () => {
    expect(await fetchClassLog("x", reply(404, { error: { type: "not_found", message: "That class isn't one of yours." } })))
      .toEqual({ ok: false, message: "That class isn't one of yours." });
    expect(await fetchClassLog("x", reply(401, { error: {} }))).toMatchObject({ ok: false, signedOut: true });
    expect(await fetchClassLog("x", async () => { throw new Error("offline"); })).toMatchObject({ ok: false });
  });

  it("a removal answers 204 with no body", async () => {
    expect(await removeEntry("1", reply(204))).toEqual({ ok: true, value: true });
  });
});
