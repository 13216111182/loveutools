export type ToolCategory = "organize" | "optimize" | "convert-to" | "convert-from" | "edit" | "security";

export type ToolId =
  | "merge"
  | "split"
  | "remove-pages"
  | "extract-pages"
  | "organize"
  | "scan"
  | "compress"
  | "repair"
  | "ocr"
  | "jpg-to-pdf"
  | "word-to-pdf"
  | "powerpoint-to-pdf"
  | "excel-to-pdf"
  | "html-to-pdf"
  | "pdf-to-jpg"
  | "pdf-to-word"
  | "pdf-to-powerpoint"
  | "pdf-to-excel"
  | "pdf-to-pdfa"
  | "rotate"
  | "page-numbers"
  | "watermark"
  | "crop"
  | "edit"
  | "unlock"
  | "protect"
  | "sign"
  | "redact"
  | "compare";

export type ToolDef = {
  id: ToolId;
  title: string;
  description: string;
  category: ToolCategory;
  /** Short glyph shown inside the tool icon. */
  glyph: string;
  accept: string;
  acceptLabel: string;
  multiple: boolean;
};

export const CATEGORIES: { id: ToolCategory | "all"; label: string; color: string }[] = [
  { id: "all", label: "All", color: "#e5322d" },
  { id: "organize", label: "Organize PDF", color: "#e5322d" },
  { id: "optimize", label: "Optimize PDF", color: "#33a852" },
  { id: "convert-to", label: "Convert to PDF", color: "#f0a500" },
  { id: "convert-from", label: "Convert from PDF", color: "#e5322d" },
  { id: "edit", label: "Edit PDF", color: "#8e44ec" },
  { id: "security", label: "PDF Security", color: "#12141d" },
];

export function categoryColor(category: ToolCategory): string {
  return CATEGORIES.find((item) => item.id === category)?.color ?? "#e5322d";
}

const PDF_ACCEPT = "application/pdf,.pdf";
const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp";

