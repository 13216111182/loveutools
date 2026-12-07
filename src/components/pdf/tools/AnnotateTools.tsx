"use client";

import { useEffect, useRef, useState } from "react";
import { describeError } from "../hooks";
import { applyOverlays, redactPdf, type Overlay } from "@/lib/pdf/edit";
import { findTextBoxes } from "@/lib/pdf/search";
import type { ToolDef } from "@/lib/pdf/tools";
import OverlayEditor, { type PendingImage } from "../OverlayEditor";
import { SimpleTool } from "../ToolShell";
import { Checkbox, inputClass, OptionsCard, Segmented } from "../ui";

/* --------------------------------- Edit --------------------------------- */

export function EditTool({ tool }: { tool: ToolDef }) {
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Save edited PDF"
      onFilesChange={() => setOverlays([])}
      validate={() => (overlays.length === 0 ? "Add something to the page first." : null)}
      renderOptions={(files) => (
        <OptionsCard title="Pick a tool, then click or drag on the page">
          <OverlayEditor
            file={files[0]}
            overlays={overlays}
            setOverlays={setOverlays}
            tools={["select", "text", "image", "rect", "ellipse", "draw", "highlight", "whiteout"]}
            initialTool="text"
          />
        </OptionsCard>
      )}
      run={async (files) => ({ outputs: [await applyOverlays(files[0], overlays, "edited")] })}
    />
  );
}

/* --------------------------------- Sign --------------------------------- */

const INK_COLORS = ["#12141d", "#e5322d", "#d11f1f"];
const SIGNATURE_FONTS = [
  "'Segoe Script', 'Brush Script MT', 'Snell Roundhand', cursive",
  "'Lucida Handwriting', 'Apple Chancery', cursive",
  "'Comic Sans MS', 'Chalkboard SE', cursive",
  "Georgia, 'Times New Roman', serif",
];

/** Crops transparent margins so the placed signature hugs its ink. */
function trimCanvas(source: HTMLCanvasElement): HTMLCanvasElement | null {
  const ctx = source.getContext("2d");
  if (!ctx) return null;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return null;
  const pad = 6;
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  right = Math.min(width - 1, right + pad);
  bottom = Math.min(height - 1, bottom + pad);
  const out = document.createElement("canvas");
  out.width = right - left + 1;
  out.height = bottom - top + 1;
  out.getContext("2d")?.drawImage(source, left, top, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

function DrawPad({ color, onChange }: { color: string; onChange: (canvas: HTMLCanvasElement | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      if (canvas.dataset.sized === "1") return;
      const width = Math.round(canvas.clientWidth * 2);
      const height = Math.round(canvas.clientHeight * 2);
      if (width < 2 || height < 2) return;
      canvas.width = width;
      canvas.height = height;
      canvas.dataset.sized = "1";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const pos = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 2, y: (event.clientY - rect.top) * 2 };
  };

  return (
    <div className="space-y-2">
      <canvas
        ref={canvasRef}
        className="h-40 w-full touch-none rounded-md border border-dashed border-black/20 bg-white"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drawing.current = true;
          last.current = pos(event);
        }}
        onPointerMove={(event) => {
          if (!drawing.current || !last.current) return;
          const ctx = event.currentTarget.getContext("2d");
          if (!ctx) return;
          const p = pos(event);
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
        }}
        onPointerUp={(event) => {
          drawing.current = false;
          last.current = null;
          onChange(trimCanvas(event.currentTarget));
        }}
      />
      <button
        type="button"
        onClick={() => {
          const canvas = canvasRef.current;
          canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
          onChange(null);
        }}
        className="text-xs font-bold text-ink-muted hover:underline"
      >
        Clear
      </button>
    </div>
  );
}

