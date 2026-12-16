// Turning a Readingjar book into a StoryJar activity (SPEC §5), and sending it.
//
// The book becomes: page 1 "Before you read" for the pupil (the sounds as letter
// tiles, words to sound out, tricky words), one page per story page, then the
// quiz, which StoryJar lays out two questions to a page after the story.
//
// Every page is drawn here as one picture: the words in Andika (the font a child
// reads in every Jar app), the illustration below them. StoryJar's canvas cannot
// set a font or keep text clear of its own controls, and a book must get both
// right on every page. The words also go in each picture's alt text.
//
// THE SAFE AREA. On a pupil's screen StoryJar draws its controls over the edges
// of the page: the top bar and the instructions line over the top, the page tray
// and the + and pen buttons right across the bottom. Measured on 15 December 2026
// (StoryJar docs/readingjar.md): nothing a child must see above y=130 or below
// y=550, on StoryJar's 1000 × 700 page. Everything drawn here stays inside it.
import type { Book } from "./books";
import { levelLabel } from "./phonics";

export const STORYJAR_BOOKS = "/api/readingjar/v1/books";

export const PAGE_W = 1000;
export const PAGE_H = 700;
export const SAFE = { top: 130, bottom: 550, left: 40, right: 960 } as const;

const pictureUrls = import.meta.glob("../../books/pictures/*/*.{jpg,jpeg,png,webp}", {
  query: "?url", import: "default", eager: true,
}) as Record<string, string>;

/** The picture for one page of a book (or its cover), if there is one. */
export function pictureFor(slug: string, page: number | "cover"): string | undefined {
  const name = page === "cover" ? "cover" : `page-${page}`;
  return Object.entries(pictureUrls).find(([p]) => p.includes(`/pictures/${slug}/${name}.`))?.[1];
}

export const hasAllPictures = (book: Book) => book.pages.every((p) => pictureFor(book.slug, p.number));

const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").trim();

/** The pupil's half of "Before you read": sounds, words to sound out, tricky words.
 *  The vocabulary and the three-reads notes are the teacher's, and stay in Readingjar. */
export function pupilPreRead(book: Book): { sounds: string[]; words: string[]; tricky: string[] } {
  const line = (label: string) => plain(book.preRead.find((l) => plain(l).toLowerCase().startsWith(label)) ?? "").replace(/^[^:]*:\s*/, "");
  const sounds: string[] = [];
  const words: string[] = [];
  for (const m of line("focus sounds").matchAll(/([a-z]+)\s*\(([^)]*)\)/gi)) {
    sounds.push(m[1]);
    for (const w of m[2].split(",").map((x) => x.trim()).filter(Boolean)) {
      if (!words.some((x) => x.toLowerCase() === w.toLowerCase())) words.push(w);
    }
  }
  const t = line("tricky words");
  const tricky = /^none\b/i.test(t) ? [] : t.split(",").map((x) => x.trim()).filter(Boolean);
  return { sounds, words, tricky };
}

export type PageArt =
  | { kind: "preread"; sounds: string[]; words: string[]; tricky: string[]; alt: string }
  | { kind: "story"; lines: string[]; url?: string; alt: string };

export interface ActivityDraft {
  slug: string;
  title: string;
  instructions: string;
  tags: string[];
  /** One entry per page before the quiz, page 1 first. */
  pages: PageArt[];
  questions: { prompt: string; options: string[]; correct: number }[];
}

/** Everything but the pixels: pure, so it is tested. */
export function bookToActivity(book: Book, seriesTitle = book.series): ActivityDraft {
  const pre = pupilPreRead(book);
  const preAlt = [
    `Before you read. Sounds: ${pre.sounds.join(", ")}.`,
    pre.words.length ? `Words: ${pre.words.join(", ")}.` : "",
    pre.tricky.length ? `Tricky words: ${pre.tricky.join(", ")}.` : "",
  ].filter(Boolean).join(" ");
  return {
    slug: book.slug,
    title: `${book.title} (${seriesTitle} ${book.order})`,
    instructions: "Read each page. Then answer the questions at the end.",
    tags: ["Reading", levelLabel(book.level), seriesTitle, "Readingjar"],
    pages: [
      { kind: "preread", ...pre, alt: preAlt },
      ...book.pages.map((p): PageArt => ({
        kind: "story",
        lines: p.text,
        url: pictureFor(book.slug, p.number),
        alt: `${p.text.join(" ")} Picture: ${p.pictureBrief}`.slice(0, 300),
      })),
    ],
    questions: book.quiz.map((q) => ({ prompt: q.prompt, options: q.options, correct: q.correct })),
  };
}

