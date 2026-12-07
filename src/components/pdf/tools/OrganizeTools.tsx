"use client";

import { useEffect, useRef, useState } from "react";
import {
  imagesToPdf,
  keepPages,
  mergePdfs,
  organizePdf,
  splitPdf,
  type ImagePdfOptions,
  type PagePlan,
} from "@/lib/pdf/organize";
import type { ToolDef } from "@/lib/pdf/tools";
import { canvasToBlob, loadImage, parsePageSet } from "@/lib/pdf/utils";
import { getPageSizes } from "@/lib/pdf/viewerCache";
import { usePageSizes } from "../hooks";
import { PageThumb, ThumbAction, ThumbGrid } from "../PageThumb";
import { SimpleTool } from "../ToolShell";
import { Checkbox, Field, inputClass, OptionsCard, Segmented } from "../ui";

/* -------------------------------- Merge -------------------------------- */

export function MergeTool({ tool }: { tool: ToolDef }) {
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Merge PDF"
      minFiles={2}
      sortable
      run={async (files, progress) => ({ outputs: [await mergePdfs(files, progress)] })}
    />
  );
}

/* -------------------------------- Split -------------------------------- */

type Range = { from: number; to: number };

export function SplitTool({ tool }: { tool: ToolDef }) {
  const [mode, setMode] = useState<"ranges" | "fixed" | "all">("ranges");
  const [ranges, setRanges] = useState<Range[]>([{ from: 1, to: 1 }]);
  const [mergeAll, setMergeAll] = useState(false);
  const [every, setEvery] = useState(1);

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Split PDF"
      onFilesChange={() => setRanges([{ from: 1, to: 1 }])}
      renderOptions={(files) => (
        <SplitOptions
          file={files[0]}
          mode={mode}
          setMode={setMode}
          ranges={ranges}
          setRanges={setRanges}
          mergeAll={mergeAll}
          setMergeAll={setMergeAll}
          every={every}
          setEvery={setEvery}
        />
      )}
      run={async (files, progress) => {
        const count = (await getPageSizes(files[0])).length;
        const clamp = (n: number) => Math.min(count, Math.max(1, Math.round(n) || 1));
        const groups = ranges.map((range) => {
          const from = clamp(range.from);
          const to = Math.max(from, clamp(range.to));
          return Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i);
        });
        const outputs = await splitPdf(
          files[0],
          mode === "ranges"
            ? { mode, groups, mergeAll }
              : mode === "fixed"
                ? { mode, every: Math.max(1, Math.round(every) || 1) }
              : { mode },
          progress,
        );
        return { outputs };
      }}
    />
  );
}

