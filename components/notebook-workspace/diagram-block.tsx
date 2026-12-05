"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import mermaid from "mermaid";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  CodeIcon,
  FlowConnectionIcon,
  RefreshIcon,
  SparklesIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { Spinner } from "@/components/ui/spinner";
import { repairMermaidSyntaxViaApi } from "@/lib/notebooks/mermaid-repair";
import { normalizeMermaidCode } from "@/lib/notebooks/mermaid-utils";
import { cn } from "@/lib/utils";

let mermaidInitialized = false;
let renderQueue: Promise<unknown> = Promise.resolve();

function ensureMermaidInitialized() {
  if (mermaidInitialized || typeof window === "undefined") return;
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "loose",
    suppressErrorRendering: true,
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
    themeVariables: {
      background: "transparent",
      fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
      fontSize: "13px",
      primaryColor: "#EEF2FF",
      primaryTextColor: "#1E1B4B",
      primaryBorderColor: "#4F46E5",
      secondaryColor: "#DCFCE7",
      secondaryTextColor: "#064E3B",
      secondaryBorderColor: "#059669",
      tertiaryColor: "#FEF3C7",
      tertiaryTextColor: "#78350F",
      tertiaryBorderColor: "#D97706",
      lineColor: "#475569",
      textColor: "#111827",
      mainBkg: "#EEF2FF",
      nodeBorder: "#4F46E5",
      clusterBkg: "#F8FAFC",
      clusterBorder: "#94A3B8",
      edgeLabelBackground: "#FFFFFF",
      actorBkg: "#DBEAFE",
      actorBorder: "#2563EB",
      actorTextColor: "#1E3A8A",
      actorLineColor: "#64748B",
      signalColor: "#1E293B",
      signalTextColor: "#111827",
      activationBkgColor: "#E0E7FF",
      activationBorderColor: "#4F46E5",
      noteBkgColor: "#FEF9C3",
      noteBorderColor: "#CA8A04",
      noteTextColor: "#422006",
      labelBoxBkgColor: "#F3E8FF",
      labelBoxBorderColor: "#7C3AED",
      cScale0: "#EEF2FF",
      cScale1: "#DBEAFE",
      cScale2: "#DCFCE7",
      cScale3: "#FEF3C7",
      cScale4: "#FCE7F3",
      cScale5: "#F3E8FF",
      cScale6: "#CCFBF1",
      cScaleLabel0: "#1E1B4B",
      cScaleLabel1: "#1E3A8A",
      cScaleLabel2: "#064E3B",
      cScaleLabel3: "#78350F",
      cScaleLabel4: "#881337",
      cScaleLabel5: "#4C1D95",
      cScaleLabel6: "#134E4A",
      pie1: "#6366F1",
      pie2: "#10B981",
      pie3: "#F59E0B",
      pie4: "#3B82F6",
      pie5: "#EC4899",
      pie6: "#8B5CF6",
      pie7: "#14B8A6",
    },
    flowchart: {
      curve: "basis",
      htmlLabels: true,
      padding: 14,
    },
    mindmap: {
      padding: 16,
    },
    sequence: {
      actorMargin: 45,
      boxMargin: 10,
      mirrorActors: false,
    },
  });
  mermaidInitialized = true;
}

function getDiagramKindBadge(code: string): string {
  const first = code.replace(/^\s*%%\{[\s\S]*?\}%%\s*/i, "").trim().toLowerCase();
  if (first.startsWith("mindmap")) return "Mind Map";
  if (first.startsWith("sequencediagram")) return "Sequence";
  if (first.startsWith("statediagram")) return "State Flow";
  if (first.startsWith("erdiagram")) return "ER Model";
  if (first.startsWith("classdiagram")) return "Class Diagram";
  if (first.startsWith("timeline")) return "Timeline";
  if (first.startsWith("journey")) return "User Journey";
  if (first.startsWith("pie")) return "Pie Chart";
  if (first.startsWith("quadrantchart")) return "Quadrant";
  if (first.startsWith("xychart")) return "XY Chart";
  if (first.startsWith("block") || first.startsWith("architecture")) return "Architecture";
  if (first.startsWith("gitgraph")) return "Git Graph";
  if (first.startsWith("flowchart") || first.startsWith("graph")) return "Diagram";
  return "Illustration";
}

