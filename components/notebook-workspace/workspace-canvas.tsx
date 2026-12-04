"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  getBasicPatternStyle,
  PageTemplateSurface,
} from "@/components/notebook-workspace/page-template-surface";
import {
  PAPER_DIMENSIONS,
  type PagePaperFormat,
  type WorkspaceDrawingTool,
  type WorkspacePage,
  type WorkspacePrimaryTool,
} from "@/components/notebook-workspace/types";

interface WorkspaceCanvasProps {
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  pageRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  notebookTitle: string;
  pages: WorkspacePage[];
  activePageId: string;
  zoom: number;
  paperFormat: PagePaperFormat;
  activeTool: WorkspacePrimaryTool;
  activeDrawingTool: WorkspaceDrawingTool | null;
  onSelectPage: (pageId: string) => void;
}

export function WorkspaceCanvas({
  scrollContainerRef,
  pageRefs,
  notebookTitle,
  pages,
  activePageId,
  zoom,
  paperFormat,
  activeTool,
  activeDrawingTool,
  onSelectPage,
}: WorkspaceCanvasProps) {
  const { width: paperWidth, height: paperHeight } =
    PAPER_DIMENSIONS[paperFormat];

  const cursorClass = activeDrawingTool
    ? "cursor-crosshair"
    : activeTool === "text"
      ? "cursor-text"
      : activeTool === "sticky-note"
        ? "cursor-crosshair"
        : "cursor-default";

  return (
    <main
      ref={scrollContainerRef}
      aria-label="Notebook workspace canvas"
      className="relative flex-1 overflow-auto bg-[#F8F9FA]"
    >
      <div className="mx-auto flex min-h-full w-fit min-w-full flex-col items-center gap-[32px] px-6 py-[48px] pb-32 sm:px-12">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;

          return (
            <div
              key={page.id}
              ref={(el) => {
                pageRefs.current[page.id] = el;
              }}
              data-page-id={page.id}
              onClick={() => onSelectPage(page.id)}
              style={{
                width: paperWidth * zoom,
                height: paperHeight * zoom,
              }}
              className="relative shrink-0"
            >
              <div
                style={{
                  width: paperWidth,
                  height: paperHeight,
                  transform: `scale(${zoom})`,
                  transformOrigin: "top left",
                  ...getBasicPatternStyle(page.template),
                }}
                className={cn(
                  "relative overflow-hidden rounded-[3px] border bg-[#FFFFFF] shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-[border-color] duration-150 select-none",
                  cursorClass,
                  isActive ? "border-[#D1D5DB]" : "border-[#E5E7EB]"
                )}
              >
                <PageTemplateSurface
                  template={page.template}
                  notebookTitle={notebookTitle}
                  pageNumber={index + 1}
                  totalPages={pages.length}
                  hasSampleContent={Boolean(page.hasSampleContent)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
