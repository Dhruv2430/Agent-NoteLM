"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNotebookDoc } from "@/hooks/use-notebook-doc";
import type { AgentWriteToolCall } from "@/lib/notebooks/elements";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { AgentSidebar } from "@/components/notebook-workspace/agent-sidebar";
import {
  applyAgentWriteToolCalls,
  cloneElementWithOffset,
  createCodeElement,
  createEquationElement,
  createLinkElement,
  createListElement,
  createStickyNoteElement,
  createTableElement,
  generateElementId,
  getNextZIndex,
  markdownToCanvasElements,
  placeElementsInFreeSpace,
} from "@/components/notebook-workspace/element-factory";
import { FloatingToolbar } from "@/components/notebook-workspace/floating-toolbar";
import { PageSidebar } from "@/components/notebook-workspace/page-sidebar";
import {
  DEFAULT_TOOL_TRAY_SETTINGS,
  MAX_ZOOM,
  MIN_ZOOM,
  PAPER_DIMENSIONS,
  resolveInitialWorkspaceTemplate,
  ZOOM_STEP,
  type CanvasElement,
  type LinkElementContent,
  type ListKind,
  type PagePaperFormat,
  type SaveStatus,
  type ShapeKind,
  type StickyColorId,
  type ToolTrayDockPosition,
  type ToolTraySettings,
  type WorkspaceDrawingTool,
  type WorkspacePage,
  type WorkspacePageTemplate,
  type WorkspacePrimaryTool,
} from "@/components/notebook-workspace/types";
import {
  readImageNaturalDimensions,
  uploadWorkspaceAsset,
} from "@/components/notebook-workspace/upload-client";
import { WorkspaceCanvas } from "@/components/notebook-workspace/workspace-canvas";
import { WorkspaceHeader } from "@/components/notebook-workspace/workspace-header";
import {
  WorkspaceModals,
  type WorkspaceModalType,
} from "@/components/notebook-workspace/workspace-modals";

interface NotebookWorkspaceProps {
  notebook: SerializedNotebook;
  initialPages?: WorkspacePage[];
  isDemo?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  return Boolean(target.closest("[contenteditable='true']"));
}

