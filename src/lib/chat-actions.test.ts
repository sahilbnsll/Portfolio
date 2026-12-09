import { describe, expect, it } from "vitest";
import { isInternalPath, parseActions, toChatAction } from "./chat-actions";

describe("chat action protocol", () => {
  it("extracts valid directives and strips them from the text", () => {
    const { cleanText, actions } = parseActions(
      'See the work. <<<ACTION:{"type":"navigate","path":"/#work","label":"Selected work"}>>> Or <<<ACTION:{"type":"download_resume"}>>>',
    );
    expect(cleanText).toBe("See the work.  Or");
    expect(actions).toEqual([
      { type: "navigate", path: "/#work", label: "Selected work" },
      { type: "download_resume" },
    ]);
  });

  it("drops unknown types, malformed JSON, non-objects and removed actions", () => {
    const { actions } = parseActions(
      '<<<ACTION:{"type":"rm_rf"}>>> <<<ACTION:{not json}>>> <<<ACTION:"navigate">>> <<<ACTION:null>>> <<<ACTION:[1]>>>' +
        '<<<ACTION:{"type":"scroll_to","target":"skills"}>>> <<<ACTION:{"type":"view_mode","mode":"engineer"}>>>',
    );
    expect(actions).toEqual([]);
  });

  it("only navigates within the site", () => {
    expect(toChatAction({ type: "navigate", path: "projects/lumacv" })).toEqual({ type: "navigate", path: "/projects/lumacv" });
    expect(toChatAction({ type: "navigate", path: "/about#education" })).toEqual({ type: "navigate", path: "/about#education" });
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

  it("turns every message-like directive into a draft the visitor sends", () => {
    expect(toChatAction({ type: "hire_inquiry", name: " Alex ", company: "Acme", role: "SRE" })).toEqual({
      type: "message",
      hiring: true,
      draft: { name: "Alex", company: "Acme", role: "SRE" },
    });
    const email = toChatAction({ type: "compose_email", email: "  a@b.co ", message: 42 });
    expect(email).toEqual({ type: "message", hiring: false, draft: { email: "a@b.co" } });
    expect(toChatAction({ type: "send_lead", email: "a@b.co" })).toMatchObject({ type: "message", hiring: true });
  });

  it("keeps at most three distinct actions", () => {
    const d = (t: string) => `<<<ACTION:{"type":"${t}"}>>>`;
    const { actions } = parseActions(d("download_resume") + d("download_resume") + d("open_terminal") + d("book_call") + d("message"));
    expect(actions.map((a) => a.type)).toEqual(["download_resume", "open_terminal", "book_call"]);
  });

  it("hides a directive that is still streaming in", () => {
    expect(parseActions('Hello <<<ACTION:{"type":"navi').cleanText).toBe("Hello");
    expect(parseActions("Hello <<<ACT").cleanText).toBe("Hello");
    expect(parseActions('Hello <<<ACTION:{"type":"open_terminal"}>>').cleanText).toBe("Hello");
  });
});
