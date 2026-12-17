import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { findBook, seriesOf } from "../data/library";
import { knownBefore, levelLabel, PROGRESSION_NAME, stepOf } from "../data/phonics";
import { Sounds } from "./parts";
import type { Book } from "../data/books";
import { bookToActivity, hasAllPictures, pictureFor, sendToStoryjar } from "../data/toStoryjar";
import { STORYJAR_SIGN_IN } from "../data/storyjar";

/** Put the book in the teacher's StoryJar library, then open StoryJar's Assign
 *  sheet on it, where they choose a class or chosen pupils. */
function AssignInStoryjar({ book, seriesTitle }: { book: Book; seriesTitle?: string }) {
  const [state, setState] = useState<{ kind: "idle" | "sending" } | { kind: "error"; message: string; signedOut?: boolean }>({ kind: "idle" });
  const r = book.report;
  const blocker = !r.decodable || r.tooManyTricky
    ? "This book has words to fix before it can be set."
    : !hasAllPictures(book) ? "Every page needs its picture before this book can be set." : null;

  async function send() {
    setState({ kind: "sending" });
    const result = await sendToStoryjar(bookToActivity(book, seriesTitle));
    if (result.ok) window.location.assign(`${result.path}?assign=1`);
    else setState({ kind: "error", message: result.message, signedOut: result.signedOut });
  }

  return (
    <section className="card pad assign" aria-label="Assign in StoryJar">
      <h2 className="h sub">Set this book</h2>
      <p className="small">Readingjar puts the book in your StoryJar activities (or updates the copy you already have), then opens StoryJar&rsquo;s Assign sheet so you can set it for a whole class or for chosen pupils.</p>
      {blocker ? <p className="small muted">{blocker}</p> : (
        <button type="button" className="btn b-green" onClick={send} disabled={state.kind === "sending"}>
          {state.kind === "sending" ? "Sending to StoryJar…" : "Assign in StoryJar"}
        </button>
      )}
      {state.kind === "error" && (
        <p className="small err" role="alert">{state.message}{state.signedOut && <> <a href={STORYJAR_SIGN_IN}>Sign in</a></>}</p>
      )}
    </section>
  );
}

/** The book's place in the progression: the sounds new at its step and the ones it builds on. */
function BookSounds({ level }: { level: string }) {
  const st = stepOf(level);
  if (!st) return null;
  const before = knownBefore(level);
  return (
    <section className="card pad stack" aria-label="Sounds in this book">
      <h2 className="h sub">Sounds: {levelLabel(level)}</h2>
      <p>{st.newSpellings.length ? <><b>Focus sounds</b> (new at this step): <Sounds list={st.newSpellings} /></> : <><b>Focus:</b> {st.adds}</>}</p>
      {before.length > 0 && <p className="small">Also uses the sounds taught before this step in {PROGRESSION_NAME}: <Sounds list={before} /></p>}
    </section>
  );
}

/** Bold **like this** inside a line, without HTML injection. */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((p, i) =>
    p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("*") ? <i key={i}>{p.slice(1, -1)}</i> : p)}</>;
}

export function BookScreen() {
  const book = findBook(useParams().slug ?? "");
  if (!book) return <p className="muted">There is no book here. <Link to="/">Back to the library</Link></p>;
  const series = seriesOf(book);
  const r = book.report;
  return (
    <>
      <p className="crumb"><Link to="/">Library</Link> › {series ? <Link to={`/series/${series.id}`}>{series.title}</Link> : book.series}</p>
      <h1 className="h title">{book.title}</h1>
      <p className="meta"><span className="pill genre">{book.genre}</span> <span className="pill step">{levelLabel(book.level)}</span> <span className="muted">Book {book.order} · {book.pages.length} pages · {r.wordCount} words</span></p>

      <BookSounds level={book.level} />

      <section className={`card pad check ${r.decodable && !r.tooManyTricky ? "ok" : "bad"}`} aria-label="Decodability check">
        <h2 className="h sub">{r.decodable ? "✓ Decodable at " + levelLabel(book.level) : `✗ ${r.flags.length} word${r.flags.length === 1 ? "" : "s"} to fix`}</h2>
        {r.flags.length > 0 && <ul>{r.flags.map((f) => <li key={f.word}><b className="w">{f.word}</b>: {f.reason}{f.split ? ` (${f.split.join("·")})` : ""}</li>)}</ul>}
        <p className="small">Tricky words used: {r.trickyWordsUsed.map((w) => (w === "i" ? "I" : w)).join(", ") || "none"}{r.tooManyTricky ? " (more than 4: cut some)" : ""}</p>
        <p className="small muted">Prototype checker: it splits words by letters and cannot hear how a word is said, so a person still reads every book.</p>
      </section>

      <AssignInStoryjar book={book} seriesTitle={series?.title} />
      <p className="small"><Link to={`/log?view=log&book=${book.slug}`}>Log a read of this book</Link> in the reading log, and mark it complete when a child reads it well.</p>

      <section className="card pad">
        <h2 className="h sub">Before you read</h2>
        <ul>{book.preRead.map((l, i) => <li key={i}><Rich text={l} /></li>)}</ul>
      </section>

      <h2 className="h sub">Pages</h2>
      <ol className="pages">
        {book.pages.map((p) => {
          const pic = pictureFor(book.slug, p.number);
          return (
          <li key={p.number} className="spread card">
            {pic
              ? <img className="pic" src={pic} alt={p.pictureBrief} loading="lazy" />
              : <div className="pic" role="img" aria-label={`Picture to come: ${p.pictureBrief}`}><span className="small muted">Picture to come</span><span className="small">{p.pictureBrief}</span></div>}
            <div className="words">{p.text.map((t, i) => <p key={i} className="w read">{t}</p>)}<span className="pno muted small">{p.number}</span></div>
          </li>
          );
        })}
      </ol>

      <section className="card pad">
        <h2 className="h sub">Teacher notes: three reads</h2>
        <ul>{book.teacherNotes.map((l, i) => <li key={i}><Rich text={l} /></li>)}</ul>
      </section>

      <section className="card pad">
        <h2 className="h sub">Quiz</h2>
        <ol className="quiz">{book.quiz.map((q, i) => (
          <li key={i}><p><b>{q.prompt}</b></p>
            <ul className="opts">{q.options.map((o, j) => <li key={j} className={j === q.correct ? "right" : ""}>{j === q.correct ? "✓ " : ""}{o}</li>)}</ul>
          </li>))}
        </ol>
      </section>
    </>
  );
}
