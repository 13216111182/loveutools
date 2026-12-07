import JSZip from "jszip";

export type OutputFile = { name: string; blob: Blob };

export type ProgressFn = (message: string) => void;

export const PDF_MIME = "application/pdf";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

export function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: PDF_MIME });
}

export async function readBytes(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function zipOutputs(outputs: OutputFile[], zipName: string): Promise<OutputFile> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const output of outputs) {
    let name = output.name;
    let index = 2;
    while (used.has(name)) {
      name = `${baseName(output.name)} (${index++})${output.name.slice(baseName(output.name).length)}`;
    }
    used.add(name);
    zip.file(name, output.blob);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  return { name: zipName, blob };
}

/**
 * Parses "1-3, 5, 8-" style ranges into groups of zero-based page indexes.
 * Each comma-separated part becomes one group.
 */
export function parseRangeGroups(input: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  for (const raw of input.split(",")) {
    const part = raw.trim();
    if (!part) continue;
    const match = part.match(/^(\d*)\s*(?:-\s*(\d*))?$/);
    if (!match) throw new Error(`"${part}" is not a valid page range.`);
    const isRange = part.includes("-");
    const start = match[1] ? Number(match[1]) : 1;
    const end = isRange ? (match[2] ? Number(match[2]) : pageCount) : start;
    if (start < 1 || end < start || start > pageCount) {
      throw new Error(`"${part}" is outside 1–${pageCount}.`);
    }
    const group: number[] = [];
    for (let page = start; page <= Math.min(end, pageCount); page++) group.push(page - 1);
    groups.push(group);
  }
  return groups;
}

export function parsePageSet(input: string, pageCount: number): Set<number> {
  if (!input.trim()) return new Set(Array.from({ length: pageCount }, (_, i) => i));
  return new Set(parseRangeGroups(input, pageCount).flat());
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/jpeg",
  quality = 0.9,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode image."))),
      type,
      quality,
    );
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read image."));
    image.src = src;
  });
}

/** Decodes any browser-supported image into JPEG or PNG bytes that pdf-lib can embed. */
export async function imageFileToEmbeddable(
  file: Blob,
): Promise<{ bytes: Uint8Array; kind: "jpg" | "png"; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (file.type === "image/jpeg") return { bytes: await readBytes(file), kind: "jpg", width, height };
    if (file.type === "image/png") return { bytes: await readBytes(file), kind: "png", width, height };
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(image, 0, 0);
    const blob = await canvasToBlob(canvas, "image/png");
    return { bytes: await readBytes(blob), kind: "png", width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const num = parseInt(full, 16);
  return { r: ((num >> 16) & 255) / 255, g: ((num >> 8) & 255) / 255, b: (num & 255) / 255 };
}

/**
 * Renders text onto a transparent PNG. Used instead of the PDF standard fonts so that
 * any script (CJK, emoji, …) can be stamped onto a page.
 */
export function renderTextPng(
  text: string,
  options: { fontSize: number; color: string; fontFamily?: string; bold?: boolean; italic?: boolean },
): { dataUrl: string; width: number; height: number } {
  const ratio = 3;
  const family = options.fontFamily ?? "Helvetica, Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif";
  const font = `${options.italic ? "italic " : ""}${options.bold ? "700" : "400"} ${options.fontSize * ratio}px ${family}`;
  const lines = text.split("\n");
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("Canvas is not supported in this browser.");
  measure.font = font;
  const lineHeight = options.fontSize * ratio * 1.25;
  const width = Math.ceil(Math.max(1, ...lines.map((line) => measure.measureText(line).width)) + 8);
  const height = Math.ceil(lineHeight * lines.length + 4);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.font = font;
  ctx.fillStyle = options.color;
  ctx.textBaseline = "top";
  lines.forEach((line, index) => ctx.fillText(line, 4, 2 + index * lineHeight + options.fontSize * ratio * 0.1));
  return { dataUrl: canvas.toDataURL("image/png"), width: width / ratio, height: height / ratio };
}

export function isPdf(file: File): boolean {
  return file.type === PDF_MIME || file.name.toLowerCase().endsWith(".pdf");
}
