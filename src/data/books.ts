// Books are written as Markdown in books/ (SERIES-BIBLE.md) and parsed here.
// Format: front matter (title, series, book, genre, level), then
// "## Before you read" (bullets), "## Page N" (text lines, then "Picture: …"),
// "## Teacher notes: three reads" (bullets) and "## Quiz" (numbered:
// "prompt — **right** / wrong / wrong").
import { checkText, type CheckReport } from "./checker";

export interface Page { number: number; text: string[]; pictureBrief: string }
export interface QuizQuestion { prompt: string; options: string[]; correct: number }
export interface Book {
  slug: string; title: string; series: string; order: number; genre: string; level: string;
  preRead: string[]; pages: Page[]; teacherNotes: string[]; quiz: QuizQuestion[]; report: CheckReport;
}

function sections(body: string): Map<string, string> {
  const out = new Map<string, string>();
  const parts = body.split(/^## /m).slice(1);
  for (const p of parts) { const nl = p.indexOf("\n"); out.set(p.slice(0, nl).trim(), p.slice(nl + 1)); }
  return out;
}
const bullets = (s = "") => s.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("- ")).map((l) => l.slice(2));

export function parseQuizLine(line: string): QuizQuestion | null {
  const m = line.match(/^\d+\.\s+(.+?)\s+—\s+(.+)$/);
  if (!m) return null;
  const raw = m[2].split(" / ").map((o) => o.trim());
  const correct = raw.findIndex((o) => o.startsWith("**"));
  const options = raw.map((o) => o.replace(/\*\*/g, "").replace(/\s*\(picture options\)$/, ""));
  return { prompt: m[1], options, correct: Math.max(0, correct) };
}

export function parseBook(slug: string, source: string): Book {
  const fm = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!fm) throw new Error(`${slug}: no front matter`);
  const meta = Object.fromEntries(fm[1].split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  const secs = sections(fm[2]);
  const pages: Page[] = [];
  for (const [name, text] of secs) {
    const m = name.match(/^Page (\d+)$/);
    if (!m) continue;
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    pages.push({ number: Number(m[1]), text: lines.filter((l) => !l.startsWith("Picture:")), pictureBrief: (lines.find((l) => l.startsWith("Picture:")) ?? "").replace(/^Picture:\s*/, "") });
  }
  pages.sort((a, b) => a.number - b.number);
  const notesKey = [...secs.keys()].find((k) => k.startsWith("Teacher notes"));
  const quiz = (secs.get("Quiz") ?? "").split("\n").map((l) => parseQuizLine(l.trim())).filter((q): q is QuizQuestion => !!q);
  const level = meta.level;
  return {
    slug, title: meta.title, series: meta.series, order: Number(meta.book) || 0, genre: meta.genre, level,
    preRead: bullets(secs.get("Before you read")), pages, teacherNotes: bullets(notesKey ? secs.get(notesKey) : ""), quiz,
    report: checkText(pages.flatMap((p) => p.text).join("\n"), level),
  };
}
