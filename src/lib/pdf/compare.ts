export type DiffRow =
  | { kind: "same"; left: string; right: string; leftNo: number; rightNo: number }
  | { kind: "removed"; left: string; leftNo: number }
  | { kind: "added"; right: string; rightNo: number }
  | { kind: "changed"; left: string; right: string; leftNo: number; rightNo: number };

const normalize = (line: string) => line.replace(/\s+/g, " ").trim().toLowerCase();

/** Line-level LCS diff; adjacent remove/add pairs are reported as "changed". */
export function diffLines(a: string[], b: string[]): DiffRow[] {
  const n = a.length;
  const m = b.length;
  if (n * m > 30_000_000) throw new Error("These documents are too large to compare in the browser.");
  const na = a.map(normalize);
  const nb = b.map(normalize);
  const width = m + 1;
  const table = new Uint32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i * width + j] =
        na[i] === nb[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const raw: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (na[i] === nb[j]) {
      raw.push({ kind: "same", left: a[i], right: b[j], leftNo: i + 1, rightNo: j + 1 });
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      raw.push({ kind: "removed", left: a[i], leftNo: i + 1 });
      i++;
    } else {
      raw.push({ kind: "added", right: b[j], rightNo: j + 1 });
      j++;
    }
  }
  while (i < n) raw.push({ kind: "removed", left: a[i], leftNo: ++i });
  while (j < m) raw.push({ kind: "added", right: b[j], rightNo: ++j });

  const rows: DiffRow[] = [];
  for (let k = 0; k < raw.length; k++) {
    const current = raw[k];
    const next = raw[k + 1];
    if (current.kind === "removed" && next?.kind === "added") {
      rows.push({ kind: "changed", left: current.left, right: next.right, leftNo: current.leftNo, rightNo: next.rightNo });
      k++;
    } else {
      rows.push(current);
    }
  }
  return rows;
}

/** Word-level diff used to highlight the exact changes inside a "changed" row. */
export function diffWords(left: string, right: string): { text: string; kind: "same" | "removed" | "added" }[] {
  const a = left.split(/(\s+)/);
  const b = right.split(/(\s+)/);
  const n = a.length;
  const m = b.length;
  if (n * m > 400_000) {
    return [
      { text: left, kind: "removed" },
      { text: right, kind: "added" },
    ];
  }
  const width = m + 1;
  const table = new Uint16Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const out: { text: string; kind: "same" | "removed" | "added" }[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      out.push({ text: a[i++], kind: "same" });
      j++;
    } else if (j >= m || (i < n && table[(i + 1) * width + j] >= table[i * width + j + 1])) {
      out.push({ text: a[i++], kind: "removed" });
    } else {
      out.push({ text: b[j++], kind: "added" });
    }
  }
  return out;
}
