import { resolvePageTemplateId } from "@/lib/notebooks/catalog";
import type { AgentWriteToolCall } from "@/lib/notebooks/elements";
import type {
  CanvasElement,
  LinkElementContent,
  ListItemData,
  ListKind,
  PagePaperFormat,
  ShapeKind,
  StickyColorId,
  TextElementStyle,
  WorkspacePage,
  WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";

export function generateElementId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `el-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getNextZIndex(elements: CanvasElement[]): number {
  if (elements.length === 0) return 1;
  return Math.max(...elements.map((el) => el.zIndex || 1)) + 1;
}

export function clampCoordinate(
  x: number,
  y: number,
  width: number,
  height: number,
  pageWidth: number,
  pageHeight: number
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(x, Math.max(0, pageWidth - Math.min(width, pageWidth)))),
    y: Math.max(0, Math.min(y, Math.max(0, pageHeight - Math.min(height, pageHeight)))),
  };
}

export function createTextElement(params: {
  pageId: string;
  x: number;
  y: number;
  zIndex: number;
  pageWidth: number;
  pageHeight: number;
  width?: number;
  height?: number;
  text?: string;
  fontSize?: number;
  fontWeight?: TextElementStyle["fontWeight"];
  color?: string;
}): CanvasElement {
  const width = params.width ?? 260;
  const height = params.height ?? 44;
  const pos = clampCoordinate(
    params.x,
    params.y,
    width,
    height,
    params.pageWidth,
    params.pageHeight
  );
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "text",
    x: pos.x,
    y: pos.y,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {
      fontSize: params.fontSize ?? 15,
      fontWeight: params.fontWeight ?? "normal",
      ...(params.color ? { color: params.color } : {}),
    },
    content: { text: params.text ?? "" },
  };
}

export function createStickyNoteElement(params: {
  pageId: string;
  x: number;
  y: number;
  zIndex: number;
  pageWidth: number;
  pageHeight: number;
  color?: StickyColorId;
  width?: number;
  height?: number;
  text?: string;
}): CanvasElement {
  const width = params.width ?? 220;
  const height = params.height ?? 180;
  const pos = clampCoordinate(
    params.x,
    params.y,
    width,
    height,
    params.pageWidth,
    params.pageHeight
  );
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "sticky-note",
    x: pos.x,
    y: pos.y,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: { color: params.color ?? "yellow" },
    content: { text: params.text ?? "" },
  };
}

export function createShapeElement(params: {
  pageId: string;
  shapeType: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  startRel?: { x: number; y: number };
  endRel?: { x: number; y: number };
}): CanvasElement {
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "shape",
    x: params.x,
    y: params.y,
    width: Math.max(16, params.width),
    height: Math.max(16, params.height),
    zIndex: params.zIndex,
    rotation: 0,
    style: {
      strokeColor: params.strokeColor,
      fillColor: params.fillColor,
      strokeWidth: params.strokeWidth,
    },
    content: {
      shapeType: params.shapeType,
      startRel: params.startRel ?? { x: 0, y: 0.5 },
      endRel: params.endRel ?? { x: 1, y: 0.5 },
    },
  };
}

export function createTableElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rows?: string[][];
}): CanvasElement {
  const rows =
    params.rows && params.rows.length > 0
      ? params.rows
      : [
          ["Topic", "Notes", "Status"],
          ["", "", ""],
          ["", "", ""],
        ];
  const colCount = Math.max(1, rows[0]?.length ?? 3);
  const width =
    params.width ?? Math.min(params.pageWidth - 80, Math.max(320, colCount * 150));
  const height = params.height ?? Math.min(520, Math.max(120, rows.length * 42 + 24));
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "table",
    x: params.x ?? Math.round((params.pageWidth - width) / 2),
    y: params.y ?? 120,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: { headerRow: true },
    content: {
      rows,
    },
  };
}

export function createCodeElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  code?: string;
  language?: string;
}): CanvasElement {
  const code =
    params.code ??
    `function summarizeNotes(items: string[]) {\n  return items.filter(Boolean).length;\n}`;
  const lineCount = Math.max(3, code.split("\n").length);
  const width = params.width ?? Math.min(params.pageWidth - 80, 520);
  const height = params.height ?? Math.min(540, Math.max(120, lineCount * 21 + 60));
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "code",
    x: params.x ?? Math.round((params.pageWidth - width) / 2),
    y: params.y ?? 140,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: {
      language: params.language ?? "typescript",
      code,
    },
  };
}

export function createEquationElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  latex?: string;
}): CanvasElement {
  const latex =
    params.latex ?? String.raw`E = mc^2 \quad\text{and}\quad \int_{a}^{b} f(x)\,dx`;
  const width = params.width ?? Math.min(params.pageWidth - 80, 420);
  const height = params.height ?? 96;
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "equation",
    x: params.x ?? Math.round((params.pageWidth - width) / 2),
    y: params.y ?? 160,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: { fontSize: 18 },
    content: {
      latex,
    },
  };
}

export function createListElement(params: {
  pageId: string;
  listType: ListKind;
  zIndex: number;
  pageWidth: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  items?: ListItemData[];
}): CanvasElement {
  const items: ListItemData[] =
    params.items && params.items.length > 0
      ? params.items
      : [
          { id: generateElementId(), text: "First item", checked: false },
          { id: generateElementId(), text: "Second item", checked: false },
        ];
  const width = params.width ?? Math.min(params.pageWidth - 80, 460);
  const height = params.height ?? Math.min(540, Math.max(108, items.length * 32 + 52));
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "list",
    x: params.x ?? Math.round((params.pageWidth - width) / 2),
    y: params.y ?? 160,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: {
      listType: params.listType,
      items,
    },
  };
}

export function createLinkElement(params: {
  pageId: string;
  metadata: LinkElementContent;
  zIndex: number;
  pageWidth: number;
}): CanvasElement {
  if (params.metadata.linkKind === "image") {
    const width = 380;
    const height = 240;
    return {
      id: generateElementId(),
      pageId: params.pageId,
      type: "image",
      x: Math.round((params.pageWidth - width) / 2),
      y: 140,
      width,
      height,
      zIndex: params.zIndex,
      rotation: 0,
      style: {},
      content: {
        url: params.metadata.image || params.metadata.url,
        fileName: params.metadata.title || "Linked image",
        naturalWidth: 380,
        naturalHeight: 240,
      },
    };
  }

  const isVideo = params.metadata.linkKind === "video";
  const width = isVideo ? 420 : 380;
  const height = isVideo ? 276 : 136;

  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "link",
    x: Math.round((params.pageWidth - width) / 2),
    y: 140,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: { ...params.metadata },
  };
}

/* ==================== FREE-SPACE NON-OVERLAPPING PLACEMENT ==================== */

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PAGE_MARGIN_X = 44;
const PAGE_MARGIN_TOP = 48;
const PAGE_MARGIN_BOTTOM = 36;
const ELEMENT_GAP = 16;

export function doRectsOverlap(a: BoxRect, b: BoxRect, gap = ELEMENT_GAP): boolean {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  );
}

function fitsOnPage(
  rect: BoxRect,
  occupied: BoxRect[],
  pageWidth: number,
  pageHeight: number,
  gap = ELEMENT_GAP
): boolean {
  if (rect.x < 16 || rect.y < 16) return false;
  if (rect.x + rect.width > pageWidth - 16) return false;
  if (rect.y + rect.height > pageHeight - 16) return false;
  return !occupied.some((existing) => doRectsOverlap(rect, existing, gap));
}

export function findFreePosition(params: {
  occupied: BoxRect[];
  width: number;
  height: number;
  pageWidth: number;
  pageHeight: number;
  preferredX?: number;
  preferredY?: number;
}): { x: number; y: number } | null {
  const { occupied, pageWidth, pageHeight } = params;
  const width = Math.min(params.width, Math.max(80, pageWidth - PAGE_MARGIN_X * 2));
  const height = Math.min(params.height, Math.max(36, pageHeight - PAGE_MARGIN_TOP - PAGE_MARGIN_BOTTOM));

  // 1. Try preferred coordinates if provided and non-overlapping
  if (typeof params.preferredX === "number" && typeof params.preferredY === "number") {
    const clamped = clampCoordinate(
      params.preferredX,
      params.preferredY,
      width,
      height,
      pageWidth,
      pageHeight
    );
    const candidate = { x: clamped.x, y: clamped.y, width, height };
    if (fitsOnPage(candidate, occupied, pageWidth, pageHeight)) {
      return { x: candidate.x, y: candidate.y };
    }
  }

  // 2. Collect sorted candidate X positions (left margin, centered, right of existing boxes)
  const xSet = new Set<number>([
    PAGE_MARGIN_X,
    Math.max(PAGE_MARGIN_X, Math.round((pageWidth - width) / 2)),
  ]);
  for (const box of occupied) {
    const rightSlot = Math.round(box.x + box.width + ELEMENT_GAP);
    if (rightSlot + width <= pageWidth - 20) {
      xSet.add(rightSlot);
    }
  }
  const xCandidates = Array.from(xSet).sort((a, b) => a - b);

  // 3. Collect sorted candidate Y positions (top margin + immediately below each occupied rect)
  const ySet = new Set<number>([PAGE_MARGIN_TOP]);
  for (const box of occupied) {
    const belowSlot = Math.round(box.y + box.height + ELEMENT_GAP);
    if (belowSlot + height <= pageHeight - PAGE_MARGIN_BOTTOM) {
      ySet.add(belowSlot);
    }
    const alignedTop = Math.round(box.y);
    if (alignedTop >= PAGE_MARGIN_TOP && alignedTop + height <= pageHeight - PAGE_MARGIN_BOTTOM) {
      ySet.add(alignedTop);
    }
  }
  // Also add fine grid steps to catch open gaps
  for (let y = PAGE_MARGIN_TOP; y + height <= pageHeight - PAGE_MARGIN_BOTTOM; y += 28) {
    ySet.add(y);
  }
  const yCandidates = Array.from(ySet).sort((a, b) => a - b);

  for (const y of yCandidates) {
    for (const x of xCandidates) {
      const candidate = { x, y, width, height };
      if (fitsOnPage(candidate, occupied, pageWidth, pageHeight)) {
        return { x, y };
      }
    }
  }

  return null;
}

export function estimateTextElementHeight(
  text: string,
  width: number,
  fontSize = 15
): number {
  const charsPerLine = Math.max(18, Math.floor((width - 16) / (fontSize * 0.56)));
  const rawLines = text.split("\n");
  let visualLines = 0;
  for (const line of rawLines) {
    visualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
  }
  return Math.min(640, Math.max(42, Math.round(visualLines * fontSize * 1.55 + 18)));
}

/* ==================== MARKDOWN TO CANVAS ELEMENTS ==================== */

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .trim();
}

function parseTableSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = trimmed
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => stripInlineMarkdown(c.trim()));
}

export function markdownToCanvasElements(params: {
  markdown: string;
  pageId: string;
  pageWidth: number;
  pageHeight: number;
  startZIndex: number;
}): CanvasElement[] {
  const lines = params.markdown.replace(/\r\n/g, "\n").split("\n");
  const contentWidth = Math.min(580, Math.max(320, params.pageWidth - PAGE_MARGIN_X * 2));
  const elements: CanvasElement[] = [];
  let z = params.startZIndex;
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Fenced code block
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_+-]*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "typescript";
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) {
        i += 1;
      }
      elements.push(
        createCodeElement({
          pageId: params.pageId,
          zIndex: z++,
          pageWidth: params.pageWidth,
          width: Math.min(contentWidth, 540),
          language: lang.toLowerCase(),
          code: codeLines.join("\n"),
        })
      );
      continue;
    }

    // 2. Display math block ($$...$$ or \[...\])
    if (trimmed.startsWith("$$") || trimmed.startsWith("\\[")) {
      const isBracket = trimmed.startsWith("\\[");
      const endDelim = isBracket ? "\\]" : "$$";
      const singleLine =
        trimmed.length > 4 && trimmed.endsWith(endDelim) && trimmed.indexOf(endDelim, 2) === trimmed.length - endDelim.length;

      let latex = "";
      if (singleLine) {
        latex = trimmed.slice(2, -2).trim();
        i += 1;
      } else {
        const mathLines: string[] = [trimmed.slice(2)];
        i += 1;
        while (i < lines.length && !lines[i].trim().includes(endDelim)) {
          mathLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) {
          mathLines.push(lines[i].trim().replace(endDelim, ""));
          i += 1;
        }
        latex = mathLines.join("\n").trim();
      }
      if (latex) {
        elements.push(
          createEquationElement({
            pageId: params.pageId,
            zIndex: z++,
            pageWidth: params.pageWidth,
            width: Math.min(contentWidth, 460),
            latex,
          })
        );
      }
      continue;
    }

    // 3. Markdown Table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      parseTableSeparatorRow(lines[i + 1])
    ) {
      const header = parseTableRow(lines[i]);
      const rows: string[][] = [header];
      i += 2; // skip header + separator
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        const row = parseTableRow(lines[i]);
        while (row.length < header.length) row.push("");
        rows.push(row.slice(0, header.length));
        i += 1;
      }
      elements.push(
        createTableElement({
          pageId: params.pageId,
          zIndex: z++,
          pageWidth: params.pageWidth,
          width: Math.min(contentWidth, Math.max(360, header.length * 145)),
          rows,
        })
      );
      continue;
    }

    // 4. Lists (checklist, bullet, numbered)
    const checklistMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
    const bulletMatch = trimmed.match(/^[-*+]\s+(.*)$/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (checklistMatch || bulletMatch || numberedMatch) {
      const listType: ListKind = checklistMatch
        ? "checklist"
        : numberedMatch
          ? "numbered"
          : "bullet";
      const items: ListItemData[] = [];

      while (i < lines.length) {
        const cur = lines[i].trim();
        const cMatch = cur.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
        const bMatch = cur.match(/^[-*+]\s+(.*)$/);
        const nMatch = cur.match(/^\d+[.)]\s+(.*)$/);

        if (listType === "checklist" && cMatch) {
          items.push({
            id: generateElementId(),
            text: stripInlineMarkdown(cMatch[2]),
            checked: cMatch[1].toLowerCase() === "x",
          });
        } else if (listType === "bullet" && bMatch && !cMatch) {
          items.push({
            id: generateElementId(),
            text: stripInlineMarkdown(bMatch[1]),
          });
        } else if (listType === "numbered" && nMatch) {
          items.push({
            id: generateElementId(),
            text: stripInlineMarkdown(nMatch[1]),
          });
        } else {
          break;
        }
        i += 1;
      }

      if (items.length > 0) {
        elements.push(
          createListElement({
            pageId: params.pageId,
            listType,
            zIndex: z++,
            pageWidth: params.pageWidth,
            width: Math.min(contentWidth, 500),
            items,
          })
        );
      }
      continue;
    }

    // 5. Headings (# / ## / ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = stripInlineMarkdown(headingMatch[2]);
      const fontSize = level === 1 ? 22 : level === 2 ? 18 : 16;
      const fontWeight = level === 1 ? "bold" : "semibold";
      elements.push(
        createTextElement({
          pageId: params.pageId,
          x: PAGE_MARGIN_X,
          y: PAGE_MARGIN_TOP,
          zIndex: z++,
          pageWidth: params.pageWidth,
          pageHeight: params.pageHeight,
          width: contentWidth,
          height: estimateTextElementHeight(headingText, contentWidth, fontSize),
          text: headingText,
          fontSize,
          fontWeight,
        })
      );
      i += 1;
      continue;
    }

    // 6. Paragraph / Blockquote block
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("```") ||
        cur.startsWith("$$") ||
        cur.startsWith("\\[") ||
        /^#{1,3}\s+/.test(cur) ||
        /^[-*+]\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur) ||
        (cur.includes("|") && i + 1 < lines.length && parseTableSeparatorRow(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur.replace(/^>\s?/, ""));
      i += 1;
    }

    const paragraph = stripInlineMarkdown(paraLines.join("\n"));
    if (paragraph) {
      elements.push(
        createTextElement({
          pageId: params.pageId,
          x: PAGE_MARGIN_X,
          y: PAGE_MARGIN_TOP,
          zIndex: z++,
          pageWidth: params.pageWidth,
          pageHeight: params.pageHeight,
          width: contentWidth,
          height: estimateTextElementHeight(paragraph, contentWidth, 15),
          text: paragraph,
          fontSize: 15,
          fontWeight: "normal",
        })
      );
    }
  }

  return elements;
}

