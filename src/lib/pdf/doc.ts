import { EncryptedPDFError, PDFDocument } from "@cantoo/pdf-lib";
import { openPdf, PasswordRequiredError } from "./pdfjs";

/**
 * Loads a PDF for editing. Files that are only owner-protected (no open password)
 * are transparently decrypted; files that need a password to open raise
 * `PasswordRequiredError` unless the right password is supplied.
 */
export async function loadPdfDoc(bytes: Uint8Array, password?: string): Promise<PDFDocument> {
  if (password !== undefined) {
    await verifyPassword(bytes, password);
    return PDFDocument.load(bytes, { password });
  }
  try {
    return await PDFDocument.load(bytes);
  } catch (error) {
    if (!(error instanceof EncryptedPDFError)) throw error;
    await verifyPassword(bytes, "");
    return PDFDocument.load(bytes, { password: "" });
  }
}

async function verifyPassword(bytes: Uint8Array, password: string) {
  const doc = await openPdf(bytes, password || undefined);
  await doc.loadingTask.destroy();
}

export async function savePdf(doc: PDFDocument): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true });
}

export { PasswordRequiredError };
