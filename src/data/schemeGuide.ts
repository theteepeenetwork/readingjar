// A plain-English guide from the most used phonics schemes in England to the
// Letters and Sounds phases Readingjar levels books by. Researched 16 Dec 2026
// from each scheme's published teaching order (sources in docs/SCHEMES.md).
// It is a guide for teachers, not the checker: data/schemes/ holds exact maps.

export interface SchemeCell { match: string; note: string }
export interface SchemeColumn { id: string; name: string; units: string }
export interface SchemeRow { phaseId: string; cells: Record<string, SchemeCell> }

/**
 * The progression this guide was written against: each step's id and new
 * spellings, from data/phonics-code.json. schemeGuide.test.ts fails when the
 * progression changes, so the guide is re-read and this snapshot updated with it.
 */
export const CHECKED_AGAINST: Record<string, string> = {
  "ls-2.1": "s a t p", "ls-2.2": "i n m d", "ls-2.3": "g o c k", "ls-2.4": "ck e u r", "ls-2.5": "h b f ff l ll ss",
  "ls-3.1": "j v w x", "ls-3.2": "y z zz qu", "ls-3.3": "ch sh th ng", "ls-3.4": "ai ee igh oa", "ls-3.5": "oo ar or ur", "ls-3.6": "ow oi ear", "ls-3.7": "air ure er",
  "ls-4.1": "", "ls-4.2": "", "ls-4.3": "",
  "ls-5.1": "ay ou ie ea", "ls-5.2": "oy ir ue aw", "ls-5.3": "wh ph ew oe au ey", "ls-5.4": "a-e e-e i-e o-e u-e",
};

export const SCHEMES: SchemeColumn[] = [
  { id: "lw", name: "Little Wandle", units: "Phases and half terms" },
  { id: "rwi", name: "Read Write Inc.", units: "Sets 1 to 3 Speed Sounds" },
  { id: "sw", name: "Sounds-Write", units: "Initial and Extended Code units" },
  { id: "jp", name: "Jolly Phonics", units: "Groups 1 to 7" },
];

export const SCHEME_GUIDE: SchemeRow[] = [
  {
    phaseId: "ls-2",
    cells: {
      lw: { match: "Reception, Autumn 1", note: "Same sounds in the same order. Phase 2 steps 1 to 5 line up week by week." },
      rwi: { match: "Set 1 single letters", note: "Taught in a different order (m a s d t…). Once a child knows the letters up to r, plus ck, they can read every Phase 2 book." },
      sw: { match: "Initial Code Units 1 to 5, plus ff ll ss (Unit 7)", note: "Different order, and v comes early (Unit 4). Use a book once the child knows every sound on its focus list." },
      jp: { match: "Groups 1 to 3", note: "s a t i p n, then ck e h r m d, then g o u l f b. After Group 3, all Phase 2 books fit." },
    },
  },
  {
    phaseId: "ls-3",
    cells: {
      lw: { match: "Steps 1 to 3: Autumn 2. Steps 4 to 7: Spring 1", note: "Little Wandle calls j to nk part of Phase 2, and adds nk. It teaches sure and pure as tricky words instead of ure." },
      rwi: { match: "Steps 1 to 3: the rest of Set 1. Steps 4 to 7: Set 2, then Set 3", note: "Set 2 teaches ay, ow (blow), ir and oy first. ai, oa, ur, oi, ear, ure and er come in Set 3, so wait for those before steps 4 to 7." },
      sw: { match: "Steps 1 to 3: later Initial Code units (from Unit 6). Steps 4 to 7: Extended Code", note: "Vowel digraphs like ai, ee and oa come in the Extended Code (Year 1), taught one sound at a time, for example Unit 1 for /ae/." },
      jp: { match: "Groups 4 to 7", note: "Groups 4 to 7 teach most of Phase 3, but with ie for igh and ou for ow. ur, air, ear and ure come later, with the alternative spellings." },
    },
  },
  {
    phaseId: "ls-4",
    cells: {
      lw: { match: "Reception, Summer 1 and 2", note: "Same: short vowels with adjacent consonants, then long vowels with adjacent consonants." },
      rwi: { match: "No separate stage", note: "Adjacent consonants are blended throughout. Use Phase 4 books once Set 1 and Set 2 are secure." },
      sw: { match: "Initial Code Units 8 to 10", note: "Taught before vowel digraphs. Phase 4 books also use Phase 3 vowel digraphs, so check the Extended Code units for those too." },
      jp: { match: "No separate stage", note: "Blending of adjacent consonants is taught from the start. Use Phase 4 books after Group 7." },
    },
  },
  {
    phaseId: "ls-5",
    cells: {
      lw: { match: "Year 1, Autumn 1 to Summer 2", note: "Same spellings. ay, ou, oy and ea come first, in Autumn 1." },
      rwi: { match: "Sets 2 and 3", note: "ay, ou, oy and ir are in Set 2. ea, aw, ew and the split digraphs (a-e…) are in Set 3. wh, ph, au, ey, oe and ie are met in the Storybooks rather than taught as Speed Sounds." },
      sw: { match: "Extended Code units", note: "Grouped by sound, not by spelling: Unit 1 teaches several ways to spell /ae/ (ai, ay, a-e…). One Phase 5 step draws on several units." },
      jp: { match: "Alternative spellings (after the 42 sounds)", note: "Taught after the 42 letter sounds, including ay, a-e and aw." },
    },
  },
];

export const SCHEME_GUIDE_RULE =
  "The rule that works for every scheme: a child is ready for a Readingjar book when they know every sound on its focus list and every sound before it. Each book and series page lists them.";
export const SCHEME_GUIDE_TRICKY =
  "Tricky words differ between schemes. Each book lists the tricky words it uses, so pre-teach any your scheme has not reached yet.";
