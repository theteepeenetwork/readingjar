import { useState } from "react";
import { Link } from "react-router-dom";
import { SERIES } from "../data/library";
import { PHASES } from "../data/phonics";
import { BookCard } from "./parts";

export function Library() {
  const phases = [...new Set(SERIES.map((s) => s.phase))].sort();
  const [phase, setPhase] = useState(phases[0]);
  const written = SERIES.flatMap((s) => s.books).filter((b) => b.book).length;
  const planned = SERIES.flatMap((s) => s.books).length;
  return (
    <>
      <div className="intro">
        <h1 className="h title">Library</h1>
        <p className="muted">{SERIES.length} series · {written} of {planned} books written. Every book is checked as decodable at its step.</p>
      </div>
      <div className="tabs" role="tablist" aria-label="Phonics phase">
        {phases.map((p) => (
          <button key={p} role="tab" aria-selected={p === phase} className={`ptab${p === phase ? " on" : ""}`} onClick={() => setPhase(p)}>
            {PHASES.find((x) => x.id === `ls-${p}`)?.label ?? `Phase ${p}`}
          </button>
        ))}
      </div>
      <div className="shelf">
        {SERIES.filter((s) => s.phase === phase).map((s) => (
          <section key={s.id} className="series card" aria-labelledby={`s-${s.id}`}>
            <div className="series-head">
              <h2 id={`s-${s.id}`} className="h"><Link to={`/series/${s.id}`}>{s.title}</Link></h2>
              <span className="pill genre">{s.genre}</span>
            </div>
            <p className="style muted"><b>Art style:</b> {s.artStyle}</p>
            <ul className="row">{s.books.map((b) => <li key={b.title}><BookCard planned={b} /></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
