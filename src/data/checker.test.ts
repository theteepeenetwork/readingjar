import { describe, expect, it } from "vitest";
import { checkText, splitWord } from "./checker";
import { allowedAt } from "./phonics";

describe("decodability checker", () => {
  it("passes a clean Phase 2 sentence", () => {
    const r = checkText("Pip is a pig. Pip has a big red hat.", "ls-2.5");
    expect(r.decodable).toBe(true);
    expect(r.wordCount).toBe(10);
  });
  it("flags a spelling taught at a later step", () => {
    expect(checkText("a big hat", "ls-2.4").flags.map((f) => f.word)).toEqual(["big", "hat"]);
    expect(checkText("a big hat", "ls-2.5").decodable).toBe(true);
  });
  it("flags a Phase 3 digraph in a Phase 2 book", () => {
    expect(checkText("The ship is big.", "ls-2.5").flags).toEqual([{ word: "ship", reason: "adjacent consonants", split: ["s", "h", "i", "p"] }]);
    expect(checkText("The ship is big.", "ls-3.3").decodable).toBe(true);
  });
  it("flags adjacent consonants before Phase 4 and allows them after", () => {
    expect(checkText("hats", "ls-3.7").flags[0].reason).toBe("adjacent consonants");
    expect(checkText("hats", "ls-4.1").decodable).toBe(true);
  });
  it("allows tricky words of the phase, not of later phases, and counts them", () => {
    const r = checkText("I go to the hill.", "ls-2.5");
    expect(r.decodable).toBe(true);
    expect(r.trickyWordsUsed.sort()).toEqual(["go", "i", "the", "to"]);
    expect(checkText("she", "ls-2.5").decodable).toBe(false);
    expect(checkText("she", "ls-3.3").decodable).toBe(true);
  });
  it("warns above four different tricky words", () => {
    expect(checkText("I go to the hill, no, into it", "ls-2.5").tooManyTricky).toBe(true);
  });
  it("ignores capitals and flags apostrophes", () => {
    expect(checkText("Pop! POP!", "ls-2.3").decodable).toBe(true);
    expect(checkText("Bud's map", "ls-2.5").flags[0].reason).toBe("apostrophe");
  });
  it("keeps early exceptions like 'and' and 'of'", () => {
    expect(checkText("a cup of mud and a bun", "ls-2.5").decodable).toBe(true);
  });
  it("splits with backtracking", () => {
    expect(splitWord("night", allowedAt("ls-3.4").spellings)).toEqual(["n", "igh", "t"]);
  });
  it("refuses an unknown level", () => {
    expect(() => allowedAt("ls-9")).toThrow();
  });
});
