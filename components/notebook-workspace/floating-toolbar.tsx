"use client";

import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight02Icon,
  CircleIcon,
  Eraser01Icon,
  GeometricShapes01Icon,
  HighlighterIcon,
  LassoSelectIcon,
  PenTool02Icon,
  Redo02Icon,
  SolidLine01Icon,
  Square01Icon,
  Undo02Icon,
} from "@hugeicons/core-free-icons";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  SHAPE_FILL_COLORS,
  SHAPE_STROKE_COLORS,
  SWATCH_COLORS,
  type ShapeKind,
  type SwatchColorId,
  type WorkspaceDrawingTool,
} from "@/components/notebook-workspace/types";

const DRAWING_TOOLS: {
  id: WorkspaceDrawingTool;
  label: string;
  shortcut?: string;
  icon: typeof PenTool02Icon;
}[] = [
  { id: "pen", label: "Pen", icon: PenTool02Icon },
  { id: "highlighter", label: "Highlighter", icon: HighlighterIcon },
  { id: "eraser", label: "Eraser", icon: Eraser01Icon },
  { id: "shapes", label: "Shapes", shortcut: "S", icon: GeometricShapes01Icon },
  { id: "lasso", label: "Lasso", shortcut: "L", icon: LassoSelectIcon },
];

const SHAPE_KINDS: {
  id: ShapeKind;
  label: string;
  icon: typeof Square01Icon;
}[] = [
  { id: "rectangle", label: "Rectangle", icon: Square01Icon },
  { id: "ellipse", label: "Ellipse", icon: CircleIcon },
  { id: "line", label: "Line", icon: SolidLine01Icon },
  { id: "arrow", label: "Arrow", icon: ArrowRight02Icon },
];

