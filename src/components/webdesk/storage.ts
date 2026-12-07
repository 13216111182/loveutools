export type TodoEntry = { id: string; text: string; done: boolean };

type BaseItem = { id: string; x: number; y: number; z: number };

export type IconItem = BaseItem & {
  type: "icon";
  title: string;
  url: string;
  emoji?: string;
};

export type TodoItem = BaseItem & {
  type: "todo";
  title: string;
  w: number;
  h: number;
  todos: TodoEntry[];
};

export type NoteItem = BaseItem & {
  type: "note";
  title: string;
  w: number;
  h: number;
  text: string;
};

export type DeskItem = IconItem | TodoItem | NoteItem;

export type DeskState = {
  items: DeskItem[];
  wallpaper: string;
};

export const STORAGE_KEY = "webdesk:v1";

export const WALLPAPERS = [
  { id: "ocean", name: "Ocean", css: "linear-gradient(135deg,#e5322d 0%,#f05a55 55%,#12141d 120%)" },
  { id: "aurora", name: "Aurora", css: "linear-gradient(135deg,#0f2027 0%,#203a43 45%,#2c5364 100%)" },
  { id: "sunset", name: "Sunset", css: "linear-gradient(135deg,#ff7e5f 0%,#b24592 55%,#2b1055 100%)" },
  { id: "dusk", name: "Dusk", css: "linear-gradient(135deg,#41295a 0%,#2f0743 100%)" },
  { id: "forest", name: "Forest", css: "linear-gradient(135deg,#134e5e 0%,#3b8d6a 100%)" },
  { id: "graphite", name: "Graphite", css: "linear-gradient(135deg,#232526 0%,#414345 100%)" },
  {
    id: "photo",
    name: "Photo",
    css: "linear-gradient(rgba(8,12,20,.25),rgba(8,12,20,.25)),url(/hero-forest-bg.jpg) center/cover",
  },
] as const;

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Only http(s) links are allowed; bare domains get https:// prepended. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function defaultState(): DeskState {
  const icon = (i: number, title: string, url: string): IconItem => ({
    id: uid(),
    type: "icon",
    x: 24,
    y: 24 + i * 116,
    z: i + 1,
    title,
    url,
  });
  return {
    wallpaper: "ocean",
    items: [
      icon(0, "Google", "https://www.google.com/"),
      icon(1, "GitHub", "https://github.com/"),
      icon(2, "YouTube", "https://www.youtube.com/"),
      icon(3, "Wikipedia", "https://www.wikipedia.org/"),
      {
        id: uid(),
        type: "todo",
        x: 420,
        y: 40,
        z: 10,
        w: 320,
        h: 340,
        title: "Todo",
        todos: [
          { id: uid(), text: "Add your favourite sites with the Icon button", done: false },
          { id: uid(), text: "Drag icons and windows anywhere", done: false },
          { id: uid(), text: "Everything is saved in this browser", done: true },
        ],
      },
      {
        id: uid(),
        type: "note",
        x: 780,
        y: 40,
        z: 11,
        w: 320,
        h: 240,
        title: "Notes",
        text: "Welcome to WebDesk.\n\nYour desktop lives in this browser's localStorage — nothing is uploaded.",
      },
    ],
  };
}

const num = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

/** Validate untrusted data (localStorage / imported file) into a DeskState. */
export function sanitizeState(raw: unknown): DeskState | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as { items?: unknown; wallpaper?: unknown };
  if (!Array.isArray(data.items)) return null;

  const items: DeskItem[] = [];
  for (const entry of data.items) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const base = {
      id: str(e.id) || uid(),
      x: Math.max(0, num(e.x, 24)),
      y: Math.max(0, num(e.y, 24)),
      z: num(e.z, 1),
    };
    if (e.type === "icon") {
      const url = normalizeUrl(str(e.url));
      if (!url) continue;
      items.push({
        ...base,
        type: "icon",
        title: str(e.title, "Link").slice(0, 40),
        url,
        emoji: str(e.emoji).slice(0, 8) || undefined,
      });
    } else if (e.type === "todo") {
      const todos = Array.isArray(e.todos) ? e.todos : [];
      items.push({
        ...base,
        type: "todo",
        title: str(e.title, "Todo").slice(0, 40),
        w: Math.min(720, Math.max(240, num(e.w, 320))),
        h: Math.min(800, Math.max(180, num(e.h, 340))),
        todos: todos
          .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
          .map((t) => ({ id: str(t.id) || uid(), text: str(t.text), done: t.done === true })),
      });
    } else if (e.type === "note") {
      items.push({
        ...base,
        type: "note",
        title: str(e.title, "Notes").slice(0, 40),
        w: Math.min(720, Math.max(240, num(e.w, 320))),
        h: Math.min(800, Math.max(180, num(e.h, 240))),
        text: str(e.text),
      });
    }
  }

  const wallpaper = WALLPAPERS.some((w) => w.id === data.wallpaper)
    ? (data.wallpaper as string)
    : WALLPAPERS[0].id;
  return { items, wallpaper };
}

export function loadState(): DeskState {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (text) {
      const state = sanitizeState(JSON.parse(text));
      if (state) return state;
    }
  } catch {
    /* ignore corrupt data */
  }
  return defaultState();
}

export function saveState(state: DeskState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota exceeded or storage disabled */
  }
}
