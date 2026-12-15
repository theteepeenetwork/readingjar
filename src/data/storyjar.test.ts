import { describe, expect, it } from "vitest";
import { fetchSession } from "./storyjar";

const json = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("StoryJar session", () => {
  it("is signed in with a display name", async () => expect(await fetchSession(json(200, { teacher: { displayName: "Mr Ray" } }))).toEqual({ kind: "signedIn", displayName: "Mr Ray" }));
  it("is signed out on 401", async () => expect((await fetchSession(json(401, {}))).kind).toBe("signedOut"));
  it("is unavailable on HTML (no StoryJar in front)", async () => expect((await fetchSession(async () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }))).kind).toBe("unavailable"));
  it("is unavailable offline", async () => expect((await fetchSession(async () => { throw new Error("offline"); })).kind).toBe("unavailable"));
});
