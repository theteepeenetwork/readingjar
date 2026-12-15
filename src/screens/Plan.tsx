import { Link } from "react-router-dom";
import { SERIES } from "../data/library";
import { PHASES } from "../data/phonics";

export function Plan() {
  return (
    <>
      <h1 className="h title">Plan</h1>
      <p className="muted">Books by phonics step: Letters and Sounds phases by default. Other schemes map onto the same code.</p>
      {PHASES.filter((p) => p.steps.length).map((phase) => {
        const steps = phase.steps.map((st) => ({ st, books: SERIES.flatMap((s) => s.books.filter((b) => b.level === st.id).map((b) => ({ ...b, series: s }))) }));
        if (!steps.some((x) => x.books.length)) return null;
        return (
          <section key={phase.id} className="card pad">
            <h2 className="h sub">{phase.label}</h2>
            <p className="small muted">Tricky words: {phase.trickyWords.join(", ")}</p>
            <table className="plan">
              <thead><tr><th scope="col">Step</th><th scope="col">New sounds</th><th scope="col">Books</th></tr></thead>
              <tbody>{steps.map(({ st, books }) => (
                <tr key={st.id}>
                  <th scope="row">{st.label.replace(`${phase.label} · `, "")}</th>
                  <td className="w">{st.newSpellings.join(" ") || st.adds}</td>
                  <td>{books.length ? <ul>{books.map((b) => <li key={b.title}>{b.book ? <Link to={`/book/${b.book.slug}`}>{b.title}</Link> : b.title} <span className="muted small">· <Link to={`/series/${b.series.id}`}>{b.series.title}</Link>{b.book ? " ✓" : ""}</span></li>)}</ul> : <span className="muted">None yet</span>}</td>
                </tr>))}
              </tbody>
            </table>
          </section>
        );
      })}
    </>
  );
}
