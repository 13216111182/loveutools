"use client";

import type { ReactNode } from "react";
import { usePagePreview } from "./hooks";

export function PageThumb({
  file,
  index,
  rotation = 0,
  label,
  state = "normal",
  onClick,
  actions,
  dragProps,
}: {
  file: File;
  /** Zero-based page index, or null for an inserted blank page. */
  index: number | null;
  rotation?: number;
  label: string;
  state?: "normal" | "selected" | "removed";
  onClick?: () => void;
  actions?: ReactNode;
  dragProps?: React.HTMLAttributes<HTMLDivElement> & { draggable?: boolean };
}) {
  const preview = usePagePreview(index === null ? null : file, index ?? 0, 150);

  return (
    <div {...dragProps} className={`group relative flex flex-col items-center gap-1.5 ${dragProps?.className ?? ""}`}>
      <div
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(event) => {
          if (onClick && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onClick();
          }
        }}
        className={`relative flex h-[150px] w-full items-center justify-center overflow-hidden rounded-md bg-white p-2 transition ${
          onClick ? "cursor-pointer" : ""
        } ${
          state === "selected"
            ? "ring-3 ring-mint"
            : state === "removed"
              ? "ring-3 ring-red-500"
              : "ring-1 ring-black/10 hover:ring-mint/60"
        }`}
      >
        {index === null ? (
          <div
            className="flex h-[120px] w-[88px] items-center justify-center border border-dashed border-black/15 bg-white text-[10px] font-bold text-ink-muted"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            Blank
          </div>
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt={label}
            draggable={false}
            className="max-h-[134px] max-w-full object-contain shadow-[0_2px_8px_rgba(18,20,29,0.15)] transition-transform duration-200"
            style={{ transform: `rotate(${rotation}deg)`, maxWidth: rotation % 180 ? "134px" : undefined }}
          />
        ) : (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-mint/30 border-t-mint" aria-hidden />
        )}
        {state === "removed" && (
          <span className="absolute inset-0 flex items-center justify-center bg-red-500/15 text-3xl font-black text-red-600">
            ✕
          </span>
        )}
        {state === "selected" && (
          <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-mint text-[11px] font-black text-white">
            ✓
          </span>
        )}
        {actions && (
          <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-black/45 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            {actions}
          </div>
        )}
      </div>
      <span className="text-[11px] font-bold text-ink-muted">{label}</span>
    </div>
  );
}

export function ThumbGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid max-h-[460px] grid-cols-2 gap-3 overflow-auto p-1 sm:grid-cols-4 lg:grid-cols-5">
      {children}
    </div>
  );
}

export function ThumbAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-sm font-bold text-ink shadow transition hover:bg-mint hover:text-white"
    >
      {children}
    </button>
  );
}
