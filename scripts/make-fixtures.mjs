import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb, degrees } from "@cantoo/pdf-lib";
import { Document, Packer, Paragraph, TextRun } from "docx";
import * as XLSX from "xlsx";
import PptxGenJS from "pptxgenjs";

const out = "public/__pdftest";
mkdirSync(out, { recursive: true });

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const photo = png(640, 480, (x, y) => {
  const n = (x * 13 + y * 7) % 255;
  return [(x * 3 + n) % 256, (y * 2 + 40) % 256, (n + 80) % 256, 255];
});
writeFileSync(`${out}/sample.png`, photo);

async function makePdf(pages, label, rotateSecond = false) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`${label} — page ${i}`, { x: 60, y: 760, size: 28, font, color: rgb(0.1, 0.1, 0.2) });
    page.drawText("Invoice number: INV-2026-0042   Contact: jane@example.com", { x: 60, y: 700, size: 14, font });
    page.drawText("Name      Qty    Price", { x: 60, y: 640, size: 12, font });
    page.drawText(`Apples    ${i * 3}      ${(i * 1.25).toFixed(2)}`, { x: 60, y: 620, size: 12, font });
    if (rotateSecond && i === 2) page.setRotation(degrees(90));
  }
  return doc.save();
}

const a = await makePdf(5, "Report A", true);
const b = await makePdf(3, "Report B");
writeFileSync(`${out}/report-a.pdf`, a);
writeFileSync(`${out}/report-b.pdf`, b);

const photos = await PDFDocument.create();
const image = await photos.embedPng(photo);
const page = photos.addPage([595, 842]);
page.drawText("Photo page", { x: 60, y: 780, size: 24, font: await photos.embedFont(StandardFonts.Helvetica) });
page.drawImage(image, { x: 50, y: 200, width: 480, height: 360 });
writeFileSync(`${out}/photos.pdf`, await photos.save());

const locked = await PDFDocument.load(a);
locked.encrypt({ userPassword: "secret", ownerPassword: "secret" });
writeFileSync(`${out}/report-a-protected.pdf`, await locked.save());

const docx = await Packer.toBuffer(
  new Document({
    sections: [
      {
        children: [
          new Paragraph({ children: [new TextRun({ text: "Quarterly update", bold: true, size: 36 })] }),
          new Paragraph({ children: [new TextRun("Revenue grew by 12 percent. Contact jane@example.com.")] }),
        ],
      },
    ],
  }),
);
writeFileSync(`${out}/sample.docx`, docx);

const sheet = XLSX.utils.aoa_to_sheet([
  ["Item", "Qty", "Price"],
  ["Apples", 12, 1.25],
  ["Pears", 4, 2.5],
]);
const book = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(book, sheet, "Sales");
writeFileSync(`${out}/sample.xlsx`, XLSX.write(book, { type: "buffer", bookType: "xlsx" }));

const pptx = new PptxGenJS();
const slide = pptx.addSlide();
slide.addText("Quarterly update", { x: 0.5, y: 0.6, w: 9, h: 1, fontSize: 32 });
slide.addText("Revenue grew by 12 percent.", { x: 0.5, y: 2, w: 9, h: 1, fontSize: 18 });
await pptx.writeFile({ fileName: `${out}/sample.pptx` });

writeFileSync(
  `${out}/page.html`,
  "<!doctype html><html><head><meta charset=\"utf-8\"><title>Sample</title></head><body><h1>Hello</h1><p>This page becomes a PDF.</p></body></html>",
);

console.log("fixtures ready");
