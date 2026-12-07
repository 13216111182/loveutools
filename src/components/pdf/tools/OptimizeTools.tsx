"use client";

import { useState } from "react";
import { OCR_LANGUAGES } from "@/lib/pdf/ocr";
import { compressPdf, repairPdf, type CompressLevel } from "@/lib/pdf/optimize";
import type { ToolDef } from "@/lib/pdf/tools";
import type { OutputFile } from "@/lib/pdf/utils";
import { SimpleTool } from "../ToolShell";
import { OptionsCard } from "../ui";

const LEVELS: { id: CompressLevel; title: string; body: string }[] = [
  { id: "extreme", title: "Extreme compression", body: "Less quality, high compression" },
  { id: "recommended", title: "Recommended compression", body: "Good quality, good compression" },
  { id: "low", title: "Less compression", body: "High quality, less compression" },
];

export function CompressTool({ tool }: { tool: ToolDef }) {
  const [level, setLevel] = useState<CompressLevel>("recommended");
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Compress PDF"
      renderOptions={() => (
        <OptionsCard title="Compression level">
          <div className="grid gap-2 sm:grid-cols-3">
            {LEVELS.map((item) => {
              const active = item.id === level;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLevel(item.id)}
                  className={`rounded-md border-2 p-3 text-left transition ${
                    active ? "border-mint bg-mint-soft" : "border-black/[0.07] bg-white hover:border-mint/40"
                  }`}
                >
                  <p className={`text-[13px] font-extrabold uppercase ${active ? "text-mint-dark" : "text-ink"}`}>
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{item.body}</p>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-snug text-ink-muted">
            Images inside the PDF are re-encoded and downscaled; text and vector graphics stay sharp and selectable.
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => {
        const outputs: OutputFile[] = [];
        const notes: string[] = [];
        for (const [index, file] of files.entries()) {
          const result = await compressPdf(file, level, (message) =>
            progress(files.length > 1 ? `File ${index + 1}/${files.length}: ${message}` : message),
          );
          outputs.push(result);
          if (result.note) notes.push(result.note);
        }
        return {
          outputs,
          originalSize: files.reduce((sum, file) => sum + file.size, 0),
          note: files.length === 1 ? notes[0] : undefined,
        };
      }}
    />
  );
}

export function RepairTool({ tool }: { tool: ToolDef }) {
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Repair PDF"
      run={async (files, progress) => {
        const outputs: OutputFile[] = [];
        let note: string | undefined;
        for (const [index, file] of files.entries()) {
          const result = await repairPdf(file, (message) =>
            progress(files.length > 1 ? `File ${index + 1}/${files.length}: ${message}` : message),
          );
          outputs.push(result);
          note = result.note;
        }
        return { outputs, note: files.length === 1 ? note : undefined };
      }}
    />
  );
}

export function OcrTool({ tool }: { tool: ToolDef }) {
  const [languages, setLanguages] = useState<string[]>(["eng"]);
  const toggle = (id: string) =>
    setLanguages((prev) =>
      prev.includes(id) ? prev.filter((lang) => lang !== id) : prev.length >= 3 ? prev : [...prev, id],
    );

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Run OCR"
      validate={() => (languages.length === 0 ? "Choose at least one document language." : null)}
      renderOptions={() => (
        <OptionsCard title="Document languages (up to 3)">
          <div className="flex flex-wrap gap-2">
            {OCR_LANGUAGES.map((lang) => {
              const active = languages.includes(lang.id);
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => toggle(lang.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    active ? "bg-mint text-white" : "bg-black/[0.05] text-ink-muted hover:bg-mint-soft hover:text-mint-dark"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {lang.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-snug text-ink-muted">
            Language models (a few MB each) are downloaded once and cached by your browser. Recognition runs locally,
            so large documents can take a while. You get a searchable PDF plus a plain-text file.
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => {
        const { ocrDocument } = await import("@/lib/pdf/ocr");
        return { outputs: await ocrDocument(files[0], languages, progress) };
      }}
    />
  );
}
