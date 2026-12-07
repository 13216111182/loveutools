import type { PDFDocumentProxy } from "pdfjs-dist";
import { openPdf, renderPageToCanvas } from "./pdfjs";
import { readBytes } from "./utils";

const cache = new WeakMap<File, Promise<PDFDocumentProxy>>();

/** One shared pdf.js document per File so thumbnails and previews don't re-parse it. */
export function getViewerDoc(file: File): Promise<PDFDocumentProxy> {
  let entry = cache.get(file);
  if (!entry) {
    entry = readBytes(file).then((bytes) => openPdf(bytes));
    entry.catch(() => cache.delete(file));
    cache.set(file, entry);
  }
  return entry;
}

export type PageSize = { width: number; height: number };

export async function getPageSizes(file: File): Promise<PageSize[]> {
  const doc = await getViewerDoc(file);
  const sizes: PageSize[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const viewport = (await doc.getPage(n)).getViewport({ scale: 1 });
    sizes.push({ width: viewport.width, height: viewport.height });
  }
  return sizes;
}

const renderCache = new WeakMap<File, Map<string, Promise<string>>>();

/** Renders a page (zero-based index) so its width is `widthPx`, returning a JPEG data URL. */
export function renderPagePreview(file: File, index: number, widthPx: number): Promise<string> {
  let perFile = renderCache.get(file);
  if (!perFile) {
    perFile = new Map();
    renderCache.set(file, perFile);
  }
  const key = `${index}:${widthPx}`;
  let entry = perFile.get(key);
  if (!entry) {
    entry = (async () => {
      const doc = await getViewerDoc(file);
      const page = await doc.getPage(index + 1);
      const base = page.getViewport({ scale: 1 });
      const ratio = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1);
      const canvas = await renderPageToCanvas(page, (widthPx * ratio) / base.width);
      return canvas.toDataURL("image/jpeg", 0.82);
    })();
    perFile.set(key, entry);
  }
  return entry;
}
