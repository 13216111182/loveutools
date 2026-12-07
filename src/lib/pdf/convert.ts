import { PDFName, PDFRawStream } from "@cantoo/pdf-lib";
import { loadPdfDoc } from "./doc";
import { decodeImageToCanvas } from "./imageDecode";
import { extractPageLines, openPdf, renderPageToCanvas, type TextLine } from "./pdfjs";
import { baseName, canvasToBlob, readBytes, type OutputFile, type ProgressFn } from "./utils";

export async function pdfToImages(
  file: File,
  options: { mode: "pages" | "extract"; dpi: number; format: "jpg" | "png"; quality: number },
  progress: ProgressFn,
): Promise<OutputFile[]> {
  const bytes = await readBytes(file);
  const name = baseName(file.name);
  const mime = options.format === "png" ? "image/png" : "image/jpeg";
  const outputs: OutputFile[] = [];

  if (options.mode === "extract") {
    const doc = await loadPdfDoc(bytes);
    const streams = doc.context
      .enumerateIndirectObjects()
      .map(([, object]) => object)
      .filter(
        (object): object is PDFRawStream =>
          object instanceof PDFRawStream &&
          object.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image"),
      );
    let index = 0;
    for (const stream of streams) {
      index++;
      progress(`Extracting image ${index}/${streams.length}`);
      try {
        const canvas = await decodeImageToCanvas(stream);
        if (!canvas || canvas.width * canvas.height < 2500) continue;
        outputs.push({
          name: `${name}-image-${outputs.length + 1}.${options.format}`,
          blob: await canvasToBlob(canvas, mime, options.quality),
        });
      } catch {
        // Skip images in encodings the browser cannot decode.
      }
    }
    if (outputs.length === 0) throw new Error("No extractable images were found in this PDF.");
    return outputs;
  }

  const viewer = await openPdf(bytes);
  try {
    for (let n = 1; n <= viewer.numPages; n++) {
      progress(`Converting page ${n}/${viewer.numPages}`);
      const page = await viewer.getPage(n);
      const canvas = await renderPageToCanvas(page, options.dpi / 72);
      outputs.push({
        name: `${name}-page-${String(n).padStart(String(viewer.numPages).length, "0")}.${options.format}`,
        blob: await canvasToBlob(canvas, mime, options.quality),
      });
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }
  return outputs;
}

type PageText = { lines: (TextLine & { size: number })[]; width: number; height: number };

async function readPdfText(bytes: Uint8Array, progress: ProgressFn): Promise<PageText[]> {
  const viewer = await openPdf(bytes);
  const pages: PageText[] = [];
  try {
    for (let n = 1; n <= viewer.numPages; n++) {
      progress(`Reading text on page ${n}/${viewer.numPages}`);
      const page = await viewer.getPage(n);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const sizes = new Map<number, number>();
      for (const item of content.items) {
        if ("str" in item && item.str.trim()) {
          const y = Math.round(item.transform[5]);
          sizes.set(y, Math.max(sizes.get(y) ?? 0, Math.hypot(item.transform[2], item.transform[3])));
        }
      }
      const lines = (await extractPageLines(page)).map((line) => ({
        ...line,
        size: sizes.get(Math.round(line.y)) ?? 11,
      }));
      pages.push({ lines, width: viewport.width, height: viewport.height });
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }
  return pages;
}

export async function pdfToWord(
  file: File,
  options: { mode: "text" | "layout" },
  progress: ProgressFn,
): Promise<OutputFile> {
  const docx = await import("docx");
  const bytes = await readBytes(file);
  const children: InstanceType<typeof docx.Paragraph>[] = [];
  let pageWidth = 612;
  let pageHeight = 792;

  if (options.mode === "layout") {
    const viewer = await openPdf(bytes);
    try {
      for (let n = 1; n <= viewer.numPages; n++) {
        progress(`Rendering page ${n}/${viewer.numPages}`);
        const page = await viewer.getPage(n);
        const viewport = page.getViewport({ scale: 1 });
        if (n === 1) {
          pageWidth = viewport.width;
          pageHeight = viewport.height;
        }
        const canvas = await renderPageToCanvas(page, 2);
        const data = await readBytes(await canvasToBlob(canvas, "image/jpeg", 0.88));
        const widthPx = (viewport.width / 72) * 96;
        const heightPx = (viewport.height / 72) * 96;
        children.push(
          new docx.Paragraph({
            pageBreakBefore: n > 1,
            children: [
              new docx.ImageRun({ type: "jpg", data, transformation: { width: widthPx, height: heightPx } }),
            ],
          }),
        );
        page.cleanup();
      }
    } finally {
      await viewer.loadingTask.destroy();
    }
  } else {
    const pages = await readPdfText(bytes, progress);
    if (pages[0]) {
      pageWidth = pages[0].width;
      pageHeight = pages[0].height;
    }
    const allSizes = pages.flatMap((page) => page.lines.map((line) => line.size)).sort((a, b) => a - b);
    const bodySize = allSizes[Math.floor(allSizes.length / 2)] ?? 11;

    pages.forEach((page, pageIndex) => {
      let buffer: string[] = [];
      let bufferSize = bodySize;
      let lastY: number | null = null;
      let first = true;

      const flush = () => {
        if (buffer.length === 0) return;
        const heading = bufferSize > bodySize * 1.25;
        children.push(
          new docx.Paragraph({
            pageBreakBefore: first && pageIndex > 0,
            spacing: { after: heading ? 160 : 120 },
            children: [
              new docx.TextRun({
                text: buffer.join(" "),
                bold: heading,
                size: Math.round(Math.min(Math.max(bufferSize, 8), 40) * 2),
              }),
            ],
          }),
        );
        first = false;
        buffer = [];
      };

      for (const line of page.lines) {
        const gap = lastY === null ? 0 : lastY - line.y;
        const sizeChanged = Math.abs(line.size - bufferSize) > 1.5;
        if (lastY !== null && (gap > line.size * 1.8 || sizeChanged)) flush();
        if (buffer.length === 0) bufferSize = line.size;
        buffer.push(line.text);
        lastY = line.y;
      }
      flush();
      if (first && pageIndex > 0) {
        children.push(new docx.Paragraph({ pageBreakBefore: true, children: [] }));
      }
    });
    if (children.length === 0) {
      throw new Error("No text found. This PDF looks scanned — run OCR PDF first or use the layout mode.");
    }
  }

  const twip = (pt: number) => Math.round(pt * 20);
  const margin = options.mode === "layout" ? 0 : 1080;
  const document = new docx.Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: twip(pageWidth), height: twip(pageHeight) },
            margin: { top: margin, right: margin, bottom: margin, left: margin },
          },
        },
        children,
      },
    ],
  });
  progress("Writing DOCX…");
  const blob = await docx.Packer.toBlob(document);
  return { name: `${baseName(file.name)}.docx`, blob };
}