const ILLUSTRATION_NODE_COLORS = [
  { fill: "#EEF2FF", stroke: "#4F46E5" },
  { fill: "#DBEAFE", stroke: "#2563EB" },
  { fill: "#DCFCE7", stroke: "#059669" },
  { fill: "#FEF3C7", stroke: "#D97706" },
  { fill: "#FCE7F3", stroke: "#DB2777" },
  { fill: "#F3E8FF", stroke: "#7C3AED" },
  { fill: "#CCFBF1", stroke: "#0D9488" },
];

function colorizeFlowchartNodesIfMonochrome(svg: string, code: string): string {
  if (typeof DOMParser === "undefined" || typeof XMLSerializer === "undefined") {
    return svg;
  }
  const stripped = code.replace(/^\s*%%\{[\s\S]*?\}%%\s*/i, "").trim();
  const isFlow = /^(flowchart|graph)\b/i.test(stripped);
  if (!isFlow || /\bclassDef\b/i.test(stripped) || /^\s*style\s+/im.test(stripped)) {
    return svg;
  }

  try {
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const svgEl = doc.documentElement;
    if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") return svg;

    const nodes = Array.from(svgEl.querySelectorAll("g.node"));
    if (nodes.length <= 1) return svg;

    nodes.forEach((nodeEl, idx) => {
      const palette = ILLUSTRATION_NODE_COLORS[idx % ILLUSTRATION_NODE_COLORS.length];
      const shapes = nodeEl.querySelectorAll(
        "rect, circle, ellipse, polygon, path.basic, path.label-container"
      );
      shapes.forEach((shape) => {
        const el = shape as SVGElement;
        el.style.fill = palette.fill;
        el.style.stroke = palette.stroke;
        if (!el.style.strokeWidth) {
          el.style.strokeWidth = "1.75px";
        }
      });
    });

    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return svg;
  }
}

function enqueueMermaidRender(
  renderId: string,
  code: string
): Promise<{ svg: string }> {
  const run = renderQueue.then(async () => {
    ensureMermaidInitialized();
    const res = await mermaid.render(renderId, code);
    return { svg: colorizeFlowchartNodesIfMonochrome(res.svg, code) };
  });
  renderQueue = run.catch(() => undefined);
  return run;
}

export interface DiagramBlockProps {
  title?: string;
  mermaidCode: string;
  notebookId?: string;
  compact?: boolean;
  editable?: boolean;
  isStreaming?: boolean;
  onUpdate?: (
    next: { title?: string; mermaidCode: string },
    options?: { recordHistory?: boolean }
  ) => void;
  className?: string;
}

