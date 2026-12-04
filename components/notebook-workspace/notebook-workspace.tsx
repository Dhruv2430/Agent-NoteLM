"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { FloatingToolbar } from "@/components/notebook-workspace/floating-toolbar";
import { PageSidebar } from "@/components/notebook-workspace/page-sidebar";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  resolveInitialWorkspaceTemplate,
  ZOOM_STEP,
  type PagePaperFormat,
  type SwatchColorId,
  type WorkspaceDrawingTool,
  type WorkspacePage,
  type WorkspacePageTemplate,
  type WorkspacePrimaryTool,
} from "@/components/notebook-workspace/types";
import { WorkspaceCanvas } from "@/components/notebook-workspace/workspace-canvas";
import { WorkspaceHeader } from "@/components/notebook-workspace/workspace-header";
import {
  WorkspaceModals,
  type WorkspaceModalType,
} from "@/components/notebook-workspace/workspace-modals";

interface NotebookWorkspaceProps {
  notebook: SerializedNotebook;
  isDemo?: boolean;
}

function createInitialPages(
  primaryTemplate: WorkspacePageTemplate
): WorkspacePage[] {
  return [
    { id: "page-1", template: primaryTemplate, hasSampleContent: true },
    { id: "page-2", template: primaryTemplate, hasSampleContent: false },
    { id: "page-3", template: primaryTemplate, hasSampleContent: false },
  ];
}

export function NotebookWorkspace({
  notebook,
  isDemo = false,
}: NotebookWorkspaceProps) {
  const initialTemplate = resolveInitialWorkspaceTemplate(
    notebook.defaultTemplate
  );

  const [title, setTitle] = useState(notebook.title);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTool, setActiveTool] = useState<WorkspacePrimaryTool>("cursor");
  const [activeDrawingTool, setActiveDrawingTool] =
    useState<WorkspaceDrawingTool | null>(null);
  const [activeColor, setActiveColor] = useState<SwatchColorId>("black");
  const [zoom, setZoom] = useState<number>(1);
  const [defaultTemplate, setDefaultTemplate] =
    useState<WorkspacePageTemplate>(initialTemplate);
  const [paperFormat, setPaperFormat] = useState<PagePaperFormat>("a4");

  const [pages, setPages] = useState<WorkspacePage[]>(() =>
    createInitialPages(initialTemplate)
  );
  const [activePageId, setActivePageId] = useState<string>("page-1");
  const [templatePickerPageId, setTemplatePickerPageId] = useState<string>(
    "page-1"
  );
  const [activeModal, setActiveModal] = useState<WorkspaceModalType>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextIdCounterRef = useRef<number>(4);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Collapse sidebar automatically on narrow screens on initial mount
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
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
  }, [pages]);

  const scrollToPage = useCallback((pageId: string) => {
    setActivePageId(pageId);
    requestAnimationFrame(() => {
      const el = pageRefs.current[pageId];
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }, []);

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

  // Keyboard shortcuts for zoom (Cmd/Ctrl + =, -, 0)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        handleZoomReset();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleZoomIn, handleZoomOut, handleZoomReset]);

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

  function createPageId() {
    const id = `page-${nextIdCounterRef.current}`;
    nextIdCounterRef.current += 1;
    return id;
  }

  function handleAddPageAtEnd() {
    const newPage: WorkspacePage = {
      id: createPageId(),
      template: defaultTemplate,
      hasSampleContent: false,
    };
    setPages((prev) => [...prev, newPage]);
    scrollToPage(newPage.id);
  }

  function handleAddPageBelow(afterPageId: string) {
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === afterPageId);
      if (idx === -1) return prev;
      const sourceTemplate = prev[idx].template;
      const newPage: WorkspacePage = {
        id: createPageId(),
        template: sourceTemplate,
        hasSampleContent: false,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, newPage);
      scrollToPage(newPage.id);
      return next;
    });
  }

  function handleDuplicatePage(pageId: string) {
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      if (idx === -1) return prev;
      const source = prev[idx];
      const duplicated: WorkspacePage = {
        id: createPageId(),
        template: source.template,
        hasSampleContent: source.hasSampleContent,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, duplicated);
      scrollToPage(duplicated.id);
      return next;
    });
  }

  function handleChangePageTemplate(
    pageId: string,
    template: WorkspacePageTemplate
  ) {
    setPages((prev) =>
      prev.map((page) => (page.id === pageId ? { ...page, template } : page))
    );
  }

  function handleOpenTemplatePickerForPage(pageId: string) {
    setTemplatePickerPageId(pageId);
    setActiveModal("change-template");
  }

  function handleDeletePage(pageId: string) {
    setPages((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((p) => p.id === pageId);
      const next = prev.filter((p) => p.id !== pageId);
      if (activePageId === pageId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        if (fallback) {
          setActivePageId(fallback.id);
        }
      }
      return next;
    });
  }

  function handleSelectPrimaryTool(tool: WorkspacePrimaryTool) {
    setActiveTool(tool);
    setActiveDrawingTool(null);
  }

  function handleSelectDrawingTool(tool: WorkspaceDrawingTool) {
    setActiveDrawingTool((prev) => (prev === tool ? null : tool));
    showToast("Drawing tools coming soon");
  }

  function handleSelectColor(color: SwatchColorId) {
    setActiveColor(color);
    showToast("Drawing tools coming soon");
  }

  function handleUndoRedo() {
    showToast("Drawing tools coming soon");
  }

  const activePageIndex = Math.max(
    0,
    pages.findIndex((p) => p.id === activePageId)
  );
  const targetPageIndex = Math.max(
    0,
    pages.findIndex((p) => p.id === templatePickerPageId)
  );
  const targetPage = pages[targetPageIndex] ?? pages[0];

  return (
    <TooltipProvider delay={150}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-[#F8F9FA] text-[#111827]">
        <WorkspaceHeader
          title={title}
          onTitleCommit={handleTitleCommit}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          activeTool={activeTool}
          onSelectTool={handleSelectPrimaryTool}
          zoom={zoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onZoomReset={handleZoomReset}
          onAddPage={handleAddPageAtEnd}
          onOpenShare={() => setActiveModal("share")}
          onOpenExportPdf={() => setActiveModal("export-pdf")}
          onOpenPageSetup={() => setActiveModal("page-setup")}
          onOpenNotebookInfo={() => setActiveModal("notebook-info")}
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

          <WorkspaceCanvas
            scrollContainerRef={scrollContainerRef}
            pageRefs={pageRefs}
            notebookTitle={title}
            pages={pages}
            activePageId={activePageId}
            zoom={zoom}
            paperFormat={paperFormat}
            activeTool={activeTool}
            activeDrawingTool={activeDrawingTool}
            onSelectPage={setActivePageId}
          />
        </div>

        <FloatingToolbar
          activeDrawingTool={activeDrawingTool}
          activeColor={activeColor}
          toastMessage={toastMessage}
          onSelectDrawingTool={handleSelectDrawingTool}
          onSelectColor={handleSelectColor}
          onUndoRedo={handleUndoRedo}
        />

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
          onChangePaperFormat={setPaperFormat}
          createdAt={notebook.createdAt}
          updatedAt={notebook.updatedAt}
          onNotify={showToast}
        />
      </div>
    </TooltipProvider>
  );
}