function SignatureMaker({ onPlace }: { onPlace: (image: PendingImage) => void }) {
  const [mode, setMode] = useState<"draw" | "type" | "upload">("draw");
  const [color, setColor] = useState(INK_COLORS[0]);
  const [name, setName] = useState("");
  const [font, setFont] = useState(SIGNATURE_FONTS[0]);
  const [drawn, setDrawn] = useState<HTMLCanvasElement | null>(null);
  const [uploaded, setUploaded] = useState<PendingImage | null>(null);
  const [kind, setKind] = useState<"signature" | "initials">("signature");

  const typedCanvas = () => {
    if (!name.trim()) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.font = `150px ${font}`;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(name, 20, 150, 1160);
    return trimCanvas(canvas);
  };

  const place = () => {
    const widthRatio = kind === "initials" ? 0.12 : 0.28;
    if (mode === "upload") {
      if (uploaded) onPlace({ ...uploaded, widthRatio });
      return;
    }
    const canvas = mode === "draw" ? (drawn ? trimCanvas(drawn) : null) : typedCanvas();
    if (!canvas) return;
    onPlace({ dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height, widthRatio });
  };

  const ready = mode === "draw" ? Boolean(drawn) : mode === "type" ? Boolean(name.trim()) : Boolean(uploaded);

  return (
    <OptionsCard title="Create your signature">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { id: "draw", label: "Draw" },
            { id: "type", label: "Type" },
            { id: "upload", label: "Upload" },
          ]}
        />
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { id: "signature", label: "Signature" },
            { id: "initials", label: "Initials" },
          ]}
        />
        {mode !== "upload" && (
          <div className="flex items-center gap-1.5">
            {INK_COLORS.map((ink) => (
              <button
                key={ink}
                type="button"
                aria-label={`Ink ${ink}`}
                onClick={() => setColor(ink)}
                className={`h-6 w-6 rounded-full transition ${color === ink ? "ring-2 ring-mint ring-offset-2" : ""}`}
                style={{ background: ink }}
              />
            ))}
          </div>
        )}
      </div>

      {mode === "draw" && <DrawPad color={color} onChange={setDrawn} />}

      {mode === "type" && (
        <div className="space-y-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={kind === "initials" ? "Your initials" : "Your full name"}
            className={inputClass}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {SIGNATURE_FONTS.map((family) => (
              <button
                key={family}
                type="button"
                onClick={() => setFont(family)}
                className={`truncate rounded-md border-2 bg-white px-3 py-2 text-left text-2xl transition ${
                  font === family ? "border-mint" : "border-black/[0.07] hover:border-mint/40"
                }`}
                style={{ fontFamily: family, color }}
              >
                {name || "Your name"}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "upload" && (
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (event) => {
            const picked = event.target.files?.[0];
            if (!picked) return;
            const url = URL.createObjectURL(picked);
            const image = new Image();
            image.src = url;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            canvas.getContext("2d")?.drawImage(image, 0, 0);
            URL.revokeObjectURL(url);
            setUploaded({ dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height, widthRatio: 0.28 });
          }}
          className="block w-full text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-mint file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
        />
      )}

      <button
        type="button"
        disabled={!ready}
        onClick={place}
        className="btn-mint px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
      >
        Place {kind} on the page
      </button>
    </OptionsCard>
  );
}

export function SignTool({ tool }: { tool: ToolDef }) {
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [pending, setPending] = useState<PendingImage | null>(null);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Sign PDF"
      onFilesChange={() => setOverlays([])}
      validate={() => (overlays.length === 0 ? "Place your signature on the document." : null)}
      renderOptions={(files) => (
        <>
          <SignatureMaker onPlace={setPending} />
          <OptionsCard title="Place it on the document">
            <OverlayEditor
              file={files[0]}
              overlays={overlays}
              setOverlays={setOverlays}
              tools={["select", "text", "date"]}
              pendingImage={pending}
              onPendingConsumed={() => setPending(null)}
            />
          </OptionsCard>
        </>
      )}
      run={async (files) => ({ outputs: [await applyOverlays(files[0], overlays, "signed")] })}
    />
  );
}

/* -------------------------------- Redact -------------------------------- */

function RedactSearch({ file, onFound }: { file: File; onFound: (boxes: Overlay[]) => void }) {
  const [query, setQuery] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const search = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const boxes = await findTextBoxes(file, query, caseSensitive);
      setMessage(boxes.length ? `Marked ${boxes.length} match${boxes.length > 1 ? "es" : ""}.` : "No matches found.");
      if (boxes.length) onFound(boxes);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && void search()}
        placeholder="Find text to redact (name, email, ID…)"
        className={`${inputClass} max-w-[320px] flex-1`}
      />
      <button
        type="button"
        disabled={!query.trim() || busy}
        onClick={() => void search()}
        className="rounded-md bg-dark px-3 py-2 text-xs font-bold text-white transition hover:bg-dark-2 disabled:opacity-40"
      >
        {busy ? "Searching…" : "Mark all"}
      </button>
      <Checkbox checked={caseSensitive} onChange={setCaseSensitive} label="Match case" />
      {message && <span className="text-xs font-semibold text-ink-muted">{message}</span>}
    </div>
  );
}

export function RedactTool({ tool }: { tool: ToolDef }) {
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [color, setColor] = useState("#000000");
  const [stripMetadata, setStripMetadata] = useState(true);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Redact PDF"
      onFilesChange={() => setOverlays([])}
      validate={() => (overlays.length === 0 ? "Mark at least one area to redact." : null)}
      renderOptions={(files) => (
        <>
          <OptionsCard title="Search & mark">
            <RedactSearch
              file={files[0]}
              onFound={(boxes) =>
                setOverlays((current) => [...current, ...boxes.map((box) => ({ ...box, fill: color }))])
              }
            />
          </OptionsCard>
          <OptionsCard title="Or drag over the areas to hide">
            <OverlayEditor
              file={files[0]}
              overlays={overlays}
              setOverlays={setOverlays}
              tools={["redact", "select"]}
              initialTool="redact"
              redactColor={color}
              toolbarExtra={
                <div className="ml-auto flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-muted">
                    Box color
                    <input
                      type="color"
                      value={color}
                      onChange={(event) => {
                        setColor(event.target.value);
                        setOverlays((current) => current.map((item) => ({ ...item, fill: event.target.value })));
                      }}
                      className="h-7 w-9 cursor-pointer rounded border border-black/10 bg-white p-0.5"
                    />
                  </label>
                  {overlays.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setOverlays([])}
                      className="text-[12px] font-bold text-red-600 hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              }
            />
          </OptionsCard>
          <OptionsCard>
            <Checkbox checked={stripMetadata} onChange={setStripMetadata} label="Also remove document metadata (author, title…)" />
            <p className="text-[11px] leading-snug text-ink-muted">
              Pages with redactions are flattened, so the hidden text and images are permanently removed — not just covered.
            </p>
          </OptionsCard>
        </>
      )}
      run={async (files, progress) => ({
        outputs: [await redactPdf(files[0], overlays, { color, dpi: 200, stripMetadata }, progress)],
      })}
    />
  );
}
