import { PDFDocument } from "@cantoo/pdf-lib";
import { loadPdfDoc, savePdf } from "./doc";
import { openPdf, renderPageToCanvas } from "./pdfjs";
import { baseName, canvasToBlob, isPdf, loadImage, pdfBlob, readBytes, type OutputFile, type ProgressFn } from "./utils";

export const OCR_LANGUAGES = [
  { id: "eng", label: "English" },
  { id: "chi_sim", label: "Chinese (Simplified)" },
  { id: "chi_tra", label: "Chinese (Traditional)" },
  { id: "jpn", label: "Japanese" },
  { id: "kor", label: "Korean" },
  { id: "fra", label: "French" },
  { id: "deu", label: "German" },
  { id: "spa", label: "Spanish" },
  { id: "ita", label: "Italian" },
  { id: "por", label: "Portuguese" },
  { id: "rus", label: "Russian" },
  { id: "ara", label: "Arabic" },
  { id: "hin", label: "Hindi" },
  { id: "vie", label: "Vietnamese" },
  { id: "tha", label: "Thai" },
];

async function imageToCanvas(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not supported in this browser.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Runs Tesseract on every page and lays an invisible text layer over the original
 * page, so the visual content stays untouched while text becomes searchable.
 */
export async function ocrDocument(
  file: File,
  languages: string[],
  progress: ProgressFn,
): Promise<OutputFile[]> {
  const { createWorker } = await import("tesseract.js");
  let stage = "";
  progress("Loading OCR engine and language data…");
  const worker = await createWorker(languages.length ? languages : ["eng"], 1, {
    logger: (message) => {
      if (message.status === "recognizing text") {
        progress(`${stage} — ${Math.round(message.progress * 100)}%`);
      }
    },
  });

  const out = await PDFDocument.create();
  const texts: string[] = [];
  try {
    if (isPdf(file)) {
      const bytes = await readBytes(file);
      const source = await loadPdfDoc(bytes);
      const viewer = await openPdf(bytes);
      try {
        for (let n = 1; n <= viewer.numPages; n++) {
          stage = `Recognizing page ${n}/${viewer.numPages}`;
          progress(stage);
          const page = await viewer.getPage(n);
          const viewport = page.getViewport({ scale: 1 });
          const canvas = await renderPageToCanvas(page, 300 / 72);
          page.cleanup();
          const { data } = await worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: true });
          texts.push(data.text);

          const [original] = await out.copyPages(source, [n - 1]);
          const rotation = original.getRotation().angle;
          if (rotation % 360 === 0 && data.pdf) {
            const layer = await PDFDocument.load(new Uint8Array(data.pdf));
            const [embedded] = await out.embedPdf(layer, [0]);
            const box = original.getCropBox();
            original.drawPage(embedded, { x: box.x, y: box.y, width: viewport.width, height: viewport.height });
            out.addPage(original);
          } else if (data.pdf) {
            const image = await out.embedJpg(await readBytes(await canvasToBlob(canvas, "image/jpeg", 0.85)));
            const layer = await PDFDocument.load(new Uint8Array(data.pdf));
            const [embedded] = await out.embedPdf(layer, [0]);
            const pdfPage = out.addPage([viewport.width, viewport.height]);
            pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
            pdfPage.drawPage(embedded, { x: 0, y: 0, width: viewport.width, height: viewport.height });
          } else {
            out.addPage(original);
          }
        }
      } finally {
        await viewer.loadingTask.destroy();
      }
    } else {
      stage = "Recognizing image";
      progress(stage);
      const canvas = await imageToCanvas(file);
      const { data } = await worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: true });
      texts.push(data.text);
      const widthPt = (canvas.width / 300) * 72;
      const heightPt = (canvas.height / 300) * 72;
      const page = out.addPage([widthPt, heightPt]);
      const image = await out.embedJpg(await readBytes(await canvasToBlob(canvas, "image/jpeg", 0.88)));
      page.drawImage(image, { x: 0, y: 0, width: widthPt, height: heightPt });
      if (data.pdf) {
        const layer = await PDFDocument.load(new Uint8Array(data.pdf));
        const [embedded] = await out.embedPdf(layer, [0]);
        page.drawPage(embedded, { x: 0, y: 0, width: widthPt, height: heightPt });
      }
    }
  } finally {
    await worker.terminate();
  }

  const name = baseName(file.name);
  return [
    { name: `${name}-ocr.pdf`, blob: pdfBlob(await savePdf(out)) },
    {
      name: `${name}-ocr.txt`,
      blob: new Blob([texts.map((text, i) => `--- Page ${i + 1} ---\n${text}`).join("\n\n")], {
        type: "text/plain;charset=utf-8",
      }),
    },
  ];
}
