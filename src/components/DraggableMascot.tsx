"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Point = { x: number; y: number };
type PlacePreset = "bottom-left" | "left" | "right";
type BoundsMode = "host" | "viewport";

type Props = {
  src: string;
  size?: number;
  label?: string | null;
  ariaLabel?: string;
  place?: PlacePreset;
  /** host = stay inside offsetParent; viewport = drag across the whole screen */
  bounds?: BoundsMode;
  /** When false, mascot stays at its placed position */
  draggable?: boolean;
  /** Soft bobbing motion; default on for draggable mascots */
  animate?: boolean;
  className?: string;
  priority?: boolean;
};

function resolveHostPlace(preset: PlacePreset, host: DOMRect, size: number): Point {
  if (preset === "right") {
    return {
      x: Math.max(0, host.width - size - 4),
      y: Math.max(12, host.height * 0.58 - size / 2),
    };
  }
  if (preset === "left") {
    // Peek just outside the upload card's left edge, aligned with the dropzone
    return {
      x: -Math.round(size * 0.52),
      y: Math.max(8, host.height - size - 18),
    };
  }
  return {
    x: 10,
    y: Math.max(12, host.height - size - 20),
  };
}

function resolveViewportPlace(preset: PlacePreset, size: number): Point {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (preset === "right") {
    // Default: bottom-right of the screen, peeking beside the upload card
    return {
      x: Math.max(8, w - size - (w < 640 ? 8 : 20)),
      y: Math.max(72, h - size - (w < 640 ? 16 : 28)),
    };
  }
  if (preset === "left") {
    return {
      x: 8,
      y: Math.max(72, h * 0.35 - size / 2),
    };
  }
  return {
    x: Math.max(12, w * 0.5 - 420),
    y: Math.max(72, h - size - 48),
  };
}

function clamp(
  point: Point,
  size: number,
  width: number,
  height: number,
  /** Allow the mascot to hang outside the host (e.g. beside the upload card) */
  hang = 0,
): Point {
  return {
    x: Math.min(Math.max(-hang, point.x), Math.max(-hang, width - size + hang)),
    y: Math.min(Math.max(0, point.y), Math.max(0, height - size)),
  };
}

export default function DraggableMascot({
  src,
  size = 112,
  label = "Drag me",
  ariaLabel = "Draggable LiteImg mascot",
  place = "bottom-left",
  bounds = "host",
  draggable = true,
  animate,
  className = "",
  priority = false,
}: Props) {
  const shouldAnimate = animate ?? draggable;
  const shellRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const moved = useRef(false);
  const offset = useRef<Point>({ x: 0, y: 0 });
  const sizeRef = useRef(size);
  const posRef = useRef<Point | null>(null);
  const [pos, setPos] = useState<Point | null>(null);
  const [lifted, setLifted] = useState(false);
  const [box, setBox] = useState(size);

  sizeRef.current = box;

  const updatePos = (next: Point) => {
    posRef.current = next;
    setPos(next);
  };

  useEffect(() => {
    const layout = () => {
      const nextSize =
        window.innerWidth < 640
          ? Math.round(size * (bounds === "viewport" ? 0.72 : 0.7))
          : window.innerWidth < 1024 && bounds === "viewport"
            ? Math.round(size * 0.88)
            : size;
      setBox(nextSize);
      sizeRef.current = nextSize;
      const hang = place === "left" && bounds === "host" ? Math.round(nextSize * 0.55) : 0;

      // Keep user-dragged position on resize; only place initially.
      if (moved.current && posRef.current) {
        const host = shellRef.current?.offsetParent as HTMLElement | null;
        const width =
          bounds === "viewport" ? window.innerWidth : (host?.clientWidth ?? window.innerWidth);
        const height =
          bounds === "viewport" ? window.innerHeight : (host?.clientHeight ?? window.innerHeight);
        updatePos(clamp(posRef.current, nextSize, width, height, hang));
        return;
      }

      if (bounds === "viewport") {
        updatePos(
          clamp(resolveViewportPlace(place, nextSize), nextSize, window.innerWidth, window.innerHeight),
        );
        return;
      }

      const host = shellRef.current?.offsetParent as HTMLElement | null;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      updatePos(
        clamp(resolveHostPlace(place, rect, nextSize), nextSize, rect.width, rect.height, hang),
      );
    };

    layout();
    window.addEventListener("resize", layout);
    return () => window.removeEventListener("resize", layout);
  }, [place, size, bounds]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      const currentSize = sizeRef.current;

      if (bounds === "viewport") {
        updatePos(
          clamp(
            {
              x: event.clientX - offset.current.x,
              y: event.clientY - offset.current.y,
            },
            currentSize,
            window.innerWidth,
            window.innerHeight,
          ),
        );
        return;
      }

      if (!shellRef.current) return;
      const host = shellRef.current.offsetParent as HTMLElement | null;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const hang = place === "left" ? Math.round(currentSize * 0.55) : 0;
      updatePos(
        clamp(
          {
            x: event.clientX - rect.left - offset.current.x,
            y: event.clientY - rect.top - offset.current.y,
          },
          currentSize,
          rect.width,
          rect.height,
          hang,
        ),
      );
    };

    const onUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setLifted(false);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [bounds, place]);

  return (
    <div
      ref={shellRef}
      role="img"
      aria-label={ariaLabel}
      onPointerDown={(event) => {
        if (!draggable || !shellRef.current || pos === null) return;
        dragging.current = true;
        moved.current = true;
        setLifted(true);

        if (bounds === "viewport") {
          offset.current = {
            x: event.clientX - pos.x,
            y: event.clientY - pos.y,
          };
        } else {
          const host = shellRef.current.offsetParent as HTMLElement | null;
          if (!host) return;
          const rect = host.getBoundingClientRect();
          offset.current = {
            x: event.clientX - rect.left - pos.x,
            y: event.clientY - rect.top - pos.y,
          };
        }

        shellRef.current.setPointerCapture?.(event.pointerId);
        event.preventDefault();
      }}
      className={`${bounds === "viewport" ? "fixed" : "absolute"} z-50 touch-none select-none ${
        draggable ? (lifted ? "cursor-grabbing" : "cursor-grab") : "pointer-events-none"
      } ${pos ? "" : "opacity-0"} ${className}`}
      style={{
        width: box,
        height: box,
        left: pos?.x ?? 0,
        top: pos?.y ?? 0,
        transform: lifted ? "scale(1.06) rotate(-4deg)" : undefined,
        transition: lifted ? "transform 0.15s ease" : "transform 0.25s ease",
      }}
    >
      <Image
        src={src}
        alt=""
        width={696}
        height={951}
        sizes={`${box}px`}
        draggable={false}
        unoptimized
        className={`h-full w-full object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.38)] [image-rendering:auto] ${
          shouldAnimate && !lifted ? "animate-float" : ""
        }`}
        priority={priority}
      />
      {draggable && label ? (
        <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-black/45 px-2.5 py-0.5 text-[9px] font-bold tracking-wide text-white/85 whitespace-nowrap backdrop-blur-sm">
          {label}
        </span>
      ) : null}
    </div>
  );
}
