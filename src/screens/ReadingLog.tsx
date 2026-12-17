import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { findBook, SERIES } from "../data/library";
import { levelLabel } from "../data/phonics";
import { STORYJAR_SIGN_IN } from "../data/storyjar";
import {
  addEntry, booksRead, changeEntry, classSummary, fetchClasses, fetchClassLog, FITS, initials, newestFirst, READS, removeEntry,
  shortDate, today, type ClassLog, type ClassSummary, type Fit, type LogEntry, type ReadNumber,
} from "../data/readingLog";

type View = "log" | "child" | "class";
type Problem = { message: string; signedOut?: boolean } | null;

const bookTitle = (slug: string) => findBook(slug)?.title ?? slug;
const fitLabel = (f: Fit | null) => FITS.find((x) => x.fit === f)?.label ?? "";

/** The teacher's reading log: who has read which book, when, and which books are complete. */
export function ReadingLog() {
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassSummary[] | null>(null);
  const [log, setLog] = useState<ClassLog | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const classId = params.get("class") ?? classes?.[0]?.id ?? null;
  const view = (["log", "child", "class"].includes(params.get("view") ?? "") ? params.get("view") : "class") as View;
  const pupilId = params.get("pupil");

  const go = useCallback((next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null) p.delete(k); else p.set(k, v); }
    setParams(p, { replace: true });
  }, [params, setParams]);

  useEffect(() => {
    fetchClasses().then((r) => (r.ok ? setClasses(r.value) : setProblem(r)));
  }, []);

  useEffect(() => {
    if (!classId) return;
    setLog(null);
    fetchClassLog(classId).then((r) => (r.ok ? setLog(r.value) : setProblem(r)));
  }, [classId]);

  const onSaved = (entry: LogEntry) => setLog((l) => (l ? { ...l, entries: [...l.entries.filter((e) => e.id !== entry.id), entry] } : l));
  const onRemoved = (id: string) => setLog((l) => (l ? { ...l, entries: l.entries.filter((e) => e.id !== id) } : l));

  return (
    <>
      <div className="intro">
        <h1 className="h title">Reading log</h1>
        <p className="muted">Log each time you hear a child read a Readingjar book. When they read a book well, mark it complete.</p>
      </div>

      {problem && (
        <p className="card pad err" role="alert">{problem.message}{problem.signedOut && <> <a href={STORYJAR_SIGN_IN}>Sign in</a></>}</p>
      )}

      {classes && classes.length === 0 && (
        <p className="card pad">You don&rsquo;t have a class in StoryJar yet. Make one in StoryJar and its pupils will appear here.</p>
      )}

      {classes && classes.length > 1 && (
        <label className="lbl">Class{" "}
          <select className="field inline" value={classId ?? ""} onChange={(e) => go({ class: e.target.value, pupil: null })}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}{c.yearGroup ? ` (${c.yearGroup})` : ""}</option>)}
          </select>
        </label>
      )}

      {classId && (
        <div className="tabs" role="tablist" aria-label="Reading log view">
          {([["log", "Log a read"], ["child", "One child"], ["class", "Whole class"]] as [View, string][]).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} className={`ptab${view === v ? " on" : ""}`} onClick={() => go({ view: v })}>{label}</button>
          ))}
        </div>
      )}

      {classId && !log && !problem && <p className="muted" role="status">Opening the log…</p>}

      {log && log.pupils.length === 0 && <p className="card pad">This class has no pupils yet. Add them in StoryJar.</p>}

      {log && log.pupils.length > 0 && view === "class" && (
        <WholeClass log={log} onPick={(id) => go({ view: "child", pupil: id })} />
      )}
      {log && log.pupils.length > 0 && view === "child" && (
        <OneChild log={log} pupilId={pupilId ?? log.pupils[0].id} onPupil={(id) => go({ pupil: id })} onSaved={onSaved} onRemoved={onRemoved} onLog={() => go({ view: "log" })} />
      )}
      {log && log.pupils.length > 0 && view === "log" && (
        <LogARead log={log} pupilId={pupilId ?? log.pupils[0].id} initialBook={params.get("book")} onPupil={(id) => go({ pupil: id })} onSaved={onSaved} />
      )}
    </>
  );
}