function SplitOptions({
  file,
  mode,
  setMode,
  ranges,
  setRanges,
  mergeAll,
  setMergeAll,
  every,
  setEvery,
}: {
  file: File;
  mode: "ranges" | "fixed" | "all";
  setMode: (mode: "ranges" | "fixed" | "all") => void;
  ranges: Range[];
  setRanges: (ranges: Range[]) => void;
  mergeAll: boolean;
  setMergeAll: (value: boolean) => void;
  every: number;
  setEvery: (value: number) => void;
}) {
  const { sizes, error } = usePageSizes(file);
  const count = sizes.length;

  return (
    <OptionsCard title="Split options">
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <Field label="Split mode">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { id: "ranges", label: "Custom ranges" },
            { id: "fixed", label: "Fixed ranges" },
            { id: "all", label: "Extract all pages" },
          ]}
        />
      </Field>
      {count > 0 && (
        <p className="text-xs font-semibold text-ink-muted">
          This document has <span className="text-ink">{count}</span> page{count > 1 ? "s" : ""}.
        </p>
      )}

      {mode === "ranges" && (
        <>
          {ranges.map((range, index) => (
            <Field key={index} label={`Range ${index + 1}`}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-ink-muted">from page</span>
                <input
                  type="number"
                  min={1}
                  max={count || undefined}
                  value={range.from}
                  onChange={(event) =>
                    setRanges(ranges.map((r, i) => (i === index ? { ...r, from: Number(event.target.value) } : r)))
                  }
                  className={`${inputClass} w-20`}
                />
                <span className="text-xs font-semibold text-ink-muted">to</span>
                <input
                  type="number"
                  min={1}
                  max={count || undefined}
                  value={range.to}
                  onChange={(event) =>
                    setRanges(ranges.map((r, i) => (i === index ? { ...r, to: Number(event.target.value) } : r)))
                  }
                  className={`${inputClass} w-20`}
                />
                {ranges.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRanges(ranges.filter((_, i) => i !== index))}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </Field>
          ))}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                const last = ranges[ranges.length - 1];
                const start = Math.min(count || last.to + 1, last.to + 1);
                setRanges([...ranges, { from: start, to: start }]);
              }}
              className="rounded-md bg-mint-soft px-3 py-1.5 text-xs font-bold text-mint-dark transition hover:bg-mint hover:text-white"
            >
              + Add range
            </button>
            <Checkbox checked={mergeAll} onChange={setMergeAll} label="Merge all ranges into one PDF" />
          </div>
        </>
      )}

      {mode === "fixed" && (
        <Field label="Split every" hint={count ? `Creates ${Math.ceil(count / Math.max(1, every))} PDF files.` : undefined}>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={count || undefined}
              value={every}
              onChange={(event) => setEvery(Math.max(1, Math.round(Number(event.target.value)) || 1))}
              className={`${inputClass} w-24`}
            />
            <span className="text-xs font-semibold text-ink-muted">pages</span>
          </div>
        </Field>
      )}

      {mode === "all" && (
        <p className="text-sm text-ink-muted">
          Every page will become its own PDF{count ? ` — ${count} files in total` : ""}.
        </p>
      )}
    </OptionsCard>
  );
}

/* ----------------------- Remove pages / Extract pages ----------------------- */

function formatSet(set: Set<number>): string {
  const sorted = [...set].sort((a, b) => a - b).map((n) => n + 1);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? `${sorted[i]}` : `${sorted[i]}-${sorted[j]}`);
    i = j;
  }
  return parts.join(",");
}

function PageSelector({
  file,
  selected,
  setSelected,
  mode,
}: {
  file: File;
  selected: Set<number>;
  setSelected: (next: Set<number>) => void;
  mode: "remove" | "extract";
}) {
  const { sizes, error } = usePageSizes(file);
  const [text, setText] = useState("");
  const [textError, setTextError] = useState<string | null>(null);
  const shown = text || formatSet(selected);

  const toggle = (index: number) => {
    const next = new Set(selected);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelected(next);
    setText("");
  };

  useEffect(() => {
    if (!text.trim() || !sizes.length) return;
    try {
      setSelected(parsePageSet(text, sizes.length));
      setTextError(null);
    } catch (err) {
      setTextError(err instanceof Error ? err.message : "Invalid range");
    }
  }, [text, sizes.length]);

  return (
    <OptionsCard title={mode === "remove" ? "Click the pages to remove" : "Click the pages to extract"}>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <Field label={mode === "remove" ? "Pages to remove" : "Pages to extract"} hint={textError ?? "Example: 1,3-5,8"}>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={shown}
            placeholder="e.g. 1,3-5"
            onChange={(event) => {
              const value = event.target.value;
              setText(value);
              if (!value.trim()) {
                setSelected(new Set());
                setTextError(null);
                return;
              }
              if (!sizes.length) {
                setTextError(null);
                return;
              }
              try {
                setSelected(parsePageSet(value, sizes.length));
                setTextError(null);
              } catch (err) {
                setTextError(err instanceof Error ? err.message : "Invalid range");
              }
            }}
            onBlur={() => {
              if (!textError) setText("");
            }}
            className={`${inputClass} max-w-[240px]`}
          />
          <button
            type="button"
            disabled={!sizes.length}
            onClick={() => setSelected(new Set(sizes.map((_, i) => i)))}
            className="text-xs font-bold text-mint-dark hover:underline disabled:opacity-40"
          >
            Select all
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="text-xs font-bold text-ink-muted hover:underline">
            Clear
          </button>
        </div>
      </Field>
      <ThumbGrid>
        {sizes.map((_, index) => (
          <PageThumb
            key={index}
            file={file}
            index={index}
            label={`Page ${index + 1}`}
            state={selected.has(index) ? (mode === "remove" ? "removed" : "selected") : "normal"}
            onClick={() => toggle(index)}
          />
        ))}
      </ThumbGrid>
    </OptionsCard>
  );
}