/* ==================== PLACEMENT & WRITE TOOL APPLICATION ==================== */

export function placeElementsInFreeSpace(params: {
  pages: WorkspacePage[];
  targetPageId: string;
  newElements: CanvasElement[];
  defaultTemplate: WorkspacePageTemplate;
  paperFormat: PagePaperFormat;
}): {
  nextPages: WorkspacePage[];
  placedIds: string[];
  createdPageIds: string[];
  lastTargetPageId: string;
} {
  const nextPages = structuredClone(params.pages);
  const placedIds: string[] = [];
  const createdPageIds: string[] = [];

  const getPaperDims = (fmt: PagePaperFormat) =>
    fmt === "letter"
      ? { format: "letter" as const, width: 816, height: 1056 }
      : { format: "a4" as const, width: 794, height: 1123 };

  let currentPageIdx = nextPages.findIndex((p) => p.id === params.targetPageId);
  if (currentPageIdx === -1) currentPageIdx = 0;

  for (const rawEl of params.newElements) {
    let page = nextPages[currentPageIdx];
    if (!page) {
      const dims = getPaperDims(params.paperFormat);
      const overflowPage: WorkspacePage = {
        id: generateElementId(),
        pageIndex: nextPages.length,
        template: params.defaultTemplate,
        dimensions: dims,
        hasSampleContent: false,
        elements: [],
      };
      nextPages.push(overflowPage);
      createdPageIds.push(overflowPage.id);
      currentPageIdx = nextPages.length - 1;
      page = overflowPage;
    }

    const pw = page.dimensions?.width || 794;
    const ph = page.dimensions?.height || 1123;
    const occupied: BoxRect[] = page.elements.map((e) => ({
      x: e.x,
      y: e.y,
      width: e.width,
      height: e.height,
    }));

    let pos = findFreePosition({
      occupied,
      width: rawEl.width,
      height: rawEl.height,
      pageWidth: pw,
      pageHeight: ph,
      preferredX: rawEl.x,
      preferredY: rawEl.y,
    });

    // If current page has no free space for this element, spill to a new overflow page
    if (!pos) {
      const dims = getPaperDims(params.paperFormat);
      const overflowPage: WorkspacePage = {
        id: generateElementId(),
        pageIndex: nextPages.length,
        template: page.template || params.defaultTemplate,
        dimensions: dims,
        hasSampleContent: false,
        elements: [],
      };
      nextPages.push(overflowPage);
      createdPageIds.push(overflowPage.id);
      currentPageIdx = nextPages.length - 1;
      page = overflowPage;

      pos = findFreePosition({
        occupied: [],
        width: rawEl.width,
        height: rawEl.height,
        pageWidth: dims.width,
        pageHeight: dims.height,
      }) ?? { x: PAGE_MARGIN_X, y: PAGE_MARGIN_TOP };
    }

    const placed: CanvasElement = {
      ...rawEl,
      pageId: page.id,
      x: pos.x,
      y: pos.y,
      zIndex: getNextZIndex(page.elements),
    };
    page.elements.push(placed);
    placedIds.push(placed.id);
  }

  return {
    nextPages: nextPages.map((p, idx) => ({ ...p, pageIndex: idx })),
    placedIds,
    createdPageIds,
    lastTargetPageId: nextPages[currentPageIdx]?.id ?? params.targetPageId,
  };
}

