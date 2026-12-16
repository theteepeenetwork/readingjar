import { describe, expect, it } from "vitest";
import { PHASES } from "./phonics";
import { CHECKED_AGAINST, SCHEME_GUIDE, SCHEMES } from "./schemeGuide";

// The scheme guide on the Progression page is written by hand against the
// progression. When data/phonics-code.json changes, these fail until the guide
// has been re-read and CHECKED_AGAINST updated to match.
describe("scheme guide stays in step with the progression", () => {
  const taught = PHASES.filter((p) => p.steps.length);

  it("has a row for every phase with steps, in order", () => {
    expect(SCHEME_GUIDE.map((r) => r.phaseId)).toEqual(taught.map((p) => p.id));
  });

  it("was written against the current steps and sounds", () => {
    const now = Object.fromEntries(taught.flatMap((p) => p.steps.map((s) => [s.id, s.newSpellings.join(" ")])));
    expect(now, "The progression changed: re-read src/data/schemeGuide.ts, fix any step numbers or sounds it names, then update CHECKED_AGAINST").toEqual(CHECKED_AGAINST);
  });

  it("fills every scheme for every phase", () => {
    for (const row of SCHEME_GUIDE) for (const c of SCHEMES) {
      expect(row.cells[c.id]?.match, `${row.phaseId} ${c.name}`).toBeTruthy();
      expect(row.cells[c.id]?.note, `${row.phaseId} ${c.name}`).toBeTruthy();
    }
  });

  it("names only steps that exist", () => {
    for (const row of SCHEME_GUIDE) {
      const steps = PHASES.find((p) => p.id === row.phaseId)!.steps.length;
      for (const cell of Object.values(row.cells)) {
        for (const m of `${cell.match} ${cell.note}`.matchAll(/[Ss]teps? (\d+)(?: to (\d+))?/g)) {
          expect(Number(m[2] ?? m[1]), `${row.phaseId}: "${m[0]}"`).toBeLessThanOrEqual(steps);
        }
      }
    }
  });
});
