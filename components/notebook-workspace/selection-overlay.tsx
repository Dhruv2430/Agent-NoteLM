"use client";

import React from "react";

export type ResizeHandleDirection =
  | "nw"
  | "n"
  | "ne"
  | "e"
  | "se"
  | "s"
  | "sw"
  | "w";

const HANDLES: {
  dir: ResizeHandleDirection;
  top: string;
  left: string;
  cursor: string;
  isCorner: boolean;
}[] = [
  { dir: "nw", top: "0%", left: "0%", cursor: "nwse-resize", isCorner: true },
  { dir: "n", top: "0%", left: "50%", cursor: "ns-resize", isCorner: false },
  { dir: "ne", top: "0%", left: "100%", cursor: "nesw-resize", isCorner: true },
  { dir: "e", top: "50%", left: "100%", cursor: "ew-resize", isCorner: false },
  { dir: "se", top: "100%", left: "100%", cursor: "nwse-resize", isCorner: true },
  { dir: "s", top: "100%", left: "50%", cursor: "ns-resize", isCorner: false },
  { dir: "sw", top: "100%", left: "0%", cursor: "nesw-resize", isCorner: true },
  { dir: "w", top: "50%", left: "0%", cursor: "ew-resize", isCorner: false },
];

interface SelectionOverlayProps {
  zoom: number;
  showHandles: boolean;
  cornersOnly?: boolean;
  onStartResize: (
    event: React.PointerEvent<HTMLButtonElement>,
    direction: ResizeHandleDirection
  ) => void;
}

export function SelectionOverlay({
  zoom,
  showHandles,
  cornersOnly = false,
  onStartResize,
}: SelectionOverlayProps) {
  const safeZoom = Math.max(0.25, zoom);
  const borderWidth = 1.5 / safeZoom;
  const handleSize = 10 / safeZoom;
  const handleBorder = 1.5 / safeZoom;

  const visibleHandles = cornersOnly
    ? HANDLES.filter((h) => h.isCorner)
    : HANDLES;

  return (
    <div
      aria-hidden="true"
      style={{
        borderWidth: `${borderWidth}px`,
      }}
      className="pointer-events-none absolute inset-0 z-20 rounded-[2px] border-solid border-[#4F46E5] dark:border-indigo-400"
    >
      {showHandles &&
        visibleHandles.map((h) => (
          <button
            key={h.dir}
            type="button"
            tabIndex={-1}
            aria-label={`Resize ${h.dir}`}
            onPointerDown={(event) => {
              event.stopPropagation();
              onStartResize(event, h.dir);
            }}
            style={{
              top: h.top,
              left: h.left,
              width: `${handleSize}px`,
              height: `${handleSize}px`,
              borderWidth: `${handleBorder}px`,
              cursor: h.cursor,
              transform: "translate(-50%, -50%)",
            }}
            className="pointer-events-auto absolute rounded-[2px] border-solid border-[#4F46E5] bg-white shadow-xs transition-transform hover:scale-110 dark:border-indigo-400 dark:bg-zinc-900"
          />
        ))}
    </div>
  );
}