export function RemovePagesTool({ tool }: { tool: ToolDef }) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Remove pages"
      onFilesChange={() => setSelected(new Set())}
      validate={() => (selected.size === 0 ? "Select at least one page to remove." : null)}
      renderOptions={(files) => (
        <PageSelector file={files[0]} selected={selected} setSelected={setSelected} mode="remove" />
      )}
      run={async (files) => {
        const count = (await getPageSizes(files[0])).length;
        const keep = Array.from({ length: count }, (_, i) => i).filter((i) => !selected.has(i));
        if (keep.length === 0) throw new Error("You can't remove every page.");
        return { outputs: [await keepPages(files[0], keep, "removed-pages")] };
      }}
    />
  );
}

export function ExtractPagesTool({ tool }: { tool: ToolDef }) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [separate, setSeparate] = useState(false);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Extract pages"
      onFilesChange={() => setSelected(new Set())}
      validate={() => (selected.size === 0 ? "Select at least one page to extract." : null)}
      renderOptions={(files) => (
        <>
          <PageSelector file={files[0]} selected={selected} setSelected={setSelected} mode="extract" />
          <OptionsCard>
            <Checkbox checked={separate} onChange={setSeparate} label="Save each selected page as a separate PDF" />
          </OptionsCard>
        </>
      )}
      run={async (files, progress) => {
        const pages = [...selected].sort((a, b) => a - b);
        if (separate) {
          return { outputs: await splitPdf(files[0], { mode: "ranges", groups: pages.map((p) => [p]), mergeAll: false }, progress) };
        }
        return { outputs: [await keepPages(files[0], pages, "extracted")] };
      }}
    />
  );
}

/* ------------------------------- Organize ------------------------------- */

type PlanItem = PagePlan & { id: string };

