"use client";

import React, { useState } from "react";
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
  onSelectShapeKind,
  onChangeShapeStrokeColor,
  onChangeShapeFillColor,
  onChangeShapeStrokeWidth,
  onSelectStickyColor,
  onUndo,
  onRedo,
}: FloatingToolbarProps) {
  const [openPopover, setOpenPopover] = useState<SettingsPopoverId>(null);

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

  const physicalTools: {
    id: "pen" | "pencil" | "highlighter" | "eraser" | "lasso";
    label: string;
    shortcut: string;
    tiltClass: string;
    illustration: React.ReactNode;
  }[] = [
    {
      id: "pen",
      label: "Pen",
      shortcut: "P",
      tiltClass: "-translate-y-3 -rotate-6",
      illustration: <PenIllustration color={toolSettings.pen.color} />,
    },
    {
      id: "pencil",
      label: "Pencil",
      shortcut: "B",
      tiltClass: "-translate-y-3 -rotate-3",
      illustration: <PencilIllustration color={toolSettings.pencil.color} />,
    },
    {
      id: "highlighter",
      label: "Highlighter",
      shortcut: "H",
      tiltClass: "-translate-y-3 rotate-2",
      illustration: (
        <HighlighterIllustration color={toolSettings.highlighter.color} />
      ),
    },
    {
      id: "eraser",
      label: "Eraser",
      shortcut: "E",
      tiltClass: "-translate-y-3 rotate-3",
      illustration: <EraserIllustration mode={toolSettings.eraser.mode} />,
    },
    {
      id: "lasso",
      label: "Lasso",
      shortcut: "L",
      tiltClass: "-translate-y-3 rotate-6",
      illustration: <LassoIllustration />,
    },
  ];

  return (
    <>
      {/* Upload Progress Pill */}
      {uploadProgress && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[102px] left-1/2 z-30 -translate-x-1/2"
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

      {/* Non-intrusive Toast / Badge above Pencil Case */}
      {!uploadProgress && toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[102px] left-1/2 z-30 -translate-x-1/2 animate-in fade-in-0 slide-in-from-bottom-2 duration-150 motion-reduce:animate-none"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            <span className="size-1.5 rounded-full bg-[#818CF8]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* 3D Pencil Case Tool Tray */}
      <div className="pointer-events-none fixed right-0 bottom-3 left-0 z-30 flex justify-center px-2 sm:bottom-5 sm:px-4">
        <div
          role="toolbar"
          aria-label="Drawing tool tray"
          className={cn(
            "pointer-events-auto relative flex max-w-full items-end gap-0.5 rounded-[22px] border px-2 pt-2 pb-2 sm:gap-2 sm:px-4 sm:pt-2.5 sm:pb-2.5",
            "border-[#D5D8DF] bg-gradient-to-b from-[#FFFFFF] via-[#F4F5F8] to-[#E6E9F0]",
            "shadow-[0_18px_40px_rgba(17,24,39,0.16),0_6px_14px_rgba(17,24,39,0.08),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_6px_rgba(0,0,0,0.06)]",
            "dark:border-zinc-700/90 dark:bg-gradient-to-b dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-950",
            "dark:shadow-[0_20px_44px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.09),inset_0_-2px_8px_rgba(0,0,0,0.5)]"
          )}
        >
          {/* Recessed Tray Lip Highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-1 h-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.04]"
          />

          {/* 5 Physical SVG Tools (Pen, Pencil, Highlighter, Eraser, Lasso) */}
          <div className="flex items-end gap-0.5 sm:gap-1.5">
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
                    "group/tool relative flex h-[54px] w-[32px] shrink-0 items-end justify-center overflow-visible rounded-xl transition-transform duration-200 ease-out focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none sm:h-[62px] sm:w-[44px]",
                    "motion-reduce:transition-none motion-reduce:transform-none",
                    isActive
                      ? tool.tiltClass
                      : "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0"
                  )}
                >
                  {/* Recessed Slot Shadow */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute bottom-0.5 h-2 w-7 rounded-full transition-all duration-200 motion-reduce:transition-none",
                      isActive
                        ? "bg-black/25 blur-[2px] dark:bg-black/60"
                        : "bg-black/10 blur-[1px] dark:bg-black/40"
                    )}
                  />
                  <span className="relative z-10 flex items-end justify-center">
                    {tool.illustration}
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[#4F46E5] dark:bg-indigo-400"
                    />
                  )}
                </button>
              );

              if (!hasSettings) {
                return (
                  <Tooltip key={tool.id}>
                    <TooltipTrigger render={triggerButton} />
                    <TooltipContent side="top" sideOffset={14}>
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
                    <TooltipContent side="top" sideOffset={14}>
                      {isActive
                        ? `${tool.label} (${tool.shortcut}) — click for settings`
                        : `${tool.label} (${tool.shortcut})`}
                    </TooltipContent>
                  </Tooltip>

                  <PopoverContent
                    side="top"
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
            className="mx-0.5 mb-2 h-8 w-px shrink-0 bg-[#D1D5DB] sm:mx-1 dark:bg-zinc-700"
          />

          {/* Shapes Tool + Popover + Sticky Colour Picker */}
          <div className="mb-0.5 flex items-center gap-1 sm:gap-1.5">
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
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none sm:size-10",
                        activeDrawingTool === "shapes"
                          ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-md -translate-y-1 motion-reduce:translate-y-0"
                          : "border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs hover:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      )}
                    />
                  }
                >
                  <HugeiconsIcon
                    icon={GeometricShapes01Icon}
                    size={18}
                    strokeWidth={1.85}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={12}>
                  Shapes (S)
                </TooltipContent>
              </Tooltip>

              <PopoverContent
                side="top"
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
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none sm:size-10 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                    />
                  }
                >
                  <span
                    style={{ backgroundColor: stickyMeta.swatch }}
                    className="flex size-6 items-center justify-center rounded-lg border border-black/15 text-[#111827] shadow-2xs"
                  >
                    <HugeiconsIcon
                      icon={StickyNote01Icon}
                      size={13}
                      strokeWidth={2}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={12}>
                  Sticky colours
                </TooltipContent>
              </Tooltip>

              <PopoverContent
                side="top"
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
            className="mx-0.5 mb-2 h-8 w-px shrink-0 bg-[#D1D5DB] sm:mx-1 dark:bg-zinc-700"
          />

          {/* Undo / Redo */}
          <div className="mb-0.5 flex items-center gap-0.5 sm:gap-1">
            <Tooltip>
              <TooltipTrigger
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="Undo"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <HugeiconsIcon icon={Undo02Icon} size={17} strokeWidth={1.85} />
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={12}>
                Undo (⌘Z)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label="Redo"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white/85 text-[#374151] shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <HugeiconsIcon icon={Redo02Icon} size={17} strokeWidth={1.85} />
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={12}>
                Redo (⌘⇧Z)
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </>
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
