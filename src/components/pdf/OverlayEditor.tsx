"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { Overlay } from "@/lib/pdf/edit";
import { usePagePreview, usePageSizes } from "./hooks";
import { Checkbox, inputClass } from "./ui";

export type EditorTool =
  | "select"
  | "text"
  | "date"
  | "image"
  | "rect"
  | "ellipse"
  | "whiteout"
  | "highlight"
  | "draw"
  | "redact";

const TOOL_LABELS: Record<EditorTool, { label: string; icon: string }> = {
  select: { label: "Select", icon: "↖" },
  text: { label: "Text", icon: "T" },
  date: { label: "Date", icon: "📅" },
  image: { label: "Image", icon: "🖼" },
  rect: { label: "Shape", icon: "▭" },
  ellipse: { label: "Circle", icon: "◯" },
  whiteout: { label: "White-out", icon: "▯" },
  highlight: { label: "Highlight", icon: "▬" },
  draw: { label: "Draw", icon: "✎" },
  redact: { label: "Redact area", icon: "■" },
};

const FONT_FAMILIES = [
  { id: "Helvetica, Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif", label: "Sans" },
  { id: "'Times New Roman', Times, 'Songti SC', SimSun, serif", label: "Serif" },
  { id: "'Courier New', Courier, monospace", label: "Mono" },
];

export type PendingImage = { dataUrl: string; width: number; height: number; widthRatio: number };

let idCounter = 0;
const newId = () => `o${Date.now().toString(36)}${idCounter++}`;