function Initials({ name }: { name: string }) {
  return <span className="ini" data-band="sky" aria-hidden="true">{initials(name)}</span>;
}

function CompleteChip({ complete }: { complete: boolean }) {
  return complete
    ? <span className="state s-done"><span aria-hidden="true">★</span> Complete</span>
    : <span className="state s-reading"><span aria-hidden="true">–</span> Reading</span>;
}

/** Step through the class one child at a time, as you hear them. */
function PupilPicker({ log, pupilId, onPupil, label }: { log: ClassLog; pupilId: string; onPupil: (id: string) => void; label: string }) {
  const i = Math.max(0, log.pupils.findIndex((p) => p.id === pupilId));
  const n = log.pupils.length;
  return (
    <div className="picker">
      <button type="button" className="btn b-plain b-icon" aria-label="Previous child" onClick={() => onPupil(log.pupils[(i - 1 + n) % n].id)}>‹</button>
      <label className="lbl">{label}{" "}
        <select className="field inline" value={log.pupils[i].id} onChange={(e) => onPupil(e.target.value)}>
          {log.pupils.map((p) => <option key={p.id} value={p.id}>{p.firstName}</option>)}
        </select>
      </label>
      <button type="button" className="btn b-plain b-icon" aria-label="Next child" onClick={() => onPupil(log.pupils[(i + 1) % n].id)}>›</button>
    </div>
  );
}

