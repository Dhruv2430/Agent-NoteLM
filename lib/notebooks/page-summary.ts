import { findPageTemplate } from "@/lib/notebooks/catalog";
import { getTemplateLayoutSpec } from "@/lib/notebooks/template-layout";
import type {
  CanvasElement,
  CodeElementContent,
  DiagramElementContent,
  EquationElementContent,
  FileElementContent,
  ImageElementContent,
  LinkElementContent,
  ListElementContent,
  ShapeElementContent,
  StickyNoteElementContent,
  TableElementContent,
  TextElementContent,
  WorkspacePage,
} from "@/lib/notebooks/workspace-types";

export interface AttachedDocumentContext {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  totalPages: number;
  pages: Array<{ pageNumber: number; text: string }>;
  text: string;
}

export interface PageContextSummary {
  pageId: string;
  pageNumber: number;
  totalPages: number;
  templateName: string;
  elementCount: number;
  shortSummary: string;
  detailedContext: string;
  hasCode: boolean;
  hasEquations: boolean;
  hasTables: boolean;
  hasLists: boolean;
  hasText: boolean;
  hasDrawings: boolean;
}

export interface SuggestionChip {
  id: string;
  label: string;
  prompt: string;
  preferWriteMode?: boolean;
}

function truncate(value: string, maxLen: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

export function describeElement(el: CanvasElement): string {
  const box = `[id=${el.id}, type=${el.type}, x=${Math.round(el.x)}, y=${Math.round(el.y)}, w=${Math.round(el.width)}, h=${Math.round(el.height)}]`;
  const c = el.content ?? {};

  switch (el.type) {
    case "text": {
      const text = (c as Partial<TextElementContent>).text ?? "";
      return `${box} Text: "${truncate(text, 500)}"`;
    }
    case "sticky-note": {
      const text = (c as Partial<StickyNoteElementContent>).text ?? "";
      const color = (el.style as { color?: string })?.color ?? "yellow";
      return `${box} StickyNote(${color}): "${truncate(text, 400)}"`;
    }
    case "list": {
      const list = c as Partial<ListElementContent>;
      const items = Array.isArray(list.items)
        ? list.items
            .map((it) =>
              list.listType === "checklist"
                ? `[${it.checked ? "x" : " "}] ${it.text}`
                : it.text
            )
            .join("; ")
        : "";
      return `${box} List(${list.listType ?? "bullet"}): ${truncate(items, 500)}`;
    }
    case "table": {
      const rows = (c as Partial<TableElementContent>).rows ?? [];
      const formatted = rows
        .slice(0, 12)
        .map((r) => r.join(" | "))
        .join(" // ");
      return `${box} Table(${rows.length} rows): ${truncate(formatted, 600)}`;
    }
    case "code": {
      const code = c as Partial<CodeElementContent>;
      return `${box} Code(${code.language ?? "text"}):\n\`\`\`${code.language ?? ""}\n${(code.code ?? "").slice(0, 1200)}\n\`\`\``;
    }
    case "equation": {
      const eq = c as Partial<EquationElementContent>;
      return `${box} Equation(LaTeX): ${eq.latex ?? ""}`;
    }
    case "diagram": {
      const d = c as Partial<DiagramElementContent>;
      return `${box} Diagram(${d.title || "Untitled"}): ${truncate(d.mermaidCode ?? "", 400)}`;
    }
    case "shape": {
      const sh = c as Partial<ShapeElementContent>;
      return `${box} Shape(${sh.shapeType ?? "rectangle"})`;
    }
    case "stroke": {
      return `${box} FreehandStroke`;
    }
    case "image": {
      const img = c as Partial<ImageElementContent>;
      return `${box} Image: ${img.fileName ?? "image"}`;
    }
    case "file": {
      const f = c as Partial<FileElementContent>;
      return `${box} AttachedFile: ${f.fileName ?? "file"} (${f.mimeType ?? ""})`;
    }
    case "link": {
      const l = c as Partial<LinkElementContent>;
      return `${box} Link: ${l.title ?? l.domain ?? l.url} (${l.url ?? ""})`;
    }
    default:
      return box;
  }
}

export function buildPageSummary(
  page: WorkspacePage | undefined,
  allPages: WorkspacePage[]
): PageContextSummary {
  if (!page) {
    return {
      pageId: "",
      pageNumber: 1,
      totalPages: allPages.length || 1,
      templateName: "Blank",
      elementCount: 0,
      shortSummary: "Empty notebook page",
      detailedContext: "No active page is loaded.",
      hasCode: false,
      hasEquations: false,
      hasTables: false,
      hasLists: false,
      hasText: false,
      hasDrawings: false,
    };
  }

  const pageNumber = page.pageIndex + 1;
  const tpl = findPageTemplate(page.template);
  const elements = page.elements ?? [];

  const counts = new Map<string, number>();
  let hasCode = false;
  let hasEquations = false;
  let hasTables = false;
  let hasLists = false;
  let hasText = false;
  let hasDrawings = false;

  for (const el of elements) {
    counts.set(el.type, (counts.get(el.type) ?? 0) + 1);
    if (el.type === "code") hasCode = true;
    if (el.type === "equation") hasEquations = true;
    if (el.type === "table") hasTables = true;
    if (el.type === "list") hasLists = true;
    if (el.type === "text" || el.type === "sticky-note") hasText = true;
    if (el.type === "shape" || el.type === "stroke" || el.type === "diagram") hasDrawings = true;
  }

  const typeLabels: Record<string, string> = {
    text: "text",
    "sticky-note": "sticky",
    code: "code",
    equation: "equation",
    table: "table",
    list: "list",
    shape: "shape",
    stroke: "drawing",
    diagram: "diagram",
    image: "image",
    file: "file",
    link: "link",
  };

  const countParts = Array.from(counts.entries()).map(([type, count]) => {
    const label = typeLabels[type] ?? type;
    return `${count} ${label}${count > 1 ? "s" : ""}`;
  });

  const shortSummary =
    elements.length === 0
      ? `Page ${pageNumber} (${tpl.name}) · Blank canvas`
      : `Page ${pageNumber} (${tpl.name}) · ${elements.length} element${elements.length === 1 ? "" : "s"}: ${countParts.join(", ")}`;

  const dims = page.dimensions ?? { format: "a4", width: 794, height: 1123 };
  const layoutSpec = getTemplateLayoutSpec(page.template, dims.width, dims.height);
  const elementLines =
    elements.length === 0
      ? ["(This page currently has no elements.)"]
      : elements.map((el) => `- ${describeElement(el)}`);

  const detailedContext = [
    `Active Page: Page ${pageNumber} of ${allPages.length} (id=${page.id}, template=${page.template}, size=${dims.width}x${dims.height}px)`,
    `Template Format Guide: ${layoutSpec.aiFormatPrompt}`,
    `Elements (${elements.length}):`,
    ...elementLines,
  ].join("\n");

  return {
    pageId: page.id,
    pageNumber,
    totalPages: allPages.length,
    templateName: tpl.name,
    elementCount: elements.length,
    shortSummary,
    detailedContext,
    hasCode,
    hasEquations,
    hasTables,
    hasLists,
    hasText,
    hasDrawings,
  };
}

export function buildAllPagesSnapshot(pages: WorkspacePage[]) {
  return pages.map((p) => ({
    id: p.id,
    pageNumber: p.pageIndex + 1,
    template: p.template,
    dimensions: p.dimensions,
    elementCount: p.elements.length,
    summary: p.elements.map((el) => describeElement(el)).join("\n"),
  }));
}

export function buildContextualSuggestions(
  summary: PageContextSummary,
  attachments: AttachedDocumentContext[]
): SuggestionChip[] {
  if (attachments.length > 0) {
    const firstDoc = attachments[0];
    return [
      {
        id: "doc-summarize",
        label: "Summarize PDF/Doc",
        prompt: `Summarize "${firstDoc.fileName}" into concise key points and takeaways.`,
      },
      {
        id: "doc-notes",
        label: "Make study notes",
        prompt: `Read "${firstDoc.fileName}" and create structured study notes on the page (headings, bullet lists, and a recap sticky).`,
        preferWriteMode: true,
      },
      {
        id: "doc-table",
        label: "Extract key table",
        prompt: `Extract the main concepts or facts from "${firstDoc.fileName}" into a clean comparison table.`,
        preferWriteMode: true,
      },
      {
        id: "doc-qa",
        label: "Quiz from document",
        prompt: `Create 5 review questions and answers from "${firstDoc.fileName}".`,
      },
    ];
  }

  if (summary.hasCode) {
    return [
      {
        id: "explain-code",
        label: "Explain code",
        prompt: "Explain how the code on this page works, step by step.",
      },
      {
        id: "code-notes",
        label: "Make notes",
        prompt:
          "Create concise study notes and a sticky-note summary explaining the code on this page.",
        preferWriteMode: true,
      },
      {
        id: "draw-diagram",
        label: "Draw diagram",
        prompt:
          "Create a colorful visual explanation illustration (such as a sequenceDiagram with notes, mindmap, or color-styled architecture diagram with classDef fills — not just a plain flowchart) plus a helpful takeaway sticky note explaining how the code works.",
        preferWriteMode: true,
      },
      {
        id: "summarize",
        label: "Summarize",
        prompt: "Summarize everything on the current page clearly.",
      },
    ];
  }

  if (summary.hasEquations) {
    return [
      {
        id: "explain-math",
        label: "Explain equations",
        prompt:
          "Explain the equations on this page intuitively, including what each variable means.",
      },
      {
        id: "make-notes",
        label: "Make notes",
        prompt:
          "Turn the concepts and equations on this page into organized study notes and a recap sticky.",
        preferWriteMode: true,
      },
      {
        id: "summarize",
        label: "Summarize",
        prompt: "Summarize the key ideas on this page.",
      },
      {
        id: "practice-table",
        label: "Formula table",
        prompt:
          "Create a summary table of variables, units, and formulas from this page.",
        preferWriteMode: true,
      },
    ];
  }

  if (summary.elementCount > 0) {
    return [
      {
        id: "summarize",
        label: "Summarize",
        prompt: "Summarize the content on this page into clear key takeaways.",
      },
      {
        id: "make-notes",
        label: "Sketchnotes",
        prompt:
          "Use the Visual Sketchnote Illustrator skill to turn the page into illustrated handwritten notes with a title banner, colorful diagram/mindmap, and a takeaway sticky note.",
        preferWriteMode: true,
      },
      {
        id: "draw-diagram",
        label: "Draw diagram",
        prompt:
          "Use the Multi-Style Diagram Architect skill to draw a colorful visual explanation diagram (mindmap, sequenceDiagram, timeline, stateDiagram-v2, or color-styled architecture diagram — not just a plain flowchart) with a sticky takeaway callout.",
        preferWriteMode: true,
      },
      {
        id: "action-items",
        label: "Checklist",
        prompt: "Create an actionable checklist based on this page's notes.",
        preferWriteMode: true,
      },
    ];
  }

  return [
    {
      id: "make-notes",
      label: "Sketchnotes",
      prompt:
        "Use the Visual Sketchnote Illustrator skill to build a structured handwritten study notes page with bold section titles, bullet lists, colored callouts, and a sticky summary note.",
      preferWriteMode: true,
    },
    {
      id: "draw-diagram",
      label: "Draw diagram",
      prompt:
        "Use the Multi-Style Diagram Architect skill to draw a colorful visual explanation illustration (mindmap, sequenceDiagram, timeline, or color-styled multi-stage diagram with classDef fills — not just a plain flowchart) alongside a handwritten takeaway note.",
      preferWriteMode: true,
    },
    {
      id: "explain-code",
      label: "Code example",
      prompt:
        "Add a clean TypeScript example with an explanation note beside it.",
      preferWriteMode: true,
    },
    {
      id: "summarize",
      label: "Brainstorm ideas",
      prompt: "Help me brainstorm and outline ideas for this notebook page.",
    },
  ];
}
