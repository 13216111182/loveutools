import type { Metadata } from "next";
import PdfHome from "@/components/pdf/PdfHome";

export const metadata: Metadata = {
  title: "LitePDF – Free Online PDF Tools: Merge, Split, Compress, Convert & Sign",
  description:
    "Every tool you need to work with PDFs, free and private: merge, split, compress, convert to and from Word, Excel, PowerPoint and JPG, rotate, watermark, unlock, protect, sign and redact — right in your browser.",
};

export default function PdfPage() {
  return <PdfHome />;
}
