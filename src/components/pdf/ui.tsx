"use client";

import Image from "next/image";
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  downloadBlob,
  formatBytes,
  zipOutputs,
  type OutputFile,
} from "@/lib/pdf/utils";
import { usePagePreview } from "./hooks";

/* ------------------------------ Dropzone ------------------------------ */

export function Dropzone({
  accept,
  multiple,
  title,
  hint,
  buttonLabel,
  onFiles,
  compact = false,
  capture,
}: {
  accept: string;
  multiple: boolean;
  title: string;
  hint: string;
  buttonLabel: string;
  onFiles: (files: File[]) => void;
  compact?: boolean;
  capture?: "environment" | "user";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const acceptDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  const onDragEnter = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (!dragging) setDragging(true);
  };

  const onDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={acceptDrop}
        className={`inline-flex items-center gap-2 rounded-md border border-dashed border-white/40 px-3 py-2 text-xs font-bold text-white/85 transition hover:border-white/70 hover:bg-white/10 ${
          dragging ? "dropzone-active" : ""
        }`}
      >
        <span className="text-base leading-none">＋</span>
        {buttonLabel}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          capture={capture}
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) onFiles(Array.from(event.target.files));
            event.target.value = "";
          }}
        />
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={acceptDrop}
      onClick={() => inputRef.current?.click()}
      className={`group relative flex min-h-[170px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/45 bg-[linear-gradient(180deg,rgba(255,255,255,0.09),rgba(0,0,0,0.3))] px-5 py-6 text-center transition sm:min-h-[200px] sm:px-8 ${
        dragging ? "dropzone-active" : "hover:border-white/70 hover:bg-black/30"
      }`}
    >
      <div
        className="pointer-events-none absolute bottom-0 left-2 z-10 hidden w-[110px] select-none sm:block lg:w-[124px]"
        aria-hidden
      >
        <Image
          src="/mascot-rascal.png"
          alt=""
          width={420}
          height={574}
          unoptimized
          className="h-auto w-full object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.38)]"
        />
      </div>
      <Image
        src="/icon-upload-box.png"
        alt=""
        width={64}
        height={64}
        unoptimized
        className="relative z-[1] mb-2.5 h-11 w-11 object-contain drop-shadow-md transition duration-200 group-hover:scale-105 sm:h-12 sm:w-12"
      />
      <p className="brand relative z-[1] text-lg font-extrabold text-white sm:text-xl">{title}</p>
      <p className="relative z-[1] mt-1.5 max-w-md text-xs leading-relaxed text-white/75 sm:text-sm">{hint}</p>
      <span className="relative z-[1] mt-4 rounded-2xl bg-mint px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_28px_rgba(229,50,45,0.28)] transition duration-200 group-hover:bg-mint-dark">
        {buttonLabel}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        capture={capture}
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) onFiles(Array.from(event.target.files));
          event.target.value = "";
        }}
      />
    </div>
  );
}

/* ------------------------------ File list ------------------------------ */

function FileThumb({ file }: { file: File }) {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const preview = usePagePreview(isPdf ? file : null, 0, 48);
  const [imageUrl] = useState(() => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null));
  const src = isPdf ? preview : imageUrl;
  const ext = file.name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "FILE";

  return (
    <div className="flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-white ring-1 ring-white/25">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-contain" />
      ) : (
        <span className="text-[9px] font-extrabold text-ink-muted">{ext}</span>
      )}
    </div>
  );
}

export function FileList({
  files,
  onChange,
  sortable = false,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  sortable?: boolean;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length || from === to) return;
    const next = [...files];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <ul className="max-h-72 space-y-2 overflow-auto pr-1">
      {files.map((file, index) => (
        <li
          key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
          draggable={sortable}
          onDragStart={() => setDragIndex(index)}
          onDragOver={(event) => {
            if (!sortable || dragIndex === null) return;
            event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (dragIndex !== null) move(dragIndex, index);
            setDragIndex(null);
          }}
          onDragEnd={() => setDragIndex(null)}
          className={`flex items-center gap-3 rounded-md border border-white/10 bg-white/10 px-3 py-2 backdrop-blur-sm ${
            sortable ? "cursor-grab active:cursor-grabbing" : ""
          } ${dragIndex === index ? "opacity-50" : ""}`}
        >
          {sortable && (
            <span className="w-5 shrink-0 text-center text-xs font-extrabold text-mint-bright">{index + 1}</span>
          )}
          <FileThumb file={file} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{file.name}</p>
            <p className="text-xs text-white/60">{formatBytes(file.size)}</p>
          </div>
          {sortable && files.length > 1 && (
            <div className="flex shrink-0 gap-1">
              <IconButton label="Move up" onClick={() => move(index, index - 1)} disabled={index === 0}>
                ↑
              </IconButton>
              <IconButton
                label="Move down"
                onClick={() => move(index, index + 1)}
                disabled={index === files.length - 1}
              >
                ↓
              </IconButton>
            </div>
          )}
          <IconButton label="Remove" onClick={() => onChange(files.filter((_, i) => i !== index))}>
            ✕
          </IconButton>
        </li>
      ))}
    </ul>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  children,
  tone = "dark",
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-30 ${
        tone === "dark"
          ? "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
          : "bg-black/[0.05] text-ink-muted hover:bg-mint-soft hover:text-mint-dark"
      }`}
    >
      {children}
    </button>
  );
}

/* ------------------------------ Options ------------------------------ */

export function OptionsCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="custom-panel rounded-md border border-white/14 p-4 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:p-5">
      {title && <p className="mb-3 text-[11px] font-extrabold tracking-[0.16em] text-mint-dark uppercase">{title}</p>}
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center sm:gap-4">
      <span className="text-[12px] font-bold text-ink-muted">{label}</span>
      <div className="min-w-0">
        {children}
        {hint && <p className="mt-1 text-[11px] leading-snug text-ink-muted">{hint}</p>}
      </div>
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-md bg-black/[0.05] p-1">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={String(option.id)}
            type="button"
            onClick={() => onChange(option.id)}
            className={`rounded-md px-3 py-1.5 text-[12px] font-bold whitespace-nowrap transition ${
              active ? "bg-mint text-white shadow-sm" : "text-ink-muted hover:bg-white hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export const inputClass =
  "h-9 w-full rounded border border-black/10 bg-white px-2.5 text-[13px] font-semibold text-ink outline-none transition focus:border-mint focus:ring-2 focus:ring-mint/20 disabled:cursor-not-allowed disabled:opacity-50";

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[var(--mint)]"
      />
      {label}
    </label>
  );
}

