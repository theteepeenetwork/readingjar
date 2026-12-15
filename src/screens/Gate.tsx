import type { Session } from "../data/storyjar";
import { STORYJAR_SIGN_IN } from "../data/storyjar";

/** Signed out, or StoryJar not in front of this page: say what to do, open nothing. */
export function Gate({ session }: { session: Session }) {
  return (
    <main id="main" className="gate">
      <div className="card gate-card">
        <h1 className="h brand">Reading<span>jar</span></h1>
        <p>Decodable reading books for every phonics phase, in the StoryJar family.</p>
        {session.kind === "signedOut" ? (
          <a className="btn b-blue" href={STORYJAR_SIGN_IN}>Sign in with StoryJar</a>
        ) : (
          <p className="muted">Readingjar opens from <a href="https://storyjar.co.uk/readingjar/">storyjar.co.uk/readingjar</a>.</p>
        )}
      </div>
    </main>
  );
}
