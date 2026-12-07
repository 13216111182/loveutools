import { PDFDocument, PageSizes } from "@cantoo/pdf-lib";
import JSZip from "jszip";
import { savePdf } from "./doc";
import { baseName, canvasToBlob, pdfBlob, readBytes, type OutputFile, type ProgressFn } from "./utils";

export type PageSetup = {
  size: "a4" | "letter";
  orientation: "portrait" | "landscape";
  margin: number;
};

const BASE_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: "Calibri", "Segoe UI", Arial, "PingFang SC", "Microsoft YaHei", sans-serif; color: #111; font-size: 14px; line-height: 1.5; }
  img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; max-width: 100%; }
  td, th { border: 1px solid #c9ced6; padding: 4px 8px; vertical-align: top; }
  h1 { font-size: 26px; } h2 { font-size: 21px; } h3 { font-size: 17px; }
  p { margin: 0 0 10px; }
`;

function pageSize(setup: PageSetup): [number, number] {
  const [w, h] = setup.size === "a4" ? PageSizes.A4 : PageSizes.Letter;
  return setup.orientation === "landscape" ? [h, w] : [w, h];
}

async function withIframe<T>(
  html: string,
  widthPx: number,
  work: (doc: Document, frame: HTMLIFrameElement) => Promise<T>,
): Promise<T> {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${widthPx}px;height:1000px;border:0;visibility:hidden;`;
  document.body.appendChild(frame);
  try {
    await new Promise<void>((resolve) => {
      frame.onload = () => resolve();
      frame.srcdoc = html;
    });
    const doc = frame.contentDocument;
    if (!doc) throw new Error("Could not prepare the document for rendering.");
    await Promise.all(
      Array.from(doc.images).map((image) =>
        image.complete ? Promise.resolve() : new Promise((resolve) => { image.onload = image.onerror = resolve; }),
      ),
    );
    await doc.fonts?.ready;
    return await work(doc, frame);
  } finally {
    frame.remove();
  }
}

async function captureElement(element: HTMLElement, width: number, height: number, scale: number) {
  const { default: html2canvas } = await import("html2canvas-pro");
  const captured = await html2canvas(element, {
    scale,
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
  });
  // html2canvas creates the canvas in the iframe's document; once the iframe is removed,
  // toBlob on it never calls back, so copy it into a canvas owned by the main document.
  const canvas = document.createElement("canvas");
  canvas.width = captured.width;
  canvas.height = captured.height;
  canvas.getContext("2d")!.drawImage(captured, 0, 0);
  return canvas;
}

/** Finds a mostly-blank pixel row just above `y` so page breaks avoid cutting through text. */
function findCut(ctx: CanvasRenderingContext2D, width: number, y: number, minY: number): number {
  const searchStart = Math.max(minY, Math.floor(y - (y - minY) * 0.18));
  const data = ctx.getImageData(0, searchStart, width, Math.max(1, y - searchStart)).data;
  const rows = Math.max(1, y - searchStart);
  for (let row = rows - 1; row >= 0; row--) {
    let dark = 0;
    for (let x = 0; x < width; x += 3) {
      const o = (row * width + x) * 4;
      if (data[o] + data[o + 1] + data[o + 2] < 690) dark++;
    }
    if (dark <= 1) return searchStart + row;
  }
  return y;
}

