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

/** The default progression every level is named in. Other schemes map onto it (data/schemes/). */
export const PROGRESSION_NAME = "Letters and Sounds";

export const phaseOf = (levelId: string) => PHASES.find((p) => p.id === levelId.split(".")[0]);
export const stepNumber = (levelId: string) => Number(levelId.split(".")[1] ?? 0);

/** What a step brings in: its new spellings, or (Phase 4) what it adds instead. */
export const stepFocus = (step: Step) => (step.newSpellings.length ? step.newSpellings.join(" ") : step.adds ?? "");

/** Spellings taught in the phases and steps before this level. */
export function knownBefore(levelId: string): string[] {
  const out: string[] = [];
  for (const phase of PHASES) for (const step of phase.steps) {
    if (step.id === levelId) return out;
    out.push(...step.newSpellings);
  }
  return out;
}

export interface SeriesSounds {
  phase: Phase; steps: Step[]; focus: string[]; knownBefore: string[]; range: string;
}

/** Where a series sits in the progression: the steps its books are written at, the
 *  sounds those steps teach, and what a child already knows before book 1. */
export function seriesSounds(levels: string[]): SeriesSounds | undefined {
  const phase = levels.length ? phaseOf(levels[0]) : undefined;
  if (!phase) return undefined;
  const steps = phase.steps.filter((s) => levels.includes(s.id));
  if (!steps.length) return undefined;
  const first = stepNumber(steps[0].id), last = stepNumber(steps[steps.length - 1].id);
  return {
    phase, steps,
    focus: steps.flatMap((s) => s.newSpellings),
    knownBefore: knownBefore(steps[0].id),
    range: first === last ? `${phase.label}, step ${first}` : `${phase.label}, steps ${first} to ${last}`,
  };
}
