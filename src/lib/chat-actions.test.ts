import { describe, expect, it } from "vitest";
import { isInternalPath, parseActions, toChatAction } from "./chat-actions";

describe("chat action protocol", () => {
  it("extracts valid directives and strips them from the text", () => {
    const { cleanText, actions } = parseActions(
      'See my work. <<<ACTION:{"type":"scroll_to","target":"projects","label":"Projects"}>>> Or <<<ACTION:{"type":"navigate","path":"/blog"}>>>',
    );
    expect(cleanText).toBe("See my work.  Or");
    expect(actions).toEqual([
      { type: "scroll_to", target: "projects", label: "Projects" },
      { type: "navigate", path: "/blog" },
    ]);
  });

  it("drops unknown types, malformed JSON and non-objects", () => {
    const { actions } = parseActions(
      '<<<ACTION:{"type":"rm_rf"}>>> <<<ACTION:{not json}>>> <<<ACTION:"navigate">>> <<<ACTION:null>>>',
    );
    expect(actions).toEqual([]);
  });

  it("only navigates within the site", () => {
    expect(toChatAction({ type: "navigate", path: "projects/lumacv" })).toEqual({ type: "navigate", path: "/projects/lumacv" });
    expect(toChatAction({ type: "navigate", path: "/#architecture" })).toEqual({ type: "navigate", path: "/#architecture" });
    for (const path of ["//evil.example", "/\\evil.example", "javascript:alert(1)", "https://evil.example", "/a b"]) {
      expect(toChatAction({ type: "navigate", path }), path).toBeNull();
    }
    expect(isInternalPath("//x")).toBe(false);
  });

  it("accepts the terminal action, which takes no arguments", () => {
    expect(toChatAction({ type: "open_terminal", label: "Open the terminal", path: "https://evil.example" })).toEqual({
      type: "open_terminal",
      label: "Open the terminal",
    });
  });

  it("keeps booking links on cal.com handles only", () => {
    expect(toChatAction({ type: "book_call", calLink: "https://cal.com/sahilbansal/quick-chat-with-sahil" })).toEqual({
      type: "book_call",
      calLink: "sahilbansal/quick-chat-with-sahil",
    });
    expect(toChatAction({ type: "book_call", calLink: "https://evil.example/x" })).toEqual({ type: "book_call" });
  });

  it("validates fields by type and trims them", () => {
    expect(toChatAction({ type: "view_mode", mode: "admin" })).toBeNull();
    expect(toChatAction({ type: "view_mode" })).toEqual({ type: "view_mode", mode: "recruiter" });
    expect(toChatAction({ type: "scroll_to" })).toBeNull();
    const email = toChatAction({ type: "compose_email", email: "  a@b.co ", message: 42 });
    expect(email).toMatchObject({ type: "compose_email", email: "a@b.co" });
    expect(email && "message" in email ? email.message : undefined).toBeUndefined();
  });

  it("hides a directive that is still streaming in", () => {
    expect(parseActions('Hello <<<ACTION:{"type":"navi').cleanText).toBe("Hello");
  });
});
