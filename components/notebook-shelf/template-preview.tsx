"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { PageTemplateId } from "@/lib/notebooks/catalog";

interface TemplatePreviewProps {
  templateId: PageTemplateId;
  className?: string;
}

/**
 * Clean tall rectangular wireframe preview for each of the 15 page templates.
 */
export function TemplatePreview({
  templateId,
  className,
}: TemplatePreviewProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative aspect-[4/4.6] w-full overflow-hidden rounded-lg border border-gray-200 bg-white",
        className
      )}
    >
      {templateId === "blank" && (
        <div className="flex h-full w-full items-center justify-center">
          <div className="h-1 w-8 rounded-full bg-gray-200" />
        </div>
      )}

      {templateId === "lined" && (
        <div className="relative h-full w-full p-2.5">
          <div className="absolute inset-y-0 left-4 w-px bg-rose-200" />
          <div className="flex h-full flex-col justify-between py-0.5 pl-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="h-px w-full bg-gray-200" />
            ))}
          </div>
        </div>
      )}

      {templateId === "grid" && (
        <div
          className="h-full w-full"
          style={{
            backgroundImage:
              "linear-gradient(to right, #E5E7EB 1px, transparent 1px), linear-gradient(to bottom, #E5E7EB 1px, transparent 1px)",
            backgroundSize: "11px 11px",
          }}
        />
      )}

      {templateId === "dotted" && (
        <div
          className="h-full w-full"
          style={{
            backgroundImage: "radial-gradient(#9CA3AF 1px, transparent 1px)",
            backgroundSize: "10px 10px",
          }}
        />
      )}

      {templateId === "daily-planner" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="h-1.5 w-12 rounded-full bg-gray-800" />
          <div className="grid flex-1 grid-cols-12 gap-1.5">
            <div className="col-span-7 flex flex-col justify-between border-r border-gray-200 pr-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="h-1 w-2.5 rounded-full bg-gray-300" />
                  <span className="h-px flex-1 bg-gray-200" />
                </div>
              ))}
            </div>
            <div className="col-span-5 flex flex-col gap-1.5">
              <div className="rounded bg-violet-50 p-1">
                <div className="h-1 w-6 rounded-full bg-violet-400" />
                <div className="mt-1 h-1 w-8 rounded-full bg-violet-200" />
              </div>
              <div className="flex-1 rounded bg-gray-50 p-1">
                <div className="h-1 w-6 rounded-full bg-gray-300" />
              </div>
            </div>
          </div>
        </div>
      )}

      {templateId === "weekly-planner" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-14 rounded-full bg-gray-800" />
            <div className="h-1.5 w-5 rounded-full bg-violet-300" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "rounded-[3px] border border-gray-200 p-1",
                  i === 7 ? "bg-gray-50" : "bg-white"
                )}
              >
                <div className="h-1 w-4 rounded-full bg-gray-300" />
                <div className="mt-1 h-px w-full bg-gray-100" />
              </div>
            ))}
          </div>
        </div>
      )}

      {templateId === "monthly-planner" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-14 rounded-full bg-gray-800" />
            <div className="h-1.5 w-6 rounded-full bg-gray-200" />
          </div>
          <div className="grid flex-1 grid-cols-7 gap-px rounded-[3px] border border-gray-200 bg-gray-200">
            {Array.from({ length: 28 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "bg-white p-0.5",
                  i === 5 || i === 16 ? "bg-violet-50" : ""
                )}
              >
                {i === 10 && (
                  <div className="h-1 w-full rounded-full bg-violet-400" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {templateId === "content-planner" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-violet-500" />
            <div className="h-1.5 w-14 rounded-full bg-gray-800" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-1">
            {["bg-gray-50", "bg-violet-50/70", "bg-emerald-50/70"].map(
              (tint, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex flex-col gap-1 rounded-[3px] border border-gray-200 p-1",
                    tint
                  )}
                >
                  <div className="h-1 w-5 rounded-full bg-gray-400" />
                  <div className="h-1 w-full rounded-full bg-gray-200" />
                  <div className="h-1 w-4/5 rounded-full bg-gray-200" />
                </div>
              )
            )}
          </div>
        </div>
      )}

      {templateId === "brainstorm" && (
        <svg viewBox="0 0 120 138" className="h-full w-full" fill="none">
          <line x1="60" y1="69" x2="28" y2="34" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="60" y1="69" x2="94" y2="36" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="60" y1="69" x2="30" y2="104" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="60" y1="69" x2="92" y2="102" stroke="#CBD5E1" strokeWidth="1.2" />
          <rect x="40" y="57" width="40" height="24" rx="6" fill="#7C3AED" />
          <rect x="12" y="22" width="32" height="18" rx="4" fill="#F3E8FF" stroke="#C4B5FD" />
          <rect x="76" y="24" width="32" height="18" rx="4" fill="#ECFEFF" stroke="#A5F3FC" />
          <rect x="14" y="94" width="32" height="18" rx="4" fill="#FEF3C7" stroke="#FDE68A" />
          <rect x="74" y="92" width="32" height="18" rx="4" fill="#F3F4F6" stroke="#D1D5DB" />
        </svg>
      )}

      {templateId === "idea-journal" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="h-1.5 w-14 rounded-full bg-gray-800" />
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col justify-between rounded-[4px] border border-gray-200 bg-gray-50/70 p-1.5"
              >
                <div className="h-2 w-2 rounded-full bg-violet-400/70" />
                <div className="space-y-1">
                  <div className="h-1 w-full rounded-full bg-gray-300" />
                  <div className="h-1 w-2/3 rounded-full bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {templateId === "study-notes" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="flex items-center justify-between border-b border-gray-200 pb-1">
            <div className="h-1.5 w-14 rounded-full bg-gray-800" />
            <div className="h-2 w-6 rounded bg-violet-100" />
          </div>
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-gray-300" />
            <div className="h-1 w-4/5 rounded-full bg-gray-200" />
            <div className="h-1 w-5/6 rounded-full bg-gray-200" />
          </div>
          <div className="mt-auto space-y-1 rounded bg-amber-50/80 p-1.5">
            <div className="h-1 w-10 rounded-full bg-amber-400" />
            <div className="h-1 w-full rounded-full bg-amber-200" />
          </div>
        </div>
      )}

      {templateId === "cornell-notes" && (
        <div className="flex h-full flex-col p-2.5">
          <div className="mb-1.5 flex items-center justify-between border-b border-gray-200 pb-1">
            <div className="h-1.5 w-12 rounded-full bg-gray-800" />
            <div className="h-1 w-6 rounded-full bg-gray-300" />
          </div>
          <div className="grid flex-1 grid-cols-12 border-b border-gray-200">
            <div className="col-span-4 space-y-1.5 border-r border-rose-200 pr-1">
              <div className="h-1 w-full rounded-full bg-violet-300" />
              <div className="h-1 w-4/5 rounded-full bg-gray-300" />
              <div className="h-1 w-3/4 rounded-full bg-gray-300" />
            </div>
            <div className="col-span-8 space-y-1.5 pl-1.5">
              <div className="h-1 w-full rounded-full bg-gray-300" />
              <div className="h-1 w-11/12 rounded-full bg-gray-200" />
              <div className="h-1 w-4/5 rounded-full bg-gray-200" />
              <div className="h-1 w-full rounded-full bg-gray-200" />
              <div className="h-1 w-2/3 rounded-full bg-gray-200" />
            </div>
          </div>
          <div className="mt-1.5 rounded bg-gray-50 p-1">
            <div className="h-1 w-10 rounded-full bg-gray-400" />
          </div>
        </div>
      )}

      {templateId === "research" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="h-1.5 w-16 rounded-full bg-gray-800" />
          <div className="rounded border-l-2 border-violet-500 bg-violet-50/60 px-1.5 py-1">
            <div className="h-1 w-14 rounded-full bg-violet-400" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className="space-y-1 border-r border-gray-200 pr-1">
              <div className="h-1 w-full rounded-full bg-gray-300" />
              <div className="h-1 w-4/5 rounded-full bg-gray-200" />
              <div className="h-1 w-full rounded-full bg-gray-200" />
            </div>
            <div className="space-y-1 rounded bg-gray-50 p-1">
              <div className="h-1 w-7 rounded-full bg-gray-400" />
              <div className="h-1 w-full rounded-full bg-gray-200" />
              <div className="h-1 w-5/6 rounded-full bg-gray-200" />
            </div>
          </div>
        </div>
      )}

      {templateId === "project-plan" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-14 rounded-full bg-gray-800" />
            <div className="h-1.5 w-5 rounded-full bg-emerald-400" />
          </div>
          <div className="space-y-1 rounded border border-gray-200 p-1.5">
            {[
              { w: "w-10", color: "bg-violet-500" },
              { w: "w-14", color: "bg-sky-500" },
              { w: "w-8", color: "bg-emerald-500" },
            ].map((bar, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-[2px] border border-gray-300" />
                <span className={cn("h-1.5 rounded-full", bar.w, bar.color)} />
              </div>
            ))}
          </div>
          <div className="mt-auto grid grid-cols-3 gap-1">
            <div className="h-5 rounded-[3px] bg-gray-100" />
            <div className="h-5 rounded-[3px] bg-violet-50" />
            <div className="h-5 rounded-[3px] bg-emerald-50" />
          </div>
        </div>
      )}

      {templateId === "technical-notes" && (
        <div className="flex h-full flex-col gap-1.5 p-2.5">
          <div className="h-1.5 w-14 rounded-full bg-gray-800" />
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-gray-300" />
            <div className="h-1 w-3/4 rounded-full bg-gray-200" />
          </div>
          <div className="rounded border border-gray-800/10 bg-gray-900 p-1.5 font-mono">
            <div className="h-1 w-8 rounded-full bg-violet-400" />
            <div className="mt-1 h-1 w-14 rounded-full bg-sky-400/80" />
            <div className="mt-1 h-1 w-10 rounded-full bg-gray-500" />
          </div>
          <div className="mt-auto h-1 w-5/6 rounded-full bg-gray-200" />
        </div>
      )}
    </div>
  );
}