function WholeClass({ log, onPick }: { log: ClassLog; onPick: (pupilId: string) => void }) {
  const rows = useMemo(() => classSummary(log), [log]);
  return (
    <section className="card pad" aria-labelledby="wc-h">
      <h2 id="wc-h" className="h sub">{log.class.name}</h2>
      <p className="small muted">Longest wait first. Choose a name to see that child&rsquo;s books.</p>
      <div className="scroll-x">
        <table className="plan log-table">
          <thead><tr><th scope="col">Pupil</th><th scope="col">Last heard</th><th scope="col">Days</th><th scope="col">Reads, 6 weeks</th><th scope="col">Reading now</th><th scope="col">Books complete</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.pupil.id}>
                <th scope="row"><button type="button" className="linkbtn" onClick={() => onPick(r.pupil.id)}><Initials name={r.pupil.firstName} /> {r.pupil.firstName}</button></th>
                <td>{r.lastHeard ? shortDate(r.lastHeard) : <span className="muted">Not heard yet</span>}</td>
                <td>{r.daysSince === null ? "–" : r.daysSince}</td>
                <td>{r.readsRecent}</td>
                <td>{r.currentBook ? <span className="w">{bookTitle(r.currentBook)}</span> : <span className="muted">–</span>}</td>
                <td>{r.completeCount ? <><span aria-hidden="true">★</span> {r.completeCount}</> : 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function OneChild({ log, pupilId, onPupil, onSaved, onRemoved, onLog }: {
  log: ClassLog; pupilId: string; onPupil: (id: string) => void; onSaved: (e: LogEntry) => void; onRemoved: (id: string) => void; onLog: () => void;
}) {
  const pupil = log.pupils.find((p) => p.id === pupilId) ?? log.pupils[0];
  const books = booksRead(log.entries, pupil.id);
  const history = newestFirst(log.entries.filter((e) => e.pupilId === pupil.id));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(e: LogEntry) {
    setBusy(e.id); setError(null);
    const r = await changeEntry(e.id, { readWell: !e.readWell });
    setBusy(null);
    if (r.ok) onSaved(r.value); else setError(r.message);
  }
  async function remove(e: LogEntry) {
    setBusy(e.id); setError(null);
    const r = await removeEntry(e.id);
    setBusy(null);
    if (r.ok) onRemoved(e.id); else setError(r.message);
  }

  return (
    <>
      <PupilPicker log={log} pupilId={pupil.id} onPupil={onPupil} label="Child" />
      {error && <p className="small err" role="alert">{error}</p>}
      <section className="card pad" aria-labelledby="oc-books">
        <h2 id="oc-books" className="h sub">{pupil.firstName}&rsquo;s books</h2>
        {books.length === 0 ? (
          <p className="muted">No reads logged yet. <button type="button" className="linkbtn" onClick={onLog}>Log a read</button></p>
        ) : (
          <ul className="booklist">
            {books.map((b) => {
              const bk = findBook(b.slug);
              return (
                <li key={b.slug}>
                  <span className="w booktitle">{bk ? <Link to={`/book/${b.slug}`}>{bk.title}</Link> : b.slug}</span>
                  {bk && <span className="small muted">{bk.series} · {levelLabel(bk.level)}</span>}
                  <span className="small">{b.reads} {b.reads === 1 ? "read" : "reads"}, last {shortDate(b.lastRead)}{b.completedOn ? ` · complete ${shortDate(b.completedOn)}` : ""}</span>
                  <CompleteChip complete={b.complete} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {history.length > 0 && (
        <section className="card pad" aria-labelledby="oc-hist">
          <h2 id="oc-hist" className="h sub">Every read</h2>
          <div className="scroll-x">
            <table className="plan log-table">
              <thead><tr><th scope="col">Day</th><th scope="col">Book</th><th scope="col">Read</th><th scope="col">Fit</th><th scope="col">Read well</th><th scope="col"><span className="vh">Remove</span></th></tr></thead>
              <tbody>
                {history.map((e) => (
                  <tr key={e.id}>
                    <td>{shortDate(e.readOn)}</td>
                    <td className="w">{bookTitle(e.bookSlug)}</td>
                    <td>{e.readNumber ?? "–"}</td>
                    <td>{fitLabel(e.fit) || "–"}</td>
                    <td>
                      <button type="button" className={`btn ${e.readWell ? "b-green" : "b-plain"} small-btn`} aria-pressed={e.readWell} disabled={busy === e.id} onClick={() => toggle(e)}>
                        {e.readWell ? <><span aria-hidden="true">★</span> Read well</> : "Mark read well"}
                      </button>
                    </td>
                    <td><button type="button" className="btn b-plain small-btn" disabled={busy === e.id} onClick={() => remove(e)} aria-label={`Remove the read of ${bookTitle(e.bookSlug)} on ${shortDate(e.readOn)}`}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function Choice<T extends string | number>({ legend, options, value, onChange }: {
  legend: string; options: { value: T; label: string }[]; value: T | null; onChange: (v: T | null) => void;
}) {
  return (
    <fieldset className="choice">
      <legend className="lbl">{legend}</legend>
      <div className="opts-row">
        {options.map((o) => (
          <button key={o.value} type="button" className={`btn ${value === o.value ? "b-blue" : "b-plain"}`} aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? null : o.value)}>{o.label}</button>
        ))}
      </div>
      <p className="small muted">Tap one. Tap it again to clear.</p>
    </fieldset>
  );
}

function LogARead({ log, pupilId, initialBook, onPupil, onSaved }: {
  log: ClassLog; pupilId: string; initialBook: string | null; onPupil: (id: string) => void; onSaved: (e: LogEntry) => void;
}) {
  const pupil = log.pupils.find((p) => p.id === pupilId) ?? log.pupils[0];
  const mine = newestFirst(log.entries.filter((e) => e.pupilId === pupil.id));
  const last = mine[0];
  const done = new Set(mine.filter((e) => e.readWell).map((e) => e.bookSlug));
  const suggested = initialBook && findBook(initialBook) ? initialBook : last && !done.has(last.bookSlug) ? last.bookSlug : "";

  const [day, setDay] = useState(today());
  const [book, setBook] = useState(suggested);
  const [read, setRead] = useState<ReadNumber | null>(null);
  const [fit, setFit] = useState<Fit | null>(null);
  const [readWell, setReadWell] = useState(false);
  const [state, setState] = useState<{ kind: "idle" | "saving" } | { kind: "saved"; who: string; title: string; complete: boolean } | { kind: "error"; message: string }>({ kind: "idle" });

  // A new child starts a fresh form, on the book they are reading now.
  useEffect(() => { setBook(suggested); setRead(null); setFit(null); setReadWell(false); }, [pupil.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(next: boolean) {
    if (!book) { setState({ kind: "error", message: "Choose the book they read." }); return; }
    setState({ kind: "saving" });
    const r = await addEntry({ pupilId: pupil.id, bookSlug: book, readOn: day, readNumber: read, fit, readWell });
    if (!r.ok) { setState({ kind: "error", message: r.message }); return; }
    onSaved(r.value);
    setState({ kind: "saved", who: pupil.firstName, title: bookTitle(book), complete: readWell });
    if (next) {
      const i = log.pupils.findIndex((p) => p.id === pupil.id);
      onPupil(log.pupils[(i + 1) % log.pupils.length].id);
    }
  }

  return (
    <>
      <section className="card pad stack" aria-labelledby="lr-h">
        <h2 id="lr-h" className="h sub">Log a read</h2>
        <div className="log-top">
          <PupilPicker log={log} pupilId={pupil.id} onPupil={onPupil} label="Child" />
          <label className="lbl">Day <input type="date" className="field inline" value={day} max={today()} onChange={(e) => setDay(e.target.value)} /></label>
        </div>
        <p className="lastheard small">
          {last ? <><b>Last heard {shortDate(last.readOn)}</b> · <span className="w">{bookTitle(last.bookSlug)}</span>{last.readWell ? " (read well)" : ""}</> : <b>Not heard yet</b>}
        </p>

        <label className="lbl">Book{" "}
          <select className="field" value={book} onChange={(e) => setBook(e.target.value)}>
            <option value="">Choose a book…</option>
            {SERIES.filter((s) => s.books.some((b) => b.book)).map((s) => (
              <optgroup key={s.id} label={s.title}>
                {s.books.filter((b) => b.book).map((b) => (
                  <option key={b.book!.slug} value={b.book!.slug}>
                    {b.title} ({levelLabel(b.level)}){done.has(b.book!.slug) ? " ★ complete" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {book && done.has(book) && <p className="small"><span aria-hidden="true">★</span> {pupil.firstName} has already read this book well.</p>}

        <Choice legend="Which read" options={READS.map((r) => ({ value: r.n, label: r.label }))} value={read} onChange={setRead} />
        <Choice legend="How the book fitted" options={FITS.map((f) => ({ value: f.fit, label: f.label }))} value={fit} onChange={setFit} />

        <label className="readwell">
          <input type="checkbox" checked={readWell} onChange={(e) => setReadWell(e.target.checked)} />
          <span><b>Read well: mark this book complete</b><br /><span className="small muted">Tick when {pupil.firstName} read it accurately and fluently enough to move on.</span></span>
        </label>

        <div className="opts-row">
          <button type="button" className="btn b-blue" disabled={state.kind === "saving"} onClick={() => save(false)}>Save read</button>
          <button type="button" className="btn b-plain" disabled={state.kind === "saving"} onClick={() => save(true)}>Save and next child</button>
        </div>
        <p className="small" role="status">
          {state.kind === "saving" && "Saving…"}
          {state.kind === "saved" && `Saved: ${state.who} read ${state.title}${state.complete ? ", marked complete" : ""}.`}
        </p>
        {state.kind === "error" && <p className="small err" role="alert">{state.message}</p>}
      </section>
    </>
  );
}
