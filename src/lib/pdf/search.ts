import type { Overlay } from "./edit";
import { getViewerDoc } from "./viewerCache";

/**
 * Finds every occurrence of `query` and returns boxes in displayed-page fractions.
 * Matches inside a text run are approximated by character proportion.
 */
export async function findTextBoxes(file: File, query: string, caseSensitive = false): Promise<Overlay[]> {
  const needle = caseSensitive ? query : query.toLowerCase();
  if (!needle.trim()) return [];
  const doc = await getViewerDoc(file);
  const boxes: Overlay[] = [];

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    for (const item of content.items) {
      if (!("str" in item) || !item.str) continue;
      const haystack = caseSensitive ? item.str : item.str.toLowerCase();
      let from = 0;
      let at = haystack.indexOf(needle, from);
      while (at !== -1) {
        const [a, b, c, d, e, f] = item.transform;
        const fontHeight = Math.hypot(c, d) || Math.hypot(a, b);
        const length = item.str.length || 1;
        const startRatio = at / length;
        const endRatio = (at + needle.length) / length;
        const dirX = Math.hypot(a, b) ? a / Math.hypot(a, b) : 1;
        const dirY = Math.hypot(a, b) ? b / Math.hypot(a, b) : 0;
        const x1 = e + dirX * item.width * startRatio;
        const y1 = f + dirY * item.width * startRatio;
        const x2 = e + dirX * item.width * endRatio;
        const y2 = f + dirY * item.width * endRatio;
        const corners = [
          [x1, y1 - fontHeight * 0.25],
          [x2, y2 - fontHeight * 0.25],
          [x1 - dirY * fontHeight, y1 + dirX * fontHeight],
          [x2 - dirY * fontHeight, y2 + dirX * fontHeight],
        ].map(([x, y]) => viewport.convertToViewportPoint(x, y));
        const xs = corners.map((point) => point[0]);
        const ys = corners.map((point) => point[1]);
        const left = Math.min(...xs);
        const top = Math.min(...ys);
        boxes.push({
          id: `find-${n}-${boxes.length}-${Date.now()}`,
          page: n - 1,
          kind: "rect",
          x: left / viewport.width,
          y: top / viewport.height,
          w: (Math.max(...xs) - left) / viewport.width,
          h: (Math.max(...ys) - top) / viewport.height,
          fill: "#000000",
        });
        from = at + needle.length;
        at = haystack.indexOf(needle, from);
      }
    }
  }
  return boxes;
}
