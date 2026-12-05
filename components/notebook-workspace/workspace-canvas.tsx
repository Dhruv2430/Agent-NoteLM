"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CanvasElementItem } from "@/components/notebook-workspace/canvas-element-renderer";
import {
  createShapeElement,
  createStickyNoteElement,
  createTextElement,
  doesRectIntersectLassoPath,
  getNextZIndex,
} from "@/components/notebook-workspace/element-factory";
import {
  getBasicPatternStyle,
  PageTemplateSurface,
} from "@/components/notebook-workspace/page-template-surface";
import type { ResizeHandleDirection } from "@/components/notebook-workspace/selection-overlay";
import {
  buildSmoothCenterlinePath,
  buildVariableWidthPenPath,
  createStrokeElement,
  eraseStrokesWithPixelMode,
  eraseStrokesWithStrokeMode,
  type RawStrokePoint,
} from "@/components/notebook-workspace/stroke-geometry";
import {
  PAPER_DIMENSIONS,
  type CanvasElement,
  type PagePaperFormat,
  type ShapeKind,
  type StickyColorId,
  type StrokeToolKind,
  type ToolTraySettings,
  type WorkspaceDrawingTool,
  type WorkspacePage,
  type WorkspacePrimaryTool,
} from "@/components/notebook-workspace/types";

interface WorkspaceCanvasProps {
  notebookId?: string;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  pageRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  notebookTitle: string;
  pages: WorkspacePage[];
  activePageId: string;
  zoom: number;
  paperFormat: PagePaperFormat;
  activeTool: WorkspacePrimaryTool;
  activeDrawingTool: WorkspaceDrawingTool | null;
  spacePanning: boolean;
  toolSettings: ToolTraySettings;
  activeShapeKind: ShapeKind;
  shapeStrokeColor: string;
  shapeFillColor: string;
  shapeStrokeWidth: number;
  activeStickyColor: StickyColorId;
  selectedElementIds: string[];
  editingElementId: string | null;
  agentPreviewElementIds?: Set<string>;
  onSetEditingElementId: (id: string | null) => void;
  onSelectPage: (pageId: string) => void;
  onSelectElements: (ids: string[]) => void;
  onAddElement: (pageId: string, element: CanvasElement, select?: boolean) => void;
  onUpdateElement: (
    elementId: string,
    updater: (el: CanvasElement) => CanvasElement,
    options?: { recordHistory?: boolean }
  ) => void;
  onUpdateElementsBatch: (
    updates: Array<{ id: string; x: number; y: number; width?: number; height?: number }>,
    options?: { recordHistory?: boolean }
  ) => void;
  onReplacePageElements: (
    pageId: string,
    elements: CanvasElement[],
    options?: { recordHistory?: boolean }
  ) => void;
  onBeginInteractionSnapshot: () => void;
  onCommitInteractionSnapshot: () => void;
  onDeleteElement: (elementId: string) => void;
  onSwitchToSelectTool: () => void;
}