export function DiagramBlock({
  title,
  mermaidCode,
  notebookId,
  compact = false,
  editable = false,
  isStreaming = false,
  onUpdate,
  className,
}: DiagramBlockProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const renderCounterRef = useRef(0);

  const [override, setOverride] = useState<{
    source: string;
    code: string;
  } | null>(null);
  const effectiveCode =
    override && override.source === mermaidCode ? override.code : mermaidCode;
  const normalizedCode = normalizeMermaidCode(effectiveCode);

  const [renderResult, setRenderResult] = useState<{
    code: string;
    svg: string;
    error: string | null;
  }>({ code: "", svg: "", error: null });

  const [showCode, setShowCode] = useState<boolean>(false);
  const [draftCode, setDraftCode] = useState<string>(normalizedCode);
  const [draftTitle, setDraftTitle] = useState<string>(title ?? "");
  const [isFixing, setIsFixing] = useState<boolean>(false);
  const [fixError, setFixError] = useState<string | null>(null);

  useEffect(() => {
    if (!normalizedCode) return;

    let cancelled = false;
    const renderId = `mmd_${reactId}_${++renderCounterRef.current}`;

    enqueueMermaidRender(renderId, normalizedCode)
      .then(({ svg }) => {
        if (cancelled) return;
        setRenderResult({ code: normalizedCode, svg, error: null });
        setFixError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (typeof document !== "undefined") {
          document.getElementById(`d${renderId}`)?.remove();
          document.getElementById(renderId)?.remove();
        }
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === "string"
              ? err
              : "Invalid Mermaid diagram syntax.";
        setRenderResult({ code: normalizedCode, svg: "", error: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [normalizedCode, reactId]);

  const svgHtml =
    normalizedCode && renderResult.code === normalizedCode
      ? renderResult.svg
      : renderResult.svg && !normalizedCode
        ? ""
        : renderResult.error
          ? ""
          : renderResult.svg;
  const renderError = !normalizedCode
    ? isStreaming
      ? null
      : "Diagram syntax is empty."
    : renderResult.code === normalizedCode
      ? renderResult.error
      : null;
  const isRendering =
    Boolean(normalizedCode) && renderResult.code !== normalizedCode;

  const openCodeEditor = useCallback(() => {
    setDraftCode(normalizedCode);
    setDraftTitle(title ?? "");
    setShowCode(true);
  }, [normalizedCode, title]);

  const toggleCodeEditor = useCallback(() => {
    if (showCode) {
      setShowCode(false);
    } else {
      openCodeEditor();
    }
  }, [openCodeEditor, showCode]);

  const handleApplyCodeChanges = useCallback(
    (commitHistory = true) => {
      const cleaned = normalizeMermaidCode(draftCode);
      if (!onUpdate) {
        setOverride({ source: mermaidCode, code: cleaned });
        return;
      }
      onUpdate(
        {
          title: draftTitle.trim() || undefined,
          mermaidCode: cleaned,
        },
        { recordHistory: commitHistory }
      );
    },
    [draftCode, draftTitle, mermaidCode, onUpdate]
  );

  const handleAutoFixSyntax = useCallback(async () => {
    if (isFixing || !normalizedCode) return;
    setIsFixing(true);
    setFixError(null);

    try {
      const fixed = await repairMermaidSyntaxViaApi({
        notebookId,
        title: (showCode ? draftTitle : title) || undefined,
        mermaidCode: normalizedCode,
        errorMessage: renderError || "Syntax error in Mermaid diagram",
      });
      setOverride({ source: mermaidCode, code: fixed });
      setDraftCode(fixed);
      if (onUpdate) {
        onUpdate(
          {
            title: ((showCode ? draftTitle : title) || "").trim() || undefined,
            mermaidCode: fixed,
          },
          { recordHistory: true }
        );
      }
    } catch (err) {
      setFixError(
        err instanceof Error ? err.message : "Failed to auto-fix syntax."
      );
    } finally {
      setIsFixing(false);
    }
  }, [
    draftTitle,
    isFixing,
    mermaidCode,
    normalizedCode,
    notebookId,
    onUpdate,
    renderError,
    showCode,
    title,
  ]);

  return (
    <div
      className={cn(
        "group/diagram relative box-border flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-2xs dark:border-zinc-700 dark:bg-zinc-900",
        className
      )}
    >
      {/* Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB]/80 bg-[#F9FAFB] px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <HugeiconsIcon
            icon={FlowConnectionIcon}
            size={compact ? 12 : 14}
            strokeWidth={1.9}
            className="shrink-0 text-[#374151] dark:text-zinc-300"
          />
          {editable && showCode && onUpdate ? (
            <input
              type="text"
              data-no-drag="true"
              value={draftTitle}
              placeholder="Diagram title"
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={() => handleApplyCodeChanges(true)}
              className="min-w-0 flex-1 rounded border border-[#D1D5DB] bg-white px-1.5 py-0.5 text-[12px] font-semibold text-[#111827] outline-none focus:border-[#4F46E5] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          ) : (
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  "truncate font-semibold text-[#111827] dark:text-zinc-100",
                  compact ? "text-[11.5px]" : "text-[12.5px]"
                )}
              >
                {title?.trim() || "Visual Illustration"}
              </span>
              {normalizedCode && (
                <span className="shrink-0 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {getDiagramKindBadge(normalizedCode)}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          data-no-drag="true"
          onClick={toggleCodeEditor}
          className={cn(
            "inline-flex h-6 shrink-0 items-center gap-1 rounded-md border px-2 text-[10.5px] font-medium transition-opacity",
            showCode
              ? "border-[#4F46E5]/40 bg-[#EEF2FF] text-[#4F46E5] opacity-100 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300"
              : "border-[#E5E7EB] bg-white text-[#374151] opacity-0 group-hover/diagram:opacity-100 group-focus-within/diagram:opacity-100 hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:opacity-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700",
            renderError && "opacity-100"
          )}
        >
          <HugeiconsIcon icon={CodeIcon} size={11} strokeWidth={2} />
          <span>{showCode ? "View Diagram" : "View / Edit Mermaid Code"}</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {showCode ? (
          <div
            data-no-drag="true"
            className="flex min-h-0 flex-1 flex-col gap-2 bg-[#F9FAFB] p-2.5 dark:bg-zinc-950"
          >
            <textarea
              data-no-drag="true"
              value={draftCode}
              readOnly={!editable}
              spellCheck={false}
              onChange={(e) => {
                const val = e.target.value;
                setDraftCode(val);
                if (onUpdate) {
                  onUpdate(
                    {
                      title: draftTitle.trim() || undefined,
                      mermaidCode: normalizeMermaidCode(val),
                    },
                    { recordHistory: false }
                  );
                }
              }}
              className={cn(
                "min-h-0 w-full flex-1 resize-none rounded-lg border border-[#E5E7EB] bg-white p-2.5 font-mono text-[11.5px] leading-relaxed text-[#111827] outline-none focus:border-[#4F46E5] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100",
                compact ? "min-h-[120px]" : "min-h-[160px]"
              )}
            />
            {editable && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleAutoFixSyntax()}
                  disabled={isFixing}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 text-[10.5px] font-medium text-[#374151] hover:bg-[#F3F4F6] disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  {isFixing ? (
                    <Spinner className="size-3 text-[#D98252]" />
                  ) : (
                    <HugeiconsIcon icon={SparklesIcon} size={11} strokeWidth={2} />
                  )}
                  <span>{isFixing ? "Fixing..." : "Auto-fix syntax"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleApplyCodeChanges(true);
                    setShowCode(false);
                  }}
                  className="inline-flex h-6 items-center gap-1 rounded-md bg-[#111827] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#1F2937] dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <HugeiconsIcon icon={Tick02Icon} size={11} strokeWidth={2.2} />
                  <span>Apply & Render</span>
                </button>
              </div>
            )}
          </div>
        ) : renderError && !isStreaming ? (
          <div
            data-no-drag="true"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2.5 overflow-y-auto p-4 text-center"
          >
            <div className="flex size-8 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
              <HugeiconsIcon icon={AlertCircleIcon} size={18} strokeWidth={2} />
            </div>
            <div className="max-w-full space-y-1">
              <p className="text-[12px] font-semibold text-[#111827] dark:text-zinc-100">
                Could not render Mermaid diagram
              </p>
              <p className="line-clamp-3 break-words font-mono text-[10.5px] text-[#6B7280] dark:text-zinc-400">
                {renderError}
              </p>
              {fixError && (
                <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fixError}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={isFixing}
                onClick={() => void handleAutoFixSyntax()}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#111827] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1F2937] disabled:opacity-55 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {isFixing ? (
                  <Spinner className="size-3 text-white dark:text-zinc-900" />
                ) : (
                  <HugeiconsIcon icon={RefreshIcon} size={12} strokeWidth={2} />
                )}
                <span>
                  {isFixing ? "Repairing syntax..." : "Retry / Auto-fix syntax"}
                </span>
              </button>
              <button
                type="button"
                onClick={openCodeEditor}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium text-[#374151] hover:bg-[#F3F4F6] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <HugeiconsIcon icon={CodeIcon} size={12} strokeWidth={2} />
                <span>Edit code</span>
              </button>
            </div>
          </div>
        ) : (isStreaming && !svgHtml) || (isRendering && !svgHtml) ? (
          <div className="flex min-h-[110px] flex-1 items-center justify-center gap-2 p-4 text-[12px] text-[#6B7280] dark:text-zinc-400">
            <Spinner className="size-3.5 text-[#D98252]" />
            <span>
              {isStreaming ? "Generating diagram..." : "Rendering diagram..."}
            </span>
          </div>
        ) : (
          <div
            className={cn(
              "flex min-h-0 w-full flex-1 items-center justify-center overflow-auto bg-transparent",
              compact ? "max-h-[240px] p-2.5" : "p-3"
            )}
          >
            <div
              className="flex h-full w-full items-center justify-center [&>svg]:mx-auto [&>svg]:block [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:bg-transparent"
              dangerouslySetInnerHTML={{ __html: svgHtml }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