export function PositionGrid<T extends string>({
  value,
  onChange,
  allowed,
}: {
  value: T;
  onChange: (value: T) => void;
  allowed?: T[];
}) {
  const cells = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as T[];
  return (
    <div className="grid w-[96px] grid-cols-3 gap-1 rounded-md bg-black/[0.05] p-1">
      {cells.map((cell) => {
        const enabled = !allowed || allowed.includes(cell);
        const active = cell === value;
        return (
          <button
            key={cell}
            type="button"
            disabled={!enabled}
            aria-label={`Position ${cell}`}
            onClick={() => onChange(cell)}
            className={`h-7 rounded transition ${
              active
                ? "bg-mint"
                : enabled
                  ? "bg-white hover:bg-mint-soft"
                  : "cursor-not-allowed bg-transparent"
            }`}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------ Action & results ------------------------------ */

export function ActionButton({
  label,
  onClick,
  disabled,
  busy,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className="btn-mint w-full gap-2 px-6 py-3.5 text-base shadow-[0_12px_30px_rgba(229,50,45,0.32)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[240px]"
    >
      {busy && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
      )}
      {label}
    </button>
  );
}

export function StatusLine({ busy, progress, error }: { busy: boolean; progress: string; error: string | null }) {
  if (error) {
    return (
      <p className="rounded-md border border-red-200/40 bg-red-50/95 px-3 py-2 text-sm font-medium text-red-700">
        {error}
      </p>
    );
  }
  if (busy && progress) {
    return <p className="text-sm font-semibold text-white/80">{progress}</p>;
  }
  return null;
}

export type ToolResult = { outputs: OutputFile[]; note?: string; originalSize?: number };

export function ResultPanel({
  result,
  onReset,
  resetLabel = "Start over",
  children,
}: {
  result: ToolResult;
  onReset: () => void;
  resetLabel?: string;
  children?: ReactNode;
}) {
  const [zipping, setZipping] = useState(false);
  const { outputs } = result;
  const total = outputs.reduce((sum, item) => sum + item.blob.size, 0);
  const saved =
    result.originalSize && outputs.length === 1
      ? Math.round((1 - outputs[0].blob.size / result.originalSize) * 100)
      : null;

  const downloadAll = async () => {
    setZipping(true);
    try {
      const zip = await zipOutputs(outputs, "liteimg-pdf.zip");
      downloadBlob(zip.blob, zip.name);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="animate-rise rounded-lg border border-white/12 bg-black/35 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="brand text-xl font-extrabold text-white">
            {outputs.length > 1 ? `${outputs.length} files are ready` : "Your file is ready"}
          </p>
          <p className="mt-0.5 text-xs text-white/65">
            {formatBytes(total)}
            {saved !== null && result.originalSize && (
              <>
                {" "}
                · from {formatBytes(result.originalSize)}{" "}
                <span className="font-bold text-mint-bright">{saved > 0 ? `−${saved}%` : "no change"}</span>
              </>
            )}
            {result.note && <span className="ml-1 text-white/80">· {result.note}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReset}
            className="rounded-md bg-white/10 px-3.5 py-2 text-xs font-bold text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            {resetLabel}
          </button>
          {outputs.length > 1 ? (
            <button
              type="button"
              onClick={() => void downloadAll()}
              disabled={zipping}
              className="btn-mint px-4 py-2 text-sm disabled:opacity-60"
            >
              {zipping ? "Packing…" : "Download all (ZIP)"}
            </button>
          ) : (
            outputs[0] && (
              <button
                type="button"
                onClick={() => downloadBlob(outputs[0].blob, outputs[0].name)}
                className="btn-mint px-4 py-2 text-sm"
              >
                Download {outputs[0].name.split(".").pop()?.toUpperCase()}
              </button>
            )
          )}
        </div>
      </div>

      {children}

      {outputs.length > 1 && (
        <ul className="mt-4 max-h-64 space-y-1.5 overflow-auto pr-1">
          {outputs.map((output) => (
            <li
              key={output.name}
              className="flex items-center gap-3 rounded-md border border-white/10 bg-white/10 px-3 py-1.5"
            >
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{output.name}</span>
              <span className="shrink-0 text-xs text-white/55">{formatBytes(output.blob.size)}</span>
              <button
                type="button"
                onClick={() => downloadBlob(output.blob, output.name)}
                className="shrink-0 rounded-md bg-mint px-2.5 py-1 text-xs font-bold text-white transition hover:bg-mint-dark"
              >
                Download
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
