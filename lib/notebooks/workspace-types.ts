import type { PageTemplateId } from "@/lib/notebooks/catalog";

export type WorkspacePageTemplate = PageTemplateId;

export type PagePaperFormat = "a4" | "letter";

export type WorkspacePrimaryTool =
  | "cursor"
  | "hand"
  | "ai-cursor"
  | "text"
  | "sticky-note"
  | "image-upload"
  | "file-upload";

export type WorkspaceDrawingTool =
  | "pen"
  | "pencil"
  | "highlighter"
  | "eraser"
  | "shapes"
  | "lasso";

export type ToolTrayDockPosition = "bottom" | "left" | "right";

export type StrokeToolKind = "pen" | "pencil" | "highlighter";

export type EraserMode = "stroke" | "pixel";

export type ShapeKind = "rectangle" | "ellipse" | "line" | "arrow";

export type StickyColorId = "yellow" | "blue" | "green" | "pink" | "purple";

export type ListKind = "bullet" | "numbered" | "checklist";

export type TextFontFamily = "handwriting" | "sans" | "serif" | "mono";

export const TEXT_FONT_OPTIONS: {
  id: TextFontFamily;
  label: string;
  cssFamily: string;
}[] = [
  {
    id: "handwriting",
    label: "Handwritten",
    cssFamily: "var(--font-caveat), cursive",
  },
  {
    id: "sans",
    label: "Clean Sans",
    cssFamily: "var(--font-inter), Arial, sans-serif",
  },
  {
    id: "serif",
    label: "Editorial Serif",
    cssFamily: "var(--font-instrument-serif), Georgia, serif",
  },
  {
    id: "mono",
    label: "Monospace",
    cssFamily: "var(--font-jetbrains-mono), monospace",
  },
];

export function resolveTextFontCss(family?: string): string {
  const found = TEXT_FONT_OPTIONS.find((f) => f.id === family);
  return found ? found.cssFamily : TEXT_FONT_OPTIONS[0].cssFamily;
}

export type PageElementType =
  | "text"
  | "sticky-note"
  | "shape"
  | "stroke"
  | "image"
  | "file"
  | "table"
  | "link"
  | "code"
  | "equation"
  | "list"
  | "diagram";

export interface TextElementContent {
  text: string;
}

export interface TextElementStyle {
  fontSize?: number;
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  fontFamily?: TextFontFamily;
  color?: string;
  lineHeight?: number;
}

export interface StickyNoteElementContent {
  text: string;
}

export interface StickyNoteElementStyle {
  color?: StickyColorId;
  fontFamily?: TextFontFamily;
}

export interface ShapeElementContent {
  shapeType: ShapeKind;
  startRel?: { x: number; y: number };
  endRel?: { x: number; y: number };
  label?: string;
  sublabel?: string;
}

export interface ShapeElementStyle {
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
  labelColor?: string;
}

export interface NormalizedStrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export interface StrokeElementContent {
  tool: StrokeToolKind;
  points: NormalizedStrokePoint[];
}

export interface StrokeElementStyle {
  color: string;
  strokeWidth: number;
  opacity?: number;
}

export interface PenToolSettings {
  color: string;
  thickness: number;
}

export interface PencilToolSettings {
  color: string;
  thickness: number;
}

export interface HighlighterToolSettings {
  color: string;
  thickness: number;
  opacity: number;
}

export interface EraserToolSettings {
  mode: EraserMode;
  thickness: number;
}

export interface ToolTraySettings {
  pen: PenToolSettings;
  pencil: PencilToolSettings;
  highlighter: HighlighterToolSettings;
  eraser: EraserToolSettings;
}

export const DEFAULT_TOOL_TRAY_SETTINGS: ToolTraySettings = {
  pen: { color: "#111827", thickness: 3 },
  pencil: { color: "#374151", thickness: 2.5 },
  highlighter: { color: "#FACC15", thickness: 18, opacity: 0.38 },
  eraser: { mode: "stroke", thickness: 18 },
};

export const PEN_COLOR_SWATCHES = [
  { hex: "#111827", label: "Ink Black" },
  { hex: "#1D4ED8", label: "Cobalt Blue" },
  { hex: "#DC2626", label: "Crimson" },
  { hex: "#059669", label: "Forest Green" },
  { hex: "#7C3AED", label: "Violet" },
  { hex: "#EA580C", label: "Terracotta" },
];

export const PENCIL_COLOR_SWATCHES = [
  { hex: "#374151", label: "Graphite" },
  { hex: "#111827", label: "Charcoal" },
  { hex: "#2563EB", label: "Blueprint Blue" },
  { hex: "#B91C1C", label: "Red Lead" },
  { hex: "#15803D", label: "Olive Lead" },
  { hex: "#9333EA", label: "Plum Lead" },
];

export const HIGHLIGHTER_COLOR_SWATCHES = [
  { hex: "#FACC15", label: "Sun Yellow" },
  { hex: "#4ADE80", label: "Mint Green" },
  { hex: "#38BDF8", label: "Sky Blue" },
  { hex: "#F472B6", label: "Blossom Pink" },
  { hex: "#FB923C", label: "Warm Apricot" },
  { hex: "#C084FC", label: "Soft Lavender" },
];

