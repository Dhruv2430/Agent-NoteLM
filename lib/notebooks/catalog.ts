export type CoverPresetId =
  | "aurora"
  | "ocean"
  | "sunset"
  | "forest"
  | "amber"
  | "midnight"
  | "lavender"
  | "rose"
  | "mint"
  | "cobalt"
  | "citrus"
  | "berry"
  | "coral"
  | "graphite"
  | "lagoon"
  | "ember";

export interface CoverPreset {
  id: CoverPresetId;
  name: string;
  gradient: string;
  spineColor: string;
  pattern:
    | "smooth"
    | "waves"
    | "checker"
    | "dots"
    | "grid"
    | "stripes"
    | "curves"
    | "glow"
    | "circles";
  patternOpacity?: number;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: "aurora",
    name: "Aurora",
    gradient: "linear-gradient(145deg, #6D28D9 0%, #7C3AED 45%, #A855F7 100%)",
    spineColor: "#4C1D95",
    pattern: "smooth",
  },
  {
    id: "ocean",
    name: "Ocean",
    gradient: "linear-gradient(145deg, #06B6D4 0%, #0D9488 55%, #0F766E 100%)",
    spineColor: "#115E59",
    pattern: "waves",
  },
  {
    id: "sunset",
    name: "Sunset",
    gradient: "linear-gradient(145deg, #EC4899 0%, #F43F5E 50%, #FB7185 100%)",
    spineColor: "#BE123C",
    pattern: "smooth",
  },
  {
    id: "forest",
    name: "Forest",
    gradient: "linear-gradient(145deg, #065F46 0%, #059669 60%, #10B981 100%)",
    spineColor: "#064E3B",
    pattern: "checker",
  },
  {
    id: "amber",
    name: "Amber",
    gradient: "linear-gradient(145deg, #EA580C 0%, #F59E0B 55%, #FBBF24 100%)",
    spineColor: "#9A3412",
    pattern: "dots",
  },
  {
    id: "midnight",
    name: "Midnight",
    gradient: "linear-gradient(145deg, #111827 0%, #1F2937 55%, #374151 100%)",
    spineColor: "#030712",
    pattern: "grid",
  },
  {
    id: "lavender",
    name: "Lavender",
    gradient: "linear-gradient(145deg, #A78BFA 0%, #8B5CF6 55%, #C4B5FD 100%)",
    spineColor: "#6D28D9",
    pattern: "waves",
  },
  {
    id: "rose",
    name: "Rose",
    gradient: "linear-gradient(145deg, #FB7185 0%, #F43F5E 55%, #FDA4AF 100%)",
    spineColor: "#BE123C",
    pattern: "stripes",
  },
  {
    id: "mint",
    name: "Mint",
    gradient: "linear-gradient(145deg, #10B981 0%, #34D399 55%, #6EE7B7 100%)",
    spineColor: "#047857",
    pattern: "dots",
  },
  {
    id: "cobalt",
    name: "Cobalt",
    gradient: "linear-gradient(145deg, #1D4ED8 0%, #2563EB 55%, #3B82F6 100%)",
    spineColor: "#1E3A8A",
    pattern: "curves",
  },
  {
    id: "citrus",
    name: "Citrus",
    gradient: "linear-gradient(145deg, #F59E0B 0%, #F97316 55%, #FACC15 100%)",
    spineColor: "#B45309",
    pattern: "stripes",
  },
  {
    id: "berry",
    name: "Berry",
    gradient: "linear-gradient(145deg, #A21CAF 0%, #C026D3 50%, #7E22CE 100%)",
    spineColor: "#701A75",
    pattern: "glow",
  },
  {
    id: "coral",
    name: "Coral",
    gradient: "linear-gradient(145deg, #FB923C 0%, #F97316 50%, #FDBA74 100%)",
    spineColor: "#C2410C",
    pattern: "circles",
  },
  {
    id: "graphite",
    name: "Graphite",
    gradient: "linear-gradient(145deg, #27272A 0%, #52525B 55%, #71717A 100%)",
    spineColor: "#18181B",
    pattern: "checker",
  },
  {
    id: "lagoon",
    name: "Lagoon",
    gradient: "linear-gradient(145deg, #0284C7 0%, #0EA5E9 50%, #2563EB 100%)",
    spineColor: "#075985",
    pattern: "grid",
  },
  {
    id: "ember",
    name: "Ember",
    gradient: "linear-gradient(145deg, #991B1B 0%, #DC2626 55%, #EF4444 100%)",
    spineColor: "#7F1D1D",
    pattern: "dots",
  },
];

