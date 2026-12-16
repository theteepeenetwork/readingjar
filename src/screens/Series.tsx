import { Link, useParams } from "react-router-dom";
import { findSeries } from "../data/library";
import { PROGRESSION_NAME, seriesSounds, stepNumber, stepOf } from "../data/phonics";
import { BookCard, Sounds, StepStrip } from "./parts";

export function SeriesScreen() {
  const s = findSeries(useParams().id ?? "");
  if (!s) return <p className="muted">There is no series here. <Link to="/">Back to the library</Link></p>;
  const ss = seriesSounds(s.books.map((b) => b.level));
  return (
    <>
      <p className="crumb"><Link to="/">Library</Link> › Phase {s.phase}</p>
      <h1 className="h title">{s.title}</h1>
      <p><span className="pill genre">{s.genre}</span> {ss && <span className="pill step">{ss.range}</span>}</p>

      {ss && (
        <section className="card pad stack" aria-labelledby="sounds-h">
          <h2 id="sounds-h" className="h sub">Sounds in this series</h2>
          <p>This series follows {PROGRESSION_NAME} <b>{ss.range}</b>. Each book uses only the sounds taught up to its step, plus the {ss.phase.label} tricky words, so the books get harder in the order the sounds are taught.</p>
          <StepStrip phase={ss.phase} on={ss.steps.map((x) => x.id)} label={`Where ${s.title} sits in ${ss.phase.label}`} />
          {ss.focus.length > 0 && <p><b>Focus sounds:</b> <Sounds list={ss.focus} /></p>}
          <p className="small">{ss.knownBefore.length
            ? <>Before book 1, children should know: <Sounds list={ss.knownBefore} /></>
            : <>Book 1 starts from the very first sounds, so children need no sounds before it.</>}</p>
          <p className="small">{ss.phase.label} tricky words: {ss.phase.trickyWords.join(", ") || "none"}</p>
          <table className="plan">
            <caption className="vh">Books in order, with the step and focus sounds of each</caption>
            <thead><tr><th scope="col">Book</th><th scope="col">Step</th><th scope="col">Focus sounds</th><th scope="col">Tricky words used</th></tr></thead>
            <tbody>{s.books.map((b, i) => {
              const st = stepOf(b.level);
              return (
                <tr key={b.title}>
                  <th scope="row">{i + 1}. {b.book ? <Link to={`/book/${b.book.slug}`}>{b.title}</Link> : b.title}</th>
                  <td>{stepNumber(b.level)}</td>
                  <td>{st?.newSpellings.length ? <Sounds list={st.newSpellings} /> : <span className="small">{st?.adds}</span>}</td>
                  <td className="small">{b.book ? (b.book.report.trickyWordsUsed.map((w) => (w === "i" ? "I" : w)).join(", ") || "none") : <span className="muted">Not written yet</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </section>
      )}

      <section className="card pad">
        <h2 className="h sub">Art style</h2>
        <p>{s.artStyle}</p>
        <p className="muted small">Locked for the whole series once approved (SPEC §3a). Every picture is made from this style sheet and the character sheets.</p>
      </section>
      <h2 className="h sub">Books</h2>
      <ul className="row wrap">{s.books.map((b) => <li key={b.title}><BookCard planned={b} /></li>)}</ul>
    </>
  );
}