// ---- Drawing (browser only) -------------------------------------------------

const INK = "#1f2430";
const FONT = "Andika";
// A story page is side by side, because the safe area is wide and short
// (920 × 420): the picture on the left at the full height, the words on the
// right, big and centred. Words below a picture would leave it a third smaller.
// A wordier page gives its picture a little less width so the words stay big.
const GUTTER = 30;
const boxes = (picW: number) => ({
  picture: { x: SAFE.left, y: SAFE.top, w: picW, h: SAFE.bottom - SAFE.top },
  words: { x: SAFE.left + picW + GUTTER, y: SAFE.top, w: SAFE.right - SAFE.left - picW - GUTTER, h: SAFE.bottom - SAFE.top },
});
export const PICTURE_WIDTHS = [560, 500, 440, 380];
export const MIN_WORDS_PX = 40;

function wrap(lines: string[], px: number, width: number, measure: (t: string, px: number) => number) {
  const rows: string[] = [];
  const lineOf: number[] = [];
  let ok = true;
  const greedy = (line: string, w: number) => {
    const out: string[] = [];
    let row = "";
    for (const word of line.split(/\s+/)) {
      const next = row ? `${row} ${word}` : word;
      if (measure(next, px) <= w) row = next;
      else if (!row) { ok = false; row = word; }
      else { out.push(row); row = word; }
    }
    out.push(row);
    return out;
  };
  lines.forEach((line, li) => {
    let out = greedy(line, width);
    // Balance a broken line, so "Kit is not / sad." becomes "Kit is / not sad."
    if (out.length > 1) {
      // the narrowest width that still needs no more rows than the plain wrap
      let lo = 0, hi = width;
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        const tryOk = ok;
        if (greedy(line, mid).length <= out.length && ok) hi = mid; else lo = mid;
        ok = tryOk;
      }
      out = greedy(line, hi);
    }
    for (const r of out) { rows.push(r); lineOf.push(li); }
  });
  // a little extra space where one of the page's own lines ends and the next begins
  const height = rows.length * px * 1.3 + (lines.length - 1) * px * 0.4;
  return { ok, rows, lineOf, height };
}

/** Where the picture and the words go on a story page, and how big the words are. */
export function storyLayout(lines: string[], measure: (text: string, px: number) => number) {
  let fallback: ReturnType<typeof tryWidth> | null = null;
  function tryWidth(picW: number, allowWrap: boolean) {
    const b = boxes(picW);
    for (let px = 64; px >= 28; px -= 4) {
      const w = wrap(lines, px, b.words.w, measure);
      if (!allowWrap && w.rows.length > lines.length) continue;
      if (w.ok && w.height <= b.words.h) return { ...b, px, ...w };
    }
    return null;
  }
  // Keep each of the page's lines whole if the words can stay big; a sentence
  // broken over two rows is harder to read than one a little smaller.
  for (const picW of PICTURE_WIDTHS) {
    const r = tryWidth(picW, false);
    if (r && r.px >= 44) return r;
  }
  // Otherwise the fewest rows that keep the words at a readable size, with the
  // bigger picture when two are equal.
  let best: ReturnType<typeof tryWidth> = null;
  for (const picW of PICTURE_WIDTHS) {
    const r = tryWidth(picW, true);
    fallback ??= r;
    if (r && r.px >= MIN_WORDS_PX && (!best || r.rows.length < best.rows.length)) best = r;
  }
  if (best) return best;
  return fallback ?? { ...boxes(PICTURE_WIDTHS[0]), px: 28, ...wrap(lines, 28, boxes(PICTURE_WIDTHS[0]).words.w, measure) };
}

// "Sound out the words" on the Before you read page. One row of 44px words
// used to run off the page when a book had many focus words (Up to the Moon
// has nine). Keep one row if the words can stay at 36px or more; otherwise
// break them onto two balanced rows. Either way the block fits WORD_ROWS_SPACE,
// which is what is left between the sound tiles and the tricky words.
const WORD_GAP = "    ";
export const WORD_ROWS_SPACE = 104;
const WORD_ROWS_AFTER = 8;

