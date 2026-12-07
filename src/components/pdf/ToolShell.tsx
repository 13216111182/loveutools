"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { categoryColor, type ToolDef } from "@/lib/pdf/tools";
import type { ProgressFn } from "@/lib/pdf/utils";
import { describeError } from "./hooks";
import { ActionButton, Dropzone, FileList, ResultPanel, StatusLine, type ToolResult } from "./ui";

export function ToolIcon({ tool, size = 44 }: { tool: ToolDef; size?: number }) {
  const color = categoryColor(tool.category);
  const long = tool.glyph.length > 2;
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-[10px] text-white shadow-[0_6px_16px_rgba(18,20,29,0.16)]"
      style={{ width: size, height: size, background: color }}
      aria-hidden
    >
      <span
        className="absolute top-0 right-0 rounded-bl-[8px] bg-white/30"
        style={{ width: size * 0.32, height: size * 0.32 }}
      />
      <span
        className="brand font-black"
        style={{ fontSize: long ? size * 0.27 : size * 0.44, letterSpacing: long ? "-0.02em" : undefined }}
      >
        {tool.glyph}
      </span>
    </span>
  );
}

export function useRunner() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ToolResult | null>(null);
  const runId = useRef(0);

  const run = useCallback(async (task: (progress: ProgressFn) => Promise<ToolResult>) => {
    const id = ++runId.current;
    setBusy(true);
    setError(null);
    setProgress("Starting…");
    try {
      const output = await task((message) => {
        if (id === runId.current) setProgress(message);
      });
      if (id === runId.current) setResult(output);
    } catch (err) {
      console.error(err);
      if (id === runId.current) setError(describeError(err));
    } finally {
      if (id === runId.current) {
        setBusy(false);
        setProgress("");
      }
    }
  }, []);

  const reset = useCallback(() => {
    runId.current++;
    setBusy(false);
    setProgress("");
    setError(null);
    setResult(null);
  }, []);

  return { busy, progress, error, result, run, reset, setError };
}

export function ToolFrame({
  tool,
  onBack,
  children,
}: {
  tool: ToolDef;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="animate-rise">
      <div className="mb-4 flex items-start gap-3 rounded-lg border border-white/10 bg-black/40 px-3.5 py-3 backdrop-blur-sm sm:px-4">
        <ToolIcon tool={tool} size={46} />
        <div className="min-w-0 flex-1">
          <h1 className="brand text-xl font-extrabold text-white sm:text-2xl">{tool.title}</h1>
          <p className="mt-0.5 text-xs leading-relaxed text-white/70 sm:text-sm">{tool.description}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 rounded-md bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 transition hover:bg-white/20 hover:text-white"
        >
          ← All tools
        </button>
      </div>
      {children}
    </div>
  );
}

export type SimpleToolProps = {
  tool: ToolDef;
  actionLabel: string;
  minFiles?: number;
  maxFiles?: number;
  sortable?: boolean;
  /** Validates the current input; return a message to block running. */
  validate?: (files: File[]) => string | null;
  renderOptions?: (files: File[]) => ReactNode;
  renderResultExtra?: (result: ToolResult) => ReactNode;
  onFilesChange?: (files: File[]) => void;
  filterFiles?: (files: File[]) => File[];
  run: (files: File[], progress: ProgressFn) => Promise<ToolResult>;
  capture?: "environment" | "user";
  dropTitle?: string;
  extraInput?: (addFiles: (files: File[]) => void) => ReactNode;
};

export function SimpleTool({
  tool,
  actionLabel,
  minFiles = 1,
  maxFiles,
  sortable = false,
  validate,
  renderOptions,
  renderResultExtra,
  onFilesChange,
  filterFiles,
  run,
  capture,
  dropTitle,
  extraInput,
}: SimpleToolProps) {
  const [files, setFilesState] = useState<File[]>([]);
  const runner = useRunner();
  const limit = maxFiles ?? (tool.multiple ? 50 : 1);

  const setFiles = (next: File[]) => {
    const accepted = (filterFiles ? filterFiles(next) : next).slice(0, limit);
    setFilesState(accepted);
    onFilesChange?.(accepted);
    runner.reset();
  };

  const addFiles = (incoming: File[]) => {
    const exts = tool.accept
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
    const matches = incoming.filter((file) =>
      exts.some((ext) =>
        ext.startsWith(".")
          ? file.name.toLowerCase().endsWith(ext)
          : ext.endsWith("/*")
            ? file.type.startsWith(ext.slice(0, -1))
            : file.type === ext,
      ),
    );
    if (matches.length === 0) {
      runner.setError(`Please choose ${tool.acceptLabel}.`);
      return;
    }
    const skipped = incoming.length - matches.length;
    setFiles(tool.multiple ? [...files, ...matches] : matches.slice(0, 1));
    if (skipped > 0) {
      runner.setError(
        `Skipped ${skipped} file${skipped === 1 ? "" : "s"} that ${skipped === 1 ? "isn't" : "aren't"} ${tool.acceptLabel}.`,
      );
    }
  };

  const validation =
    files.length < minFiles
      ? minFiles > 1
        ? `Add at least ${minFiles} files.`
        : null
      : (validate?.(files) ?? null);

  if (runner.result) {
    return (
      <ResultPanel
        result={runner.result}
        onReset={() => setFiles([])}
        resetLabel="Start over"
      >
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runner.reset}
            className="text-xs font-bold text-mint-bright underline-offset-2 hover:underline"
          >
            ← Back to options
          </button>
        </div>
        {renderResultExtra?.(runner.result)}
      </ResultPanel>
    );
  }

  if (files.length === 0) {
    return (
      <div className="space-y-3">
        {extraInput && <div className="flex justify-center">{extraInput(addFiles)}</div>}
        <Dropzone
          accept={tool.accept}
          multiple={tool.multiple}
          title={dropTitle ?? `Drop your ${tool.acceptLabel} here`}
          hint={`Processed locally in your browser — nothing is uploaded.`}
          buttonLabel={tool.multiple ? `Select ${tool.acceptLabel}` : `Select ${tool.acceptLabel}`}
          onFiles={addFiles}
          capture={capture}
        />
        <StatusLine busy={false} progress="" error={runner.error} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-white/10 bg-black/30 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white">
            {files.length} file{files.length > 1 ? "s" : ""} selected
            {sortable && files.length > 1 && (
              <span className="ml-2 text-xs font-medium text-white/55">Drag to reorder</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {extraInput?.(addFiles)}
            {tool.multiple && files.length < limit && (
              <Dropzone
                compact
                accept={tool.accept}
                multiple
                title=""
                hint=""
                buttonLabel="Add more"
                onFiles={addFiles}
                capture={capture}
              />
            )}
            {!tool.multiple && (
              <Dropzone
                compact
                accept={tool.accept}
                multiple={false}
                title=""
                hint=""
                buttonLabel="Replace file"
                onFiles={addFiles}
              />
            )}
          </div>
        </div>
        <FileList files={files} onChange={setFiles} sortable={sortable} />
      </div>

      {renderOptions?.(files)}

      <div className="flex flex-col items-center gap-3 pt-1">
        <ActionButton
          label={runner.busy ? "Working…" : actionLabel}
          busy={runner.busy}
          disabled={Boolean(validation)}
          onClick={() => void runner.run((progress) => run(files, progress))}
        />
        {validation && !runner.busy && <p className="text-xs font-semibold text-white/70">{validation}</p>}
        <div className="w-full">
          <StatusLine busy={runner.busy} progress={runner.progress} error={runner.error} />
        </div>
      </div>
    </div>
  );
}
