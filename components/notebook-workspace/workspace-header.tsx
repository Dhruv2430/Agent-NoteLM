"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  AlertCircleIcon,
  ArrowLeft01Icon,
  CheckmarkCircle01Icon,
  Cursor01Icon,
  FileUploadIcon,
  HandGrabIcon,
  Image01Icon,
  InformationCircleIcon,
  MinusSignIcon,
  MoreVerticalIcon,
  Pdf01Icon,
  Settings01Icon,
  Share08Icon,
  SidebarLeftIcon,
  SparklesIcon,
  StickyNote01Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InsertPopover } from "@/components/notebook-workspace/insert-popover";
import { cn } from "@/lib/utils";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  type LinkElementContent,
  type ListKind,
  type SaveStatus,
  type WorkspacePrimaryTool,
} from "@/components/notebook-workspace/types";

const PRIMARY_TOOLS: {
  id: WorkspacePrimaryTool;
  label: string;
  shortcut?: string;
  icon: typeof Cursor01Icon;
}[] = [
  { id: "cursor", label: "Select", shortcut: "V", icon: Cursor01Icon },
  { id: "hand", label: "Hand / Pan", shortcut: "Hold Space", icon: HandGrabIcon },
  { id: "text", label: "Text", shortcut: "T", icon: TextFontIcon },
  { id: "sticky-note", label: "Sticky Note", shortcut: "N", icon: StickyNote01Icon },
  { id: "image-upload", label: "Image Upload", icon: Image01Icon },
  { id: "file-upload", label: "File Upload", icon: FileUploadIcon },
];

interface WorkspaceHeaderProps {
  title: string;
  onTitleCommit: (nextTitle: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeTool: WorkspacePrimaryTool;
  onSelectTool: (tool: WorkspacePrimaryTool) => void;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onAddPage: () => void;
  onInsertTable: () => void;
  onInsertLink: (metadata: LinkElementContent) => void;
  onInsertCode: () => void;
  onInsertEquation: () => void;
  onInsertList: (kind: ListKind) => void;
  onOpenShare: () => void;
  onOpenExportPdf: () => void;
  onOpenPageSetup: () => void;
  onOpenNotebookInfo: () => void;
  agentOpen: boolean;
  onToggleAgent: () => void;
}

export function WorkspaceHeader({
  title,
  onTitleCommit,
  sidebarOpen,
  onToggleSidebar,
  activeTool,
  onSelectTool,
  saveStatus,
  onRetrySave,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onAddPage,
  onInsertTable,
  onInsertLink,
  onInsertCode,
  onInsertEquation,
  onInsertList,
  onOpenShare,
  onOpenExportPdf,
  onOpenPageSetup,
  onOpenNotebookInfo,
  agentOpen,
  onToggleAgent,
}: WorkspaceHeaderProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  function commitTitle() {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== title) {
      onTitleCommit(trimmed);
    } else {
      setDraftTitle(title);
    }
    setIsEditingTitle(false);
  }

