"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  WALLPAPERS,
  defaultState,
  loadState,
  normalizeUrl,
  sanitizeState,
  saveState,
  uid,
  type DeskItem,
  type IconItem,
  type NoteItem,
  type TodoItem,
} from "./storage";

type DragMode = "move" | "resize";
type MenuName = "wallpaper" | "data" | null;

const ICON_W = 92;
const ICON_H = 116;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function hueOf(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

export default function WebDesk() {
  const [state, setState] = useState(loadState);
  const { items, wallpaper } = state;
  const [menu, setMenu] = useState<MenuName>(null);
  const [iconDialog, setIconDialog] = useState<{ editing: IconItem | null } | null>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  // Persist (debounced so dragging doesn't hammer localStorage).
  useEffect(() => {
    const t = window.setTimeout(() => saveState(state), 150);
    return () => window.clearTimeout(t);
  }, [state]);

  const setItems = useCallback((fn: (prev: DeskItem[]) => DeskItem[]) => {
    setState((s) => ({ ...s, items: fn(s.items) }));
  }, []);

  const patch = useCallback(
    (id: string, partial: Partial<IconItem> | Partial<TodoItem> | Partial<NoteItem>) => {
      setItems((prev) => prev.map((i) => (i.id === id ? ({ ...i, ...partial } as DeskItem) : i)));
    },
    [setItems],
  );

  const remove = useCallback(
    (id: string) => setItems((prev) => prev.filter((i) => i.id !== id)),
    [setItems],
  );

  const bringToFront = useCallback(
    (id: string) => {
      setItems((prev) => {
        const max = Math.max(0, ...prev.map((i) => i.z));
        const cur = prev.find((i) => i.id === id);
        if (!cur || cur.z === max) return prev;
        return prev.map((i) => (i.id === id ? { ...i, z: max + 1 } : i));
      });
    },
    [setItems],
  );

  const startDrag = (
    e: React.PointerEvent,
    item: DeskItem,
    mode: DragMode,
    onTap?: () => void,
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
    bringToFront(item.id);

    const win = item.type === "icon" ? null : item;
    const origin =
      mode === "move"
        ? { a: item.x, b: item.y }
        : { a: win?.w ?? 0, b: win?.h ?? 0 };
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const rect = deskRef.current?.getBoundingClientRect();
      const maxX = Math.max(0, (rect?.width ?? 1200) - 60);
      const maxY = Math.max(0, (rect?.height ?? 800) - 40);
      if (mode === "move") {
        patch(item.id, { x: clamp(origin.a + dx, 0, maxX), y: clamp(origin.b + dy, 0, maxY) });
      } else {
        patch(item.id, {
          w: clamp(origin.a + dx, 240, 720),
          h: clamp(origin.b + dy, 180, 800),
        } as Partial<TodoItem>);
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!moved) onTap?.();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const nextIconSlot = (taken: DeskItem[]) => {
    const height = deskRef.current?.clientHeight ?? 700;
    const rows = Math.max(1, Math.floor((height - 24) / ICON_H));
    const icons = taken.filter((i) => i.type === "icon");
    for (let n = 0; n < 200; n++) {
      const x = 24 + Math.floor(n / rows) * (ICON_W + 16);
      const y = 24 + (n % rows) * ICON_H;
      const used = icons.some((i) => Math.abs(i.x - x) < 50 && Math.abs(i.y - y) < 50);
      if (!used) return { x, y };
    }
    return { x: 24, y: 24 };
  };

  const saveIcon = (data: { title: string; url: string; emoji: string }, editing: IconItem | null) => {
    if (editing) {
      patch(editing.id, { title: data.title, url: data.url, emoji: data.emoji || undefined });
    } else {
      setItems((prev) => {
        const slot = nextIconSlot(prev);
        const z = Math.max(0, ...prev.map((i) => i.z)) + 1;
        const icon: IconItem = {
          id: uid(),
          type: "icon",
          ...slot,
          z,
          title: data.title,
          url: data.url,
          emoji: data.emoji || undefined,
        };
        return [...prev, icon];
      });
    }
    setIconDialog(null);
  };

  const addWindow = (type: "todo" | "note") => {
    setItems((prev) => {
      const count = prev.filter((i) => i.type !== "icon").length;
      const offset = (count % 8) * 28;
      const z = Math.max(0, ...prev.map((i) => i.z)) + 1;
      const base = { id: uid(), x: 220 + offset, y: 80 + offset, z, w: 320 };
      const item: DeskItem =
        type === "todo"
          ? { ...base, type: "todo", h: 340, title: "Todo", todos: [] }
          : { ...base, type: "note", h: 240, title: "Notes", text: "" };
      return [...prev, item];
    });
    setMenu(null);
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `webdesk-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMenu(null);
  };

  const importData = async (file: File) => {
    try {
      const parsed = sanitizeState(JSON.parse(await file.text()));
      if (!parsed) throw new Error("invalid");
      setState(parsed);
    } catch {
      window.alert("Could not import: this doesn't look like a WebDesk backup file.");
    }
    setMenu(null);
  };

  const resetDesk = () => {
    if (window.confirm("Reset your desk to the default layout? This removes all your icons, todos and notes.")) {
      setState(defaultState());
    }
    setMenu(null);
  };

  const currentWallpaper = WALLPAPERS.find((w) => w.id === wallpaper) ?? WALLPAPERS[0];

  return (
    <div className="flex h-svh flex-col text-white" style={{ background: currentWallpaper.css }}>
      <header className="relative z-[2000] flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/25 px-3 backdrop-blur-xl sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg px-2 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white"
          >
            ← Home
          </Link>
          <span className="brand text-lg font-extrabold tracking-tight">
            web<span className="text-mint-bright">desk</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ToolbarButton onClick={() => setIconDialog({ editing: null })}>+ Icon</ToolbarButton>
          <ToolbarButton onClick={() => addWindow("todo")}>+ Todo</ToolbarButton>
          <ToolbarButton onClick={() => addWindow("note")}>+ Text</ToolbarButton>

          <div className="relative">
            <ToolbarButton
              active={menu === "wallpaper"}
              onClick={() => setMenu(menu === "wallpaper" ? null : "wallpaper")}
            >
              Wallpaper
            </ToolbarButton>
            {menu === "wallpaper" && (
              <Popover>
                <div className="grid grid-cols-4 gap-2">
                  {WALLPAPERS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      title={w.name}
                      aria-label={w.name}
                      onClick={() => {
                        setState((s) => ({ ...s, wallpaper: w.id }));
                        setMenu(null);
                      }}
                      className={`h-10 w-10 rounded-lg border-2 ${
                        w.id === wallpaper ? "border-white" : "border-white/20 hover:border-white/60"
                      }`}
                      style={{ background: w.css }}
                    />
                  ))}
                </div>
              </Popover>
            )}
          </div>

          <div className="relative">
            <ToolbarButton
              active={menu === "data"}
              onClick={() => setMenu(menu === "data" ? null : "data")}
              aria-label="Backup and reset"
            >
              ⋯
            </ToolbarButton>
            {menu === "data" && (
              <Popover>
                <div className="flex w-44 flex-col gap-1 text-sm font-semibold">
                  <MenuItem onClick={exportData}>Export backup</MenuItem>
                  <MenuItem onClick={() => importRef.current?.click()}>Import backup</MenuItem>
                  <MenuItem danger onClick={resetDesk}>
                    Reset desk
                  </MenuItem>
                </div>
              </Popover>
            )}
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void importData(file);
              }}
            />
          </div>
          <Clock />
        </div>
      </header>

      <div
        ref={deskRef}
        className="relative flex-1 overflow-auto"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setMenu(null);
        }}
      >
        {items.map((item) =>
          item.type === "icon" ? (
            <DeskIcon
              key={item.id}
              item={item}
              onPointerDown={(e) =>
                startDrag(e, item, "move", () => window.open(item.url, "_blank", "noopener,noreferrer"))
              }
              onEdit={() => setIconDialog({ editing: item })}
              onRemove={() => remove(item.id)}
            />
          ) : (
            <DeskWindow
              key={item.id}
              item={item}
              onHeaderPointerDown={(e) => startDrag(e, item, "move")}
              onResizePointerDown={(e) => startDrag(e, item, "resize")}
              onFocus={() => bringToFront(item.id)}
              onTitle={(title) => patch(item.id, { title })}
              onClose={() => remove(item.id)}
            >
              {item.type === "todo" ? (
                <TodoBody item={item} onChange={(todos) => patch(item.id, { todos })} />
              ) : (
                <NoteBody item={item} onChange={(text) => patch(item.id, { text })} />
              )}
            </DeskWindow>
          ),
        )}
      </div>

      {iconDialog && (
        <IconDialog
          editing={iconDialog.editing}
          onCancel={() => setIconDialog(null)}
          onSave={(data) => saveIcon(data, iconDialog.editing)}
        />
      )}
    </div>
  );
}

/* ---------- Small UI pieces ---------- */

function ToolbarButton({
  active,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
        active ? "bg-white/25" : "bg-white/10 hover:bg-white/20"
      }`}
    >
      {children}
    </button>
  );
}

function Popover({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute top-full right-0 mt-2 rounded-xl border border-white/15 bg-dark/90 p-3 shadow-2xl backdrop-blur-xl">
      {children}
    </div>
  );
}

function MenuItem({
  danger,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-3 py-2 text-left hover:bg-white/10 ${danger ? "text-red-300" : ""}`}
    />
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <span className="ml-1 hidden text-sm font-semibold text-white/80 tabular-nums md:inline">
      {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

/* ---------- Icons ---------- */

function DeskIcon({
  item,
  onPointerDown,
  onEdit,
  onRemove,
}: {
  item: IconItem;
  onPointerDown: (e: React.PointerEvent) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const host = hostOf(item.url);
  const [failedHost, setFailedHost] = useState<string | null>(null);
  const [loadedHost, setLoadedHost] = useState<string | null>(null);
  const useFavicon = !item.emoji && host !== "" && failedHost !== host;
  const letter = (item.title || host || "?").trim().charAt(0).toUpperCase();

  return (
    <div
      className="group absolute touch-none select-none"
      style={{ left: item.x, top: item.y, zIndex: item.z, width: ICON_W }}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => {
        e.preventDefault();
        onEdit();
      }}
      title={item.url}
    >
      <div className="relative mx-auto grid h-14 w-14 place-items-center overflow-hidden rounded-2xl bg-white/90 shadow-lg ring-1 ring-black/10 transition-transform group-hover:scale-105">
        {item.emoji ? (
          <span className="text-3xl leading-none">{item.emoji}</span>
        ) : (
          <>
            {/* Letter tile is always rendered; the favicon covers it once it has loaded. */}
            <span
              className="grid h-full w-full place-items-center text-2xl font-extrabold text-white"
              style={{ background: `hsl(${hueOf(item.title + host)} 60% 48%)` }}
            >
              {letter}
            </span>
            {useFavicon && (
              <span
                className={`absolute inset-0 grid place-items-center bg-white transition-opacity ${
                  loadedHost === host ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`}
                  alt=""
                  draggable={false}
                  className="h-9 w-9"
                  onLoad={() => setLoadedHost(host)}
                  onError={() => setFailedHost(host)}
                />
              </span>
            )}
          </>
        )}
      </div>
      <p className="mt-1.5 truncate px-1 text-center text-xs font-semibold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.65)]">
        {item.title}
      </p>
      <div className="absolute -top-1.5 right-1 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <TinyButton data-nodrag label="Edit" onClick={onEdit}>
          ✎
        </TinyButton>
        <TinyButton data-nodrag label="Remove" onClick={onRemove}>
          ×
        </TinyButton>
      </div>
    </div>
  );
}

function TinyButton({
  label,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className="grid h-5 w-5 place-items-center rounded-full bg-black/70 text-[11px] leading-none font-bold text-white hover:bg-black"
    >
      {children}
    </button>
  );
}

/* ---------- Windows (todo / note) ---------- */

function DeskWindow({
  item,
  children,
  onHeaderPointerDown,
  onResizePointerDown,
  onFocus,
  onTitle,
  onClose,
}: {
  item: TodoItem | NoteItem;
  children: React.ReactNode;
  onHeaderPointerDown: (e: React.PointerEvent) => void;
  onResizePointerDown: (e: React.PointerEvent) => void;
  onFocus: () => void;
  onTitle: (title: string) => void;
  onClose: () => void;
}) {
  return (
    <section
      className="absolute flex flex-col overflow-hidden rounded-2xl border border-white/40 bg-white/90 text-ink shadow-2xl backdrop-blur-xl"
      style={{ left: item.x, top: item.y, zIndex: item.z, width: item.w, height: item.h }}
      onPointerDownCapture={onFocus}
    >
      <div
        className="flex shrink-0 cursor-grab touch-none items-center gap-2 border-b border-black/[0.06] bg-white/60 px-3 py-2 select-none active:cursor-grabbing"
        onPointerDown={onHeaderPointerDown}
      >
        <span aria-hidden className="text-base">
          {item.type === "todo" ? "✅" : "📝"}
        </span>
        <input
          data-nodrag
          value={item.title}
          maxLength={40}
          onChange={(e) => onTitle(e.target.value)}
          aria-label="Window title"
          className="brand min-w-0 flex-1 cursor-text rounded bg-transparent px-1 text-sm font-extrabold outline-none focus:bg-black/5"
        />
        <button
          data-nodrag
          type="button"
          aria-label="Close"
          title="Close"
          onClick={onClose}
          className="grid h-6 w-6 place-items-center rounded-full text-lg leading-none text-ink-muted hover:bg-black/10 hover:text-ink"
        >
          ×
        </button>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
      <div
        className="absolute right-0 bottom-0 h-5 w-5 cursor-nwse-resize touch-none"
        onPointerDown={onResizePointerDown}
        aria-hidden
      >
        <svg viewBox="0 0 20 20" className="h-full w-full text-ink-muted/50">
          <path d="M6 18 18 6M11 18l7-7M16 18l2-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </section>
  );
}

function TodoBody({
  item,
  onChange,
}: {
  item: TodoItem;
  onChange: (todos: TodoItem["todos"]) => void;
}) {
  const [draft, setDraft] = useState("");
  const left = item.todos.filter((t) => !t.done).length;

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([...item.todos, { id: uid(), text, done: false }]);
    setDraft("");
  };

  return (
    <div className="flex h-full flex-col">
      <form
        className="flex gap-2 p-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task…"
          className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-sm outline-none focus:border-mint"
        />
        <button type="submit" className="btn-mint px-3 text-sm">
          Add
        </button>
      </form>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-auto px-2 pb-8">
        {item.todos.length === 0 && (
          <li className="px-2 py-6 text-center text-sm text-ink-muted">Nothing to do. Enjoy!</li>
        )}
        {item.todos.map((t) => (
          <li key={t.id} className="group/todo flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-black/[0.04]">
            <input
              type="checkbox"
              checked={t.done}
              onChange={() =>
                onChange(item.todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
              }
              className="mt-1 h-4 w-4 shrink-0 accent-[var(--mint)]"
              aria-label={`Mark "${t.text}" as ${t.done ? "not done" : "done"}`}
            />
            <span
              className={`min-w-0 flex-1 text-sm break-words ${t.done ? "text-ink-muted line-through" : ""}`}
            >
              {t.text}
            </span>
            <button
              type="button"
              aria-label="Delete task"
              onClick={() => onChange(item.todos.filter((x) => x.id !== t.id))}
              className="shrink-0 rounded px-1 text-ink-muted opacity-0 group-hover/todo:opacity-100 hover:text-red-500 focus:opacity-100"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {item.todos.length > 0 && (
        <div className="absolute bottom-0 left-0 flex h-7 items-center gap-3 px-4 text-xs text-ink-muted">
          <span>{left} left</span>
          {item.todos.some((t) => t.done) && (
            <button
              type="button"
              className="font-semibold hover:text-ink"
              onClick={() => onChange(item.todos.filter((t) => !t.done))}
            >
              Clear done
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function NoteBody({ item, onChange }: { item: NoteItem; onChange: (text: string) => void }) {
  return (
    <textarea
      value={item.text}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Write something…"
      spellCheck={false}
      className="h-full w-full resize-none bg-transparent p-3 pb-6 text-sm leading-relaxed outline-none"
    />
  );
}

/* ---------- Add / edit icon dialog ---------- */

function IconDialog({
  editing,
  onCancel,
  onSave,
}: {
  editing: IconItem | null;
  onCancel: () => void;
  onSave: (data: { title: string; url: string; emoji: string }) => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [url, setUrl] = useState(editing?.url ?? "");
  const [emoji, setEmoji] = useState(editing?.emoji ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError("Please enter a valid http(s) link, e.g. github.com");
      return;
    }
    onSave({
      title: title.trim() || hostOf(normalized).replace(/^www\./, ""),
      url: normalized,
      emoji: emoji.trim(),
    });
  };

  const field =
    "mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-mint";

  return (
    <div
      className="fixed inset-0 z-[3000] grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl bg-white p-5 text-ink shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit icon" : "Add icon"}
      >
        <h2 className="brand text-lg font-extrabold">{editing ? "Edit icon" : "Add icon"}</h2>
        <label className="mt-4 block text-xs font-bold text-ink-muted">
          Link
          <input
            autoFocus
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
            placeholder="https://example.com"
            className={field}
          />
        </label>
        <label className="mt-3 block text-xs font-bold text-ink-muted">
          Name
          <input
            value={title}
            maxLength={40}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Defaults to the site name"
            className={field}
          />
        </label>
        <label className="mt-3 block text-xs font-bold text-ink-muted">
          Emoji (optional, replaces the site icon)
          <input
            value={emoji}
            maxLength={8}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="🚀"
            className={field}
          />
        </label>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2 text-sm font-bold text-ink-muted hover:bg-black/5">
            Cancel
          </button>
          <button type="submit" className="btn-mint px-5 py-2 text-sm">
            {editing ? "Save" : "Add"}
          </button>
        </div>
      </form>
    </div>
  );
}