export async function pdfToPowerPoint(file: File, progress: ProgressFn): Promise<OutputFile> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const bytes = await readBytes(file);
  const viewer = await openPdf(bytes);
  const pptx = new PptxGenJS();
  try {
    const first = (await viewer.getPage(1)).getViewport({ scale: 1 });
    const slideW = 10;
    const slideH = (first.height / first.width) * slideW;
    pptx.defineLayout({ name: "PDF", width: slideW, height: slideH });
    pptx.layout = "PDF";

    for (let n = 1; n <= viewer.numPages; n++) {
      progress(`Converting page ${n}/${viewer.numPages}`);
      const page = await viewer.getPage(n);
      const viewport = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(page, 2);
      const slide = pptx.addSlide();
      const fit = Math.min(slideW / viewport.width, slideH / viewport.height);
      const w = viewport.width * fit;
      const h = viewport.height * fit;
      slide.addImage({
        data: canvas.toDataURL("image/jpeg", 0.88),
        x: (slideW - w) / 2,
        y: (slideH - h) / 2,
        w,
        h,
      });
      const text = (await extractPageLines(page)).map((line) => line.text).join("\n");
      if (text.trim()) slide.addNotes(text);
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }
  progress("Writing PPTX…");
  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  return { name: `${baseName(file.name)}.pptx`, blob };
}

function toCellValue(text: string): string | number {
  const trimmed = text.trim();
  const numeric = trimmed.replace(/,/g, "");
  if (/^-?\d+(\.\d+)?$/.test(numeric) && numeric.length < 16) return Number(numeric);
  return trimmed;
}

/** Turns positioned text lines into a grid by clustering the x positions of text runs. */
function linesToRows(lines: TextLine[]): (string | number)[][] {
  const segmented = lines.map((line) => {
    const segments: { x: number; end: number; text: string }[] = [];
    for (const cell of line.cells) {
      const last = segments[segments.length - 1];
      if (last && cell.x - last.end < 6) {
        last.text += (cell.x - last.end > 1.5 ? " " : "") + cell.text;
        last.end = cell.end;
      } else {
        segments.push({ ...cell });
      }
    }
    return segments;
  });

  const starts = segmented.flat().map((segment) => segment.x).sort((a, b) => a - b);
  const columns: number[] = [];
  for (const x of starts) {
    if (columns.length === 0 || x - columns[columns.length - 1] > 12) columns.push(x);
  }

  return segmented.map((segments) => {
    const row: (string | number)[] = [];
    for (const segment of segments) {
      let column = 0;
      for (let i = 0; i < columns.length; i++) if (columns[i] <= segment.x + 6) column = i;
      while (row.length < column) row.push("");
      if (row.length > column && row[column] !== "") {
        row[column] = `${row[column]} ${segment.text}`;
      } else {
        row[column] = toCellValue(segment.text);
      }
    }
    return row;
  });
}

export async function pdfToExcel(
  file: File,
  options: { sheetPerPage: boolean },
  progress: ProgressFn,
): Promise<OutputFile> {
  const XLSX = await import("xlsx");
  const bytes = await readBytes(file);
  const viewer = await openPdf(bytes);
  const workbook = XLSX.utils.book_new();
  const combined: (string | number)[][] = [];
  try {
    for (let n = 1; n <= viewer.numPages; n++) {
      progress(`Reading tables on page ${n}/${viewer.numPages}`);
      const page = await viewer.getPage(n);
      const rows = linesToRows(await extractPageLines(page));
      if (options.sheetPerPage) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows.length ? rows : [[""]]), `Page ${n}`);
      } else {
        if (combined.length) combined.push([]);
        combined.push(...rows);
      }
      page.cleanup();
    }
  } finally {
    await viewer.loadingTask.destroy();
  }
  if (!options.sheetPerPage) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(combined.length ? combined : [[""]]), "PDF data");
  }
  const out = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return {
    name: `${baseName(file.name)}.xlsx`,
    blob: new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  };
}

export async function extractAllText(file: File, progress: ProgressFn): Promise<string[]> {
  const pages = await readPdfText(await readBytes(file), progress);
  return pages.map((page) => page.lines.map((line) => line.text).join("\n"));
}
