import { generateElementId } from "@/components/notebook-workspace/element-factory";
import type {
  CanvasElement,
  NormalizedStrokePoint,
  StrokeElementContent,
  StrokeElementStyle,
  StrokeToolKind,
} from "@/components/notebook-workspace/types";

export interface RawStrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export function createStrokeElement(params: {
  pageId: string;
  tool: StrokeToolKind;
  points: RawStrokePoint[];
  color: string;
  strokeWidth: number;
  opacity?: number;
  zIndex: number;
  id?: string;
}): CanvasElement {
  const pts =
    params.points.length === 1
      ? [params.points[0], { ...params.points[0], x: params.points[0].x + 0.5 }]
      : params.points;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const pad = Math.max(8, params.strokeWidth * 0.8 + 4);
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const width = Math.max(pad * 2, maxX - minX + pad * 2);
  const height = Math.max(pad * 2, maxY - minY + pad * 2);

  const normalized: NormalizedStrokePoint[] = pts.map((p) => ({
    x: Number(((p.x - x) / width).toFixed(5)),
    y: Number(((p.y - y) / height).toFixed(5)),
    pressure: Number(Math.max(0.1, Math.min(1, p.pressure)).toFixed(3)),
  }));

  return {
    id: params.id ?? generateElementId(),
    pageId: params.pageId,
    type: "stroke",
    x,
    y,
    width,
    height,
    zIndex: params.zIndex,
    rotation: 0,
    style: {
      color: params.color,
      strokeWidth: params.strokeWidth,
      ...(typeof params.opacity === "number" ? { opacity: params.opacity } : {}),
    },
    content: {
      tool: params.tool,
      points: normalized,
    },
  };
}

export function getStrokeContentAndStyle(element: CanvasElement): {
  tool: StrokeToolKind;
  points: NormalizedStrokePoint[];
  color: string;
  strokeWidth: number;
  opacity: number;
} {
  const content = (element.content ?? {}) as Partial<StrokeElementContent>;
  const style = (element.style ?? {}) as Partial<StrokeElementStyle>;
  const tool: StrokeToolKind =
    content.tool === "pencil" || content.tool === "highlighter"
      ? content.tool
      : "pen";

  return {
    tool,
    points: Array.isArray(content.points) ? content.points : [],
    color: typeof style.color === "string" ? style.color : "#111827",
    strokeWidth: typeof style.strokeWidth === "number" ? style.strokeWidth : 3,
    opacity:
      typeof style.opacity === "number"
        ? style.opacity
        : tool === "highlighter"
          ? 0.38
          : 1,
  };
}

export function denormalizeStrokePoints(
  element: CanvasElement
): RawStrokePoint[] {
  const { points } = getStrokeContentAndStyle(element);
  return points.map((p) => ({
    x: element.x + p.x * element.width,
    y: element.y + p.y * element.height,
    pressure: p.pressure ?? 0.5,
  }));
}

