import type { FaqCategory } from "@/components/Faq";

export const PDF_FAQ: FaqCategory[] = [
  {
    id: "general",
    label: "General",
    items: [
      {
        q: "Is LitePDF really free?",
        paragraphs: [
          [
            { text: "Yes. Every tool on this page is " },
            { text: "free with no sign-up, no watermark and no daily limit", bold: true },
            { text: ". Because the work happens on your own device, there are no server costs to pass on to you." },
          ],
        ],
      },
      {
        q: "Are my PDF files uploaded anywhere?",
        paragraphs: [
          [
            { text: "No. Merging, splitting, compressing, converting, signing and every other tool run " },
            { text: "entirely inside your browser", bold: true },
            { text: ". Your documents never leave your computer or phone, which makes LitePDF safe for contracts, invoices and IDs." },
          ],
          [
            {
              text: "The only thing downloaded on demand is the OCR language model (from a public CDN) the first time you use OCR PDF.",
            },
          ],
        ],
      },
      {
        q: "Which tools are available?",
        paragraphs: [
          [
            {
              text: "Merge, split, remove and extract pages, organize, scan to PDF, compress, repair, OCR, JPG/Word/PowerPoint/Excel/HTML to PDF, PDF to JPG/Word/PowerPoint/Excel/PDF-A, rotate, page numbers, watermark, crop, edit, unlock, protect, sign, redact and compare.",
            },
          ],
        ],
      },
      {
        q: "Is there a file size limit?",
        paragraphs: [
          [
            { text: "There is no hard limit. Since processing uses your device's memory, very large files (hundreds of MB) may be slow on older phones — a desktop browser handles them best." },
          ],
        ],
      },
    ],
  },
  {
    id: "tools",
    label: "Using the tools",
    items: [
      {
        q: "How much can Compress PDF shrink my file?",
        paragraphs: [
          [
            { text: "Compression re-encodes the images inside your PDF. Image-heavy PDFs (scans, brochures) often shrink by " },
            { text: "50–90%", bold: true },
            { text: ". Text-only PDFs are already compact, so savings are smaller — your text always stays sharp and selectable." },
          ],
        ],
      },
      {
        q: "How accurate is PDF to Word / Excel?",
        paragraphs: [
          [
            {
              text: "For digital PDFs, text, headings and paragraphs are rebuilt as editable content, and tables are split into spreadsheet columns by text position. Scanned PDFs contain only images — run OCR PDF first, or choose the exact-layout mode in PDF to Word.",
            },
          ],
        ],
      },
      {
        q: "Does Redact PDF really remove the content?",
        paragraphs: [
          [
            { text: "Yes. Pages you redact are rebuilt as images with the marked areas filled in, so the hidden text " },
            { text: "can't be copied, searched or recovered", bold: true },
            { text: ". Pages without redactions are kept unchanged." },
          ],
        ],
      },
      {
        q: "Can I unlock a PDF if I forgot the password?",
        paragraphs: [
          [
            {
              text: "If the file opens without a password and only restricts printing or copying, Unlock PDF removes those restrictions instantly. If a password is required to open the file, you need to know it — we don't crack passwords.",
            },
          ],
        ],
      },
    ],
  },
];
