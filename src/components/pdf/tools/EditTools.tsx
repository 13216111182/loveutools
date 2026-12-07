"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { addPageNumbers, watermarkPdf, type PageNumberOptions, type Position, type WatermarkOptions } from "@/lib/pdf/edit";
import { cropPdf, rotatePdf } from "@/lib/pdf/organize";
import type { ToolDef } from "@/lib/pdf/tools";
import { parsePageSet, type OutputFile } from "@/lib/pdf/utils";
import { getPageSizes } from "@/lib/pdf/viewerCache";
import { usePagePreview, usePageSizes } from "../hooks";
import { PageThumb, ThumbAction, ThumbGrid } from "../PageThumb";
import { SimpleTool } from "../ToolShell";
import { Checkbox, Field, inputClass, OptionsCard, PositionGrid, Segmented } from "../ui";

const FONT_FAMILIES = [
  { id: "Helvetica, Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif", label: "Sans" },
  { id: "'Times New Roman', Times, 'Songti SC', SimSun, serif", label: "Serif" },
  { id: "'Courier New', Courier, monospace", label: "Mono" },
];

/* -------------------------------- Rotate -------------------------------- */

function RotateBoard({
  file,
  rotations,
  setRotations,
}: {
  file: File;
  rotations: number[] | null;
  setRotations: (rotations: number[]) => void;
}) {
  const { sizes, error } = usePageSizes(file);
  const current = rotations && rotations.length === sizes.length ? rotations : sizes.map(() => 0);
  const commit = (next: number[]) => {
    if (!sizes.length || next.length !== sizes.length) return;
    setRotations(next);
  };
  const rotateAll = (delta: number) => commit(current.map((r) => (r + delta + 360) % 360));
  const rotateOne = (index: number, delta: number) =>
    commit(current.map((r, i) => (i === index ? (r + delta + 360) % 360 : r)));

  return (
    <OptionsCard title="Click a page to rotate it">
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!sizes.length}
          onClick={() => rotateAll(-90)}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↺ Rotate all left
        </button>
        <button
          type="button"
          disabled={!sizes.length}
          onClick={() => rotateAll(90)}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↻ Rotate all right
        </button>
        <button
          type="button"
          disabled={!sizes.length}
          onClick={() => commit(sizes.map(() => 0))}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset
        </button>
      </div>
      <ThumbGrid>
        {current.map((rotation, index) => (
          <PageThumb
            key={index}
            file={file}
            index={index}
            rotation={rotation}
            label={`Page ${index + 1}${rotation ? ` · ${rotation}°` : ""}`}
            state={rotation ? "selected" : "normal"}
            onClick={() => rotateOne(index, 90)}
            actions={
              <>
                <ThumbAction label="Rotate left" onClick={() => rotateOne(index, -90)}>
                  ↺
                </ThumbAction>
                <ThumbAction label="Rotate right" onClick={() => rotateOne(index, 90)}>
                  ↻
                </ThumbAction>
              </>
            }
          />
        ))}
      </ThumbGrid>
    </OptionsCard>
  );
}

export function RotateTool({ tool }: { tool: ToolDef }) {
  const [rotations, setRotations] = useState<number[] | null>(null);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Rotate PDF"
      onFilesChange={() => setRotations(null)}
      validate={() => (!rotations || rotations.every((r) => r === 0) ? "Rotate at least one page." : null)}
      renderOptions={(files) => <RotateBoard file={files[0]} rotations={rotations} setRotations={setRotations} />}
      run={async (files) => ({ outputs: [await rotatePdf(files[0], rotations ?? [])] })}
    />
  );
}

/* ----------------------------- Page numbers ----------------------------- */

const NUMBER_FORMATS = [
  { id: "{n}", label: "1" },
  { id: "Page {n}", label: "Page 1" },
  { id: "Page {n} of {p}", label: "Page 1 of N" },
  { id: "{n} / {p}", label: "1 / N" },
  { id: "custom", label: "Custom" },
];

