# Readingjar: product and build spec

Version 0.2 · 15 December 2026 · Draft for the owner's edits. Evidence behind the design: `docs/RESEARCH.md`.

---

## 1. What Readingjar is

A library of **decodable reading books matched to phonics levels**, scheme-neutral: books are levelled by the sounds and spellings they use, and shown as Letters and Sounds phases by default or as a school's own scheme units (Sounds-Write first), written to be properly engaging: series of books with recurring characters, in different genres (fairytale, sci-fi, adventure, fact books). Each book is published to StoryJar as an ordinary **assignable activity**: the story runs over several pages on the StoryJar canvas, with a short quiz at the end.

Readingjar is where the library is **written, checked, organised and assigned from**. StoryJar is where children **read**.

**Why:** the school's current reading scheme is dull. Children read more when the books are funny, have characters they know, and come in series they want to finish.

**Who uses it (v1):** teachers only. Children only ever see the books inside StoryJar.

**Out of scope for v1:** a separate pupil app, audio narration, read-aloud recording, home reading, book bands beyond phonics (see §9, Later).

---

## 2. Domain model

```
Gpc         { id: "sound:spelling" }                       // e.g. "k:ck", "ai:a-e". The unit of decodability.
Progression { id, scheme: "letters-and-sounds"|"sounds-write"|..., levels: Level[] }
Level       { id, label ("Phase 3", "Unit 12"), steps: Step[], trickyWords[], verified }
Step        { id, label ("Phase 3 · step 2"), newGpcs[] }   // follows the GPC teaching order, so books run "alongside or a little behind" teaching
            // data/phonics-code.json (default) and data/schemes/*.json. Code allowed at a level = all newGpcs of that level and earlier ones.
Series      { id, title, genre: fairytale|scifi|adventure|facts|..., blurb, artStyle: ArtStyle, cast: CharacterId[], levelRange: [from, to], status: draft|live }
ArtStyle    { name, medium ("cut-paper collage", "chunky ink and watercolour"...), palette[], line, lighting, composition rules,
              styleReferences: asset[] (3 to 6 approved images), promptTemplate, lockedAt }   // set once per series, then locked
Character   { id, seriesId, name, oneLine, look (written description), referenceImage (asset), voiceNotes }
Book        { id, seriesId, order, title, preRead: PreRead, readGuide: ReadGuide, gpcsUsed[], trickyWordsUsed[],   // computed by the checker
              level (derived per progression: the earliest level that covers gpcsUsed), pages: Page[], quiz: Question[], status: draft|checked|published,
              storyjarActivityId?, publishedAt?, checkReport }
PreRead     { focusGpcs[], trickyWords[], vocabulary: { word, childFriendlyMeaning }[1..2] }   // first StoryJar page
Page        { heading?, text, picture: { asset, alt }, pictureBrief }   // one page = one StoryJar page
ReadGuide   { decoding: string, prosody: string, comprehension: string }   // teacher notes for the three reads
Companion   { seriesId, title, text, pictures }   // "read to me" story for adults, not decodable, same characters
Question    { prompt, options[2..4] (text or picture), correct, kind: retrieval|inference|vocabulary|sequence }
CheckReport { progression, level, flaggedWords: { word, page, reason: "code from unit N" | "unknown word" }[], trickyWordsUsed[], wordCount }
ClassLink   { storyjarClassId, name, pupils: { storyjarPupilId, firstName, level }[], progression }   // read from StoryJar; school picks its progression, teacher sets each child's level
```

