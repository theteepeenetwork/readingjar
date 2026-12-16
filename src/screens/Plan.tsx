import { Link } from "react-router-dom";
import { SERIES } from "../data/library";
import { PHASES, PROGRESSION_NAME } from "../data/phonics";
import { Sounds } from "./parts";
import { SCHEME_GUIDE, SCHEME_GUIDE_RULE, SCHEME_GUIDE_TRICKY, SCHEMES } from "../data/schemeGuide";

/** The whole progression: every phase and step, the sounds each step brings in,
 *  and which series has books at that step. */
export function Progression() {
  return (
    <>
      <div className="intro">
        <h1 className="h title">Progression</h1>
        <p>Readingjar levels books by the {PROGRESSION_NAME} phases, each split into teaching steps in the order the sounds are taught. A book at a step uses only the sounds up to that step and the tricky words of its phase. Read across a row to see every book that practises a step; read down a column to see how a series climbs through the phase.</p>
        <p className="small">Using another scheme? The sounds are the same, only the order and names differ. <a href="#schemes">See how the main schemes match these phases</a></p>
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
      <SchemeTable />
    </>
  );
}

function SchemeTable() {
  return (
    <section id="schemes" className="card pad stack" aria-labelledby="schemes-h">
      <h2 id="schemes-h" className="h sub">Using another phonics scheme</h2>
      <p>How the most used schemes in England line up with the {PROGRESSION_NAME} phases. Each box gives the matching part of that scheme, then what is different.</p>
      <p className="rule"><b>{SCHEME_GUIDE_RULE}</b></p>
      <div className="scroll-x">
        <table className="plan schemes">
          <thead><tr>
            <th scope="col">{PROGRESSION_NAME}</th>
            {SCHEMES.map((c) => <th key={c.id} scope="col" className={`sch sch-${c.id}`}>{c.name}<span className="small muted block">{c.units}</span></th>)}
          </tr></thead>
          <tbody>{SCHEME_GUIDE.map((row) => {
            const phase = PHASES.find((p) => p.id === row.phaseId)!;
            const books = SERIES.flatMap((s) => s.books.filter((b) => b.level.startsWith(`${phase.id}.`)));
            const series = SERIES.filter((s) => s.books.some((b) => b.level.startsWith(`${phase.id}.`)));
            const written = books.filter((b) => b.book).length;
            return (
            <tr key={row.phaseId}>
              <th scope="row">{phase.label}
                <span className="small muted block">{phase.steps.some((st) => st.newSpellings.length)
                  ? phase.steps.map((st) => st.newSpellings.join(" ")).join(" · ")
                  : phase.adds}</span>
                <span className="small block">{books.length
                  ? <a href={`#p-${phase.id}`}>{written} of {books.length} books written, in {series.length} series</a>
                  : "No Readingjar books yet"}</span>
              </th>
              {SCHEMES.map((c) => (
                <td key={c.id} className={`sch sch-${c.id}`}><b className="block">{row.cells[c.id].match}</b><span className="small">{row.cells[c.id].note}</span></td>
              ))}
            </tr>
            );
          })}</tbody>
        </table>
      </div>
      <p className="small">{SCHEME_GUIDE_TRICKY}</p>
      <p className="small muted">A guide drawn from each scheme&rsquo;s published teaching order (December 2026). Check unit numbers against your own scheme&rsquo;s materials.</p>
    </section>
  );
}
