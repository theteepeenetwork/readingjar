import { Link } from "react-router-dom";
import type { PlannedBook } from "../data/library";
import { levelLabel, type Phase } from "../data/phonics";

export function BookCard({ planned }: { planned: PlannedBook }) {
  const inner = (
    <>
      <span className="cover-step">{levelLabel(planned.level).replace("Phase ", "P").replace(" · step ", ".")}</span>
      <span className="cover-title w">{planned.title}</span>
      <span className={`cover-status ${planned.book ? "done" : ""}`}>{planned.book ? "✓ Written" : "Planned"}</span>
    </>
  );
  return planned.book
    ? <Link className="cover written" to={`/book/${planned.book.slug}`}>{inner}</Link>
    : <div className="cover planned">{inner}</div>;
}

/** Sound tiles, in the font a child reads. */
export function Sounds({ list }: { list: string[] }) {
  return <span className="sounds">{list.map((s) => <span key={s} className="sound w">{s}</span>)}</span>;
}

/** Every step of a phase in order, with the steps a series (or book) uses lit up. */
export function StepStrip({ phase, on, label }: { phase: Phase; on: string[]; label: string }) {
  return (
    <ol className="strip" aria-label={label}>
      {phase.steps.map((st, i) => {
        const lit = on.includes(st.id);
        return (
          <li key={st.id} className={lit ? "on" : ""} aria-current={lit ? "step" : undefined}>
            <span className="strip-n">Step {i + 1}{lit ? <span className="vh"> (in this series)</span> : null}</span>
            {st.newSpellings.length ? <Sounds list={st.newSpellings} /> : <span className="small">{st.adds}</span>}
          </li>
        );
      })}
    </ol>
  );
}
