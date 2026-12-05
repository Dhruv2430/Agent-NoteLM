"use client";

import React, { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight02Icon,
  CircleIcon,
  GeometricShapes01Icon,
  Redo02Icon,
  SolidLine01Icon,
  Square01Icon,
  StickyNote01Icon,
  Undo02Icon,
} from "@hugeicons/core-free-icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  EraserIllustration,
  HighlighterIllustration,
  LassoIllustration,
  PenIllustration,
  PencilIllustration,
} from "@/components/notebook-workspace/tool-illustrations";
import { cn } from "@/lib/utils";
import {
  ERASER_THICKNESS_OPTIONS,
  HIGHLIGHTER_COLOR_SWATCHES,
  HIGHLIGHTER_THICKNESS_OPTIONS,
  PEN_COLOR_SWATCHES,
  PEN_THICKNESS_OPTIONS,
  PENCIL_COLOR_SWATCHES,
  PENCIL_THICKNESS_OPTIONS,
  SHAPE_FILL_COLORS,
  SHAPE_STROKE_COLORS,
  STICKY_NOTE_COLORS,
  type EraserMode,
  type ShapeKind,
  type StickyColorId,
  type ToolTrayDockPosition,
  type ToolTraySettings,
  type WorkspaceDrawingTool,
} from "@/components/notebook-workspace/types";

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

type SettingsPopoverId =
  | "pen"
  | "pencil"
  | "highlighter"
  | "eraser"
  | "shapes"
  | "sticky"
  | null;

