// Prototype decodability checker for trial books (SPEC §4).
// Approximation until the hand-checked word map exists: splits each word into the
// longest spellings allowed at the level, and at Phases 2 and 3 flags adjacent
// consonants (Phase 4 content) unless the word is a listed decodable exception.
// Usage: node scripts/check-books.mjs books/phase-2/*.md
import { readFileSync } from "node:fs";

const code = JSON.parse(readFileSync(new URL("../data/phonics-code.json", import.meta.url)));
const VOWELS = new Set(["a","e","i","o","u","ai","ee","igh","oa","oo","ar","or","ur","ow","oi","ear","air","ure","er",
  "ay","ou","ie","ea","oy","ir","ue","aw","ew","oe","au","ey","a-e","e-e","i-e","o-e","u-e"]);
// Common words taught as decodable in Phases 2 and 3 despite a final cluster or an unusual sound.
const EXCEPTIONS = { "ls-2": ["and","of","is","his","as","has","off","back","put","pull","full"], "ls-3": [] };

// A level id is a phase ("ls-3") or a step ("ls-3.4"). Tricky words and exceptions come in with their phase.
function allowedAt(levelId) {
  const spellings = new Set(), tricky = new Set(), exceptions = new Set();
  const phase = levelId.split(".")[0];
  for (const l of code.levels) {
    l.trickyWords.forEach(w => tricky.add(w.toLowerCase()));
    (EXCEPTIONS[l.id] || []).forEach(w => exceptions.add(w));
    let stop = false;
    for (const st of l.steps) {
      st.newSpellings.forEach(s => spellings.add(s));
      if (st.id === levelId) { stop = true; break; }
    }
    if (stop || l.id === levelId) break;
  }
  return { spellings, tricky, exceptions, clustersOk: !["ls-2","ls-3"].includes(phase) };
}

function split(word, spellings) {
  // longest-match first, with backtracking
  const out = [];
  const go = (i) => {
    if (i === word.length) return true;
    for (let len = Math.min(3, word.length - i); len >= 1; len--) {
      const g = word.slice(i, i + len);
      if (spellings.has(g)) { out.push(g); if (go(i + len)) return true; out.pop(); }
    }
    return false;
  };
  return go(0) ? out : null;
}

function checkWord(raw, allow) {
  const w = raw.toLowerCase().replace(/’/g, "'");
  if (allow.tricky.has(w) || allow.exceptions.has(w)) return null;
  if (w.includes("'")) return "apostrophe";
  const parts = split(w, allow.spellings);
  if (!parts) return "uses a spelling not yet taught";
  if (!allow.clustersOk) {
    for (let i = 1; i < parts.length; i++)
      if (!VOWELS.has(parts[i]) && !VOWELS.has(parts[i - 1])) return `adjacent consonants (${parts.join("·")})`;
  }
  return null;
}

let failed = 0;
for (const file of process.argv.slice(2)) {
  const text = readFileSync(file, "utf8");
  const level = text.match(/^level:\s*(\S+)/m)[1];
  const allow = allowedAt(level);
  // Only the story pages are checked: from the first "## Page" heading to "## Teacher notes" or "## Quiz".
  const story = text.slice(text.search(/^## Page/m)).split(/^## (Quiz|Teacher notes)/m)[0]
    .split("\n").filter(l => !/^\s*(#|>|Picture:)/.test(l)).join(" ");
  const words = story.match(/[A-Za-z’']+/g) || [];
  const flags = [...new Set(words)].map(w => [w, checkWord(w, allow)]).filter(([, r]) => r);
  const trickyUsed = [...new Set(words.map(w => w.toLowerCase()).filter(w => allow.tricky.has(w)))];
  console.log(`${file}: ${level}, ${words.length} words, ${flags.length ? flags.length + " flagged" : "all decodable"}; tricky words: ${trickyUsed.join(", ") || "none"}`);
  if (trickyUsed.length > 4) console.log(`   warning: ${trickyUsed.length} different tricky words (aim for 4 or fewer)`);
  flags.forEach(([w, r]) => console.log(`   ${w}: ${r}`));
  failed += flags.length;
}
process.exit(failed ? 1 : 0);
