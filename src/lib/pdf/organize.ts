import { degrees, PDFDocument, PageSizes } from "@cantoo/pdf-lib";
import { loadPdfDoc, savePdf } from "./doc";
import {
  baseName,
  imageFileToEmbeddable,
  pdfBlob,
  readBytes,
  type OutputFile,
  type ProgressFn,
} from "./utils";

export async function mergePdfs(files: File[], progress: ProgressFn): Promise<OutputFile> {
  const merged = await PDFDocument.create();
  for (const [index, file] of files.entries()) {
    progress(`Merging ${index + 1}/${files.length}: ${file.name}`);
    const source = await loadPdfDoc(await readBytes(file));
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  return { name: "merged.pdf", blob: pdfBlob(await savePdf(merged)) };
}

async function buildFromIndexes(source: PDFDocument, indexes: number[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const pages = await out.copyPages(source, indexes);
  pages.forEach((page) => out.addPage(page));
  return savePdf(out);
}

export type SplitOptions =
  | { mode: "ranges"; groups: number[][]; mergeAll: boolean }
  | { mode: "fixed"; every: number }
  | { mode: "all" };

export async function splitPdf(
  file: File,
  options: SplitOptions,
  progress: ProgressFn,
): Promise<OutputFile[]> {
  const source = await loadPdfDoc(await readBytes(file));
  const count = source.getPageCount();
  const name = baseName(file.name);

  let groups: number[][];
  if (options.mode === "ranges") {
    groups = options.mergeAll ? [options.groups.flat()] : options.groups;
  } else if (options.mode === "fixed") {
    groups = [];
    for (let start = 0; start < count; start += options.every) {
      groups.push(Array.from({ length: Math.min(options.every, count - start) }, (_, i) => start + i));
    }
  } else {
    groups = Array.from({ length: count }, (_, i) => [i]);
  }

  const outputs: OutputFile[] = [];
  const usedNames = new Set<string>();
  for (const [index, group] of groups.entries()) {
    progress(`Creating file ${index + 1}/${groups.length}`);
    const label =
      group.length === 1
        ? `page-${group[0] + 1}`
        : `pages-${group[0] + 1}-${group[group.length - 1] + 1}`;
    let fileName =
      groups.length === 1 && options.mode === "ranges" && options.mergeAll ? `${name}-split.pdf` : `${name}-${label}.pdf`;
    if (usedNames.has(fileName)) {
      let n = 2;
      const dot = fileName.lastIndexOf(".");
      const stem = dot > 0 ? fileName.slice(0, dot) : fileName;
      const ext = dot > 0 ? fileName.slice(dot) : "";
      while (usedNames.has(`${stem}-${n}${ext}`)) n++;
      fileName = `${stem}-${n}${ext}`;
    }
    usedNames.add(fileName);
    outputs.push({
      name: fileName,
      blob: pdfBlob(await buildFromIndexes(source, group)),
    });
  }
  return outputs;
}

export async function keepPages(file: File, keep: number[], suffix: string): Promise<OutputFile> {
  const source = await loadPdfDoc(await readBytes(file));
  if (keep.length === 0) throw new Error("At least one page must remain.");
  return {
    name: `${baseName(file.name)}-${suffix}.pdf`,
    blob: pdfBlob(await buildFromIndexes(source, keep)),
  };
}

/** A page in the output document: either a page of the source or a blank page. */
export type PagePlan = { source: number | "blank"; rotation: number };

export async function organizePdf(file: File, plan: PagePlan[]): Promise<OutputFile> {
  if (plan.length === 0) throw new Error("The document needs at least one page.");
  const source = await loadPdfDoc(await readBytes(file));
  const out = await PDFDocument.create();
  const firstSize = source.getPage(0).getSize();
  for (const item of plan) {
    const page =
      item.source === "blank"
        ? out.addPage([firstSize.width, firstSize.height])
        : out.addPage((await out.copyPages(source, [item.source]))[0]);
    if (item.rotation) {
      page.setRotation(degrees((page.getRotation().angle + item.rotation + 360) % 360));
    }
  }
  return { name: `${baseName(file.name)}-organized.pdf`, blob: pdfBlob(await savePdf(out)) };
}

export async function rotatePdf(file: File, rotations: number[]): Promise<OutputFile> {
  const doc = await loadPdfDoc(await readBytes(file));
  doc.getPages().forEach((page, index) => {
    const delta = rotations[index] ?? 0;
    if (delta) page.setRotation(degrees((page.getRotation().angle + delta + 360) % 360));
  });
  return { name: `${baseName(file.name)}-rotated.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

/** Margins are fractions (0–1) of the visible page, measured in the page's displayed orientation. */
export type CropBox = { top: number; right: number; bottom: number; left: number };

export async function cropPdf(file: File, crop: CropBox, pages: Set<number>): Promise<OutputFile> {
  const doc = await loadPdfDoc(await readBytes(file));
  doc.getPages().forEach((page, index) => {
    if (!pages.has(index)) return;
    const box = page.getCropBox();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    // Map displayed margins back to unrotated page space.
    const m =
      rotation === 90
        ? { top: crop.left, right: crop.top, bottom: crop.right, left: crop.bottom }
        : rotation === 180
          ? { top: crop.bottom, right: crop.left, bottom: crop.top, left: crop.right }
          : rotation === 270
            ? { top: crop.right, right: crop.bottom, bottom: crop.left, left: crop.top }
            : crop;
    const x = box.x + box.width * m.left;
    const y = box.y + box.height * m.bottom;
    const width = box.width * (1 - m.left - m.right);
    const height = box.height * (1 - m.top - m.bottom);
    if (width < 8 || height < 8) throw new Error("The crop area is too small. Drag a larger region to keep.");
    page.setCropBox(x, y, width, height);
    page.setMediaBox(x, y, width, height);
  });
  return { name: `${baseName(file.name)}-cropped.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

export type ImagePdfOptions = {
  pageSize: "fit" | "a4" | "letter";
  orientation: "portrait" | "landscape" | "auto";
  margin: number;
  merge: boolean;
};

export async function imagesToPdf(
  images: Blob[],
  names: string[],
  options: ImagePdfOptions,
  progress: ProgressFn,
  outputName = "images.pdf",
): Promise<OutputFile[]> {
  const docs: { name: string; doc: PDFDocument }[] = [];
  let shared: PDFDocument | null = null;
  if (options.merge) {
    shared = await PDFDocument.create();
    docs.push({ name: outputName, doc: shared });
  }

  for (const [index, image] of images.entries()) {
    progress(`Adding image ${index + 1}/${images.length}`);
    const doc = shared ?? (await PDFDocument.create());
    if (!shared) docs.push({ name: `${baseName(names[index])}.pdf`, doc });

    const data = await imageFileToEmbeddable(image);
    const embedded = data.kind === "jpg" ? await doc.embedJpg(data.bytes) : await doc.embedPng(data.bytes);
    const landscapeImage = data.width > data.height;

    let pageWidth: number;
    let pageHeight: number;
    if (options.pageSize === "fit") {
      pageWidth = data.width * 0.75 + options.margin * 2;
      pageHeight = data.height * 0.75 + options.margin * 2;
    } else {
      const [w, h] = options.pageSize === "a4" ? PageSizes.A4 : PageSizes.Letter;
      const landscape = options.orientation === "landscape" || (options.orientation === "auto" && landscapeImage);
      pageWidth = landscape ? h : w;
      pageHeight = landscape ? w : h;
    }

    const page = doc.addPage([pageWidth, pageHeight]);
    const boxW = pageWidth - options.margin * 2;
    const boxH = pageHeight - options.margin * 2;
    const scale = Math.min(boxW / data.width, boxH / data.height);
    const drawW = data.width * scale;
    const drawH = data.height * scale;
    page.drawImage(embedded, {
      x: (pageWidth - drawW) / 2,
      y: (pageHeight - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  const outputs: OutputFile[] = [];
  for (const { name, doc } of docs) {
    outputs.push({ name, blob: pdfBlob(await savePdf(doc)) });
  }
  return outputs;
}