/** Renders a full HTML document and paginates it into a PDF. */
export async function htmlToPdfDoc(
  html: string,
  setup: PageSetup,
  progress: ProgressFn,
  doc?: PDFDocument,
): Promise<PDFDocument> {
  const out = doc ?? (await PDFDocument.create());
  const [pageW, pageH] = pageSize(setup);
  const contentW = pageW - setup.margin * 2;
  const contentH = pageH - setup.margin * 2;
  const cssWidth = Math.round((contentW / 72) * 96);

  progress("Laying out document…");
  const canvas = await withIframe(html, cssWidth, async (frameDoc, frame) => {
    const root = frameDoc.documentElement;
    const width = Math.max(cssWidth, root.scrollWidth);
    frame.style.width = `${width}px`;
    const height = Math.max(root.scrollHeight, frameDoc.body.scrollHeight, 1);
    frame.style.height = `${height}px`;
    progress("Rendering pages…");
    return captureElement(frameDoc.body, width, height, 2);
  });

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  const slicePx = Math.floor(canvas.width * (contentH / contentW));
  let top = 0;
  let pageIndex = 0;
  while (top < canvas.height - 2) {
    pageIndex++;
    progress(`Writing page ${pageIndex}`);
    let bottom = Math.min(canvas.height, top + slicePx);
    if (bottom < canvas.height) bottom = findCut(ctx, canvas.width, bottom, top + Math.floor(slicePx * 0.5));
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = bottom - top;
    slice.getContext("2d")?.drawImage(canvas, 0, top, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
    const image = await out.embedJpg(await readBytes(await canvasToBlob(slice, "image/jpeg", 0.9)));
    const page = out.addPage([pageW, pageH]);
    const drawH = (slice.height / canvas.width) * contentW;
    page.drawImage(image, { x: setup.margin, y: pageH - setup.margin - drawH, width: contentW, height: drawH });
    top = bottom;
  }
  return out;
}

function ensureHead(source: string): string {
  if (/<head[\s>]/i.test(source)) return source;
  if (/<html[\s>]/i.test(source)) return source.replace(/<html([^>]*)>/i, "<html$1><head></head>");
  return source;
}

function wrapHtml(body: string, extraCss = ""): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}${extraCss}</style></head><body>${body}</body></html>`;
}

export async function wordToPdf(file: File, setup: PageSetup, progress: ProgressFn): Promise<OutputFile> {
  progress(`Reading ${file.name}…`);
  const { default: mammoth } = await import("mammoth/mammoth.browser");
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const doc = await htmlToPdfDoc(wrapHtml(value), setup, progress);
  return { name: `${baseName(file.name)}.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

export async function excelToPdf(file: File, setup: PageSetup, progress: ProgressFn): Promise<OutputFile> {
  progress(`Reading ${file.name}…`);
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellStyles: true });
  const out = await PDFDocument.create();
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet["!ref"]) continue;
    const table = XLSX.utils.sheet_to_html(sheet, { header: "", footer: "" });
    const html = wrapHtml(
      `<h3 style="margin:0 0 10px">${sheetName.replace(/</g, "&lt;")}</h3>${table}`,
      "body{font-size:12px} td{white-space:nowrap}",
    );
    await htmlToPdfDoc(html, setup, (message) => progress(`${sheetName}: ${message}`), out);
  }
  if (out.getPageCount() === 0) throw new Error("The spreadsheet is empty.");
  return { name: `${baseName(file.name)}.pdf`, blob: pdfBlob(await savePdf(out)) };
}