export const PEN_THICKNESS_OPTIONS = [1.5, 3, 5, 8];
export const PENCIL_THICKNESS_OPTIONS = [1.5, 2.5, 4, 6];
export const HIGHLIGHTER_THICKNESS_OPTIONS = [12, 18, 26, 36];
export const ERASER_THICKNESS_OPTIONS = [10, 18, 28, 42];

export interface ImageElementContent {
  key?: string;
  url: string;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  mimeType?: string;
}

export interface FileElementContent {
  key?: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export interface TableElementContent {
  rows: string[][];
}

export interface TableElementStyle {
  headerRow?: boolean;
}

export interface LinkElementContent {
  url: string;
  linkKind: "video" | "image" | "bookmark";
  title?: string;
  description?: string;
  domain?: string;
  favicon?: string | null;
  image?: string | null;
  embedUrl?: string | null;
  provider?: string | null;
}

export interface CodeElementContent {
  code: string;
  language: string;
}

export interface EquationElementContent {
  latex: string;
}

export interface ListItemData {
  id: string;
  text: string;
  checked?: boolean;
}

export interface ListElementContent {
  listType: ListKind;
  items: ListItemData[];
}

export interface DiagramElementContent {
  title?: string;
  mermaidCode: string;
}

export interface DiagramElementStyle {
  backgroundColor?: string;
  borderColor?: string;
}

export interface CanvasElement {
  id: string;
  pageId: string;
  type: PageElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  rotation: number;
  style: Record<string, unknown>;
  content: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkspacePageDimensions {
  format: PagePaperFormat;
  width: number;
  height: number;
}

export interface WorkspacePage {
  id: string;
  notebookId?: string;
  pageIndex: number;
  template: WorkspacePageTemplate;
  dimensions: WorkspacePageDimensions;
  hasSampleContent?: boolean;
  elements: CanvasElement[];
  createdAt?: string;
  updatedAt?: string;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export const STICKY_NOTE_COLORS: {
  id: StickyColorId;
  label: string;
  swatch: string;
  lightBg: string;
  lightBorder: string;
  lightText: string;
  darkBg: string;
  darkBorder: string;
  darkText: string;
}[] = [
  {
    id: "yellow",
    label: "Yellow",
    swatch: "#FDE047",
    lightBg: "bg-[#FEF9C3]",
    lightBorder: "border-[#FDE047]",
    lightText: "text-[#422006]",
    darkBg: "dark:bg-amber-950/85",
    darkBorder: "dark:border-amber-700/80",
    darkText: "dark:text-amber-100",
  },
  {
    id: "blue",
    label: "Blue",
    swatch: "#93C5FD",
    lightBg: "bg-[#DBEAFE]",
    lightBorder: "border-[#93C5FD]",
    lightText: "text-[#1E3A8A]",
    darkBg: "dark:bg-blue-950/85",
    darkBorder: "dark:border-blue-700/80",
    darkText: "dark:text-blue-100",
  },
  {
    id: "green",
    label: "Green",
    swatch: "#86EFAC",
    lightBg: "bg-[#DCFCE7]",
    lightBorder: "border-[#86EFAC]",
    lightText: "text-[#14532D]",
    darkBg: "dark:bg-emerald-950/85",
    darkBorder: "dark:border-emerald-700/80",
    darkText: "dark:text-emerald-100",
  },
  {
    id: "pink",
    label: "Pink",
    swatch: "#F9A8D4",
    lightBg: "bg-[#FCE7F3]",
    lightBorder: "border-[#F9A8D4]",
    lightText: "text-[#831843]",
    darkBg: "dark:bg-pink-950/85",
    darkBorder: "dark:border-pink-700/80",
    darkText: "dark:text-pink-100",
  },
  {
    id: "purple",
    label: "Purple",
    swatch: "#D8B4FE",
    lightBg: "bg-[#F3E8FF]",
    lightBorder: "border-[#D8B4FE]",
    lightText: "text-[#4C1D95]",
    darkBg: "dark:bg-purple-950/85",
    darkBorder: "dark:border-purple-700/80",
    darkText: "dark:text-purple-100",
  },
];

export const SHAPE_STROKE_COLORS = [
  { id: "#111827", label: "Ink Black" },
  { id: "#4F46E5", label: "Indigo" },
  { id: "#2563EB", label: "Blue" },
  { id: "#059669", label: "Emerald" },
  { id: "#DC2626", label: "Crimson" },
  { id: "#D97706", label: "Amber" },
];

export const SHAPE_FILL_COLORS = [
  { id: "transparent", label: "No Fill" },
  { id: "#EEF2FF", label: "Soft Indigo" },
  { id: "#DBEAFE", label: "Soft Blue" },
  { id: "#DCFCE7", label: "Soft Green" },
  { id: "#FEF9C3", label: "Soft Yellow" },
  { id: "#FCE7F3", label: "Soft Pink" },
];