function identityPlan(count: number): PlanItem[] {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i}`, source: i, rotation: 0 }));
}

function OrganizeBoard({
  file,
  plan,
  setPlan,
}: {
  file: File;
  plan: PlanItem[] | null;
  setPlan: (plan: PlanItem[]) => void;
}) {
  const { sizes, error } = usePageSizes(file);
  const ready = sizes.length > 0;
  const items = plan ?? identityPlan(sizes.length);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const blankCounter = useRef(0);

  const update = (next: PlanItem[]) => {
    if (!ready) return;
    setPlan(next);
  };
  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update(next);
  };

  return (
    <OptionsCard title="Drag pages to reorder">
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!ready}
          onClick={() => update([...items].reverse())}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reverse order
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => update(identityPlan(sizes.length))}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => update([...items, { id: `b${blankCounter.current++}`, source: "blank", rotation: 0 }])}
          className="rounded-md bg-black/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-mint-soft hover:text-mint-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          + Blank page
        </button>
      </div>
      <ThumbGrid>
        {items.map((item, index) => (
          <PageThumb
            key={item.id}
            file={file}
            index={item.source === "blank" ? null : item.source}
            rotation={item.rotation}
            label={item.source === "blank" ? `${index + 1} · blank` : `${index + 1} · p${item.source + 1}`}
            dragProps={{
              draggable: true,
              onDragStart: () => setDragIndex(index),
              onDragOver: (event) => event.preventDefault(),
              onDrop: (event) => {
                event.preventDefault();
                if (dragIndex !== null) move(dragIndex, index);
                setDragIndex(null);
              },
              onDragEnd: () => setDragIndex(null),
              className: `cursor-grab active:cursor-grabbing ${dragIndex === index ? "opacity-40" : ""}`,
            }}
            actions={
              <>
                <ThumbAction label="Move left" onClick={() => move(index, Math.max(0, index - 1))}>
                  ←
                </ThumbAction>
                <ThumbAction
                  label="Rotate"
                  onClick={() =>
                    update(items.map((p, i) => (i === index ? { ...p, rotation: (p.rotation + 90) % 360 } : p)))
                  }
                >
                  ↻
                </ThumbAction>
                <ThumbAction
                  label="Insert blank page after"
                  onClick={() => {
                    const next = [...items];
                    next.splice(index + 1, 0, { id: `b${blankCounter.current++}`, source: "blank", rotation: 0 });
                    update(next);
                  }}
                >
                  ＋
                </ThumbAction>
                <ThumbAction label="Delete" onClick={() => update(items.filter((_, i) => i !== index))}>
                  ✕
                </ThumbAction>
                <ThumbAction label="Move right" onClick={() => move(index, Math.min(items.length - 1, index + 1))}>
                  →
                </ThumbAction>
              </>
            }
          />
        ))}
      </ThumbGrid>
    </OptionsCard>
  );
}

export function OrganizeTool({ tool }: { tool: ToolDef }) {
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Organize PDF"
      onFilesChange={() => setPlan(null)}
      validate={() => (plan && plan.length === 0 ? "Keep at least one page." : null)}
      renderOptions={(files) => <OrganizeBoard file={files[0]} plan={plan} setPlan={setPlan} />}
      run={async (files) => {
        const effective = plan ?? identityPlan((await getPageSizes(files[0])).length);
        return { outputs: [await organizePdf(files[0], effective)] };
      }}
    />
  );
}

/* ------------------------------- Images → PDF ------------------------------- */

function ImagePdfOptionsCard({
  options,
  setOptions,
  showMerge,
}: {
  options: ImagePdfOptions;
  setOptions: (options: ImagePdfOptions) => void;
  showMerge: boolean;
}) {
  return (
    <OptionsCard title="Page setup">
      <Field label="Page size">
        <Segmented
          value={options.pageSize}
          onChange={(pageSize) => setOptions({ ...options, pageSize })}
          options={[
            { id: "a4", label: "A4" },
            { id: "letter", label: "US Letter" },
            { id: "fit", label: "Same as image" },
          ]}
        />
      </Field>
      {options.pageSize !== "fit" && (
        <Field label="Orientation">
          <Segmented
            value={options.orientation}
            onChange={(orientation) => setOptions({ ...options, orientation })}
            options={[
              { id: "auto", label: "Auto" },
              { id: "portrait", label: "Portrait" },
              { id: "landscape", label: "Landscape" },
            ]}
          />
        </Field>
      )}
      <Field label="Margin">
        <Segmented
          value={options.margin}
          onChange={(margin) => setOptions({ ...options, margin })}
          options={[
            { id: 0, label: "No margin" },
            { id: 18, label: "Small" },
            { id: 40, label: "Big" },
          ]}
        />
      </Field>
      {showMerge && (
        <Checkbox
          checked={options.merge}
          onChange={(merge) => setOptions({ ...options, merge })}
          label="Merge all images into one PDF file"
        />
      )}
    </OptionsCard>
  );
}

export function JpgToPdfTool({ tool }: { tool: ToolDef }) {
  const [options, setOptions] = useState<ImagePdfOptions>({
    pageSize: "a4",
    orientation: "auto",
    margin: 0,
    merge: true,
  });
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PDF"
      sortable
      renderOptions={(files) => (
        <ImagePdfOptionsCard options={options} setOptions={setOptions} showMerge={files.length > 1} />
      )}
      run={async (files, progress) => ({
        outputs: await imagesToPdf(
          files,
          files.map((file) => file.name),
          options,
          progress,
          files.length === 1 ? `${files[0].name.replace(/\.[^.]+$/, "")}.pdf` : "images.pdf",
        ),
      })}
    />
  );
}

/* --------------------------------- Scan --------------------------------- */

type ScanFilter = "color" | "gray" | "document";

async function applyScanFilter(file: File, filter: ScanFilter): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const maxDim = 2400;
    const scale = Math.min(1, maxDim / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas is not supported in this browser.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    if (filter !== "color") {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = pixels.data;
      const histogram = new Uint32Array(256);
      for (let i = 0; i < data.length; i += 4) {
        const l = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        data[i] = l;
        histogram[l]++;
      }
      let lo = 0;
      let hi = 255;
      if (filter === "document") {
        const total = data.length / 4;
        let acc = 0;
        for (let v = 0; v < 256; v++) {
          acc += histogram[v];
          if (acc > total * 0.04) {
            lo = v;
            break;
          }
        }
        acc = 0;
        for (let v = 255; v >= 0; v--) {
          acc += histogram[v];
          if (acc > total * 0.35) {
            hi = v;
            break;
          }
        }
        if (hi - lo < 20) hi = Math.min(255, lo + 20);
      }
      for (let i = 0; i < data.length; i += 4) {
        let v = data[i];
        if (filter === "document") {
          v = Math.max(0, Math.min(255, ((v - lo) / (hi - lo)) * 255));
          v = 255 * Math.pow(v / 255, 1.4);
        }
        data[i] = data[i + 1] = data[i + 2] = v;
      }
      ctx.putImageData(pixels, 0, 0);
    }
    return canvasToBlob(canvas, "image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function CameraCapture({ onCapture }: { onCapture: (files: File[]) => void }) {
  const [open, setOpen] = useState(false);
  const [shots, setShots] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      })
      .catch(() => !cancelled && setError("Camera is not available. Allow camera access or pick photos instead."));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [open]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.92);
    setShots((prev) => [...prev, new File([blob], `scan-${prev.length + 1}.jpg`, { type: "image/jpeg" })]);
  };

  const close = (commit: boolean) => {
    if (commit && shots.length) onCapture(shots);
    setShots([]);
    setError(null);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-white/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25"
      >
        ◉ Use camera
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-dark p-4 shadow-2xl">
            {error ? (
              <p className="rounded-md bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>
            ) : (
              <video ref={videoRef} playsInline muted className="max-h-[60vh] w-full rounded-lg bg-black object-contain" />
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white/75">
                {shots.length} page{shots.length === 1 ? "" : "s"} captured
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="rounded-md bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  Cancel
                </button>
                {!error && (
                  <button type="button" onClick={() => void capture()} className="btn-mint px-4 py-2 text-sm">
                    Capture page
                  </button>
                )}
                <button
                  type="button"
                  disabled={shots.length === 0}
                  onClick={() => close(true)}
                  className="rounded-md bg-white px-4 py-2 text-sm font-bold text-ink disabled:opacity-40"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ScanTool({ tool }: { tool: ToolDef }) {
  const [filter, setFilter] = useState<ScanFilter>("document");
  const [options, setOptions] = useState<ImagePdfOptions>({
    pageSize: "a4",
    orientation: "auto",
    margin: 0,
    merge: true,
  });
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Create PDF"
      sortable
      capture="environment"
      dropTitle="Take photos of your documents"
      extraInput={(add) => <CameraCapture onCapture={add} />}
      renderOptions={() => (
        <>
          <OptionsCard title="Scan enhancement">
            <Field label="Filter">
              <Segmented
                value={filter}
                onChange={setFilter}
                options={[
                  { id: "document", label: "Document (B&W)" },
                  { id: "gray", label: "Grayscale" },
                  { id: "color", label: "Original color" },
                ]}
              />
            </Field>
          </OptionsCard>
          <ImagePdfOptionsCard options={{ ...options, merge: true }} setOptions={setOptions} showMerge={false} />
        </>
      )}
      run={async (files, progress) => {
        const processed: Blob[] = [];
        for (const [index, file] of files.entries()) {
          progress(`Enhancing scan ${index + 1}/${files.length}`);
          processed.push(await applyScanFilter(file, filter));
        }
        return {
          outputs: await imagesToPdf(processed, files.map((f) => f.name), { ...options, merge: true }, progress, "scan.pdf"),
        };
      }}
    />
  );
}