export function buildSmoothCenterlinePath(
  points: NormalizedStrokePoint[],
  width: number,
  height: number
): string {
  if (points.length === 0) return "";
  const scaled = points.map((p) => ({
    x: p.x * width,
    y: p.y * height,
  }));
  if (scaled.length === 1) {
    const p = scaled[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${(p.x + 0.5).toFixed(2)} ${p.y.toFixed(2)}`;
  }

  let d = `M ${scaled[0].x.toFixed(2)} ${scaled[0].y.toFixed(2)}`;
  if (scaled.length === 2) {
    d += ` L ${scaled[1].x.toFixed(2)} ${scaled[1].y.toFixed(2)}`;
    return d;
  }

  for (let i = 1; i < scaled.length - 1; i++) {
    const midX = (scaled[i].x + scaled[i + 1].x) / 2;
    const midY = (scaled[i].y + scaled[i + 1].y) / 2;
    d += ` Q ${scaled[i].x.toFixed(2)} ${scaled[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }

  const last = scaled[scaled.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

/**
 * Generates a closed variable-width SVG outline path driven by pointer pressure
 * so pressure-sensitive pen strokes taper and swell organically.
 */
export function buildVariableWidthPenPath(
  points: NormalizedStrokePoint[],
  width: number,
  height: number,
  baseStrokeWidth: number
): string {
  if (points.length === 0) return "";

  const scaled = points.map((p) => ({
    x: p.x * width,
    y: p.y * height,
    pressure: Math.max(0.15, Math.min(1, p.pressure ?? 0.5)),
  }));

  if (scaled.length <= 2) {
    const p0 = scaled[0];
    const r = Math.max(0.8, (baseStrokeWidth * (0.4 + p0.pressure * 0.8)) / 2);
    return `M ${(p0.x - r).toFixed(2)} ${p0.y.toFixed(2)} a ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(r * 2).toFixed(2)} 0 a ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-r * 2).toFixed(2)} 0`;
  }

  const leftPts: Array<{ x: number; y: number }> = [];
  const rightPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < scaled.length; i++) {
    const prev = scaled[Math.max(0, i - 1)];
    const curr = scaled[i];
    const next = scaled[Math.min(scaled.length - 1, i + 1)];

    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;

    // Normal perpendicular to tangent
    const nx = -ty;
    const ny = tx;

    const halfWidth =
      (baseStrokeWidth * (0.38 + curr.pressure * 0.85)) / 2;

    leftPts.push({
      x: curr.x + nx * halfWidth,
      y: curr.y + ny * halfWidth,
    });
    rightPts.push({
      x: curr.x - nx * halfWidth,
      y: curr.y - ny * halfWidth,
    });
  }

  const first = scaled[0];
  const last = scaled[scaled.length - 1];
  const firstRadius =
    (baseStrokeWidth * (0.38 + first.pressure * 0.85)) / 2;
  const lastRadius =
    (baseStrokeWidth * (0.38 + last.pressure * 0.85)) / 2;

  const segments: string[] = [];
  segments.push(`M ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`);

  for (let i = 1; i < leftPts.length - 1; i++) {
    const midX = (leftPts[i].x + leftPts[i + 1].x) / 2;
    const midY = (leftPts[i].y + leftPts[i + 1].y) / 2;
    segments.push(
      `Q ${leftPts[i].x.toFixed(2)} ${leftPts[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`
    );
  }
  const leftEnd = leftPts[leftPts.length - 1];
  const rightEnd = rightPts[rightPts.length - 1];
  segments.push(`L ${leftEnd.x.toFixed(2)} ${leftEnd.y.toFixed(2)}`);

  // Semicircle endcap
  segments.push(
    `A ${lastRadius.toFixed(2)} ${lastRadius.toFixed(2)} 0 0 1 ${rightEnd.x.toFixed(2)} ${rightEnd.y.toFixed(2)}`
  );

  for (let i = rightPts.length - 2; i >= 1; i--) {
    const midX = (rightPts[i].x + rightPts[i - 1].x) / 2;
    const midY = (rightPts[i].y + rightPts[i - 1].y) / 2;
    segments.push(
      `Q ${rightPts[i].x.toFixed(2)} ${rightPts[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`
    );
  }
  segments.push(`L ${rightPts[0].x.toFixed(2)} ${rightPts[0].y.toFixed(2)}`);

  // Semicircle startcap
  segments.push(
    `A ${firstRadius.toFixed(2)} ${firstRadius.toFixed(2)} 0 0 1 ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`
  );
  segments.push("Z");

  return segments.join(" ");
}

function distSqPointToSegment(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return (p.x - projX) ** 2 + (p.y - projY) ** 2;
}

function samplePathPoints(
  points: Array<{ x: number; y: number; pressure?: number }>,
  spacing = 3.5
): RawStrokePoint[] {
  if (points.length === 0) return [];
  const out: RawStrokePoint[] = [
    { x: points[0].x, y: points[0].y, pressure: points[0].pressure ?? 0.5 },
  ];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / spacing));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        pressure:
          (a.pressure ?? 0.5) + ((b.pressure ?? 0.5) - (a.pressure ?? 0.5)) * t,
      });
    }
  }
  return out;
}

