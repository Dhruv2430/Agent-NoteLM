"use client";

import React from "react";
import { Pin, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  NotebookCoverVariant,
  NotebookItem,
  NotebookPattern,
} from "@/components/notebook-shelf/notebook-data";

interface CoverTheme {
  surface: string;
  spine: string;
  accent: string;
  lineColor: string;
  pinBg: string;
  pinText: string;
  patternColor: string;
}

const COVER_THEMES: Record<NotebookCoverVariant, CoverTheme> = {
  forest: {
    surface: "bg-[#23483D]",
    spine: "bg-[#172F29]",
    accent: "bg-[#D98252]",
    lineColor: "bg-[#FFFEFA]/25",
    pinBg: "bg-[#172F29]/75",
    pinText: "text-[#DCE8E1]",
    patternColor: "rgba(255, 254, 250, 0.08)",
  },
  "deep-forest": {
    surface: "bg-[#172F29]",
    spine: "bg-[#23483D]",
    accent: "bg-[#E8C96A]",
    lineColor: "bg-[#DCE8E1]/20",
    pinBg: "bg-[#23483D]/80",
    pinText: "text-[#DCE8E1]",
    patternColor: "rgba(255, 254, 250, 0.07)",
  },
  sage: {
    surface: "bg-[#DCE8E1]",
    spine: "bg-[#23483D]",
    accent: "bg-[#D98252]",
    lineColor: "bg-[#172F29]/15",
    pinBg: "bg-[#FFFEFA]/85",
    pinText: "text-[#172F29]",
    patternColor: "rgba(23, 47, 41, 0.07)",
  },
  "warm-paper": {
    surface: "bg-[#F5E5D9]",
    spine: "bg-[#D98252]",
    accent: "bg-[#23483D]",
    lineColor: "bg-[#252923]/12",
    pinBg: "bg-[#FFFEFA]/85",
    pinText: "text-[#252923]",
    patternColor: "rgba(37, 41, 35, 0.06)",
  },
  cream: {
    surface: "bg-[#F7F4EC]",
    spine: "bg-[#E5E1D7]",
    accent: "bg-[#23483D]",
    lineColor: "bg-[#23483D]/15",
    pinBg: "bg-[#FFFEFA]/90",
    pinText: "text-[#23483D]",
    patternColor: "rgba(35, 72, 61, 0.06)",
  },
  "muted-yellow": {
    surface: "bg-[#E8C96A]",
    spine: "bg-[#23483D]",
    accent: "bg-[#D98252]",
    lineColor: "bg-[#252923]/15",
    pinBg: "bg-[#FFFEFA]/85",
    pinText: "text-[#252923]",
    patternColor: "rgba(37, 41, 35, 0.07)",
  },
};

function getPatternStyle(
  pattern: NotebookPattern,
  color: string
): React.CSSProperties {
  if (pattern === "dots") {
    return {
      backgroundImage: `radial-gradient(${color} 1px, transparent 1px)`,
      backgroundSize: "14px 14px",
    };
  }
  if (pattern === "grid") {
    return {
      backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
      backgroundSize: "18px 18px",
    };
  }
  return {
    backgroundImage: `linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
    backgroundSize: "100% 18px",
  };
}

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
        "group flex w-full flex-col overflow-hidden rounded-xl border border-dashed border-[#D5D0C5] bg-[#FFFEFA]/80 text-left transition-colors duration-[140ms] hover:border-[#23483D] hover:bg-[#FFFEFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]",
        className
      )}
    >
      {/* Tactile empty cover area matching 3:2 cover ratio */}
      <div className="flex aspect-[3/2] w-full flex-col items-center justify-center border-b border-dashed border-[#E5E1D7] bg-[#F7F4EC]/50 p-6 transition-colors duration-[140ms] group-hover:bg-[#DCE8E1]/25">
        <span className="flex size-11 items-center justify-center rounded-lg border border-[#E5E1D7] bg-[#FFFEFA] text-[#23483D] transition-colors duration-[140ms] group-hover:border-[#23483D] group-hover:bg-[#23483D] group-hover:text-[#FFFEFA]">
          <Plus className="size-5 stroke-[2]" />
        </span>
      </div>

      {/* Card title + metadata below cover */}
      <div className="flex flex-1 flex-col justify-between gap-1 p-4">
        <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#252923] transition-colors duration-[140ms] group-hover:text-[#23483D]">
          Create new notebook
        </h3>
        <p className="text-xs leading-normal text-[#62675F]">
          Start from a blank page or choose a template
        </p>
      </div>
    </button>
  );
}

interface NotebookCardProps {
  notebook: NotebookItem;
  onSelect: (notebook: NotebookItem) => void;
}

export function NotebookCard({ notebook, onSelect }: NotebookCardProps) {
  const theme = COVER_THEMES[notebook.coverVariant];

  return (
    <button
      type="button"
      onClick={() => onSelect(notebook)}
      className="group flex w-full flex-col overflow-hidden rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] text-left transition-colors duration-[140ms] hover:border-[#23483D]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
    >
      {/* Cover first (3:2 aspect ratio, clean tactile design without overlaid title) */}
      <div
        className={cn(
          "relative flex aspect-[3/2] w-full overflow-hidden border-b border-[#E5E1D7]",
          theme.surface
        )}
      >
        <div
          aria-hidden="true"
          className={cn("h-full w-3.5 shrink-0", theme.spine)}
        />

        <div
          className="relative flex flex-1 flex-col justify-between p-4"
          style={getPatternStyle(notebook.pattern, theme.patternColor)}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0 right-5 h-5 w-2.5 rounded-b-[4px] transition-all duration-[140ms] group-hover:h-6",
              theme.accent
            )}
          />

          <div className="flex items-center justify-end pr-5">
            {notebook.pinned && (
              <span
                title="Pinned notebook"
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-[6px]",
                  theme.pinBg,
                  theme.pinText
                )}
              >
                <Pin className="size-3.5" />
              </span>
            )}
          </div>

          {/* Subtle paper label block silhouette */}
          <div className="space-y-1.5">
            <div className={cn("h-1.5 w-16 rounded-full", theme.lineColor)} />
            <div className={cn("h-1.5 w-24 rounded-full", theme.lineColor)} />
          </div>
        </div>
      </div>

      {/* Title second, metadata third — below cover */}
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-4">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#252923] transition-colors duration-[140ms] group-hover:text-[#23483D]">
          {notebook.title}
        </h3>
        {(notebook.category || notebook.updatedAtLabel) && (
          <p className="text-xs leading-normal text-[#62675F]">
            {[notebook.category, notebook.updatedAtLabel]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </div>
    </button>
  );
}