export async function htmlToPdf(
  html: string,
  name: string,
  setup: PageSetup,
  progress: ProgressFn,
  baseUrl?: string,
): Promise<OutputFile> {
  let source = html;
  if (!/<html[\s>]/i.test(source)) source = wrapHtml(source);
  source = ensureHead(source);
  if (baseUrl && !/<base\s/i.test(source)) {
    source = source.replace(/<head([^>]*)>/i, `<head$1><base href="${baseUrl.replace(/"/g, "&quot;")}">`);
  }
  if (!/<style/i.test(source)) source = source.replace(/<head([^>]*)>/i, `<head$1><style>${BASE_CSS}</style>`);
  const doc = await htmlToPdfDoc(source, setup, progress);
  return { name: `${baseName(name)}.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

/* ---------------------------- PowerPoint ---------------------------- */

const EMU_PER_PT = 12700;
const NS = {
  a: "http://schemas.openxmlformats.org/drawingml/2006/main",
  p: "http://schemas.openxmlformats.org/presentationml/2006/main",
  r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
};

function parseXml(text: string): Document {
  return new DOMParser().parseFromString(text, "application/xml");
}

function resolvePath(base: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const parts = base.split("/");
  parts.pop();
  for (const segment of target.split("/")) {
    if (segment === "..") parts.pop();
    else if (segment !== ".") parts.push(segment);
  }
  return parts.join("/");
}

async function readRels(zip: JSZip, partPath: string): Promise<Map<string, string>> {
  const dir = partPath.slice(0, partPath.lastIndexOf("/"));
  const file = partPath.slice(partPath.lastIndexOf("/") + 1);
  const xml = await zip.file(`${dir}/_rels/${file}.rels`)?.async("text");
  const map = new Map<string, string>();
  if (!xml) return map;
  for (const rel of Array.from(parseXml(xml).getElementsByTagName("Relationship"))) {
    map.set(rel.getAttribute("Id") ?? "", resolvePath(partPath, rel.getAttribute("Target") ?? ""));
  }
  return map;
}

function child(el: Element | null | undefined, ns: string, name: string): Element | null {
  if (!el) return null;
  for (const node of Array.from(el.children)) {
    if (node.namespaceURI === ns && node.localName === name) return node;
  }
  return null;
}

function xfrmOf(el: Element): { x: number; y: number; w: number; h: number } | null {
  const spPr = child(el, NS.p, "spPr") ?? child(el, NS.p, "xfrm") ?? el;
  const xfrm = spPr.localName === "xfrm" ? spPr : child(spPr, NS.a, "xfrm") ?? child(el, NS.p, "xfrm");
  const off = child(xfrm, NS.a, "off");
  const ext = child(xfrm, NS.a, "ext");
  if (!off || !ext) return null;
  return {
    x: Number(off.getAttribute("x")) / EMU_PER_PT,
    y: Number(off.getAttribute("y")) / EMU_PER_PT,
    w: Number(ext.getAttribute("cx")) / EMU_PER_PT,
    h: Number(ext.getAttribute("cy")) / EMU_PER_PT,
  };
}

function colorOf(el: Element | null): string | null {
  const fill = el ? child(el, NS.a, "solidFill") : null;
  const srgb = fill ? child(fill, NS.a, "srgbClr") : null;
  return srgb ? `#${srgb.getAttribute("val")}` : null;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function paragraphsHtml(txBody: Element, isTitle: boolean): string {
  const out: string[] = [];
  for (const p of Array.from(txBody.getElementsByTagNameNS(NS.a, "p"))) {
    const align = child(p, NS.a, "pPr")?.getAttribute("algn");
    const runs: string[] = [];
    for (const r of Array.from(p.children)) {
      if (r.localName !== "r" && r.localName !== "fld") continue;
      const text = child(r, NS.a, "t")?.textContent ?? "";
      const rPr = child(r, NS.a, "rPr");
      const size = rPr?.getAttribute("sz") ? Number(rPr.getAttribute("sz")) / 100 : isTitle ? 36 : 18;
      const styles = [`font-size:${size}pt`];
      if (rPr?.getAttribute("b") === "1" || (isTitle && rPr?.getAttribute("b") !== "0")) styles.push("font-weight:700");
      if (rPr?.getAttribute("i") === "1") styles.push("font-style:italic");
      if (rPr?.getAttribute("u") && rPr.getAttribute("u") !== "none") styles.push("text-decoration:underline");
      const color = colorOf(rPr);
      if (color) styles.push(`color:${color}`);
      runs.push(`<span style="${styles.join(";")}">${escapeHtml(text)}</span>`);
    }
    const textAlign = align === "ctr" ? "center" : align === "r" ? "right" : align === "just" ? "justify" : "left";
    out.push(`<p style="margin:0 0 4pt;text-align:${textAlign}">${runs.join("") || "&nbsp;"}</p>`);
  }
  return out.join("");
}

async function mediaDataUrl(zip: JSZip, path: string): Promise<string | null> {
  const file = zip.file(path);
  if (!file) return null;
  const ext = path.split(".").pop()?.toLowerCase();
  const mime =
    ext === "png" ? "image/png" : ext === "gif" ? "image/gif" : ext === "svg" ? "image/svg+xml" : ext === "bmp" ? "image/bmp" : "image/jpeg";
  if (ext === "emf" || ext === "wmf") return null;
  return `data:${mime};base64,${await file.async("base64")}`;
}

async function slideHtml(zip: JSZip, slidePath: string, slideW: number, slideH: number): Promise<string> {
  const xml = await zip.file(slidePath)?.async("text");
  if (!xml) return "";
  const rels = await readRels(zip, slidePath);
  const doc = parseXml(xml);
  const cSld = doc.getElementsByTagNameNS(NS.p, "cSld")[0];
  const bg = colorOf(cSld?.getElementsByTagNameNS(NS.p, "bgPr")[0] ?? null) ?? "#ffffff";
  const tree = cSld?.getElementsByTagNameNS(NS.p, "spTree")[0];
  const parts: string[] = [];
  let flowTop = 40;

  const walk = async (container: Element) => {
    for (const el of Array.from(container.children)) {
      if (el.localName === "grpSp") {
        await walk(el);
        continue;
      }
      const box = xfrmOf(el);
      const ph = el.getElementsByTagNameNS(NS.p, "ph")[0];
      const phType = ph?.getAttribute("type") ?? "";
      const isTitle = phType === "title" || phType === "ctrTitle";
      const pos =
        box ??
        (isTitle
          ? { x: slideW * 0.06, y: slideH * 0.06, w: slideW * 0.88, h: slideH * 0.18 }
          : { x: slideW * 0.06, y: Math.max(flowTop, slideH * 0.28), w: slideW * 0.88, h: slideH * 0.6 });
      if (!box && !isTitle) flowTop = pos.y + pos.h;
      const style = `position:absolute;left:${pos.x}pt;top:${pos.y}pt;width:${pos.w}pt;height:${pos.h}pt;`;

      if (el.localName === "sp") {
        const spPr = child(el, NS.p, "spPr");
        const fill = colorOf(spPr);
        const txBody = child(el, NS.p, "txBody");
        const anchor = txBody ? child(txBody, NS.a, "bodyPr")?.getAttribute("anchor") : null;
        const justify = anchor === "ctr" ? "center" : anchor === "b" ? "flex-end" : "flex-start";
        parts.push(
          `<div style="${style}${fill ? `background:${fill};` : ""}display:flex;flex-direction:column;justify-content:${justify};overflow:hidden;padding:4pt 7pt;">${
            txBody ? paragraphsHtml(txBody, isTitle) : ""
          }</div>`,
        );
      } else if (el.localName === "pic") {
        const blip = el.getElementsByTagNameNS(NS.a, "blip")[0];
        const target = rels.get(blip?.getAttributeNS(NS.r, "embed") ?? "");
        const src = target ? await mediaDataUrl(zip, target) : null;
        if (src) parts.push(`<img src="${src}" style="${style}object-fit:fill;max-width:none" />`);
      } else if (el.localName === "graphicFrame") {
        const table = el.getElementsByTagNameNS(NS.a, "tbl")[0];
        if (!table) continue;
        const rows = Array.from(table.getElementsByTagNameNS(NS.a, "tr")).map(
          (tr) =>
            `<tr>${Array.from(tr.getElementsByTagNameNS(NS.a, "tc"))
              .map((tc) => {
                const body = child(tc, NS.a, "txBody");
                return `<td>${body ? paragraphsHtml(body, false) : ""}</td>`;
              })
              .join("")}</tr>`,
        );
        parts.push(`<table style="${style}height:auto;font-size:12pt">${rows.join("")}</table>`);
      }
    }
  };
  if (tree) await walk(tree);

  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
    body{width:${slideW}pt;height:${slideH}pt;position:relative;overflow:hidden;background:${bg};}
  </style></head><body>${parts.join("")}</body></html>`;
}

export async function powerpointToPdf(file: File, progress: ProgressFn): Promise<OutputFile> {
  progress(`Reading ${file.name}…`);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const presentation = await zip.file("ppt/presentation.xml")?.async("text");
  if (!presentation) throw new Error("This does not look like a PPTX presentation.");
  const presDoc = parseXml(presentation);
  const size = presDoc.getElementsByTagNameNS(NS.p, "sldSz")[0];
  const slideW = Number(size?.getAttribute("cx") ?? 12192000) / EMU_PER_PT;
  const slideH = Number(size?.getAttribute("cy") ?? 6858000) / EMU_PER_PT;
  const rels = await readRels(zip, "ppt/presentation.xml");
  const slidePaths = Array.from(presDoc.getElementsByTagNameNS(NS.p, "sldId"))
    .map((el) => rels.get(el.getAttributeNS(NS.r, "id") ?? ""))
    .filter((path): path is string => Boolean(path));

  const out = await PDFDocument.create();
  const pxW = Math.round((slideW / 72) * 96);
  const pxH = Math.round((slideH / 72) * 96);
  for (const [index, path] of slidePaths.entries()) {
    progress(`Rendering slide ${index + 1}/${slidePaths.length}`);
    const html = await slideHtml(zip, path, slideW, slideH);
    const canvas = await withIframe(html, pxW, async (frameDoc, frame) => {
      frame.style.height = `${pxH}px`;
      return captureElement(frameDoc.body, pxW, pxH, 2);
    });
    const image = await out.embedJpg(await readBytes(await canvasToBlob(canvas, "image/jpeg", 0.9)));
    const page = out.addPage([slideW, slideH]);
    page.drawImage(image, { x: 0, y: 0, width: slideW, height: slideH });
  }
  if (out.getPageCount() === 0) throw new Error("No slides found in this presentation.");
  return { name: `${baseName(file.name)}.pdf`, blob: pdfBlob(await savePdf(out)) };
}
