"use client";

import React, { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowLeft01Icon,
  CheckListIcon,
  CodeSquareIcon,
  GridTableIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Link01Icon,
  SigmaIcon,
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
import type {
  LinkElementContent,
  ListKind,
} from "@/components/notebook-workspace/types";
import { cn } from "@/lib/utils";

interface InsertPopoverProps {
  onInsertTable: () => void;
  onInsertLink: (metadata: LinkElementContent) => void;
  onInsertCode: () => void;
  onInsertEquation: () => void;
  onInsertList: (kind: ListKind) => void;
  compact?: boolean;
}

export function InsertPopover({
  onInsertTable,
  onInsertLink,
  onInsertCode,
  onInsertEquation,
  onInsertList,
  compact = false,
}: InsertPopoverProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "link">("menu");
  const [urlInput, setUrlInput] = useState("");
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setMode("menu");
      setLinkError(null);
    }
  }

  async function handleFetchLink(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed || linkLoading) return;

    setLinkLoading(true);
    setLinkError(null);
    try {
      const response = await fetch("/api/link-metadata", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await response.json()) as LinkElementContent & {
        error?: string;
      };
      if (!response.ok) {
        setLinkError(data.error || "Unable to load link preview.");
        return;
      }

      onInsertLink(data);
      setUrlInput("");
      setMode("menu");
      setOpen(false);
    } catch {
      setLinkError("Network error while fetching link metadata.");
    } finally {
      setLinkLoading(false);
    }
  }

  const items = [
    {
      id: "table",
      label: "Table",
      description: "Editable rows and columns",
      icon: GridTableIcon,
      onClick: () => {
        onInsertTable();
        setOpen(false);
      },
    },
    {
      id: "link",
      label: "Link Preview",
      description: "Web bookmark, YouTube, Vimeo, image",
      icon: Link01Icon,
      onClick: () => {
        setLinkError(null);
        setMode("link");
      },
    },
    {
      id: "code",
      label: "Code Block",
      description: "Syntax-highlighted snippet",
      icon: CodeSquareIcon,
      onClick: () => {
        onInsertCode();
        setOpen(false);
      },
    },
    {
      id: "equation",
      label: "Equation (KaTeX)",
      description: "Mathematical LaTeX expression",
      icon: SigmaIcon,
      onClick: () => {
        onInsertEquation();
        setOpen(false);
      },
    },
    {
      id: "bullet-list",
      label: "Bulleted List",
      description: "Simple bullet points",
      icon: LeftToRightListBulletIcon,
      onClick: () => {
        onInsertList("bullet");
        setOpen(false);
      },
    },
    {
      id: "numbered-list",
      label: "Numbered List",
      description: "Ordered steps or items",
      icon: LeftToRightListNumberIcon,
      onClick: () => {
        onInsertList("numbered");
        setOpen(false);
      },
    },
    {
      id: "checklist",
      label: "Checklist",
      description: "Interactive checkable tasks",
      icon: CheckListIcon,
      onClick: () => {
        onInsertList("checklist");
        setOpen(false);
      },
    },
  ];

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              type="button"
              aria-label="Insert element"
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-lg font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none",
                compact
                  ? "size-8 shrink-0 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  : "h-8 px-2 text-xs text-[#374151] hover:bg-[#FFFFFF]/80 hover:text-[#111827] dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                open &&
                  "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
              )}
            />
          }
        >
          <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
          {!compact && <span className="hidden lg:inline">Insert</span>}
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          Insert rich element
        </TooltipContent>
      </Tooltip>

      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={8}
        className="w-72 rounded-xl border border-[#E5E7EB] bg-white p-1.5 text-[#111827] shadow-lg ring-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
      >
        {mode === "menu" ? (
          <div className="space-y-0.5">
            <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#6B7280] uppercase dark:text-zinc-400">
              Insert on active page
            </div>
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F3F4F6] dark:hover:bg-zinc-800"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[#F3F4F6] text-[#4F46E5] dark:bg-zinc-800 dark:text-indigo-300">
                  <HugeiconsIcon
                    icon={item.icon}
                    size={15}
                    strokeWidth={1.85}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-[#111827] dark:text-zinc-100">
                    {item.label}
                  </span>
                  <span className="block truncate text-[11px] text-[#6B7280] dark:text-zinc-400">
                    {item.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleFetchLink} className="space-y-2.5 p-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Back to insert menu"
                onClick={() => {
                  setMode("menu");
                  setLinkError(null);
                }}
                className="inline-flex size-6 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  size={14}
                  strokeWidth={2}
                />
              </button>
              <span className="text-xs font-semibold text-[#111827] dark:text-zinc-100">
                Insert Link Preview
              </span>
            </div>

            <input
              type="text"
              autoFocus
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com or YouTube URL"
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 text-xs text-[#111827] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />

            {linkError && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {linkError}
              </p>
            )}

            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode("menu");
                  setLinkError(null);
                }}
                className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!urlInput.trim() || linkLoading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
              >
                {linkLoading && <Spinner className="size-3.5 text-white" />}
                <span>{linkLoading ? "Fetching..." : "Insert"}</span>
              </button>
            </div>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
