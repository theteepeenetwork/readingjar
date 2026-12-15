// The scheme-neutral phonics code (SPEC §2, §4): Letters and Sounds phases by
// default, split into teaching steps. A level id is a phase ("ls-3") or a step ("ls-3.4").
import code from "../../data/phonics-code.json";

export interface Step { id: string; label: string; newSpellings: string[]; adds?: string }
export interface Phase { id: string; label: string; trickyWords: string[]; steps: Step[]; adds?: string }

export const PHASES: Phase[] = code.levels as Phase[];

export const VOWEL_SPELLINGS = new Set([
  "a", "e", "i", "o", "u", "ai", "ee", "igh", "oa", "oo", "ar", "or", "ur", "ow", "oi", "ear", "air", "ure", "er",
  "ay", "ou", "ie", "ea", "oy", "ir", "ue", "aw", "ew", "oe", "au", "ey", "a-e", "e-e", "i-e", "o-e", "u-e",
]);

/**
 * Common words taught as decodable early despite a final cluster or an unusual
 * sound ("and", "of", "his"). They come in with their phase, like tricky words.
 */
export const EARLY_EXCEPTIONS: Record<string, string[]> = {
  "ls-2": ["and", "of", "is", "his", "as", "has", "off", "back", "put", "pull", "full"],
};

export interface Allowed { spellings: Set<string>; tricky: Set<string>; exceptions: Set<string>; clustersAllowed: boolean; phaseId: string }

/** Everything a child at this level has been taught: spellings up to the step, tricky words up to the phase. */
export function allowedAt(levelId: string): Allowed {
  const phaseId = levelId.split(".")[0];
  if (!PHASES.some((p) => p.id === phaseId)) throw new Error(`Unknown level: ${levelId}`);
  const spellings = new Set<string>(), tricky = new Set<string>(), exceptions = new Set<string>();
  for (const phase of PHASES) {
    phase.trickyWords.forEach((w) => tricky.add(w.toLowerCase()));
    (EARLY_EXCEPTIONS[phase.id] ?? []).forEach((w) => exceptions.add(w));
    let reached = false;
    for (const step of phase.steps) {
      step.newSpellings.forEach((s) => spellings.add(s));
      if (step.id === levelId) { reached = true; break; }
    }
    if (reached || phase.id === phaseId) break;
  }
  return { spellings, tricky, exceptions, clustersAllowed: !["ls-2", "ls-3"].includes(phaseId), phaseId };
}

export function levelLabel(levelId: string): string {
  for (const phase of PHASES) {
    if (phase.id === levelId) return phase.label;
    const step = phase.steps.find((s) => s.id === levelId);
    if (step) return step.label;
  }
  return levelId;
}

export function stepOf(levelId: string): Step | undefined {
  for (const phase of PHASES) { const s = phase.steps.find((x) => x.id === levelId); if (s) return s; }
  return undefined;
}
