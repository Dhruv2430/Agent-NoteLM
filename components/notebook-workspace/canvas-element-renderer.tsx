"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Cancel01Icon,
  CheckListIcon,
  Copy01Icon,
  Delete02Icon,
  Download01Icon,
  Edit02Icon,
  File01Icon,
  FileZipIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Link01Icon,
  MinusSignIcon,
  Pdf01Icon,
  PlayCircleIcon,
  StickyNote01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { DiagramBlock } from "@/components/notebook-workspace/diagram-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";
import { cn } from "@/lib/utils";
import {
  resolveTextFontCss,
  SHAPE_FILL_COLORS,
  SHAPE_STROKE_COLORS,
  STICKY_NOTE_COLORS,
  TEXT_FONT_OPTIONS,
  type CanvasElement,
  type CodeElementContent,
  type DiagramElementContent,
  type EquationElementContent,
  type FileElementContent,
  type ImageElementContent,
  type LinkElementContent,
  type ListElementContent,
  type ListKind,
  type ShapeElementContent,
  type ShapeElementStyle,
  type StickyColorId,
  type StickyNoteElementContent,
  type StickyNoteElementStyle,
  type TableElementContent,
  type TextElementContent,
  type TextElementStyle,
  type TextFontFamily,
  type WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";
import { LINED_STEP_PX } from "@/lib/notebooks/template-layout";
import {
  formatFileSize,
  generateElementId,
} from "@/components/notebook-workspace/element-factory";
import {
  buildSmoothCenterlinePath,
  buildVariableWidthPenPath,
  getStrokeContentAndStyle,
} from "@/components/notebook-workspace/stroke-geometry";
import {
  SelectionOverlay,
  type ResizeHandleDirection,
} from "@/components/notebook-workspace/selection-overlay";

const CODE_LANGUAGES = [
  { id: "typescript", label: "TypeScript" },
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "bash", label: "Bash" },
  { id: "json", label: "JSON" },
  { id: "sql", label: "SQL" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "markdown", label: "Markdown" },
];

const TEXT_SIZES = [14, 16, 18, 20, 22, 26, 30];

function readContent<T>(element: CanvasElement): Partial<T> {
  return (element.content ?? {}) as Partial<T>;
}

interface AutoWrapTextareaProps
  extends Omit<
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    "value" | "onChange"
  > {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

function AutoWrapTextarea({
  value,
  className,
  ...props
}: AutoWrapTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const adjust = () => {
      el.style.height = "0px";
      el.style.height = `${Math.max(22, el.scrollHeight)}px`;
    };
    adjust();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(adjust);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={cn(
        "box-border block w-full max-w-full resize-none overflow-hidden bg-transparent break-words [overflow-wrap:anywhere] whitespace-pre-wrap outline-none",
        className
      )}
      {...props}
    />
  );
}

interface CanvasElementItemProps {
  notebookId?: string;
  element: CanvasElement;
  pageTemplate?: WorkspacePageTemplate;
  zoom: number;
  isSelected: boolean;
  isMultiSelected: boolean;
  isEditing: boolean;
  isAgentPreview?: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onSelect: (event: React.PointerEvent<HTMLDivElement>) => void;
  onStartDrag: (event: React.PointerEvent<HTMLDivElement>) => void;
  onStartResize: (
    event: React.PointerEvent<HTMLButtonElement>,
    direction: ResizeHandleDirection
  ) => void;
  onUpdateElement: (
    elementId: string,
    updater: (el: CanvasElement) => CanvasElement,
    options?: { recordHistory?: boolean }
  ) => void;
  onDeleteElement: (elementId: string) => void;
}

