import { Link } from "react-router-dom";
import { SERIES } from "../data/library";
import { PHASES, PROGRESSION_NAME } from "../data/phonics";
import { Sounds } from "./parts";

/** The whole progression: every phase and step, the sounds each step brings in,
 *  and which series has books at that step. */
export function Progression() {
  return (
    <>
      <div className="intro">
        <h1 className="h title">Progression</h1>
        <p>Readingjar levels books by the {PROGRESSION_NAME} phases, each split into teaching steps in the order the sounds are taught. A book at a step uses only the sounds up to that step and the tricky words of its phase. Read across a row to see every book that practises a step; read down a column to see how a series climbs through the phase.</p>
        <p className="small muted">Schools using another scheme (Sounds-Write, Read Write Inc. and others) can match their units to these steps: the sounds are the same, only the order and names differ.</p>
      </div>
      {PHASES.filter((p) => p.steps.length).map((phase) => {
        const series = SERIES.filter((s) => s.books.some((b) => b.level.startsWith(`${phase.id}.`)));
        return (
          <section key={phase.id} className="card pad" aria-labelledby={`p-${phase.id}`}>
            <h2 id={`p-${phase.id}`} className="h sub">{phase.label}</h2>
            {phase.adds && <p className="small">Adds {phase.adds}.</p>}
            <p className="small">Tricky words: {phase.trickyWords.join(", ") || "none"}</p>
            <div className="scroll-x">
              <table className="plan matrix">
                <thead><tr>
                  <th scope="col">Step</th><th scope="col">New sounds</th>
                  {series.map((s) => <th key={s.id} scope="col"><Link to={`/series/${s.id}`}>{s.title}</Link></th>)}
                  {!series.length && <th scope="col">Books</th>}
                </tr></thead>
                <tbody>{phase.steps.map((st, i) => (
                  <tr key={st.id}>
                    <th scope="row">{i + 1}</th>
                    <td>{st.newSpellings.length ? <Sounds list={st.newSpellings} /> : <span className="small">{st.adds}</span>}</td>
                    {series.map((s) => {
                      const books = s.books.filter((b) => b.level === st.id);
                      return <td key={s.id} className={books.length ? "has" : ""}>{books.length
                        ? <ul>{books.map((b) => <li key={b.title}>{b.book ? <Link to={`/book/${b.book.slug}`}>{b.title}</Link> : <span className="muted">{b.title}</span>}</li>)}</ul>
                        : <span className="vh">None</span>}</td>;
                    })}
                    {!series.length && <td className="muted small">None yet</td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
