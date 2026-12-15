// Turning a Readingjar book into a StoryJar activity (SPEC §5), and sending it.
//
// The book becomes: page 1 "Before you read", one page per story page (the
// words as the page heading, the picture below them as the page background),
// then the quiz, which StoryJar lays out on the pages after the story. StoryJar
// stores the pictures itself; it never fetches a URL from here.
//
// The words stay real text on the canvas, not part of the picture, so the page
// is read, not looked at. The picture is drawn onto a 1000×700 page (StoryJar's
// canvas, at 2×) below the space the words take, so the two never overlap.
import type { Book } from "./books";
import { levelLabel } from "./phonics";

export const STORYJAR_BOOKS = "/api/readingjar/v1/books";

const pictureUrls = import.meta.glob("../../books/pictures/*/*.{jpg,jpeg,png,webp}", {
  query: "?url", import: "default", eager: true,
}) as Record<string, string>;

/** The picture for one page of a book (or its cover, page 0), if there is one. */
export function pictureFor(slug: string, page: number | "cover"): string | undefined {
  const name = page === "cover" ? "cover" : `page-${page}`;
  const hit = Object.entries(pictureUrls).find(([p]) => p.includes(`/pictures/${slug}/${name}.`));
  return hit?.[1];
}

export const hasAllPictures = (book: Book) => book.pages.every((p) => pictureFor(book.slug, p.number));

// StoryJar's canvas and where it puts a page heading (src/lib/api/quizLayout.ts
// in the StoryJar repo): 1000×700, heading at y=24 in 40px type.
export const PAGE_W = 1000;
export const PAGE_H = 700;
const HEADING_Y = 24;
const HEADING_LINE = 54; // 40px type at 1.35
const MARGIN = 40;

/** Where the picture goes on a page with `lines` lines of words above it. */
export function pictureBox(lines: number) {
  const top = HEADING_Y + Math.max(1, lines) * HEADING_LINE + 20;
  return { x: MARGIN, y: top, w: PAGE_W - MARGIN * 2, h: PAGE_H - MARGIN / 2 - top };
}

const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").trim();

/** A page's background. With no `url` it is a plain white page. */
export interface ActivityPicture { page: number; url?: string; lines: number; alt: string }
export interface ActivityDraft {
  slug: string;
  title: string;
  instructions: string;
  tags: string[];
  /** page_content without pictures; `pictures` says which page gets which. */
  pageContent: { heading?: string; passage?: string }[];
  pictures: ActivityPicture[];
  questions: { prompt: string; options: string[]; correct: number }[];
}

/** Everything but the pixels: pure, so it is tested. */
export function bookToActivity(book: Book, seriesTitle = book.series): ActivityDraft {
  const pageContent: ActivityDraft["pageContent"] = [
    { heading: "Before you read", passage: book.preRead.map(plain).join("\n") },
  ];
  // StoryJar keeps page backgrounds as one unbroken list from page 1: a page
  // with none ends the list, and every page after it is made blank. So the
  // "Before you read" page gets a plain white background, or the story pages'
  // pictures after it would be dropped.
  const pictures: ActivityPicture[] = [{ page: 0, lines: 1, alt: "A plain white page." }];
  for (const p of book.pages) {
    pageContent.push({ heading: p.text.join("\n") });
    const url = pictureFor(book.slug, p.number);
    if (url) pictures.push({ page: pageContent.length - 1, url, lines: p.text.length, alt: `${p.text.join(" ")} ${p.pictureBrief}`.trim() });
  }
  return {
    slug: book.slug,
    title: `${book.title} (${seriesTitle} ${book.order})`,
    instructions: "Read each page. Then answer the questions at the end.",
    tags: ["Reading", levelLabel(book.level), seriesTitle, "Readingjar"],
    pageContent,
    pictures,
    questions: book.quiz.map((q) => ({ prompt: q.prompt, options: q.options, correct: q.correct })),
  };
}

/** Draw one picture onto a StoryJar page, below its words. Browser only. */
export async function composePage(pic: ActivityPicture): Promise<string> {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W * scale;
  canvas.height = PAGE_H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!pic.url) return canvas.toDataURL("image/jpeg", 0.85);
  const img = new Image();
  img.src = pic.url;
  await img.decode();
  const box = pictureBox(pic.lines);
  const fit = Math.min(box.w / img.naturalWidth, box.h / img.naturalHeight);
  const w = img.naturalWidth * fit, h = img.naturalHeight * fit;
  ctx.drawImage(img, (box.x + (box.w - w) / 2) * scale, (box.y + (box.h - h) / 2) * scale, w * scale, h * scale);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export type SendResult =
  | { ok: true; path: string; created: boolean }
  | { ok: false; signedOut?: boolean; message: string };

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/** Build the pictures, send the book, and say where it landed. */
export async function sendToStoryjar(
  draft: ActivityDraft,
  compose: (p: ActivityPicture) => Promise<string> = composePage,
  fetcher: Fetch = (i, init) => fetch(i, init),
): Promise<SendResult> {
  let pageContent: Record<string, unknown>[];
  try {
    pageContent = draft.pageContent.map((c) => ({ ...c }));
    for (const pic of draft.pictures) {
      pageContent[pic.page].image = { source: await compose(pic), alt: pic.alt.slice(0, 300) };
    }
  } catch {
    return { ok: false, message: "A picture in this book could not be prepared. Reload the page and try again." };
  }
  let res: Response;
  try {
    res = await fetcher(STORYJAR_BOOKS, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        slug: draft.slug, title: draft.title, instructions: draft.instructions, tags: draft.tags,
        page_content: pageContent, questions: draft.questions,
      }),
    });
  } catch {
    return { ok: false, message: "StoryJar could not be reached. Check your connection and try again." };
  }
  let body: { path?: unknown; created?: unknown; error?: { message?: unknown } } = {};
  try { body = await res.json(); } catch { /* not JSON: handled below */ }
  if (res.status === 401) return { ok: false, signedOut: true, message: "Sign in to StoryJar first." };
  if (res.ok && typeof body.path === "string" && body.path.startsWith("/teacher/activities/")) {
    return { ok: true, path: body.path, created: body.created === true };
  }
  const message = typeof body.error?.message === "string" ? body.error.message : "StoryJar could not take this book just now. Please try again.";
  return { ok: false, message };
}
