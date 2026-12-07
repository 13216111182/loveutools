import { degrees, PDFDocument, rgb, type PDFImage, type PDFPage } from "@cantoo/pdf-lib";
import { loadPdfDoc, savePdf } from "./doc";
import { openPdf, renderPageToCanvas } from "./pdfjs";
import {
  baseName,
  canvasToBlob,
  dataUrlToBytes,
  hexToRgb01,
  imageFileToEmbeddable,
  pdfBlob,
  readBytes,
  renderTextPng,
  type OutputFile,
  type ProgressFn,
} from "./utils";

/** Page geometry in the orientation the reader actually sees. */
type Frame = { x: number; y: number; w: number; h: number; rotation: number; width: number; height: number };

function frameOf(page: PDFPage): Frame {
  const box = page.getCropBox();
  const rotation = ((page.getRotation().angle % 360) + 360) % 360;
  const swap = rotation === 90 || rotation === 270;
  return {
    x: box.x,
    y: box.y,
    w: box.width,
    h: box.height,
    rotation,
    width: swap ? box.height : box.width,
    height: swap ? box.width : box.height,
  };
}

/** Converts a point in displayed coordinates (origin bottom-left) into page space. */
function toPageSpace(frame: Frame, dx: number, dy: number): { x: number; y: number } {
  switch (frame.rotation) {
    case 90:
      return { x: frame.x + frame.w - dy, y: frame.y + dx };
    case 180:
      return { x: frame.x + frame.w - dx, y: frame.y + frame.h - dy };
    case 270:
      return { x: frame.x + dy, y: frame.y + frame.h - dx };
    default:
      return { x: frame.x + dx, y: frame.y + dy };
  }
}

/** Origin and rotation so that a w×h box is centred on (cx, cy) in displayed coordinates. */
function placement(frame: Frame, cx: number, cy: number, w: number, h: number, angle: number) {
  const center = toPageSpace(frame, cx, cy);
  const total = angle + frame.rotation;
  const rad = (total * Math.PI) / 180;
  return {
    x: center.x - ((w / 2) * Math.cos(rad) - (h / 2) * Math.sin(rad)),
    y: center.y - ((w / 2) * Math.sin(rad) + (h / 2) * Math.cos(rad)),
    rotate: degrees(total),
  };
}

function drawImageCentered(
  page: PDFPage,
  frame: Frame,
  image: PDFImage,
  box: { cx: number; cy: number; w: number; h: number; angle?: number; opacity?: number },
) {
  const origin = placement(frame, box.cx, box.cy, box.w, box.h, box.angle ?? 0);
  page.drawImage(image, { ...origin, width: box.w, height: box.h, opacity: box.opacity ?? 1 });
}

export type Position = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";

function anchor(position: Position, frame: Frame, w: number, h: number, margin: number) {
  const col = position[1];
  const row = position[0];
  const cx = col === "l" ? margin + w / 2 : col === "r" ? frame.width - margin - w / 2 : frame.width / 2;
  const cy = row === "t" ? frame.height - margin - h / 2 : row === "b" ? margin + h / 2 : frame.height / 2;
  return { cx, cy };
}

export type WatermarkOptions = {
  kind: "text" | "image";
  text: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  fontFamily: string;
  image: File | null;
  imageScale: number;
  position: Position;
  mosaic: boolean;
  opacity: number;
  rotation: number;
  pages: Set<number> | null;
};

