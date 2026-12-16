import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { fetchSession, type Session } from "./data/storyjar";
import { Shell } from "./components/Shell";
import { Library } from "./screens/Library";
import { SeriesScreen } from "./screens/Series";
import { BookScreen } from "./screens/Book";
import { Progression } from "./screens/Plan";
import { Gate } from "./screens/Gate";
import { ReadingLog } from "./screens/ReadingLog";

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => { fetchSession().then(setSession); }, []);
  if (!session) return <p className="loading muted" role="status">Opening Readingjar…</p>;
  // Signed in through StoryJar, or running locally for development. On the
  // live site an unreachable StoryJar never opens the library (SPEC §6).
  const open = session.kind === "signedIn" || (session.kind === "unavailable" && import.meta.env.DEV);
  if (!open) return <Gate session={session} />;
  return (
    <Shell teacher={session.kind === "signedIn" ? session.displayName : null}>
      <Routes>
        <Route path="/" element={<Library />} />
        <Route path="/series/:id" element={<SeriesScreen />} />
        <Route path="/book/:slug" element={<BookScreen />} />
        <Route path="/progression" element={<Progression />} />
        <Route path="/log" element={<ReadingLog />} />
        <Route path="/plan" element={<Navigate to="/progression" replace />} />
        <Route path="*" element={<p className="muted">That page isn’t here. <a href={import.meta.env.BASE_URL}>Back to the library</a></p>} />
      </Routes>
    </Shell>
  );
}
