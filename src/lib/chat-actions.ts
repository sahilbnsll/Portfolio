/**
 * The assistant's action protocol. The model may end a reply with `<<<ACTION:{json}>>>`
 * directives; the chat shows each one as a button or a small card. The JSON is model output,
 * so it is untrusted:
 *
 * - every directive is validated here; unknown or malformed ones are dropped;
 * - nothing runs by itself: navigation, the terminal and sending a message all wait for the
 *   visitor to click;
 * - links stay on this site (no `//host`, no `javascript:`), and booking stays on cal.com.
 *
 * Hand-written rather than zod so the chat bundle stays light.
 */

type Base = { label?: string };

export type MessageDraft = { name?: string; email?: string; company?: string; role?: string; message?: string };

export type ChatAction =
  | (Base & { type: "navigate"; path: string })
  | (Base & { type: "download_resume" })
  | (Base & { type: "open_terminal" })
  | (Base & { type: "book_call"; calLink?: string })
  /** A message to Sahil the visitor reviews and sends with a click. `hiring` sets the topic. */
  | (Base & { type: "message"; hiring: boolean; draft: MessageDraft })
  /** A case study shown as a card (name, category, two results), filled in from the site's data. */
  | (Base & { type: "case_study"; slug: string })
  /** Follow-up questions the visitor can ask with one tap. */
  | (Base & { type: "suggest"; questions: string[] });

export type ChatActionType = ChatAction["type"];

/** Older and alternative names the model sometimes uses for a message card. */
const MESSAGE_TYPES: Record<string, boolean> = {
  message: false,
  compose_email: false,
  send_email: false,
  send_lead: true,
  hire_inquiry: true,
};

/** A same-site path: one leading slash, then path/query/hash characters only. */
export function isInternalPath(path: string): boolean {
  return /^\/(?![/\\])[\w\-./~%?#=&+:@]*$/.test(path);
}

const str = (v: unknown, max = 300): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;

/** Drops undefined fields so drafts compare and serialise cleanly. */
function compact<T extends Record<string, unknown>>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

/** Validates one parsed directive; returns null when it is not a usable action. */
export function toChatAction(value: unknown): ChatAction | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const type = str(v.type, 40);
  if (!type) return null;
  const label = str(v.label, 80);
  const base = label ? { label } : {};

  if (type in MESSAGE_TYPES) {
    const draft = compact({
      name: str(v.name, 100),
      email: str(v.email, 200),
      company: str(v.company, 100),
      role: str(v.role, 100),
      message: str(v.message, 2000),
    });
    return { ...base, type: "message", hiring: v.hiring === true || MESSAGE_TYPES[type], draft };
  }

  switch (type) {
    case "navigate": {
      const raw = str(v.path, 200);
      // Anything with a scheme (https:, javascript:, data:) is not a site path.
      if (!raw || /^[a-z][\w+.-]*:/i.test(raw)) return null;
      const path = raw.startsWith("/") ? raw : `/${raw}`;
      return isInternalPath(path) ? { ...base, type: "navigate", path } : null;
    }
    case "download_resume":
      return { ...base, type: "download_resume" };
    case "open_terminal":
      return { ...base, type: "open_terminal" };
    case "case_study": {
      // A slug only: the card reads the name, results and picture from the site's data.
      const slug = str(v.slug, 80)?.replace(/^\/?projects\//, "");
      return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? { ...base, type: "case_study", slug } : null;
    }
    case "suggest": {
      const questions = (Array.isArray(v.questions) ? v.questions : [])
        .map((q) => str(q, 90))
        .filter((q): q is string => Boolean(q))
        .slice(0, 3);
      return questions.length ? { ...base, type: "suggest", questions } : null;
    }
    case "book_call": {
      // Only a Cal.com handle/path; the button always builds https://cal.com/<handle>.
      const link = str(v.calLink, 120);
      const calLink = link?.replace(/^https?:\/\/(www\.)?cal\.com\//, "");
      return { ...base, type: "book_call", ...(calLink && /^[\w-]+(\/[\w-]+)?$/.test(calLink) ? { calLink } : {}) };
    }
    default:
      return null;
  }
}

const ACTION_REGEX = /<<<ACTION:([\s\S]*?)>>>/g;
const MAX_ACTIONS = 4;

/** Splits an assistant reply into display text and validated actions (also mid-stream). */
export function parseActions(raw: string): { cleanText: string; actions: ChatAction[] } {
  const actions: ChatAction[] = [];
  const seen = new Set<string>();
  const cleanText = raw
    .replace(ACTION_REGEX, (_, json: string) => {
      try {
        const action = toChatAction(JSON.parse(json.trim()));
        const key = action && JSON.stringify({ ...action, label: undefined });
        if (action && key && !seen.has(key) && actions.length < MAX_ACTIONS) {
          seen.add(key);
          actions.push(action);
        }
      } catch {
        // Malformed JSON from the model: drop the directive, keep the text.
      }
      return "";
    })
    // A directive still streaming in is hidden until it completes.
    .replace(/<<<ACTION:[\s\S]*$/, "")
    .replace(/<{2,3}(?:A(?:C(?:T(?:I(?:O(?:N:?)?)?)?)?)?)?$/, "")
    // Empty code fences that sometimes wrap directives.
    .replace(/```(?:json)?\s*```/g, "")
    .trim();
  // A "→ [link](/projects/x)" line under a case-study card for x says the same thing twice.
  const cards = new Set(actions.flatMap((a) => (a.type === "case_study" ? [a.slug] : [])));
  const deduped = cards.size
    ? cleanText.replace(/\n*^→ \[[^\]]*\]\(\/projects\/([a-z0-9-]+)\)\s*$/gm, (line, slug: string) => (cards.has(slug) ? "" : line)).trim()
    : cleanText;
  return { cleanText: deduped, actions };
}
