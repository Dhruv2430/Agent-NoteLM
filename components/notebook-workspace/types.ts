import {
  findPageTemplate,
  PAGE_TEMPLATES,
  resolvePageTemplateId,
  TEMPLATE_CATEGORIES,
  type PageTemplateId,
} from "@/lib/notebooks/catalog";

export type WorkspacePageTemplate = PageTemplateId;

export {
  findPageTemplate,
  PAGE_TEMPLATES,
  resolvePageTemplateId,
  TEMPLATE_CATEGORIES,
};

export type WorkspacePrimaryTool =
  | "cursor"
  | "ai-cursor"
  | "text"
  | "sticky-note"
  | "image-upload"
  | "file-upload";

export type WorkspaceDrawingTool =
  | "pen"
  | "highlighter"
  | "eraser"
  | "shapes"
  | "lasso";

export type SwatchColorId = "black" | "blue" | "red";

export type PagePaperFormat = "a4" | "letter";

export interface WorkspacePage {
  id: string;
  template: WorkspacePageTemplate;
  hasSampleContent?: boolean;
}

export const SWATCH_COLORS: {
  id: SwatchColorId;
  label: string;
  hex: string;
}[] = [
  { id: "black", label: "Black ink", hex: "#111827" },
  { id: "blue", label: "Blue ink", hex: "#2563EB" },
  { id: "red", label: "Red ink", hex: "#DC2626" },
];

export const PAPER_DIMENSIONS: Record<
  PagePaperFormat,
  { label: string; width: number; height: number; detail: string }
> = {
  a4: {
    label: "A4 Portrait",
    width: 794,
    height: 1123,
    detail: "794 × 1123 px (210 × 297 mm)",
  },
  letter: {
    label: "US Letter",
    width: 816,
    height: 1056,
    detail: "816 × 1056 px (8.5 × 11 in)",
  },
};

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.0;
export const ZOOM_STEP = 0.1;

export function resolveInitialWorkspaceTemplate(
  defaultTemplate: string | null | undefined
): WorkspacePageTemplate {
  return resolvePageTemplateId(defaultTemplate);
}
