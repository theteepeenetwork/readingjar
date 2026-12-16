import { useState } from "react";
import { Link } from "react-router-dom";
import { SERIES } from "../data/library";
import { PHASES, PROGRESSION_NAME, seriesSounds } from "../data/phonics";
import { BookCard, StepStrip } from "./parts";

export function Library() {
  const phases = [...new Set(SERIES.map((s) => s.phase))].sort();
  const [phase, setPhase] = useState(phases[0]);
  const written = SERIES.flatMap((s) => s.books).filter((b) => b.book).length;
  const planned = SERIES.flatMap((s) => s.books).length;
  const phaseInfo = PHASES.find((x) => x.id === `ls-${phase}`);
  return (
    <>
      <div className="intro">
        <h1 className="h title">Library</h1>
        <p className="muted">{SERIES.length} series · {written} of {planned} books written. Every book is checked as decodable at its step.</p>
        <p className="small">Books follow the {PROGRESSION_NAME} phases, split into teaching steps. A book at a step uses only the sounds taught up to that step, plus that phase&rsquo;s tricky words. Each series shows which steps it covers and the sounds they bring in. <Link to="/progression">See the whole progression</Link></p>
      </div>
      <div className="tabs" role="tablist" aria-label="Phonics phase">
        {phases.map((p) => (
          <button key={p} role="tab" aria-selected={p === phase} className={`ptab${p === phase ? " on" : ""}`} onClick={() => setPhase(p)}>
            {PHASES.find((x) => x.id === `ls-${p}`)?.label ?? `Phase ${p}`}
          </button>
        ))}
      </div>
      {phaseInfo && (
        <p className="small phase-sum"><b>{phaseInfo.label}</b> has {phaseInfo.steps.length} steps{phaseInfo.adds ? ` (${phaseInfo.adds})` : ""}. Tricky words: {phaseInfo.trickyWords.join(", ") || "none"}.</p>
      )}
      <div className="shelf">
        {SERIES.filter((s) => s.phase === phase).map((s) => {
          const ss = seriesSounds(s.books.map((b) => b.level));
          return (
          <section key={s.id} className="series card" aria-labelledby={`s-${s.id}`}>
            <div className="series-head">
              <h2 id={`s-${s.id}`} className="h"><Link to={`/series/${s.id}`}>{s.title}</Link></h2>
              <span className="pill genre">{s.genre}</span>
            </div>
            {ss && <>
              <p className="small"><b>Sounds:</b> {ss.range}{ss.focus.length ? ` · ${ss.focus.length} new sounds` : ""}</p>
              <StepStrip phase={ss.phase} on={ss.steps.map((x) => x.id)} label={`${s.title}: ${ss.range} of ${PROGRESSION_NAME}`} />
            </>}
            <p className="style muted"><b>Art style:</b> {s.artStyle}</p>
            <ul className="row">{s.books.map((b) => <li key={b.title}><BookCard planned={b} /></li>)}</ul>
          </section>
          );
        })}
      </div>
    </>
  );
}
