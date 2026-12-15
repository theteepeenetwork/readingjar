import { Link, useParams } from "react-router-dom";
import { findBook, seriesOf } from "../data/library";
import { levelLabel } from "../data/phonics";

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

      <section className={`card pad check ${r.decodable && !r.tooManyTricky ? "ok" : "bad"}`} aria-label="Decodability check">
        <h2 className="h sub">{r.decodable ? "✓ Decodable at " + levelLabel(book.level) : `✗ ${r.flags.length} word${r.flags.length === 1 ? "" : "s"} to fix`}</h2>
        {r.flags.length > 0 && <ul>{r.flags.map((f) => <li key={f.word}><b className="w">{f.word}</b>: {f.reason}{f.split ? ` (${f.split.join("·")})` : ""}</li>)}</ul>}
        <p className="small">Tricky words used: {r.trickyWordsUsed.map((w) => (w === "i" ? "I" : w)).join(", ") || "none"}{r.tooManyTricky ? " (more than 4: cut some)" : ""}</p>
        <p className="small muted">Prototype checker: it splits words by letters and cannot hear how a word is said, so a person still reads every book.</p>
      </section>

      <section className="card pad">
        <h2 className="h sub">Before you read</h2>
        <ul>{book.preRead.map((l, i) => <li key={i}><Rich text={l} /></li>)}</ul>
      </section>

      <h2 className="h sub">Pages</h2>
      <ol className="pages">
        {book.pages.map((p) => (
          <li key={p.number} className="spread card">
            <div className="pic" role="img" aria-label={`Picture to come: ${p.pictureBrief}`}><span className="small muted">Picture to come</span><span className="small">{p.pictureBrief}</span></div>
            <div className="words">{p.text.map((t, i) => <p key={i} className="w read">{t}</p>)}<span className="pno muted small">{p.number}</span></div>
          </li>
        ))}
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
