import type {
  CanvasElement,
  LinkElementContent,
  ListKind,
  ShapeKind,
  StickyColorId,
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
}): CanvasElement {
  const width = 260;
  const height = 44;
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
    style: { fontSize: 15, fontWeight: "normal" },
    content: { text: "" },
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
}): CanvasElement {
  const width = 220;
  const height = 180;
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
    content: { text: "" },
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
}): CanvasElement {
  const width = 460;
  const height = 176;
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "table",
    x: Math.round((params.pageWidth - width) / 2),
    y: 120,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: { headerRow: true },
    content: {
      rows: [
        ["Topic", "Notes", "Status"],
        ["", "", ""],
        ["", "", ""],
      ],
    },
  };
}

export function createCodeElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
}): CanvasElement {
  const width = 460;
  const height = 210;
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "code",
    x: Math.round((params.pageWidth - width) / 2),
    y: 140,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: {
      language: "typescript",
      code: `function summarizeNotes(items: string[]) {\n  return items.filter(Boolean).length;\n}`,
    },
  };
}

export function createEquationElement(params: {
  pageId: string;
  zIndex: number;
  pageWidth: number;
}): CanvasElement {
  const width = 340;
  const height = 96;
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "equation",
    x: Math.round((params.pageWidth - width) / 2),
    y: 160,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: { fontSize: 18 },
    content: {
      latex: String.raw`E = mc^2 \quad\text{and}\quad \int_{a}^{b} f(x)\,dx`,
    },
  };
}

export function createListElement(params: {
  pageId: string;
  listType: ListKind;
  zIndex: number;
  pageWidth: number;
}): CanvasElement {
  const width = 320;
  const height = 148;
  return {
    id: generateElementId(),
    pageId: params.pageId,
    type: "list",
    x: Math.round((params.pageWidth - width) / 2),
    y: 160,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {},
    content: {
      listType: params.listType,
      items: [
        { id: generateElementId(), text: "First item", checked: false },
        { id: generateElementId(), text: "Second item", checked: false },
      ],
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
