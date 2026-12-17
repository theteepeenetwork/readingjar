// The reading log: each time a teacher heard a pupil read a book, and whether
// they read it well. The log is kept in StoryJar, on the pupil (StoryJar's
// docs/readingjar.md, "The reading log"); Readingjar reads and writes it
// through same-origin routes and keeps no copy, so it holds no child data.

export const LOG_API = "/api/readingjar/v1";

export type Fit = "easy" | "right" | "hard";
export type ReadNumber = 1 | 2 | 3;
export interface ClassSummary { id: string; name: string; yearGroup: string | null; pupils: number }
export interface Pupil { id: string; firstName: string }
export interface LogEntry {
  id: string; pupilId: string; bookSlug: string; readOn: string;
  readNumber: ReadNumber | null; fit: Fit | null; readWell: boolean;
}
export interface ClassLog { class: { id: string; name: string }; pupils: Pupil[]; entries: LogEntry[] }
export type NewEntry = Omit<LogEntry, "id">;

export const READS: { n: ReadNumber; label: string }[] = [
  { n: 1, label: "Read 1: decoding" },
  { n: 2, label: "Read 2: expression" },
  { n: 3, label: "Read 3: comprehension" },
];
export const FITS: { fit: Fit; label: string }[] = [
  { fit: "easy", label: "Too easy" },
  { fit: "right", label: "About right" },
  { fit: "hard", label: "Too hard" },
];

export type Result<T> = { ok: true; value: T } | { ok: false; message: string; signedOut?: boolean };
type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
const defaultFetch: Fetch = (i, init) => fetch(i, init);

async function call<T>(path: string, init: RequestInit, fetcher: Fetch, read: (body: unknown) => T | null): Promise<Result<T>> {
  let res: Response;
  try {
    res = await fetcher(`${LOG_API}${path}`, {
      credentials: "same-origin",
      ...init,
      headers: { accept: "application/json", ...(init.method && init.method !== "GET" ? { "content-type": "application/json" } : {}) },
    });
  } catch {
    return { ok: false, message: "StoryJar could not be reached. Check your connection and try again." };
  }
  if (res.status === 401) return { ok: false, signedOut: true, message: "Sign in to StoryJar first." };
  if (res.status === 204) {
    const value = read(null);
    return value === null ? { ok: false, message: "StoryJar gave an answer Readingjar didn't expect." } : { ok: true, value };
  }
  let body: unknown = null;
  try { body = await res.json(); } catch { /* handled below */ }
  if (!res.ok) {
    const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
    return { ok: false, message: typeof message === "string" ? message : "StoryJar couldn't do that just now. Please try again." };
  }
  const value = read(body);
  return value === null ? { ok: false, message: "StoryJar gave an answer Readingjar didn't expect." } : { ok: true, value };
}

const isEntry = (e: unknown): e is LogEntry => !!e && typeof e === "object" && typeof (e as LogEntry).id === "string" && typeof (e as LogEntry).pupilId === "string";

export const fetchClasses = (fetcher = defaultFetch) =>
  call("/classes", {}, fetcher, (b) => (Array.isArray((b as { classes?: unknown })?.classes) ? (b as { classes: ClassSummary[] }).classes : null));

export const fetchClassLog = (classId: string, fetcher = defaultFetch) =>
  call(`/classes/${encodeURIComponent(classId)}/log`, {}, fetcher, (b) => {
    const x = b as ClassLog | null;
    return x && Array.isArray(x.pupils) && Array.isArray(x.entries) ? x : null;
  });

export const addEntry = (entry: NewEntry, fetcher = defaultFetch) =>
  call("/log", { method: "POST", body: JSON.stringify(entry) }, fetcher, (b) => {
    const e = (b as { entry?: unknown } | null)?.entry;
    return isEntry(e) ? e : null;
  });