interface FloatingToolbarProps {
  activeDrawingTool: WorkspaceDrawingTool | null;
  toolSettings: ToolTraySettings;
  dockPosition: ToolTrayDockPosition;
  activeShapeKind: ShapeKind;
  shapeStrokeColor: string;
  shapeFillColor: string;
  shapeStrokeWidth: number;
  activeStickyColor: StickyColorId;
  canUndo: boolean;
  canRedo: boolean;
  uploadProgress: { fileName: string; percent: number } | null;
  toastMessage: string | null;
  onSelectDrawingTool: (tool: WorkspaceDrawingTool) => void;
  onUpdateToolSettings: <K extends keyof ToolTraySettings>(
    tool: K,
    patch: Partial<ToolTraySettings[K]>
  ) => void;
  onChangeDockPosition: (pos: ToolTrayDockPosition) => void;
  onSelectShapeKind: (kind: ShapeKind) => void;
  onChangeShapeStrokeColor: (color: string) => void;
  onChangeShapeFillColor: (color: string) => void;
  onChangeShapeStrokeWidth: (width: number) => void;
  onSelectStickyColor: (color: StickyColorId) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function FloatingToolbar({
  activeDrawingTool,
  toolSettings,
  dockPosition,
  activeShapeKind,
  shapeStrokeColor,
  shapeFillColor,
  shapeStrokeWidth,
  activeStickyColor,
  canUndo,
  canRedo,
  uploadProgress,
  toastMessage,
  onSelectDrawingTool,
  onUpdateToolSettings,
  onChangeDockPosition,
  onSelectShapeKind,
  onChangeShapeStrokeColor,
  onChangeShapeFillColor,
  onChangeShapeStrokeWidth,
  onSelectStickyColor,
  onUndo,
  onRedo,
}: FloatingToolbarProps) {
  const [openPopover, setOpenPopover] = useState<SettingsPopoverId>(null);
  const [dragState, setDragState] = useState<{
    active: boolean;
    dx: number;
    dy: number;
    hoveredZone: ToolTrayDockPosition | null;
  } | null>(null);

  const overlayBoundsRef = useRef<HTMLDivElement | null>(null);
  const dragMetaRef = useRef<{
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const isVertical = dockPosition === "left" || dockPosition === "right";
  const popoverSide: "top" | "left" | "right" =
    dockPosition === "left"
      ? "right"
      : dockPosition === "right"
        ? "left"
        : "top";

  useEffect(() => {
    function resolveDropZone(
      clientX: number,
      clientY: number
    ): ToolTrayDockPosition | null {
      const container = overlayBoundsRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      const sideZoneWidth = Math.min(180, rect.width * 0.24);
      const bottomZoneHeight = Math.min(150, rect.height * 0.24);

      if (clientX - rect.left <= sideZoneWidth) {
        return "left";
      }
      if (rect.right - clientX <= sideZoneWidth) {
        return "right";
      }
      if (rect.bottom - clientY <= bottomZoneHeight) {
        return "bottom";
      }
      return null;
    }

    function handlePointerMove(event: PointerEvent) {
      const meta = dragMetaRef.current;
      if (!meta) return;

      const dx = event.clientX - meta.startX;
      const dy = event.clientY - meta.startY;
      if (!meta.active && Math.hypot(dx, dy) < 6) {
        return;
      }

      if (!meta.active) {
        meta.active = true;
        setOpenPopover(null);
      }

      const hoveredZone = resolveDropZone(event.clientX, event.clientY);
      setDragState({
        active: true,
        dx,
        dy,
        hoveredZone,
      });
    }

    function handlePointerUp(event: PointerEvent) {
      const meta = dragMetaRef.current;
      if (!meta) return;
      dragMetaRef.current = null;

      if (meta.active) {
        const targetZone = resolveDropZone(event.clientX, event.clientY);
        if (targetZone) {
          onChangeDockPosition(targetZone);
        }
      }
      setDragState(null);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [onChangeDockPosition]);

  function startTrayDrag(event: React.PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    dragMetaRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    };
  }

  function handlePhysicalToolClick(
    toolId: "pen" | "pencil" | "highlighter" | "eraser" | "lasso"
  ) {
    if (activeDrawingTool === toolId) {
      if (toolId !== "lasso") {
        setOpenPopover((prev) => (prev === toolId ? null : toolId));
      }
    } else {
      onSelectDrawingTool(toolId);
      setOpenPopover(null);
    }
  }

  function handleShapesClick() {
    if (activeDrawingTool === "shapes") {
      setOpenPopover((prev) => (prev === "shapes" ? null : "shapes"));
    } else {
      onSelectDrawingTool("shapes");
      setOpenPopover("shapes");
    }
  }

  const stickyMeta =
    STICKY_NOTE_COLORS.find((c) => c.id === activeStickyColor) ??
    STICKY_NOTE_COLORS[0];
  const isLinearShape =
    activeShapeKind === "line" || activeShapeKind === "arrow";

  function getActiveTransformClass(
    bottomClass: string,
    leftClass: string,
    rightClass: string
  ) {
    if (dockPosition === "left") return leftClass;
    if (dockPosition === "right") return rightClass;
    return bottomClass;
  }

  const physicalTools: {
    id: "pen" | "pencil" | "highlighter" | "eraser" | "lasso";
    label: string;
    shortcut: string;
    activeClass: string;
    hoverClass: string;
    illustration: React.ReactNode;
  }[] = [
    {
      id: "pen",
      label: "Pen",
      shortcut: "P",
      activeClass: getActiveTransformClass(
        "-translate-y-3 -rotate-6",
        "translate-x-3 rotate-6",
        "-translate-x-3 -rotate-6"
      ),
      hoverClass: getActiveTransformClass(
        "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        "hover:translate-x-1.5 motion-reduce:hover:translate-x-0",
        "hover:-translate-x-1.5 motion-reduce:hover:translate-x-0"
      ),
      illustration: <PenIllustration color={toolSettings.pen.color} />,
    },
    {
      id: "pencil",
      label: "Pencil",
      shortcut: "B",
      activeClass: getActiveTransformClass(
        "-translate-y-3 -rotate-3",
        "translate-x-3 rotate-3",
        "-translate-x-3 -rotate-3"
      ),
      hoverClass: getActiveTransformClass(
        "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        "hover:translate-x-1.5 motion-reduce:hover:translate-x-0",
        "hover:-translate-x-1.5 motion-reduce:hover:translate-x-0"
      ),
      illustration: <PencilIllustration color={toolSettings.pencil.color} />,
    },
    {
      id: "highlighter",
      label: "Highlighter",
      shortcut: "H",
      activeClass: getActiveTransformClass(
        "-translate-y-3 rotate-2",
        "translate-x-3 -rotate-2",
        "-translate-x-3 rotate-2"
      ),
      hoverClass: getActiveTransformClass(
        "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        "hover:translate-x-1.5 motion-reduce:hover:translate-x-0",
        "hover:-translate-x-1.5 motion-reduce:hover:translate-x-0"
      ),
      illustration: (
        <HighlighterIllustration color={toolSettings.highlighter.color} />
      ),
    },
    {
      id: "eraser",
      label: "Eraser",
      shortcut: "E",
      activeClass: getActiveTransformClass(
        "-translate-y-3 rotate-3",
        "translate-x-3 -rotate-3",
        "-translate-x-3 rotate-3"
      ),
      hoverClass: getActiveTransformClass(
        "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        "hover:translate-x-1.5 motion-reduce:hover:translate-x-0",
        "hover:-translate-x-1.5 motion-reduce:hover:translate-x-0"
      ),
      illustration: <EraserIllustration mode={toolSettings.eraser.mode} />,
    },
    {
      id: "lasso",
      label: "Lasso",
      shortcut: "L",
      activeClass: getActiveTransformClass(
        "-translate-y-3 rotate-6",
        "translate-x-3 -rotate-6",
        "-translate-x-3 rotate-6"
      ),
      hoverClass: getActiveTransformClass(
        "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        "hover:translate-x-1.5 motion-reduce:hover:translate-x-0",
        "hover:-translate-x-1.5 motion-reduce:hover:translate-x-0"
      ),
      illustration: <LassoIllustration />,
    },
  ];

  const statusBottomClass =
    dockPosition === "bottom" ? "bottom-[102px]" : "bottom-5";

  return (
    <div
      ref={overlayBoundsRef}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      {/* Dock Drop-Zone Guides while dragging */}
      {dragState?.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          {/* Left Drop Zone */}
          <div
            className={cn(
              "absolute top-4 bottom-4 left-3 flex w-24 items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-150 sm:w-32",
              dragState.hoveredZone === "left"
                ? "border-[#4F46E5] bg-[#4F46E5]/12 text-[#4F46E5] shadow-inner dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-[#9CA3AF]/55 bg-white/40 text-[#6B7280] dark:border-zinc-600/60 dark:bg-zinc-900/40 dark:text-zinc-400"
            )}
          >
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-xs dark:bg-zinc-900/90">
              Dock Left
            </span>
          </div>

          {/* Right Drop Zone */}
          <div
            className={cn(
              "absolute top-4 right-3 bottom-4 flex w-24 items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-150 sm:w-32",
              dragState.hoveredZone === "right"
                ? "border-[#4F46E5] bg-[#4F46E5]/12 text-[#4F46E5] shadow-inner dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-[#9CA3AF]/55 bg-white/40 text-[#6B7280] dark:border-zinc-600/60 dark:bg-zinc-900/40 dark:text-zinc-400"
            )}
          >
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-xs dark:bg-zinc-900/90">
              Dock Right
            </span>
          </div>

          {/* Bottom Drop Zone */}
          <div
            className={cn(
              "absolute bottom-3 left-1/2 flex h-20 w-72 max-w-[calc(100%-220px)] -translate-x-1/2 items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-150 sm:w-96",
              dragState.hoveredZone === "bottom"
                ? "border-[#4F46E5] bg-[#4F46E5]/12 text-[#4F46E5] shadow-inner dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-[#9CA3AF]/55 bg-white/40 text-[#6B7280] dark:border-zinc-600/60 dark:bg-zinc-900/40 dark:text-zinc-400"
            )}
          >
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-xs dark:bg-zinc-900/90">
              Dock Bottom
            </span>
          </div>
        </div>
      )}

      {/* Upload Progress Pill */}
      {uploadProgress && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2",
            statusBottomClass
          )}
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

      {/* Non-intrusive Toast / Badge */}
      {!uploadProgress && toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 animate-in fade-in-0 slide-in-from-bottom-2 duration-150 motion-reduce:animate-none",
            statusBottomClass
          )}
        >
          <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            <span className="size-1.5 rounded-full bg-[#818CF8]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Dockable 3D Pencil Case Tool Tray */}
      <div
        style={
          dragState?.active
            ? {
                transform: `translate3d(${dragState.dx}px, ${dragState.dy}px, 0) scale(1.02)`,
              }
            : undefined
        }
        className={cn(
          "pointer-events-auto absolute z-30",
          !dragState?.active && "transition-all duration-200 motion-reduce:transition-none",
          dockPosition === "bottom" &&
            "bottom-3 left-1/2 max-w-[calc(100%-16px)] -translate-x-1/2 sm:bottom-5",
          dockPosition === "left" &&
            "top-1/2 left-2.5 max-h-[calc(100%-24px)] -translate-y-1/2 sm:left-4",
          dockPosition === "right" &&
            "top-1/2 right-2.5 max-h-[calc(100%-24px)] -translate-y-1/2 sm:right-4"
        )}
      >
        <div
          role="toolbar"
          aria-label="Drawing tool tray"
          aria-orientation={isVertical ? "vertical" : "horizontal"}
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (!target.closest("button, input, label, select, a")) {
              startTrayDrag(event);
            }
          }}
          className={cn(
            "relative flex rounded-[22px] border select-none",
            isVertical
              ? cn(
                  "flex-col gap-0.5 px-1.5 py-2 sm:gap-1 sm:px-2 sm:py-3",
                  dockPosition === "left" ? "items-start" : "items-end"
                )
              : "flex-row items-end gap-0.5 px-2 pt-2 pb-2 sm:gap-2 sm:px-3.5 sm:pt-2.5 sm:pb-2.5",
            isVertical
              ? "bg-gradient-to-r from-[#FFFFFF] via-[#F4F5F8] to-[#E6E9F0] dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-950"
              : "bg-gradient-to-b from-[#FFFFFF] via-[#F4F5F8] to-[#E6E9F0] dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-950",
            "border-[#D5D8DF] shadow-[0_18px_40px_rgba(17,24,39,0.16),0_6px_14px_rgba(17,24,39,0.08),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_6px_rgba(0,0,0,0.06)]",
            "dark:border-zinc-700/90 dark:shadow-[0_20px_44px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.09),inset_0_-2px_8px_rgba(0,0,0,0.5)]",
            dragState?.active && "opacity-90 shadow-2xl"
          )}
        >
          {/* Recessed Tray Lip Highlight */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute rounded-full bg-black/[0.04] dark:bg-white/[0.04]",
              isVertical
                ? cn(
                    "inset-y-3 w-1.5",
                    dockPosition === "left" ? "left-1" : "right-1"
                  )
                : "inset-x-3 bottom-1 h-1.5"
            )}
          />

          {/* Tactile Drag Handle Grip (Supports pointer drag + Arrow keys) */}
          <Tooltip>
            <TooltipTrigger
              type="button"
              onPointerDown={startTrayDrag}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  onChangeDockPosition("left");
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  onChangeDockPosition("right");
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  onChangeDockPosition("bottom");
                }
              }}
              aria-label="Drag drawing tray to left, right, or bottom edge"
              className={cn(
                "flex shrink-0 cursor-grab items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-black/[0.05] hover:text-[#4B5563] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:text-zinc-500 dark:hover:bg-white/[0.06] dark:hover:text-zinc-300",
                isVertical ? "h-5 w-full self-center" : "mb-1.5 h-8 w-4"
              )}
            >
              <TrayGripDots horizontal={isVertical} />
            </TooltipTrigger>
            <TooltipContent side={popoverSide} sideOffset={12}>
              Drag to dock left, right, or bottom
            </TooltipContent>
          </Tooltip>

          {/* 5 Physical SVG Tools (Pen, Pencil, Highlighter, Eraser, Lasso) */}
          <div
            className={cn(
              "flex",
              isVertical
                ? cn(
                    "flex-col gap-0.5 sm:gap-1",
                    dockPosition === "left" ? "items-start" : "items-end"
                  )
                : "flex-row items-end gap-0.5 sm:gap-1.5"
            )}
          >
            {physicalTools.map((tool) => {
              const isActive = activeDrawingTool === tool.id;
              const hasSettings = tool.id !== "lasso";
              const isPopoverOpen = openPopover === tool.id;

              const triggerButton = (
                <button
                  type="button"
                  onClick={() => handlePhysicalToolClick(tool.id)}
                  aria-label={`${tool.label} (${tool.shortcut})`}
                  aria-pressed={isActive}
                  className={cn(
                    "group/tool relative flex shrink-0 overflow-visible rounded-xl transition-transform duration-200 ease-out focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                    "motion-reduce:transition-none motion-reduce:transform-none",
                    isVertical
                      ? cn(
                          "h-[30px] w-[52px] items-center sm:h-[34px] sm:w-[60px]",
                          dockPosition === "left"
                            ? "justify-start"
                            : "justify-end"
                        )
                      : "h-[54px] w-[32px] items-end justify-center sm:h-[62px] sm:w-[44px]",
                    isActive ? tool.activeClass : tool.hoverClass
                  )}
                >
                  {/* Recessed Slot Shadow */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute rounded-full transition-all duration-200 motion-reduce:transition-none",
                      isVertical
                        ? cn(
                            "h-5 w-1.5",
                            dockPosition === "left" ? "left-0.5" : "right-0.5"
                          )
                        : "bottom-0.5 h-2 w-7",
                      isActive
                        ? "bg-black/25 blur-[2px] dark:bg-black/60"
                        : "bg-black/10 blur-[1px] dark:bg-black/40"
                    )}
                  />
                  <span
                    className={cn(
                      "relative z-10 flex items-center justify-center",
                      dockPosition === "left" && "origin-center rotate-90 ml-3 sm:ml-3.5",
                      dockPosition === "right" && "origin-center -rotate-90 mr-3 sm:mr-3.5"
                    )}
                  >
                    <span
                      className={cn(
                        isVertical && "scale-[0.82] sm:scale-[0.88]"
                      )}
                    >
                      {tool.illustration}
                    </span>
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute size-1.5 rounded-full bg-[#4F46E5] dark:bg-indigo-400",
                        dockPosition === "left"
                          ? "top-1/2 -left-1 -translate-y-1/2"
                          : dockPosition === "right"
                            ? "top-1/2 -right-1 -translate-y-1/2"
                            : "-bottom-1.5 left-1/2 -translate-x-1/2"
                      )}
                    />
                  )}
                </button>
              );

              if (!hasSettings) {
                return (
                  <Tooltip key={tool.id}>
                    <TooltipTrigger render={triggerButton} />
                    <TooltipContent side={popoverSide} sideOffset={14}>
                      {tool.label} ({tool.shortcut})
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return (
                <Popover
                  key={tool.id}
                  open={isPopoverOpen}
                  onOpenChange={(open) => {
                    if (!open && openPopover === tool.id) {
                      setOpenPopover(null);
                    }
                  }}
                >
                  <Tooltip>
                    <TooltipTrigger
                      render={<PopoverTrigger render={triggerButton} />}
                    />
                    <TooltipContent side={popoverSide} sideOffset={14}>
                      {isActive
                        ? `${tool.label} (${tool.shortcut}) — click for settings`
                        : `${tool.label} (${tool.shortcut})`}
                    </TooltipContent>
                  </Tooltip>

                  <PopoverContent
                    side={popoverSide}
                    align="center"
                    sideOffset={18}
                    className="w-64 rounded-2xl border border-[#E5E7EB] bg-white p-3 text-[#111827] shadow-xl ring-0 motion-reduce:animate-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    {tool.id === "pen" && (
                      <StrokeSettingsPanel
                        title="Pen"
                        color={toolSettings.pen.color}
                        thickness={toolSettings.pen.thickness}
                        swatches={PEN_COLOR_SWATCHES}
                        thicknessOptions={PEN_THICKNESS_OPTIONS}
                        onColorChange={(color) =>
                          onUpdateToolSettings("pen", { color })
                        }
                        onThicknessChange={(thickness) =>
                          onUpdateToolSettings("pen", { thickness })
                        }
                      />
                    )}

                    {tool.id === "pencil" && (
                      <StrokeSettingsPanel
                        title="Pencil"
                        color={toolSettings.pencil.color}
                        thickness={toolSettings.pencil.thickness}
                        swatches={PENCIL_COLOR_SWATCHES}
                        thicknessOptions={PENCIL_THICKNESS_OPTIONS}
                        onColorChange={(color) =>
                          onUpdateToolSettings("pencil", { color })
                        }
                        onThicknessChange={(thickness) =>
                          onUpdateToolSettings("pencil", { thickness })
                        }
                      />
                    )}

                    {tool.id === "highlighter" && (
                      <StrokeSettingsPanel
                        title="Highlighter"
                        color={toolSettings.highlighter.color}
                        thickness={toolSettings.highlighter.thickness}
                        opacity={toolSettings.highlighter.opacity}
                        swatches={HIGHLIGHTER_COLOR_SWATCHES}
                        thicknessOptions={HIGHLIGHTER_THICKNESS_OPTIONS}
                        onColorChange={(color) =>
                          onUpdateToolSettings("highlighter", { color })
                        }
                        onThicknessChange={(thickness) =>
                          onUpdateToolSettings("highlighter", { thickness })
                        }
                        onOpacityChange={(opacity) =>
                          onUpdateToolSettings("highlighter", { opacity })
                        }
                      />
                    )}

                    {tool.id === "eraser" && (
                      <EraserSettingsPanel
                        mode={toolSettings.eraser.mode}
                        thickness={toolSettings.eraser.thickness}
                        onModeChange={(mode) =>
                          onUpdateToolSettings("eraser", { mode })
                        }
                        onThicknessChange={(thickness) =>
                          onUpdateToolSettings("eraser", { thickness })
                        }
                      />
                    )}
                  </PopoverContent>
                </Popover>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className={cn(
              "shrink-0 bg-[#D1D5DB] dark:bg-zinc-700",
              isVertical
                ? "my-1 h-px w-8 self-center"
                : "mx-0.5 mb-2 h-8 w-px sm:mx-1"
            )}
          />

          {/* Shapes Tool + Popover + Sticky Colour Picker */}
          <div
            className={cn(
              "flex gap-1",
              isVertical
                ? "flex-col items-center self-center"
                : "mb-0.5 flex-row items-center sm:gap-1.5"
            )}
          >
            <Popover
              open={openPopover === "shapes"}
              onOpenChange={(open) => {
                if (!open && openPopover === "shapes") setOpenPopover(null);
              }}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <PopoverTrigger
                      type="button"
                      onClick={handleShapesClick}
                      aria-label="Shapes (S)"
                      aria-pressed={activeDrawingTool === "shapes"}
                      className={cn(
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none sm:size-9",
                        activeDrawingTool === "shapes"
                          ? cn(
                              "border-[#4F46E5] bg-[#4F46E5] text-white shadow-md motion-reduce:transform-none",
                              dockPosition === "left"
                                ? "translate-x-1"
                                : dockPosition === "right"
                                  ? "-translate-x-1"
                                  : "-translate-y-1"
                            )
                          : "border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs hover:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      )}
                    />
                  }
                >
                  <HugeiconsIcon
                    icon={GeometricShapes01Icon}
                    size={17}
                    strokeWidth={1.85}
                  />
                </TooltipTrigger>
                <TooltipContent side={popoverSide} sideOffset={12}>
                  Shapes (S)
                </TooltipContent>
              </Tooltip>

              <PopoverContent
                side={popoverSide}
                align="center"
                sideOffset={16}
                className="w-64 rounded-2xl border border-[#E5E7EB] bg-white p-3 text-[#111827] shadow-xl ring-0 motion-reduce:animate-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Shapes</span>
                    <span className="font-mono text-[10px] text-[#6B7280] dark:text-zinc-400">
                      S
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {SHAPE_KINDS.map((shape) => {
                      const active = activeShapeKind === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => onSelectShapeKind(shape.id)}
                          aria-label={shape.label}
                          aria-pressed={active}
                          className={cn(
                            "flex h-9 items-center justify-center rounded-lg border transition-colors",
                            active
                              ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                              : "border-[#E5E7EB] bg-[#F8F9FA] text-[#4B5563] hover:bg-[#F3F4F6] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                          )}
                        >
                          <HugeiconsIcon
                            icon={shape.icon}
                            size={16}
                            strokeWidth={1.9}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
                      Stroke color
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {SHAPE_STROKE_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-label={`Stroke ${c.label}`}
                          onClick={() => onChangeShapeStrokeColor(c.id)}
                          style={{ backgroundColor: c.id }}
                          className={cn(
                            "size-5 rounded-full transition-transform hover:scale-110 motion-reduce:transition-none",
                            shapeStrokeColor === c.id
                              ? "ring-2 ring-[#4F46E5] ring-offset-2 dark:ring-offset-zinc-900"
                              : "ring-1 ring-black/15"
                          )}
                        />
                      ))}
                      <CustomColorSwatch
                        value={shapeStrokeColor}
                        label="Custom stroke color"
                        onChange={onChangeShapeStrokeColor}
                      />
                    </div>
                  </div>

                  {!isLinearShape && (
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
                        Fill color
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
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
                              "size-5 rounded-full border border-[#D1D5DB] transition-transform hover:scale-110 motion-reduce:transition-none dark:border-zinc-600",
                              c.id === "transparent" &&
                                "bg-[linear-gradient(135deg,transparent_45%,#EF4444_45%,#EF4444_55%,transparent_55%)]",
                              shapeFillColor === c.id &&
                                "ring-2 ring-[#4F46E5] ring-offset-2 dark:ring-offset-zinc-900"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
                      Stroke width
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 6].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => onChangeShapeStrokeWidth(w)}
                          className={cn(
                            "rounded-md px-2 py-1 text-[11px] font-semibold",
                            shapeStrokeWidth === w
                              ? "bg-[#4F46E5] text-white"
                              : "bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB] dark:bg-zinc-800 dark:text-zinc-300"
                          )}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Sticky Colours Picker */}
            <Popover
              open={openPopover === "sticky"}
              onOpenChange={(open) => setOpenPopover(open ? "sticky" : null)}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <PopoverTrigger
                      type="button"
                      aria-label="Sticky note color"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none sm:size-9 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                    />
                  }
                >
                  <span
                    style={{ backgroundColor: stickyMeta.swatch }}
                    className="flex size-5 items-center justify-center rounded-md border border-black/15 text-[#111827] shadow-2xs sm:size-6 sm:rounded-lg"
                  >
                    <HugeiconsIcon
                      icon={StickyNote01Icon}
                      size={13}
                      strokeWidth={2}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent side={popoverSide} sideOffset={12}>
                  Sticky colours
                </TooltipContent>
              </Tooltip>

              <PopoverContent
                side={popoverSide}
                align="center"
                sideOffset={16}
                className="w-52 rounded-2xl border border-[#E5E7EB] bg-white p-3 text-[#111827] shadow-xl ring-0 motion-reduce:animate-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <div className="space-y-2">
                  <span className="block text-xs font-semibold">
                    Sticky note colour
                  </span>
                  <div className="flex items-center justify-between gap-1.5">
                    {STICKY_NOTE_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`${c.label} sticky colour`}
                        onClick={() => {
                          onSelectStickyColor(c.id);
                          setOpenPopover(null);
                        }}
                        style={{ backgroundColor: c.swatch }}
                        className={cn(
                          "size-7 rounded-lg transition-transform hover:scale-110 motion-reduce:transition-none",
                          activeStickyColor === c.id
                            ? "ring-2 ring-[#4F46E5] ring-offset-2 dark:ring-offset-zinc-900"
                            : "ring-1 ring-black/15"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div
            aria-hidden="true"
            className={cn(
              "shrink-0 bg-[#D1D5DB] dark:bg-zinc-700",
              isVertical
                ? "my-1 h-px w-8 self-center"
                : "mx-0.5 mb-2 h-8 w-px sm:mx-1"
            )}
          />

          {/* Undo / Redo */}
          <div
            className={cn(
              "flex gap-0.5 sm:gap-1",
              isVertical
                ? "flex-col items-center self-center"
                : "mb-0.5 flex-row items-center"
            )}
          >
            <Tooltip>
              <TooltipTrigger
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="Undo"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-9 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <HugeiconsIcon icon={Undo02Icon} size={16} strokeWidth={1.85} />
              </TooltipTrigger>
              <TooltipContent side={popoverSide} sideOffset={12}>
                Undo (⌘Z)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label="Redo"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-9 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <HugeiconsIcon icon={Redo02Icon} size={16} strokeWidth={1.85} />
              </TooltipTrigger>
              <TooltipContent side={popoverSide} sideOffset={12}>
                Redo (⌘⇧Z)
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrayGripDots({ horizontal }: { horizontal: boolean }) {
  return horizontal ? (
    <svg width="16" height="10" viewBox="0 0 16 10" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="3" r="1.2" />
      <circle cx="8" cy="3" r="1.2" />
      <circle cx="13" cy="3" r="1.2" />
      <circle cx="3" cy="7" r="1.2" />
      <circle cx="8" cy="7" r="1.2" />
      <circle cx="13" cy="7" r="1.2" />
    </svg>
  ) : (
    <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="3" r="1.2" />
      <circle cx="7" cy="3" r="1.2" />
      <circle cx="3" cy="8" r="1.2" />
      <circle cx="7" cy="8" r="1.2" />
      <circle cx="3" cy="13" r="1.2" />
      <circle cx="7" cy="13" r="1.2" />
    </svg>
  );
}

function CustomColorSwatch({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (hex: string) => void;
}) {
  return (
    <label
      title={label}
      className="relative inline-flex size-5 cursor-pointer items-center justify-center overflow-hidden rounded-full ring-1 ring-black/15 transition-transform hover:scale-110 motion-reduce:transition-none dark:ring-white/20"
      style={{
        background:
          "conic-gradient(from 0deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EC4899, #EF4444)",
      }}
    >
      <input
        type="color"
        aria-label={label}
        value={value.startsWith("#") ? value : "#111827"}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      <span
        style={{ backgroundColor: value }}
        className="size-2.5 rounded-full border border-white shadow-2xs"
      />
    </label>
  );
}

function StrokeSettingsPanel({
  title,
  color,
  thickness,
  opacity,
  swatches,
  thicknessOptions,
  onColorChange,
  onThicknessChange,
  onOpacityChange,
}: {
  title: string;
  color: string;
  thickness: number;
  opacity?: number;
  swatches: { hex: string; label: string }[];
  thicknessOptions: number[];
  onColorChange: (hex: string) => void;
  onThicknessChange: (width: number) => void;
  onOpacityChange?: (opacity: number) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold">{title} settings</span>
        <span
          className="inline-block size-3.5 rounded-full ring-1 ring-black/15"
          style={{ backgroundColor: color, opacity: opacity ?? 1 }}
        />
      </div>

      {/* Color Swatches + Custom Color */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
          Colour
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {swatches.map((swatch) => {
            const selected = color.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                aria-label={swatch.label}
                aria-pressed={selected}
                onClick={() => onColorChange(swatch.hex)}
                style={{ backgroundColor: swatch.hex }}
                className={cn(
                  "size-5 rounded-full transition-transform hover:scale-110 motion-reduce:transition-none",
                  selected
                    ? "ring-2 ring-[#4F46E5] ring-offset-2 dark:ring-offset-zinc-900"
                    : "ring-1 ring-black/15 dark:ring-white/15"
                )}
              />
            );
          })}
          <CustomColorSwatch
            value={color}
            label={`Custom ${title.toLowerCase()} colour`}
            onChange={onColorChange}
          />
        </div>
      </div>

      {/* Thickness Previews */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
          Thickness
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {thicknessOptions.map((size) => {
            const selected = Math.abs(thickness - size) < 0.01;
            const previewHeight = Math.max(2, Math.min(18, size));
            return (
              <button
                key={size}
                type="button"
                aria-label={`${size}px thickness`}
                aria-pressed={selected}
                onClick={() => onThicknessChange(size)}
                className={cn(
                  "flex h-9 flex-col items-center justify-center gap-1 rounded-lg border transition-colors",
                  selected
                    ? "border-[#4F46E5] bg-[#EEF2FF] dark:border-indigo-400 dark:bg-indigo-950/60"
                    : "border-[#E5E7EB] bg-[#F8F9FA] hover:bg-[#F3F4F6] dark:border-zinc-700 dark:bg-zinc-800"
                )}
              >
                <span
                  style={{
                    width: "22px",
                    height: `${previewHeight}px`,
                    backgroundColor: color,
                    opacity: opacity ?? 1,
                  }}
                  className="rounded-full"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Highlighter Opacity */}
      {typeof opacity === "number" && onOpacityChange && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#6B7280] dark:text-zinc-400">
              Opacity
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {Math.round(opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={15}
            max={85}
            step={1}
            value={Math.round(opacity * 100)}
            aria-label="Highlighter opacity"
            onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
            className="h-1.5 w-full cursor-pointer accent-[#4F46E5]"
          />
        </div>
      )}
    </div>
  );
}

function EraserSettingsPanel({
  mode,
  thickness,
  onModeChange,
  onThicknessChange,
}: {
  mode: EraserMode;
  thickness: number;
  onModeChange: (mode: EraserMode) => void;
  onThicknessChange: (width: number) => void;
}) {
  return (
    <div className="space-y-3">
      <span className="block text-xs font-semibold">Eraser settings</span>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onModeChange("stroke")}
          aria-pressed={mode === "stroke"}
          className={cn(
            "rounded-lg border px-2.5 py-2 text-left transition-colors",
            mode === "stroke"
              ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
              : "border-[#E5E7EB] bg-[#F8F9FA] text-[#374151] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          )}
        >
          <span className="block text-xs font-semibold">Stroke</span>
          <span className="block text-[10px] opacity-75">Whole stroke</span>
        </button>

        <button
          type="button"
          onClick={() => onModeChange("pixel")}
          aria-pressed={mode === "pixel"}
          className={cn(
            "rounded-lg border px-2.5 py-2 text-left transition-colors",
            mode === "pixel"
              ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
              : "border-[#E5E7EB] bg-[#F8F9FA] text-[#374151] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          )}
        >
          <span className="block text-xs font-semibold">Pixel</span>
          <span className="block text-[10px] opacity-75">Carve area</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <span className="block text-[11px] font-medium text-[#6B7280] dark:text-zinc-400">
          Size
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {ERASER_THICKNESS_OPTIONS.map((size) => {
            const selected = Math.abs(thickness - size) < 0.01;
            const dotSize = Math.max(6, Math.min(22, Math.round(size * 0.52)));
            return (
              <button
                key={size}
                type="button"
                aria-label={`${size}px eraser size`}
                aria-pressed={selected}
                onClick={() => onThicknessChange(size)}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border transition-colors",
                  selected
                    ? "border-[#4F46E5] bg-[#EEF2FF] dark:border-indigo-400 dark:bg-indigo-950/60"
                    : "border-[#E5E7EB] bg-[#F8F9FA] hover:bg-[#F3F4F6] dark:border-zinc-700 dark:bg-zinc-800"
                )}
              >
                <span
                  style={{ width: `${dotSize}px`, height: `${dotSize}px` }}
                  className="rounded-full border border-[#6B7280] bg-pink-200/80 dark:border-zinc-400 dark:bg-pink-400/50"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
