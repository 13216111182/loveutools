"use client";

import { useState } from "react";
import type { PDFAConformanceLevel } from "@cantoo/pdf-lib";
import { pdfToExcel, pdfToImages, pdfToPowerPoint, pdfToWord } from "@/lib/pdf/convert";
import { convertToPdfA } from "@/lib/pdf/optimize";
import { excelToPdf, htmlToPdf, powerpointToPdf, wordToPdf, type PageSetup } from "@/lib/pdf/toPdf";
import type { ToolDef } from "@/lib/pdf/tools";
import type { OutputFile, ProgressFn } from "@/lib/pdf/utils";
import { SimpleTool, useRunner } from "../ToolShell";
import { ActionButton, Checkbox, Field, inputClass, OptionsCard, ResultPanel, Segmented, StatusLine } from "../ui";

async function each(
  files: File[],
  progress: ProgressFn,
  task: (file: File, progress: ProgressFn) => Promise<OutputFile | OutputFile[]>,
): Promise<OutputFile[]> {
  const outputs: OutputFile[] = [];
  for (const [index, file] of files.entries()) {
    const result = await task(file, (message) =>
      progress(files.length > 1 ? `File ${index + 1}/${files.length}: ${message}` : message),
    );
    outputs.push(...(Array.isArray(result) ? result : [result]));
  }
  return outputs;
}

function PageSetupCard({ setup, setSetup }: { setup: PageSetup; setSetup: (setup: PageSetup) => void }) {
  return (
    <OptionsCard title="Page setup">
      <Field label="Page size">
        <Segmented
          value={setup.size}
          onChange={(size) => setSetup({ ...setup, size })}
          options={[
            { id: "a4", label: "A4" },
            { id: "letter", label: "US Letter" },
          ]}
        />
      </Field>
      <Field label="Orientation">
        <Segmented
          value={setup.orientation}
          onChange={(orientation) => setSetup({ ...setup, orientation })}
          options={[
            { id: "portrait", label: "Portrait" },
            { id: "landscape", label: "Landscape" },
          ]}
        />
      </Field>
      <Field label="Margin">
        <Segmented
          value={setup.margin}
          onChange={(margin) => setSetup({ ...setup, margin })}
          options={[
            { id: 0, label: "No margin" },
            { id: 28, label: "Small" },
            { id: 54, label: "Normal" },
          ]}
        />
      </Field>
    </OptionsCard>
  );
}

/* ------------------------------- To PDF ------------------------------- */

export function WordToPdfTool({ tool }: { tool: ToolDef }) {
  const [setup, setSetup] = useState<PageSetup>({ size: "a4", orientation: "portrait", margin: 54 });
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PDF"
      renderOptions={() => <PageSetupCard setup={setup} setSetup={setSetup} />}
      run={async (files, progress) => ({ outputs: await each(files, progress, (file, p) => wordToPdf(file, setup, p)) })}
    />
  );
}

export function ExcelToPdfTool({ tool }: { tool: ToolDef }) {
  const [setup, setSetup] = useState<PageSetup>({ size: "a4", orientation: "landscape", margin: 28 });
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PDF"
      renderOptions={() => <PageSetupCard setup={setup} setSetup={setSetup} />}
      run={async (files, progress) => ({ outputs: await each(files, progress, (file, p) => excelToPdf(file, setup, p)) })}
    />
  );
}

export function PowerPointToPdfTool({ tool }: { tool: ToolDef }) {
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PDF"
      run={async (files, progress) => ({ outputs: await each(files, progress, powerpointToPdf) })}
    />
  );
}