export function CanvasElementItem({
  notebookId,
  element,
  pageTemplate,
  zoom,
  isSelected,
  isMultiSelected,
  isEditing,
  isAgentPreview = false,
  onStartEdit,
  onEndEdit,
  onSelect,
  onStartDrag,
  onStartResize,
  onUpdateElement,
  onDeleteElement,
}: CanvasElementItemProps) {
  const showFloatingControls = isSelected && !isMultiSelected;
  const invScale = 1 / Math.max(0.5, zoom);

  return (
    <div
      data-canvas-element="true"
      data-element-id={element.id}
      style={{
        left: `${element.x}px`,
        top: `${element.y}px`,
        width: `${element.width}px`,
        height: `${element.height}px`,
        zIndex: element.zIndex,
        transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
      }}
      onPointerDown={(event) => {
        onSelect(event);
        const target = event.target as HTMLElement;
        const isInteractiveControl = Boolean(
          target.closest(
            "input, textarea, select, button, a, [contenteditable='true'], [data-no-drag='true']"
          )
        );
        if (!isInteractiveControl) {
          onStartDrag(event);
        }
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        if (
          element.type === "text" ||
          element.type === "sticky-note" ||
          element.type === "shape" ||
          element.type === "equation" ||
          element.type === "code"
        ) {
          onStartEdit();
        }
      }}
      className={cn(
        "group/el absolute select-none",
        isAgentPreview && "animate-in fade-in-0 zoom-in-95 duration-200",
        !isSelected &&
          "hover:ring-1 hover:ring-[#4F46E5]/40 dark:hover:ring-indigo-400/40"
      )}
    >
      {/* Floating Contextual Controls */}
      {showFloatingControls && (
        <div
          data-no-drag="true"
          data-floating-controls="true"
          style={{
            transform: `scale(${invScale})`,
            transformOrigin: "bottom left",
          }}
          className="pointer-events-auto absolute -top-10 left-0 z-40 flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-1.5 py-1 shadow-md dark:border-zinc-700 dark:bg-zinc-900"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {element.type === "text" && (
            <TextElementControls
              element={element}
              onUpdateElement={onUpdateElement}
            />
          )}
          {element.type === "sticky-note" && (
            <StickyColorControls
              element={element}
              onUpdateElement={onUpdateElement}
            />
          )}
          {element.type === "shape" && (
            <ShapeStyleControls
              element={element}
              onUpdateElement={onUpdateElement}
            />
          )}
          {element.type === "table" && (
            <TableControls
              element={element}
              onUpdateElement={onUpdateElement}
            />
          )}
          {element.type === "list" && (
            <ListTypeControls
              element={element}
              onUpdateElement={onUpdateElement}
            />
          )}
          {element.type === "code" && (
            <button
              type="button"
              onClick={() => (isEditing ? onEndEdit() : onStartEdit())}
              className="inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium text-[#374151] hover:bg-[#F3F4F6] dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <HugeiconsIcon icon={Edit02Icon} size={12} strokeWidth={1.9} />
              <span>{isEditing ? "Highlight" : "Edit Code"}</span>
            </button>
          )}
          {element.type === "equation" && (
            <button
              type="button"
              onClick={() => (isEditing ? onEndEdit() : onStartEdit())}
              className="inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium text-[#374151] hover:bg-[#F3F4F6] dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <HugeiconsIcon icon={Edit02Icon} size={12} strokeWidth={1.9} />
              <span>{isEditing ? "Done" : "Edit LaTeX"}</span>
            </button>
          )}
          <span className="mx-0.5 h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
          <button
            type="button"
            aria-label="Delete element"
            onClick={() => onDeleteElement(element.id)}
            className="inline-flex size-6 items-center justify-center rounded text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <HugeiconsIcon icon={Delete02Icon} size={13} strokeWidth={1.9} />
          </button>
        </div>
      )}

      {/* Element Body */}
      <div className="relative h-full w-full">
        {element.type === "text" && (
          <TextElementBody
            element={element}
            pageTemplate={pageTemplate}
            isEditing={isEditing}
            onStartEdit={onStartEdit}
            onEndEdit={onEndEdit}
            onUpdateElement={onUpdateElement}
          />
        )}
        {element.type === "sticky-note" && (
          <StickyNoteBody
            element={element}
            isEditing={isEditing}
            onStartEdit={onStartEdit}
            onEndEdit={onEndEdit}
            onUpdateElement={onUpdateElement}
          />
        )}
        {element.type === "shape" && (
          <ShapeBody
            element={element}
            isEditing={isEditing}
            onEndEdit={onEndEdit}
            onUpdateElement={onUpdateElement}
          />
        )}
        {element.type === "stroke" && <StrokeBody element={element} />}
        {element.type === "image" && <ImageBody element={element} />}
        {element.type === "file" && <FileAttachmentBody element={element} />}
        {element.type === "table" && (
          <TableBody element={element} onUpdateElement={onUpdateElement} />
        )}
        {element.type === "link" && <LinkCardBody element={element} />}
        {element.type === "code" && (
          <CodeBlockBody
            element={element}
            isEditing={isEditing}
            onStartEdit={onStartEdit}
            onUpdateElement={onUpdateElement}
          />
        )}
        {element.type === "equation" && (
          <EquationBody
            element={element}
            isEditing={isEditing}
            onStartEdit={onStartEdit}
            onEndEdit={onEndEdit}
            onUpdateElement={onUpdateElement}
          />
        )}
        {element.type === "list" && (
          <ListBody element={element} onUpdateElement={onUpdateElement} />
        )}
        {element.type === "diagram" && (
          <DiagramElementBody
            notebookId={notebookId}
            element={element}
            onUpdateElement={onUpdateElement}
          />
        )}
      </div>

      {/* Selection Bounding Box + 8-point Resize Handles */}
      {isSelected && (
        <SelectionOverlay
          zoom={zoom}
          showHandles={!isMultiSelected}
          cornersOnly={element.type === "image"}
          onStartResize={onStartResize}
        />
      )}

      {/* Outlined Preview for Newly Added/Modified AI Agent Elements */}
      {isAgentPreview && (
        <div
          aria-hidden="true"
          style={{ borderWidth: `${2 / Math.max(0.5, zoom)}px` }}
          className="pointer-events-none absolute -inset-1 z-25 rounded-lg border-dashed border-[#D98252] bg-[#D98252]/[0.04] dark:border-orange-400"
        >
          <span
            style={{
              transform: `scale(${invScale})`,
              transformOrigin: "top right",
            }}
            className="absolute -top-2.5 right-1 rounded-full bg-[#D98252] px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white uppercase shadow-2xs"
          >
            AI Preview
          </span>
        </div>
      )}
    </div>
  );
}

/* ==================== 1. TEXT ELEMENT ==================== */

