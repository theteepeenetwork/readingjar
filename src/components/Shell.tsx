import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

export function Shell({ teacher, children }: { teacher: string | null; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <NavLink to="/" className="brand h">Reading<span>jar</span></NavLink>
          <nav aria-label="Main">
            <NavLink to="/" end>Library</NavLink>
            <NavLink to="/progression">Progression</NavLink>
            <NavLink to="/log">Reading log</NavLink>
          </nav>
          {teacher && <span className="who muted">{teacher}</span>}
        </div>
      </header>
      <main id="main" className="page">{children}</main>
    </>
  );
}