interface FloatingToolbarProps {
  activeDrawingTool: WorkspaceDrawingTool | null;
  activeColor: SwatchColorId;
  activeShapeKind: ShapeKind;
  shapeStrokeColor: string;
  shapeFillColor: string;
  shapeStrokeWidth: number;
  canUndo: boolean;
  canRedo: boolean;
  uploadProgress: { fileName: string; percent: number } | null;
  toastMessage: string | null;
  onSelectDrawingTool: (tool: WorkspaceDrawingTool) => void;
  onSelectColor: (color: SwatchColorId) => void;
  onSelectShapeKind: (kind: ShapeKind) => void;
  onChangeShapeStrokeColor: (color: string) => void;
  onChangeShapeFillColor: (color: string) => void;
  onChangeShapeStrokeWidth: (width: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function FloatingToolbar({
  activeDrawingTool,
  activeColor,
  activeShapeKind,
  shapeStrokeColor,
  shapeFillColor,
  shapeStrokeWidth,
  canUndo,
  canRedo,
  uploadProgress,
  toastMessage,
  onSelectDrawingTool,
  onSelectColor,
  onSelectShapeKind,
  onChangeShapeStrokeColor,
  onChangeShapeFillColor,
  onChangeShapeStrokeWidth,
  onUndo,
  onRedo,
}: FloatingToolbarProps) {
  const showShapeBar = activeDrawingTool === "shapes";
  const isLinearShape = activeShapeKind === "line" || activeShapeKind === "arrow";

  return (
    <>
      {/* Upload Progress Pill */}
      {uploadProgress && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[86px] left-1/2 z-30 -translate-x-1/2"
        >
          <div className="flex items-center gap-2.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111827] shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
            <Spinner className="size-3.5 text-[#4F46E5] dark:text-indigo-400" />
            <span className="max-w-[160px] truncate">
              Uploading {uploadProgress.fileName}
            </span>
            <span className="font-mono text-[11px] text-[#4F46E5] tabular-nums dark:text-indigo-400">
              {uploadProgress.percent}%
            </span>
          </div>
        </div>
      )}

      {/* Non-intrusive Toast / Badge above Floating Island */}
      {!uploadProgress && toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[86px] left-1/2 z-30 -translate-x-1/2 animate-in fade-in-0 slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            <span className="size-1.5 rounded-full bg-[#818CF8]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Shape Sub-tool Bar when Shapes is Active */}
      {showShapeBar && (
        <div
          role="toolbar"
          aria-label="Shape options"
          className="fixed bottom-[78px] left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-[#E5E7EB] bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95"
        >
          <div className="flex items-center gap-0.5">
            {SHAPE_KINDS.map((shape) => {
              const active = activeShapeKind === shape.id;
              return (
                <Tooltip key={shape.id}>
                  <TooltipTrigger
                    type="button"
                    aria-label={shape.label}
                    aria-pressed={active}
                    onClick={() => onSelectShapeKind(shape.id)}
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full transition-colors",
                      active
                        ? "bg-[#4F46E5] text-white"
                        : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    )}
                  >
                    <HugeiconsIcon
                      icon={shape.icon}
                      size={15}
                      strokeWidth={active ? 2 : 1.75}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={8}>
                    {shape.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />

          {/* Stroke Colors */}
          <div className="flex items-center gap-1" title="Stroke color">
            {SHAPE_STROKE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Stroke ${c.label}`}
                onClick={() => onChangeShapeStrokeColor(c.id)}
                style={{ backgroundColor: c.id }}
                className={cn(
                  "size-4 shrink-0 rounded-full transition-transform hover:scale-110",
                  shapeStrokeColor === c.id
                    ? "ring-2 ring-[#4F46E5] ring-offset-1 dark:ring-indigo-400"
                    : "ring-1 ring-black/15"
                )}
              />
            ))}
          </div>

          {!isLinearShape && (
            <>
              <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
              {/* Fill Colors */}
              <div className="flex items-center gap-1" title="Fill color">
                {SHAPE_FILL_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Fill ${c.label}`}
                    onClick={() => onChangeShapeFillColor(c.id)}
                    style={{
                      backgroundColor:
                        c.id === "transparent" ? "transparent" : c.id,
                    }}
                    className={cn(
                      "size-4 shrink-0 rounded-full border border-[#D1D5DB] transition-transform hover:scale-110 dark:border-zinc-600",
                      c.id === "transparent" &&
                        "bg-[linear-gradient(135deg,transparent_45%,#EF4444_45%,#EF4444_55%,transparent_55%)]",
                      shapeFillColor === c.id &&
                        "ring-2 ring-[#4F46E5] ring-offset-1 dark:ring-indigo-400"
                    )}
                  />
                ))}
              </div>
            </>
          )}

          <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />

          <select
            aria-label="Shape stroke width"
            value={shapeStrokeWidth}
            onChange={(e) => onChangeShapeStrokeWidth(Number(e.target.value))}
            className="h-6 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-1.5 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {[1, 2, 3, 4, 6].map((w) => (
              <option key={w} value={w}>
                {w}px
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Bottom Floating Island */}
      <div
        role="toolbar"
        aria-label="Drawing toolbar"
        className="fixed bottom-6 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[#E5E7EB] bg-[#FFFFFF]/90 px-2.5 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.04)] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/90"
      >
        {/* Drawing Tools */}
        <div className="flex items-center gap-0.5">
          {DRAWING_TOOLS.map((tool) => {
            const isActive = activeDrawingTool === tool.id;
            return (
              <Tooltip key={tool.id}>
                <TooltipTrigger
                  type="button"
                  onClick={() => onSelectDrawingTool(tool.id)}
                  aria-label={tool.label}
                  aria-pressed={isActive}
                  className={cn(
                    "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                    isActive
                      ? "bg-[#4F46E5] text-white shadow-xs"
                      : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  )}
                >
                  <HugeiconsIcon
                    icon={tool.icon}
                    size={18}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8}>
                  {tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="mx-1.5 h-5 w-px shrink-0 bg-[#E5E7EB] dark:bg-zinc-700"
        />

        {/* 3 Color Swatches (Black, Blue, Red) */}
        <div
          role="group"
          aria-label="Ink colors"
          className="flex items-center gap-2 px-1"
        >
          {SWATCH_COLORS.map((swatch) => {
            const isSelected = activeColor === swatch.id;
            return (
              <Tooltip key={swatch.id}>
                <TooltipTrigger
                  type="button"
                  onClick={() => onSelectColor(swatch.id)}
                  aria-label={swatch.label}
                  aria-pressed={isSelected}
                  style={{ backgroundColor: swatch.hex }}
                  className={cn(
                    "size-5 shrink-0 rounded-full transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 focus-visible:outline-none",
                    isSelected
                      ? "ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-[#FFFFFF] dark:ring-offset-zinc-900"
                      : "ring-1 ring-black/10 dark:ring-white/20"
                  )}
                />
                <TooltipContent side="top" sideOffset={8}>
                  {swatch.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="mx-1.5 h-5 w-px shrink-0 bg-[#E5E7EB] dark:bg-zinc-700"
        />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <HugeiconsIcon icon={Undo02Icon} size={18} strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8}>
              Undo (⌘Z)
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <HugeiconsIcon icon={Redo02Icon} size={18} strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8}>
              Redo (⌘⇧Z)
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </>
  );
}