function TextElementControls({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const style = (element.style ?? {}) as TextElementStyle;
  const fontSize = style.fontSize ?? 19;
  const fontWeight = style.fontWeight ?? "normal";
  const fontFamily: TextFontFamily = style.fontFamily ?? "handwriting";

  return (
    <div className="flex items-center gap-1">
      <select
        aria-label="Text font"
        value={fontFamily}
        onChange={(e) => {
          const nextFont = e.target.value as TextFontFamily;
          onUpdateElement(element.id, (el) => ({
            ...el,
            style: { ...el.style, fontFamily: nextFont },
          }));
        }}
        className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1.5 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        {TEXT_FONT_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
      <select
        aria-label="Font size"
        value={fontSize}
        onChange={(e) => {
          const nextSize = Number(e.target.value);
          onUpdateElement(element.id, (el) => ({
            ...el,
            style: { ...el.style, fontSize: nextSize },
          }));
        }}
        className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        {TEXT_SIZES.map((s) => (
          <option key={s} value={s}>
            {s}px
          </option>
        ))}
      </select>
      <select
        aria-label="Font weight"
        value={fontWeight}
        onChange={(e) => {
          const nextWeight = e.target.value as TextElementStyle["fontWeight"];
          onUpdateElement(element.id, (el) => ({
            ...el,
            style: { ...el.style, fontWeight: nextWeight },
          }));
        }}
        className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        <option value="normal">Regular</option>
        <option value="medium">Medium</option>
        <option value="semibold">Semibold</option>
        <option value="bold">Bold</option>
      </select>
    </div>
  );
}

function TextElementBody({
  element,
  pageTemplate,
  isEditing,
  onStartEdit,
  onEndEdit,
  onUpdateElement,
}: {
  element: CanvasElement;
  pageTemplate?: WorkspacePageTemplate;
  isEditing: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const content = readContent<TextElementContent>(element);
  const style = (element.style ?? {}) as TextElementStyle;
  const text = typeof content.text === "string" ? content.text : "";
  const fontSize = style.fontSize ?? 19;
  const fontWeight = style.fontWeight ?? "normal";
  const fontFamily = resolveTextFontCss(style.fontFamily ?? "handwriting");
  const inkColor = typeof style.color === "string" ? style.color : undefined;
  const isLinedAligned =
    pageTemplate === "lined" || style.lineHeight === LINED_STEP_PX;
  const effectiveLineHeight = isLinedAligned
    ? `${LINED_STEP_PX}px`
    : (style.fontFamily ?? "handwriting") === "handwriting"
      ? 1.35
      : 1.5;

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  function autoExpandHeight(el: HTMLTextAreaElement) {
    const rawNeeded = Math.max(40, el.scrollHeight + 4);
    const needed = isLinedAligned
      ? Math.max(
          LINED_STEP_PX,
          Math.ceil(rawNeeded / LINED_STEP_PX) * LINED_STEP_PX
        )
      : Math.max(40, el.scrollHeight + 8);
    if (Math.abs(needed - element.height) > 2) {
      onUpdateElement(
        element.id,
        (prev) => ({
          ...prev,
          height: needed,
        }),
        { recordHistory: false }
      );
    }
  }

  const weightClass =
    fontWeight === "bold"
      ? "font-bold"
      : fontWeight === "semibold"
        ? "font-semibold"
        : fontWeight === "medium"
          ? "font-medium"
          : "font-normal";

  if (isEditing) {
    return (
      <textarea
        ref={textareaRef}
        value={text}
        placeholder="Type text..."
        onChange={(e) => {
          const nextText = e.target.value;
          onUpdateElement(
            element.id,
            (prev) => ({
              ...prev,
              content: { ...prev.content, text: nextText },
            }),
            { recordHistory: false }
          );
          autoExpandHeight(e.currentTarget);
        }}
        onBlur={onEndEdit}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onEndEdit();
          }
        }}
        style={{
          fontSize: `${fontSize}px`,
          lineHeight: effectiveLineHeight,
          fontFamily,
          ...(inkColor ? { color: inkColor } : {}),
        }}
        className={cn(
          "box-border h-full w-full max-w-full resize-none overflow-hidden rounded bg-transparent text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500",
          isLinedAligned ? "px-1.5 pt-1 pb-0" : "p-1.5",
          weightClass
        )}
      />
    );
  }

  return (
    <div
      onClick={(e) => {
        if (e.detail === 2) onStartEdit();
      }}
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: effectiveLineHeight,
        fontFamily,
        ...(inkColor ? { color: inkColor } : {}),
      }}
      className={cn(
        "box-border h-full w-full max-w-full cursor-move overflow-hidden rounded whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[#111827] dark:text-zinc-100",
        isLinedAligned ? "px-1.5 pt-1 pb-0" : "p-1.5",
        weightClass,
        !text && "text-[#9CA3AF] italic dark:text-zinc-500"
      )}
    >
      {text || "Double-click to type..."}
    </div>
  );
}

/* ==================== 2. STICKY NOTE ==================== */

function StickyColorControls({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const style = (element.style ?? {}) as StickyNoteElementStyle;
  const activeColor = style.color ?? "yellow";

  return (
    <div className="flex items-center gap-1.5 px-1">
      {STICKY_NOTE_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-label={`${c.label} sticky note`}
          onClick={() =>
            onUpdateElement(element.id, (prev) => ({
              ...prev,
              style: { ...prev.style, color: c.id },
            }))
          }
          style={{ backgroundColor: c.swatch }}
          className={cn(
            "size-4 rounded-full transition-transform hover:scale-110",
            activeColor === c.id
              ? "ring-2 ring-[#4F46E5] ring-offset-1 dark:ring-indigo-400"
              : "ring-1 ring-black/15"
          )}
        />
      ))}
    </div>
  );
}

function StickyNoteBody({
  element,
  isEditing,
  onStartEdit,
  onEndEdit,
  onUpdateElement,
}: {
  element: CanvasElement;
  isEditing: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const content = readContent<StickyNoteElementContent>(element);
  const style = (element.style ?? {}) as StickyNoteElementStyle;
  const colorId: StickyColorId = style.color ?? "yellow";
  const stickyFontCss = resolveTextFontCss(style.fontFamily ?? "handwriting");
  const palette =
    STICKY_NOTE_COLORS.find((c) => c.id === colorId) ?? STICKY_NOTE_COLORS[0];
  const text = typeof content.text === "string" ? content.text : "";

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isEditing]);

  return (
    <div
      style={{ fontFamily: stickyFontCss }}
      className={cn(
        "flex h-full w-full flex-col rounded-xl border p-3.5 shadow-[0_6px_18px_rgba(0,0,0,0.08)] transition-colors",
        palette.lightBg,
        palette.lightBorder,
        palette.lightText,
        palette.darkBg,
        palette.darkBorder,
        palette.darkText
      )}
    >
      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide uppercase opacity-75">
        <HugeiconsIcon icon={StickyNote01Icon} size={13} strokeWidth={2} />
        <span>Sticky Note</span>
      </div>
      {isEditing ? (
        <textarea
          ref={textareaRef}
          value={text}
          placeholder="Write a note..."
          onChange={(e) => {
            const nextText = e.target.value;
            onUpdateElement(
              element.id,
              (prev) => ({
                ...prev,
                content: { ...prev.content, text: nextText },
              }),
              { recordHistory: false }
            );
          }}
          onBlur={onEndEdit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onEndEdit();
            }
          }}
          className="min-h-0 flex-1 resize-none bg-transparent text-[16px] leading-snug font-medium placeholder:opacity-50 focus:outline-none"
        />
      ) : (
        <div
          onClick={(e) => {
            if (e.detail === 2) onStartEdit();
          }}
          className={cn(
            "min-h-0 flex-1 cursor-move overflow-y-auto text-[16px] leading-snug font-medium whitespace-pre-wrap break-words",
            !text && "italic opacity-55"
          )}
        >
          {text || "Double-click to write..."}
        </div>
      )}
    </div>
  );
}

