"use client";

import { useState } from "react";
import { diffLines, diffWords, type DiffRow } from "@/lib/pdf/compare";
import { extractAllText } from "@/lib/pdf/convert";
import { protectPdf, unlockPdf } from "@/lib/pdf/optimize";
import { openPdf, PasswordRequiredError } from "@/lib/pdf/pdfjs";
import type { ToolDef } from "@/lib/pdf/tools";
import { downloadBlob, isPdf, readBytes } from "@/lib/pdf/utils";
import { SimpleTool, useRunner } from "../ToolShell";
import { ActionButton, Checkbox, Dropzone, Field, inputClass, OptionsCard, StatusLine } from "../ui";

/* -------------------------------- Unlock -------------------------------- */

export function UnlockTool({ tool }: { tool: ToolDef }) {
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState<boolean | null>(null);

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Unlock PDF"
      onFilesChange={(files) => {
        setNeedsPassword(null);
        setPassword("");
        if (!files[0]) return;
        readBytes(files[0])
          .then((bytes) => openPdf(bytes))
          .then(
            (doc) => {
              void doc.loadingTask.destroy();
              setNeedsPassword(false);
            },
            (error) => setNeedsPassword(error instanceof PasswordRequiredError),
          );
      }}
      validate={() =>
        needsPassword === null
          ? "Checking whether this PDF needs a password…"
          : needsPassword && !password
            ? "Enter the password used to open this PDF."
            : null
      }
      renderOptions={() => (
        <OptionsCard title="Password">
          {needsPassword === null ? (
            <p className="text-sm text-ink-muted">Checking whether this PDF is locked…</p>
          ) : needsPassword === false ? (
            <p className="text-sm text-ink-muted">
              This file opens without a password. Unlocking removes its permission restrictions (printing, copying,
              editing).
            </p>
          ) : (
            <Field label="Open password" hint="Your password never leaves this browser.">
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                className={`${inputClass} max-w-[280px]`}
                autoComplete="off"
              />
            </Field>
          )}
        </OptionsCard>
      )}
      run={async (files) => ({ outputs: [await unlockPdf(files[0], needsPassword ? password : "")] })}
    />
  );
}

/* -------------------------------- Protect -------------------------------- */

