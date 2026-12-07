"use client";

import { useState } from "react";

export default function CompareSlider() {
  const [pos, setPos] = useState(55);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[16px] bg-[#e8eaef] shadow-[0_8px_8px_-4px_rgba(18,20,29,0.03),0_20px_24px_-4px_rgba(18,20,29,0.08)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/compare-compressed.jpg"
          alt="Photo compressed with LiteImg to 520 KB"
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/compare-original.jpg"
            alt="Original 2.9 MB photo before compression"
            className="absolute inset-0 h-full w-full object-cover"
            draggable={false}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 z-10"
          style={{ left: `${pos}%` }}
        >
          <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white shadow-[0_0_10px_rgba(255,255,255,0.7)]" />

          <div
            className={`absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-[0_8px_24px_rgba(18,20,29,0.28)] transition-transform duration-200 ${
              dragging ? "scale-110" : "scale-100"
            }`}
          >
            <div className="flex items-center gap-0.5 text-ink">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path
                  d="M7.5 2.5L3.5 6l4 3.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path
                  d="M4.5 2.5L8.5 6l-4 3.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-5 left-5 text-left text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
          <p className="text-[11px] font-extrabold tracking-[0.14em] uppercase">Original</p>
          <p className="mt-0.5 text-lg font-bold sm:text-xl">2.9 MB</p>
        </div>
        <div className="pointer-events-none absolute right-5 bottom-5 text-right text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
          <p className="text-[11px] font-extrabold tracking-[0.14em] uppercase">LiteImg</p>
          <p className="mt-0.5 text-lg font-bold sm:text-xl">520 KB</p>
        </div>

        <input
          aria-label="Compare original and compressed"
          type="range"
          min={5}
          max={95}
          value={pos}
          onChange={(event) => setPos(Number(event.target.value))}
          onPointerDown={() => setDragging(true)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onBlur={() => setDragging(false)}
          className="absolute inset-0 z-20 cursor-ew-resize opacity-0"
        />
      </div>
      <p className="mt-5 text-center text-sm text-ink-muted">
        Drag the handle to compare. File size drops hard — the look barely changes.
      </p>
    </div>
  );
}
