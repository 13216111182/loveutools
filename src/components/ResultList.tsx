"use client";

import type { CompressResult } from "@/lib/compress";
import { formatBytes } from "@/lib/compress";

type Props = {
  results: CompressResult[];
  busy: boolean;
  onDownloadAll: () => void;
  onClear: () => void;
};

export default function ResultList({ results, busy, onDownloadAll, onClear }: Props) {
  if (results.length === 0 && !busy) return null;

  const totalOriginal = results.reduce((sum, item) => sum + item.originalSize, 0);
  const totalCompressed = results.reduce((sum, item) => sum + item.compressedSize, 0);
  const totalSaved =
    totalOriginal === 0 ? 0 : Math.max(0, (1 - totalCompressed / totalOriginal) * 100);

  return (
    <div className="mt-4 border-t border-white/12 pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-white">
          {busy ? "Compressing…" : `${results.length} image${results.length > 1 ? "s" : ""} ready`}
          {!busy && results.length > 0 && (
            <span className="ml-2 font-bold text-mint">saved {totalSaved.toFixed(0)}%</span>
          )}
        </p>
        {results.length > 0 && (
          <div className="inline-flex min-w-[11.5rem] overflow-hidden rounded-md bg-mint">
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-mint-dark hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onDownloadAll}
              className="cursor-pointer px-3 py-1.5 text-xs font-bold text-white transition hover:bg-mint-dark"
            >
              Download all
            </button>
          </div>
        )}
      </div>

      <ul className="max-h-64 space-y-2 overflow-auto pr-1">
        {results.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3 rounded-md border border-white/10 bg-white/10 px-3 py-2 backdrop-blur-sm"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.previewUrl}
              alt=""
              className="h-12 w-12 rounded-md object-cover ring-1 ring-white/20"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {item.compressedFile.name}
              </p>
              <p className="text-xs text-white/65">
                {formatBytes(item.originalSize)} → {formatBytes(item.compressedSize)}
                <span className="ml-1 font-semibold text-mint">
                  −{item.savedRatio.toFixed(0)}%
                </span>
              </p>
            </div>
            <a
              href={item.previewUrl}
              download={item.compressedFile.name}
              className="shrink-0 cursor-pointer rounded-md bg-mint px-3 py-1.5 text-xs font-bold text-white transition hover:bg-mint-dark"
            >
              Download
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
