import { Link, useParams } from "react-router-dom";
import { findSeries } from "../data/library";
import { BookCard } from "./parts";

export function SeriesScreen() {
  const s = findSeries(useParams().id ?? "");
  if (!s) return <p className="muted">There is no series here. <Link to="/">Back to the library</Link></p>;
  return (
    <>
      <p className="crumb"><Link to="/">Library</Link> › Phase {s.phase}</p>
      <h1 className="h title">{s.title}</h1>
      <p><span className="pill genre">{s.genre}</span></p>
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