/* ==================== 3. SHAPE ELEMENT ==================== */

function ShapeStyleControls({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const style = (element.style ?? {}) as ShapeElementStyle;
  const content = readContent<ShapeElementContent>(element);
  const strokeColor = style.strokeColor ?? "#111827";
  const fillColor = style.fillColor ?? "transparent";
  const strokeWidth = style.strokeWidth ?? 2;
  const isLinear = content.shapeType === "line" || content.shapeType === "arrow";

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-1 px-0.5" title="Stroke color">
        {SHAPE_STROKE_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-label={`Stroke ${c.label}`}
            onClick={() =>
              onUpdateElement(element.id, (prev) => ({
                ...prev,
                style: { ...prev.style, strokeColor: c.id },
              }))
            }
            style={{ backgroundColor: c.id }}
            className={cn(
              "size-3.5 rounded-full",
              strokeColor === c.id
                ? "ring-2 ring-[#4F46E5] ring-offset-1"
                : "ring-1 ring-black/15"
            )}
          />
        ))}
      </div>

      {!isLinear && (
        <>
          <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
          <div className="flex items-center gap-1 px-0.5" title="Fill color">
            {SHAPE_FILL_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Fill ${c.label}`}
                onClick={() =>
                  onUpdateElement(element.id, (prev) => ({
                    ...prev,
                    style: { ...prev.style, fillColor: c.id },
                  }))
                }
                style={{
                  backgroundColor:
                    c.id === "transparent" ? "transparent" : c.id,
                }}
                className={cn(
                  "size-3.5 rounded-full border border-[#D1D5DB] dark:border-zinc-600",
                  c.id === "transparent" &&
                    "bg-[linear-gradient(135deg,transparent_45%,#EF4444_45%,#EF4444_55%,transparent_55%)]",
                  fillColor === c.id && "ring-2 ring-[#4F46E5] ring-offset-1"
                )}
              />
            ))}
          </div>
        </>
      )}

      <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
      <select
        aria-label="Stroke width"
        value={strokeWidth}
        onChange={(e) => {
          const next = Number(e.target.value);
          onUpdateElement(element.id, (prev) => ({
            ...prev,
            style: { ...prev.style, strokeWidth: next },
          }));
        }}
        className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        {[1, 2, 3, 4, 6].map((w) => (
          <option key={w} value={w}>
            {w}px
          </option>
        ))}
      </select>
    </div>
  );
}

function ShapeBody({
  element,
  isEditing,
  onEndEdit,
  onUpdateElement,
}: {
  element: CanvasElement;
  isEditing: boolean;
  onEndEdit: () => void;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<ShapeElementContent>(element);
  const style = (element.style ?? {}) as ShapeElementStyle;
  const shapeType = content.shapeType ?? "rectangle";
  const strokeColor = style.strokeColor ?? "#111827";
  const fillColor = style.fillColor ?? "transparent";
  const strokeWidth = style.strokeWidth ?? 2;
  const label = typeof content.label === "string" ? content.label : "";
  const sublabel = typeof content.sublabel === "string" ? content.sublabel : "";
  const labelColor = style.labelColor ?? "#111827";
  const isLinear = shapeType === "line" || shapeType === "arrow";

  const w = Math.max(16, element.width);
  const h = Math.max(16, element.height);
  const pad = strokeWidth + 2;
  const markerId = `arrow-${element.id}`;

  const startRel = content.startRel ?? { x: 0, y: 0.5 };
  const endRel = content.endRel ?? { x: 1, y: 0.5 };
  const x1 = pad + startRel.x * Math.max(1, w - pad * 2);
  const y1 = pad + startRel.y * Math.max(1, h - pad * 2);
  const x2 = pad + endRel.x * Math.max(1, w - pad * 2);
  const y2 = pad + endRel.y * Math.max(1, h - pad * 2);

  return (
    <div className="relative h-full w-full">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible"
      >
        <defs>
          <marker
            id={markerId}
            markerWidth="10"
            markerHeight="10"
            refX="8"
            refY="5"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M 1 1 L 9 5 L 1 9 z" fill={strokeColor} />
          </marker>
        </defs>

        {shapeType === "rectangle" && (
          <rect
            x={pad / 2}
            y={pad / 2}
            width={Math.max(4, w - pad)}
            height={Math.max(4, h - pad)}
            rx={10}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        )}

        {shapeType === "ellipse" && (
          <ellipse
            cx={w / 2}
            cy={h / 2}
            rx={Math.max(2, (w - pad) / 2)}
            ry={Math.max(2, (h - pad) / 2)}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        )}

        {shapeType === "line" && (
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {shapeType === "arrow" && (
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            markerEnd={`url(#${markerId})`}
          />
        )}
      </svg>

      {!isLinear && (isEditing || label || sublabel) && (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center px-3 py-2 text-center",
            !isEditing && "pointer-events-none"
          )}
        >
          {isEditing ? (
            <input
              type="text"
              autoFocus
              data-no-drag="true"
              value={label}
              placeholder="Shape label..."
              onChange={(e) => {
                const next = e.target.value;
                onUpdateElement(
                  element.id,
                  (prev) => ({
                    ...prev,
                    content: { ...prev.content, label: next },
                  }),
                  { recordHistory: false }
                );
              }}
              onBlur={onEndEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  e.preventDefault();
                  onEndEdit();
                }
              }}
              style={{ color: labelColor }}
              className="w-full bg-transparent text-center text-[12.5px] font-semibold outline-none"
            />
          ) : (
            <>
              {label && (
                <span
                  style={{ color: labelColor }}
                  className="line-clamp-2 text-[12.5px] leading-tight font-semibold break-words"
                >
                  {label}
                </span>
              )}
              {sublabel && (
                <span className="mt-0.5 line-clamp-2 text-[10.5px] leading-tight text-[#4B5563] break-words dark:text-zinc-300">
                  {sublabel}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {isLinear && (isEditing || label) && (
        <div
          style={{
            left: `${((x1 + x2) / 2 / w) * 100}%`,
            top: `${((y1 + y2) / 2 / h) * 100}%`,
          }}
          className={cn(
            "absolute -translate-x-1/2 -translate-y-1/2",
            !isEditing && "pointer-events-none"
          )}
        >
          {isEditing ? (
            <input
              type="text"
              autoFocus
              data-no-drag="true"
              value={label}
              placeholder="Edge label..."
              onChange={(e) => {
                const next = e.target.value;
                onUpdateElement(
                  element.id,
                  (prev) => ({
                    ...prev,
                    content: { ...prev.content, label: next },
                  }),
                  { recordHistory: false }
                );
              }}
              onBlur={onEndEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  e.preventDefault();
                  onEndEdit();
                }
              }}
              className="w-24 rounded-full border border-[#4F46E5] bg-white px-2 py-0.5 text-center text-[10.5px] font-medium text-[#111827] shadow-xs outline-none"
            />
          ) : (
            <span className="inline-block rounded-full border border-[#E5E7EB] bg-white/95 px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-[#374151] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 3B. FREEHAND STROKE ELEMENT ==================== */

function StrokeBody({ element }: { element: CanvasElement }) {
  const { tool, points, color, strokeWidth, opacity } =
    getStrokeContentAndStyle(element);
  const w = Math.max(16, element.width);
  const h = Math.max(16, element.height);

  if (points.length === 0) return null;

  if (tool === "pen") {
    const d = buildVariableWidthPenPath(points, w, h, strokeWidth);
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible"
      >
        <path d={d} fill={color} />
      </svg>
    );
  }

  const centerline = buildSmoothCenterlinePath(points, w, h);

  if (tool === "pencil") {
    const filterId = `pencil-grain-${element.id}`;
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible"
      >
        <defs>
          <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="2"
              seed="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={Math.max(1.4, strokeWidth * 0.6)}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <path
          d={centerline}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth * 1.15}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.42}
          filter={`url(#${filterId})`}
        />
        <path
          d={centerline}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(0.9, strokeWidth * 0.72)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.82}
          strokeDasharray={`${Math.max(1.5, strokeWidth * 0.9)} ${Math.max(0.8, strokeWidth * 0.35)}`}
        />
      </svg>
    );
  }

  // Highlighter
  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${w} ${h}`}
      className="overflow-visible mix-blend-multiply"
    >
      <path
        d={centerline}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={opacity}
      />
    </svg>
  );
}

/* ==================== 4. IMAGE ELEMENT ==================== */

function ImageBody({ element }: { element: CanvasElement }) {
  const content = readContent<ImageElementContent>(element);
  return (
    <div className="h-full w-full overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={content.url}
        alt={content.fileName || "Uploaded image"}
        draggable={false}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

/* ==================== 5. FILE ATTACHMENT CARD ==================== */

function FileAttachmentBody({ element }: { element: CanvasElement }) {
  const content = readContent<FileElementContent>(element);
  const fileName = content.fileName || "Attachment";
  const lower = fileName.toLowerCase();
  const icon = lower.endsWith(".pdf")
    ? Pdf01Icon
    : lower.endsWith(".zip") || lower.endsWith(".tar") || lower.endsWith(".gz")
      ? FileZipIcon
      : File01Icon;

  const downloadUrl = content.key
    ? `/api/storage/uploads?key=${encodeURIComponent(content.key)}&download=1&filename=${encodeURIComponent(fileName)}`
    : content.url;

  return (
    <div className="flex h-full w-full items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300">
        <HugeiconsIcon icon={icon} size={20} strokeWidth={1.8} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[#111827] dark:text-zinc-100">
          {fileName}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[#6B7280] dark:text-zinc-400">
          {formatFileSize(content.fileSize || 0)}
        </p>
      </div>
      <a
        href={downloadUrl}
        download={fileName}
        data-no-drag="true"
        aria-label={`Download ${fileName}`}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] text-[#374151] transition-colors hover:bg-[#EEF2FF] hover:text-[#4F46E5] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-indigo-950 dark:hover:text-indigo-300"
      >
        <HugeiconsIcon icon={Download01Icon} size={15} strokeWidth={1.9} />
      </a>
    </div>
  );
}

/* ==================== 6. TABLE ELEMENT ==================== */

function TableControls({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<TableElementContent>(element);
  const rows = Array.isArray(content.rows) && content.rows.length > 0
    ? content.rows
    : [["", ""]];
  const colCount = rows[0]?.length ?? 1;

  function addRow() {
    onUpdateElement(element.id, (prev) => {
      const curr = ((prev.content as unknown as TableElementContent)?.rows ?? rows).map(
        (r) => [...r]
      );
      curr.push(Array(curr[0]?.length ?? 2).fill(""));
      return {
        ...prev,
        height: Math.max(prev.height, curr.length * 40 + 24),
        content: { ...prev.content, rows: curr },
      };
    });
  }

  function removeRow() {
    if (rows.length <= 1) return;
    onUpdateElement(element.id, (prev) => {
      const curr = ((prev.content as unknown as TableElementContent)?.rows ?? rows).slice(
        0,
        -1
      );
      return { ...prev, content: { ...prev.content, rows: curr } };
    });
  }

  function addCol() {
    onUpdateElement(element.id, (prev) => {
      const curr = ((prev.content as unknown as TableElementContent)?.rows ?? rows).map(
        (r) => [...r, ""]
      );
      return {
        ...prev,
        width: Math.min(720, prev.width + 90),
        content: { ...prev.content, rows: curr },
      };
    });
  }

  function removeCol() {
    if (colCount <= 1) return;
    onUpdateElement(element.id, (prev) => {
      const curr = ((prev.content as unknown as TableElementContent)?.rows ?? rows).map(
        (r) => r.slice(0, -1)
      );
      return { ...prev, content: { ...prev.content, rows: curr } };
    });
  }

  return (
    <div className="flex items-center gap-1 text-[11px] font-medium text-[#374151] dark:text-zinc-200">
      <button
        type="button"
        onClick={addRow}
        className="inline-flex h-6 items-center gap-0.5 rounded px-1.5 hover:bg-[#F3F4F6] dark:hover:bg-zinc-800"
      >
        <HugeiconsIcon icon={Add01Icon} size={11} strokeWidth={2} />
        <span>Row</span>
      </button>
      <button
        type="button"
        disabled={rows.length <= 1}
        onClick={removeRow}
        className="inline-flex h-6 items-center gap-0.5 rounded px-1.5 hover:bg-[#F3F4F6] disabled:opacity-40 dark:hover:bg-zinc-800"
      >
        <HugeiconsIcon icon={MinusSignIcon} size={11} strokeWidth={2} />
        <span>Row</span>
      </button>
      <span className="h-3.5 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
      <button
        type="button"
        onClick={addCol}
        className="inline-flex h-6 items-center gap-0.5 rounded px-1.5 hover:bg-[#F3F4F6] dark:hover:bg-zinc-800"
      >
        <HugeiconsIcon icon={Add01Icon} size={11} strokeWidth={2} />
        <span>Col</span>
      </button>
      <button
        type="button"
        disabled={colCount <= 1}
        onClick={removeCol}
        className="inline-flex h-6 items-center gap-0.5 rounded px-1.5 hover:bg-[#F3F4F6] disabled:opacity-40 dark:hover:bg-zinc-800"
      >
        <HugeiconsIcon icon={MinusSignIcon} size={11} strokeWidth={2} />
        <span>Col</span>
      </button>
    </div>
  );
}

function TableBody({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<TableElementContent>(element);
  const rows = Array.isArray(content.rows) && content.rows.length > 0
    ? content.rows
    : [
        ["Header 1", "Header 2"],
        ["", ""],
      ];

  return (
    <div className="box-border h-full w-full max-w-full overflow-x-hidden overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
      <table className="w-full table-fixed border-collapse text-left text-[12.5px]">
        <tbody>
          {rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={cn(
                rIdx === 0
                  ? "bg-[#F8F9FA] font-semibold text-[#111827] dark:bg-zinc-800/80 dark:text-zinc-100"
                  : "text-[#374151] dark:text-zinc-200"
              )}
            >
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className="align-top border-r border-b border-[#E5E7EB] p-0 break-words [overflow-wrap:anywhere] whitespace-normal last:border-r-0 dark:border-zinc-700"
                >
                  <AutoWrapTextarea
                    data-no-drag="true"
                    value={cell}
                    placeholder={rIdx === 0 ? `Column ${cIdx + 1}` : ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateElement(
                        element.id,
                        (prev) => {
                          const nextRows = rows.map((r, ri) =>
                            ri === rIdx
                              ? r.map((c, ci) => (ci === cIdx ? val : c))
                              : [...r]
                          );
                          return {
                            ...prev,
                            content: { ...prev.content, rows: nextRows },
                          };
                        },
                        { recordHistory: false }
                      );
                    }}
                    className={cn(
                      "px-3.5 py-2.5 leading-snug focus:bg-[#EEF2FF]/40 dark:focus:bg-indigo-950/30",
                      rIdx === 0 ? "font-semibold text-[#111827] dark:text-zinc-100" : "font-normal text-[#374151] dark:text-zinc-200"
                    )}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ==================== 7. LINK PREVIEW CARD ==================== */

function LinkCardBody({ element }: { element: CanvasElement }) {
  const content = readContent<LinkElementContent>(element);
  const [playing, setPlaying] = useState(false);

  if (content.linkKind === "video" && content.embedUrl) {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
        <div className="relative min-h-0 flex-1 bg-black">
          {playing ? (
            <iframe
              src={`${content.embedUrl}?autoplay=1`}
              title={content.title || "Embedded video"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              data-no-drag="true"
              onClick={() => setPlaying(true)}
              aria-label={`Play ${content.title || "video"}`}
              className="group relative flex h-full w-full items-center justify-center overflow-hidden"
            >
              {content.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={content.image}
                  alt={content.title || "Video thumbnail"}
                  draggable={false}
                  className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
                />
              ) : (
                <div className="h-full w-full bg-zinc-900" />
              )}
              <span className="absolute flex size-12 items-center justify-center rounded-full bg-black/75 text-white shadow-lg transition-transform group-hover:scale-110">
                <HugeiconsIcon
                  icon={PlayCircleIcon}
                  size={28}
                  strokeWidth={1.8}
                />
              </span>
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] px-3 py-2 dark:border-zinc-700">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#111827] dark:text-zinc-100">
              {content.title || "Video"}
            </p>
            <p className="truncate text-[11px] text-[#6B7280] dark:text-zinc-400">
              {content.provider || content.domain}
            </p>
          </div>
          <a
            href={content.url}
            target="_blank"
            rel="noopener noreferrer"
            data-no-drag="true"
            className="shrink-0 rounded-md border border-[#E5E7EB] px-2 py-1 text-[11px] font-medium text-[#4F46E5] hover:bg-[#EEF2FF] dark:border-zinc-700 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
          >
            Open
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-zinc-400">
            {content.favicon ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={content.favicon}
                alt=""
                draggable={false}
                className="size-3.5 rounded-xs object-contain"
              />
            ) : (
              <HugeiconsIcon icon={Link01Icon} size={12} strokeWidth={2} />
            )}
            <span className="truncate">{content.domain || content.url}</span>
          </div>
          <h4 className="mt-1 line-clamp-2 text-[13px] font-semibold text-[#111827] dark:text-zinc-100">
            {content.title || content.domain || content.url}
          </h4>
          {content.description && (
            <p className="mt-1 line-clamp-2 text-[11.5px] text-[#6B7280] dark:text-zinc-400">
              {content.description}
            </p>
          )}
        </div>
        <a
          href={content.url}
          target="_blank"
          rel="noopener noreferrer"
          data-no-drag="true"
          className="mt-1.5 inline-flex w-fit items-center gap-1 text-[11px] font-medium text-[#4F46E5] hover:underline dark:text-indigo-300"
        >
          <span>Visit link</span>
        </a>
      </div>
      {content.image && (
        <div className="w-[120px] shrink-0 border-l border-[#E5E7EB] bg-[#F8F9FA] dark:border-zinc-700 dark:bg-zinc-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={content.image}
            alt={content.title || ""}
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

/* ==================== 8. CODE BLOCK ==================== */

function CodeBlockBody({
  element,
  isEditing,
  onStartEdit,
  onUpdateElement,
}: {
  element: CanvasElement;
  isEditing: boolean;
  onStartEdit: () => void;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<CodeElementContent>(element);
  const code = typeof content.code === "string" ? content.code : "";
  const language = content.language || "typescript";
  const highlightedLines = useHighlightedCode(code, language);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-2.5 dark:border-zinc-700 dark:bg-zinc-950">
        <select
          aria-label="Code language"
          data-no-drag="true"
          value={language}
          onChange={(e) => {
            const nextLang = e.target.value;
            onUpdateElement(element.id, (prev) => ({
              ...prev,
              content: { ...prev.content, language: nextLang },
            }));
          }}
          className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1.5 font-mono text-[11px] font-medium text-[#374151] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
        >
          {CODE_LANGUAGES.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          data-no-drag="true"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <HugeiconsIcon
            icon={copied ? Tick02Icon : Copy01Icon}
            size={12}
            strokeWidth={2}
          />
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>

      {isEditing ? (
        <textarea
          data-no-drag="true"
          value={code}
          spellCheck={false}
          onChange={(e) => {
            const nextCode = e.target.value;
            onUpdateElement(
              element.id,
              (prev) => ({
                ...prev,
                content: { ...prev.content, code: nextCode },
              }),
              { recordHistory: false }
            );
          }}
          className="min-h-0 flex-1 resize-none bg-transparent p-3 font-mono text-[12.5px] leading-relaxed text-[#111827] focus:outline-none dark:text-zinc-100"
        />
      ) : (
        <pre
          onDoubleClick={(e) => {
            e.stopPropagation();
            onStartEdit();
          }}
          className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[12.5px] leading-relaxed text-[#111827] dark:text-zinc-100"
        >
          <code>
            {highlightedLines.map((line, i) => (
              <div key={i} className="min-h-[1.25em]">
                {line === "" ? "\u00A0" : line}
              </div>
            ))}
          </code>
        </pre>
      )}
    </div>
  );
}

/* ==================== 9. EQUATION (KaTeX) ==================== */

function EquationBody({
  element,
  isEditing,
  onStartEdit,
  onEndEdit,
  onUpdateElement,
}: {
  element: CanvasElement;
  isEditing: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<EquationElementContent>(element);
  const latex = typeof content.latex === "string" ? content.latex : "";

  const rendered = useMemo(() => {
    try {
      return {
        html: katex.renderToString(latex || "\\text{Empty equation}", {
          throwOnError: false,
          displayMode: true,
        }),
        error: false,
      };
    } catch {
      return { html: "", error: true };
    }
  }, [latex]);

  if (isEditing) {
    return (
      <div
        data-no-drag="true"
        className="flex h-full w-full flex-col gap-1.5 overflow-hidden rounded-xl border border-[#4F46E5] bg-white p-2.5 shadow-sm dark:border-indigo-400 dark:bg-zinc-900"
      >
        <div className="flex items-center justify-between text-[10px] font-semibold tracking-wide text-[#4F46E5] uppercase dark:text-indigo-300">
          <span>LaTeX Equation</span>
          <button
            type="button"
            onClick={onEndEdit}
            className="rounded px-1.5 py-0.5 text-[10px] font-semibold hover:bg-[#EEF2FF] dark:hover:bg-indigo-950"
          >
            Done
          </button>
        </div>
        <input
          type="text"
          value={latex}
          autoFocus
          placeholder="e.g. \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
          onChange={(e) => {
            const nextLatex = e.target.value;
            onUpdateElement(
              element.id,
              (prev) => ({
                ...prev,
                content: { ...prev.content, latex: nextLatex },
              }),
              { recordHistory: false }
            );
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              e.preventDefault();
              onEndEdit();
            }
          }}
          className="rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2 py-1 font-mono text-xs text-[#111827] outline-none focus:border-[#4F46E5] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        <div
          className="flex min-h-0 flex-1 items-center justify-center overflow-x-auto text-[#111827] dark:text-zinc-100"
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />
      </div>
    );
  }

  return (
    <div
      onClick={(e) => {
        if (e.detail === 2) onStartEdit();
      }}
      className="flex h-full w-full cursor-pointer items-center justify-center overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-[#111827] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  );
}

/* ==================== 10. LIST ELEMENT ==================== */

function ListTypeControls({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<ListElementContent>(element);
  const listType = content.listType ?? "bullet";

  const options: { id: ListKind; label: string; icon: typeof CheckListIcon }[] = [
    { id: "bullet", label: "Bulleted", icon: LeftToRightListBulletIcon },
    { id: "numbered", label: "Numbered", icon: LeftToRightListNumberIcon },
    { id: "checklist", label: "Checklist", icon: CheckListIcon },
  ];

  return (
    <div className="flex items-center gap-1.5">
      <select
        aria-label="List font"
        value={((element.style ?? {}) as { fontFamily?: TextFontFamily }).fontFamily ?? "handwriting"}
        onChange={(e) => {
          const nextFont = e.target.value as TextFontFamily;
          onUpdateElement(element.id, (prev) => ({
            ...prev,
            style: { ...prev.style, fontFamily: nextFont },
          }));
        }}
        className="h-6 rounded border border-[#E5E7EB] bg-[#F8F9FA] px-1.5 text-[11px] font-medium text-[#111827] outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        {TEXT_FONT_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className="h-4 w-px bg-[#E5E7EB] dark:bg-zinc-700" />
      <div className="flex items-center gap-0.5">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          aria-label={opt.label}
          onClick={() =>
            onUpdateElement(element.id, (prev) => ({
              ...prev,
              content: { ...prev.content, listType: opt.id },
            }))
          }
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium",
            listType === opt.id
              ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950 dark:text-indigo-300"
              : "text-[#6B7280] hover:bg-[#F3F4F6] dark:text-zinc-400 dark:hover:bg-zinc-800"
          )}
        >
          <HugeiconsIcon icon={opt.icon} size={13} strokeWidth={1.9} />
        </button>
      ))}
      </div>
    </div>
  );
}

function ListBody({
  element,
  onUpdateElement,
}: {
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<ListElementContent>(element);
  const style = (element.style ?? {}) as { fontFamily?: TextFontFamily };
  const listFontCss = resolveTextFontCss(style.fontFamily ?? "handwriting");
  const listType = content.listType ?? "bullet";
  const items = Array.isArray(content.items) ? content.items : [];

  function updateItem(
    itemId: string,
    patch: { text?: string; checked?: boolean },
    recordHistory = true
  ) {
    onUpdateElement(
      element.id,
      (prev) => ({
        ...prev,
        content: {
          ...prev.content,
          items: items.map((item) =>
            item.id === itemId ? { ...item, ...patch } : item
          ),
        },
      }),
      { recordHistory }
    );
  }

  function addItem(afterIndex?: number) {
    const newItem = { id: generateElementId(), text: "", checked: false };
    onUpdateElement(element.id, (prev) => {
      const nextItems = [...items];
      if (typeof afterIndex === "number") {
        nextItems.splice(afterIndex + 1, 0, newItem);
      } else {
        nextItems.push(newItem);
      }
      return {
        ...prev,
        height: Math.max(prev.height, nextItems.length * 32 + 44),
        content: { ...prev.content, items: nextItems },
      };
    });
  }

  function removeItem(itemId: string) {
    if (items.length <= 1) return;
    onUpdateElement(element.id, (prev) => ({
      ...prev,
      content: {
        ...prev.content,
        items: items.filter((item) => item.id !== itemId),
      },
    }));
  }

  return (
    <div
      style={{ fontFamily: listFontCss }}
      className="box-border flex h-full w-full max-w-full flex-col overflow-x-hidden overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900"
    >
      <div className="w-full space-y-2">
        {items.map((item, idx) => (
          <div key={item.id} className="group/item flex w-full min-w-0 items-start gap-2.5">
            {listType === "checklist" && (
              <input
                type="checkbox"
                data-no-drag="true"
                checked={Boolean(item.checked)}
                onChange={(e) =>
                  updateItem(item.id, { checked: e.target.checked }, true)
                }
                className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-[#D1D5DB] accent-[#4F46E5]"
              />
            )}
            {listType === "bullet" && (
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#4F46E5] dark:bg-indigo-400" />
            )}
            {listType === "numbered" && (
              <span className="mt-0.5 w-5 shrink-0 text-right text-[13px] font-semibold text-[#111827] tabular-nums dark:text-zinc-200">
                {idx + 1}.
              </span>
            )}
            <AutoWrapTextarea
              data-no-drag="true"
              value={item.text}
              placeholder="List item..."
              onChange={(e) =>
                updateItem(item.id, { text: e.target.value }, false)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  addItem(idx);
                } else if (
                  e.key === "Backspace" &&
                  item.text === "" &&
                  items.length > 1
                ) {
                  e.preventDefault();
                  removeItem(item.id);
                }
              }}
              className={cn(
                "min-w-0 flex-1 py-0.5 text-[13.5px] leading-relaxed text-[#374151] placeholder:text-[#9CA3AF] dark:text-zinc-200 dark:placeholder:text-zinc-500",
                listType === "checklist" &&
                  item.checked &&
                  "text-[#9CA3AF] line-through dark:text-zinc-500"
              )}
            />
            {items.length > 1 && (
              <button
                type="button"
                data-no-drag="true"
                aria-label="Remove item"
                onClick={() => removeItem(item.id)}
                className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded text-[#9CA3AF] opacity-0 transition-opacity group-hover/item:opacity-100 hover:bg-[#F3F4F6] hover:text-[#111827] dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        data-no-drag="true"
        onClick={() => addItem()}
        className="mt-2.5 hidden w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#6B7280] group-hover/el:inline-flex group-focus-within/el:inline-flex hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      >
        <HugeiconsIcon icon={Add01Icon} size={12} strokeWidth={2} />
        <span>Add item</span>
      </button>
    </div>
  );
}

/* ==================== 11. DIAGRAM ELEMENT ==================== */

function DiagramElementBody({
  notebookId,
  element,
  onUpdateElement,
}: {
  notebookId?: string;
  element: CanvasElement;
  onUpdateElement: CanvasElementItemProps["onUpdateElement"];
}) {
  const content = readContent<DiagramElementContent>(element);
  const title = typeof content.title === "string" ? content.title : undefined;
  const mermaidCode =
    typeof content.mermaidCode === "string" ? content.mermaidCode : "";

  return (
    <DiagramBlock
      notebookId={notebookId}
      title={title}
      mermaidCode={mermaidCode}
      editable
      onUpdate={(next, options) => {
        onUpdateElement(
          element.id,
          (prev) => ({
            ...prev,
            content: {
              ...prev.content,
              ...(next.title !== undefined ? { title: next.title } : {}),
              mermaidCode: next.mermaidCode,
            },
          }),
          options
        );
      }}
    />
  );
}