interface ShapeDraft {
  pageId: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface LassoDraft {
  pageId: string;
  points: Array<{ x: number; y: number }>;
  additive: boolean;
}

interface StrokeDraft {
  pageId: string;
  tool: StrokeToolKind;
  points: RawStrokePoint[];
  lastTime: number;
}

interface EraserSession {
  pageId: string;
  lastPoint: { x: number; y: number };
  erasedAnything: boolean;
}

type DragSession =
  | {
      kind: "pan";
      startClientX: number;
      startClientY: number;
      startScrollLeft: number;
      startScrollTop: number;
    }
  | {
      kind: "move";
      startClientX: number;
      startClientY: number;
      moved: boolean;
      items: Array<{ id: string; startX: number; startY: number }>;
    }
  | {
      kind: "resize";
      elementId: string;
      elementType: CanvasElement["type"];
      direction: ResizeHandleDirection;
      startClientX: number;
      startClientY: number;
      startX: number;
      startY: number;
      startWidth: number;
      startHeight: number;
      resized: boolean;
    };

function isInkTool(
  tool: WorkspaceDrawingTool | null
): tool is StrokeToolKind {
  return tool === "pen" || tool === "pencil" || tool === "highlighter";
}

function computeStrokePressure(
  event: PointerEvent | React.PointerEvent,
  prevPt?: { x: number; y: number; time: number },
  currPt?: { x: number; y: number; time: number }
): number {
  if (
    event.pointerType === "pen" &&
    event.pressure > 0 &&
    event.pressure <= 1
  ) {
    return Math.max(0.18, Math.min(1, event.pressure));
  }
  if (prevPt && currPt) {
    const dt = Math.max(4, currPt.time - prevPt.time);
    const dist = Math.hypot(currPt.x - prevPt.x, currPt.y - prevPt.y);
    const velocity = dist / dt;
    return Math.max(0.28, Math.min(0.92, 0.88 - velocity * 0.25));
  }
  return 0.62;
}

export function WorkspaceCanvas({
  notebookId,
  scrollContainerRef,
  pageRefs,
  notebookTitle,
  pages,
  activePageId,
  zoom,
  paperFormat,
  activeTool,
  activeDrawingTool,
  spacePanning,
  toolSettings,
  activeShapeKind,
  shapeStrokeColor,
  shapeFillColor,
  shapeStrokeWidth,
  activeStickyColor,
  selectedElementIds,
  editingElementId,
  agentPreviewElementIds,
  onSetEditingElementId,
  onSelectPage,
  onSelectElements,
  onAddElement,
  onUpdateElement,
  onUpdateElementsBatch,
  onReplacePageElements,
  onBeginInteractionSnapshot,
  onCommitInteractionSnapshot,
  onDeleteElement,
  onSwitchToSelectTool,
}: WorkspaceCanvasProps) {
  const { width: paperWidth, height: paperHeight } =
    PAPER_DIMENSIONS[paperFormat];

  const isHandActive = activeTool === "hand" || spacePanning;
  const isInkActive = !isHandActive && isInkTool(activeDrawingTool);
  const isEraserActive = !isHandActive && activeDrawingTool === "eraser";
  const isLassoActive = !isHandActive && activeDrawingTool === "lasso";
  const isShapesActive = !isHandActive && activeDrawingTool === "shapes";

  const [isPanningDrag, setIsPanningDrag] = useState(false);
  const [shapeDraft, setShapeDraft] = useState<ShapeDraft | null>(null);
  const [lassoDraft, setLassoDraft] = useState<LassoDraft | null>(null);
  const [strokeDraft, setStrokeDraft] = useState<StrokeDraft | null>(null);
  const [eraserCursor, setEraserCursor] = useState<{
    pageId: string;
    x: number;
    y: number;
  } | null>(null);

  const dragSessionRef = useRef<DragSession | null>(null);
  const shapeDraftRef = useRef<ShapeDraft | null>(null);
  const lassoDraftRef = useRef<LassoDraft | null>(null);
  const strokeDraftRef = useRef<StrokeDraft | null>(null);
  const eraserSessionRef = useRef<EraserSession | null>(null);

  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => setContainerWidth(el.clientWidth);
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollContainerRef]);

  const horizontalPad = containerWidth > 0 && containerWidth < 640 ? 32 : 64;
  const fitScale =
    containerWidth > 0 && zoom <= 1
      ? Math.min(1, Math.max(0.35, (containerWidth - horizontalPad) / paperWidth))
      : 1;
  const effectiveZoom = zoom * fitScale;

  const pagesRef = useRef(pages);
  const toolSettingsRef = useRef(toolSettings);
  useEffect(() => {
    pagesRef.current = pages;
    toolSettingsRef.current = toolSettings;
  }, [pages, toolSettings]);

  const getPageCoords = useCallback(
    (pageEl: HTMLElement, clientX: number, clientY: number) => {
      const rect = pageEl.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(paperWidth, (clientX - rect.left) / effectiveZoom)),
        y: Math.max(0, Math.min(paperHeight, (clientY - rect.top) / effectiveZoom)),
      };
    },
    [paperWidth, paperHeight, effectiveZoom]
  );

  const applyEraseStep = useCallback(
    (
      pageId: string,
      pts: Array<{ x: number; y: number }>,
      session: EraserSession
    ) => {
      const page = pagesRef.current.find((p) => p.id === pageId);
      if (!page) return;
      const { mode, thickness } = toolSettingsRef.current.eraser;
      const radius = Math.max(4, thickness / 2);

      const result =
        mode === "pixel"
          ? eraseStrokesWithPixelMode(page.elements, pts, radius)
          : eraseStrokesWithStrokeMode(page.elements, pts, radius);

      if (result.changed) {
        session.erasedAnything = true;
        pagesRef.current = pagesRef.current.map((p) =>
          p.id === pageId ? { ...p, elements: result.nextElements } : p
        );
        onReplacePageElements(pageId, result.nextElements, {
          recordHistory: false,
        });
      }
    },
    [onReplacePageElements]
  );

  // Global pointer move & up handlers
  useEffect(() => {
    function handleWindowPointerMove(event: PointerEvent) {
      const session = dragSessionRef.current;
      if (session) {
        if (session.kind === "pan") {
          const container = scrollContainerRef.current;
          if (!container) return;
          const dx = event.clientX - session.startClientX;
          const dy = event.clientY - session.startClientY;
          container.scrollLeft = session.startScrollLeft - dx;
          container.scrollTop = session.startScrollTop - dy;
          return;
        }

        if (session.kind === "move") {
          const dx = (event.clientX - session.startClientX) / effectiveZoom;
          const dy = (event.clientY - session.startClientY) / effectiveZoom;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            session.moved = true;
          }
          onUpdateElementsBatch(
            session.items.map((item) => ({
              id: item.id,
              x: item.startX + dx,
              y: item.startY + dy,
            })),
            { recordHistory: false }
          );
          return;
        }

        if (session.kind === "resize") {
          const dx = (event.clientX - session.startClientX) / effectiveZoom;
          const dy = (event.clientY - session.startClientY) / effectiveZoom;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            session.resized = true;
          }

          const minW = session.elementType === "shape" ? 16 : 48;
          const minH = session.elementType === "shape" ? 16 : 32;
          const dir = session.direction;
          const keepAspect =
            event.shiftKey ||
            (session.elementType === "image" &&
              (dir === "nw" || dir === "ne" || dir === "se" || dir === "sw"));
          const aspect = session.startWidth / Math.max(1, session.startHeight);

          let nextX = session.startX;
          let nextY = session.startY;
          let nextW = session.startWidth;
          let nextH = session.startHeight;

          if (dir.includes("e")) {
            nextW = Math.max(minW, session.startWidth + dx);
          }
          if (dir.includes("s")) {
            nextH = Math.max(minH, session.startHeight + dy);
          }
          if (dir.includes("w")) {
            const candidateW = Math.max(minW, session.startWidth - dx);
            nextX = session.startX + (session.startWidth - candidateW);
            nextW = candidateW;
          }
          if (dir.includes("n")) {
            const candidateH = Math.max(minH, session.startHeight - dy);
            nextY = session.startY + (session.startHeight - candidateH);
            nextH = candidateH;
          }

          if (keepAspect) {
            if (dir === "n" || dir === "s") {
              nextW = Math.max(minW, nextH * aspect);
            } else if (dir === "e" || dir === "w") {
              nextH = Math.max(minH, nextW / aspect);
            } else {
              const scaleW = nextW / session.startWidth;
              const scaleH = nextH / session.startHeight;
              if (Math.abs(scaleW - 1) >= Math.abs(scaleH - 1)) {
                const lockedH = Math.max(minH, nextW / aspect);
                if (dir.includes("n")) {
                  nextY = session.startY + (session.startHeight - lockedH);
                }
                nextH = lockedH;
              } else {
                const lockedW = Math.max(minW, nextH * aspect);
                if (dir.includes("w")) {
                  nextX = session.startX + (session.startWidth - lockedW);
                }
                nextW = lockedW;
              }
            }
          }

          onUpdateElementsBatch(
            [
              {
                id: session.elementId,
                x: nextX,
                y: nextY,
                width: nextW,
                height: nextH,
              },
            ],
            { recordHistory: false }
          );
          return;
        }
      }

      if (strokeDraftRef.current) {
        const draft = strokeDraftRef.current;
        const pageEl = pageRefs.current[draft.pageId];
        if (!pageEl) return;
        const pt = getPageCoords(pageEl, event.clientX, event.clientY);
        const last = draft.points[draft.points.length - 1];
        const minDist = draft.tool === "highlighter" ? 3 : 1.5;
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= minDist) {
          const now = event.timeStamp;
          const pressure = computeStrokePressure(
            event,
            last
              ? { x: last.x, y: last.y, time: draft.lastTime }
              : undefined,
            { x: pt.x, y: pt.y, time: now }
          );
          const updated: StrokeDraft = {
            ...draft,
            points: [...draft.points, { x: pt.x, y: pt.y, pressure }],
            lastTime: now,
          };
          strokeDraftRef.current = updated;
          setStrokeDraft(updated);
        }
        return;
      }

      if (eraserSessionRef.current) {
        const er = eraserSessionRef.current;
        const pageEl = pageRefs.current[er.pageId];
        if (!pageEl) return;
        const pt = getPageCoords(pageEl, event.clientX, event.clientY);
        setEraserCursor({ pageId: er.pageId, x: pt.x, y: pt.y });
        applyEraseStep(er.pageId, [er.lastPoint, pt], er);
        er.lastPoint = pt;
        return;
      }

      if (shapeDraftRef.current) {
        const pageEl = pageRefs.current[shapeDraftRef.current.pageId];
        if (!pageEl) return;
        const pt = getPageCoords(pageEl, event.clientX, event.clientY);
        const updated: ShapeDraft = {
          ...shapeDraftRef.current,
          currentX: pt.x,
          currentY: pt.y,
        };
        shapeDraftRef.current = updated;
        setShapeDraft(updated);
        return;
      }

      if (lassoDraftRef.current) {
        const pageEl = pageRefs.current[lassoDraftRef.current.pageId];
        if (!pageEl) return;
        const pt = getPageCoords(pageEl, event.clientX, event.clientY);
        const pts = lassoDraftRef.current.points;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 4) {
          const updated: LassoDraft = {
            ...lassoDraftRef.current,
            points: [...pts, pt],
          };
          lassoDraftRef.current = updated;
          setLassoDraft(updated);
        }
      }
    }

    function handleWindowPointerUp() {
      const session = dragSessionRef.current;
      if (session) {
        dragSessionRef.current = null;
        if (session.kind === "pan") {
          setIsPanningDrag(false);
        } else if (
          (session.kind === "move" && session.moved) ||
          (session.kind === "resize" && session.resized)
        ) {
          onCommitInteractionSnapshot();
        }
      }

      if (strokeDraftRef.current) {
        const draft = strokeDraftRef.current;
        strokeDraftRef.current = null;
        setStrokeDraft(null);

        const page = pagesRef.current.find((p) => p.id === draft.pageId);
        if (page && draft.points.length > 0) {
          const settings = toolSettingsRef.current;
          const color =
            draft.tool === "pen"
              ? settings.pen.color
              : draft.tool === "pencil"
                ? settings.pencil.color
                : settings.highlighter.color;
          const strokeWidth =
            draft.tool === "pen"
              ? settings.pen.thickness
              : draft.tool === "pencil"
                ? settings.pencil.thickness
                : settings.highlighter.thickness;
          const opacity =
            draft.tool === "highlighter"
              ? settings.highlighter.opacity
              : undefined;

          const newStroke = createStrokeElement({
            pageId: page.id,
            tool: draft.tool,
            points: draft.points,
            color,
            strokeWidth,
            opacity,
            zIndex: getNextZIndex(page.elements),
          });
          onAddElement(page.id, newStroke, false);
        }
      }

      if (eraserSessionRef.current) {
        const er = eraserSessionRef.current;
        eraserSessionRef.current = null;
        if (er.erasedAnything) {
          onCommitInteractionSnapshot();
        }
      }

      if (shapeDraftRef.current) {
        const draft = shapeDraftRef.current;
        shapeDraftRef.current = null;
        setShapeDraft(null);

        const page = pagesRef.current.find((p) => p.id === draft.pageId);
        if (page) {
          const rawDx = draft.currentX - draft.startX;
          const rawDy = draft.currentY - draft.startY;
          const draggedFarEnough = Math.hypot(rawDx, rawDy) > 8;

          const x = draggedFarEnough
            ? Math.min(draft.startX, draft.currentX)
            : Math.max(0, draft.startX - 70);
          const y = draggedFarEnough
            ? Math.min(draft.startY, draft.currentY)
            : Math.max(0, draft.startY - 45);
          const width = draggedFarEnough
            ? Math.max(20, Math.abs(rawDx))
            : 140;
          const height = draggedFarEnough
            ? Math.max(20, Math.abs(rawDy))
            : activeShapeKind === "line" || activeShapeKind === "arrow"
              ? 36
              : 90;

          let startRel = { x: 0, y: 0.5 };
          let endRel = { x: 1, y: 0.5 };
          if (draggedFarEnough) {
            startRel = {
              x: rawDx >= 0 ? 0 : 1,
              y: rawDy >= 0 ? 0 : 1,
            };
            endRel = {
              x: rawDx >= 0 ? 1 : 0,
              y: rawDy >= 0 ? 1 : 0,
            };
          }

          const newShape = createShapeElement({
            pageId: page.id,
            shapeType: activeShapeKind,
            x,
            y,
            width,
            height,
            zIndex: getNextZIndex(page.elements),
            strokeColor: shapeStrokeColor,
            fillColor: shapeFillColor,
            strokeWidth: shapeStrokeWidth,
            startRel,
            endRel,
          });
          onAddElement(page.id, newShape, true);
          onSwitchToSelectTool();
        }
      }

      if (lassoDraftRef.current) {
        const draft = lassoDraftRef.current;
        lassoDraftRef.current = null;
        setLassoDraft(null);

        const page = pagesRef.current.find((p) => p.id === draft.pageId);
        if (page) {
          const hitIds = page.elements
            .filter((el) => doesRectIntersectLassoPath(el, draft.points))
            .map((el) => el.id);
          if (draft.additive) {
            const merged = Array.from(
              new Set([...selectedElementIds, ...hitIds])
            );
            onSelectElements(merged);
          } else {
            onSelectElements(hitIds);
          }
          onSwitchToSelectTool();
        }
      }
    }

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
    };
  }, [
    activeShapeKind,
    applyEraseStep,
    getPageCoords,
    onAddElement,
    onCommitInteractionSnapshot,
    onSelectElements,
    onSwitchToSelectTool,
    onUpdateElementsBatch,
    pageRefs,
    scrollContainerRef,
    selectedElementIds,
    shapeFillColor,
    shapeStrokeColor,
    shapeStrokeWidth,
    effectiveZoom,
  ]);

  function handleCanvasContainerPointerDown(
    event: React.PointerEvent<HTMLElement>
  ) {
    if (isHandActive) {
      const container = scrollContainerRef.current;
      if (!container) return;
      event.preventDefault();
      setIsPanningDrag(true);
      dragSessionRef.current = {
        kind: "pan",
        startClientX: event.clientX,
        startClientY: event.clientY,
        startScrollLeft: container.scrollLeft,
        startScrollTop: container.scrollTop,
      };
      return;
    }

    if (event.target === event.currentTarget) {
      onSelectElements([]);
    }
  }

  function handlePageSurfacePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    page: WorkspacePage
  ) {
    if (isHandActive) return;

    // Never swallow clicks aimed at an element's floating contextual controls
    if (
      (event.target as HTMLElement).closest("[data-floating-controls='true']")
    ) {
      return;
    }

    onSelectPage(page.id);
    const pageEl = pageRefs.current[page.id];
    if (!pageEl) return;

    const pt = getPageCoords(pageEl, event.clientX, event.clientY);

    if (isInkActive && isInkTool(activeDrawingTool)) {
      event.preventDefault();
      event.stopPropagation();
      onSelectElements([]);
      const now = event.timeStamp;
      const pressure = computeStrokePressure(event);
      const draft: StrokeDraft = {
        pageId: page.id,
        tool: activeDrawingTool,
        points: [{ x: pt.x, y: pt.y, pressure }],
        lastTime: now,
      };
      strokeDraftRef.current = draft;
      setStrokeDraft(draft);
      return;
    }

    if (isEraserActive) {
      event.preventDefault();
      event.stopPropagation();
      onSelectElements([]);
      onBeginInteractionSnapshot();
      const session: EraserSession = {
        pageId: page.id,
        lastPoint: pt,
        erasedAnything: false,
      };
      eraserSessionRef.current = session;
      setEraserCursor({ pageId: page.id, x: pt.x, y: pt.y });
      applyEraseStep(page.id, [pt], session);
      return;
    }

    if (isLassoActive) {
      event.preventDefault();
      event.stopPropagation();
      const draft: LassoDraft = {
        pageId: page.id,
        points: [pt],
        additive: event.shiftKey,
      };
      lassoDraftRef.current = draft;
      setLassoDraft(draft);
      return;
    }

    if (isShapesActive) {
      event.preventDefault();
      event.stopPropagation();
      const draft: ShapeDraft = {
        pageId: page.id,
        startX: pt.x,
        startY: pt.y,
        currentX: pt.x,
        currentY: pt.y,
      };
      shapeDraftRef.current = draft;
      setShapeDraft(draft);
      return;
    }

    const clickedElement = (event.target as HTMLElement).closest(
      "[data-canvas-element='true']"
    );
    if (clickedElement) return;

    if (activeTool === "text") {
      event.preventDefault();
      const newText = createTextElement({
        pageId: page.id,
        x: pt.x,
        y: pt.y,
        zIndex: getNextZIndex(page.elements),
        pageWidth: paperWidth,
        pageHeight: paperHeight,
      });
      onAddElement(page.id, newText, true);
      onSwitchToSelectTool();
      return;
    }

    if (activeTool === "sticky-note") {
      event.preventDefault();
      const newSticky = createStickyNoteElement({
        pageId: page.id,
        x: pt.x - 110,
        y: pt.y - 30,
        zIndex: getNextZIndex(page.elements),
        pageWidth: paperWidth,
        pageHeight: paperHeight,
        color: activeStickyColor,
      });
      onAddElement(page.id, newSticky, true);
      onSwitchToSelectTool();
      return;
    }

    onSelectElements([]);
  }

  function handleElementSelect(
    event: React.PointerEvent<HTMLDivElement>,
    element: CanvasElement
  ) {
    if (
      isHandActive ||
      isInkActive ||
      isEraserActive ||
      isLassoActive ||
      isShapesActive
    ) {
      return;
    }
    event.stopPropagation();
    onSelectPage(element.pageId);

    if (event.shiftKey) {
      if (selectedElementIds.includes(element.id)) {
        onSelectElements(selectedElementIds.filter((id) => id !== element.id));
      } else {
        onSelectElements([...selectedElementIds, element.id]);
      }
      return;
    }

    if (!selectedElementIds.includes(element.id)) {
      onSelectElements([element.id]);
    }
  }

  function handleElementStartDrag(
    event: React.PointerEvent<HTMLDivElement>,
    element: CanvasElement,
    page: WorkspacePage
  ) {
    if (
      isHandActive ||
      isInkActive ||
      isEraserActive ||
      isLassoActive ||
      isShapesActive
    ) {
      return;
    }
    event.stopPropagation();

    onBeginInteractionSnapshot();

    const activeIds = event.shiftKey
      ? Array.from(new Set([...selectedElementIds, element.id]))
      : selectedElementIds.includes(element.id)
        ? selectedElementIds
        : [element.id];

    const dragItems = page.elements
      .filter((el) => activeIds.includes(el.id))
      .map((el) => ({ id: el.id, startX: el.x, startY: el.y }));

    dragSessionRef.current = {
      kind: "move",
      startClientX: event.clientX,
      startClientY: event.clientY,
      moved: false,
      items:
        dragItems.length > 0
          ? dragItems
          : [{ id: element.id, startX: element.x, startY: element.y }],
    };
  }

  function handleElementStartResize(
    event: React.PointerEvent<HTMLButtonElement>,
    element: CanvasElement,
    direction: ResizeHandleDirection
  ) {
    if (isHandActive) return;
    event.preventDefault();
    event.stopPropagation();
    onBeginInteractionSnapshot();

    dragSessionRef.current = {
      kind: "resize",
      elementId: element.id,
      elementType: element.type,
      direction,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: element.x,
      startY: element.y,
      startWidth: element.width,
      startHeight: element.height,
      resized: false,
    };
  }

  const cursorClass = isHandActive
    ? isPanningDrag
      ? "cursor-grabbing"
      : "cursor-grab"
    : isEraserActive
      ? "cursor-none"
      : activeDrawingTool
        ? "cursor-crosshair"
        : activeTool === "text"
          ? "cursor-text"
          : activeTool === "sticky-note"
            ? "cursor-crosshair"
            : "cursor-default";

  const pointerPassthrough =
    isHandActive ||
    isInkActive ||
    isEraserActive ||
    isLassoActive ||
    isShapesActive;

  return (
    <main
      ref={scrollContainerRef}
      aria-label="Notebook workspace canvas"
      onPointerDown={handleCanvasContainerPointerDown}
      className={cn(
        "relative flex-1 overflow-auto bg-[#F8F9FA] dark:bg-zinc-950",
        isHandActive && (isPanningDrag ? "cursor-grabbing" : "cursor-grab")
      )}
    >
      <div className="box-border mx-auto flex min-h-full w-fit min-w-full flex-col items-center gap-[32px] px-4 py-[40px] pb-[140px] sm:px-8">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const activeShapePreview =
            shapeDraft && shapeDraft.pageId === page.id ? shapeDraft : null;
          const activeLassoPreview =
            lassoDraft && lassoDraft.pageId === page.id ? lassoDraft : null;
          const activeStrokePreview =
            strokeDraft && strokeDraft.pageId === page.id ? strokeDraft : null;
          const activeEraser =
            isEraserActive && eraserCursor && eraserCursor.pageId === page.id
              ? eraserCursor
              : null;

          return (
            <div
              key={page.id}
              ref={(el) => {
                pageRefs.current[page.id] = el;
              }}
              data-page-id={page.id}
              style={{
                width: paperWidth * effectiveZoom,
                height: paperHeight * effectiveZoom,
              }}
              className="relative box-border max-w-full shrink-0"
            >
              <div
                onPointerDown={(e) => handlePageSurfacePointerDown(e, page)}
                onPointerMove={(e) => {
                  if (!isEraserActive || eraserSessionRef.current) return;
                  const pageEl = pageRefs.current[page.id];
                  if (!pageEl) return;
                  const pt = getPageCoords(pageEl, e.clientX, e.clientY);
                  setEraserCursor({ pageId: page.id, x: pt.x, y: pt.y });
                }}
                onPointerLeave={() => {
                  if (eraserCursor?.pageId === page.id && !eraserSessionRef.current) {
                    setEraserCursor(null);
                  }
                }}
                style={{
                  width: paperWidth,
                  height: paperHeight,
                  transform: `scale(${effectiveZoom})`,
                  transformOrigin: "top left",
                  touchAction: pointerPassthrough ? "none" : "auto",
                  ...getBasicPatternStyle(page.template),
                }}
                className={cn(
                  "relative box-border overflow-hidden rounded-[3px] border bg-[#FFFFFF] shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-[border-color] duration-150 select-none dark:shadow-[0_4px_24px_rgba(0,0,0,0.45)]",
                  cursorClass,
                  isActive
                    ? "border-[#D1D5DB] dark:border-zinc-600"
                    : "border-[#E5E7EB] dark:border-zinc-800"
                )}
              >
                {/* Template Background Layer */}
                <div className="pointer-events-none absolute inset-0">
                  <PageTemplateSurface
                    template={page.template}
                    notebookTitle={notebookTitle}
                    pageNumber={index + 1}
                    totalPages={pages.length}
                    hasSampleContent={Boolean(page.hasSampleContent)}
                  />
                </div>

                {/* Interactive Canvas Elements Layer */}
                <div
                  className={cn(
                    "absolute inset-0 z-10",
                    pointerPassthrough && "pointer-events-none"
                  )}
                >
                  {page.elements.map((element) => {
                    const isSelected = selectedElementIds.includes(element.id);
                    return (
                      <CanvasElementItem
                        key={element.id}
                        notebookId={notebookId}
                        element={element}
                        pageTemplate={page.template}
                        zoom={effectiveZoom}
                        isSelected={isSelected}
                        isMultiSelected={selectedElementIds.length > 1}
                        isEditing={isSelected && editingElementId === element.id}
                        isAgentPreview={Boolean(
                          agentPreviewElementIds?.has(element.id)
                        )}
                        onStartEdit={() => onSetEditingElementId(element.id)}
                        onEndEdit={() => onSetEditingElementId(null)}
                        onSelect={(e) => handleElementSelect(e, element)}
                        onStartDrag={(e) =>
                          handleElementStartDrag(e, element, page)
                        }
                        onStartResize={(e, dir) =>
                          handleElementStartResize(e, element, dir)
                        }
                        onUpdateElement={onUpdateElement}
                        onDeleteElement={onDeleteElement}
                      />
                    );
                  })}
                </div>

                {/* Live Freehand Stroke Preview */}
                {activeStrokePreview && (
                  <StrokeDraftOverlay
                    draft={activeStrokePreview}
                    pageWidth={paperWidth}
                    pageHeight={paperHeight}
                    settings={toolSettings}
                  />
                )}

                {/* Live Eraser Ring Preview */}
                {activeEraser && (
                  <div
                    aria-hidden="true"
                    style={{
                      left: `${activeEraser.x}px`,
                      top: `${activeEraser.y}px`,
                      width: `${toolSettings.eraser.thickness}px`,
                      height: `${toolSettings.eraser.thickness}px`,
                      borderWidth: `${1.5 / Math.max(0.5, effectiveZoom)}px`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className="pointer-events-none absolute z-30 rounded-full border-[#4F46E5] bg-white/45 shadow-xs"
                  />
                )}

                {/* Live Shape Creation Preview */}
                {activeShapePreview && (
                  <ShapeDraftOverlay
                    draft={activeShapePreview}
                    shapeType={activeShapeKind}
                    strokeColor={shapeStrokeColor}
                    fillColor={shapeFillColor}
                    strokeWidth={shapeStrokeWidth}
                  />
                )}

                {/* Live Lasso Marquee Preview */}
                {activeLassoPreview && (
                  <svg
                    width={paperWidth}
                    height={paperHeight}
                    className="pointer-events-none absolute inset-0 z-30"
                  >
                    <polygon
                      points={activeLassoPreview.points
                        .map((p) => `${p.x},${p.y}`)
                        .join(" ")}
                      fill="rgba(79, 70, 229, 0.08)"
                      stroke="#4F46E5"
                      strokeWidth={1.5 / Math.max(0.5, effectiveZoom)}
                      strokeDasharray={`${5 / Math.max(0.5, effectiveZoom)} ${4 / Math.max(0.5, effectiveZoom)}`}
                    />
                  </svg>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

function StrokeDraftOverlay({
  draft,
  pageWidth,
  pageHeight,
  settings,
}: {
  draft: StrokeDraft;
  pageWidth: number;
  pageHeight: number;
  settings: ToolTraySettings;
}) {
  const normalized = draft.points.map((p) => ({
    x: p.x / pageWidth,
    y: p.y / pageHeight,
    pressure: p.pressure,
  }));

  if (draft.tool === "pen") {
    const d = buildVariableWidthPenPath(
      normalized,
      pageWidth,
      pageHeight,
      settings.pen.thickness
    );
    return (
      <svg
        width={pageWidth}
        height={pageHeight}
        className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      >
        <path d={d} fill={settings.pen.color} />
      </svg>
    );
  }

  const centerline = buildSmoothCenterlinePath(
    normalized,
    pageWidth,
    pageHeight
  );

  if (draft.tool === "pencil") {
    return (
      <svg
        width={pageWidth}
        height={pageHeight}
        className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      >
        <path
          d={centerline}
          fill="none"
          stroke={settings.pencil.color}
          strokeWidth={settings.pencil.thickness}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.8}
          strokeDasharray={`${Math.max(1.5, settings.pencil.thickness * 0.9)} ${Math.max(0.8, settings.pencil.thickness * 0.35)}`}
        />
      </svg>
    );
  }

  return (
    <svg
      width={pageWidth}
      height={pageHeight}
      className="pointer-events-none absolute inset-0 z-30 overflow-visible mix-blend-multiply"
    >
      <path
        d={centerline}
        fill="none"
        stroke={settings.highlighter.color}
        strokeWidth={settings.highlighter.thickness}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={settings.highlighter.opacity}
      />
    </svg>
  );
}

function ShapeDraftOverlay({
  draft,
  shapeType,
  strokeColor,
  fillColor,
  strokeWidth,
}: {
  draft: ShapeDraft;
  shapeType: ShapeKind;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
}) {
  const x = Math.min(draft.startX, draft.currentX);
  const y = Math.min(draft.startY, draft.currentY);
  const w = Math.max(2, Math.abs(draft.currentX - draft.startX));
  const h = Math.max(2, Math.abs(draft.currentY - draft.startY));

  return (
    <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
      <defs>
        <marker
          id="draft-arrow"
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
          x={x}
          y={y}
          width={w}
          height={h}
          rx={6}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      )}
      {shapeType === "ellipse" && (
        <ellipse
          cx={x + w / 2}
          cy={y + h / 2}
          rx={w / 2}
          ry={h / 2}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      )}
      {shapeType === "line" && (
        <line
          x1={draft.startX}
          y1={draft.startY}
          x2={draft.currentX}
          y2={draft.currentY}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      )}
      {shapeType === "arrow" && (
        <line
          x1={draft.startX}
          y1={draft.startY}
          x2={draft.currentX}
          y2={draft.currentY}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          markerEnd="url(#draft-arrow)"
        />
      )}
    </svg>
  );
}