function isPointHitByEraser(
  pt: { x: number; y: number },
  eraserPts: Array<{ x: number; y: number }>,
  radius: number
): boolean {
  const rSq = radius * radius;
  if (eraserPts.length === 1) {
    const e = eraserPts[0];
    return (pt.x - e.x) ** 2 + (pt.y - e.y) ** 2 <= rSq;
  }
  for (let i = 1; i < eraserPts.length; i++) {
    if (distSqPointToSegment(pt, eraserPts[i - 1], eraserPts[i]) <= rSq) {
      return true;
    }
  }
  return false;
}

function doesStrokeIntersectEraser(
  strokeElement: CanvasElement,
  eraserPts: Array<{ x: number; y: number }>,
  eraserRadius: number
): boolean {
  const { strokeWidth } = getStrokeContentAndStyle(strokeElement);
  const hitRadius = eraserRadius + strokeWidth * 0.45;

  let eMinX = Infinity;
  let eMinY = Infinity;
  let eMaxX = -Infinity;
  let eMaxY = -Infinity;
  for (const e of eraserPts) {
    if (e.x < eMinX) eMinX = e.x;
    if (e.y < eMinY) eMinY = e.y;
    if (e.x > eMaxX) eMaxX = e.x;
    if (e.y > eMaxY) eMaxY = e.y;
  }

  if (
    eMaxX + hitRadius < strokeElement.x ||
    eMinX - hitRadius > strokeElement.x + strokeElement.width ||
    eMaxY + hitRadius < strokeElement.y ||
    eMinY - hitRadius > strokeElement.y + strokeElement.height
  ) {
    return false;
  }

  const sampled = samplePathPoints(denormalizeStrokePoints(strokeElement), 4);
  return sampled.some((pt) => isPointHitByEraser(pt, eraserPts, hitRadius));
}

export function eraseStrokesWithStrokeMode(
  elements: CanvasElement[],
  eraserPts: Array<{ x: number; y: number }>,
  eraserRadius: number
): { nextElements: CanvasElement[]; changed: boolean } {
  let changed = false;
  const nextElements = elements.filter((el) => {
    if (el.type !== "stroke") return true;
    const hit = doesStrokeIntersectEraser(el, eraserPts, eraserRadius);
    if (hit) changed = true;
    return !hit;
  });
  return { nextElements, changed };
}

export function eraseStrokesWithPixelMode(
  elements: CanvasElement[],
  eraserPts: Array<{ x: number; y: number }>,
  eraserRadius: number
): { nextElements: CanvasElement[]; changed: boolean } {
  let changed = false;
  const nextElements: CanvasElement[] = [];

  for (const el of elements) {
    if (el.type !== "stroke") {
      nextElements.push(el);
      continue;
    }

    if (!doesStrokeIntersectEraser(el, eraserPts, eraserRadius)) {
      nextElements.push(el);
      continue;
    }

    const { tool, color, strokeWidth, opacity } = getStrokeContentAndStyle(el);
    const effectiveRadius = eraserRadius + strokeWidth * 0.25;
    const rawPts = denormalizeStrokePoints(el);
    const densePts = samplePathPoints(rawPts, 3);

    const survivingRuns: RawStrokePoint[][] = [];
    let currentRun: RawStrokePoint[] = [];

    for (const pt of densePts) {
      if (isPointHitByEraser(pt, eraserPts, effectiveRadius)) {
        if (currentRun.length >= 2) {
          survivingRuns.push(currentRun);
        }
        currentRun = [];
      } else {
        currentRun.push(pt);
      }
    }
    if (currentRun.length >= 2) {
      survivingRuns.push(currentRun);
    }

    changed = true;
    for (let i = 0; i < survivingRuns.length; i++) {
      // Decimate slightly if dense so persisted JSON stays compact
      const run = survivingRuns[i];
      const compact: RawStrokePoint[] = [];
      for (let j = 0; j < run.length; j++) {
        if (j === 0 || j === run.length - 1 || j % 2 === 0) {
          compact.push(run[j]);
        }
      }
      nextElements.push(
        createStrokeElement({
          pageId: el.pageId,
          tool,
          points: compact,
          color,
          strokeWidth,
          opacity: tool === "highlighter" ? opacity : undefined,
          zIndex: el.zIndex,
          id: i === 0 ? el.id : undefined,
        })
      );
    }
  }

  return { nextElements, changed };
}