export function applyAgentWriteToolCalls(params: {
  pages: WorkspacePage[];
  activePageId: string;
  toolCalls: AgentWriteToolCall[];
  defaultTemplate: WorkspacePageTemplate;
  paperFormat: PagePaperFormat;
}): {
  nextPages: WorkspacePage[];
  addedElementIds: string[];
  updatedElementIds: string[];
  createdPageIds: string[];
  nextActivePageId: string;
} {
  let nextPages = structuredClone(params.pages);
  let currentActivePageId = params.activePageId || nextPages[0]?.id || "";
  const addedElementIds: string[] = [];
  const updatedElementIds: string[] = [];
  const createdPageIds: string[] = [];

  const getPaperDims = (fmt: PagePaperFormat) =>
    fmt === "letter"
      ? { format: "letter" as const, width: 816, height: 1056 }
      : { format: "a4" as const, width: 794, height: 1123 };

  // Collect diagram groups so grouped shapes keep relative geometry when moved to free space
  const diagramGroups = new Map<
    string,
    { pageId: string; items: Array<{ el: CanvasElement; relX: number; relY: number }> }
  >();

  const pendingSingleAdds: Array<{ pageId: string; el: CanvasElement }> = [];

  for (const call of params.toolCalls) {
    if (call.name === "create_page") {
      const dims = getPaperDims(params.paperFormat);
      const newPageId = generateElementId();
      const tpl = resolvePageTemplateId(call.input.template || params.defaultTemplate);
      const newPage: WorkspacePage = {
        id: newPageId,
        pageIndex: nextPages.length,
        template: tpl,
        dimensions: dims,
        hasSampleContent: false,
        elements: [],
      };

      if (call.input.afterPageId) {
        const afterIdx = nextPages.findIndex((p) => p.id === call.input.afterPageId);
        if (afterIdx !== -1) {
          nextPages.splice(afterIdx + 1, 0, newPage);
        } else {
          nextPages.push(newPage);
        }
      } else {
        nextPages.push(newPage);
      }
      nextPages = nextPages.map((p, i) => ({ ...p, pageIndex: i }));
      createdPageIds.push(newPageId);
      currentActivePageId = newPageId;

      if (call.input.title?.trim()) {
        const titleText = call.input.title.trim();
        const headingEl = createTextElement({
          pageId: newPageId,
          x: PAGE_MARGIN_X,
          y: PAGE_MARGIN_TOP,
          zIndex: 1,
          pageWidth: dims.width,
          pageHeight: dims.height,
          width: dims.width - PAGE_MARGIN_X * 2,
          height: estimateTextElementHeight(titleText, dims.width - PAGE_MARGIN_X * 2, 22),
          text: titleText,
          fontSize: 22,
          fontWeight: "bold",
        });
        newPage.elements.push(headingEl);
        addedElementIds.push(headingEl.id);
      }
      continue;
    }

    if (call.name === "change_page_template") {
      const targetId = call.input.pageId || currentActivePageId;
      const tpl = resolvePageTemplateId(call.input.template);
      nextPages = nextPages.map((p) =>
        p.id === targetId ? { ...p, template: tpl } : p
      );
      continue;
    }

    if (call.name === "delete_element") {
      nextPages = nextPages.map((p) => ({
        ...p,
        elements: p.elements.filter((el) => el.id !== call.input.elementId),
      }));
      continue;
    }

    if (call.name === "update_element") {
      const inp = call.input;
      nextPages = nextPages.map((p) => {
        const idx = p.elements.findIndex((el) => el.id === inp.elementId);
        if (idx === -1) return p;
        const cur = p.elements[idx];
        const nextStyle = { ...cur.style };
        const nextContent = { ...cur.content };

        if (inp.text !== undefined) nextContent.text = inp.text;
        if (inp.fontSize !== undefined) nextStyle.fontSize = inp.fontSize;
        if (inp.fontWeight !== undefined) nextStyle.fontWeight = inp.fontWeight;
        if (inp.stickyColor !== undefined) nextStyle.color = inp.stickyColor;
        if (inp.listType !== undefined) nextContent.listType = inp.listType;
        if (inp.items !== undefined) {
          nextContent.items = inp.items.map((item) =>
            typeof item === "string"
              ? { id: generateElementId(), text: item, checked: false }
              : {
                  id: item.id || generateElementId(),
                  text: item.text,
                  checked: Boolean(item.checked),
                }
          );
        }
        if (inp.rows !== undefined) nextContent.rows = inp.rows;
        if (inp.code !== undefined) nextContent.code = inp.code;
        if (inp.language !== undefined) nextContent.language = inp.language;
        if (inp.latex !== undefined) nextContent.latex = inp.latex;
        if (inp.strokeColor !== undefined) nextStyle.strokeColor = inp.strokeColor;
        if (inp.fillColor !== undefined) nextStyle.fillColor = inp.fillColor;
        if (inp.strokeWidth !== undefined) nextStyle.strokeWidth = inp.strokeWidth;

        const updated: CanvasElement = {
          ...cur,
          x: inp.x ?? cur.x,
          y: inp.y ?? cur.y,
          width: inp.width ?? cur.width,
          height: inp.height ?? cur.height,
          style: nextStyle,
          content: nextContent,
        };
        const els = [...p.elements];
        els[idx] = updated;
        updatedElementIds.push(updated.id);
        return { ...p, elements: els };
      });
      continue;
    }

    if (call.name === "add_element") {
      const inp = call.input;
      const targetPage =
        nextPages.find((p) => p.id === inp.pageId) ??
        nextPages.find((p) => p.id === currentActivePageId) ??
        nextPages[0];
      if (!targetPage) continue;

      const pw = targetPage.dimensions?.width || 794;
      const ph = targetPage.dimensions?.height || 1123;
      const z = getNextZIndex(targetPage.elements);
      let newEl: CanvasElement | null = null;

      switch (inp.type) {
        case "text": {
          const text = inp.text ?? "";
          const width = inp.width ?? Math.min(520, pw - PAGE_MARGIN_X * 2);
          const fontSize = inp.fontSize ?? 15;
          const height = inp.height ?? estimateTextElementHeight(text, width, fontSize);
          newEl = createTextElement({
            pageId: targetPage.id,
            x: inp.x ?? PAGE_MARGIN_X,
            y: inp.y ?? PAGE_MARGIN_TOP,
            zIndex: z,
            pageWidth: pw,
            pageHeight: ph,
            width,
            height,
            text,
            fontSize,
            fontWeight: inp.fontWeight ?? "normal",
          });
          break;
        }
        case "sticky-note": {
          newEl = createStickyNoteElement({
            pageId: targetPage.id,
            x: inp.x ?? PAGE_MARGIN_X,
            y: inp.y ?? PAGE_MARGIN_TOP,
            zIndex: z,
            pageWidth: pw,
            pageHeight: ph,
            width: inp.width ?? 230,
            height: inp.height ?? 180,
            color: inp.stickyColor ?? "yellow",
            text: inp.text ?? "",
          });
          break;
        }
        case "list": {
          const items: ListItemData[] = (inp.items ?? ["Item 1"]).map((it) =>
            typeof it === "string"
              ? { id: generateElementId(), text: it, checked: false }
              : {
                  id: generateElementId(),
                  text: it.text,
                  checked: Boolean(it.checked),
                }
          );
          newEl = createListElement({
            pageId: targetPage.id,
            listType: inp.listType ?? "bullet",
            zIndex: z,
            pageWidth: pw,
            x: inp.x,
            y: inp.y,
            width: inp.width,
            height: inp.height,
            items,
          });
          break;
        }
        case "table": {
          const rows =
            inp.rows && inp.rows.length > 0
              ? inp.rows
              : [
                  ["Column 1", "Column 2"],
                  ["", ""],
                ];
          newEl = createTableElement({
            pageId: targetPage.id,
            zIndex: z,
            pageWidth: pw,
            x: inp.x,
            y: inp.y,
            width: inp.width,
            height: inp.height,
            rows,
          });
          break;
        }
        case "code": {
          newEl = createCodeElement({
            pageId: targetPage.id,
            zIndex: z,
            pageWidth: pw,
            x: inp.x,
            y: inp.y,
            width: inp.width,
            height: inp.height,
            code: inp.code ?? "",
            language: inp.language ?? "typescript",
          });
          break;
        }
        case "equation": {
          newEl = createEquationElement({
            pageId: targetPage.id,
            zIndex: z,
            pageWidth: pw,
            x: inp.x,
            y: inp.y,
            width: inp.width,
            height: inp.height,
            latex: inp.latex ?? "x = y",
          });
          break;
        }
        case "shape": {
          newEl = createShapeElement({
            pageId: targetPage.id,
            shapeType: inp.shapeType ?? "rectangle",
            x: inp.x ?? PAGE_MARGIN_X,
            y: inp.y ?? PAGE_MARGIN_TOP,
            width: inp.width ?? 160,
            height: inp.height ?? 72,
            zIndex: z,
            strokeColor: inp.strokeColor ?? "#111827",
            fillColor: inp.fillColor ?? "#EEF2FF",
            strokeWidth: inp.strokeWidth ?? 2,
            startRel: inp.startRel,
            endRel: inp.endRel,
          });
          break;
        }
      }

      if (!newEl) continue;

      if (inp.diagramGroup && typeof inp.x === "number" && typeof inp.y === "number") {
        const group = diagramGroups.get(inp.diagramGroup) ?? {
          pageId: targetPage.id,
          items: [],
        };
        group.items.push({ el: newEl, relX: inp.x, relY: inp.y });
        diagramGroups.set(inp.diagramGroup, group);
      } else {
        pendingSingleAdds.push({ pageId: targetPage.id, el: newEl });
      }
    }
  }

  // Place diagram groups preserving relative coordinates inside a collision-free bounding box
  for (const group of diagramGroups.values()) {
    if (group.items.length === 0) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const item of group.items) {
      minX = Math.min(minX, item.relX);
      minY = Math.min(minY, item.relY);
      maxX = Math.max(maxX, item.relX + item.el.width);
      maxY = Math.max(maxY, item.relY + item.el.height);
    }
    const groupW = Math.max(80, maxX - minX);
    const groupH = Math.max(60, maxY - minY);

    let page = nextPages.find((p) => p.id === group.pageId) ?? nextPages[0];
    if (!page) continue;
    let pw = page.dimensions?.width || 794;
    let ph = page.dimensions?.height || 1123;
    let occupied: BoxRect[] = page.elements.map((e) => ({
      x: e.x,
      y: e.y,
      width: e.width,
      height: e.height,
    }));

    let anchor = findFreePosition({
      occupied,
      width: groupW,
      height: groupH,
      pageWidth: pw,
      pageHeight: ph,
      preferredX: minX,
      preferredY: minY,
    });

    if (!anchor) {
      const dims = getPaperDims(params.paperFormat);
      const overflowPage: WorkspacePage = {
        id: generateElementId(),
        pageIndex: nextPages.length,
        template: page.template || params.defaultTemplate,
        dimensions: dims,
        hasSampleContent: false,
        elements: [],
      };
      nextPages.push(overflowPage);
      createdPageIds.push(overflowPage.id);
      page = overflowPage;
      pw = dims.width;
      ph = dims.height;
      occupied = [];
      anchor = { x: PAGE_MARGIN_X, y: PAGE_MARGIN_TOP };
    }

    const dx = anchor.x - minX;
    const dy = anchor.y - minY;
    for (const item of group.items) {
      const placed: CanvasElement = {
        ...item.el,
        pageId: page.id,
        x: Math.max(16, Math.min(pw - item.el.width - 16, item.relX + dx)),
        y: Math.max(16, Math.min(ph - item.el.height - 16, item.relY + dy)),
        zIndex: getNextZIndex(page.elements),
      };
      page.elements.push(placed);
      addedElementIds.push(placed.id);
    }
    currentActivePageId = page.id;
  }

  // Place single elements cleanly without overlapping existing elements
  const byPage = new Map<string, CanvasElement[]>();
  for (const item of pendingSingleAdds) {
    const list = byPage.get(item.pageId) ?? [];
    list.push(item.el);
    byPage.set(item.pageId, list);
  }

  for (const [pageId, els] of byPage.entries()) {
    const placedResult = placeElementsInFreeSpace({
      pages: nextPages,
      targetPageId: pageId,
      newElements: els,
      defaultTemplate: params.defaultTemplate,
      paperFormat: params.paperFormat,
    });
    nextPages = placedResult.nextPages;
    addedElementIds.push(...placedResult.placedIds);
    createdPageIds.push(...placedResult.createdPageIds);
    currentActivePageId = placedResult.lastTargetPageId;
  }

  return {
    nextPages,
    addedElementIds,
    updatedElementIds,
    createdPageIds,
    nextActivePageId: currentActivePageId,
  };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  return `${value >= 10 || unitIdx === 0 ? Math.round(value) : value.toFixed(1)} ${units[unitIdx]}`;
}

