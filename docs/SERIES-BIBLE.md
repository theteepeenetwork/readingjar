# Series bible

How Readingjar series work, and the first four pitches. Pitches are drafts for the owner to keep, change or throw out.

## What makes a Readingjar book good

- **Something happens on every page.** No page that is only description.
- **A funny or surprising turn** at least once per book, and an ending that pays off.
- **Characters with one clear want and one flaw** that children can predict and laugh at.
- **Repeated phrases** children can join in with (a catchphrase per character).
- **Built for reading aloud with expression:** speech in every book, a refrain children can join in with, and a mix of ! ? and … (Read 2 is the prosody read).
- **Pictures carry jokes, not words.** A picture can be funnier than the text, but it must never be the only way to work out a word or answer a quiz question.
- **One or two vocabulary words** per book, chosen for the pre-read page.
- **Decodable without sounding decodable.** If a sentence sounds like a word list, rewrite it.
- **Each book stands alone**, but the series has a thread (a quest, a mystery, a collection) that pulls children to the next one.

## Series rules

- **Several series per phase, in a mix of genres** (decided 15 Dec 2026). Fluency comes from reading lots of text at the same level, so each phase gets many series rather than one long ladder. A child can finish a series and pick up another at the same phase.
- Genres are open: fairytale, sci-fi, adventure, fact books, funny, mystery, animal, everyday, poems and anything else that works. Aim for at least four genres per phase.
- A series lives at **one phase** (or two neighbouring phases at most). When children move up, they meet new series with new casts.
- A series has its own cast of 2 to 4 characters, its own setting and one genre.
- Each series gets a **read-to-me companion** later: a richer story the teacher reads aloud, so children meet the characters before reading about them.
- Character names must be decodable at the series' first level.
- **Each series has its own art style, kept for every book in it** (SPEC §3a). Approve the style sheet before illustrating book 1.
- Each character has a reference sheet: written look, one line of personality, catchphrase, and a reference picture all later pictures are made from.

## Trial books (15 December 2026)

In `books/`, each checked with `scripts/check-books.mjs`:

Rewritten the same day to follow `docs/RESEARCH.md`: each has a "Before you read" page, more speech and refrains, and teacher notes for the three reads.

| Step | Series | Genre | Book |
|---|---|---|---|
| Phase 2 · step 5 | Meg's Pot | fairytale | The Sock Hat |
| Phase 2 · step 5 | Dot and Bud | adventure | The Map in the Tin |
| Phase 3 · step 6 | Zip's Moon Shop | sci-fi | Hat On! |
| Phase 3 · step 7 | Ask Doc Fox | facts | Up to the Moon |

The order of the rest of the library is in `docs/ROADMAP.md`.

Known limit of the prototype checker: it splits words by letters, so it cannot tell how a word is said. It would pass "her" or "chew" at Phase 2 because h-e-r and ch-e-w split into Phase 2 and 3 letters. Those were caught by hand. The real checker uses the hand-checked word map (SPEC §4).

## Proposed art styles for the trial series

Deliberately different from each other, so each series is recognisable on the shelf. To approve before any pictures are made.

| Series | Style |
|---|---|
| Meg's Pot | Cosy storybook: soft gouache, warm oranges, plums and greens, wobbly hand-drawn ink outlines, crooked cottage interiors |
| Dot and Bud | Muddy, energetic crayon and pencil on textured paper, earthy browns and bright red accents, lots of movement lines |
| Zip's Moon Shop | Retro sci-fi: flat shapes, bold teal, orange and cream, halftone dots, simple geometric robots and aliens |
| Ask Doc Fox | Clean field-guide look: crisp line art with flat watercolour wash, labelled diagrams, white backgrounds, a hint of photo realism for real things |

## Starter pitches

### 1. Fairytale: *The Wobbly Kingdom*
A small, slightly broken kingdom where the fairytales keep going wrong. **Pip**, a pig who wants to be a knight, and **Meg**, a witch whose spells only ever make jam. Each book fixes one fairytale problem (a troll with toothache, a tower with no stairs, a frog who does not want to be kissed). Thread: finding the pieces of the king's lost crown.

### 2. Sci-fi: *Zip and the Moon Shop*
**Zip**, a robot who runs a tiny shop on the moon, and **Bob**, a very small alien who keeps eating the stock. Customers from across space want odd things. Thread: the shop's rocket is broken, and each book wins a part to fix it.

### 3. Adventure: *The Map in the Mud*
Twins **Sam** and **Fran** and their grumpy dog **Hex** find a muddy map in the garden. Each book is one stop on the map: a cave, a swamp, a ship, a jungle. Thread: what is at the X?

### 4. Fact books: *Ask Doc Fox*
**Doc Fox**, a know-it-all fox in a lab coat, answers questions sent in by animals ("Why can't I fly?" asks a hen). Each book is a real fact book on one topic (frogs, the moon, volcanoes, teeth) told through the questions. Best started at the extended code (SPEC §10.6).

Names above are chosen to be short and decodable early; check each against the target level before writing.