export const changeEntry = (id: string, change: Partial<Omit<NewEntry, "pupilId">>, fetcher = defaultFetch) =>
  call(`/log/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(change) }, fetcher, (b) => {
    const e = (b as { entry?: unknown } | null)?.entry;
    return isEntry(e) ? e : null;
  });

export const removeEntry = (id: string, fetcher = defaultFetch) =>
  call(`/log/${encodeURIComponent(id)}`, { method: "DELETE" }, fetcher, () => true);

// ---- Pure rules, unit tested --------------------------------------------

/** Today's date where the teacher is, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Whole days from one YYYY-MM-DD to another. */
export function daysBetween(from: string, to: string): number {
  const d = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((d(to) - d(from)) / 86_400_000);
}

/** "16 Dec" (or "16 Dec 2025" when it isn't this year). */
export function shortDate(day: string, todayDay = today()): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const s = `${Number(day.slice(8, 10))} ${months[Number(day.slice(5, 7)) - 1]}`;
  return day.slice(0, 4) === todayDay.slice(0, 4) ? s : `${s} ${day.slice(0, 4)}`;
}

/** Newest first: by day, then by the order StoryJar returned them (later = newer). */
export function newestFirst(entries: LogEntry[]): LogEntry[] {
  return entries.map((e, i) => ({ e, i })).sort((a, b) => b.e.readOn.localeCompare(a.e.readOn) || b.i - a.i).map((x) => x.e);
}

/** A book is complete for a pupil once any read of it was judged read well. */
export function completeBooks(entries: LogEntry[], pupilId: string): Set<string> {
  return new Set(entries.filter((e) => e.pupilId === pupilId && e.readWell).map((e) => e.bookSlug));
}

export interface BookProgress { slug: string; reads: number; lastRead: string; complete: boolean; completedOn: string | null }

/** Every book a pupil has read, the most recently read first. */
export function booksRead(entries: LogEntry[], pupilId: string): BookProgress[] {
  const by = new Map<string, BookProgress>();
  for (const e of entries) {
    if (e.pupilId !== pupilId) continue;
    const b = by.get(e.bookSlug) ?? { slug: e.bookSlug, reads: 0, lastRead: e.readOn, complete: false, completedOn: null };
    b.reads += 1;
    if (e.readOn > b.lastRead) b.lastRead = e.readOn;
    if (e.readWell) { b.complete = true; if (!b.completedOn || e.readOn < b.completedOn) b.completedOn = e.readOn; }
    by.set(e.bookSlug, b);
  }
  return [...by.values()].sort((a, b) => b.lastRead.localeCompare(a.lastRead));
}

export interface PupilSummary {
  pupil: Pupil;
  lastHeard: string | null;
  daysSince: number | null;
  readsRecent: number; // reads heard in the last six weeks
  currentBook: string | null; // the book of the latest read, unless it is complete
  completeCount: number;
}

/** The whole-class view: longest wait first (never heard at the top), then by name. */
export function classSummary(log: Pick<ClassLog, "pupils" | "entries">, todayDay = today()): PupilSummary[] {
  return log.pupils
    .map((pupil) => {
      const mine = newestFirst(log.entries.filter((e) => e.pupilId === pupil.id));
      const last = mine[0] ?? null;
      const done = completeBooks(mine, pupil.id);
      return {
        pupil,
        lastHeard: last?.readOn ?? null,
        daysSince: last ? daysBetween(last.readOn, todayDay) : null,
        readsRecent: mine.filter((e) => daysBetween(e.readOn, todayDay) < 42).length,
        currentBook: last && !done.has(last.bookSlug) ? last.bookSlug : null,
        completeCount: done.size,
      };
    })
    .sort((a, b) => {
      const wa = a.daysSince ?? Infinity, wb = b.daysSince ?? Infinity;
      return wb - wa || a.pupil.firstName.localeCompare(b.pupil.firstName);
    });
}

/** Initials for an avatar: never a photo (privacy rule). */
export const initials = (firstName: string) => firstName.split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();
