"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type DragEvent,
} from "react";
import Image from "next/image";
import JSZip from "jszip";
import {
  MAX_FILE_BYTES,
  MAX_FILES,
  RESOLUTION_OPTIONS,
  compressImage,
  isAcceptedImage,
  type CompressMode,
  type CompressResult,
  type CustomStrategy,
  type OutputFormat,
  type ResolutionOption,
} from "@/lib/compress";
import ResultList from "./ResultList";

const MODES: { id: CompressMode; label: string }[] = [
  { id: "custom", label: "Custom" },
  { id: "size", label: "Size first" },
  { id: "clarity", label: "Clarity first" },
];

const FORMATS: { id: OutputFormat; label: string }[] = [
  { id: "original", label: "Original" },
  { id: "jpeg", label: "JPG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
];

function ModeSegment({
  value,
  onChange,
}: {
  value: CompressMode;
  onChange: (value: CompressMode) => void;
}) {
  const activeIndex = Math.max(
    0,
    MODES.findIndex((option) => option.id === value),
  );

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold tracking-[0.16em] text-white/70 uppercase">
        Compress mode
      </span>
      <div
        role="tablist"
        aria-label="Compress mode"
        className="segment-track relative grid grid-cols-3 rounded-md p-1"
      >
        <span
          aria-hidden
          className="segment-thumb pointer-events-none absolute top-1 bottom-1 left-1 rounded-md transition-transform duration-200 ease-out"
          style={{
            width: "calc((100% - 0.5rem) / 3)",
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {MODES.map((option) => {
          const active = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onChange(option.id);
              }}
              className={`relative z-10 cursor-pointer rounded-md px-1.5 py-2.5 text-center text-[12px] font-bold whitespace-nowrap transition-colors duration-200 sm:px-2 sm:text-[13px] ${
                active
                  ? "text-white"
                  : "text-ink-muted hover:bg-black/[0.04] hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FormatRadios({
  value,
  onChange,
  disabled,
}: {
  value: OutputFormat;
  onChange: (value: OutputFormat) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {FORMATS.map((format) => {
        const active = value === format.id;
        return (
          <label
            key={format.id}
            className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
              disabled
                ? "cursor-not-allowed text-ink-muted/45"
                : "cursor-pointer text-ink"
            }`}
          >
            <input
              type="radio"
              name="custom-format"
              checked={active}
              disabled={disabled}
              onChange={() => onChange(format.id)}
              className="accent-[var(--mint)]"
            />
            {format.label}
          </label>
        );
      })}
    </div>
  );
}

