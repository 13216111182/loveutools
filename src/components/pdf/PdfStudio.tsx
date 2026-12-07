"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { CATEGORIES, getTool, TOOLS, type ToolCategory, type ToolDef, type ToolId } from "@/lib/pdf/tools";
import { ToolFrame, ToolIcon } from "./ToolShell";

type ToolComponent = ComponentType<{ tool: ToolDef }>;

function ToolLoading() {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-xl border-2 border-dashed border-white/30">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden />
    </div>
  );
}

const lazy = (loader: () => Promise<ToolComponent>) => dynamic(loader, { ssr: false, loading: ToolLoading });

const organize = () => import("./tools/OrganizeTools");
const optimize = () => import("./tools/OptimizeTools");
const convert = () => import("./tools/ConvertTools");
const edit = () => import("./tools/EditTools");
const annotate = () => import("./tools/AnnotateTools");
const security = () => import("./tools/SecurityTools");

const TOOL_COMPONENTS: Record<ToolId, ToolComponent> = {
  merge: lazy(() => organize().then((m) => m.MergeTool)),
  split: lazy(() => organize().then((m) => m.SplitTool)),
  "remove-pages": lazy(() => organize().then((m) => m.RemovePagesTool)),
  "extract-pages": lazy(() => organize().then((m) => m.ExtractPagesTool)),
  organize: lazy(() => organize().then((m) => m.OrganizeTool)),
  scan: lazy(() => organize().then((m) => m.ScanTool)),
  "jpg-to-pdf": lazy(() => organize().then((m) => m.JpgToPdfTool)),
  compress: lazy(() => optimize().then((m) => m.CompressTool)),
  repair: lazy(() => optimize().then((m) => m.RepairTool)),
  ocr: lazy(() => optimize().then((m) => m.OcrTool)),
  "word-to-pdf": lazy(() => convert().then((m) => m.WordToPdfTool)),
  "powerpoint-to-pdf": lazy(() => convert().then((m) => m.PowerPointToPdfTool)),
  "excel-to-pdf": lazy(() => convert().then((m) => m.ExcelToPdfTool)),
  "html-to-pdf": lazy(() => convert().then((m) => m.HtmlToPdfTool)),
  "pdf-to-jpg": lazy(() => convert().then((m) => m.PdfToJpgTool)),
  "pdf-to-word": lazy(() => convert().then((m) => m.PdfToWordTool)),
  "pdf-to-powerpoint": lazy(() => convert().then((m) => m.PdfToPowerPointTool)),
  "pdf-to-excel": lazy(() => convert().then((m) => m.PdfToExcelTool)),
  "pdf-to-pdfa": lazy(() => convert().then((m) => m.PdfToPdfaTool)),
  rotate: lazy(() => edit().then((m) => m.RotateTool)),
  "page-numbers": lazy(() => edit().then((m) => m.PageNumbersTool)),
  watermark: lazy(() => edit().then((m) => m.WatermarkTool)),
  crop: lazy(() => edit().then((m) => m.CropTool)),
  edit: lazy(() => annotate().then((m) => m.EditTool)),
  sign: lazy(() => annotate().then((m) => m.SignTool)),
  redact: lazy(() => annotate().then((m) => m.RedactTool)),
  unlock: lazy(() => security().then((m) => m.UnlockTool)),
  protect: lazy(() => security().then((m) => m.ProtectTool)),
  compare: lazy(() => security().then((m) => m.CompareTool)),
};

function toolFromParams(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function ToolGrid() {
  const [category, setCategory] = useState<ToolCategory | "all">("all");
  const visible = useMemo(
    () => (category === "all" ? TOOLS : TOOLS.filter((tool) => tool.category === category)),
    [category],
  );

  return (
    <div className="animate-rise">
      <div className="mb-5 rounded-lg border border-white/10 bg-black/40 px-4 py-4 text-center backdrop-blur-sm sm:px-6">
        <h1 className="brand text-2xl font-extrabold text-white sm:text-[2rem] sm:leading-tight">
          Every tool you need to work with PDFs
        </h1>
        <p className="mx-auto mt-1.5 max-w-2xl text-sm leading-relaxed text-white/75">
          Merge, split, compress, convert, rotate, unlock, sign and watermark PDFs — 100% free, right in your browser.
          Your files never leave your device.
        </p>
        <div role="tablist" className="segment-track mt-4 inline-flex max-w-full flex-wrap justify-center gap-1 rounded-md p-1">
          {CATEGORIES.map((item) => {
            const active = item.id === category;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(item.id)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-bold whitespace-nowrap transition sm:text-[13px] ${
                  active ? "bg-mint text-white" : "text-ink-muted hover:bg-black/[0.04] hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((tool) => (
          <li key={tool.id}>
            <Link
              href={`/pdf/${tool.id}`}
              className="group flex h-full flex-col gap-2.5 rounded-lg bg-white/[0.96] p-4 shadow-[0_6px_18px_rgba(8,12,20,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_32px_rgba(8,12,20,0.28)]"
            >
              <ToolIcon tool={tool} size={40} />
              <span className="brand text-[17px] font-extrabold text-ink group-hover:text-mint-dark">{tool.title}</span>
              <span className="text-[12.5px] leading-snug text-ink-muted">{tool.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PdfStudio() {
  const params = useParams();
  const router = useRouter();
  const tool = getTool(toolFromParams(params.tool));
  const back = useCallback(() => router.push("/pdf"), [router]);
  const Component = tool ? TOOL_COMPONENTS[tool.id] : null;
  const toolId = tool?.id ?? "";
  const firstRender = useRef(true);

  useEffect(() => {
    const id = toolFromParams(params.tool);
    if (id && !getTool(id)) {
      router.replace("/pdf");
      return;
    }
    if (id) return;
    const hashId = window.location.hash.replace(/^#/, "");
    if (getTool(hashId)) router.replace(`/pdf/${hashId}`);
  }, [params.tool, router]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      if (!toolId) return;
    }
    document.getElementById("tools")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [toolId]);

  return (
    <div className="glass-panel w-full rounded-xl px-4 pt-3 pb-4 sm:px-5 sm:pt-4 sm:pb-5">
      {tool && Component ? (
        <ToolFrame key={tool.id} tool={tool} onBack={back}>
          <Component tool={tool} />
        </ToolFrame>
      ) : (
        <ToolGrid />
      )}
    </div>
  );
}
