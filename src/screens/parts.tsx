import { Link } from "react-router-dom";
import type { PlannedBook } from "../data/library";
import { levelLabel } from "../data/phonics";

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
