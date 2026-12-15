// The library: series and planned books from data/library.json, joined to the
// books written so far in books/.
import plan from "../../data/library.json";
import { parseBook, type Book } from "./books";

export interface PlannedBook { title: string; level: string; book?: Book }
export interface Series { id: string; title: string; phase: number; genre: string; artStyle: string; books: PlannedBook[] }

const sources = import.meta.glob("../../books/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const BOOKS: Book[] = Object.entries(sources).map(([path, src]) => parseBook(path.split("/").pop()!.replace(/\.md$/, ""), src));

export const SERIES: Series[] = (plan.series as (Omit<Series, "books"> & { books: { title: string; level: string }[] })[]).map((s) => ({
  ...s,
  books: s.books.map((b) => ({ ...b, book: BOOKS.find((x) => x.series === s.title && x.title === b.title) })),
}));

export const findSeries = (id: string) => SERIES.find((s) => s.id === id);
export const findBook = (slug: string) => BOOKS.find((b) => b.slug === slug);
export const seriesOf = (book: Book) => SERIES.find((s) => s.title === book.series);