function CustomPanel({
  strategy,
  quality,
  targetSizeKB,
  resolution,
  outputFormat,
  onStrategyChange,
  onQualityChange,
  onTargetSizeChange,
  onResolutionChange,
  onFormatChange,
  onCollapse,
}: {
  strategy: CustomStrategy;
  quality: number;
  targetSizeKB: number;
  resolution: ResolutionOption;
  outputFormat: OutputFormat;
  onStrategyChange: (value: CustomStrategy) => void;
  onQualityChange: (value: number) => void;
  onTargetSizeChange: (value: number) => void;
  onResolutionChange: (value: ResolutionOption) => void;
  onFormatChange: (value: OutputFormat) => void;
  onCollapse: () => void;
}) {
  const qualityActive = strategy === "quality";
  const sizeActive = strategy === "targetSize";

  return (
    <div className="custom-panel relative overflow-hidden rounded-md border border-white/14 bg-white/[0.96] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <button
        type="button"
        onClick={onCollapse}
        className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-bold text-ink-muted transition hover:bg-black/[0.04] hover:text-ink"
      >
        Collapse
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden
          className="opacity-70"
        >
          <path
            d="M2 6.5L5 3.5L8 6.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="grid md:grid-cols-2">
        {/* Quality strategy */}
        <div
          className={`border-b border-black/[0.06] p-4 pr-5 transition-opacity md:border-r md:border-b-0 ${
            qualityActive ? "opacity-100" : "opacity-45"
          }`}
        >
          <label className="mb-4 flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="custom-strategy"
              checked={qualityActive}
              onChange={() => onStrategyChange("quality")}
              className="accent-[var(--mint)]"
            />
            <span className="text-[13px] font-extrabold text-ink">
              Compress by quality
            </span>
          </label>

          <div className="space-y-3.5 pl-6">
            <div className="flex items-center gap-3">
              <span className="w-[52px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Quality
              </span>
              <input
                type="range"
                min={40}
                max={95}
                disabled={!qualityActive}
                value={Math.round(quality * 100)}
                onChange={(event) =>
                  onQualityChange(Number(event.target.value) / 100)
                }
                className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--mint)] disabled:cursor-not-allowed"
              />
              <div className="flex w-[58px] shrink-0 items-center rounded border border-black/10 bg-white px-1.5 py-1">
                <input
                  type="number"
                  min={40}
                  max={95}
                  disabled={!qualityActive}
                  value={Math.round(quality * 100)}
                  onChange={(event) => {
                    const next = Math.min(
                      95,
                      Math.max(40, Number(event.target.value) || 40),
                    );
                    onQualityChange(next / 100);
                  }}
                  className="w-full bg-transparent text-center text-[12px] font-bold text-ink outline-none disabled:cursor-not-allowed"
                />
                <span className="text-[11px] font-semibold text-ink-muted">%</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-[52px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Res.
              </span>
              <select
                disabled={!qualityActive}
                value={resolution}
                onChange={(event) =>
                  onResolutionChange(event.target.value as ResolutionOption)
                }
                className="h-8 min-w-0 flex-1 rounded border border-black/10 bg-white px-2 text-[12px] font-semibold text-ink outline-none disabled:cursor-not-allowed"
              >
                {RESOLUTION_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 w-[52px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Format
              </span>
              <FormatRadios
                value={outputFormat}
                onChange={onFormatChange}
                disabled={!qualityActive}
              />
            </div>
          </div>
        </div>

        {/* Target size strategy */}
        <div
          className={`p-4 pl-5 transition-opacity ${
            sizeActive ? "opacity-100" : "opacity-45"
          }`}
        >
          <label className="mb-4 flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="custom-strategy"
              checked={sizeActive}
              onChange={() => onStrategyChange("targetSize")}
              className="accent-[var(--mint)]"
            />
            <span className="text-[13px] font-extrabold text-ink">
              Compress by file size
            </span>
          </label>

          <div className="space-y-3.5 pl-6">
            <div className="flex items-center gap-3">
              <span className="w-[72px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Target
              </span>
              <div className="flex h-8 min-w-0 flex-1 items-center rounded border border-black/10 bg-white px-2">
                <input
                  type="number"
                  min={10}
                  max={5120}
                  disabled={!sizeActive}
                  value={targetSizeKB}
                  onChange={(event) => {
                    const next = Math.min(
                      5120,
                      Math.max(10, Number(event.target.value) || 10),
                    );
                    onTargetSizeChange(next);
                  }}
                  className="w-full bg-transparent text-[12px] font-bold text-ink outline-none disabled:cursor-not-allowed"
                />
                <span className="ml-1 shrink-0 text-[11px] font-semibold text-ink-muted">
                  KB
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-[72px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Res.
              </span>
              <select
                disabled={!sizeActive}
                value={resolution}
                onChange={(event) =>
                  onResolutionChange(event.target.value as ResolutionOption)
                }
                className="h-8 min-w-0 flex-1 rounded border border-black/10 bg-white px-2 text-[12px] font-semibold text-ink outline-none disabled:cursor-not-allowed"
              >
                {RESOLUTION_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 w-[72px] shrink-0 text-[12px] font-semibold text-ink-muted">
                Format
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-ink">JPG</p>
                <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                  Target-size mode currently supports JPG only.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const runIdRef = useRef(0);
  const sourceFilesRef = useRef<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<CompressMode>("custom");
  const [customOpen, setCustomOpen] = useState(true);
  const [customStrategy, setCustomStrategy] =
    useState<CustomStrategy>("quality");
  const [quality, setQuality] = useState(0.9);
  const [targetSizeKB, setTargetSizeKB] = useState(60);
  const [resolution, setResolution] = useState<ResolutionOption>("original");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("webp");
  const [error, setError] = useState<string | null>(null);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [results, setResults] = useState<CompressResult[]>([]);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  sourceFilesRef.current = sourceFiles;

  const handleModeChange = (next: CompressMode) => {
    setMode(next);
    if (next === "custom") setCustomOpen(true);
  };

  const runCompression = useCallback(
    async (files: File[], replace: boolean) => {
      if (files.length === 0) return;

      const runId = ++runIdRef.current;
      setBusy(true);
      setError(null);

      try {
        const next: CompressResult[] = [];
        for (const file of files) {
          if (runId !== runIdRef.current) return;
          const item = await compressImage(file, {
            mode,
            quality,
            targetSizeKB,
            customStrategy,
            resolution,
            outputFormat,
          });
          next.push(item);
        }

        if (runId !== runIdRef.current) {
          next.forEach((item) => URL.revokeObjectURL(item.previewUrl));
          return;
        }

        startTransition(() => {
          setResults((prev) => {
            if (replace) {
              prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
              return next;
            }
            return [...prev, ...next].slice(0, MAX_FILES);
          });
        });
      } catch {
        if (runId === runIdRef.current) {
          setError("Compression failed. Try another image.");
        }
      } finally {
        if (runId === runIdRef.current) setBusy(false);
      }
    },
    [mode, quality, targetSizeKB, customStrategy, resolution, outputFormat],
  );

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const valid = incoming.filter(isAcceptedImage);
      if (valid.length === 0) {
        setError("Please drop PNG, JPEG, or WebP images.");
        return;
      }

      const oversized = valid.find((file) => file.size > MAX_FILE_BYTES);
      if (oversized) {
        setError(`Each image must be under 5 MB. “${oversized.name}” is too large.`);
        return;
      }

      const room = Math.max(0, MAX_FILES - sourceFiles.length);
      const batch = valid.slice(0, room);
      if (batch.length < valid.length) {
        setError(`Up to ${MAX_FILES} images at a time. Extra files were skipped.`);
      }
      if (batch.length === 0) return;

      const merged = [...sourceFiles, ...batch].slice(0, MAX_FILES);
      setSourceFiles(merged);
      await runCompression(batch, false);
    },
    [runCompression, sourceFiles],
  );

  // Re-compress existing files when settings change.
  useEffect(() => {
    const files = sourceFilesRef.current;
    if (files.length === 0) return;

    const timer = window.setTimeout(
      () => {
        void runCompression(files, true);
      },
      mode === "custom" ? 280 : 80,
    );

    return () => window.clearTimeout(timer);
  }, [
    mode,
    outputFormat,
    quality,
    targetSizeKB,
    customStrategy,
    resolution,
    runCompression,
  ]);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void ingestFiles(event.dataTransfer.files);
  };

  const clearResults = () => {
    runIdRef.current += 1;
    results.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setResults([]);
    setSourceFiles([]);
    setError(null);
    setBusy(false);
  };

  const downloadAll = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      const link = document.createElement("a");
      link.href = results[0].previewUrl;
      link.download = results[0].compressedFile.name;
      link.click();
      return;
    }

    const zip = new JSZip();
    results.forEach((item) => {
      zip.file(item.compressedFile.name, item.compressedFile);
    });
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "liteimg-compressed.zip";
    link.click();
    URL.revokeObjectURL(url);
  };

  const showCustomPanel = mode === "custom" && customOpen;

  return (
    <div className="glass-panel animate-rise w-full max-w-[960px] rounded-xl px-4 pt-2 pb-4 sm:px-5 sm:pt-2.5 sm:pb-5">
      <div className="mb-4 space-y-3 rounded-lg border border-white/10 bg-black/40 px-3.5 pt-2 pb-3.5 backdrop-blur-sm sm:px-4 sm:pt-2">
        <ModeSegment value={mode} onChange={handleModeChange} />

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            showCustomPanel
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="pt-0.5 pb-0.5">
              <CustomPanel
                strategy={customStrategy}
                quality={quality}
                targetSizeKB={targetSizeKB}
                resolution={resolution}
                outputFormat={outputFormat}
                onStrategyChange={setCustomStrategy}
                onQualityChange={setQuality}
                onTargetSizeChange={setTargetSizeKB}
                onResolutionChange={setResolution}
                onFormatChange={setOutputFormat}
                onCollapse={() => setCustomOpen(false)}
              />
            </div>
          </div>
        </div>

        {mode === "custom" && !customOpen && (
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-mint transition hover:text-white"
          >
            Show custom settings
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
              <path
                d="M2 3.5L5 6.5L8 3.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {mode !== "custom" && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold tracking-[0.16em] text-white/70 uppercase">
              Output format
            </span>
            <div className="segment-track flex w-full gap-0 rounded-md p-1">
              {FORMATS.map((format) => {
                const active = outputFormat === format.id;
                return (
                  <button
                    key={format.id}
                    type="button"
                    onClick={() => setOutputFormat(format.id)}
                    className={`min-w-0 flex-1 cursor-pointer rounded-md px-1.5 py-2.5 text-center text-[12px] font-bold whitespace-nowrap transition-colors duration-200 sm:px-2 sm:text-[13px] ${
                      active
                        ? "bg-mint text-white"
                        : "bg-transparent text-ink-muted hover:bg-black/[0.04] hover:text-ink"
                    }`}
                  >
                    {format.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sourceFiles.length > 0 && (
          <p className="text-[11px] font-medium tracking-wide text-white/55">
            {busy || pending
              ? "Updating results with your new settings…"
              : "Switch anytime — results update automatically."}
          </p>
        )}
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`group relative flex min-h-[130px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/45 bg-[linear-gradient(180deg,rgba(255,255,255,0.09),rgba(0,0,0,0.3))] px-5 py-5 text-center transition sm:min-h-[150px] sm:px-8 sm:py-6 ${
          dragging ? "dropzone-active" : "hover:border-white/70 hover:bg-black/30"
        }`}
      >
        {/* Fixed mascot inside the box — slightly smaller on large screens */}
        <div
          className="pointer-events-none absolute bottom-0 left-2 z-10 w-[100px] select-none sm:w-[118px] lg:w-[128px]"
          aria-hidden
        >
          <Image
            src="/mascot-rascal.png"
            alt=""
            width={420}
            height={574}
            priority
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
          className="relative z-[1] mb-2.5 h-10 w-10 object-contain drop-shadow-md transition duration-200 group-hover:scale-105 sm:h-12 sm:w-12"
        />
        <p className="brand relative z-[1] text-lg font-extrabold text-white sm:text-xl">
          Drop your images here!
        </p>
        <p className="relative z-[1] mt-1.5 max-w-md text-xs leading-relaxed text-white/75 sm:text-sm">
          Up to {MAX_FILES} images, max 5 MB each · PNG, JPEG, WebP
        </p>
        <span className="relative z-[1] mt-3.5 rounded-2xl bg-mint px-5 py-2 text-sm font-bold text-white shadow-[0_10px_28px_rgba(6,146,229,0.28)] transition duration-200 group-hover:bg-mint-dark sm:px-6">
          {busy || pending ? "Working…" : "Choose images"}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) void ingestFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {error && (
        <p className="mt-3 rounded-md border border-red-200/40 bg-red-50/95 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <ResultList
        results={results}
        busy={busy}
        onDownloadAll={() => void downloadAll()}
        onClear={clearResults}
      />
    </div>
  );
}
