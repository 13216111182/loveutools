import { decodePDFRawStream, PDFArray, PDFName, PDFNumber, PDFRawStream } from "@cantoo/pdf-lib";

function filterNames(filter: unknown): string[] {
  if (filter instanceof PDFName) return [filter.decodeText()];
  if (filter instanceof PDFArray) {
    const names: string[] = [];
    for (let i = 0; i < filter.size(); i++) {
      const item = filter.lookup(i);
      if (item instanceof PDFName) names.push(item.decodeText());
    }
    return names;
  }
  return [];
}

function componentsOf(colorSpace: unknown): number | null {
  if (colorSpace instanceof PDFName) {
    const name = colorSpace.decodeText();
    if (name === "DeviceRGB" || name === "CalRGB") return 3;
    if (name === "DeviceGray" || name === "CalGray") return 1;
    return null;
  }
  if (colorSpace instanceof PDFArray && colorSpace.size() >= 2) {
    const kind = colorSpace.lookup(0);
    if (kind instanceof PDFName && kind.decodeText() === "ICCBased") {
      const profile = colorSpace.lookup(1);
      if (profile instanceof PDFRawStream) {
        const n = profile.dict.lookup(PDFName.of("N"));
        if (n instanceof PDFNumber && (n.asNumber() === 3 || n.asNumber() === 1)) return n.asNumber();
      }
    }
  }
  return null;
}

export function imageSize(stream: PDFRawStream): { width: number; height: number } {
  const width = stream.dict.lookup(PDFName.of("Width"));
  const height = stream.dict.lookup(PDFName.of("Height"));
  return {
    width: width instanceof PDFNumber ? width.asNumber() : 0,
    height: height instanceof PDFNumber ? height.asNumber() : 0,
  };
}

/**
 * Decodes an image XObject into a canvas. Supports JPEG (DCTDecode) and 8-bit
 * RGB/Gray Flate images without predictors; returns null for anything else.
 */
export async function decodeImageToCanvas(stream: PDFRawStream): Promise<HTMLCanvasElement | null> {
  const { width, height } = imageSize(stream);
  if (!width || !height) return null;
  const dict = stream.dict;
  const filters = filterNames(dict.lookup(PDFName.of("Filter")));
  const filterName = filters.find((name) => name === "DCTDecode" || name === "FlateDecode") ?? null;
  const components = componentsOf(dict.lookup(PDFName.of("ColorSpace")));
  if (!components) return null;
  if (dict.has(PDFName.of("Decode"))) return null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  if (filterName === "DCTDecode" && !stream.transform) {
    const bitmap = await createImageBitmap(new Blob([stream.contents as BlobPart], { type: "image/jpeg" }));
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return canvas;
  }

  if (filterName === "FlateDecode" && !dict.has(PDFName.of("DecodeParms"))) {
    const bpc = dict.lookup(PDFName.of("BitsPerComponent"));
    if (!(bpc instanceof PDFNumber) || bpc.asNumber() !== 8) return null;
    const raw = decodePDFRawStream(stream).decode();
    if (raw.length < width * height * components) return null;
    const pixels = ctx.createImageData(width, height);
    for (let i = 0, p = 0; i < width * height; i++, p += components) {
      const o = i * 4;
      if (components === 3) {
        pixels.data[o] = raw[p];
        pixels.data[o + 1] = raw[p + 1];
        pixels.data[o + 2] = raw[p + 2];
      } else {
        pixels.data[o] = pixels.data[o + 1] = pixels.data[o + 2] = raw[p];
      }
      pixels.data[o + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  }
  return null;
}
