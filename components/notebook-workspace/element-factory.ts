import { resolvePageTemplateId } from "@/lib/notebooks/catalog";
import type {
  AgentWriteToolCall,
  DrawDiagramToolInput,
} from "@/lib/notebooks/elements";
import {
  looksLikeRawDiagramJson,
  normalizeMermaidCode,
  splitContentWithDiagrams,
} from "@/lib/notebooks/mermaid-utils";
import {
  getTemplateLayoutSpec,
  LINED_MARGIN_X,
  LINED_STEP_PX,
  matchTemplateZone,
  snapValueToGrid,
  snapYToLinedGrid,
} from "@/lib/notebooks/template-layout";
import type {
  CanvasElement,
  LinkElementContent,
  ListElementContent,
  ListItemData,
  ListKind,
  PagePaperFormat,
  ShapeKind,
  StickyColorId,
  TableElementContent,
  TextElementContent,
  TextElementStyle,
  TextFontFamily,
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
  fontFamily?: TextFontFamily;
  color?: string;
  lineHeight?: number;
}): CanvasElement {
  const width = params.width ?? 260;
  const height = params.height ?? 44;
  const fontFamily: TextFontFamily = params.fontFamily ?? "handwriting";
  const fontSize = params.fontSize ?? (fontFamily === "handwriting" ? 19 : 15);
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
      fontSize,
      fontWeight: params.fontWeight ?? "normal",
      fontFamily,
      ...(params.color ? { color: params.color } : {}),
      ...(params.lineHeight ? { lineHeight: params.lineHeight } : {}),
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
  fontFamily?: TextFontFamily;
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
    style: {
      color: params.color ?? "yellow",
      fontFamily: params.fontFamily ?? "handwriting",
    },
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
  label?: string;
  sublabel?: string;
  labelColor?: string;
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
      ...(params.labelColor ? { labelColor: params.labelColor } : {}),
    },
    content: {
      shapeType: params.shapeType,
      startRel: params.startRel ?? { x: 0, y: 0.5 },
      endRel: params.endRel ?? { x: 1, y: 0.5 },
      ...(params.label ? { label: params.label } : {}),
      ...(params.sublabel ? { sublabel: params.sublabel } : {}),
    },
  };
}

export function createDiagramElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
  pageHeight?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  mermaidCode: string;
}): CanvasElement {
  const width = params.width ?? Math.min(params.pageWidth - 88, 600);
  const lineCount = Math.max(4, params.mermaidCode.split("\n").length);
  const estimatedHeight = Math.min(540, Math.max(300, lineCount * 26 + 150));
  const height = params.height ?? estimatedHeight;
  const pageHeight = params.pageHeight ?? 1123;
  const pos = clampCoordinate(
    params.x ?? Math.round((params.pageWidth - width) / 2),
    params.y ?? 100,
    width,
    height,
    params.pageWidth,
    pageHeight
  );

  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "diagram",
    x: pos.x,
    y: pos.y,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: {
      ...(params.title?.trim() ? { title: params.title.trim() } : {}),
      mermaidCode: normalizeMermaidCode(params.mermaidCode),
    },
  };
}