export function PageNumbersTool({ tool }: { tool: ToolDef }) {
  const [options, setOptions] = useState<PageNumberOptions>({
    position: "bc",
    facing: false,
    margin: 24,
    firstNumber: 1,
    fromPage: 1,
    toPage: 0,
    format: "{n}",
    fontSize: 11,
    color: "#12141d",
    bold: false,
    fontFamily: FONT_FAMILIES[0].id,
  });
  const [formatChoice, setFormatChoice] = useState("{n}");
  const [custom, setCustom] = useState("- {n} -");
  const set = (patch: Partial<PageNumberOptions>) => setOptions({ ...options, ...patch });

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Add page numbers"
      renderOptions={() => (
        <OptionsCard title="Page number options">
          <Field label="Position">
            <div className="flex flex-wrap items-center gap-4">
              <PositionGrid<Position>
                value={options.position}
                onChange={(position) => set({ position })}
                allowed={["tl", "tc", "tr", "bl", "bc", "br"]}
              />
              <Checkbox
                checked={options.facing}
                onChange={(facing) => set({ facing })}
                label="Facing pages (mirror left/right)"
              />
            </div>
          </Field>
          <Field label="Margin">
            <Segmented
              value={options.margin}
              onChange={(margin) => set({ margin })}
              options={[
                { id: 12, label: "Small" },
                { id: 24, label: "Recommended" },
                { id: 42, label: "Big" },
              ]}
            />
          </Field>
          <Field label="Pages" hint="Leave “to” at 0 to number until the last page.">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted">from</span>
              <input
                type="number"
                min={1}
                value={options.fromPage}
                onChange={(event) => set({ fromPage: Number(event.target.value) || 1 })}
                className={`${inputClass} w-20`}
              />
              <span className="text-xs font-semibold text-ink-muted">to</span>
              <input
                type="number"
                min={0}
                value={options.toPage}
                onChange={(event) => set({ toPage: Number(event.target.value) || 0 })}
                className={`${inputClass} w-20`}
              />
              <span className="ml-2 text-xs font-semibold text-ink-muted">first number</span>
              <input
                type="number"
                value={options.firstNumber}
                onChange={(event) => set({ firstNumber: Number(event.target.value) || 1 })}
                className={`${inputClass} w-20`}
              />
            </div>
          </Field>
          <Field label="Text" hint={formatChoice === "custom" ? "Use {n} for the page number and {p} for the total." : undefined}>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                value={formatChoice}
                onChange={(choice) => {
                  setFormatChoice(choice);
                  set({ format: choice === "custom" ? custom : choice });
                }}
                options={NUMBER_FORMATS}
              />
              {formatChoice === "custom" && (
                <input
                  value={custom}
                  onChange={(event) => {
                    setCustom(event.target.value);
                    set({ format: event.target.value });
                  }}
                  className={`${inputClass} max-w-[200px]`}
                />
              )}
            </div>
          </Field>
          <Field label="Font">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented value={options.fontFamily} onChange={(fontFamily) => set({ fontFamily })} options={FONT_FAMILIES} />
              <input
                type="number"
                min={6}
                max={48}
                value={options.fontSize}
                onChange={(event) => set({ fontSize: Number(event.target.value) || 11 })}
                className={`${inputClass} w-20`}
                aria-label="Font size"
              />
              <input
                type="color"
                value={options.color}
                onChange={(event) => set({ color: event.target.value })}
                className="h-9 w-12 cursor-pointer rounded border border-black/10 bg-white p-1"
                aria-label="Color"
              />
              <Checkbox checked={options.bold} onChange={(bold) => set({ bold })} label="Bold" />
            </div>
          </Field>
        </OptionsCard>
      )}
      run={async (files, progress) => {
        const outputs: OutputFile[] = [];
        for (const [index, file] of files.entries()) {
          progress(`Numbering ${index + 1}/${files.length}`);
          outputs.push(await addPageNumbers(file, options));
        }
        return { outputs };
      }}
    />
  );
}

/* ------------------------------- Watermark ------------------------------- */

