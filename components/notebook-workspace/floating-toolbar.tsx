"use client";

import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Eraser01Icon,
  GeometricShapes01Icon,
  HighlighterIcon,
  LassoSelectIcon,
  PenTool02Icon,
  Redo02Icon,
  Undo02Icon,
} from "@hugeicons/core-free-icons";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  SWATCH_COLORS,
  type SwatchColorId,
  type WorkspaceDrawingTool,
} from "@/components/notebook-workspace/types";

const DRAWING_TOOLS: {
  id: WorkspaceDrawingTool;
  label: string;
  icon: typeof PenTool02Icon;
}[] = [
  { id: "pen", label: "Pen", icon: PenTool02Icon },
  { id: "highlighter", label: "Highlighter", icon: HighlighterIcon },
  { id: "eraser", label: "Eraser", icon: Eraser01Icon },
  { id: "shapes", label: "Shapes", icon: GeometricShapes01Icon },
  { id: "lasso", label: "Lasso", icon: LassoSelectIcon },
];

interface FloatingToolbarProps {
  activeDrawingTool: WorkspaceDrawingTool | null;
  activeColor: SwatchColorId;
  toastMessage: string | null;
  onSelectDrawingTool: (tool: WorkspaceDrawingTool) => void;
  onSelectColor: (color: SwatchColorId) => void;
  onUndoRedo: (action: "Undo" | "Redo") => void;
}

export function FloatingToolbar({
  activeDrawingTool,
  activeColor,
  toastMessage,
  onSelectDrawingTool,
  onSelectColor,
  onUndoRedo,
}: FloatingToolbarProps) {
  return (
    <>
      {/* Non-intrusive Toast / Badge above Floating Island */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[82px] left-1/2 z-30 -translate-x-1/2 animate-in fade-in-0 slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white shadow-lg">
            <span className="size-1.5 rounded-full bg-[#818CF8]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Bottom Floating Island */}
      <div
        role="toolbar"
        aria-label="Drawing toolbar"
        className="fixed bottom-6 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[#E5E7EB] bg-[#FFFFFF]/90 px-2.5 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.04)] backdrop-blur-md"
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
                      : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                  )}
                >
                  <HugeiconsIcon
                    icon={tool.icon}
                    size={18}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8}>
                  {tool.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="mx-1.5 h-5 w-px shrink-0 bg-[#E5E7EB]"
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
                      ? "ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-[#FFFFFF]"
                      : "ring-1 ring-black/10"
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
          className="mx-1.5 h-5 w-px shrink-0 bg-[#E5E7EB]"
        />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={() => onUndoRedo("Undo")}
              aria-label="Undo"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none"
            >
              <HugeiconsIcon icon={Undo02Icon} size={18} strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8}>
              Undo
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={() => onUndoRedo("Redo")}
              aria-label="Redo"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none"
            >
              <HugeiconsIcon icon={Redo02Icon} size={18} strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8}>
              Redo
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </>
  );
}