- **Scheme-neutral levelling.** A book does not belong to a unit. The checker records the exact code it uses; any progression then says which of its levels the book fits. The same book is "Phase 3" in Letters and Sounds and "Unit N" in Sounds-Write. Adding a new scheme is a data file, not code.
- A series spans a **range of levels** (for example Phase 3 to Phase 5), one or two books per level. A reader can move up and stay with the same characters.
- **Characters change each series** (owner's direction). A character may cameo in a later series, but each series has its own cast.

---

## 3. The library

- **Shelf view:** series as rows, books as covers along each row, ordered by level. Filter by level, genre and status. Each cover shows its level, its status and whether it is published.
- **Book editor:** page-by-page text with the picture beside it, the live checker (§4) underlining any flagged word, a word count, and the quiz below. "Publish to StoryJar" is disabled while anything is flagged.
- **Series page:** blurb, cast with reference sheets, level range, list of books.

---

## 4. The decodability checker (core rule set)

The checker works on GPCs, not scheme units. Given a book's text and a target level in a chosen progression it answers: **can a child at this level decode every word?** It also reports the lowest level the book fits in every installed progression.

1. Split text into words. Strip punctuation; keep apostrophes (`can't`).
2. For each word:
   - If it is in the **tricky words** allowed at this level (cumulative), it passes and is listed under tricky words used.
   - Otherwise look it up in the **word-to-sound mapping** (`data/word-map.json`: each word split into its sound-spelling pairs, for example `lorry → l·o·rr·y = /l/ /o/ /r/ /ee/`). The word passes if **every** GPC is taught at or before this level.
   - If the word is not in the map, it is flagged **unknown word**: the writer adds its split to the map (and the map grows with the library).
   - If any GPC is taught later, it is flagged with the **level that teaches it**.
3. Names of series characters are checked like any other word. Character names should be chosen to be decodable at the series' first level.

Rules for the report:
- Show every flagged word, the page it is on, and why.
- Show the percentage of words that are decodable (target 100%; the button stays disabled below 100%).
- Unit tests cover: a clean book, a word using later code, a tricky word allowed and one not yet allowed, apostrophes, capital letters, and a word missing from the map.

Splitting words into sound-spelling pairs is the hard part and must not be guessed by code. v1 uses a hand-checked map. A drafting helper may **suggest** splits for a new word, but a person confirms each one.

---

## 3a. Art style per series (owner's rule, 15 Dec 2026)

- **Every series has its own art style, and the style never changes within a series.** Different series should look clearly different from each other on the shelf.
- Before any book in a series is illustrated, the series gets an **art style sheet**: medium, palette, line, lighting and composition rules, a prompt template, and 3 to 6 approved style reference images. The owner approves it, and then it is locked.
- Every character also has a **character sheet** (front, side, a few expressions) drawn in the series style. Every picture is made from the style sheet plus the character sheets, never from a text prompt alone.
- Pictures are checked against the style references before publishing: same palette, same proportions, same outfits. A picture that drifts is redone, not accepted.
- A style can only change for a whole series at once (all books redone), never for one book.

## 4a. Built for three reads (RESEARCH.md B to F)

- Every book is read three times in a week: **Read 1 decoding, Read 2 expression (prosody), Read 3 comprehension**. The same book then goes home to re-read.
- **Pre-read page** first: the focus sounds, the tricky words, and one or two vocabulary words with child-friendly meanings.
- **Write for expression:** speech, a refrain to join in with, and varied punctuation in every book. The read guide gives the teacher one prosody focus (for example "make Pip sound sad, then happy").
- **Pictures support the story, never the words.** No picture shows a word the child should decode, and every quiz question is answerable from the text.
- **Tricky words stay scarce:** the checker warns when a book uses more than 3 different tricky words.
- Matched at **step** level (a few GPCs at a time), not only phase level.

## 5. A book in StoryJar

Each book publishes as one StoryJar activity:

| Readingjar | StoryJar activity |
|---|---|
| Book title | `title` |
| "Read each page. Then answer the questions at the end." | `instructions` (read aloud to KS1; at most 500 characters) |
| Tags | `Reading`, the level in each progression (`Phase 3`, and `Sounds-Write`, `Unit N` for schools using it), the series title, the genre |
| Pre-read | page 1, drawn for the pupil: "Before you read", the focus sounds as letter tiles, the words to sound out, the tricky words. The vocabulary and the three-reads notes are the teacher's and stay in Readingjar |
| Each story page | one entry in `page_content`, drawn here as one picture: the illustration on the left, the words in Andika on the right. The words are also in the picture's alt text |
| Quiz | `questions`, two to a page after the story (StoryJar's `layout: "book"`) |

### 5a. The pupil's safe area (fixed rule, measured 15 Dec 2026)

On a pupil's screen StoryJar draws its own controls over the edges of the page at a fixed size: the top bar and the instructions line, and the page tray with the + and pen buttons right across the bottom. On StoryJar's 1000 × 700 page:

- **Nothing a child must see above y = 130 or below y = 550**, or outside x = 40 to 960. Measured covers: 103/124 on an iPad Air in landscape, 114/137 on an older iPad, 121/145 on a Chromebook (top/bottom).
- Pages are made for landscape. A page narrower than 900px (an iPad in portrait, a small window) stacks StoryJar's top bar and loses about 100 more at the top.
- Pictures are framed for it: the subject sits in the middle of the picture, nothing that matters at its edges.
- The rule lives in code in two places, which must agree: `SAFE` in `src/data/toStoryjar.ts` here, and `BOOK_SAFE_TOP` / `BOOK_SAFE_BOTTOM` in StoryJar's `src/lib/api/quizLayout.ts`.

### 5b. Quiz rules

- 4 or 6 questions, so every quiz page is full (two to a page), with at least one "why" or "how".
- A question never refers to a page number: children do not track page numbers, and StoryJar's page count includes the pre-read page.
- Ask about the story, not about the picture alone (SERIES-BIBLE).

Limits to respect: passage at most 2000 characters a page, question prompt at most 300, 2 to 4 options of at most 120 characters, pictures as PNG/JPEG/WebP data, at most 2 MB a picture and 10 MB a book. Early-level quizzes should use picture options where it helps.

Re-publishing updates the same activity (`update_activity`), never makes a second copy.

**Which library the books land in** is an open decision (§10.2): the owner's own library, or StoryJar's shared library of ready-made activities that any teacher can assign.

---

## 6. Classes from StoryJar

- Readingjar signs in with the teacher's StoryJar session, exactly as Spelljar does (same origin, `storyjar.co.uk/readingjar`, same-origin API calls under `/api/readingjar/v1/`).
- It reads the teacher's classes and pupils (first names) from StoryJar. Nothing about children is stored in Readingjar beyond the unit the teacher sets.
- **Class view:** each pupil, their current level, the books they have read (from StoryJar runs) and their quiz score, and a suggested **next book** (next unread book in their series at their level, otherwise the first book of another series at their level).
- **Assign:** pick books for a group of pupils and assign them in StoryJar.

This needs new routes in StoryJar (`onlineportfolio`), following Spelljar's pattern and `SAFEGUARDING.md`.

### 6a. Reading log (built 16 December 2026, owner's request)

"A log for who has read what book and when, and mark which book is complete, as in, judged to be read well." Modelled on the reading log in the owner's classroom hub, cut down to what a decodable library needs.

- **Where it lives:** in StoryJar, on the StoryJar pupil (`ReadingLogEntry`, StoryJar's `docs/readingjar.md`). Readingjar reads and writes it through `/api/readingjar/v1/classes`, `/classes/:id/log` and `/log`, and keeps no copy, so Readingjar itself still stores no child data. Erasing a pupil in StoryJar erases their log; the per-child export includes it.
- **One entry** = one time the teacher heard one child read one book: the day, the book, which of the three reads (§4a, optional), how the book fitted (too easy, about right, too hard; optional), and **read well**. No free-text note, on purpose (a note beside a child's name collects health and home details).
- **Complete:** a book is complete for a child once any read of it is marked read well. The teacher can mark or unmark it later from the child's page.
- **Screens** (`/log`): **Log a read** (step through the class child by child, "Save and next child"), **One child** (their books, complete or still reading, and every read), **Whole class** (longest wait first: last heard, days since, reads in six weeks, the book they are reading now, books complete). The book page links to "Log a read of this book".
- Later: use complete books to suggest each child's next book (§6), and show "who has read this" on the book page.

---

## 7. Writing the books

Books are written with Claude's help and checked by the teacher:

1. Choose series and target level. The writer sees the code and tricky words allowed.
2. Draft the story to the series bible (`docs/SERIES-BIBLE.md`): 6 to 10 pages, roughly 15 to 40 words a page for early units, rising to 80 to 120 for late extended code.
3. Run the checker. Rewrite until clean.
4. Write picture briefs for each page; make pictures from the character reference sheets.
5. Write the quiz: 4 to 6 questions, mixing retrieval, inference, vocabulary and sequencing.
6. The teacher reads it, edits, and publishes.

---

## 8. Stack

Same as Spelljar: Vite + React + TypeScript single-page app, `server.mjs` on Railway, base path `/readingjar/`, self-hosted fonts, Spelljar's tokens, Vitest and Playwright. Local-first drafts with sync behind a `SyncAdapter`.

---

## 9. Later

- **Read-to-me companions** per series (RESEARCH.md G): richer stories for the adult to read aloud, building vocabulary and attachment to the characters. High priority after v1.
- **Bridging series** from late Phase 5 and Phase 6, with more natural language, so children leave decodable text on time.
- **Spelljar link:** words a child gets wrong in a book's quiz, or tricky words from the book, added to that child's Spelljar practice.
- **Read-aloud recording** on the last page, reviewed in StoryJar's approval queue, with words read correctly per minute shown to the teacher as a trend, never to the child as a race.
- **Audio narration** for the first read.
- **Home reading:** the same books sent home, parents log reads, marbles fill a jar.
- **Beyond phonics:** book bands and VIPERS-style comprehension.

---

## 10. Open decisions (owner)

1. **Levels.** Decided 15 Dec 2026: scheme-neutral, Letters and Sounds phases as the default label. Still needed: the Sounds-Write unit map (`data/schemes/sounds-write.json`) from the school's materials, and which phase the first series targets.
2. **Where books live in StoryJar:** the owner's library only, or the shared ready-made library for all teachers?
3. **Pictures:** each series has its own locked art style (decided). Still open: generated, drawn, or a mix, and who signs off each picture?
4. **Series length:** how many books in a series, and how many units it should span.
5. **Quiz placement:** all questions at the end (owner's brief), or one question after some pages, as in "Harry Crashes His Lorry"?
7. **Steps within phases:** use the default step split in `data/phonics-code.json`, or take the steps from each scheme's own order only?
6. **Fact books:** decodable non-fiction is harder to write at early units. Start fact books from the extended code only?