export function NotebookWorkspace({
  notebook,
  initialPages,
  isDemo = false,
}: NotebookWorkspaceProps) {
  const initialTemplate = resolveInitialWorkspaceTemplate(
    notebook.defaultTemplate
  );
  const isMobile = useIsMobile();

  const {
    pages,
    setPages,
    pagesRef,
    defaultTemplate,
    setDefaultTemplate,
    defaultTemplateRef,
    paperFormat,
    setPaperFormat,
    activePageId,
    setActivePageId,
    activePageIdRef,
    historyCounts,
    pushHistorySnapshot,
    flushPendingTextSnapshot,
    beginInteractionSnapshot,
    commitInteractionSnapshot,
    scheduleDebouncedTextSnapshot,
    undo,
    redo,
    pendingAgentBatch,
    applyAgentBatch,
    applyAgentStreamStep,
    keepAgentBatch,
    discardAgentBatch,
    getPageSummary,
  } = useNotebookDoc({
    initialTemplate,
    initialPages,
  });

  const [title, setTitle] = useState(notebook.title);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [agentOpen, setAgentOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<WorkspacePrimaryTool>("cursor");
  const [activeDrawingTool, setActiveDrawingTool] =
    useState<WorkspaceDrawingTool | null>(null);
  const [spacePanning, setSpacePanning] = useState(false);

  const [toolSettings, setToolSettings] = useState<ToolTraySettings>(
    DEFAULT_TOOL_TRAY_SETTINGS
  );
  const [dockPosition, setDockPosition] =
    useState<ToolTrayDockPosition>("bottom");
  const [activeStickyColor, setActiveStickyColor] =
    useState<StickyColorId>("yellow");
  const [activeShapeKind, setActiveShapeKind] =
    useState<ShapeKind>("rectangle");
  const [shapeStrokeColor, setShapeStrokeColor] = useState<string>("#111827");
  const [shapeFillColor, setShapeFillColor] = useState<string>("transparent");
  const [shapeStrokeWidth, setShapeStrokeWidth] = useState<number>(2);

  const [zoom, setZoom] = useState<number>(1);
  const [templatePickerPageId, setTemplatePickerPageId] = useState<string>(
    () => initialPages?.[0]?.id ?? pages[0]?.id ?? ""
  );
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<WorkspaceModalType>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState<{
    fileName: string;
    percent: number;
  } | null>(null);

  // Clipboard for Copy / Paste
  const clipboardRef = useRef<CanvasElement[]>([]);

  const selectedIdsRef = useRef(selectedElementIds);

  useEffect(() => {
    selectedIdsRef.current = selectedElementIds;
  }, [selectedElementIds]);

  // Autosave refs
  const hasHydratedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveAbortRef = useRef<AbortController | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (saveAbortRef.current) saveAbortRef.current.abort();
    };
  }, []);

  const handleBeginInteractionSnapshot = beginInteractionSnapshot;
  const handleCommitInteractionSnapshot = commitInteractionSnapshot;

  const performUndo = useCallback(() => {
    if (undo()) {
      setSelectedElementIds([]);
    }
  }, [undo]);

  const performRedo = useCallback(() => {
    if (redo()) {
      setSelectedElementIds([]);
    }
  }, [redo]);

  // Debounced autosave (~900ms after last mutation)
  const executeSave = useCallback(async () => {
    if (isDemo || notebook.id === "demo") return;

    if (saveAbortRef.current) {
      saveAbortRef.current.abort();
    }
    const controller = new AbortController();
    saveAbortRef.current = controller;

    setSaveStatus("saving");
    try {
      const payload = {
        defaultTemplate: defaultTemplateRef.current,
        pages: pagesRef.current.map((page, index) => ({
          id: page.id,
          pageIndex: index,
          template: page.template,
          dimensions: page.dimensions,
          hasSampleContent: Boolean(page.hasSampleContent),
          elements: page.elements.map((el) => ({
            id: el.id,
            type: el.type,
            x: el.x,
            y: el.y,
            width: el.width,
            height: el.height,
            zIndex: el.zIndex,
            rotation: el.rotation,
            style: el.style,
            content: el.content,
          })),
        })),
      };

      const res = await fetch(`/api/notebooks/${notebook.id}/workspace`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        setSaveStatus("error");
        return;
      }

      setSaveStatus("saved");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setSaveStatus("error");
    }
  }, [defaultTemplateRef, isDemo, notebook.id, pagesRef]);

  useEffect(() => {
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      return;
    }

    if (isDemo || notebook.id === "demo") return;

    const statusTimer = setTimeout(() => {
      setSaveStatus("saving");
    }, 0);

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      void executeSave();
    }, 900);

    return () => {
      clearTimeout(statusTimer);
    };
  }, [pages, defaultTemplate, executeSave, isDemo, notebook.id]);

  // Hydrate remembered per-tool tray settings on client without SSR mismatch
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      }
      try {
        const raw = window.localStorage.getItem("inkfolio:tool-tray-settings");
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ToolTraySettings>;
          setToolSettings((prev) => ({
            pen: { ...prev.pen, ...parsed.pen },
            pencil: { ...prev.pencil, ...parsed.pencil },
            highlighter: { ...prev.highlighter, ...parsed.highlighter },
            eraser: { ...prev.eraser, ...parsed.eraser },
          }));
        }
        const savedDock = window.localStorage.getItem("inkfolio:tool-tray-dock");
        if (
          savedDock === "left" ||
          savedDock === "right" ||
          savedDock === "bottom"
        ) {
          setDockPosition(savedDock);
        }
      } catch {
        // Ignore storage read errors
      }
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  // Track which page is mostly visible during scrolling
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio)
          ) {
            bestEntry = entry;
          }
        }
        const pageId = bestEntry?.target.getAttribute("data-page-id");
        if (pageId) {
          setActivePageId(pageId);
        }
      },
      {
        root,
        threshold: [0.35, 0.6, 0.85],
      }
    );

    for (const page of pages) {
      const el = pageRefs.current[page.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [pages, setActivePageId]);

  const scrollToPage = useCallback((pageId: string) => {
    setActivePageId(pageId);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = pageRefs.current[pageId];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }, [setActivePageId]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) =>
      Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100)
    );
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) =>
      Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100)
    );
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
  }, []);

  const handleDeleteElements = useCallback(
    (idsToDelete: string[]) => {
      if (idsToDelete.length === 0) return;
      const deleteSet = new Set(idsToDelete);
      pushHistorySnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      });
      setPages((prev) =>
        prev.map((page) => ({
          ...page,
          elements: page.elements.filter((el) => !deleteSet.has(el.id)),
        }))
      );
      setSelectedElementIds((prev) => prev.filter((id) => !deleteSet.has(id)));
    },
    [defaultTemplateRef, pagesRef, pushHistorySnapshot, setPages]
  );

  const handleCopySelected = useCallback(() => {
    const selected = selectedIdsRef.current;
    if (selected.length === 0) return;
    const selectedSet = new Set(selected);
    const copied: CanvasElement[] = [];
    for (const page of pagesRef.current) {
      for (const el of page.elements) {
        if (selectedSet.has(el.id)) {
          copied.push(structuredClone(el));
        }
      }
    }
    if (copied.length > 0) {
      clipboardRef.current = copied;
      showToast(
        copied.length === 1
          ? "Copied element"
          : `Copied ${copied.length} elements`
      );
    }
  }, [pagesRef, showToast]);

  const handlePasteElements = useCallback(() => {
    const copied = clipboardRef.current;
    if (copied.length === 0) return;

    const targetPageId =
      activePageIdRef.current || pagesRef.current[0]?.id || "";
    const targetPage = pagesRef.current.find((p) => p.id === targetPageId);
    if (!targetPage) return;

    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });

    let nextZ = getNextZIndex(targetPage.elements);
    const pasted = copied.map((item) => {
      const cloned = cloneElementWithOffset(item, targetPage.id, nextZ, 24);
      nextZ += 1;
      return cloned;
    });

    // Update clipboard items so subsequent Cmd+V cascades +24px further
    clipboardRef.current = pasted.map((item) => structuredClone(item));

    setPages((prev) =>
      prev.map((p) =>
        p.id === targetPage.id
          ? { ...p, elements: [...p.elements, ...pasted] }
          : p
      )
    );
    setSelectedElementIds(pasted.map((el) => el.id));
  }, [activePageIdRef, defaultTemplateRef, pagesRef, pushHistorySnapshot, setPages]);

  const handleDuplicateSelected = useCallback(() => {
    const selected = selectedIdsRef.current;
    if (selected.length === 0) return;
    const selectedSet = new Set(selected);

    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });

    const newIds: string[] = [];
    setPages((prev) =>
      prev.map((page) => {
        const matches = page.elements.filter((el) => selectedSet.has(el.id));
        if (matches.length === 0) return page;
        let nextZ = getNextZIndex(page.elements);
        const dupes = matches.map((el) => {
          const cloned = cloneElementWithOffset(el, page.id, nextZ, 24);
          nextZ += 1;
          newIds.push(cloned.id);
          return cloned;
        });
        return { ...page, elements: [...page.elements, ...dupes] };
      })
    );

    if (newIds.length > 0) {
      setSelectedElementIds(newIds);
    }
  }, [defaultTemplateRef, pagesRef, pushHistorySnapshot, setPages]);

  // Global keyboard shortcuts (Undo/Redo, Copy/Paste/Duplicate, Zoom, Delete, Tool shortcuts, Space Pan)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const editable = isEditableElement(event.target);
      const isMod = event.metaKey || event.ctrlKey;

      // Zoom shortcuts
      if (isMod) {
        if (event.key === "=" || event.key === "+") {
          event.preventDefault();
          handleZoomIn();
          return;
        }
        if (event.key === "-") {
          event.preventDefault();
          handleZoomOut();
          return;
        }
        if (event.key === "0") {
          event.preventDefault();
          handleZoomReset();
          return;
        }

        const lower = event.key.toLowerCase();
        if (!editable && lower === "z") {
          event.preventDefault();
          if (event.shiftKey) {
            performRedo();
          } else {
            performUndo();
          }
          return;
        }
        if (!editable && lower === "y") {
          event.preventDefault();
          performRedo();
          return;
        }
        if (!editable && lower === "c" && selectedIdsRef.current.length > 0) {
          event.preventDefault();
          handleCopySelected();
          return;
        }
        if (!editable && lower === "v" && clipboardRef.current.length > 0) {
          event.preventDefault();
          handlePasteElements();
          return;
        }
        if (!editable && lower === "d" && selectedIdsRef.current.length > 0) {
          event.preventDefault();
          handleDuplicateSelected();
          return;
        }
      }

      // Suppress single-key shortcuts when typing inside inputs/textareas/contentEditable
      if (editable || isMod || event.altKey) return;

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          setSpacePanning(true);
        }
        return;
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        if (selectedIdsRef.current.length > 0) {
          event.preventDefault();
          handleDeleteElements(selectedIdsRef.current);
        }
        return;
      }

      if (event.key === "Escape") {
        setSelectedElementIds([]);
        setActiveDrawingTool(null);
        setActiveTool("cursor");
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "v") {
        setActiveTool("cursor");
        setActiveDrawingTool(null);
      } else if (key === "p") {
        setActiveDrawingTool("pen");
      } else if (key === "b") {
        setActiveDrawingTool("pencil");
      } else if (key === "h") {
        setActiveDrawingTool("highlighter");
      } else if (key === "e") {
        setActiveDrawingTool("eraser");
      } else if (key === "l") {
        setActiveDrawingTool("lasso");
      } else if (key === "t") {
        setActiveTool("text");
        setActiveDrawingTool(null);
      } else if (key === "n") {
        setActiveTool("sticky-note");
        setActiveDrawingTool(null);
      } else if (key === "s") {
        setActiveDrawingTool("shapes");
      }
    }

    function handleKeyUp(event: KeyboardEvent) {
      if (event.code === "Space") {
        setSpacePanning(false);
      }
    }

    function handleWindowBlur() {
      setSpacePanning(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [
    handleCopySelected,
    handleDeleteElements,
    handleDuplicateSelected,
    handlePasteElements,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
    performRedo,
    performUndo,
  ]);

  async function handleTitleCommit(nextTitle: string) {
    const previous = title;
    setTitle(nextTitle);

    if (isDemo || notebook.id === "demo") {
      return;
    }

    try {
      const response = await fetch(`/api/notebooks/${notebook.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: nextTitle }),
      });
      if (!response.ok) {
        setTitle(previous);
        showToast("Unable to save notebook title");
      }
    } catch {
      setTitle(previous);
      showToast("Network error while renaming");
    }
  }

  function currentPaperDimensions(fmt: PagePaperFormat) {
    return {
      format: fmt,
      width: PAPER_DIMENSIONS[fmt].width,
      height: PAPER_DIMENSIONS[fmt].height,
    };
  }

  function handleAddPageAtEnd() {
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    const newPage: WorkspacePage = {
      id: generateElementId(),
      pageIndex: pages.length,
      template: defaultTemplate,
      dimensions: currentPaperDimensions(paperFormat),
      hasSampleContent: false,
      elements: [],
    };
    setPages((prev) => [...prev, newPage]);
    scrollToPage(newPage.id);
  }

  function handleAddPageBelow(afterPageId: string) {
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    const newPageId = generateElementId();
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === afterPageId);
      if (idx === -1) return prev;
      const sourceTemplate = prev[idx].template;
      const newPage: WorkspacePage = {
        id: newPageId,
        pageIndex: idx + 1,
        template: sourceTemplate,
        dimensions: currentPaperDimensions(paperFormat),
        hasSampleContent: false,
        elements: [],
      };
      const next = [...prev];
      next.splice(idx + 1, 0, newPage);
      return next.map((p, i) => ({ ...p, pageIndex: i }));
    });
    scrollToPage(newPageId);
  }

  function handleDuplicatePage(pageId: string) {
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    const duplicatedId = generateElementId();
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      if (idx === -1) return prev;
      const source = prev[idx];
      const duplicated: WorkspacePage = {
        id: duplicatedId,
        pageIndex: idx + 1,
        template: source.template,
        dimensions: { ...source.dimensions },
        hasSampleContent: source.hasSampleContent,
        elements: source.elements.map((el) => ({
          ...structuredClone(el),
          id: generateElementId(),
          pageId: duplicatedId,
        })),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, duplicated);
      return next.map((p, i) => ({ ...p, pageIndex: i }));
    });
    scrollToPage(duplicatedId);
  }

  function handleChangePageTemplate(
    pageId: string,
    template: WorkspacePageTemplate
  ) {
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    setPages((prev) =>
      prev.map((page) => (page.id === pageId ? { ...page, template } : page))
    );
  }

  function handleOpenTemplatePickerForPage(pageId: string) {
    setTemplatePickerPageId(pageId);
    setActiveModal("change-template");
  }

  function handleDeletePage(pageId: string) {
    if (pages.length <= 1) return;
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    setPages((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((p) => p.id === pageId);
      const next = prev
        .filter((p) => p.id !== pageId)
        .map((p, i) => ({ ...p, pageIndex: i }));
      if (activePageId === pageId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        if (fallback) {
          setActivePageId(fallback.id);
        }
      }
      return next;
    });
  }

  function handleChangePaperFormat(nextFormat: PagePaperFormat) {
    pushHistorySnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
    setPaperFormat(nextFormat);
    const dims = currentPaperDimensions(nextFormat);
    setPages((prev) => prev.map((p) => ({ ...p, dimensions: dims })));
  }

  const handleAddElement = useCallback(
    (pageId: string, element: CanvasElement, select = true) => {
      flushPendingTextSnapshot();
      pushHistorySnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      });
      setPages((prev) =>
        prev.map((p) =>
          p.id === pageId ? { ...p, elements: [...p.elements, element] } : p
        )
      );
      if (select) {
        setSelectedElementIds([element.id]);
      }
      if (element.type === "text" || element.type === "sticky-note") {
        setEditingElementId(element.id);
      } else {
        setEditingElementId(null);
      }
    },
    [defaultTemplateRef, flushPendingTextSnapshot, pagesRef, pushHistorySnapshot, setPages]
  );

  const handleUpdateElement = useCallback(
    (
      elementId: string,
      updater: (el: CanvasElement) => CanvasElement,
      options?: { recordHistory?: boolean }
    ) => {
      const recordHistory = options?.recordHistory ?? true;
      if (recordHistory) {
        flushPendingTextSnapshot();
        pushHistorySnapshot({
          pages: pagesRef.current,
          defaultTemplate: defaultTemplateRef.current,
        });
      } else {
        scheduleDebouncedTextSnapshot();
      }

      setPages((prev) =>
        prev.map((page) => {
          const idx = page.elements.findIndex((el) => el.id === elementId);
          if (idx === -1) return page;
          const nextElements = [...page.elements];
          nextElements[idx] = updater(page.elements[idx]);
          return { ...page, elements: nextElements };
        })
      );
    },
    [defaultTemplateRef, flushPendingTextSnapshot, pagesRef, pushHistorySnapshot, scheduleDebouncedTextSnapshot, setPages]
  );

  const handleUpdateElementsBatch = useCallback(
    (
      updates: Array<{
        id: string;
        x: number;
        y: number;
        width?: number;
        height?: number;
      }>,
      options?: { recordHistory?: boolean }
    ) => {
      if (updates.length === 0) return;
      if (options?.recordHistory) {
        pushHistorySnapshot({
          pages: pagesRef.current,
          defaultTemplate: defaultTemplateRef.current,
        });
      }

      const map = new Map(updates.map((u) => [u.id, u]));
      setPages((prev) =>
        prev.map((page) => {
          let changed = false;
          const nextElements = page.elements.map((el) => {
            const u = map.get(el.id);
            if (!u) return el;
            changed = true;
            return {
              ...el,
              x: u.x,
              y: u.y,
              width: u.width ?? el.width,
              height: u.height ?? el.height,
            };
          });
          return changed ? { ...page, elements: nextElements } : page;
        })
      );
    },
    [defaultTemplateRef, pagesRef, pushHistorySnapshot, setPages]
  );

  const handleReplacePageElements = useCallback(
    (
      pageId: string,
      elements: CanvasElement[],
      options?: { recordHistory?: boolean }
    ) => {
      if (options?.recordHistory) {
        flushPendingTextSnapshot();
        pushHistorySnapshot({
          pages: pagesRef.current,
          defaultTemplate: defaultTemplateRef.current,
        });
      }
      setPages((prev) =>
        prev.map((page) =>
          page.id === pageId ? { ...page, elements } : page
        )
      );
    },
    [defaultTemplateRef, flushPendingTextSnapshot, pagesRef, pushHistorySnapshot, setPages]
  );

  function handleSelectPrimaryTool(tool: WorkspacePrimaryTool) {
    if (tool === "image-upload") {
      setActiveTool("cursor");
      setActiveDrawingTool(null);
      imageInputRef.current?.click();
      return;
    }
    if (tool === "file-upload") {
      setActiveTool("cursor");
      setActiveDrawingTool(null);
      fileInputRef.current?.click();
      return;
    }
    setActiveTool(tool);
    setActiveDrawingTool(null);
  }

  function handleSelectDrawingTool(tool: WorkspaceDrawingTool) {
    setActiveTool("cursor");
    setActiveDrawingTool((prev) => (prev === tool ? null : tool));
  }

  function handleUpdateToolSettings<K extends keyof ToolTraySettings>(
    tool: K,
    patch: Partial<ToolTraySettings[K]>
  ) {
    setToolSettings((prev) => {
      const next: ToolTraySettings = {
        ...prev,
        [tool]: { ...prev[tool], ...patch },
      };
      try {
        window.localStorage.setItem(
          "inkfolio:tool-tray-settings",
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  const handleChangeDockPosition = useCallback((pos: ToolTrayDockPosition) => {
    setDockPosition(pos);
    try {
      window.localStorage.setItem("inkfolio:tool-tray-dock", pos);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  function handleSelectStickyColor(color: StickyColorId) {
    setActiveStickyColor(color);
    const selectedSet = new Set(selectedIdsRef.current);
    const hasSelectedSticky = pagesRef.current.some((page) =>
      page.elements.some(
        (el) => selectedSet.has(el.id) && el.type === "sticky-note"
      )
    );
    if (hasSelectedSticky) {
      pushHistorySnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      });
      setPages((prev) =>
        prev.map((page) => ({
          ...page,
          elements: page.elements.map((el) =>
            selectedSet.has(el.id) && el.type === "sticky-note"
              ? { ...el, style: { ...el.style, color } }
              : el
          ),
        }))
      );
    }
  }

  async function handleImageFileChosen(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const targetPage =
      pages.find((p) => p.id === activePageId) ?? pages[0];
    if (!targetPage) return;

    try {
      setUploadProgress({ fileName: file.name, percent: 0 });
      const uploaded = await uploadWorkspaceAsset({
        file,
        notebookId: notebook.id,
        kind: "image",
        isDemo,
        onProgress: (percent) =>
          setUploadProgress({ fileName: file.name, percent }),
      });

      const natural = await readImageNaturalDimensions(uploaded.fileUrl);
      const maxWidth = PAPER_DIMENSIONS[paperFormat].width - 80;
      const width = Math.min(natural.width, maxWidth);
      const height = Math.max(
        48,
        Math.round((width / Math.max(1, natural.width)) * natural.height)
      );

      const element: CanvasElement = {
        id: generateElementId(),
        pageId: targetPage.id,
        type: "image",
        x: Math.round((PAPER_DIMENSIONS[paperFormat].width - width) / 2),
        y: 120,
        width,
        height,
        zIndex: getNextZIndex(targetPage.elements),
        rotation: 0,
        style: {},
        content: {
          key: uploaded.key,
          url: uploaded.fileUrl,
          fileName: uploaded.fileName,
          naturalWidth: natural.width,
          naturalHeight: natural.height,
          mimeType: uploaded.mimeType,
        },
      };

      handleAddElement(targetPage.id, element, true);
      showToast(`Added ${file.name}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Image upload failed."
      );
    } finally {
      setUploadProgress(null);
    }
  }

  async function handleGenericFileChosen(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const targetPage =
      pages.find((p) => p.id === activePageId) ?? pages[0];
    if (!targetPage) return;

    try {
      setUploadProgress({ fileName: file.name, percent: 0 });
      const uploaded = await uploadWorkspaceAsset({
        file,
        notebookId: notebook.id,
        kind: "file",
        isDemo,
        onProgress: (percent) =>
          setUploadProgress({ fileName: file.name, percent }),
      });

      const width = 340;
      const height = 68;
      const element: CanvasElement = {
        id: generateElementId(),
        pageId: targetPage.id,
        type: "file",
        x: Math.round((PAPER_DIMENSIONS[paperFormat].width - width) / 2),
        y: 140,
        width,
        height,
        zIndex: getNextZIndex(targetPage.elements),
        rotation: 0,
        style: {},
        content: {
          key: uploaded.key,
          url: uploaded.fileUrl,
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType,
        },
      };

      handleAddElement(targetPage.id, element, true);
      showToast(`Attached ${file.name}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "File upload failed.");
    } finally {
      setUploadProgress(null);
    }
  }

  function insertOnActivePage(
    build: (page: WorkspacePage, zIndex: number, pageWidth: number) => CanvasElement
  ) {
    const targetPage =
      pages.find((p) => p.id === activePageId) ?? pages[0];
    if (!targetPage) return;
    const zIndex = getNextZIndex(targetPage.elements);
    const pageWidth = PAPER_DIMENSIONS[paperFormat].width;
    const el = build(targetPage, zIndex, pageWidth);
    handleAddElement(targetPage.id, el, true);
    setActiveTool("cursor");
    setActiveDrawingTool(null);
  }

  function handleInsertTable() {
    insertOnActivePage((page, zIndex, pageWidth) =>
      createTableElement({ pageId: page.id, zIndex, pageWidth })
    );
  }

  function handleInsertLink(metadata: LinkElementContent) {
    insertOnActivePage((page, zIndex, pageWidth) =>
      createLinkElement({ pageId: page.id, metadata, zIndex, pageWidth })
    );
  }

  function handleInsertCode() {
    insertOnActivePage((page, zIndex, pageWidth) =>
      createCodeElement({ pageId: page.id, zIndex, pageWidth })
    );
  }

  function handleInsertEquation() {
    insertOnActivePage((page, zIndex, pageWidth) =>
      createEquationElement({ pageId: page.id, zIndex, pageWidth })
    );
  }

  function handleInsertList(kind: ListKind) {
    insertOnActivePage((page, zIndex, pageWidth) =>
      createListElement({
        pageId: page.id,
        listType: kind,
        zIndex,
        pageWidth,
      })
    );
  }

  const handleAddMarkdownToNotebook = useCallback(
    (markdown: string, label = "Add to notebook") => {
      const targetPage =
        pagesRef.current.find((p) => p.id === activePageIdRef.current) ??
        pagesRef.current[0];
      if (!targetPage) return;

      const dims = targetPage.dimensions ?? currentPaperDimensions(paperFormat);
      const rawElements = markdownToCanvasElements({
        markdown,
        pageId: targetPage.id,
        pageWidth: dims.width,
        pageHeight: dims.height,
        startZIndex: getNextZIndex(targetPage.elements),
        template: targetPage.template,
      });

      if (rawElements.length === 0) {
        showToast("Nothing to add from this selection.");
        return;
      }

      let scrollTargetId = targetPage.id;
      applyAgentBatch({
        label,
        transform: (current) => {
          const placed = placeElementsInFreeSpace({
            pages: current.pages,
            targetPageId: targetPage.id,
            newElements: rawElements,
            defaultTemplate: current.defaultTemplate,
            paperFormat,
          });
          scrollTargetId = placed.lastTargetPageId;
          return {
            nextSnapshot: {
              ...current,
              pages: placed.nextPages,
            },
            addedElementIds: placed.placedIds,
            createdPageIds: placed.createdPageIds,
            nextActivePageId: placed.lastTargetPageId,
          };
        },
      });

      setSelectedElementIds([]);
      setEditingElementId(null);
      if (scrollTargetId !== targetPage.id) {
        scrollToPage(scrollTargetId);
      }
      showToast(
        `Added ${rawElements.length} element${rawElements.length === 1 ? "" : "s"} — Keep or Discard`
      );
    },
    [activePageIdRef, applyAgentBatch, pagesRef, paperFormat, scrollToPage, showToast]
  );

  const handleAddStickyNoteFromAgent = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const targetPage =
        pagesRef.current.find((p) => p.id === activePageIdRef.current) ??
        pagesRef.current[0];
      if (!targetPage) return;

      const dims = targetPage.dimensions ?? currentPaperDimensions(paperFormat);
      const sticky = createStickyNoteElement({
        pageId: targetPage.id,
        x: 44,
        y: 48,
        zIndex: getNextZIndex(targetPage.elements),
        pageWidth: dims.width,
        pageHeight: dims.height,
        color: activeStickyColor,
        width: 240,
        height: Math.min(320, Math.max(160, Math.ceil(clean.length / 26) * 22 + 72)),
        text: clean,
      });

      let scrollTargetId = targetPage.id;
      applyAgentBatch({
        label: "Sticky note",
        transform: (current) => {
          const placed = placeElementsInFreeSpace({
            pages: current.pages,
            targetPageId: targetPage.id,
            newElements: [sticky],
            defaultTemplate: current.defaultTemplate,
            paperFormat,
          });
          scrollTargetId = placed.lastTargetPageId;
          return {
            nextSnapshot: {
              ...current,
              pages: placed.nextPages,
            },
            addedElementIds: placed.placedIds,
            createdPageIds: placed.createdPageIds,
            nextActivePageId: placed.lastTargetPageId,
          };
        },
      });

      if (scrollTargetId !== targetPage.id) {
        scrollToPage(scrollTargetId);
      }
      showToast("Added sticky note — Keep or Discard");
    },
    [
      activePageIdRef,
      activeStickyColor,
      applyAgentBatch,
      pagesRef,
      paperFormat,
      scrollToPage,
      showToast,
    ]
  );

  const handleStreamWriteToolCall = useCallback(
    (runId: string, toolCall: AgentWriteToolCall, label: string) => {
      const currentPageId =
        activePageIdRef.current || pagesRef.current[0]?.id || "";
      let scrollTargetId = currentPageId;

      applyAgentStreamStep({
        runId,
        label,
        transform: (current) => {
          const res = applyAgentWriteToolCalls({
            pages: current.pages,
            activePageId: currentPageId,
            toolCalls: [toolCall],
            defaultTemplate: current.defaultTemplate,
            paperFormat,
          });
          scrollTargetId = res.nextActivePageId;
          return {
            nextSnapshot: {
              ...current,
              pages: res.nextPages,
            },
            addedElementIds: res.addedElementIds,
            updatedElementIds: res.updatedElementIds,
            createdPageIds: res.createdPageIds,
            nextActivePageId: res.nextActivePageId,
          };
        },
      });

      setSelectedElementIds([]);
      setEditingElementId(null);
      if (scrollTargetId && scrollTargetId !== currentPageId) {
        scrollToPage(scrollTargetId);
      }
    },
    [activePageIdRef, applyAgentStreamStep, pagesRef, paperFormat, scrollToPage]
  );

  const handleKeepAgentBatch = useCallback(() => {
    keepAgentBatch();
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    void executeSave();
  }, [executeSave, keepAgentBatch]);

  const agentPreviewElementIds = useMemo(() => {
    if (!pendingAgentBatch) return undefined;
    return new Set([
      ...pendingAgentBatch.addedElementIds,
      ...pendingAgentBatch.updatedElementIds,
    ]);
  }, [pendingAgentBatch]);

  const activePageIndex = Math.max(
    0,
    pages.findIndex((p) => p.id === activePageId)
  );
  const targetPageIndex = Math.max(
    0,
    pages.findIndex((p) => p.id === templatePickerPageId)
  );
  const targetPage = pages[targetPageIndex] ?? pages[0];

  const canvasViewport = (
    <div className="relative flex h-full min-h-0 flex-1 overflow-hidden">
      <WorkspaceCanvas
        notebookId={notebook.id}
        scrollContainerRef={scrollContainerRef}
        pageRefs={pageRefs}
        notebookTitle={title}
        pages={pages}
        activePageId={activePageId}
        zoom={zoom}
        paperFormat={paperFormat}
        activeTool={activeTool}
        activeDrawingTool={activeDrawingTool}
        spacePanning={spacePanning}
        toolSettings={toolSettings}
        activeShapeKind={activeShapeKind}
        shapeStrokeColor={shapeStrokeColor}
        shapeFillColor={shapeFillColor}
        shapeStrokeWidth={shapeStrokeWidth}
        activeStickyColor={activeStickyColor}
        selectedElementIds={selectedElementIds}
        editingElementId={editingElementId}
        agentPreviewElementIds={agentPreviewElementIds}
        onSetEditingElementId={setEditingElementId}
        onSelectPage={setActivePageId}
        onSelectElements={(ids) => {
          setSelectedElementIds(ids);
          if (editingElementId && !ids.includes(editingElementId)) {
            setEditingElementId(null);
          }
        }}
        onAddElement={handleAddElement}
        onUpdateElement={handleUpdateElement}
        onUpdateElementsBatch={handleUpdateElementsBatch}
        onReplacePageElements={handleReplacePageElements}
        onBeginInteractionSnapshot={handleBeginInteractionSnapshot}
        onCommitInteractionSnapshot={handleCommitInteractionSnapshot}
        onDeleteElement={(id) => handleDeleteElements([id])}
        onSwitchToSelectTool={() => {
          setActiveTool("cursor");
          setActiveDrawingTool(null);
        }}
      />

      {/* Floating Keep / Discard Preview Pill on Canvas */}
      {pendingAgentBatch && (
        <div className="pointer-events-auto absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-[#D98252]/40 bg-[#FFFEFA]/95 px-3.5 py-1.5 shadow-md backdrop-blur-sm dark:border-orange-700/60 dark:bg-zinc-900/95">
          <HugeiconsIcon
            icon={SparklesIcon}
            size={14}
            strokeWidth={2}
            className="text-[#D98252]"
          />
          <span className="max-w-[180px] truncate text-xs font-medium text-[#111827] dark:text-zinc-100">
            {pendingAgentBatch.label}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={discardAgentBatch}
              className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#374151] transition-colors hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleKeepAgentBatch}
              className="inline-flex items-center gap-1 rounded-full bg-[#477A5C] px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#3A664C]"
            >
              <HugeiconsIcon icon={Tick02Icon} size={11} strokeWidth={2.3} />
              <span>Keep</span>
            </button>
          </div>
        </div>
      )}

      <FloatingToolbar
        activeDrawingTool={activeDrawingTool}
        toolSettings={toolSettings}
        dockPosition={dockPosition}
        activeShapeKind={activeShapeKind}
        shapeStrokeColor={shapeStrokeColor}
        shapeFillColor={shapeFillColor}
        shapeStrokeWidth={shapeStrokeWidth}
        activeStickyColor={activeStickyColor}
        canUndo={historyCounts.past > 0}
        canRedo={historyCounts.future > 0}
        uploadProgress={uploadProgress}
        toastMessage={toastMessage}
        onSelectDrawingTool={handleSelectDrawingTool}
        onUpdateToolSettings={handleUpdateToolSettings}
        onChangeDockPosition={handleChangeDockPosition}
        onSelectShapeKind={setActiveShapeKind}
        onChangeShapeStrokeColor={setShapeStrokeColor}
        onChangeShapeFillColor={setShapeFillColor}
        onChangeShapeStrokeWidth={setShapeStrokeWidth}
        onSelectStickyColor={handleSelectStickyColor}
        onUndo={performUndo}
        onRedo={performRedo}
      />
    </div>
  );

  const agentPanelContent = (
    <AgentSidebar
      open={agentOpen}
      notebookId={notebook.id}
      notebookTitle={title}
      isDemo={isDemo}
      pages={pages}
      activePageId={activePageId}
      getPageSummary={getPageSummary}
      pendingAgentBatch={pendingAgentBatch}
      onKeepBatch={handleKeepAgentBatch}
      onDiscardBatch={discardAgentBatch}
      onAddMarkdownToNotebook={handleAddMarkdownToNotebook}
      onAddStickyNote={handleAddStickyNoteFromAgent}
      onStreamWriteToolCall={handleStreamWriteToolCall}
      onClose={() => setAgentOpen(false)}
    />
  );

  return (
    <TooltipProvider delay={150}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-[#F8F9FA] text-[#111827] dark:bg-zinc-950 dark:text-zinc-100">
        {/* Hidden File Inputs for S3 Uploads */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handleImageFileChosen}
        />
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleGenericFileChosen}
        />

        <WorkspaceHeader
          title={title}
          onTitleCommit={handleTitleCommit}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          activeTool={activeTool}
          onSelectTool={handleSelectPrimaryTool}
          saveStatus={saveStatus}
          onRetrySave={() => {
            void executeSave();
          }}
          zoom={zoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onZoomReset={handleZoomReset}
          onAddPage={handleAddPageAtEnd}
          onInsertTable={handleInsertTable}
          onInsertLink={handleInsertLink}
          onInsertCode={handleInsertCode}
          onInsertEquation={handleInsertEquation}
          onInsertList={handleInsertList}
          onOpenShare={() => setActiveModal("share")}
          onOpenExportPdf={() => setActiveModal("export-pdf")}
          onOpenPageSetup={() => setActiveModal("page-setup")}
          onOpenNotebookInfo={() => setActiveModal("notebook-info")}
          agentOpen={agentOpen}
          onToggleAgent={() => setAgentOpen((prev) => !prev)}
        />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <PageSidebar
            open={sidebarOpen}
            onCloseMobile={() => setSidebarOpen(false)}
            pages={pages}
            activePageId={activePageId}
            onSelectPage={scrollToPage}
            onAddPageBelow={handleAddPageBelow}
            onDuplicatePage={handleDuplicatePage}
            onChangePageTemplate={handleChangePageTemplate}
            onOpenTemplatePickerForPage={handleOpenTemplatePickerForPage}
            onDeletePage={handleDeletePage}
          />

          <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
            {isMobile ? (
              <div className="flex h-full w-full min-w-0 flex-1 overflow-hidden">
                <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
                  {canvasViewport}
                </div>
                {agentOpen && (
                  <div className="h-full w-[min(320px,52vw)] shrink-0 overflow-hidden">
                    {agentPanelContent}
                  </div>
                )}
              </div>
            ) : (
              <ResizablePanelGroup
                orientation="horizontal"
                className="flex h-full min-h-0 w-full min-w-0 flex-1 overflow-hidden"
              >
                <ResizablePanel
                  id="workspace-canvas-panel"
                  minSize="40%"
                  className="flex min-h-0 min-w-0 flex-1 overflow-hidden"
                >
                  {canvasViewport}
                </ResizablePanel>

                {agentOpen && (
                  <>
                    <ResizableHandle
                      withHandle
                      className="shrink-0 bg-[#E5E7EB] hover:bg-[#D98252]/60 dark:bg-zinc-800"
                    />
                    <ResizablePanel
                      id="workspace-agent-panel"
                      defaultSize="32%"
                      minSize="22%"
                      maxSize="50%"
                      className="flex min-h-0 min-w-[290px] shrink-0 overflow-hidden"
                    >
                      {agentPanelContent}
                    </ResizablePanel>
                  </>
                )}
              </ResizablePanelGroup>
            )}
          </div>
        </div>

        <WorkspaceModals
          activeModal={activeModal}
          onClose={() => setActiveModal(null)}
          notebookId={notebook.id}
          notebookTitle={title}
          totalPages={pages.length}
          activePageNumber={activePageIndex + 1}
          defaultTemplate={defaultTemplate}
          onChangeDefaultTemplate={setDefaultTemplate}
          targetPageTemplate={targetPage?.template ?? defaultTemplate}
          targetPageNumber={targetPageIndex + 1}
          onSelectTargetPageTemplate={(tpl) => {
            if (targetPage) {
              handleChangePageTemplate(targetPage.id, tpl);
            }
          }}
          paperFormat={paperFormat}
          onChangePaperFormat={handleChangePaperFormat}
          createdAt={notebook.createdAt}
          updatedAt={notebook.updatedAt}
          onNotify={showToast}
        />
      </div>
    </TooltipProvider>
  );
}