export function WatermarkTool({ tool }: { tool: ToolDef }) {
  const [options, setOptions] = useState<Omit<WatermarkOptions, "pages">>({
    kind: "text",
    text: "CONFIDENTIAL",
    fontSize: 48,
    color: "#e5322d",
    bold: true,
    italic: false,
    fontFamily: FONT_FAMILIES[0].id,
    image: null,
    imageScale: 0.35,
    position: "mc",
    mosaic: false,
    opacity: 0.5,
    rotation: 45,
  });
  const [pages, setPages] = useState("");
  const set = (patch: Partial<WatermarkOptions>) => setOptions({ ...options, ...patch });

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Add watermark"
      validate={() =>
        options.kind === "text" && !options.text.trim()
          ? "Enter the watermark text."
          : options.kind === "image" && !options.image
            ? "Choose a watermark image."
            : null
      }
      renderOptions={() => (
        <OptionsCard title="Watermark options">
          <Field label="Type">
            <Segmented
              value={options.kind}
              onChange={(kind) => set({ kind })}
              options={[
                { id: "text", label: "Place text" },
                { id: "image", label: "Place image" },
              ]}
            />
          </Field>
          {options.kind === "text" ? (
            <>
              <Field label="Text">
                <input value={options.text} onChange={(event) => set({ text: event.target.value })} className={inputClass} />
              </Field>
              <Field label="Font">
                <div className="flex flex-wrap items-center gap-3">
                  <Segmented value={options.fontFamily} onChange={(fontFamily) => set({ fontFamily })} options={FONT_FAMILIES} />
                  <input
                    type="number"
                    min={8}
                    max={200}
                    value={options.fontSize}
                    onChange={(event) => set({ fontSize: Number(event.target.value) || 48 })}
                    className={`${inputClass} w-20`}
                    aria-label="Font size"
                  />
                  <input
                    type="color"
                    value={options.color}
                    onChange={(event) => set({ color: event.target.value })}
                    className="h-9 w-12 cursor-pointer rounded border border-black/10 bg-white p-1"
                    aria-label="Color"
                  />
                  <Checkbox checked={options.bold} onChange={(bold) => set({ bold })} label="Bold" />
                  <Checkbox checked={options.italic} onChange={(italic) => set({ italic })} label="Italic" />
                </div>
              </Field>
            </>
          ) : (
            <>
              <Field label="Image">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => set({ image: event.target.files?.[0] ?? null })}
                  className="block w-full text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-mint file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                />
              </Field>
              <Field label="Size">
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={Math.round(options.imageScale * 100)}
                    onChange={(event) => set({ imageScale: Number(event.target.value) / 100 })}
                    className="flex-1 accent-[var(--mint)]"
                  />
                  <span className="w-20 text-xs font-bold text-ink">{Math.round(options.imageScale * 100)}% width</span>
                </div>
              </Field>
            </>
          )}
          <Field label="Position">
            <div className="flex flex-wrap items-center gap-4">
              <PositionGrid<Position> value={options.position} onChange={(position) => set({ position, mosaic: false })} />
              <Checkbox checked={options.mosaic} onChange={(mosaic) => set({ mosaic })} label="Mosaic (tile across the page)" />
            </div>
          </Field>
          <Field label="Transparency">
            <Segmented
              value={options.opacity}
              onChange={(opacity) => set({ opacity })}
              options={[
                { id: 1, label: "No" },
                { id: 0.75, label: "25%" },
                { id: 0.5, label: "50%" },
                { id: 0.25, label: "75%" },
              ]}
            />
          </Field>
          <Field label="Rotation">
            <Segmented
              value={options.rotation}
              onChange={(rotation) => set({ rotation })}
              options={[
                { id: 0, label: "0°" },
                { id: 45, label: "45°" },
                { id: 90, label: "90°" },
                { id: 180, label: "180°" },
                { id: 270, label: "270°" },
              ]}
            />
          </Field>
          <Field label="Pages" hint="Leave empty for all pages. Example: 1-3,5">
            <input value={pages} onChange={(event) => setPages(event.target.value)} placeholder="All pages" className={`${inputClass} max-w-[240px]`} />
          </Field>
        </OptionsCard>
      )}
      run={async (files, progress) => {
        const outputs: OutputFile[] = [];
        for (const file of files) {
          const count = (await getPageSizes(file)).length;
          const pageSet = pages.trim() ? parsePageSet(pages, count) : null;
          outputs.push(await watermarkPdf(file, { ...options, pages: pageSet }, progress));
        }
        return { outputs };
      }}
    />
  );
}

/* --------------------------------- Crop --------------------------------- */