export async function watermarkPdf(
  file: File,
  options: WatermarkOptions,
  progress: ProgressFn,
): Promise<OutputFile> {
  const doc = await loadPdfDoc(await readBytes(file));
  let image: PDFImage;
  let naturalW: number;
  let naturalH: number;

  if (options.kind === "text") {
    if (!options.text.trim()) throw new Error("Enter the watermark text.");
    const png = renderTextPng(options.text, {
      fontSize: options.fontSize,
      color: options.color,
      bold: options.bold,
      italic: options.italic,
      fontFamily: options.fontFamily,
    });
    image = await doc.embedPng(dataUrlToBytes(png.dataUrl));
    naturalW = png.width;
    naturalH = png.height;
  } else {
    if (!options.image) throw new Error("Choose an image for the watermark.");
    const data = await imageFileToEmbeddable(options.image);
    image = data.kind === "jpg" ? await doc.embedJpg(data.bytes) : await doc.embedPng(data.bytes);
    naturalW = data.width;
    naturalH = data.height;
  }

  const pages = doc.getPages();
  pages.forEach((page, index) => {
    if (options.pages && !options.pages.has(index)) return;
    progress(`Stamping page ${index + 1}/${pages.length}`);
    const frame = frameOf(page);
    let w = naturalW;
    let h = naturalH;
    if (options.kind === "image") {
      w = frame.width * options.imageScale;
      h = (w / naturalW) * naturalH;
    }

    if (options.mosaic) {
      const stepX = w * 1.6 + 40;
      const stepY = h * 2.2 + 40;
      for (let cy = stepY / 2; cy < frame.height + stepY; cy += stepY) {
        for (let cx = stepX / 2; cx < frame.width + stepX; cx += stepX) {
          drawImageCentered(page, frame, image, { cx, cy, w, h, angle: options.rotation, opacity: options.opacity });
        }
      }
      return;
    }

    const { cx, cy } = anchor(options.position, frame, w, h, 24);
    drawImageCentered(page, frame, image, { cx, cy, w, h, angle: options.rotation, opacity: options.opacity });
  });

  return { name: `${baseName(file.name)}-watermarked.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

export type PageNumberOptions = {
  position: Position;
  facing: boolean;
  margin: number;
  firstNumber: number;
  fromPage: number;
  toPage: number;
  format: string;
  fontSize: number;
  color: string;
  bold: boolean;
  fontFamily: string;
};

export async function addPageNumbers(file: File, options: PageNumberOptions): Promise<OutputFile> {
  const doc = await loadPdfDoc(await readBytes(file));
  const pages = doc.getPages();
  const from = Math.max(1, Math.round(options.fromPage) || 1);
  const to = Math.min(pages.length, options.toPage > 0 ? Math.round(options.toPage) : pages.length);
  if (from > pages.length) {
    throw new Error(`This PDF only has ${pages.length} page${pages.length === 1 ? "" : "s"}.`);
  }
  if (from > to) throw new Error("The “from” page is after the “to” page.");
  const total = to - from + options.firstNumber;

  for (let index = from - 1; index < to; index++) {
    const page = pages[index];
    const frame = frameOf(page);
    const number = index - (from - 1) + options.firstNumber;
    const text = options.format.replaceAll("{n}", String(number)).replaceAll("{p}", String(total));
    const png = renderTextPng(text, {
      fontSize: options.fontSize,
      color: options.color,
      bold: options.bold,
      fontFamily: options.fontFamily,
    });
    const image = await doc.embedPng(dataUrlToBytes(png.dataUrl));

    let position = options.position;
    if (options.facing && position[1] !== "c" && number % 2 === 0) {
      position = `${position[0]}${position[1] === "l" ? "r" : "l"}` as Position;
    }
    const { cx, cy } = anchor(position, frame, png.width, png.height, options.margin);
    drawImageCentered(page, frame, image, { cx, cy, w: png.width, h: png.height });
  }

  return { name: `${baseName(file.name)}-numbered.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

/** Overlay element positioned in fractions (0–1) of the displayed page, origin top-left. */
export type Overlay = {
  id: string;
  page: number;
  kind: "text" | "image" | "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  fontFamily?: string;
  dataUrl?: string;
  fill?: string;
  stroke?: string;
  opacity?: number;
};

export async function applyOverlays(file: File, overlays: Overlay[], suffix: string): Promise<OutputFile> {
  const doc = await loadPdfDoc(await readBytes(file));
  const pages = doc.getPages();

  for (const item of overlays) {
    const page = pages[item.page];
    if (!page) continue;
    const frame = frameOf(page);
    const left = item.x * frame.width;
    const top = item.y * frame.height;
    let w = item.w * frame.width;
    let h = item.h * frame.height;

    if (item.kind === "rect") {
      const origin = placement(frame, left + w / 2, frame.height - top - h / 2, w, h, 0);
      const fill = item.fill ? hexToRgb01(item.fill) : null;
      const stroke = item.stroke ? hexToRgb01(item.stroke) : null;
      page.drawRectangle({
        ...origin,
        width: w,
        height: h,
        color: fill ? rgb(fill.r, fill.g, fill.b) : undefined,
        borderColor: stroke ? rgb(stroke.r, stroke.g, stroke.b) : undefined,
        borderWidth: stroke ? 2 : 0,
        opacity: item.opacity ?? 1,
        borderOpacity: item.opacity ?? 1,
      });
      continue;
    }

    let dataUrl = item.dataUrl;
    if (item.kind === "text") {
      if (!item.text?.trim()) continue;
      const png = renderTextPng(item.text, {
        fontSize: item.fontSize ?? 14,
        color: item.color ?? "#000000",
        bold: item.bold,
        italic: item.italic,
        fontFamily: item.fontFamily,
      });
      dataUrl = png.dataUrl;
      w = png.width;
      h = png.height;
    }
    if (!dataUrl) continue;
    const image = dataUrl.startsWith("data:image/jpeg")
      ? await doc.embedJpg(dataUrlToBytes(dataUrl))
      : await doc.embedPng(dataUrlToBytes(dataUrl));
    drawImageCentered(page, frame, image, {
      cx: left + w / 2,
      cy: frame.height - top - h / 2,
      w,
      h,
      opacity: item.opacity ?? 1,
    });
  }

  return { name: `${baseName(file.name)}-${suffix}.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

/**
 * Pages that contain redaction boxes are flattened to images so the hidden content
 * is truly gone (not just covered); other pages are copied untouched.
 */
export async function redactPdf(
  file: File,
  boxes: Overlay[],
  options: { color: string; dpi: number; stripMetadata: boolean },
  progress: ProgressFn,
): Promise<OutputFile> {
  const bytes = await readBytes(file);
  const source = await loadPdfDoc(bytes);
  const viewer = await openPdf(bytes);
  const out = await PDFDocument.create();
  const count = source.getPageCount();

  try {
    for (let index = 0; index < count; index++) {
      const pageBoxes = boxes.filter((box) => box.page === index);
      if (pageBoxes.length === 0) {
        const [copied] = await out.copyPages(source, [index]);
        out.addPage(copied);
        continue;
      }
      progress(`Redacting page ${index + 1}/${count}`);
      const page = await viewer.getPage(index + 1);
      const viewport = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(page, options.dpi / 72);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not supported in this browser.");
      ctx.fillStyle = options.color;
      for (const box of pageBoxes) {
        ctx.fillRect(box.x * canvas.width, box.y * canvas.height, box.w * canvas.width, box.h * canvas.height);
      }
      const jpg = await readBytes(await canvasToBlob(canvas, "image/jpeg", 0.92));
      const image = await out.embedJpg(jpg);
      const newPage = out.addPage([viewport.width, viewport.height]);
      newPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }

  if (options.stripMetadata) {
    out.setTitle("");
    out.setAuthor("");
    out.setSubject("");
    out.setKeywords([]);
    out.setCreator("");
    out.setProducer("");
  } else {
    const title = source.getTitle();
    if (title) out.setTitle(title);
  }

  return { name: `${baseName(file.name)}-redacted.pdf`, blob: pdfBlob(await savePdf(out)) };
}