export const TOOLS: ToolDef[] = [
  {
    id: "merge",
    title: "Merge PDF",
    description: "Combine PDFs in the order you want with the easiest PDF merger available.",
    category: "organize",
    glyph: "⊕",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "split",
    title: "Split PDF",
    description: "Separate one page or a whole set for easy conversion into independent PDF files.",
    category: "organize",
    glyph: "✂",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "remove-pages",
    title: "Remove pages",
    description: "Select and remove the PDF pages you don't need. Get a new file without them.",
    category: "organize",
    glyph: "−",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "extract-pages",
    title: "Extract pages",
    description: "Get a new document containing only the desired pages.",
    category: "organize",
    glyph: "⇱",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "organize",
    title: "Organize PDF",
    description: "Sort, add, rotate and delete PDF pages any way you like.",
    category: "organize",
    glyph: "▦",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "scan",
    title: "Scan to PDF",
    description: "Capture document scans with your camera and turn them into a clean PDF.",
    category: "organize",
    glyph: "◉",
    accept: IMAGE_ACCEPT,
    acceptLabel: "photos or camera shots",
    multiple: true,
  },
  {
    id: "compress",
    title: "Compress PDF",
    description: "Reduce file size while optimizing for maximal PDF quality.",
    category: "optimize",
    glyph: "⇲",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "repair",
    title: "Repair PDF",
    description: "Repair a damaged PDF and recover data from corrupt files.",
    category: "optimize",
    glyph: "✚",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "ocr",
    title: "OCR PDF",
    description: "Convert scanned PDFs into searchable and selectable documents.",
    category: "optimize",
    glyph: "OCR",
    accept: `${PDF_ACCEPT},${IMAGE_ACCEPT}`,
    acceptLabel: "scanned PDF or images",
    multiple: false,
  },
  {
    id: "jpg-to-pdf",
    title: "JPG to PDF",
    description: "Convert JPG, PNG and WebP images to PDF. Adjust orientation and margins.",
    category: "convert-to",
    glyph: "JPG",
    accept: IMAGE_ACCEPT,
    acceptLabel: "images",
    multiple: true,
  },
  {
    id: "word-to-pdf",
    title: "Word to PDF",
    description: "Make DOCX files easy to read by converting them to PDF.",
    category: "convert-to",
    glyph: "W",
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    acceptLabel: "DOCX files",
    multiple: true,
  },
  {
    id: "powerpoint-to-pdf",
    title: "PowerPoint to PDF",
    description: "Make PPTX slideshows easy to view by converting them to PDF.",
    category: "convert-to",
    glyph: "P",
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    acceptLabel: "PPTX files",
    multiple: true,
  },
  {
    id: "excel-to-pdf",
    title: "Excel to PDF",
    description: "Make Excel spreadsheets easy to read by converting them to PDF.",
    category: "convert-to",
    glyph: "X",
    accept: ".xlsx,.xls,.csv,.ods",
    acceptLabel: "XLSX, XLS, CSV files",
    multiple: true,
  },
  {
    id: "html-to-pdf",
    title: "HTML to PDF",
    description: "Convert HTML pages to PDF. Paste markup or drop an .html file.",
    category: "convert-to",
    glyph: "</>",
    accept: ".html,.htm,text/html",
    acceptLabel: "HTML file",
    multiple: false,
  },
  {
    id: "pdf-to-jpg",
    title: "PDF to JPG",
    description: "Convert each PDF page into a JPG image.",
    category: "convert-from",
    glyph: "JPG",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "pdf-to-word",
    title: "PDF to Word",
    description: "Easily convert your PDF files into editable DOCX documents.",
    category: "convert-from",
    glyph: "W",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "pdf-to-powerpoint",
    title: "PDF to PowerPoint",
    description: "Turn your PDF files into easy to edit PPTX slideshows.",
    category: "convert-from",
    glyph: "P",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "pdf-to-excel",
    title: "PDF to Excel",
    description: "Pull data straight from PDFs into Excel spreadsheets.",
    category: "convert-from",
    glyph: "X",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "pdf-to-pdfa",
    title: "PDF to PDF/A",
    description: "Transform your PDF to PDF/A, the ISO-standardized version for archiving.",
    category: "convert-from",
    glyph: "A",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "rotate",
    title: "Rotate PDF",
    description: "Rotate your PDFs the way you need them. Rotate all or just some pages.",
    category: "edit",
    glyph: "↻",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "page-numbers",
    title: "Add page numbers",
    description: "Add page numbers into PDFs with ease. Choose position, format and size.",
    category: "edit",
    glyph: "#",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "watermark",
    title: "Add watermark",
    description: "Stamp an image or text over your PDF. Choose typography, transparency and position.",
    category: "edit",
    glyph: "≋",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF files",
    multiple: true,
  },
  {
    id: "crop",
    title: "Crop PDF",
    description: "Crop margins of PDF documents or select specific areas to keep.",
    category: "edit",
    glyph: "⌗",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "edit",
    title: "Edit PDF",
    description: "Add text, images, shapes or freehand annotations to a PDF document.",
    category: "edit",
    glyph: "✎",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "unlock",
    title: "Unlock PDF",
    description: "Remove PDF password security so you can use your PDFs as you want.",
    category: "security",
    glyph: "⊙",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "protect",
    title: "Protect PDF",
    description: "Encrypt PDF documents with a password to prevent unauthorized access.",
    category: "security",
    glyph: "🔒",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "sign",
    title: "Sign PDF",
    description: "Draw, type or upload your signature and place it anywhere on the document.",
    category: "security",
    glyph: "✍",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "redact",
    title: "Redact PDF",
    description: "Permanently remove sensitive text and graphics from your PDF.",
    category: "security",
    glyph: "▬",
    accept: PDF_ACCEPT,
    acceptLabel: "PDF file",
    multiple: false,
  },
  {
    id: "compare",
    title: "Compare PDF",
    description: "Show a side-by-side comparison and spot text changes between two versions.",
    category: "security",
    glyph: "⇄",
    accept: PDF_ACCEPT,
    acceptLabel: "two PDF files",
    multiple: true,
  },
];

export function getTool(id: string | null | undefined): ToolDef | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
