"use client";

import React from "react";
import { MoreVertical, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  findPageTemplate,
  getTemplateCategoryLabel,
} from "@/lib/notebooks/catalog";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { CoverArtwork } from "@/components/notebook-shelf/cover-artwork";

interface CreateNotebookPlaceholderCardProps {
  onClick: () => void;
  className?: string;
}

export function CreateNotebookPlaceholderCard({
  onClick,
  className,
}: CreateNotebookPlaceholderCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex h-full min-h-[248px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#D5D0C5] bg-[#FFFEFA]/70 p-6 text-center transition-colors duration-[140ms] outline-none hover:border-[#23483D] hover:bg-[#FFFEFA] focus-visible:ring-2 focus-visible:ring-[#23483D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EC]",
        className
      )}
    >
      <span className="mb-3.5 flex size-12 items-center justify-center rounded-xl border border-[#23483D]/15 bg-[#DCE8E1]/75 text-[#23483D] transition-colors duration-[140ms] group-hover:border-[#23483D] group-hover:bg-[#23483D] group-hover:text-[#FFFEFA]">
        <Plus className="size-5 stroke-[2]" />
      </span>
      <span className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#252923] transition-colors duration-[140ms] group-hover:text-[#23483D]">
        Add New Notebook
      </span>
      <span className="mt-1 max-w-[200px] text-xs leading-relaxed text-[#62675F]">
        Choose a cover and default page template
      </span>
    </button>
  );
}

interface NotebookCardProps {
  notebook: SerializedNotebook;
  onSelect: (notebook: SerializedNotebook) => void;
  onRename: (notebook: SerializedNotebook) => void;
  onDelete: (notebook: SerializedNotebook) => void;
}

export function NotebookCard({
  notebook,
  onSelect,
  onRename,
  onDelete,
}: NotebookCardProps) {
  const template = findPageTemplate(notebook.defaultTemplate);
  const categoryLabel = getTemplateCategoryLabel(notebook.templateCategory);

  return (
    <div className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] transition-colors duration-[140ms] hover:border-[#23483D]/55">
      {/* Clickable Cover Area */}
      <button
        type="button"
        onClick={() => onSelect(notebook)}
        className="relative aspect-[3/2] w-full overflow-hidden border-b border-[#E5E1D7] text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#23483D]"
      >
        <CoverArtwork
          coverType={notebook.coverType}
          coverPreset={notebook.coverPreset}
          coverImageUrl={notebook.coverImageUrl}
          alt={notebook.title}
        />
        {notebook.pinned && (
          <span
            title="Pinned notebook"
            className="absolute top-2.5 right-2.5 z-10 inline-flex size-6 items-center justify-center rounded-[6px] bg-[#FFFEFA]/90 text-[#172F29] ring-1 ring-[#E5E1D7]"
          >
            <Pin className="size-3.5" />
          </span>
        )}
      </button>

      {/* Card Footer: Title + Metadata on left, 3-dot Menu on right */}
      <div className="flex flex-1 items-start justify-between gap-2 p-4">
        <button
          type="button"
          onClick={() => onSelect(notebook)}
          className="min-w-0 flex-1 text-left outline-none focus-visible:underline"
        >
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#252923] transition-colors duration-[140ms] group-hover:text-[#23483D]">
            {notebook.title}
          </h3>
          <p className="mt-1.5 text-xs leading-normal text-[#62675F]">
            {categoryLabel} &middot; {template.name}
          </p>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Options for ${notebook.title}`}
            className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#62675F] transition-colors duration-[140ms] outline-none hover:bg-[#F7F4EC] hover:text-[#252923] focus-visible:ring-2 focus-visible:ring-[#23483D]"
          >
            <MoreVertical className="size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-44 rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] p-1.5 text-[#252923] shadow-[0_12px_30px_-8px_rgba(23,47,41,0.14)] ring-0"
          >
            <DropdownMenuItem
              onClick={() => onRename(notebook)}
              className="h-9 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#252923] focus:bg-[#DCE8E1]/65 focus:text-[#172F29]"
            >
              <Pencil className="size-3.5 text-[#62675F]" />
              <span>Rename</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1 bg-[#E5E1D7]" />

            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(notebook)}
              className="h-9 cursor-pointer gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#B94C43] focus:bg-[#B94C43]/10 focus:text-[#B94C43]"
            >
              <Trash2 className="size-3.5" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
