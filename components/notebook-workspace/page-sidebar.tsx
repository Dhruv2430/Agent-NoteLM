"use client";

import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Cancel01Icon,
  Copy01Icon,
  Delete02Icon,
  LayoutTemplateIcon,
  MoreVerticalIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TemplatePreview } from "@/components/notebook-shelf/template-preview";
import {
  buildSmoothCenterlinePath,
  getStrokeContentAndStyle,
} from "@/components/notebook-workspace/stroke-geometry";
import { cn } from "@/lib/utils";
import {
  findPageTemplate,
  PAGE_TEMPLATES,
  STICKY_NOTE_COLORS,
  TEMPLATE_CATEGORIES,
  type ShapeElementContent,
  type ShapeElementStyle,
  type StickyNoteElementStyle,
  type WorkspacePage,
  type WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";

interface PageSidebarProps {
  open: boolean;
  onCloseMobile: () => void;
  pages: WorkspacePage[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onAddPageBelow: (afterPageId: string) => void;
  onDuplicatePage: (pageId: string) => void;
  onChangePageTemplate: (
    pageId: string,
    template: WorkspacePageTemplate
  ) => void;
  onOpenTemplatePickerForPage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
}

export function PageSidebar({
  open,
  onCloseMobile,
  pages,
  activePageId,
  onSelectPage,
  onAddPageBelow,
  onDuplicatePage,
  onChangePageTemplate,
  onOpenTemplatePickerForPage,
  onDeletePage,
}: PageSidebarProps) {
  const canDelete = pages.length > 1;

  const sidebarList = (
    <div className="flex h-full w-[240px] flex-col bg-[#F9FAFB] dark:bg-zinc-950">
      {/* Sidebar Header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950">
        <span className="text-[13px] font-semibold text-[#111827] dark:text-zinc-100">
          Pages ({pages.length})
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close pages sidebar"
          className="inline-flex size-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] md:hidden dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
        </button>
      </div>

      {/* Scrollable Thumbnail List */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const templateMeta = findPageTemplate(page.template);

          return (
            <div
              key={page.id}
              className="group relative flex flex-col items-center gap-1.5"
            >
              {/* Thumbnail Wrapper */}
              <div className="relative w-[156px]">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage(page.id);
                    onCloseMobile();
                  }}
                  aria-label={`Page ${index + 1}, ${templateMeta.name} template`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative block aspect-[794/1123] w-full overflow-hidden rounded-lg bg-[#FFFFFF] transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 focus-visible:outline-none",
                    isActive
                      ? "border-2 border-[#4F46E5] shadow-[0_2px_10px_rgba(79,70,229,0.16)]"
                      : "border border-[#E5E7EB] shadow-[0_1px_3px_rgba(17,24,39,0.06)] hover:border-[#9CA3AF]"
                  )}
                >
                  <TemplatePreview
                    templateId={page.template}
                    className="h-full w-full rounded-none border-0"
                  />
                  <PageThumbnailOverlay page={page} />
                </button>

                {/* Hover-revealed 3-dot Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={`Page ${index + 1} options`}
                    className={cn(
                      "absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF]/95 text-[#6B7280] shadow-xs transition-opacity duration-150 hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                      "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[popup-open]:opacity-100 max-md:opacity-100"
                    )}
                  >
                    <HugeiconsIcon
                      icon={MoreVerticalIcon}
                      size={14}
                      strokeWidth={2}
                    />
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="start"
                    side="right"
                    sideOffset={6}
                    className="w-52 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-1.5 text-[#111827] shadow-lg ring-0"
                  >
                    <DropdownMenuItem
                      onClick={() => onAddPageBelow(page.id)}
                      className="h-8.5 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827]"
                    >
                      <HugeiconsIcon
                        icon={Add01Icon}
                        size={15}
                        strokeWidth={1.8}
                        className="text-[#6B7280]"
                      />
                      <span>Add Page Below</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => onDuplicatePage(page.id)}
                      className="h-8.5 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827]"
                    >
                      <HugeiconsIcon
                        icon={Copy01Icon}
                        size={15}
                        strokeWidth={1.8}
                        className="text-[#6B7280]"
                      />
                      <span>Duplicate Page</span>
                    </DropdownMenuItem>

                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="h-8.5 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827] data-open:bg-[#F3F4F6] data-popup-open:bg-[#F3F4F6]">
                        <HugeiconsIcon
                          icon={LayoutTemplateIcon}
                          size={15}
                          strokeWidth={1.8}
                          className="text-[#6B7280]"
                        />
                        <span>Change Template</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="max-h-[360px] w-56 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-1.5 text-[#111827] shadow-lg ring-0">
                        <DropdownMenuItem
                          onClick={() => onOpenTemplatePickerForPage(page.id)}
                          className="h-8.5 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-semibold text-[#4F46E5] focus:bg-[#EEF2FF] focus:text-[#4F46E5]"
                        >
                          <HugeiconsIcon
                            icon={LayoutTemplateIcon}
                            size={14}
                            strokeWidth={2}
                          />
                          <span>Browse All Templates...</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-[#E5E7EB]" />
                        {TEMPLATE_CATEGORIES.map((category, catIdx) => {
                          const templates = PAGE_TEMPLATES.filter(
                            (t) => t.category === category.id
                          );
                          return (
                            <React.Fragment key={category.id}>
                              {catIdx > 0 && (
                                <DropdownMenuSeparator className="my-1 bg-[#E5E7EB]" />
                              )}
                              <DropdownMenuGroup>
                                <DropdownMenuLabel className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#6B7280] uppercase">
                                  {category.label}
                                </DropdownMenuLabel>
                                {templates.map((tpl) => {
                                  const selected = page.template === tpl.id;
                                  return (
                                    <DropdownMenuItem
                                      key={tpl.id}
                                      onClick={() =>
                                        onChangePageTemplate(page.id, tpl.id)
                                      }
                                      className="h-8 cursor-pointer justify-between rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827]"
                                    >
                                      <span className="truncate">
                                        {tpl.name}
                                      </span>
                                      {selected && (
                                        <HugeiconsIcon
                                          icon={Tick02Icon}
                                          size={14}
                                          strokeWidth={2.2}
                                          className="shrink-0 text-[#4F46E5]"
                                        />
                                      )}
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuGroup>
                            </React.Fragment>
                          );
                        })}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuSeparator className="my-1 bg-[#E5E7EB]" />

                    <DropdownMenuItem
                      variant="destructive"
                      disabled={!canDelete}
                      onClick={() => {
                        if (canDelete) onDeletePage(page.id);
                      }}
                      className="h-8.5 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-red-600 focus:bg-red-50 focus:text-red-600 data-disabled:cursor-not-allowed data-disabled:opacity-40"
                    >
                      <HugeiconsIcon
                        icon={Delete02Icon}
                        size={15}
                        strokeWidth={1.8}
                        className="text-red-600"
                      />
                      <span>Delete Page</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Page Number Badge + Template Caption */}
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex h-5 min-w-[24px] items-center justify-center rounded-full px-2 text-[11px] font-semibold tabular-nums transition-colors",
                    isActive
                      ? "bg-[#4F46E5] text-white"
                      : "border border-[#E5E7EB] bg-white text-[#374151] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  )}
                >
                  {index + 1}
                </span>
                <span className="max-w-[116px] truncate text-[11.5px] font-medium text-[#374151] dark:text-zinc-300">
                  {templateMeta.name}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Inline Collapsible Sidebar */}
      <aside
        aria-label="Pages sidebar"
        className={cn(
          "hidden h-full shrink-0 overflow-hidden bg-[#F9FAFB] transition-[width] duration-200 ease-out md:block dark:bg-zinc-950",
          open ? "w-[240px] border-r border-[#E5E7EB] dark:border-zinc-800" : "w-0 border-r-0"
        )}
      >
        {sidebarList}
      </aside>

      {/* Mobile Overlay Drawer */}
      {open && (
        <div
          className="fixed inset-0 top-[56px] z-40 bg-black/25 backdrop-blur-[1px] transition-opacity md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Pages drawer"
        className={cn(
          "fixed top-[56px] bottom-0 left-0 z-40 border-r border-[#E5E7EB] bg-[#FFFFFF] shadow-xl transition-transform duration-200 ease-out md:hidden dark:border-zinc-800 dark:bg-zinc-950",
          open ? "translate-x-0" : "pointer-events-none -translate-x-full"
        )}
      >
        {sidebarList}
      </aside>
    </>
  );
}

function PageThumbnailOverlay({ page }: { page: WorkspacePage }) {
  if (!page.elements || page.elements.length === 0) {
    return null;
  }

  const pageWidth = page.dimensions?.width || 794;
  const pageHeight = page.dimensions?.height || 1123;

  return (
    <svg
      viewBox={`0 0 ${pageWidth} ${pageHeight}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {page.elements.map((el) => {
        if (el.type === "stroke") {
          const { tool, points, color, strokeWidth, opacity } =
            getStrokeContentAndStyle(el);
          if (points.length === 0) return null;
          const d = buildSmoothCenterlinePath(points, el.width, el.height);
          return (
            <path
              key={el.id}
              d={d}
              transform={`translate(${el.x}, ${el.y})`}
              fill="none"
              stroke={color}
              strokeWidth={Math.max(3, strokeWidth)}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={tool === "highlighter" ? opacity : 0.92}
            />
          );
        }

        if (el.type === "shape") {
          const content = (el.content ?? {}) as Partial<ShapeElementContent>;
          const style = (el.style ?? {}) as Partial<ShapeElementStyle>;
          const stroke = style.strokeColor || "#111827";
          const fill = style.fillColor || "transparent";
          const sw = Math.max(3, style.strokeWidth || 2);
          if (content.shapeType === "ellipse") {
            return (
              <ellipse
                key={el.id}
                cx={el.x + el.width / 2}
                cy={el.y + el.height / 2}
                rx={el.width / 2}
                ry={el.height / 2}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
              />
            );
          }
          if (content.shapeType === "line" || content.shapeType === "arrow") {
            const s = content.startRel ?? { x: 0, y: 0.5 };
            const e = content.endRel ?? { x: 1, y: 0.5 };
            return (
              <line
                key={el.id}
                x1={el.x + s.x * el.width}
                y1={el.y + s.y * el.height}
                x2={el.x + e.x * el.width}
                y2={el.y + e.y * el.height}
                stroke={stroke}
                strokeWidth={sw}
                strokeLinecap="round"
              />
            );
          }
          return (
            <rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={el.width}
              height={el.height}
              rx={8}
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
            />
          );
        }

        if (el.type === "sticky-note") {
          const style = (el.style ?? {}) as Partial<StickyNoteElementStyle>;
          const palette =
            STICKY_NOTE_COLORS.find((c) => c.id === style.color) ??
            STICKY_NOTE_COLORS[0];
          return (
            <rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={el.width}
              height={el.height}
              rx={12}
              fill={palette.swatch}
              fillOpacity={0.75}
              stroke="#D1D5DB"
              strokeWidth={2}
            />
          );
        }

        return (
          <rect
            key={el.id}
            x={el.x}
            y={el.y}
            width={el.width}
            height={el.height}
            rx={10}
            fill={
              el.type === "code"
                ? "#1F2937"
                : el.type === "diagram"
                  ? "#F9FAFB"
                  : "#EEF2FF"
            }
            fillOpacity={el.type === "diagram" ? 0.9 : 0.6}
            stroke={el.type === "diagram" ? "#9CA3AF" : "#CBD5E1"}
            strokeWidth={2}
          />
        );
      })}
    </svg>
  );
}