export function buildDiagramElements(params: {
  input: DrawDiagramToolInput;
  pageId: string;
  pageWidth: number;
  pageHeight: number;
  startZIndex: number;
}): Array<{ el: CanvasElement; relX: number; relY: number }> {
  const { input, pageId, pageWidth, pageHeight } = params;
  const maxUsableWidth = Math.max(420, pageWidth - 96);
  const items: Array<{ el: CanvasElement; relX: number; relY: number }> = [];
  let z = params.startZIndex;

  const mermaidCode = input.mermaidCode
    ? normalizeMermaidCode(input.mermaidCode)
    : "";
  if (!mermaidCode) return items;

  const diagramW = Math.min(maxUsableWidth, 620);
  const diagramEl = createDiagramElement({
    pageId,
    zIndex: z++,
    pageWidth,
    pageHeight,
    x: 0,
    y: 0,
    width: diagramW,
    title: input.title?.trim() || "Diagram",
    mermaidCode,
  });
  items.push({ el: diagramEl, relX: 0, relY: 0 });

  if (input.explanation?.trim()) {
    const expText = input.explanation.trim();
    const expW = Math.min(maxUsableWidth, 580);
    const expH = estimateTextElementHeight(expText, expW, 18);
    const expY = diagramEl.height + 16;
    const expEl = createTextElement({
      pageId,
      x: 0,
      y: expY,
      zIndex: z++,
      pageWidth,
      pageHeight,
      width: expW,
      height: expH,
      text: expText,
      fontSize: 18,
      fontWeight: "normal",
      fontFamily: "handwriting",
      color: "#374151",
    });
    items.push({ el: expEl, relX: 0, relY: expY });
  }

  return items;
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
  const colWidth = Math.max(72, (width - 16) / colCount);
  const charsPerLine = Math.max(8, Math.floor((colWidth - 20) / 7.2));
  let estimatedBodyHeight = 16;
  for (const row of rows) {
    let maxLines = 1;
    for (const cell of row) {
      const parts = String(cell ?? "").split("\n");
      let cellLines = 0;
      for (const part of parts) {
        cellLines += Math.max(1, Math.ceil(part.length / charsPerLine));
      }
      if (cellLines > maxLines) maxLines = cellLines;
    }
    estimatedBodyHeight += Math.max(38, maxLines * 19 + 16);
  }
  const height =
    params.height ?? Math.min(980, Math.max(120, estimatedBodyHeight));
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
  fontFamily?: TextFontFamily;
  items?: ListItemData[];
}): CanvasElement {
  const items: ListItemData[] =
    params.items && params.items.length > 0
      ? params.items
      : [
        { id: generateElementId(), text: "First item", checked: false },
        { id: generateElementId(), text: "Second item", checked: false },
      ];
  const width = params.width ?? Math.min(params.pageWidth - 80, 480);
  const charsPerLine = Math.max(20, Math.floor((width - 80) / 7.4));
  let estimatedItemsHeight = 0;
  for (const item of items) {
    const parts = String(item.text ?? "").split("\n");
    let lines = 0;
    for (const part of parts) {
      lines += Math.max(1, Math.ceil(part.length / charsPerLine));
    }
    estimatedItemsHeight += Math.max(26, lines * 22 + 10);
  }
  const height =
    params.height ?? Math.min(920, Math.max(96, estimatedItemsHeight + 40));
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
    style: { fontFamily: params.fontFamily ?? "handwriting" },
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
const PAGE_MARGIN_BOTTOM = 76;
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
  if (rect.y + rect.height > pageHeight - PAGE_MARGIN_BOTTOM) return false;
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
  minY?: number;
  template?: WorkspacePageTemplate;
}): { x: number; y: number } | null {
  const { occupied, pageWidth, pageHeight, template } = params;
  const spec = template
    ? getTemplateLayoutSpec(template, pageWidth, pageHeight)
    : null;
  const effectiveOccupied: BoxRect[] =
    template === "brainstorm"
      ? [
        ...occupied,
        { x: 268, y: 430, width: 258, height: 210 },
      ]
      : occupied;

  const baseMarginX = spec?.marginX ?? PAGE_MARGIN_X;
  const baseStartY = Math.max(
    spec?.startY ?? PAGE_MARGIN_TOP,
    params.minY ?? 0
  );
  const width = Math.min(params.width, Math.max(80, pageWidth - baseMarginX - 24));
  const height = Math.max(24, params.height);
  const gap = template === "lined" ? 0 : ELEMENT_GAP;

  if (baseStartY + height > pageHeight - PAGE_MARGIN_BOTTOM) {
    return null;
  }

  const alignY = (yVal: number): number => {
    if (template === "lined") return snapYToLinedGrid(yVal);
    if (spec?.snapYStep) {
      return snapValueToGrid(yVal, spec.snapYStep, spec.snapYOffset ?? 0);
    }
    return yVal;
  };

  const alignX = (xVal: number): number => {
    if (template === "lined") return Math.max(LINED_MARGIN_X, xVal);
    if (spec?.snapXStep) {
      return Math.max(baseMarginX, snapValueToGrid(xVal, spec.snapXStep, 0));
    }
    return xVal;
  };

  // 1. Try preferred coordinates if provided and non-overlapping (or scan downward in that column)
  if (typeof params.preferredX === "number" && typeof params.preferredY === "number") {
    const startPrefX = alignX(params.preferredX);
    const startPrefY = Math.max(alignY(params.preferredY), alignY(baseStartY));
    const step = spec?.snapYStep ?? 20;

    for (let y = startPrefY; y + height <= pageHeight - PAGE_MARGIN_BOTTOM; y += step) {
      const clamped = clampCoordinate(
        startPrefX,
        y,
        width,
        height,
        pageWidth,
        pageHeight
      );
      const candidate = {
        x: Math.max(template === "lined" ? LINED_MARGIN_X : 16, clamped.x),
        y: clamped.y,
        width,
        height,
      };
      if (fitsOnPage(candidate, effectiveOccupied, pageWidth, pageHeight, gap)) {
        return { x: candidate.x, y: candidate.y };
      }
    }
  }

  // 2. Collect sorted candidate X positions
  const xSet = new Set<number>([
    alignX(baseMarginX),
    ...(template === "lined"
      ? []
      : [alignX(Math.max(baseMarginX, Math.round((pageWidth - width) / 2)))]),
  ]);
  for (const box of effectiveOccupied) {
    if (box.y + box.height < baseStartY) continue;
    const rightSlot = alignX(Math.round(box.x + box.width + ELEMENT_GAP));
    if (rightSlot + width <= pageWidth - 20) {
      xSet.add(rightSlot);
    }
  }
  const xCandidates = Array.from(xSet).sort((a, b) => a - b);

  // 3. Collect sorted candidate Y positions aligned to template lines/grid
  const ySet = new Set<number>([alignY(baseStartY)]);
  for (const box of effectiveOccupied) {
    const belowSlot = alignY(
      Math.round(box.y + box.height + (template === "lined" ? 4 : ELEMENT_GAP))
    );
    if (
      belowSlot >= baseStartY &&
      belowSlot + height <= pageHeight - PAGE_MARGIN_BOTTOM
    ) {
      ySet.add(belowSlot);
    }
    const alignedTop = alignY(Math.round(box.y));
    if (
      alignedTop >= baseStartY &&
      alignedTop + height <= pageHeight - PAGE_MARGIN_BOTTOM
    ) {
      ySet.add(alignedTop);
    }
  }
  const yStep = spec?.snapYStep ?? 28;
  for (let y = alignY(baseStartY); y + height <= pageHeight - PAGE_MARGIN_BOTTOM; y += yStep) {
    ySet.add(y);
  }
  const yCandidates = Array.from(ySet).sort((a, b) => a - b);

  for (const y of yCandidates) {
    for (const x of xCandidates) {
      const candidate = { x, y, width, height };
      if (fitsOnPage(candidate, effectiveOccupied, pageWidth, pageHeight, gap)) {
        return { x, y };
      }
    }
  }

  return null;
}

