"use client";

import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CursorMagicSelection02Icon,
  StickyNote01Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import {
  findPageTemplate,
  type WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";

interface PageTemplateSurfaceProps {
  template: WorkspacePageTemplate;
  notebookTitle: string;
  pageNumber: number;
  totalPages: number;
  hasSampleContent?: boolean;
}

export function getBasicPatternStyle(
  template: WorkspacePageTemplate
): React.CSSProperties {
  if (template === "lined") {
    return {
      backgroundColor: "#FFFFFF",
      backgroundImage:
        "linear-gradient(to right, transparent 72px, rgba(239, 68, 68, 0.22) 72px, rgba(239, 68, 68, 0.22) 73px, transparent 73px), repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, #E5E7EB 31px, #E5E7EB 32px)",
      backgroundPosition: "0 24px",
    };
  }

  if (template === "grid") {
    return {
      backgroundColor: "#FFFFFF",
      backgroundImage:
        "linear-gradient(to right, #ECEEF2 1px, transparent 1px), linear-gradient(to bottom, #ECEEF2 1px, transparent 1px)",
      backgroundSize: "20px 20px",
    };
  }

  if (template === "dotted" || template === "brainstorm") {
    return {
      backgroundColor: "#FFFFFF",
      backgroundImage: "radial-gradient(#CBD5E1 1.2px, transparent 1.2px)",
      backgroundSize: "20px 20px",
      backgroundPosition: "10px 10px",
    };
  }

  return { backgroundColor: "#FFFFFF" };
}

export function PageTemplateSurface({
  template,
  notebookTitle,
  pageNumber,
  totalPages,
  hasSampleContent = false,
}: PageTemplateSurfaceProps) {
  const meta = findPageTemplate(template);

  // Basic templates: Blank, Lined, Grid, Dotted
  if (
    template === "blank" ||
    template === "lined" ||
    template === "grid" ||
    template === "dotted"
  ) {
    if (hasSampleContent) {
      return (
        <div className="relative flex h-full flex-col justify-between px-[92px] pt-[74px] pb-[52px]">
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4F46E5]/20 bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                <HugeiconsIcon
                  icon={CursorMagicSelection02Icon}
                  size={12}
                  strokeWidth={2}
                />
                <span>Workspace Draft</span>
              </span>
              <span className="text-xs font-medium text-[#6B7280]">
                {meta.name} template
              </span>
            </div>

            <h1 className="text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[#111827]">
              {notebookTitle || "Project Architecture & Research Notes"}
            </h1>

            <p className="mt-4 text-[15px] leading-[32px] text-[#374151]">
              Centralize key decisions, literature highlights, and visual
              sketches inside a calm, distraction-free notebook sheet. Select
              any tool in the header or switch page templates from the sidebar
              at any time.
            </p>

            <div className="mt-8">
              <h2 className="text-[16px] leading-[32px] font-semibold text-[#111827]">
                Focus Areas &amp; Open Questions
              </h2>
              <ul className="mt-2 space-y-2 text-[15px] leading-[32px] text-[#374151]">
                <li className="flex items-start gap-3">
                  <span className="mt-[13px] size-1.5 shrink-0 rounded-full bg-[#4F46E5]" />
                  <span>
                    Compare retrieval latency and chunking strategies across
                    primary sources.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-[13px] size-1.5 shrink-0 rounded-full bg-[#4F46E5]" />
                  <span>
                    Keep handwritten diagrams and inline sticky notes linked to
                    each page section.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-[13px] size-1.5 shrink-0 rounded-full bg-[#4F46E5]" />
                  <span>
                    Prepare clean multi-page export snapshots before weekly team
                    review.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex items-end justify-between gap-6">
            <PageFooter pageNumber={pageNumber} totalPages={totalPages} />

            <div className="w-[264px] -rotate-1 rounded-xl border border-[#FDE047] bg-[#FEF9C3] p-4 shadow-[0_6px_18px_rgba(0,0,0,0.07)]">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#854D0E] uppercase">
                <HugeiconsIcon
                  icon={StickyNote01Icon}
                  size={14}
                  strokeWidth={1.9}
                />
                <span>Quick Reminder</span>
              </div>
              <p className="text-[13.5px] leading-relaxed font-medium text-[#422006]">
                Double-click the notebook title above to rename it, or use the
                sidebar menu to duplicate pages and switch templates.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col justify-between px-[92px] pt-[74px] pb-[52px]">
        <div className="text-xs font-medium text-[#9CA3AF]">{meta.name}</div>
        <PageFooter pageNumber={pageNumber} totalPages={totalPages} />
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col justify-between px-[56px] pt-[52px] pb-[44px]">
      <div className="flex min-h-0 flex-1 flex-col">
        {template === "daily-planner" && (
          <DailyPlannerLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "weekly-planner" && (
          <WeeklyPlannerLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "monthly-planner" && (
          <MonthlyPlannerLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "content-planner" && (
          <ContentPlannerLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "brainstorm" && (
          <BrainstormLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "idea-journal" && (
          <IdeaJournalLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "study-notes" && (
          <StudyNotesLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "cornell-notes" && (
          <CornellNotesLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "research" && (
          <ResearchLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "project-plan" && (
          <ProjectPlanLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
        {template === "technical-notes" && (
          <TechnicalNotesLayout
            notebookTitle={notebookTitle}
            hasSampleContent={hasSampleContent}
          />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#F3F4F6] pt-3">
        <span className="text-[11px] font-medium text-[#9CA3AF]">
          {meta.name}
        </span>
        <PageFooter pageNumber={pageNumber} totalPages={totalPages} />
      </div>
    </div>
  );
}

function PageFooter({
  pageNumber,
  totalPages,
}: {
  pageNumber: number;
  totalPages: number;
}) {
  return (
    <span className="text-[11px] font-medium text-[#9CA3AF] tabular-nums">
      Page {pageNumber} of {totalPages}
    </span>
  );
}

function TemplateHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between border-b border-[#E5E7EB] pb-3.5">
      <div>
        <span className="inline-block rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#4F46E5] uppercase">
          {badge}
        </span>
        <h1 className="mt-1.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-[#111827]">
          {title}
        </h1>
      </div>
      {subtitle && (
        <span className="text-xs font-medium text-[#6B7280]">{subtitle}</span>
      )}
    </div>
  );
}

/* 5. Daily Planner */
function DailyPlannerLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const hours = [
    "07:00",
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "18:00",
    "19:00",
    "20:00",
  ];
  const sampleBlocks: Record<string, string> = {
    "09:00": "Deep work — architecture review",
    "11:00": "Design critique & alignment",
    "14:00": "Research synthesis notes",
  };

  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Daily Planner"
        title={hasSampleContent ? notebookTitle : "Daily Schedule & Focus"}
        subtitle="Date: ____ / ____ / 2026"
      />
      <div className="grid flex-1 grid-cols-12 gap-6">
        {/* Left: Schedule */}
        <div className="col-span-7 flex flex-col border-r border-[#E5E7EB] pr-5">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Time Schedule
          </h2>
          <div className="flex flex-1 flex-col justify-between">
            {hours.map((hour) => (
              <div
                key={hour}
                className="flex h-11 items-center gap-3 border-b border-[#F3F4F6]"
              >
                <span className="w-11 shrink-0 font-mono text-[11px] font-medium text-[#9CA3AF]">
                  {hour}
                </span>
                <span className="text-[13px] text-[#374151]">
                  {hasSampleContent ? sampleBlocks[hour] ?? "" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Priorities, To-Dos, Notes */}
        <div className="col-span-5 flex flex-col gap-5">
          <div className="rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF]/45 p-4">
            <h2 className="text-xs font-semibold tracking-wider text-[#4F46E5] uppercase">
              Top 3 Priorities
            </h2>
            <div className="mt-3 space-y-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 border-b border-[#E5E7EB]/80 pb-2 text-[13px] text-[#111827]"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-[10px] font-bold text-white">
                    {idx}
                  </span>
                  <span className="truncate">
                    {hasSampleContent && idx === 1
                      ? "Finalize Q4 milestone checklist"
                      : hasSampleContent && idx === 2
                        ? "Review user feedback threads"
                        : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
            <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
              To-Do List
            </h2>
            <div className="mt-3 space-y-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 border-b border-[#E5E7EB] pb-2"
                >
                  <span className="size-4 shrink-0 rounded-[4px] border border-[#D1D5DB] bg-white" />
                  <span className="text-[13px] text-[#374151]">
                    {hasSampleContent && idx === 0
                      ? "Share summary deck with team"
                      : hasSampleContent && idx === 1
                        ? "Draft experiment outline"
                        : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
            <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
              Notes &amp; Reflections
            </h2>
            <div className="mt-3 space-y-6">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-px bg-[#F3F4F6]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 6. Weekly Planner */
function WeeklyPlannerLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
    "Weekly Goals & Notes",
  ];

  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Weekly Planner"
        title={hasSampleContent ? notebookTitle : "Week at a Glance"}
        subtitle="Week of: ____________"
      />
      <div className="grid flex-1 grid-cols-2 grid-rows-4 gap-3.5">
        {days.map((day, idx) => {
          const isGoals = idx === 7;
          return (
            <div
              key={day}
              className={cn(
                "flex flex-col rounded-xl border p-3.5",
                isGoals
                  ? "border-[#4F46E5]/25 bg-[#EEF2FF]/35"
                  : "border-[#E5E7EB] bg-[#FFFFFF]"
              )}
            >
              <div className="mb-2 flex items-center justify-between border-b border-[#F3F4F6] pb-1.5">
                <span
                  className={cn(
                    "text-xs font-semibold uppercase tracking-wide",
                    isGoals ? "text-[#4F46E5]" : "text-[#111827]"
                  )}
                >
                  {day}
                </span>
                {!isGoals && (
                  <span className="text-[11px] text-[#9CA3AF]">___ / ___</span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-evenly">
                {Array.from({ length: 5 }).map((_, lineIdx) => (
                  <div
                    key={lineIdx}
                    className="border-b border-[#F3F4F6] pb-1 text-xs text-[#374151]"
                  >
                    {hasSampleContent && idx === 0 && lineIdx === 0
                      ? "Kickoff sprint planning & scope review"
                      : hasSampleContent && idx === 2 && lineIdx === 0
                        ? "Midweek prototype check-in"
                        : ""}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 7. Monthly Planner */
function MonthlyPlannerLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Monthly Planner"
        title={hasSampleContent ? notebookTitle : "Monthly Overview"}
        subtitle="Month: ____________ 2026"
      />
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-t-xl border border-[#E5E7EB] bg-[#E5E7EB]">
        {weekdays.map((day) => (
          <div
            key={day}
            className="bg-[#F8F9FA] py-2 text-center text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase"
          >
            {day}
          </div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 grid-rows-5 gap-px overflow-hidden rounded-b-xl border-x border-b border-[#E5E7EB] bg-[#E5E7EB]">
        {Array.from({ length: 35 }).map((_, idx) => {
          const dayNum = idx < 31 ? idx + 1 : null;
          return (
            <div key={idx} className="flex flex-col bg-[#FFFFFF] p-2">
              {dayNum && (
                <span className="text-[11px] font-semibold text-[#6B7280] tabular-nums">
                  {dayNum}
                </span>
              )}
              {hasSampleContent && idx === 4 && (
                <span className="mt-1.5 rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-medium text-[#4F46E5]">
                  Design review
                </span>
              )}
              {hasSampleContent && idx === 16 && (
                <span className="mt-1.5 rounded bg-[#FEF9C3] px-1.5 py-0.5 text-[10px] font-medium text-[#854D0E]">
                  Milestone 1
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5">
          <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Monthly Goals
          </h2>
          <div className="mt-2 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-5 border-b border-[#E5E7EB]" />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5">
          <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Key Milestones
          </h2>
          <div className="mt-2 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-5 border-b border-[#E5E7EB]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 8. Content Planner */
function ContentPlannerLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const columns = [
    {
      title: "Ideas & Hooks",
      tint: "bg-[#F8F9FA] border-[#E5E7EB]",
      badge: "bg-[#E5E7EB] text-[#374151]",
      sample: hasSampleContent
        ? ["Interactive notebook walkthrough", "5 workflows for research teams"]
        : [],
    },
    {
      title: "In Production",
      tint: "bg-[#EEF2FF]/45 border-[#C7D2FE]",
      badge: "bg-[#EEF2FF] text-[#4F46E5]",
      sample: hasSampleContent
        ? ["Product launch thread & demo clip"]
        : [],
    },
    {
      title: "Ready / Published",
      tint: "bg-[#ECFDF5]/60 border-[#A7F3D0]",
      badge: "bg-[#D1FAE5] text-[#065F46]",
      sample: hasSampleContent ? ["Release notes v1.2"] : [],
    },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Content Planner"
        title={hasSampleContent ? notebookTitle : "Content Pipeline"}
        subtitle="Channels · Formats · Status"
      />
      <div className="grid flex-1 grid-cols-3 gap-4">
        {columns.map((col) => (
          <div
            key={col.title}
            className={cn("flex flex-col gap-3 rounded-xl border p-3.5", col.tint)}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111827]">
                {col.title}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  col.badge
                )}
              >
                {col.sample.length || 4} slots
              </span>
            </div>

            {Array.from({ length: 4 }).map((_, cardIdx) => (
              <div
                key={cardIdx}
                className="flex flex-1 flex-col justify-between rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-3 shadow-2xs"
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#111827]">
                    {col.sample[cardIdx] ?? "Title / Topic"}
                  </div>
                  <div className="h-px w-full bg-[#F3F4F6]" />
                  <div className="h-3" />
                </div>
                <div className="flex items-center justify-between pt-2 text-[10px] text-[#9CA3AF]">
                  <span>Platform: ______</span>
                  <span>Date: ____</span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* 9. Brainstorm */
function BrainstormLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Brainstorm"
        title={hasSampleContent ? notebookTitle : "Mind Map Canvas"}
        subtitle="Central concept & branches"
      />
      <div className="relative flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 680 760"
          className="h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M340 380 C250 380, 220 200, 155 155"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            d="M340 380 C430 380, 460 200, 525 155"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            d="M340 380 C250 380, 220 560, 155 605"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            d="M340 380 C430 380, 460 560, 525 605"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        </svg>

        {/* Central Node */}
        <div className="absolute top-1/2 left-1/2 w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-[#4F46E5] bg-[#FFFFFF] p-5 text-center shadow-[0_8px_24px_rgba(79,70,229,0.12)]">
          <span className="text-[10px] font-semibold tracking-wider text-[#4F46E5] uppercase">
            Core Idea
          </span>
          <p className="mt-1 text-base font-bold text-[#111827]">
            {hasSampleContent ? notebookTitle : "Central Topic"}
          </p>
        </div>

        {/* 4 Surrounding Branch Cards */}
        <div className="absolute top-6 left-4 w-[240px] rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/70 p-4">
          <p className="text-xs font-semibold text-[#4F46E5]">
            1. Problem &amp; Context
          </p>
          <div className="mt-2.5 space-y-4">
            <div className="border-b border-[#C7D2FE]/60 pb-1 text-xs text-[#374151]">
              {hasSampleContent ? "Reduce friction switching tools" : ""}
            </div>
            <div className="h-4 border-b border-[#C7D2FE]/60" />
            <div className="h-4 border-b border-[#C7D2FE]/60" />
          </div>
        </div>

        <div className="absolute top-6 right-4 w-[240px] rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/80 p-4">
          <p className="text-xs font-semibold text-[#0369A1]">
            2. Key Directions
          </p>
          <div className="mt-2.5 space-y-4">
            <div className="border-b border-[#BAE6FD]/70 pb-1 text-xs text-[#374151]">
              {hasSampleContent ? "Template-first workspace flow" : ""}
            </div>
            <div className="h-4 border-b border-[#BAE6FD]/70" />
            <div className="h-4 border-b border-[#BAE6FD]/70" />
          </div>
        </div>

        <div className="absolute bottom-6 left-4 w-[240px] rounded-xl border border-[#FDE68A] bg-[#FEFCE8]/85 p-4">
          <p className="text-xs font-semibold text-[#854D0E]">
            3. Risks &amp; Questions
          </p>
          <div className="mt-2.5 space-y-4">
            <div className="h-4 border-b border-[#FDE68A]/80" />
            <div className="h-4 border-b border-[#FDE68A]/80" />
            <div className="h-4 border-b border-[#FDE68A]/80" />
          </div>
        </div>

        <div className="absolute right-4 bottom-6 w-[240px] rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <p className="text-xs font-semibold text-[#111827]">
            4. Actionable Next Steps
          </p>
          <div className="mt-2.5 space-y-4">
            <div className="h-4 border-b border-[#E5E7EB]" />
            <div className="h-4 border-b border-[#E5E7EB]" />
            <div className="h-4 border-b border-[#E5E7EB]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* 10. Idea Journal */
function IdeaJournalLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const cards = [
    {
      tag: "Spark #1",
      title: hasSampleContent ? "Inline reference previews" : "Idea Title",
      note: hasSampleContent
        ? "Show source snippets beside sticky notes without leaving the page."
        : "",
    },
    { tag: "Spark #2", title: "Idea Title", note: "" },
    { tag: "Spark #3", title: "Idea Title", note: "" },
    { tag: "Spark #4", title: "Idea Title", note: "" },
    { tag: "Spark #5", title: "Idea Title", note: "" },
    { tag: "Spark #6", title: "Idea Title", note: "" },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Idea Journal"
        title={hasSampleContent ? notebookTitle : "Idea Cards & Sparks"}
        subtitle="Capture quick concepts"
      />
      <div className="grid flex-1 grid-cols-2 grid-rows-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.tag}
            className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/70 p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4F46E5]">
                  <span className="size-2 rounded-full bg-[#4F46E5]" />
                  {card.tag}
                </span>
                <span className="text-[11px] text-[#9CA3AF]">Date: ____</span>
              </div>
              <h3 className="mt-2 border-b border-[#E5E7EB] pb-1.5 text-sm font-semibold text-[#111827]">
                {card.title}
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-[#4B5563]">
                {card.note}
              </p>
            </div>
            <div className="space-y-4 pt-2">
              <div className="h-px bg-[#E5E7EB]" />
              <div className="h-px bg-[#E5E7EB]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 11. Study Notes */
function StudyNotesLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <TemplateHeader
        badge="Study Notes"
        title={hasSampleContent ? notebookTitle : "Topic & Chapter Notes"}
        subtitle="Module / Lecture: ________"
      />

      <div className="grid flex-1 grid-cols-12 gap-5">
        <div className="col-span-4 flex flex-col gap-4 border-r border-[#E5E7EB] pr-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5">
            <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
              Learning Objectives
            </h2>
            <div className="mt-3 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-4 border-b border-[#E5E7EB]" />
              ))}
            </div>
          </div>
          <div className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3.5">
            <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
              Key Vocabulary
            </h2>
            <div className="mt-3 space-y-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-px bg-[#E5E7EB]" />
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-8 flex flex-col">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Structured Notes &amp; Examples
          </h2>
          {hasSampleContent && (
            <p className="mb-4 text-[14px] leading-relaxed text-[#374151]">
              Break complex concepts into definitions, worked examples, and
              visual callouts before summarizing the core takeaway below.
            </p>
          )}
          <div className="flex flex-1 flex-col justify-between">
            {Array.from({ length: 14 }).map((_, i) => (
              <div key={i} className="h-px bg-[#E5E7EB]" />
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#FDE68A] bg-[#FEFCE8] p-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#854D0E] uppercase">
          Recap &amp; Key Takeaways
        </h2>
        <div className="mt-3 space-y-5">
          <div className="h-px bg-[#FDE68A]" />
          <div className="h-px bg-[#FDE68A]" />
        </div>
      </div>
    </div>
  );
}

/* 12. Cornell Notes */
function CornellNotesLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <TemplateHeader
        badge="Cornell Notes"
        title={hasSampleContent ? notebookTitle : "Lecture / Reading Title"}
        subtitle="Course: ________ · Date: ____"
      />

      <div className="grid flex-1 grid-cols-12 border-b-2 border-[#E5E7EB]">
        {/* Cues Column */}
        <div className="col-span-4 border-r-2 border-[#FCA5A5]/60 pr-5">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#4F46E5] uppercase">
            Cues &amp; Questions
          </h2>
          {hasSampleContent && (
            <div className="mb-4 space-y-3 text-xs font-medium text-[#374151]">
              <p className="rounded-lg bg-[#EEF2FF]/60 p-2.5">
                How do cue questions improve recall?
              </p>
              <p className="rounded-lg bg-[#F8F9FA] p-2.5">
                What belongs in the bottom summary?
              </p>
            </div>
          )}
          <div className="space-y-8 pt-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-px bg-[#F3F4F6]" />
            ))}
          </div>
        </div>

        {/* Main Notes Column */}
        <div className="col-span-8 pl-6">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Detailed Notes
          </h2>
          {hasSampleContent && (
            <div className="mb-4 space-y-2 text-[14px] leading-relaxed text-[#374151]">
              <p>
                &bull; Capture concise main ideas, diagrams, and formulas during
                reading or lecture sessions.
              </p>
              <p>
                &bull; Add cue prompts in the left margin afterward to test
                understanding without peeking.
              </p>
            </div>
          )}
          <div className="space-y-8 pt-2">
            {Array.from({ length: 14 }).map((_, i) => (
              <div key={i} className="h-px bg-[#E5E7EB]" />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Summary Box */}
      <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#111827] uppercase">
          Summary
        </h2>
        <div className="mt-3 space-y-5">
          <div className="h-px bg-[#E5E7EB]" />
          <div className="h-px bg-[#E5E7EB]" />
        </div>
      </div>
    </div>
  );
}

/* 13. Research */
function ResearchLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <TemplateHeader
        badge="Research"
        title={hasSampleContent ? notebookTitle : "Research Synthesis"}
        subtitle="Status: Active Investigation"
      />

      <div className="rounded-r-xl border border-[#E5E7EB] border-l-4 border-l-[#4F46E5] bg-[#EEF2FF]/35 p-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#4F46E5] uppercase">
          Research Question / Hypothesis
        </h2>
        <p className="mt-1.5 text-[14px] text-[#111827]">
          {hasSampleContent
            ? "Which indexing and retrieval strategy yields the best citation precision under low latency?"
            : "State the core question or hypothesis being investigated..."}
        </p>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-5">
        <div className="flex flex-col rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Sources &amp; Citations
          </h2>
          <div className="flex flex-1 flex-col justify-between">
            {Array.from({ length: 11 }).map((_, i) => (
              <div
                key={i}
                className="border-b border-[#F3F4F6] pb-2 text-xs text-[#374151]"
              >
                {hasSampleContent && i === 0
                  ? "[1] Primary benchmark paper — Retrieval Latency Study"
                  : hasSampleContent && i === 1
                    ? "[2] Architecture RFC — Chunking & Anchor Design"
                    : ""}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Findings &amp; Evidence
          </h2>
          <div className="flex flex-1 flex-col justify-between">
            {Array.from({ length: 11 }).map((_, i) => (
              <div
                key={i}
                className="border-b border-[#E5E7EB] pb-2 text-xs text-[#374151]"
              >
                {hasSampleContent && i === 0
                  ? "Hybrid semantic + lexical matching improved recall."
                  : ""}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
          Conclusions &amp; Next Experiments
        </h2>
        <div className="mt-3 space-y-5">
          <div className="h-px bg-[#E5E7EB]" />
          <div className="h-px bg-[#E5E7EB]" />
        </div>
      </div>
    </div>
  );
}

/* 14. Project Plan */
function ProjectPlanLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  const milestones = [
    {
      name: hasSampleContent ? "M1 · Core workspace layout" : "Milestone 1",
      owner: hasSampleContent ? "Design & FE" : "Owner",
      target: hasSampleContent ? "Week 1" : "Date",
      color: "bg-[#4F46E5]",
      width: "w-3/4",
    },
    {
      name: hasSampleContent ? "M2 · Interactive state & templates" : "Milestone 2",
      owner: hasSampleContent ? "Frontend" : "Owner",
      target: hasSampleContent ? "Week 2" : "Date",
      color: "bg-[#0EA5E9]",
      width: "w-1/2",
    },
    {
      name: hasSampleContent ? "M3 · Export & persistence" : "Milestone 3",
      owner: hasSampleContent ? "Full Stack" : "Owner",
      target: hasSampleContent ? "Week 3" : "Date",
      color: "bg-[#10B981]",
      width: "w-2/3",
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <TemplateHeader
        badge="Project Plan"
        title={hasSampleContent ? notebookTitle : "Project Roadmap & Tasks"}
        subtitle="Phase · Milestones · Board"
      />

      {/* Milestones Table */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
        <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
          Milestones &amp; Timeline
        </h2>
        <div className="divide-y divide-[#F3F4F6]">
          {milestones.map((m) => (
            <div
              key={m.name}
              className="grid grid-cols-12 items-center gap-3 py-3 text-xs"
            >
              <div className="col-span-5 flex items-center gap-2.5 font-medium text-[#111827]">
                <span className="size-4 shrink-0 rounded-[4px] border border-[#D1D5DB]" />
                <span>{m.name}</span>
              </div>
              <div className="col-span-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                  <div className={cn("h-full rounded-full", m.color, m.width)} />
                </div>
              </div>
              <div className="col-span-3 flex justify-end gap-3 text-[#6B7280]">
                <span>{m.owner}</span>
                <span>{m.target}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3-Column Task Board */}
      <div className="grid flex-1 grid-cols-3 gap-4">
        {[
          { label: "Backlog", bg: "bg-[#F8F9FA]" },
          { label: "In Progress", bg: "bg-[#EEF2FF]/45" },
          { label: "Done", bg: "bg-[#ECFDF5]/60" },
        ].map((col, colIdx) => (
          <div
            key={col.label}
            className={cn(
              "flex flex-col gap-3 rounded-xl border border-[#E5E7EB] p-3.5",
              col.bg
            )}
          >
            <h3 className="text-xs font-semibold tracking-wider text-[#111827] uppercase">
              {col.label}
            </h3>
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-1 flex-col justify-between rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-3"
              >
                <span className="text-xs font-medium text-[#374151]">
                  {hasSampleContent && colIdx === 1 && i === 0
                    ? "Implement template selector"
                    : hasSampleContent && colIdx === 2 && i === 0
                      ? "Set up header & sidebar"
                      : ""}
                </span>
                <div className="h-px bg-[#F3F4F6]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* 15. Technical Notes */
function TechnicalNotesLayout({
  notebookTitle,
  hasSampleContent,
}: {
  notebookTitle: string;
  hasSampleContent: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <TemplateHeader
        badge="Technical Notes"
        title={hasSampleContent ? notebookTitle : "Architecture & RFC Notes"}
        subtitle="Context · Code · Decisions"
      />

      <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
          System Context &amp; Constraints
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[#374151]">
          {hasSampleContent
            ? "Keep page rendering declarative and lightweight so zoom transforms and multi-page scrolling stay responsive at 60fps."
            : "Document system scope, latency constraints, and interface contracts..."}
        </p>
        <div className="mt-4 space-y-5">
          <div className="h-px bg-[#E5E7EB]" />
          <div className="h-px bg-[#E5E7EB]" />
        </div>
      </div>

      {/* Code Snippet / Schema Area */}
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5 font-mono text-xs text-[#E5E7EB]">
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 text-[11px] text-[#9CA3AF]">
          <span>architecture.ts</span>
          <span>TypeScript</span>
        </div>
        <pre className="leading-relaxed text-[#E5E7EB]/90">
          {hasSampleContent
            ? `interface NotebookPage {
  id: string;
  template: PageTemplateId;
  dimensions: { width: number; height: number };
}

// Scale layout wrapper proportionally with zoom
const scaledSize = (dim: number, zoom: number) => dim * zoom;`
            : `// Paste code snippets, API payloads, or schema definitions`}
        </pre>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-5">
        <div className="flex flex-col rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Key Decisions
          </h2>
          <div className="flex flex-1 flex-col justify-between">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-px bg-[#E5E7EB]" />
            ))}
          </div>
        </div>
        <div className="flex flex-col rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
          <h2 className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Trade-offs &amp; Follow-ups
          </h2>
          <div className="flex flex-1 flex-col justify-between">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-px bg-[#E5E7EB]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