const LEGACY_PRESET_MAP: Record<string, CoverPresetId> = {
  "forest-linen": "forest",
  "botanical-press": "mint",
  "archival-cream": "lavender",
  "terracotta-studio": "coral",
  "midnight-pine": "midnight",
  "ochre-sketchbook": "amber",
  "blueprint-grid": "lagoon",
  "editorial-spine": "graphite",
  "sunlit-notes": "citrus",
};

export type TemplateCategoryId =
  | "basic"
  | "planners"
  | "creators"
  | "learning"
  | "developers";

export type PageTemplateId =
  | "blank"
  | "lined"
  | "grid"
  | "dotted"
  | "daily-planner"
  | "weekly-planner"
  | "monthly-planner"
  | "content-planner"
  | "brainstorm"
  | "idea-journal"
  | "study-notes"
  | "cornell-notes"
  | "research"
  | "project-plan"
  | "technical-notes";

export interface TemplateCategory {
  id: TemplateCategoryId;
  label: string;
}

export interface PageTemplate {
  id: PageTemplateId;
  category: TemplateCategoryId;
  name: string;
  description: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  { id: "basic", label: "Basic" },
  { id: "planners", label: "Planners" },
  { id: "creators", label: "Creators" },
  { id: "learning", label: "Learning" },
  { id: "developers", label: "Developers" },
];

export const PAGE_TEMPLATES: PageTemplate[] = [
  // Basic
  {
    id: "blank",
    category: "basic",
    name: "Blank",
    description: "A clean page with no guides",
  },
  {
    id: "lined",
    category: "basic",
    name: "Lined",
    description: "Ruled lines for writing",
  },
  {
    id: "grid",
    category: "basic",
    name: "Grid",
    description: "Squares for sketches and tables",
  },
  {
    id: "dotted",
    category: "basic",
    name: "Dotted",
    description: "Dot grid for bullet journaling",
  },

  // Planners
  {
    id: "daily-planner",
    category: "planners",
    name: "Daily planner",
    description: "Schedule, priorities and to-dos",
  },
  {
    id: "weekly-planner",
    category: "planners",
    name: "Weekly planner",
    description: "Seven days at a glance",
  },
  {
    id: "monthly-planner",
    category: "planners",
    name: "Monthly planner",
    description: "Calendar grid with goals",
  },

  // Creators
  {
    id: "content-planner",
    category: "creators",
    name: "Content planner",
    description: "Ideas, platforms and status",
  },
  {
    id: "brainstorm",
    category: "creators",
    name: "Brainstorm",
    description: "Mind map around one idea",
  },
  {
    id: "idea-journal",
    category: "creators",
    name: "Idea journal",
    description: "Capture sparks as cards",
  },

  // Learning
  {
    id: "study-notes",
    category: "learning",
    name: "Study notes",
    description: "Headings, key points, recap",
  },
  {
    id: "cornell-notes",
    category: "learning",
    name: "Cornell notes",
    description: "Cues, notes and summary",
  },
  {
    id: "research",
    category: "learning",
    name: "Research",
    description: "Question, sources, findings",
  },

  // Developers
  {
    id: "project-plan",
    category: "developers",
    name: "Project plan",
    description: "Milestones and a task board",
  },
  {
    id: "technical-notes",
    category: "developers",
    name: "Technical notes",
    description: "Context, code and decisions",
  },
];

const LEGACY_TEMPLATE_MAP: Record<string, PageTemplateId> = {
  "content-planning": "content-planner",
  brainstorming: "brainstorm",
  "project-planning": "project-plan",
};

export function resolveCoverPresetId(
  id: string | null | undefined
): CoverPresetId {
  if (!id) return "aurora";
  const mapped = LEGACY_PRESET_MAP[id] ?? id;
  return (
    COVER_PRESETS.find((preset) => preset.id === mapped)?.id ?? "aurora"
  );
}

export function findCoverPreset(id: string | null | undefined): CoverPreset {
  const resolved = resolveCoverPresetId(id);
  return (
    COVER_PRESETS.find((preset) => preset.id === resolved) ?? COVER_PRESETS[0]
  );
}

export function resolvePageTemplateId(
  id: string | null | undefined
): PageTemplateId {
  if (!id) return "blank";
  const mapped = LEGACY_TEMPLATE_MAP[id] ?? id;
  return (
    PAGE_TEMPLATES.find((template) => template.id === mapped)?.id ?? "blank"
  );
}

export function findPageTemplate(
  id: string | null | undefined
): PageTemplate {
  const resolved = resolvePageTemplateId(id);
  return (
    PAGE_TEMPLATES.find((template) => template.id === resolved) ??
    PAGE_TEMPLATES[0]
  );
}

export function getTemplateCategoryLabel(
  categoryId: string | null | undefined
): string {
  return (
    TEMPLATE_CATEGORIES.find((category) => category.id === categoryId)?.label ??
    "Basic"
  );
}
