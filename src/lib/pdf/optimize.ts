import { PDFDocument, PDFName, PDFRawStream, type PDFAConformanceLevel, type PDFRef } from "@cantoo/pdf-lib";
import { loadPdfDoc, savePdf } from "./doc";
import { decodeImageToCanvas, imageSize } from "./imageDecode";
import { openPdf, renderPageToCanvas } from "./pdfjs";
import { baseName, canvasToBlob, pdfBlob, readBytes, type OutputFile, type ProgressFn } from "./utils";

export type CompressLevel = "extreme" | "recommended" | "low";

const LEVELS: Record<CompressLevel, { maxDim: number; quality: number }> = {
  extreme: { maxDim: 1100, quality: 0.45 },
  recommended: { maxDim: 1800, quality: 0.68 },
  low: { maxDim: 3000, quality: 0.85 },
};

/**
 * Re-encodes the raster images embedded in the PDF (downscaling oversized ones) while
 * keeping text and vector content intact, then rewrites the file with object streams.
 */
export async function compressPdf(
  file: File,
  level: CompressLevel,
  progress: ProgressFn,
): Promise<OutputFile & { note?: string }> {
  const original = await readBytes(file);
  const doc = await loadPdfDoc(original);
  const { maxDim, quality } = LEVELS[level];
  const objects = doc.context.enumerateIndirectObjects();
  const images = objects.filter(
    ([, object]) =>
      object instanceof PDFRawStream &&
      object.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image") &&
      object.dict.lookup(PDFName.of("ImageMask")) == null,
  ) as [PDFRef, PDFRawStream][];

  let index = 0;
  for (const [ref, stream] of images) {
    index++;
    progress(`Optimizing image ${index}/${images.length}`);
    const { width, height } = imageSize(stream);
    if (width * height < 40_000) continue;

    try {
      const source = await decodeImageToCanvas(stream);
      if (!source) continue;
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const target = document.createElement("canvas");
      target.width = Math.max(1, Math.round(width * scale));
      target.height = Math.max(1, Math.round(height * scale));
      const ctx = target.getContext("2d");
      if (!ctx) continue;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.drawImage(source, 0, 0, target.width, target.height);
      const jpeg = await readBytes(await canvasToBlob(target, "image/jpeg", quality));
      if (jpeg.length >= stream.contents.length) continue;

      const dict: Record<string, unknown> = {};
      for (const [key, value] of stream.dict.entries()) {
        const name = key.decodeText();
        if (["Filter", "DecodeParms", "Length", "ColorSpace", "Width", "Height", "BitsPerComponent"].includes(name)) continue;
        dict[name] = value;
      }
      const replacement = doc.context.stream(jpeg, {
        ...dict,
        Type: "XObject",
        Subtype: "Image",
        Width: target.width,
        Height: target.height,
        BitsPerComponent: 8,
        ColorSpace: "DeviceRGB",
        Filter: "DCTDecode",
      } as Parameters<typeof doc.context.stream>[1]);
      doc.context.assign(ref, replacement);
    } catch {
      // Leave images we cannot decode untouched.
    }
  }

  progress("Rewriting document…");
  const rebuilt = await PDFDocument.create();
  const pages = await rebuilt.copyPages(doc, doc.getPageIndices());
  pages.forEach((page) => rebuilt.addPage(page));
  const title = doc.getTitle();
  if (title) rebuilt.setTitle(title);
  const output = await savePdf(rebuilt);

  if (output.length >= original.length) {
    return {
      name: `${baseName(file.name)}-compressed.pdf`,
      blob: pdfBlob(original),
      note: "Already well optimized — kept the original size.",
    };
  }
  return { name: `${baseName(file.name)}-compressed.pdf`, blob: pdfBlob(output) };
}

