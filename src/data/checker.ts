// The decodability checker (SPEC §4). PROTOTYPE: until the hand-checked word map
// exists it splits each word into the longest spellings taught so far, and at
// Phases 2 and 3 flags adjacent consonants (Phase 4 content). It cannot hear how
// a word is said, so "her" or "chew" can pass at Phase 2: a person still reads
// every book before it is published.
import { allowedAt, type Allowed, VOWEL_SPELLINGS } from "./phonics";

export type FlagReason = "spelling not yet taught" | "adjacent consonants" | "apostrophe";
export interface Flag { word: string; reason: FlagReason; split?: string[] }
export interface CheckReport {
  level: string; wordCount: number; flags: Flag[]; trickyWordsUsed: string[];
  decodable: boolean; tooManyTricky: boolean;
}

export const MAX_TRICKY = 4;

/** Split a word into taught spellings, longest first, backtracking when a split dead-ends. */
export function splitWord(word: string, spellings: Set<string>): string[] | null {
  const out: string[] = [];
  const go = (i: number): boolean => {
    if (i === word.length) return true;
    for (let len = Math.min(3, word.length - i); len >= 1; len--) {
      const g = word.slice(i, i + len);
      if (spellings.has(g)) { out.push(g); if (go(i + len)) return true; out.pop(); }
    }
    return false;
  };
  return go(0) ? out : null;
}

export function checkWord(raw: string, allow: Allowed): Flag | null {
  const word = raw.toLowerCase().replace(/’/g, "'");
  if (allow.tricky.has(word) || allow.exceptions.has(word)) return null;
  if (word.includes("'")) return { word: raw, reason: "apostrophe" };
  const parts = splitWord(word, allow.spellings);
  if (!parts) return { word: raw, reason: "spelling not yet taught" };
  if (!allow.clustersAllowed) {
    for (let i = 1; i < parts.length; i++) {
      if (!VOWEL_SPELLINGS.has(parts[i]) && !VOWEL_SPELLINGS.has(parts[i - 1])) return { word: raw, reason: "adjacent consonants", split: parts };
    }
  }
  return null;
}

export function wordsIn(text: string): string[] { return text.match(/[A-Za-z’']+/g) ?? []; }

export function checkText(text: string, level: string): CheckReport {
  const allow = allowedAt(level);
  const words = wordsIn(text);
  const seen = new Set<string>(), flags: Flag[] = [], tricky = new Set<string>();
  for (const w of words) {
    const key = w.toLowerCase();
    if (allow.tricky.has(key)) tricky.add(key);
    if (seen.has(key)) continue;
    seen.add(key);
    const f = checkWord(w, allow);
    if (f) flags.push(f);
  }
  return { level, wordCount: words.length, flags, trickyWordsUsed: [...tricky], decodable: flags.length === 0, tooManyTricky: tricky.size > MAX_TRICKY };
}
