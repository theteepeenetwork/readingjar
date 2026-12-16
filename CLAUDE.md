# CLAUDE.md: Readingjar

You are building Readingjar, the reading app in the StoryJar family (StoryJar, Spelljar, Readingjar). Read `docs/SPEC.md` in full before writing code, and `docs/SERIES-BIBLE.md` before writing or editing any story.

Spelljar (`theteepeenetwork/spelljar`) is the sibling app. Copy its stack, its server, its StoryJar sign-in and its tokens rather than inventing new ones.

## Rules that are easy to break
- **Decodable means decodable.** A book at a level may only use the code (GPCs) taught up to that level, plus that level's tricky words. Levels are scheme-neutral: Letters and Sounds phases by default, other schemes via `data/schemes/`. Never hard-code a scheme. The checker in SPEC §4 decides, not the writer. A book with a flagged word cannot be published, only saved as a draft.
- **Original stories only.** Never copy text, characters or pictures from any published scheme's readers. Phase and unit structures and the code they teach are facts; the books are ours.
- **Books are StoryJar activities.** Readingjar writes, checks and organises books; children read them in StoryJar. Readingjar has no pupil reading screen in v1.
- **Respect StoryJar's limits** (SPEC §5): a passage is at most 2000 characters, a question prompt at most 300, 2 to 4 options of at most 120 characters, at most 2 MB a picture and 10 MB a book.
- **One art style per series, held for the whole series.** Each series has a locked art style sheet and character sheets (SPEC §3a). Every picture is made from them; a picture that drifts from the style is redone. Series should look different from each other.
- **Privacy:** Readingjar stores no child data in v1. Classes, pupils and the reading log stay in StoryJar (SPEC §6a); Readingjar reads them through same-origin routes and keeps no copy. First names and initials only, no free text about a child.
- **UK English** everywhere, and UK primary vocabulary: pupils, Year 2, phonics phase, tricky words.
- **Same fonts and tokens as Spelljar.** Figtree for the interface, Nunito for headings and buttons, Andika for any text a child reads.

## Suggested build order
1. Copy Spelljar's skeleton: Vite + React + TypeScript, `server.mjs`, base path `/readingjar/`, tokens, base components, StoryJar sign-in.
2. Data: the GPC list and progressions (`data/phonics-code.json`, `data/schemes/`), the word map, tricky words, and the decodability checker with unit tests. This is the core; build it before any screen.
3. Library: series, books, pages and quizzes, with the checker running live in the book editor.
4. Publish a book to StoryJar as an activity, and update it when the book changes.
5. Class view: import a class from StoryJar, set each child's level, and suggest the next book.

## Definition of done for a book
Passes the checker at its target level, fits StoryJar's limits, every page has a picture, the quiz has 4 or 6 questions with at least one "why" or "how" question and no page numbers, every page sits inside the pupil's safe area (SPEC §5a), and it has been read aloud once to check it sounds like a story.

## Keep the scheme guide in step
The Progression page's "Using another phonics scheme" table (`src/data/schemeGuide.ts`) is written by hand against the progression. Book counts and each phase's sounds on it come from the data, but the scheme notes do not. Whenever `data/phonics-code.json` changes (steps, sounds, phases), re-read every cell, fix any step numbers or sounds it names, and update `CHECKED_AGAINST`; `schemeGuide.test.ts` fails until you do. Sources and method: `docs/SCHEMES.md`.
