import { describe, expect, it } from "vitest";
import { knownBefore, seriesSounds } from "./phonics";

describe("seriesSounds", () => {
  it("names the steps a series covers and the sounds they teach", () => {
    const ss = seriesSounds(["ls-2.1", "ls-2.1", "ls-2.2", "ls-2.3"])!;
    expect(ss.range).toBe("Phase 2, steps 1 to 3");
    expect(ss.focus).toEqual(["s", "a", "t", "p", "i", "n", "m", "d", "g", "o", "c", "k"]);
    expect(ss.knownBefore).toEqual([]);
  });
  it("lists what a child knows before a later series starts", () => {
    const ss = seriesSounds(["ls-3.5", "ls-3.7"])!;
    expect(ss.range).toBe("Phase 3, steps 5 to 7");
    expect(ss.knownBefore).toContain("igh");
    expect(ss.knownBefore).not.toContain("oo");
    expect(knownBefore("ls-2.2")).toEqual(["s", "a", "t", "p"]);
  });
  it("says one step plainly", () => {
    expect(seriesSounds(["ls-2.5"])!.range).toBe("Phase 2, step 5");
  });
});