export function estimateTextElementHeight(
  text: string,
  width: number,
  fontSize = 15,
  lineHeightPx?: number
): number {
  const charsPerLine = Math.max(16, Math.floor((width - 16) / (fontSize * 0.56)));
  const rawLines = text.split("\n");
  let visualLines = 0;
  for (const line of rawLines) {
    visualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
  }
  if (lineHeightPx && lineHeightPx >= 24) {
    // Keep total element height an exact multiple of the ruled line step so the next block aligns cleanly
    return Math.min(960, Math.max(lineHeightPx, visualLines * lineHeightPx));
  }
  return Math.min(720, Math.max(42, Math.round(visualLines * fontSize * 1.55 + 18)));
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
  template?: WorkspacePageTemplate;
}): CanvasElement[] {
  const segments = splitContentWithDiagrams(params.markdown);
  const template = params.template ?? "blank";
  const spec = getTemplateLayoutSpec(template, params.pageWidth, params.pageHeight);
  const isLined = template === "lined";
  const defaultContentWidth = spec.defaultWidth;
  const elements: CanvasElement[] = [];
  let z = params.startZIndex;
  let currentSectionHeading = "";

  function resolveZoneGeometry(blockType: string, fallbackMaxW: number) {
    const matchedZone = matchTemplateZone(spec, currentSectionHeading, blockType);
    if (matchedZone) {
      return {
        x: matchedZone.x,
        y: matchedZone.y,
        width: Math.min(fallbackMaxW, matchedZone.width),
      };
    }
    return {
      x: spec.marginX,
      y: spec.startY,
      width: Math.min(fallbackMaxW, defaultContentWidth),
    };
  }

  for (const seg of segments) {
    if (seg.type === "diagram") {
      if (!seg.mermaidCode.trim()) continue;
      const geom = resolveZoneGeometry("diagram", 600);
      const minDiagramW = Math.min(520, params.pageWidth - PAGE_MARGIN_X * 2);
      const diagramW =
        geom.width < 360 ? minDiagramW : Math.max(minDiagramW, geom.width);
      const diagramX = geom.width < 360 ? PAGE_MARGIN_X : geom.x;
      elements.push(
        createDiagramElement({
          pageId: params.pageId,
          zIndex: z++,
          pageWidth: params.pageWidth,
          pageHeight: params.pageHeight,
          x: diagramX,
          y: geom.y,
          width: diagramW,
          title: seg.title,
          mermaidCode: seg.mermaidCode,
        })
      );
      if (seg.explanation?.trim()) {
        const textGeom = resolveZoneGeometry("text", defaultContentWidth);
        elements.push(
          createTextElement({
            pageId: params.pageId,
            x: textGeom.x,
            y: textGeom.y,
            zIndex: z++,
            pageWidth: params.pageWidth,
            pageHeight: params.pageHeight,
            width: textGeom.width,
            height: estimateTextElementHeight(
              seg.explanation,
              textGeom.width,
              18,
              spec.lineHeightPx
            ),
            text: seg.explanation,
            fontSize: 18,
            fontWeight: "normal",
            fontFamily: "handwriting",
            lineHeight: spec.lineHeightPx,
          })
        );
      }
      continue;
    }

    const lines = seg.content.replace(/\r\n/g, "\n").split("\n");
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
        const geom = resolveZoneGeometry("code", 560);
        elements.push(
          createCodeElement({
            pageId: params.pageId,
            zIndex: z++,
            pageWidth: params.pageWidth,
            x: geom.x,
            y: geom.y,
            width: geom.width,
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
          trimmed.length > 4 &&
          trimmed.endsWith(endDelim) &&
          trimmed.indexOf(endDelim, 2) === trimmed.length - endDelim.length;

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
          const geom = resolveZoneGeometry("equation", 460);
          elements.push(
            createEquationElement({
              pageId: params.pageId,
              zIndex: z++,
              pageWidth: params.pageWidth,
              x: geom.x,
              y: geom.y,
              width: geom.width,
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
        const geom = resolveZoneGeometry(
          "table",
          Math.max(360, header.length * 145)
        );
        elements.push(
          createTableElement({
            pageId: params.pageId,
            zIndex: z++,
            pageWidth: params.pageWidth,
            x: geom.x,
            y: geom.y,
            width: geom.width,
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
          if (isLined) {
            // On lined paper, render list lines as lined text so every line sits cleanly above a ruled line
            const formatted = items
              .map((it, idx) =>
                listType === "numbered"
                  ? `${idx + 1}. ${it.text}`
                  : listType === "checklist"
                    ? `${it.checked ? "[x]" : "[ ]"} ${it.text}`
                    : `• ${it.text}`
              )
              .join("\n");
            elements.push(
              createTextElement({
                pageId: params.pageId,
                x: spec.marginX,
                y: spec.startY,
                zIndex: z++,
                pageWidth: params.pageWidth,
                pageHeight: params.pageHeight,
                width: defaultContentWidth,
                height: estimateTextElementHeight(
                  formatted,
                  defaultContentWidth,
                  15,
                  LINED_STEP_PX
                ),
                text: formatted,
                fontSize: 15,
                fontWeight: "normal",
                lineHeight: LINED_STEP_PX,
              })
            );
          } else {
            const geom = resolveZoneGeometry("list", 520);
            elements.push(
              createListElement({
                pageId: params.pageId,
                listType,
                zIndex: z++,
                pageWidth: params.pageWidth,
                x: geom.x,
                y: geom.y,
                width: geom.width,
                items,
              })
            );
          }
        }
        continue;
      }

      // 5. Headings (# / ## / ###)
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingText = stripInlineMarkdown(headingMatch[2]);
        currentSectionHeading = headingText;

        // On structured templates, avoid duplicating a heading that merely echoes the template's printed zone label
        const matchedZone = matchTemplateZone(spec, headingText, "text");
        const echoesPrintedZone =
          matchedZone &&
          headingText.toLowerCase().replace(/[^a-z0-9]/g, "") ===
          matchedZone.label.toLowerCase().replace(/[^a-z0-9]/g, "");

        if (!echoesPrintedZone) {
          const geom = resolveZoneGeometry("text", defaultContentWidth);
          const fontSize = isLined
            ? level === 1
              ? 22
              : 19
            : level === 1
              ? 26
              : level === 2
                ? 22
                : 19;
          const fontWeight = level === 1 ? "bold" : "semibold";
          elements.push(
            createTextElement({
              pageId: params.pageId,
              x: geom.x,
              y: geom.y,
              zIndex: z++,
              pageWidth: params.pageWidth,
              pageHeight: params.pageHeight,
              width: geom.width,
              height: estimateTextElementHeight(
                headingText,
                geom.width,
                fontSize,
                spec.lineHeightPx
              ),
              text: headingText,
              fontSize,
              fontWeight,
              fontFamily: "handwriting",
              lineHeight: spec.lineHeightPx,
            })
          );
        }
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
      if (paragraph && !looksLikeRawDiagramJson(paragraph)) {
        const geom = resolveZoneGeometry("text", defaultContentWidth);
        elements.push(
          createTextElement({
            pageId: params.pageId,
            x: geom.x,
            y: geom.y,
            zIndex: z++,
            pageWidth: params.pageWidth,
            pageHeight: params.pageHeight,
            width: geom.width,
            height: estimateTextElementHeight(
              paragraph,
              geom.width,
              19,
              spec.lineHeightPx
            ),
            text: paragraph,
            fontSize: 19,
            fontWeight: "normal",
            fontFamily: "handwriting",
            lineHeight: spec.lineHeightPx,
          })
        );
      }
    }
  }

  return elements;
}

/* ==================== PLACEMENT & WRITE TOOL APPLICATION ==================== */

function getOrInsertContinuationPage(params: {
  nextPages: WorkspacePage[];
  currentPageIdx: number;
  template: WorkspacePageTemplate;
  paperFormat: PagePaperFormat;
  createdPageIds: string[];
}): number {
  const { nextPages, currentPageIdx } = params;
  const nextIdx = currentPageIdx + 1;
  const existingNext = nextPages[nextIdx];

  // If the immediately following page exists and is empty, continue directly onto it
  if (existingNext && existingNext.elements.length === 0) {
    return nextIdx;
  }

  const dims =
    params.paperFormat === "letter"
      ? { format: "letter" as const, width: 816, height: 1056 }
      : { format: "a4" as const, width: 794, height: 1123 };

  const overflowPage: WorkspacePage = {
    id: generateElementId(),
    pageIndex: nextIdx,
    template: params.template,
    dimensions: dims,
    hasSampleContent: false,
    elements: [],
  };
  nextPages.splice(nextIdx, 0, overflowPage);
  params.createdPageIds.push(overflowPage.id);
  return nextIdx;
}

function splitElementForRemainingSpace(params: {
  el: CanvasElement;
  availableHeight: number;
  pageWidth: number;
  template: WorkspacePageTemplate;
}): [CanvasElement, CanvasElement] | null {
  const { el, availableHeight, pageWidth, template } = params;
  if (el.type === "diagram") {
    // Never cut or split a diagram across pages — move it whole onto the next page
    return null;
  }

  const spec = getTemplateLayoutSpec(template, pageWidth, 1123);

  if (el.type === "text") {
    const text = (el.content as Partial<TextElementContent>).text ?? "";
    const style = (el.style ?? {}) as TextElementStyle;
    const fontSize = style.fontSize ?? 15;
    const lineHeightPx =
      template === "lined" ? LINED_STEP_PX : style.lineHeight ?? spec.lineHeightPx;
    const lineH = lineHeightPx && lineHeightPx >= 24 ? lineHeightPx : fontSize * 1.55;
    const maxCharsPerLine = Math.max(
      20,
      Math.floor((el.width - 16) / (fontSize * 0.56))
    );
    const maxVisualLines = Math.floor(
      (availableHeight - (lineHeightPx ? 0 : 18)) / lineH
    );
    if (maxVisualLines < 3) return null;

    const rawLines = text.split("\n");
    let usedVisualLines = 0;
    let splitLineIdx = 0;

    for (let i = 0; i < rawLines.length; i++) {
      const vl = Math.max(1, Math.ceil(rawLines[i].length / maxCharsPerLine));
      if (usedVisualLines + vl > maxVisualLines) break;
      usedVisualLines += vl;
      splitLineIdx = i + 1;
    }

    if (splitLineIdx > 0 && splitLineIdx < rawLines.length) {
      const headText = rawLines.slice(0, splitLineIdx).join("\n").trimEnd();
      const tailText = rawLines.slice(splitLineIdx).join("\n").trimStart();
      if (!headText || !tailText) return null;
      const headEl = createTextElement({
        pageId: el.pageId,
        x: el.x,
        y: el.y,
        zIndex: el.zIndex,
        pageWidth,
        pageHeight: 1123,
        width: el.width,
        height: estimateTextElementHeight(headText, el.width, fontSize, lineHeightPx),
        text: headText,
        fontSize,
        fontWeight: style.fontWeight,
        fontFamily: style.fontFamily ?? "handwriting",
        color: style.color,
        lineHeight: lineHeightPx,
      });
      const tailEl = createTextElement({
        pageId: el.pageId,
        x: spec.marginX,
        y: spec.startY,
        zIndex: el.zIndex + 1,
        pageWidth,
        pageHeight: 1123,
        width: el.width,
        height: estimateTextElementHeight(tailText, el.width, fontSize, lineHeightPx),
        text: tailText,
        fontSize,
        fontWeight: style.fontWeight,
        fontFamily: style.fontFamily ?? "handwriting",
        color: style.color,
        lineHeight: lineHeightPx,
      });
      return [headEl, tailEl];
    }

    // Single long paragraph without newlines — split cleanly by words
    if (rawLines.length === 1 && text.length > maxCharsPerLine * maxVisualLines) {
      const targetChars = Math.max(40, maxVisualLines * maxCharsPerLine - 12);
      let cut = text.lastIndexOf(" ", targetChars);
      if (cut < targetChars * 0.5) cut = targetChars;
      const headText = text.slice(0, cut).trimEnd();
      const tailText = text.slice(cut).trimStart();
      if (!headText || !tailText) return null;
      const headEl = createTextElement({
        pageId: el.pageId,
        x: el.x,
        y: el.y,
        zIndex: el.zIndex,
        pageWidth,
        pageHeight: 1123,
        width: el.width,
        height: estimateTextElementHeight(headText, el.width, fontSize, lineHeightPx),
        text: headText,
        fontSize,
        fontWeight: style.fontWeight,
        fontFamily: style.fontFamily ?? "handwriting",
        color: style.color,
        lineHeight: lineHeightPx,
      });
      const tailEl = createTextElement({
        pageId: el.pageId,
        x: spec.marginX,
        y: spec.startY,
        zIndex: el.zIndex + 1,
        pageWidth,
        pageHeight: 1123,
        width: el.width,
        height: estimateTextElementHeight(tailText, el.width, fontSize, lineHeightPx),
        text: tailText,
        fontSize,
        fontWeight: style.fontWeight,
        fontFamily: style.fontFamily ?? "handwriting",
        color: style.color,
        lineHeight: lineHeightPx,
      });
      return [headEl, tailEl];
    }
    return null;
  }

  if (el.type === "list") {
    const content = el.content as Partial<ListElementContent>;
    const items = Array.isArray(content.items) ? content.items : [];
    if (items.length < 4) return null;
    const listType = content.listType ?? "bullet";
    const charsPerLine = Math.max(20, Math.floor((el.width - 80) / 7.4));
    let runningHeight = 40;
    let splitIdx = 0;

    for (let i = 0; i < items.length; i++) {
      const lines = Math.max(1, Math.ceil((items[i].text ?? "").length / charsPerLine));
      const itemH = Math.max(26, lines * 22 + 10);
      if (runningHeight + itemH > availableHeight) break;
      runningHeight += itemH;
      splitIdx = i + 1;
    }

    const listStyleFont = (el.style as { fontFamily?: TextFontFamily })?.fontFamily ?? "handwriting";
    if (splitIdx >= 2 && splitIdx < items.length) {
      const headEl = createListElement({
        pageId: el.pageId,
        listType,
        zIndex: el.zIndex,
        pageWidth,
        x: el.x,
        y: el.y,
        width: el.width,
        fontFamily: listStyleFont,
        items: items.slice(0, splitIdx),
      });
      const tailEl = createListElement({
        pageId: el.pageId,
        listType,
        zIndex: el.zIndex + 1,
        pageWidth,
        x: spec.marginX,
        y: spec.startY,
        width: el.width,
        fontFamily: listStyleFont,
        items: items.slice(splitIdx),
      });
      return [headEl, tailEl];
    }
    return null;
  }

  if (el.type === "table") {
    const content = el.content as Partial<TableElementContent>;
    const rows = Array.isArray(content.rows) ? content.rows : [];
    if (rows.length < 4) return null;
    const header = rows[0];
    const rowStep = 44;
    const maxDataRows = Math.floor((availableHeight - 64) / rowStep);
    if (maxDataRows < 2 || maxDataRows >= rows.length - 1) return null;

    const headRows = [header, ...rows.slice(1, 1 + maxDataRows)];
    const tailRows = [header, ...rows.slice(1 + maxDataRows)];
    const headEl = createTableElement({
      pageId: el.pageId,
      zIndex: el.zIndex,
      pageWidth,
      x: el.x,
      y: el.y,
      width: el.width,
      rows: headRows,
    });
    const tailEl = createTableElement({
      pageId: el.pageId,
      zIndex: el.zIndex + 1,
      pageWidth,
      x: spec.marginX,
      y: spec.startY,
      width: el.width,
      rows: tailRows,
    });
    return [headEl, tailEl];
  }

  return null;
}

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

  // Keep elements ordered top-to-bottom within this batch across pages
  const minYByPageId = new Map<string, number>();
  const queue: CanvasElement[] = [...params.newElements];

  while (queue.length > 0) {
    const rawEl = queue.shift()!;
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

    const minY = minYByPageId.get(page.id) ?? 0;

    // Avoid orphaned short headings at bottom of a page before a diagram/block
    const nextEl = queue[0];
    const isShortHeading =
      rawEl.type === "text" &&
      rawEl.height <= 90 &&
      ((rawEl.style as TextElementStyle)?.fontWeight === "bold" ||
        (rawEl.style as TextElementStyle)?.fontWeight === "semibold") &&
      Boolean(nextEl);
    const requiredCombinedHeight = isShortHeading && nextEl
      ? rawEl.height + ELEMENT_GAP + Math.min(nextEl.height, nextEl.type === "diagram" ? nextEl.height : 180)
      : rawEl.height;

    let pos = findFreePosition({
      occupied,
      width: rawEl.width,
      height: requiredCombinedHeight,
      pageWidth: pw,
      pageHeight: ph,
      preferredX: rawEl.x,
      preferredY: rawEl.y,
      minY,
      template: page.template,
    });

    // If whole block does not fit on the current page:
    // 1. For split-capable long blocks (text, list, table), check remaining room first
    if (!pos && rawEl.type !== "diagram") {
      const lowestBottom = occupied.reduce(
        (maxB, box) => Math.max(maxB, box.y + box.height + ELEMENT_GAP),
        Math.max(PAGE_MARGIN_TOP, minY)
      );
      const remainingH = ph - PAGE_MARGIN_BOTTOM - lowestBottom;
      if (remainingH >= 110) {
        const splitPair = splitElementForRemainingSpace({
          el: rawEl,
          availableHeight: remainingH,
          pageWidth: pw,
          template: page.template,
        });
        if (splitPair) {
          queue.unshift(splitPair[0], splitPair[1]);
          continue;
        }
      }
    }

    // 2. Otherwise spill cleanly onto the NEXT sequential page (never cutting diagrams!)
    if (!pos) {
      currentPageIdx = getOrInsertContinuationPage({
        nextPages,
        currentPageIdx,
        template: page.template || params.defaultTemplate,
        paperFormat: params.paperFormat,
        createdPageIds,
      });
      page = nextPages[currentPageIdx];
      const nextPw = page.dimensions?.width || 794;
      const nextPh = page.dimensions?.height || 1123;
      const nextOccupied: BoxRect[] = page.elements.map((e) => ({
        x: e.x,
        y: e.y,
        width: e.width,
        height: e.height,
      }));
      const nextMinY = minYByPageId.get(page.id) ?? 0;

      // Even on a fresh page, split oversized single text/list/table blocks across another page
      if (
        rawEl.type !== "diagram" &&
        rawEl.height > nextPh - PAGE_MARGIN_TOP - PAGE_MARGIN_BOTTOM
      ) {
        const splitPair = splitElementForRemainingSpace({
          el: rawEl,
          availableHeight: nextPh - PAGE_MARGIN_TOP - PAGE_MARGIN_BOTTOM,
          pageWidth: nextPw,
          template: page.template,
        });
        if (splitPair) {
          queue.unshift(splitPair[0], splitPair[1]);
          continue;
        }
      }

      pos = findFreePosition({
        occupied: nextOccupied,
        width: rawEl.width,
        height: rawEl.height,
        pageWidth: nextPw,
        pageHeight: nextPh,
        minY: nextMinY,
        template: page.template,
      }) ?? {
        x: page.template === "lined" ? LINED_MARGIN_X : PAGE_MARGIN_X,
        y:
          page.template === "lined"
            ? snapYToLinedGrid(PAGE_MARGIN_TOP)
            : PAGE_MARGIN_TOP,
      };
    }

    const alignedStyle =
      page.template === "lined" && rawEl.type === "text"
        ? { ...rawEl.style, lineHeight: LINED_STEP_PX }
        : rawEl.style;

    const placed: CanvasElement = {
      ...rawEl,
      pageId: page.id,
      x: pos.x,
      y: pos.y,
      style: alignedStyle,
      zIndex: getNextZIndex(page.elements),
    };
    page.elements.push(placed);
    placedIds.push(placed.id);

    minYByPageId.set(
      page.id,
      Math.max(
        minYByPageId.get(page.id) ?? 0,
        placed.y + placed.height + (page.template === "lined" ? 4 : ELEMENT_GAP)
      )
    );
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
        if (inp.fontFamily !== undefined) nextStyle.fontFamily = inp.fontFamily;
        if (inp.color !== undefined) nextStyle.color = inp.color;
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
        if (inp.label !== undefined) nextContent.label = inp.label;
        if (inp.sublabel !== undefined) nextContent.sublabel = inp.sublabel;
        if (inp.title !== undefined) nextContent.title = inp.title;
        if (inp.mermaidCode !== undefined) {
          nextContent.mermaidCode = normalizeMermaidCode(inp.mermaidCode);
        }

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

    if (call.name === "draw_diagram") {
      const inp = call.input;
      const targetPage =
        nextPages.find((p) => p.id === inp.pageId) ??
        nextPages.find((p) => p.id === currentActivePageId) ??
        nextPages[0];
      if (!targetPage) continue;

      const pw = targetPage.dimensions?.width || 794;
      const ph = targetPage.dimensions?.height || 1123;
      const built = buildDiagramElements({
        input: inp,
        pageId: targetPage.id,
        pageWidth: pw,
        pageHeight: ph,
        startZIndex: getNextZIndex(targetPage.elements),
      });
      if (built.length > 0) {
        diagramGroups.set(`diagram-${call.id}`, {
          pageId: targetPage.id,
          items: built,
        });
      }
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
          const spec = getTemplateLayoutSpec(targetPage.template, pw, ph);
          const isLinedPage = targetPage.template === "lined";
          const width =
            inp.width ??
            (isLinedPage
              ? spec.defaultWidth
              : Math.min(560, pw - spec.marginX - 44));
          const fontFamily = inp.fontFamily ?? "handwriting";
          const fontSize = inp.fontSize ?? (fontFamily === "handwriting" ? 19 : 15);
          const lineHeight = isLinedPage ? LINED_STEP_PX : undefined;
          const height =
            inp.height ??
            estimateTextElementHeight(text, width, fontSize, lineHeight);
          newEl = createTextElement({
            pageId: targetPage.id,
            x: inp.x ?? spec.marginX,
            y: inp.y ?? spec.startY,
            zIndex: z,
            pageWidth: pw,
            pageHeight: ph,
            width,
            height,
            text,
            fontSize,
            fontWeight: inp.fontWeight ?? "normal",
            fontFamily,
            color: inp.color,
            lineHeight,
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
            fontFamily: inp.fontFamily ?? "handwriting",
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
        case "diagram": {
          newEl = createDiagramElement({
            pageId: targetPage.id,
            zIndex: z,
            pageWidth: pw,
            pageHeight: ph,
            x: inp.x,
            y: inp.y,
            width: inp.width,
            height: inp.height,
            title: inp.title,
            mermaidCode: inp.mermaidCode ?? "flowchart TD\n  A[Start] --> B[End]",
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
            strokeColor: inp.strokeColor ?? "#4F46E5",
            fillColor: inp.fillColor ?? "#EEF2FF",
            strokeWidth: inp.strokeWidth ?? 2,
            startRel: inp.startRel,
            endRel: inp.endRel,
            label: inp.label,
            sublabel: inp.sublabel,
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
      const currentIdx = Math.max(
        0,
        nextPages.findIndex((p) => p.id === page.id)
      );
      const nextIdx = getOrInsertContinuationPage({
        nextPages,
        currentPageIdx: currentIdx,
        template: page.template || params.defaultTemplate,
        paperFormat: params.paperFormat,
        createdPageIds,
      });
      nextPages = nextPages.map((p, i) => ({ ...p, pageIndex: i }));
      page = nextPages[nextIdx];
      pw = page.dimensions?.width || 794;
      ph = page.dimensions?.height || 1123;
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