type Drag =
  | { kind: "create"; tool: EditorTool; startX: number; startY: number }
  | { kind: "move"; id: string; startX: number; startY: number; origin: Overlay }
  | { kind: "resize"; id: string; startX: number; startY: number; origin: Overlay; keepAspect: boolean }
  | { kind: "draw"; points: { x: number; y: number }[] }
  | null;

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function SidebarThumb({
  file,
  index,
  active,
  count,
  onClick,
}: {
  file: File;
  index: number;
  active: boolean;
  count: number;
  onClick: () => void;
}) {
  const preview = usePagePreview(file, index, 96);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full rounded-md bg-white p-1 transition ${active ? "ring-3 ring-mint" : "ring-1 ring-black/10 hover:ring-mint/50"}`}
    >
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt={`Page ${index + 1}`} className="mx-auto max-h-[120px] w-full object-contain" />
      ) : (
        <span className="block h-[100px]" />
      )}
      <span className="mt-1 block text-[10px] font-bold text-ink-muted">{index + 1}</span>
      {count > 0 && (
        <span className="absolute top-1 right-1 rounded-full bg-mint px-1.5 text-[10px] font-black text-white">{count}</span>
      )}
    </button>
  );
}

export default function OverlayEditor({
  file,
  overlays,
  setOverlays,
  tools,
  initialTool = "select",
  pendingImage,
  onPendingConsumed,
  redactColor = "#000000",
  toolbarExtra,
}: {
  file: File;
  overlays: Overlay[];
  setOverlays: (overlays: Overlay[]) => void;
  tools: EditorTool[];
  initialTool?: EditorTool;
  pendingImage?: PendingImage | null;
  onPendingConsumed?: () => void;
  redactColor?: string;
  toolbarExtra?: ReactNode;
}) {
  const { sizes, error } = usePageSizes(file);
  const [page, setPage] = useState(0);
  const [tool, setTool] = useState<EditorTool>(initialTool);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [color, setColor] = useState("#12141d");
  const [draft, setDraft] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const draftRef = useRef(draft);
  const setDraftLive = (value: { x: number; y: number; w: number; h: number } | null) => {
    draftRef.current = value;
    setDraft(value);
  };
  const [stroke, setStroke] = useState<{ x: number; y: number }[] | null>(null);
  const [containerRef, containerWidth] = useElementWidth<HTMLDivElement>();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const drag = useRef<Drag>(null);

  const size = sizes[page];
  const displayWidth = Math.max(200, Math.min(760, containerWidth));
  const previewWidth = Math.ceil(displayWidth / 160) * 160;
  const preview = usePagePreview(file, page, previewWidth);
  const pxPerPt = size ? displayWidth / size.width : 1;
  const pageOverlays = overlays.filter((item) => item.page === page);
  const selected = overlays.find((item) => item.id === selectedId) ?? null;

  const update = (id: string, patch: Partial<Overlay>) =>
    setOverlays(overlays.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => {
    setOverlays(overlays.filter((item) => item.id !== id));
    setSelectedId(null);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
        event.preventDefault();
        setOverlays(overlays.filter((item) => item.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlays, selectedId, setOverlays]);

  const pointFrom = (event: { clientX: number; clientY: number }) => {
    const bounds = surfaceRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 0, y: 0 };
    return {
      x: Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)),
      y: Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const placeImage = (image: PendingImage, at: { x: number; y: number }) => {
    if (!size) return;
    const w = image.widthRatio;
    const h = w * (size.width / size.height) * (image.height / image.width);
    const item: Overlay = {
      id: newId(),
      page,
      kind: "image",
      x: Math.min(1 - w, Math.max(0, at.x - w / 2)),
      y: Math.min(1 - h, Math.max(0, at.y - h / 2)),
      w,
      h,
      dataUrl: image.dataUrl,
    };
    setOverlays([...overlays, item]);
    setSelectedId(item.id);
  };

  const addText = (at: { x: number; y: number }, text: string) => {
    const item: Overlay = {
      id: newId(),
      page,
      kind: "text",
      x: at.x,
      y: at.y,
      w: 0.2,
      h: 0.03,
      text,
      fontSize: 14,
      color,
      fontFamily: FONT_FAMILIES[0].id,
    };
    setOverlays([...overlays, item]);
    setSelectedId(item.id);
    setTool("select");
  };

  const onSurfaceDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const p = pointFrom(event);
    if (pendingImage) {
      placeImage(pendingImage, p);
      onPendingConsumed?.();
      return;
    }
    if (tool === "text") return addText(p, "Type your text");
    if (tool === "date") return addText(p, new Date().toLocaleDateString());
    if (tool === "image") {
      imageInputRef.current?.click();
      return;
    }
    if (tool === "select") {
      setSelectedId(null);
      return;
    }
    surfaceRef.current?.setPointerCapture(event.pointerId);
    if (tool === "draw") {
      drag.current = { kind: "draw", points: [p] };
      setStroke([p]);
      return;
    }
    drag.current = { kind: "create", tool, startX: p.x, startY: p.y };
    setDraftLive({ x: p.x, y: p.y, w: 0, h: 0 });
  };

  const onItemDown = (event: ReactPointerEvent<HTMLElement>, item: Overlay, handle = false) => {
    if (tool !== "select" && !handle) return;
    event.stopPropagation();
    const p = pointFrom(event);
    setSelectedId(item.id);
    surfaceRef.current?.setPointerCapture(event.pointerId);
    drag.current = handle
      ? { kind: "resize", id: item.id, startX: p.x, startY: p.y, origin: item, keepAspect: item.kind === "image" }
      : { kind: "move", id: item.id, startX: p.x, startY: p.y, origin: item };
  };

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const p = pointFrom(event);
    if (state.kind === "create") {
      setDraftLive({
        x: Math.min(p.x, state.startX),
        y: Math.min(p.y, state.startY),
        w: Math.abs(p.x - state.startX),
        h: Math.abs(p.y - state.startY),
      });
    } else if (state.kind === "draw") {
      state.points.push(p);
      setStroke([...state.points]);
    } else if (state.kind === "move") {
      const o = state.origin;
      update(state.id, {
        x: Math.min(1 - Math.min(o.w, 1), Math.max(0, o.x + p.x - state.startX)),
        y: Math.min(1 - Math.min(o.h, 1), Math.max(0, o.y + p.y - state.startY)),
      });
    } else if (state.kind === "resize") {
      const o = state.origin;
      const w = Math.max(0.01, Math.min(1 - o.x, o.w + p.x - state.startX));
      const h = state.keepAspect ? (w / o.w) * o.h : Math.max(0.005, Math.min(1 - o.y, o.h + p.y - state.startY));
      update(state.id, { w, h });
    }
  };

  const finishStroke = (points: { x: number; y: number }[]) => {
    if (!size || points.length < 2) return;
    const W = displayWidth;
    const H = (displayWidth * size.height) / size.width;
    const lineWidth = 2.5;
    const xs = points.map((pt) => pt.x * W);
    const ys = points.map((pt) => pt.y * H);
    const pad = lineWidth * 2;
    const left = Math.max(0, Math.min(...xs) - pad);
    const top = Math.max(0, Math.min(...ys) - pad);
    const right = Math.min(W, Math.max(...xs) + pad);
    const bottom = Math.min(H, Math.max(...ys) + pad);
    const scale = 3;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil((right - left) * scale));
    canvas.height = Math.max(1, Math.ceil((bottom - top) * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    xs.forEach((x, i) => (i === 0 ? ctx.moveTo(x - left, ys[i] - top) : ctx.lineTo(x - left, ys[i] - top)));
    ctx.stroke();
    const item: Overlay = {
      id: newId(),
      page,
      kind: "image",
      x: left / W,
      y: top / H,
      w: (right - left) / W,
      h: (bottom - top) / H,
      dataUrl: canvas.toDataURL("image/png"),
    };
    setOverlays([...overlays, item]);
  };

  const ellipseDataUrl = (w: number, h: number, strokeColor: string) => {
    const canvas = document.createElement("canvas");
    const scale = 3;
    canvas.width = Math.max(4, Math.round(w * scale));
    canvas.height = Math.max(4, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, canvas.height / 2, canvas.width / 2 - scale, canvas.height / 2 - scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    return canvas.toDataURL("image/png");
  };

  const onUp = () => {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    if (state.kind === "draw") {
      finishStroke(state.points);
      setStroke(null);
      return;
    }
    const box = draftRef.current;
    if (state.kind !== "create" || !box) return;
    setDraftLive(null);
    if (box.w < 0.008 || box.h < 0.004) return;
    const base = { id: newId(), page, ...box };
    let item: Overlay;
    switch (state.tool) {
      case "whiteout":
        item = { ...base, kind: "rect", fill: "#ffffff" };
        break;
      case "highlight":
        item = { ...base, kind: "rect", fill: "#ffe14d", opacity: 0.4 };
        break;
      case "redact":
        item = { ...base, kind: "rect", fill: redactColor };
        break;
      case "ellipse": {
        const pxW = box.w * displayWidth;
        const pxH = box.h * ((displayWidth * (size?.height ?? 1)) / (size?.width ?? 1));
        item = { ...base, kind: "image", dataUrl: ellipseDataUrl(pxW, pxH, color) };
        break;
      }
      default:
        item = { ...base, kind: "rect", stroke: color };
    }
    setOverlays([...overlays, item]);
    if (state.tool !== "redact") {
      setSelectedId(item.id);
      setTool("select");
    }
  };

  const onImagePicked = async (picked: File | undefined) => {
    if (!picked) return;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(picked);
    });
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    let finalUrl = dataUrl;
    if (!/^data:image\/(png|jpeg)/.test(dataUrl)) {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      finalUrl = canvas.toDataURL("image/png");
    }
    placeImage({ dataUrl: finalUrl, width: image.naturalWidth, height: image.naturalHeight, widthRatio: 0.35 }, { x: 0.5, y: 0.4 });
    setTool("select");
  };

  const surfaceCursor = pendingImage
    ? "copy"
    : tool === "select"
      ? "default"
      : tool === "text" || tool === "date"
        ? "text"
        : "crosshair";

  return (
    <div className="space-y-3">
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

      <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-black/[0.05] p-1.5">
        {tools.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTool(id);
              if (id === "image") imageInputRef.current?.click();
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-bold transition ${
              tool === id ? "bg-mint text-white" : "text-ink hover:bg-white"
            }`}
          >
            <span aria-hidden>{TOOL_LABELS[id].icon}</span>
            {TOOL_LABELS[id].label}
          </button>
        ))}
        {tools.some((id) => ["text", "date", "rect", "ellipse", "draw"].includes(id)) && (
          <label className="ml-1 inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-muted">
            Color
            <input
              type="color"
              value={color}
              onChange={(event) => {
                setColor(event.target.value);
                if (selected?.kind === "text") update(selected.id, { color: event.target.value });
                if (selected?.kind === "rect" && selected.stroke) update(selected.id, { stroke: event.target.value });
              }}
              className="h-7 w-9 cursor-pointer rounded border border-black/10 bg-white p-0.5"
            />
          </label>
        )}
        {toolbarExtra}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(event) => {
            void onImagePicked(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      {selected && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-mint/30 bg-mint-soft/60 p-2">
          {selected.kind === "text" && (
            <>
              <textarea
                value={selected.text}
                rows={1}
                onChange={(event) => update(selected.id, { text: event.target.value })}
                className={`${inputClass} h-auto min-h-9 min-w-[180px] flex-1 py-1.5`}
              />
              <select
                value={selected.fontFamily}
                onChange={(event) => update(selected.id, { fontFamily: event.target.value })}
                className={`${inputClass} w-24`}
              >
                {FONT_FAMILIES.map((family) => (
                  <option key={family.label} value={family.id}>
                    {family.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={6}
                max={144}
                value={selected.fontSize}
                onChange={(event) => update(selected.id, { fontSize: Number(event.target.value) || 14 })}
                className={`${inputClass} w-16`}
                aria-label="Font size"
              />
              <input
                type="color"
                value={selected.color}
                onChange={(event) => update(selected.id, { color: event.target.value })}
                className="h-9 w-10 cursor-pointer rounded border border-black/10 bg-white p-0.5"
                aria-label="Text color"
              />
              <Checkbox checked={Boolean(selected.bold)} onChange={(bold) => update(selected.id, { bold })} label="B" />
              <Checkbox checked={Boolean(selected.italic)} onChange={(italic) => update(selected.id, { italic })} label="I" />
            </>
          )}
          {(selected.kind === "image" || (selected.kind === "rect" && selected.fill !== redactColor)) && (
            <label className="inline-flex items-center gap-2 text-[12px] font-bold text-ink-muted">
              Opacity
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round((selected.opacity ?? 1) * 100)}
                onChange={(event) => update(selected.id, { opacity: Number(event.target.value) / 100 })}
                className="accent-[var(--mint)]"
              />
            </label>
          )}
          <button
            type="button"
            onClick={() => {
              const copies = sizes
                .map((_, index) => index)
                .filter((index) => index !== selected.page)
                .map((index) => ({ ...selected, id: newId(), page: index }));
              setOverlays([...overlays, ...copies]);
            }}
            className="rounded-md bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink transition hover:bg-mint hover:text-white"
          >
            Copy to all pages
          </button>
          <button
            type="button"
            onClick={() => remove(selected.id)}
            className="rounded-md bg-white px-2.5 py-1.5 text-[12px] font-bold text-red-600 transition hover:bg-red-600 hover:text-white"
          >
            Delete
          </button>
        </div>
      )}

      {pendingImage && (
        <p className="rounded-md bg-mint px-3 py-2 text-center text-[12px] font-bold text-white">
          Click on the page where you want to place it.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[96px_minmax(0,1fr)]">
        <div className="hidden max-h-[640px] space-y-2 overflow-auto pr-1 sm:block">
          {sizes.map((_, index) => (
            <SidebarThumb
              key={index}
              file={file}
              index={index}
              active={index === page}
              count={overlays.filter((item) => item.page === index).length}
              onClick={() => {
                setPage(index);
                setSelectedId(null);
              }}
            />
          ))}
        </div>

        <div ref={containerRef} className="min-w-0">
          <div className="mb-2 flex items-center justify-center gap-3 sm:hidden">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="rounded-md bg-black/[0.05] px-2.5 py-1 text-sm font-bold disabled:opacity-30"
            >
              ←
            </button>
            <span className="text-xs font-bold text-ink-muted">
              Page {page + 1} / {sizes.length}
            </span>
            <button
              type="button"
              disabled={page >= sizes.length - 1}
              onClick={() => setPage(page + 1)}
              className="rounded-md bg-black/[0.05] px-2.5 py-1 text-sm font-bold disabled:opacity-30"
            >
              →
            </button>
          </div>
          {size && (
            <div
              ref={surfaceRef}
              onPointerDown={onSurfaceDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              className="relative mx-auto touch-none overflow-hidden bg-white shadow-[0_4px_24px_rgba(18,20,29,0.2)] select-none"
              style={{ width: displayWidth, aspectRatio: `${size.width} / ${size.height}`, cursor: surfaceCursor }}
            >
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" />
              )}

              {pageOverlays.map((item) => {
                const isSelected = item.id === selectedId;
                const style = {
                  left: `${item.x * 100}%`,
                  top: `${item.y * 100}%`,
                  opacity: item.opacity ?? 1,
                  cursor: tool === "select" ? "move" : undefined,
                } as const;
                const ring = isSelected ? "outline-2 outline-offset-1 outline-mint outline-dashed" : "";
                return (
                  <div
                    key={item.id}
                    onPointerDown={(event) => onItemDown(event, item)}
                    className={`absolute ${ring}`}
                    style={
                      item.kind === "text"
                        ? {
                            ...style,
                            fontSize: (item.fontSize ?? 14) * pxPerPt,
                            color: item.color,
                            fontFamily: item.fontFamily,
                            fontWeight: item.bold ? 700 : 400,
                            fontStyle: item.italic ? "italic" : undefined,
                            lineHeight: 1.25,
                            whiteSpace: "pre",
                            padding: `0 ${1.3 * pxPerPt}px`,
                          }
                        : {
                            ...style,
                            width: `${item.w * 100}%`,
                            height: `${item.h * 100}%`,
                            background: item.kind === "rect" ? item.fill : undefined,
                            border: item.kind === "rect" && item.stroke ? `2px solid ${item.stroke}` : undefined,
                          }
                    }
                  >
                    {item.kind === "text" && item.text}
                    {item.kind === "image" && item.dataUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.dataUrl} alt="" draggable={false} className="pointer-events-none h-full w-full" />
                    )}
                    {isSelected && item.kind !== "text" && (
                      <span
                        onPointerDown={(event) => onItemDown(event, item, true)}
                        className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-mint shadow"
                      />
                    )}
                  </div>
                );
              })}

              {draft && (
                <div
                  className="pointer-events-none absolute border-2 border-dashed border-mint"
                  style={{
                    left: `${draft.x * 100}%`,
                    top: `${draft.y * 100}%`,
                    width: `${draft.w * 100}%`,
                    height: `${draft.h * 100}%`,
                    background: tool === "redact" ? redactColor : tool === "highlight" ? "rgba(255,225,77,0.4)" : tool === "whiteout" ? "#fff" : undefined,
                    borderRadius: tool === "ellipse" ? "50%" : undefined,
                  }}
                />
              )}

              {stroke && stroke.length > 1 && (
                <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
                  <polyline
                    points={stroke.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