export function HtmlToPdfTool({ tool }: { tool: ToolDef }) {
  const [source, setSource] = useState<"paste" | "file" | "url">("paste");
  const [html, setHtml] = useState(
    "<h1>Hello from LiteImg</h1>\n<p>Paste any HTML here and turn it into a PDF.</p>",
  );
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [setup, setSetup] = useState<PageSetup>({ size: "a4", orientation: "portrait", margin: 28 });
  const runner = useRunner();

  const convert = () =>
    runner.run(async (progress) => {
      if (source === "url") {
        let target: URL;
        try {
          target = new URL(url.trim());
        } catch {
          throw new Error("Enter a full URL, for example https://example.com");
        }
        progress("Fetching page…");
        let markup: string;
        try {
          const response = await fetch(target.toString());
          if (!response.ok) throw new Error(String(response.status));
          markup = await response.text();
        } catch {
          throw new Error(
            "This website doesn't allow other sites to read it from the browser. Open the page, view its source, and paste the HTML instead.",
          );
        }
        return { outputs: [await htmlToPdf(markup, target.hostname, setup, progress, target.toString())] };
      }
      if (source === "file") {
        if (!file) throw new Error("Choose an HTML file.");
        return { outputs: [await htmlToPdf(await file.text(), file.name, setup, progress)] };
      }
      if (!html.trim()) throw new Error("Paste some HTML first.");
      return { outputs: [await htmlToPdf(html, "webpage", setup, progress)] };
    });

  if (runner.result) return <ResultPanel result={runner.result} onReset={runner.reset} resetLabel="Convert another" />;

  return (
    <div className="space-y-4">
      <OptionsCard title="Source">
        <Segmented
          value={source}
          onChange={setSource}
          options={[
            { id: "paste", label: "Paste HTML" },
            { id: "file", label: "HTML file" },
            { id: "url", label: "Website URL" },
          ]}
        />
        {source === "paste" && (
          <textarea
            value={html}
            onChange={(event) => setHtml(event.target.value)}
            rows={9}
            spellCheck={false}
            className="w-full rounded border border-black/10 bg-white p-3 font-mono text-[12px] text-ink outline-none focus:border-mint focus:ring-2 focus:ring-mint/20"
          />
        )}
        {source === "file" && (
          <input
            type="file"
            accept={tool.accept}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="block w-full text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-mint file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
          />
        )}
        {source === "url" && (
          <Field label="Page URL" hint="Only works for sites that allow cross-origin reads (CORS).">
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com"
              className={inputClass}
            />
          </Field>
        )}
      </OptionsCard>
      <PageSetupCard setup={setup} setSetup={setSetup} />
      <div className="flex flex-col items-center gap-3">
        <ActionButton label={runner.busy ? "Working…" : "Convert to PDF"} busy={runner.busy} onClick={() => void convert()} />
        <div className="w-full">
          <StatusLine busy={runner.busy} progress={runner.progress} error={runner.error} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ From PDF ------------------------------ */

export function PdfToJpgTool({ tool }: { tool: ToolDef }) {
  const [mode, setMode] = useState<"pages" | "extract">("pages");
  const [dpi, setDpi] = useState(150);
  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to images"
      renderOptions={() => (
        <OptionsCard title="Image options">
          <Field label="Mode">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { id: "pages", label: "Page to image" },
                { id: "extract", label: "Extract images" },
              ]}
            />
          </Field>
          {mode === "pages" && (
            <Field label="Quality">
              <Segmented
                value={dpi}
                onChange={setDpi}
                options={[
                  { id: 96, label: "Low (96 dpi)" },
                  { id: 150, label: "Normal (150 dpi)" },
                  { id: 300, label: "High (300 dpi)" },
                ]}
              />
            </Field>
          )}
          <Field label="Format">
            <Segmented
              value={format}
              onChange={setFormat}
              options={[
                { id: "jpg", label: "JPG" },
                { id: "png", label: "PNG" },
              ]}
            />
          </Field>
        </OptionsCard>
      )}
      run={async (files, progress) => ({
        outputs: await each(files, progress, (file, p) => pdfToImages(file, { mode, dpi, format, quality: 0.9 }, p)),
      })}
    />
  );
}

export function PdfToWordTool({ tool }: { tool: ToolDef }) {
  const [mode, setMode] = useState<"text" | "layout">("text");
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to Word"
      renderOptions={() => (
        <OptionsCard title="Conversion mode">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { id: "text", label: "Editable text" },
              { id: "layout", label: "Exact layout (pages as images)" },
            ]}
          />
          <p className="text-[11px] leading-snug text-ink-muted">
            {mode === "text"
              ? "Paragraphs and headings are rebuilt as editable Word text."
              : "Each page is placed as a high-resolution image so it looks identical, but text isn't editable."}
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => ({ outputs: await each(files, progress, (file, p) => pdfToWord(file, { mode }, p)) })}
    />
  );
}

export function PdfToPowerPointTool({ tool }: { tool: ToolDef }) {
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PowerPoint"
      renderOptions={() => (
        <OptionsCard>
          <p className="text-[12px] leading-snug text-ink-muted">
            Every PDF page becomes a slide. The page text is added to the speaker notes so you can copy it easily.
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => ({ outputs: await each(files, progress, pdfToPowerPoint) })}
    />
  );
}

export function PdfToExcelTool({ tool }: { tool: ToolDef }) {
  const [sheetPerPage, setSheetPerPage] = useState(true);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to Excel"
      renderOptions={() => (
        <OptionsCard title="Spreadsheet options">
          <Checkbox checked={sheetPerPage} onChange={setSheetPerPage} label="One worksheet per PDF page" />
          <p className="text-[11px] leading-snug text-ink-muted">
            Columns are detected from the position of text. Works best with digital (non-scanned) tables.
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => ({
        outputs: await each(files, progress, (file, p) => pdfToExcel(file, { sheetPerPage }, p)),
      })}
    />
  );
}

export function PdfToPdfaTool({ tool }: { tool: ToolDef }) {
  const [conformance, setConformance] = useState<PDFAConformanceLevel>("2B");
  const [flatten, setFlatten] = useState(false);
  return (
    <SimpleTool
      tool={tool}
      actionLabel="Convert to PDF/A"
      renderOptions={() => (
        <OptionsCard title="PDF/A options">
          <Field label="Conformance level">
            <Segmented
              value={conformance}
              onChange={setConformance}
              options={[
                { id: "1B", label: "PDF/A-1b" },
                { id: "2B", label: "PDF/A-2b" },
                { id: "2U", label: "PDF/A-2u" },
                { id: "3B", label: "PDF/A-3b" },
              ]}
            />
          </Field>
          <Checkbox
            checked={flatten}
            onChange={setFlatten}
            label="Maximum compatibility — flatten pages to images (text won't be selectable)"
          />
          <p className="text-[11px] leading-snug text-ink-muted">
            Adds the sRGB output intent, XMP identification and document ID required by PDF/A. Files with
            non-embedded fonts may still need flattening to pass strict validators.
          </p>
        </OptionsCard>
      )}
      run={async (files, progress) => ({
        outputs: await each(files, progress, (file, p) => convertToPdfA(file, { conformance, flatten }, p)),
      })}
    />
  );
}
