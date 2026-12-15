// StoryJar sign-in, as in Spelljar: Readingjar is served from
// storyjar.co.uk/readingjar, so StoryJar's routes are same-origin and the
// browser sends the teacher's session cookie itself. No tokens here.
export const STORYJAR_ME = "/api/readingjar/v1/me";
export const STORYJAR_SIGN_IN = "/login/teacher?next=/readingjar/";

export type Session =
  | { kind: "signedIn"; displayName: string }
  | { kind: "signedOut" }
  | { kind: "unavailable" };

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export async function fetchSession(fetcher: Fetch = (i, init) => fetch(i, init)): Promise<Session> {
  let res: Response;
  try { res = await fetcher(STORYJAR_ME, { credentials: "same-origin", headers: { accept: "application/json" } }); }
  catch { return { kind: "unavailable" }; }
  if (res.status === 401 || res.status === 403) return { kind: "signedOut" };
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return { kind: "unavailable" };
  try {
    const body = (await res.json()) as { teacher?: { displayName?: unknown } };
    const name = body?.teacher?.displayName;
    return typeof name === "string" ? { kind: "signedIn", displayName: name } : { kind: "unavailable" };
  } catch { return { kind: "unavailable" }; }
}