  function handleTitleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitTitle();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDraftTitle(title);
      setIsEditingTitle(false);
    }
  }

  const zoomPercent = Math.round(zoom * 100);

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-[#E5E7EB] bg-[#FFFFFF] dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex h-[56px] items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left Section: Back + Sidebar Toggle + Editable Title + Save Status */}
        <div className="flex min-w-0 flex-1 items-center gap-1 md:flex-initial md:w-[290px] lg:w-[320px]">
          <Tooltip>
            <TooltipTrigger
              render={<Link href="/notebooks" />}
              aria-label="Back to Notebooks"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={18}
                strokeWidth={1.8}
              />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              Back to Notebooks
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              aria-expanded={sidebarOpen}
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                sidebarOpen
                  ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              )}
            >
              <HugeiconsIcon
                icon={SidebarLeftIcon}
                size={18}
                strokeWidth={1.8}
              />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              {sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            </TooltipContent>
          </Tooltip>

          <div
            aria-hidden="true"
            className="mx-1 hidden h-4 w-px shrink-0 bg-[#E5E7EB] sm:block dark:bg-zinc-800"
          />

          {isEditingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={handleTitleKeyDown}
              maxLength={80}
              aria-label="Notebook title"
              className="h-8 w-full min-w-[100px] rounded-md border border-[#4F46E5] bg-[#FFFFFF] px-2 text-[15px] font-bold text-[#111827] ring-2 ring-[#4F46E5]/15 outline-none dark:bg-zinc-900 dark:text-zinc-100"
            />
          ) : (
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={() => {
                  setDraftTitle(title);
                  setIsEditingTitle(true);
                }}
                aria-label={`Rename notebook ${title}`}
                className="min-w-0 truncate rounded-md px-2 py-1 text-left text-[15px] font-bold text-[#111827] transition-colors hover:bg-[#F3F4F6] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <span className="block truncate">{title}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                Click to rename
              </TooltipContent>
            </Tooltip>
          )}

          {/* Subtle Autosave Indicator */}
          {saveStatus !== "idle" && (
            <div className="ml-1 hidden shrink-0 items-center sm:flex">
              {saveStatus === "saving" && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#6B7280] dark:text-zinc-400"
                >
                  <Spinner className="size-3 text-[#4F46E5] dark:text-indigo-400" />
                  <span>Saving…</span>
                </span>
              )}
              {saveStatus === "saved" && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                >
                  <HugeiconsIcon
                    icon={CheckmarkCircle01Icon}
                    size={13}
                    strokeWidth={2}
                  />
                  <span>Saved</span>
                </span>
              )}
              {saveStatus === "error" && (
                <button
                  type="button"
                  onClick={onRetrySave}
                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-400"
                >
                  <HugeiconsIcon
                    icon={AlertCircleIcon}
                    size={13}
                    strokeWidth={2}
                  />
                  <span>Failed to save</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center Section: Segmented Tool Pill (Desktop & Tablet) */}
        <nav
          aria-label="Primary workspace tools"
          className="hidden items-center gap-0.5 rounded-xl border border-[#E5E7EB]/70 bg-[#F3F4F6] p-1 md:flex dark:border-zinc-800 dark:bg-zinc-900"
        >
          {PRIMARY_TOOLS.map((tool) => {
            const isActive = activeTool === tool.id;
            return (
              <Tooltip key={tool.id}>
                <TooltipTrigger
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  aria-label={tool.label}
                  aria-pressed={isActive}
                  className={cn(
                    "inline-flex h-8 w-9 items-center justify-center rounded-lg transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                    isActive
                      ? "bg-[#4F46E5] text-white shadow-xs"
                      : "text-[#6B7280] hover:bg-[#FFFFFF]/80 hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  )}
                >
                  <HugeiconsIcon
                    icon={tool.icon}
                    size={17}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6}>
                  {tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                </TooltipContent>
              </Tooltip>
            );
          })}

          <div
            aria-hidden="true"
            className="mx-0.5 h-4 w-px bg-[#D1D5DB] dark:bg-zinc-700"
          />

          <InsertPopover
            onInsertTable={onInsertTable}
            onInsertLink={onInsertLink}
            onInsertCode={onInsertCode}
            onInsertEquation={onInsertEquation}
            onInsertList={onInsertList}
          />
        </nav>

        {/* Right Section: Zoom + Add Page + AI Agent + Share + More */}
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
          {/* Zoom Controls */}
          <div className="hidden h-8 items-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-0.5 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900">
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={onZoomOut}
                disabled={zoom <= MIN_ZOOM + 0.001}
                aria-label="Zoom out"
                className="inline-flex size-7 items-center justify-center rounded-md text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <HugeiconsIcon
                  icon={MinusSignIcon}
                  size={14}
                  strokeWidth={2}
                />
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                Zoom out
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={onZoomReset}
                aria-label={`Zoom ${zoomPercent} percent, click to reset to 100%`}
                className="inline-flex h-6 min-w-[46px] items-center justify-center rounded px-1.5 text-xs font-medium text-[#111827] tabular-nums transition-colors hover:bg-[#F3F4F6] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                {zoomPercent}%
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                Reset zoom to 100%
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={onZoomIn}
                disabled={zoom >= MAX_ZOOM - 0.001}
                aria-label="Zoom in"
                className="inline-flex size-7 items-center justify-center rounded-md text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} />
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                Zoom in
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Add Page */}
          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={onAddPage}
              aria-label="Add Page"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2} />
              <span className="hidden lg:inline">Add Page</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              Add Page
            </TooltipContent>
          </Tooltip>

          {/* AI Agent */}
          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={onToggleAgent}
              aria-label="AI Agent"
              aria-pressed={agentOpen}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#D98252] focus-visible:outline-none",
                agentOpen
                  ? "border-[#D98252] bg-[#F5E5D9] text-[#9A4B22] dark:border-orange-700 dark:bg-orange-950/60 dark:text-orange-200"
                  : "border-[#E5E7EB] bg-[#FFFFFF] text-[#111827] hover:border-[#D98252]/60 hover:bg-[#F5E5D9]/45 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              <HugeiconsIcon
                icon={SparklesIcon}
                size={15}
                strokeWidth={2}
                className="text-[#D98252]"
              />
              <span className="hidden sm:inline">AI Agent</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {agentOpen ? "Close AI Agent" : "Open AI Agent"}
            </TooltipContent>
          </Tooltip>

          {/* Share */}
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#4338CA] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <HugeiconsIcon icon={Share08Icon} size={14} strokeWidth={2} />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* More Options */}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="More notebook options"
              className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <HugeiconsIcon
                icon={MoreVerticalIcon}
                size={18}
                strokeWidth={1.8}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-48 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-1.5 text-[#111827] shadow-lg ring-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <DropdownMenuItem
                onClick={onOpenExportPdf}
                className="h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827] dark:text-zinc-100 dark:focus:bg-zinc-800"
              >
                <HugeiconsIcon
                  icon={Pdf01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-[#6B7280] dark:text-zinc-400"
                />
                <span>Export as PDF</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onOpenPageSetup}
                className="h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827] dark:text-zinc-100 dark:focus:bg-zinc-800"
              >
                <HugeiconsIcon
                  icon={Settings01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-[#6B7280] dark:text-zinc-400"
                />
                <span>Page Setup</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-[#E5E7EB] dark:bg-zinc-800" />
              <DropdownMenuItem
                onClick={onOpenNotebookInfo}
                className="h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#111827] focus:bg-[#F3F4F6] focus:text-[#111827] dark:text-zinc-100 dark:focus:bg-zinc-800"
              >
                <HugeiconsIcon
                  icon={InformationCircleIcon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-[#6B7280] dark:text-zinc-400"
                />
                <span>Notebook Info</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile Compact Tool & Zoom Strip (< 768px) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-3 py-1.5 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
        <nav
          aria-label="Primary workspace tools mobile"
          className="flex items-center gap-0.5 overflow-x-auto rounded-lg border border-[#E5E7EB]/80 bg-[#FFFFFF] p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {PRIMARY_TOOLS.map((tool) => {
            const isActive = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                aria-label={tool.label}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors",
                  isActive
                    ? "bg-[#4F46E5] text-white"
                    : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800"
                )}
              >
                <HugeiconsIcon
                  icon={tool.icon}
                  size={16}
                  strokeWidth={isActive ? 2 : 1.75}
                />
              </button>
            );
          })}
          <InsertPopover
            compact
            onInsertTable={onInsertTable}
            onInsertLink={onInsertLink}
            onInsertCode={onInsertCode}
            onInsertEquation={onInsertEquation}
            onInsertList={onInsertList}
          />
        </nav>

        <div className="inline-flex h-8 shrink-0 items-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-0.5 sm:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <button
            type="button"
            onClick={onZoomOut}
            disabled={zoom <= MIN_ZOOM + 0.001}
            aria-label="Zoom out"
            className="inline-flex size-7 items-center justify-center rounded text-[#6B7280] disabled:opacity-40"
          >
            <HugeiconsIcon icon={MinusSignIcon} size={13} strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onZoomReset}
            className="min-w-[40px] px-1 text-center text-[11px] font-medium text-[#111827] tabular-nums dark:text-zinc-100"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            disabled={zoom >= MAX_ZOOM - 0.001}
            aria-label="Zoom in"
            className="inline-flex size-7 items-center justify-center rounded text-[#6B7280] disabled:opacity-40"
          >
            <HugeiconsIcon icon={Add01Icon} size={13} strokeWidth={2} />
          </button>
        </div>
      </div>
    </header>
  );
}
