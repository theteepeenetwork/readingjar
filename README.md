# Readingjar

A library of decodable, phonics-matched reading books (scheme-neutral: Letters and Sounds phases by default, Sounds-Write and others by mapping) for UK primary classes, in the StoryJar family. Teachers manage the library in Readingjar; children read each book, page by page with a quiz at the end, as an assignable StoryJar activity.

Status: **v0.1, the library.** Teachers can browse every series and book by phase and step, read the written books with their decodability check, pre-read page, teacher notes and quiz, and see the plan. Publishing to StoryJar and class import come next (SPEC §5, §6).

## Run it

```bash
npm install
npm run dev        # http://localhost:5184/readingjar/ (opens without StoryJar in development)
npm test           # checker rules, every written book (decodable, limits, in the plan), StoryJar session
npm run preview    # production build served by server.mjs at http://localhost:4173/readingjar/
```

- **Stack:** Vite + React + TypeScript, copied from Spelljar. `server.mjs` serves the build under `/readingjar` for Railway, with its own security headers.
- **Sign-in:** the teacher's StoryJar session, same origin, via `GET /api/readingjar/v1/me` (StoryJar's `docs/readingjar.md`). On the live site the library opens only when that answers; signed out shows "Sign in with StoryJar".
- **Books** are Markdown in `books/`, parsed at build time (`src/data/books.ts`). Adding a book: write the file, add it to `data/library.json` if it is new, run `npm test`.
- **Checker:** `src/data/checker.ts`, rules in `data/phonics-code.json`.

| File | What it is |
|---|---|
| `CLAUDE.md` | Build rules and order for Claude Code |
| `docs/SPEC.md` | Product and build spec, with open decisions in §10 |
| `docs/ROADMAP.md` | Which series sit at which phase and step, and what to write first |
| `docs/LIBRARY-PLAN.md` | Phase 2 and 3 series, art styles and every book title by step |
| `docs/RESEARCH.md` | Reading research behind the design |
| `docs/SERIES-BIBLE.md` | How series, characters and stories work, and the first four series pitches |
| `data/phonics-code.json` | Scheme-neutral code and the Letters and Sounds phases (draft) |
| `data/schemes/sounds-write.json` | Sounds-Write unit map (draft: fill from the school's materials) |

Sibling apps: [Spelljar](https://github.com/theteepeenetwork/spelljar) (spelling), StoryJar (storyjar.co.uk, activities and classes).