type Rect = { x: number; y: number; w: number; h: number };
type DragState = { mode: "new" | "move" | "resize"; startX: number; startY: number; origin: Rect; corner?: string } | null;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function CropSelector({
  file,
  rect,
  setRect,
  page,
  setPage,
}: {
  file: File;
  rect: Rect;
  setRect: (rect: Rect) => void;
  page: number;
  setPage: (page: number) => void;
}) {
  const { sizes } = usePageSizes(file);
  const preview = usePagePreview(file, page, 520);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState>(null);
  const rectRef = useRef(rect);
  rectRef.current = rect;

  const commit = (next: Rect) => {
    rectRef.current = next;
    setRect(next);
  };

  const point = (event: ReactPointerEvent) => {
    const bounds = boxRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 0, y: 0 };
    return { x: clamp01((event.clientX - bounds.left) / bounds.width), y: clamp01((event.clientY - bounds.top) / bounds.height) };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const p = point(event);
    const target = event.target as HTMLElement;
    const corner = target.dataset.corner;
    boxRef.current?.setPointerCapture(event.pointerId);
    const current = rectRef.current;
    if (corner) drag.current = { mode: "resize", startX: p.x, startY: p.y, origin: current, corner };
    else if (p.x >= current.x && p.x <= current.x + current.w && p.y >= current.y && p.y <= current.y + current.h)
      drag.current = { mode: "move", startX: p.x, startY: p.y, origin: current };
    else {
      drag.current = { mode: "new", startX: p.x, startY: p.y, origin: { x: p.x, y: p.y, w: 0, h: 0 } };
      commit({ x: p.x, y: p.y, w: 0, h: 0 });
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const p = point(event);
    const dx = p.x - state.startX;
    const dy = p.y - state.startY;
    const o = state.origin;
    if (state.mode === "new") {
      commit({ x: Math.min(p.x, state.startX), y: Math.min(p.y, state.startY), w: Math.abs(dx), h: Math.abs(dy) });
    } else if (state.mode === "move") {
      commit({ ...o, x: clamp01(Math.min(1 - o.w, o.x + dx)), y: clamp01(Math.min(1 - o.h, o.y + dy)) });
    } else {
      let { x, y, w, h } = o;
      if (state.corner?.includes("l")) {
        x = Math.min(o.x + o.w - 0.02, o.x + dx);
        w = o.w - (x - o.x);
      }
      if (state.corner?.includes("r")) w = Math.max(0.02, Math.min(1 - o.x, o.w + dx));
      if (state.corner?.includes("t")) {
        y = Math.min(o.y + o.h - 0.02, o.y + dy);
        h = o.h - (y - o.y);
      }
      if (state.corner?.includes("b")) h = Math.max(0.02, Math.min(1 - o.y, o.h + dy));
      commit({ x: clamp01(x), y: clamp01(y), w, h });
    }
  };

  const onPointerUp = () => {
    drag.current = null;
    const current = rectRef.current;
    if (current.w < 0.02 || current.h < 0.02) commit({ x: 0, y: 0, w: 1, h: 1 });
  };

  const size = sizes[page];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
          className="rounded-md bg-black/[0.05] px-2.5 py-1 text-sm font-bold text-ink disabled:opacity-30"
        >
          ←
        </button>
        <span className="text-xs font-bold text-ink-muted">
          Page {page + 1} / {sizes.length || "…"}
        </span>
        <button
          type="button"
          disabled={page >= sizes.length - 1}
          onClick={() => setPage(page + 1)}
          className="rounded-md bg-black/[0.05] px-2.5 py-1 text-sm font-bold text-ink disabled:opacity-30"
        >
          →
        </button>
      </div>
      <div
        ref={boxRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="relative w-full max-w-[520px] touch-none overflow-hidden rounded bg-white shadow-[0_4px_20px_rgba(18,20,29,0.18)] select-none"
        style={{ aspectRatio: size ? `${size.width} / ${size.height}` : "1 / 1.414", cursor: "crosshair" }}
      >
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" draggable={false} className="pointer-events-none h-full w-full" />
        )}
        <div
          className="absolute border-2 border-mint"
          style={{
            left: `${rect.x * 100}%`,
            top: `${rect.y * 100}%`,
            width: `${rect.w * 100}%`,
            height: `${rect.h * 100}%`,
            boxShadow: "0 0 0 9999px rgba(18,20,29,0.45)",
            cursor: "move",
          }}
        >
          {["tl", "tr", "bl", "br"].map((corner) => (
            <span
              key={corner}
              data-corner={corner}
              className="absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-mint"
              style={{
                left: corner.includes("l") ? -8 : undefined,
                right: corner.includes("r") ? -8 : undefined,
                top: corner.includes("t") ? -8 : undefined,
                bottom: corner.includes("b") ? -8 : undefined,
                cursor: corner === "tl" || corner === "br" ? "nwse-resize" : "nesw-resize",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CropTool({ tool }: { tool: ToolDef }) {
  const [rect, setRect] = useState<Rect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [page, setPage] = useState(0);
  const [scope, setScope] = useState<"all" | "current">("all");

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Crop PDF"
      onFilesChange={() => setPage(0)}
      renderOptions={(files) => (
        <OptionsCard title="Drag on the page to select the area to keep">
          <CropSelector file={files[0]} rect={rect} setRect={setRect} page={page} setPage={setPage} />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Segmented
              value={scope}
              onChange={setScope}
              options={[
                { id: "all", label: "All pages" },
                { id: "current", label: "Current page only" },
              ]}
            />
            <button
              type="button"
              onClick={() => setRect({ x: 0, y: 0, w: 1, h: 1 })}
              className="text-xs font-bold text-ink-muted hover:underline"
            >
              Reset selection
            </button>
          </div>
        </OptionsCard>
      )}
      run={async (files) => {
        const count = (await getPageSizes(files[0])).length;
        const pages = scope === "all" ? new Set(Array.from({ length: count }, (_, i) => i)) : new Set([page]);
        return {
          outputs: [
            await cropPdf(
              files[0],
              { left: rect.x, top: rect.y, right: 1 - rect.x - rect.w, bottom: 1 - rect.y - rect.h },
              pages,
            ),
          ],
        };
      }}
    />
  );
}