export function ProtectTool({ tool }: { tool: ToolDef }) {
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);

  return (
    <SimpleTool
      tool={tool}
      actionLabel="Protect PDF"
      validate={() =>
        !password ? "Set a password." : password !== repeat ? "The passwords don't match." : null
      }
      renderOptions={() => (
        <OptionsCard title="Set a password to protect your PDF">
          <Field label="Password">
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${inputClass} max-w-[280px]`}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Repeat password">
            <input
              type="password"
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
              className={`${inputClass} max-w-[280px]`}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Owner password" hint="Optional. Needed to change permissions; defaults to the password above.">
            <input
              type="password"
              value={ownerPassword}
              onChange={(event) => setOwnerPassword(event.target.value)}
              className={`${inputClass} max-w-[280px]`}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Permissions">
            <div className="flex flex-wrap gap-4">
              <Checkbox checked={allowPrinting} onChange={setAllowPrinting} label="Allow printing" />
              <Checkbox checked={allowCopying} onChange={setAllowCopying} label="Allow copying" />
              <Checkbox checked={allowModifying} onChange={setAllowModifying} label="Allow editing" />
            </div>
          </Field>
          <p className="text-[11px] leading-snug text-ink-muted">Encrypted with AES-256.</p>
        </OptionsCard>
      )}
      run={async (files) => ({
        outputs: [
          await protectPdf(files[0], { password, ownerPassword, allowPrinting, allowCopying, allowModifying }),
        ],
      })}
    />
  );
}

/* -------------------------------- Compare -------------------------------- */

function DiffView({ rows }: { rows: DiffRow[] }) {
  const [onlyChanges, setOnlyChanges] = useState(true);
  const shown = onlyChanges ? rows.filter((row) => row.kind !== "same") : rows;
  return (
    <div className="space-y-3">
      <Checkbox checked={onlyChanges} onChange={setOnlyChanges} label="Show only differences" />
      <div className="max-h-[520px] overflow-auto rounded-md border border-black/10 bg-white text-[12.5px]">
        <div className="sticky top-0 z-10 grid grid-cols-2 border-b border-black/10 bg-surface text-[11px] font-extrabold tracking-wide text-ink-muted uppercase">
          <div className="px-3 py-2">Original</div>
          <div className="border-l border-black/10 px-3 py-2">Modified</div>
        </div>
        {shown.length === 0 && <p className="p-6 text-center text-sm font-semibold text-ink-muted">No text differences found.</p>}
        {shown.map((row, index) => (
          <div key={index} className="grid grid-cols-2 border-b border-black/[0.05] last:border-0">
            <div
              className={`px-3 py-1.5 whitespace-pre-wrap ${
                row.kind === "removed" ? "bg-red-50 text-red-800" : row.kind === "changed" ? "bg-amber-50" : ""
              }`}
            >
              {row.kind === "changed"
                ? diffWords(row.left, row.right)
                    .filter((part) => part.kind !== "added")
                    .map((part, i) => (
                      <span key={i} className={part.kind === "removed" ? "rounded bg-red-200 text-red-900 line-through" : ""}>
                        {part.text}
                      </span>
                    ))
                : "left" in row
                  ? row.left
                  : ""}
            </div>
            <div
              className={`border-l border-black/10 px-3 py-1.5 whitespace-pre-wrap ${
                row.kind === "added" ? "bg-emerald-50 text-emerald-800" : row.kind === "changed" ? "bg-amber-50" : ""
              }`}
            >
              {row.kind === "changed"
                ? diffWords(row.left, row.right)
                    .filter((part) => part.kind !== "removed")
                    .map((part, i) => (
                      <span key={i} className={part.kind === "added" ? "rounded bg-emerald-200 text-emerald-900" : ""}>
                        {part.text}
                      </span>
                    ))
                : "right" in row
                  ? row.right
                  : ""}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function reportHtml(rows: DiffRow[], left: string, right: string): string {
  const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = rows
    .filter((row) => row.kind !== "same")
    .map((row) => {
      const l = "left" in row ? esc(row.left) : "";
      const r = "right" in row ? esc(row.right) : "";
      return `<tr class="${row.kind}"><td>${l}</td><td>${r}</td></tr>`;
    })
    .join("");
  return `<!doctype html><meta charset="utf-8"><title>PDF comparison</title>
<style>body{font-family:system-ui,sans-serif;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px 10px;vertical-align:top;white-space:pre-wrap}
.removed td:first-child{background:#fee2e2}.added td:last-child{background:#d1fae5}.changed td{background:#fef3c7}</style>
<h1>PDF comparison</h1><table><tr><th>${esc(left)}</th><th>${esc(right)}</th></tr>${body}</table>`;
}

function CompareSlot({
  label,
  file,
  onFile,
}: {
  label: string;
  file: File | null;
  onFile: (file: File | null) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-extrabold tracking-[0.16em] text-white/70 uppercase">{label}</p>
      {file ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-white/10 px-3 py-2.5">
          <span className="truncate text-sm font-semibold text-white">{file.name}</span>
          <Dropzone compact accept="application/pdf,.pdf" multiple={false} title="" hint="" buttonLabel="Replace" onFiles={(files) => onFile(files[0] ?? null)} />
        </div>
      ) : (
        <Dropzone
          accept="application/pdf,.pdf"
          multiple={false}
          title={`Drop the ${label.toLowerCase()} PDF`}
          hint="Stays on your device."
          buttonLabel="Select PDF"
          onFiles={(files) => onFile(files[0] ?? null)}
        />
      )}
    </div>
  );
}

export function CompareTool({ tool }: { tool: ToolDef }) {
  void tool;
  const [left, setLeft] = useState<File | null>(null);
  const [right, setRight] = useState<File | null>(null);
  const [rows, setRows] = useState<DiffRow[] | null>(null);
  const runner = useRunner();

  const compare = () =>
    runner.run(async (progress) => {
      if (!left || !right) throw new Error("Add both PDF files.");
      const a = (await extractAllText(left, (m) => progress(`Original: ${m}`))).join("\n").split("\n").filter((l) => l.trim());
      const b = (await extractAllText(right, (m) => progress(`Modified: ${m}`))).join("\n").split("\n").filter((l) => l.trim());
      if (a.length === 0 && b.length === 0) throw new Error("No text found in these PDFs. Run OCR PDF on scanned files first.");
      progress("Comparing…");
      const diff = diffLines(a, b);
      setRows(diff);
      return { outputs: [] };
    });

  const stats = rows
    ? {
        added: rows.filter((r) => r.kind === "added").length,
        removed: rows.filter((r) => r.kind === "removed").length,
        changed: rows.filter((r) => r.kind === "changed").length,
      }
    : null;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <CompareSlot
          label="Original"
          file={left}
          onFile={(file) => {
            if (file && !isPdf(file)) {
              runner.setError("Please choose a PDF file.");
              return;
            }
            setLeft(file);
            setRows(null);
            runner.reset();
          }}
        />
        <CompareSlot
          label="Modified"
          file={right}
          onFile={(file) => {
            if (file && !isPdf(file)) {
              runner.setError("Please choose a PDF file.");
              return;
            }
            setRight(file);
            setRows(null);
            runner.reset();
          }}
        />
      </div>
      <div className="flex flex-col items-center gap-3">
        <ActionButton
          label={runner.busy ? "Comparing…" : "Compare PDF"}
          busy={runner.busy}
          disabled={!left || !right}
          onClick={() => void compare()}
        />
        <div className="w-full">
          <StatusLine busy={runner.busy} progress={runner.progress} error={runner.error} />
        </div>
      </div>
      {rows && stats && left && right && (
        <OptionsCard title="Comparison result">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">{stats.changed} changed</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">{stats.added} added</span>
            <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-800">{stats.removed} removed</span>
            <button
              type="button"
              onClick={() =>
                downloadBlob(new Blob([reportHtml(rows, left.name, right.name)], { type: "text/html" }), "pdf-comparison.html")
              }
              className="ml-auto rounded-md bg-mint px-3 py-1.5 text-xs font-bold text-white transition hover:bg-mint-dark"
            >
              Download report
            </button>
          </div>
          <DiffView rows={rows} />
        </OptionsCard>
      )}
    </div>
  );
}