export function cloneElementWithOffset(
  element: CanvasElement,
  targetPageId: string,
  zIndex: number,
  offset = 24
): CanvasElement {
  return {
    ...structuredClone(element),
    id: generateElementId(),
    pageId: targetPageId,
    x: element.x + offset,
    y: element.y + offset,
    zIndex,
  };
}

export function doesRectIntersectLassoPath(
  rect: { x: number; y: number; width: number; height: number },
  points: Array<{ x: number; y: number }>
): boolean {
  if (points.length === 0) return false;
  if (points.length === 1) {
    const p = points[0];
    return (
      p.x >= rect.x &&
      p.x <= rect.x + rect.width &&
      p.y >= rect.y &&
      p.y <= rect.y + rect.height
    );
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const rRight = rect.x + rect.width;
  const rBottom = rect.y + rect.height;

  // Quick AABB reject
  if (maxX < rect.x || minX > rRight || maxY < rect.y || minY > rBottom) {
    return false;
  }

  // Check if any lasso point falls inside rect
  for (const p of points) {
    if (p.x >= rect.x && p.x <= rRight && p.y >= rect.y && p.y <= rBottom) {
      return true;
    }
  }

  // Check if any lasso segment intersects the element rect
  for (let i = 1; i < points.length; i++) {
    if (segmentIntersectsRect(points[i - 1], points[i], rect)) {
      return true;
    }
  }

  // Check if element center falls inside closed lasso polygon
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return isPointInPolygon({ x: cx, y: cy }, points);
}

function isPointInPolygon(
  point: { x: number; y: number },
  polygon: Array<{ x: number; y: number }>
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function segmentIntersectsRect(
  a: { x: number; y: number },
  b: { x: number; y: number },
  rect: { x: number; y: number; width: number; height: number }
): boolean {
  const minX = rect.x;
  const maxX = rect.x + rect.width;
  const minY = rect.y;
  const maxY = rect.y + rect.height;

  // Cohen-Sutherland / Liang-Barsky clip
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const checks: [number, number][] = [
    [-dx, a.x - minX],
    [dx, maxX - a.x],
    [-dy, a.y - minY],
    [dy, maxY - a.y],
  ];

  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }

  return t0 <= t1;
}