/** Renders every page to a JPEG and builds a new image-only PDF. */
export async function rasterizePdf(
  bytes: Uint8Array,
  options: { dpi: number; quality: number; password?: string },
  progress: ProgressFn,
): Promise<PDFDocument> {
  const viewer = await openPdf(bytes, options.password);
  const out = await PDFDocument.create();
  try {
    for (let n = 1; n <= viewer.numPages; n++) {
      progress(`Rendering page ${n}/${viewer.numPages}`);
      const page = await viewer.getPage(n);
      const viewport = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(page, options.dpi / 72);
      const jpg = await readBytes(await canvasToBlob(canvas, "image/jpeg", options.quality));
      const image = await out.embedJpg(jpg);
      const pdfPage = out.addPage([viewport.width, viewport.height]);
      pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }
  return out;
}

export async function repairPdf(file: File, progress: ProgressFn): Promise<OutputFile & { note?: string }> {
  const bytes = await readBytes(file);
  try {
    progress("Rebuilding document structure…");
    const source = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false });
    const out = await PDFDocument.create();
    const pages = await out.copyPages(source, source.getPageIndices());
    if (pages.length === 0) throw new Error("No pages recovered");
    pages.forEach((page) => out.addPage(page));
    // Make sure the rebuilt file can actually be rendered.
    const saved = await savePdf(out);
    const check = await openPdf(saved);
    await check.loadingTask.destroy();
    return { name: `${baseName(file.name)}-repaired.pdf`, blob: pdfBlob(saved), note: "Structure rebuilt." };
  } catch {
    progress("Recovering page content…");
    const rebuilt = await rasterizePdf(bytes, { dpi: 150, quality: 0.85 }, progress);
    return {
      name: `${baseName(file.name)}-repaired.pdf`,
      blob: pdfBlob(await savePdf(rebuilt)),
      note: "Recovered visible content as images.",
    };
  }
}

export async function protectPdf(
  file: File,
  options: { password: string; ownerPassword: string; allowPrinting: boolean; allowCopying: boolean; allowModifying: boolean },
): Promise<OutputFile> {
  if (!options.password) throw new Error("Enter a password.");
  const doc = await loadPdfDoc(await readBytes(file));
  doc.encrypt({
    userPassword: options.password,
    ownerPassword: options.ownerPassword || options.password,
    permissions: {
      printing: options.allowPrinting ? "highResolution" : false,
      copying: options.allowCopying,
      modifying: options.allowModifying,
      annotating: options.allowModifying,
      fillingForms: true,
      contentAccessibility: true,
      documentAssembly: options.allowModifying,
    },
  });
  return { name: `${baseName(file.name)}-protected.pdf`, blob: pdfBlob(await doc.save()) };
}

export async function unlockPdf(file: File, password: string): Promise<OutputFile> {
  const bytes = await readBytes(file);
  const doc = await loadPdfDoc(bytes, password);
  return { name: `${baseName(file.name)}-unlocked.pdf`, blob: pdfBlob(await doc.save()) };
}

export async function convertToPdfA(
  file: File,
  options: { conformance: PDFAConformanceLevel; flatten: boolean },
  progress: ProgressFn,
): Promise<OutputFile> {
  const bytes = await readBytes(file);
  let doc: PDFDocument;
  if (options.flatten) {
    doc = await rasterizePdf(bytes, { dpi: 200, quality: 0.9 }, progress);
  } else {
    progress("Preparing document…");
    const source = await loadPdfDoc(bytes);
    doc = await PDFDocument.create();
    const pages = await doc.copyPages(source, source.getPageIndices());
    pages.forEach((page) => doc.addPage(page));
    const title = source.getTitle();
    if (title) doc.setTitle(title);
  }
  if (!doc.getTitle()) doc.setTitle(baseName(file.name));
  progress("Writing PDF/A metadata…");
  doc.convertToPDFA({ conformance: options.conformance });
  const saved = await doc.save({ useObjectStreams: !options.conformance.startsWith("1") });
  return { name: `${baseName(file.name)}-pdfa.pdf`, blob: pdfBlob(saved) };
}