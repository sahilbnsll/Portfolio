/**
 * The AI assistant's action protocol (Phase 4, P1-40). The model embeds directives in its
 * reply as `<<<ACTION:{json}>>>`; the chat UI turns them into buttons and cards. The JSON is
 * model output, so it is untrusted: every directive is validated here, unknown or malformed
 * ones are dropped, and navigation is limited to this site's own paths (no `//host`, no
 * `javascript:`). Hand-written rather than zod so the chat, which loads on every page, stays light.
 */

type Base = { label?: string };

export type ChatAction =
  | (Base & { type: "navigate"; path: string })
  | (Base & { type: "scroll_to"; target: string })
  | (Base & { type: "view_mode"; mode: "recruiter" | "engineer" })
  | (Base & { type: "download_resume" })
  | (Base & { type: "open_terminal" })
  | (Base & { type: "filter_projects"; category: string })
  | (Base & { type: "book_call"; calLink?: string })
  | (Base & { type: "hire_inquiry"; name?: string; email?: string; company?: string; role?: string })
  | (Base & { type: "send_lead"; name?: string; email?: string; company?: string; message?: string })
  | (Base & { type: "send_email" | "compose_email"; name?: string; email?: string; subject?: string; message?: string });

export type ChatActionType = ChatAction["type"];

const TYPES: ReadonlySet<string> = new Set<ChatActionType>([
  "navigate", "scroll_to", "view_mode", "download_resume", "open_terminal", "filter_projects",
  "book_call", "hire_inquiry", "send_lead", "send_email", "compose_email",
]);

/** A same-site path: one leading slash, then path/query/hash characters only. */
export function isInternalPath(path: string): boolean {
  return /^\/(?![/\\])[\w\-./~%?#=&+:@]*$/.test(path);
}

const str = (v: unknown, max = 300): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;

/** Validates one parsed directive; returns null when it is not a usable action. */
export function toChatAction(value: unknown): ChatAction | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const type = str(v.type, 40);
  if (!type || !TYPES.has(type)) return null;
  const label = str(v.label, 120);
  const base = label ? { label } : {};

  switch (type as ChatActionType) {
    case "navigate": {
      const raw = str(v.path, 200);
      // Anything with a scheme (https:, javascript:, data:) is not a site path.
      if (!raw || /^[a-z][\w+.-]*:/i.test(raw)) return null;
      const path = raw.startsWith("/") ? raw : `/${raw}`;
      return isInternalPath(path) ? { ...base, type: "navigate", path } : null;
    }
    case "scroll_to": {
      const target = str(v.target, 80);
      return target ? { ...base, type: "scroll_to", target } : null;
    }
    case "view_mode": {
      const mode = v.mode === "engineer" ? "engineer" : v.mode === "recruiter" || v.mode === undefined ? "recruiter" : null;
      return mode ? { ...base, type: "view_mode", mode } : null;
    }
    case "download_resume":
      return { ...base, type: "download_resume" };
    case "open_terminal":
      return { ...base, type: "open_terminal" };
    case "filter_projects": {
      const category = str(v.category, 80);
      return category ? { ...base, type: "filter_projects", category } : null;
    }
    case "book_call": {
      // Only a Cal.com handle/path; the card always builds https://cal.com/<handle>.
      const link = str(v.calLink, 120) ?? str(v.path, 120);
      const calLink = link?.replace(/^https?:\/\/(www\.)?cal\.com\//, "");
      return { ...base, type: "book_call", ...(calLink && /^[\w-]+(\/[\w-]+)?$/.test(calLink) ? { calLink } : {}) };
    }
    case "hire_inquiry":
      return { ...base, type: "hire_inquiry", name: str(v.name, 120), email: str(v.email, 200), company: str(v.company, 120), role: str(v.role, 120) };
    case "send_lead":
      return { ...base, type: "send_lead", name: str(v.name, 120), email: str(v.email, 200), company: str(v.company, 120), message: str(v.message, 2000) };
    case "send_email":
    case "compose_email":
      return { ...base, type: type as "send_email" | "compose_email", name: str(v.name, 120), email: str(v.email, 200), subject: str(v.subject, 200), message: str(v.message, 2000) };
  }
}

const ACTION_REGEX = /<<<ACTION:([\s\S]*?)>>>/g;

/** Splits an assistant reply into display text and validated actions (also mid-stream). */
export function parseActions(raw: string): { cleanText: string; actions: ChatAction[] } {
  const actions: ChatAction[] = [];
  const cleanText = raw
    .replace(ACTION_REGEX, (_, json: string) => {
      try {
        const action = toChatAction(JSON.parse(json.trim()));
        if (action) actions.push(action);
      } catch {
        // Malformed JSON from the model: drop the directive, keep the text.
      }
      return "";
    })
    // A directive still streaming in is hidden until it completes.
    .replace(/<<<ACTION:[\s\S]*$/, "")
    // Empty code fences that sometimes wrap directives.
    .replace(/```(?:json)?\s*```/g, "")
    .trim();
  return { cleanText, actions };
}
