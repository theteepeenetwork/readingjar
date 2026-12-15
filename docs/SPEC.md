# Readingjar: product and build spec

Version 0.1 · 15 December 2026 · Draft for the owner's edits

---

## 1. What Readingjar is

A library of **decodable reading books matched to Sounds-Write units**, written to be properly engaging: series of books with recurring characters, in different genres (fairytale, sci-fi, adventure, fact books). Each book is published to StoryJar as an ordinary **assignable activity**: the story runs over several pages on the StoryJar canvas, with a short quiz at the end.

Readingjar is where the library is **written, checked, organised and assigned from**. StoryJar is where children **read**.

**Why:** the school's current reading scheme is dull. Children read more when the books are funny, have characters they know, and come in series they want to finish.

**Who uses it (v1):** teachers only. Children only ever see the books inside StoryJar.

**Out of scope for v1:** a separate pupil app, audio narration, read-aloud recording, home reading, book bands beyond phonics (see §9, Later).

---

## 2. Domain model

```
Unit        { unit: number, stage: initial|extended, title, newCode: { sound, spellings[] }[], trickyWords[], verified }
            // from data/sounds-write-units.json. Code allowed at unit N = all newCode of units 1..N.
Series      { id, title, genre: fairytale|scifi|adventure|facts|..., blurb, cast: CharacterId[], unitRange: [from, to], status: draft|live }
Character   { id, seriesId, name, oneLine, look (written description), referenceImage (asset), voiceNotes }
Book        { id, seriesId, order, title, unit, pages: Page[], quiz: Question[], status: draft|checked|published,
              storyjarActivityId?, publishedAt?, checkReport }
Page        { heading?, text, picture: { asset, alt }, pictureBrief }   // one page = one StoryJar page
Question    { prompt, options[2..4] (text or picture), correct, kind: retrieval|inference|vocabulary|sequence }
CheckReport { unit, flaggedWords: { word, page, reason: "code from unit N" | "unknown word" }[], trickyWordsUsed[], wordCount }
ClassLink   { storyjarClassId, name, pupils: { storyjarPupilId, firstName, unit }[] }   // read from StoryJar, unit set by teacher
```

- A series spans a **range of units** (for example units 12 to 18), one book per unit or two books per unit. A reader can move up a unit and stay with the same characters.
- **Characters change each series** (owner's direction). A character may cameo in a later series, but each series has its own cast.

---

## 3. The library

- **Shelf view:** series as rows, books as covers along each row, ordered by unit. Filter by unit, genre and status. Each cover shows its unit, its status and whether it is published.
- **Book editor:** page-by-page text with the picture beside it, the live checker (§4) underlining any flagged word, a word count, and the quiz below. "Publish to StoryJar" is disabled while anything is flagged.
- **Series page:** blurb, cast with reference sheets, unit range, list of books.

---

## 4. The decodability checker (core rule set)

The checker takes a book's text and its unit and answers: **can a child at this unit decode every word?**

1. Split text into words. Strip punctuation; keep apostrophes (`can't`).
2. For each word:
   - If it is in the **tricky words** allowed at this unit (cumulative), it passes and is listed under tricky words used.
   - Otherwise look it up in the **word-to-sound mapping** (`data/word-map.json`: each word split into its sound-spelling pairs, for example `lorry → l·o·rr·y = /l/ /o/ /r/ /ee/`). The word passes if **every** sound-spelling pair is taught at or before this unit.
   - If the word is not in the map, it is flagged **unknown word**: the writer adds its split to the map (and the map grows with the library).
   - If any pair is taught later, it is flagged with the **unit that teaches it**.
3. Names of series characters are checked like any other word. Character names should be chosen to be decodable at the series' first unit.

Rules for the report:
- Show every flagged word, the page it is on, and why.
- Show the percentage of words that are decodable (target 100%; the button stays disabled below 100%).
- Unit tests cover: a clean book, a word using later code, a tricky word allowed and one not yet allowed, apostrophes, capital letters, and a word missing from the map.

Splitting words into sound-spelling pairs is the hard part and must not be guessed by code. v1 uses a hand-checked map. A drafting helper may **suggest** splits for a new word, but a person confirms each one.

---

## 5. A book in StoryJar

Each book publishes as one StoryJar activity:

| Readingjar | StoryJar activity |
|---|---|
| Book title | `title` |
| "Read each page. Then answer the questions at the end." | `instructions` (read aloud to KS1; at most 500 characters) |
| Tags | `Reading`, `Sounds-Write`, `Unit N`, the series title, the genre |
| Each page | one entry in `page_content`: `{ heading?, passage, image }` |
| Quiz | `questions`, placed on the pages after the story |

Limits to respect: passage at most 2000 characters a page, question prompt at most 300, 2 to 4 options of at most 120 characters, pictures as PNG/JPEG/WebP data, at most 2 MB a picture and 10 MB a book. Early-unit quizzes should use picture options where it helps.

Re-publishing updates the same activity (`update_activity`), never makes a second copy.

**Which library the books land in** is an open decision (§10.2): the owner's own library, or StoryJar's shared library of ready-made activities that any teacher can assign.

---

## 6. Classes from StoryJar

- Readingjar signs in with the teacher's StoryJar session, exactly as Spelljar does (same origin, `storyjar.co.uk/readingjar`, same-origin API calls under `/api/readingjar/v1/`).
- It reads the teacher's classes and pupils (first names) from StoryJar. Nothing about children is stored in Readingjar beyond the unit the teacher sets.
- **Class view:** each pupil, their current unit, the books they have read (from StoryJar runs) and their quiz score, and a suggested **next book** (next unread book in their series at their unit, otherwise the first book of another series at their unit).
- **Assign:** pick books for a group of pupils and assign them in StoryJar.

This needs new routes in StoryJar (`onlineportfolio`), following Spelljar's pattern and `SAFEGUARDING.md`.

---

## 7. Writing the books

Books are written with Claude's help and checked by the teacher:

1. Choose series and unit. The writer sees the code and tricky words allowed.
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

- **Spelljar link:** words a child gets wrong in a book's quiz, or tricky words from the book, added to that child's Spelljar practice.
- **Read-aloud recording** on the last page, reviewed in StoryJar's approval queue.
- **Audio narration** for the first read.
- **Home reading:** the same books sent home, parents log reads, marbles fill a jar.
- **Beyond phonics:** book bands and VIPERS-style comprehension.

---

## 10. Open decisions (owner)

1. **Unit map.** The code taught and the tricky words for every Sounds-Write unit the library will cover, from the school's own Sounds-Write materials. Which units come first?
2. **Where books live in StoryJar:** the owner's library only, or the shared ready-made library for all teachers?
3. **Pictures:** generated (consistent characters from reference sheets), drawn, or a mix? Who signs off each picture?
4. **Series length:** how many books in a series, and how many units it should span.
5. **Quiz placement:** all questions at the end (owner's brief), or one question after some pages, as in "Harry Crashes His Lorry"?
6. **Fact books:** decodable non-fiction is harder to write at early units. Start fact books from the extended code only?