export function wordRows(words: string[], measure: (text: string, px: number) => number) {
  const width = SAFE.right - SAFE.left;
  for (let px = 44; px >= 36; px -= 2) {
    const row = words.join(WORD_GAP);
    if (measure(row, px) <= width) return { px, rows: [row], rowHeight: 62 - WORD_ROWS_AFTER };
  }
  for (let px = 40; px >= 24; px -= 2) {
    const rowHeight = Math.round(px * 1.2);
    if (rowHeight * 2 + WORD_ROWS_AFTER > WORD_ROWS_SPACE) continue;
    // the split that makes the wider of the two rows as narrow as it can be
    let best: string[] | null = null;
    let bestW = Infinity;
    for (let k = 1; k < words.length; k++) {
      const rows = [words.slice(0, k).join(WORD_GAP), words.slice(k).join(WORD_GAP)];
      const w = Math.max(...rows.map((r) => measure(r, px)));
      if (w < bestW) { bestW = w; best = rows; }
    }
    if (best && bestW <= width) return { px, rows: best, rowHeight };
  }
  return { px: 24, rows: [words.join(WORD_GAP)], rowHeight: 29 };
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

function tile(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
}

/** Draw one page as StoryJar will show it. Returns a JPEG data URL. */
export async function composePage(art: PageArt): Promise<string> {
  await Promise.all([document.fonts.load(`700 64px ${FONT}`), document.fonts.load(`400 40px ${FONT}`)]);
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W * scale;
  canvas.height = PAGE_H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  ctx.fillStyle = INK;
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  const mid = PAGE_W / 2;

  if (art.kind === "story") {
    const measure = (t: string, px: number) => { ctx.font = `700 ${px}px ${FONT}`; return ctx.measureText(t).width; };
    const lay = storyLayout(art.lines, measure);
    if (art.url) {
      const img = await loadImage(art.url);
      const b = lay.picture;
      const fit = Math.min(b.w / img.naturalWidth, b.h / img.naturalHeight);
      const w = img.naturalWidth * fit, h = img.naturalHeight * fit;
      ctx.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
    }
    ctx.font = `700 ${lay.px}px ${FONT}`;
    ctx.fillStyle = INK;
    let y = lay.words.y + (lay.words.h - lay.height) / 2;
    lay.rows.forEach((r, i) => {
      if (i > 0 && lay.lineOf[i] !== lay.lineOf[i - 1]) y += lay.px * 0.4;
      ctx.fillText(r, lay.words.x + lay.words.w / 2, y + lay.px * 0.15);
      y += lay.px * 1.3;
    });
  } else {
    // Before you read, for the pupil: the sounds as tiles, then words to sound
    // out, then the tricky words. Laid out from the top of the safe area down.
    let y = SAFE.top + 2;
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText("Before you read", mid, y);
    y += 58;
    const label = (t: string) => { ctx.font = `400 24px ${FONT}`; ctx.fillStyle = "#4a5160"; ctx.fillText(t, mid, y); ctx.fillStyle = INK; y += 34; };
    label("Say the sounds.");
    const size = 84, gap = 16;
    ctx.font = `700 56px ${FONT}`;
    const widths = art.sounds.map((s) => Math.max(size, ctx.measureText(s).width + 34));
    let x = mid - (widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)) / 2;
    art.sounds.forEach((s, i) => {
      tile(ctx, x, y, widths[i], size, "#fff7e0");
      ctx.fillStyle = INK;
      ctx.font = `700 56px ${FONT}`;
      ctx.fillText(s, x + widths[i] / 2, y + 10);
      x += widths[i] + gap;
    });
    y += size + 20;
    if (art.words.length) {
      label("Sound out the words.");
      const measure = (t: string, px: number) => { ctx.font = `700 ${px}px ${FONT}`; return ctx.measureText(t).width; };
      const w = wordRows(art.words, measure);
      ctx.font = `700 ${w.px}px ${FONT}`;
      for (const r of w.rows) { ctx.fillText(r, mid, y); y += w.rowHeight; }
      y += WORD_ROWS_AFTER;
    }
    if (art.tricky.length) {
      label("Tricky words. You just know these.");
      ctx.font = `700 44px ${FONT}`;
      ctx.fillStyle = "#b3261e";
      ctx.fillText(art.tricky.join("     "), mid, y);
    }
  }
  return canvas.toDataURL("image/jpeg", 0.85);
}

export type SendResult =
  | { ok: true; path: string; created: boolean }
  | { ok: false; signedOut?: boolean; message: string };

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/** Draw the pages, send the book, and say where it landed. */
export async function sendToStoryjar(
  draft: ActivityDraft,
  compose: (p: PageArt) => Promise<string> = composePage,
  fetcher: Fetch = (i, init) => fetch(i, init),
): Promise<SendResult> {
  let pageContent: { image: { source: string; alt: string } }[];
  try {
    pageContent = [];
    for (const art of draft.pages) pageContent.push({ image: { source: await compose(art), alt: art.alt } });
  } catch {
    return { ok: false, message: "A page of this book could not be prepared. Reload the page and try again." };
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
