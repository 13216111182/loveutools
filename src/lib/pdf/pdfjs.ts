import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

type PdfjsModule = typeof import("pdfjs-dist");

let pdfjsPromise: Promise<PdfjsModule> | null = null;

export function getPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfjsPromise;
}

export class PasswordRequiredError extends Error {
  constructor(public readonly incorrect: boolean) {
    super(incorrect ? "Incorrect password." : "This PDF is password protected.");
  }
}

/** pdf.js transfers the buffer to its worker, so always hand it a private copy. */
export async function openPdf(
  data: ArrayBuffer | Uint8Array,
  password?: string,
): Promise<PDFDocumentProxy> {
  const lib = await getPdfjs();
  const bytes = data instanceof Uint8Array ? data.slice() : new Uint8Array(data.slice(0));
  const task = lib.getDocument({
    data: bytes,
    password,
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
    iccUrl: "/pdfjs/iccs/",
  });
  try {
    return await task.promise;
  } catch (error) {
    if (error && typeof error === "object" && "name" in error && error.name === "PasswordException") {
      const code = (error as { code?: number }).code;
      throw new PasswordRequiredError(code === lib.PasswordResponses.INCORRECT_PASSWORD);
    }
    throw error;
  }
}

export async function renderPageToCanvas(
  page: PDFPageProxy,
  scale: number,
  background = "#ffffff",
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

/** Renders a page so that its longest side is roughly `targetPx` pixels. */
export async function renderPageThumb(
  doc: PDFDocumentProxy,
  pageNumber: number,
  targetPx = 220,
): Promise<string> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = targetPx / Math.max(base.width, base.height);
  const canvas = await renderPageToCanvas(page, scale);
  page.cleanup();
  return canvas.toDataURL("image/jpeg", 0.8);
}

export type TextCell = { x: number; end: number; text: string };
export type TextLine = { y: number; text: string; cells: TextCell[] };

/** Groups pdf.js text items into visual lines (top to bottom). */
export async function extractPageLines(page: PDFPageProxy): Promise<TextLine[]> {
  const content = await page.getTextContent();
  const items: { x: number; y: number; w: number; text: string }[] = [];
  for (const item of content.items) {
    if (!("str" in item) || item.str.trim() === "") continue;
    items.push({ x: item.transform[4], y: item.transform[5], w: item.width, text: item.str });
  }
  items.sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: TextLine[] = [];
  for (const item of items) {
    const line = lines.find((candidate) => Math.abs(candidate.y - item.y) < 3);
    const cell = { x: item.x, end: item.x + item.w, text: item.text };
    if (line) {
      line.cells.push(cell);
    } else {
      lines.push({ y: item.y, text: "", cells: [cell] });
    }
  }

  for (const line of lines) {
    line.cells.sort((a, b) => a.x - b.x);
    line.text = line.cells.map((cell) => cell.text).join(" ").replace(/\s+/g, " ").trim();
  }
  return lines.sort((a, b) => b.y - a.y);
}
