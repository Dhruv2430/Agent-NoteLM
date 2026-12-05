import type { PageTemplateId } from "@/lib/notebooks/catalog";

export interface TemplateZone {
  id: string;
  label: string;
  keywords: string[];
  x: number;
  y: number;
  width: number;
  maxY: number;
}

export interface TemplateLayoutSpec {
  id: PageTemplateId;
  /** Default content margin X */
  marginX: number;
  /** Default content start Y */
  startY: number;
  /** Default element width */
  defaultWidth: number;
  /** Vertical baseline grid step (32px for lined, 20px for grid/dotted) */
  snapYStep?: number;
  /** Base offset for Y snapping */
  snapYOffset?: number;
  /** Horizontal snap step (20px for grid/dotted) */
  snapXStep?: number;
  /** Recommended line height in px for text elements */
  lineHeightPx?: number;
  /** Structured zones on the page for section-aware placement */
  zones: TemplateZone[];
  /** Instructions sent to the AI so replies & tool calls match this template */
  aiFormatPrompt: string;
}

/**
 * Lined paper in page-template-surface.tsx:
 * - Red margin at x = 72px
 * - Ruled lines every 32px starting at backgroundPosition y = 24px -> lines at y = 56, 88, 120, 152...
 * Placing text top at y = 58 + 32*k with fontSize 15px, lineHeight 32px, paddingTop 4px
 * puts line 1 baseline around y ~ 82px (just above the 88px line), line 2 ~ 114px (above 120px), etc.
 */
export const LINED_STEP_PX = 32;
export const LINED_FIRST_ELEMENT_Y = 58;
export const LINED_MARGIN_X = 84;

export function snapYToLinedGrid(y: number): number {
  if (y <= LINED_FIRST_ELEMENT_Y) return LINED_FIRST_ELEMENT_Y;
  const k = Math.ceil((y - LINED_FIRST_ELEMENT_Y) / LINED_STEP_PX);
  return LINED_FIRST_ELEMENT_Y + k * LINED_STEP_PX;
}

export function snapValueToGrid(val: number, step: number, offset = 0): number {
  const k = Math.ceil((val - offset) / step);
  return offset + k * step;
}

export function getTemplateLayoutSpec(
  template: PageTemplateId,
  pageWidth = 794,
  pageHeight = 1123
): TemplateLayoutSpec {
  const safeW = Math.max(400, pageWidth);
  const safeH = Math.max(600, pageHeight);

  switch (template) {
    case "lined":
      return {
        id: "lined",
        marginX: LINED_MARGIN_X,
        startY: LINED_FIRST_ELEMENT_Y,
        defaultWidth: Math.min(640, safeW - LINED_MARGIN_X - 44),
        snapYStep: LINED_STEP_PX,
        snapYOffset: LINED_FIRST_ELEMENT_Y,
        lineHeightPx: LINED_STEP_PX,
        zones: [],
        aiFormatPrompt:
          `Template is "Lined" (ruled notebook paper with red left margin at x=72 and horizontal lines every 32px). ` +
          `Format notes cleanly as concise headings, paragraphs, and bullet lists. In Write mode, use x=${LINED_MARGIN_X} (to the right of the red margin) and width=${Math.min(640, safeW - LINED_MARGIN_X - 44)}. Text elements automatically align above the ruled lines.`,
      };

    case "grid":
      return {
        id: "grid",
        marginX: 40,
        startY: 60,
        defaultWidth: Math.min(600, safeW - 80),
        snapXStep: 20,
        snapYStep: 20,
        snapYOffset: 60,
        zones: [],
        aiFormatPrompt:
          `Template is "Grid" (20px square graph paper). Great for structured tables, equations, technical notes, and diagrams snapped to 20px intervals.`,
      };

    case "dotted":
      return {
        id: "dotted",
        marginX: 50,
        startY: 70,
        defaultWidth: Math.min(580, safeW - 100),
        snapXStep: 20,
        snapYStep: 20,
        snapYOffset: 50,
        zones: [],
        aiFormatPrompt:
          `Template is "Dotted" (20px dot grid for bullet journaling). Prefer clean headings, bullet/checklist lists, and compact callout sticky notes.`,
      };

    case "cornell-notes":
      return {
        id: "cornell-notes",
        marginX: 295,
        startY: 160,
        defaultWidth: 440,
        zones: [
          {
            id: "cues",
            label: "Cues & Questions",
            keywords: ["cue", "question", "prompt", "keyword", "recall"],
            x: 56,
            y: 160,
            width: 205,
            maxY: safeH - 190,
          },
          {
            id: "notes",
            label: "Detailed Notes",
            keywords: ["detail", "note", "main", "lecture", "concept", "explanation", "example"],
            x: 295,
            y: 160,
            width: 440,
            maxY: safeH - 190,
          },
          {
            id: "summary",
            label: "Summary",
            keywords: ["summary", "recap", "takeaway", "conclusion"],
            x: 72,
            y: safeH - 140,
            width: safeW - 144,
            maxY: safeH - 55,
          },
        ],
        aiFormatPrompt:
          `Template is "Cornell Notes" with 3 fixed zones:\n` +
          `1. Left Cues & Questions column (x=56, y=160..${safeH - 190}, width=205)\n` +
          `2. Right Detailed Notes column (x=295, y=160..${safeH - 190}, width=440)\n` +
          `3. Bottom Summary box (x=72, y=${safeH - 140}..${safeH - 55}, width=${safeW - 144})\n` +
          `Always structure your response with "## Cues & Questions", "## Detailed Notes", and "## Summary" sections (and in Write mode place elements into those exact zone coordinates).`,
      };

    case "study-notes":
      return {
        id: "study-notes",
        marginX: 295,
        startY: 165,
        defaultWidth: 440,
        zones: [
          {
            id: "objectives",
            label: "Learning Objectives",
            keywords: ["objective", "goal", "learn"],
            x: 68,
            y: 175,
            width: 185,
            maxY: 325,
          },
          {
            id: "vocabulary",
            label: "Key Vocabulary",
            keywords: ["vocab", "term", "definition", "glossary", "key word"],
            x: 68,
            y: 365,
            width: 185,
            maxY: safeH - 205,
          },
          {
            id: "notes",
            label: "Structured Notes & Examples",
            keywords: ["note", "example", "concept", "explanation", "detail"],
            x: 295,
            y: 165,
            width: 440,
            maxY: safeH - 205,
          },
          {
            id: "recap",
            label: "Recap & Key Takeaways",
            keywords: ["recap", "takeaway", "summary", "conclusion"],
            x: 72,
            y: safeH - 165,
            width: safeW - 144,
            maxY: safeH - 65,
          },
        ],
        aiFormatPrompt:
          `Template is "Study Notes" with 4 fixed zones:\n` +
          `1. Learning Objectives (top-left: x=68, y=175, width=185)\n` +
          `2. Key Vocabulary (bottom-left: x=68, y=365, width=185)\n` +
          `3. Structured Notes & Examples (main right: x=295, y=165, width=440)\n` +
          `4. Recap & Key Takeaways (bottom box: x=72, y=${safeH - 165}, width=${safeW - 144})\n` +
          `Structure your response into "## Learning Objectives", "## Key Vocabulary", "## Structured Notes & Examples", and "## Recap & Key Takeaways".`,
      };

    case "daily-planner":
      return {
        id: "daily-planner",
        marginX: 56,
        startY: 170,
        defaultWidth: 360,
        zones: [
          {
            id: "schedule",
            label: "Time Schedule",
            keywords: ["schedule", "time", "agenda", "timeline", "hour", "morning", "afternoon"],
            x: 56,
            y: 170,
            width: 360,
            maxY: safeH - 85,
          },
          {
            id: "priorities",
            label: "Top 3 Priorities",
            keywords: ["priorit", "top 3", "focus", "important"],
            x: 458,
            y: 175,
            width: 270,
            maxY: 360,
          },
          {
            id: "todos",
            label: "To-Do List",
            keywords: ["to-do", "todo", "task", "checklist", "action"],
            x: 458,
            y: 395,
            width: 270,
            maxY: 730,
          },
          {
            id: "notes",
            label: "Notes & Reflections",
            keywords: ["note", "reflection", "review", "journal", "summary"],
            x: 458,
            y: 765,
            width: 270,
            maxY: safeH - 85,
          },
        ],
        aiFormatPrompt:
          `Template is "Daily Planner" with 4 zones:\n` +
          `1. Time Schedule (left: x=56, y=170, width=360)\n` +
          `2. Top 3 Priorities (top-right: x=458, y=175, width=270)\n` +
          `3. To-Do List (mid-right: x=458, y=395, width=270)\n` +
          `4. Notes & Reflections (bottom-right: x=458, y=765, width=270)\n` +
          `Format your response into "## Time Schedule", "## Top 3 Priorities", "## To-Do List", and "## Notes & Reflections".`,
      };

    case "weekly-planner":
      return {
        id: "weekly-planner",
        marginX: 68,
        startY: 175,
        defaultWidth: 315,
        zones: [
          { id: "monday", label: "Monday", keywords: ["mon"], x: 68, y: 175, width: 315, maxY: 365 },
          { id: "tuesday", label: "Tuesday", keywords: ["tue"], x: 412, y: 175, width: 315, maxY: 365 },
          { id: "wednesday", label: "Wednesday", keywords: ["wed"], x: 68, y: 400, width: 315, maxY: 590 },
          { id: "thursday", label: "Thursday", keywords: ["thu"], x: 412, y: 400, width: 315, maxY: 590 },
          { id: "friday", label: "Friday", keywords: ["fri"], x: 68, y: 625, width: 315, maxY: 815 },
          { id: "saturday", label: "Saturday", keywords: ["sat"], x: 412, y: 625, width: 315, maxY: 815 },
          { id: "sunday", label: "Sunday", keywords: ["sun"], x: 68, y: 850, width: 315, maxY: safeH - 80 },
          { id: "goals", label: "Weekly Goals & Notes", keywords: ["goal", "weekly", "note", "summary"], x: 412, y: 850, width: 315, maxY: safeH - 80 },
        ],
        aiFormatPrompt:
          `Template is "Weekly Planner" (2-column grid for Monday–Sunday plus Weekly Goals & Notes). Organize output by day headings ("## Monday", "## Tuesday", ..., "## Weekly Goals & Notes").`,
      };

    case "monthly-planner":
      return {
        id: "monthly-planner",
        marginX: 68,
        startY: 880,
        defaultWidth: 315,
        zones: [
          {
            id: "goals",
            label: "Monthly Goals",
            keywords: ["goal", "target", "focus"],
            x: 68,
            y: 880,
            width: 315,
            maxY: safeH - 75,
          },
          {
            id: "milestones",
            label: "Key Milestones",
            keywords: ["milestone", "deadline", "deliverable", "event"],
            x: 412,
            y: 880,
            width: 315,
            maxY: safeH - 75,
          },
        ],
        aiFormatPrompt:
          `Template is "Monthly Planner" (calendar grid top + "## Monthly Goals" bottom-left x=68, y=880 and "## Key Milestones" bottom-right x=412, y=880). Structure notes into Monthly Goals and Key Milestones.`,
      };

    case "content-planner":
      return {
        id: "content-planner",
        marginX: 66,
        startY: 185,
        defaultWidth: 205,
        zones: [
          { id: "ideas", label: "Ideas & Hooks", keywords: ["idea", "hook", "topic", "draft"], x: 66, y: 185, width: 205, maxY: safeH - 85 },
          { id: "production", label: "In Production", keywords: ["progress", "production", "writing", "filming"], x: 295, y: 185, width: 205, maxY: safeH - 85 },
          { id: "published", label: "Ready / Published", keywords: ["ready", "publish", "done", "ship"], x: 524, y: 185, width: 205, maxY: safeH - 85 },
        ],
        aiFormatPrompt:
          `Template is "Content Planner" with 3 columns: "## Ideas & Hooks" (x=66, w=205), "## In Production" (x=295, w=205), "## Ready / Published" (x=524, w=205), y=185..${safeH - 85}.`,
      };

    case "brainstorm":
      return {
        id: "brainstorm",
        marginX: 72,
        startY: 185,
        defaultWidth: 235,
        zones: [
          { id: "context", label: "Problem & Context", keywords: ["problem", "context", "why"], x: 72, y: 185, width: 235, maxY: 390 },
          { id: "directions", label: "Key Directions", keywords: ["direction", "idea", "solution", "approach"], x: 488, y: 185, width: 235, maxY: 390 },
          { id: "risks", label: "Risks & Questions", keywords: ["risk", "question", "challenge", "blocker"], x: 72, y: 805, width: 235, maxY: safeH - 80 },
          { id: "actions", label: "Actionable Next Steps", keywords: ["action", "next", "step", "todo"], x: 488, y: 805, width: 235, maxY: safeH - 80 },
        ],
        aiFormatPrompt:
          `Template is "Brainstorm" (mind map with Core Idea in center x=282..512, y=450..620 and 4 corner branch cards: "## Problem & Context" top-left, "## Key Directions" top-right, "## Risks & Questions" bottom-left, "## Actionable Next Steps" bottom-right). Avoid the center node when placing elements.`,
      };

    case "idea-journal":
      return {
        id: "idea-journal",
        marginX: 68,
        startY: 180,
        defaultWidth: 315,
        zones: [
          { id: "spark1", label: "Spark #1", keywords: ["1", "first", "spark"], x: 68, y: 180, width: 315, maxY: 430 },
          { id: "spark2", label: "Spark #2", keywords: ["2", "second"], x: 412, y: 180, width: 315, maxY: 430 },
          { id: "spark3", label: "Spark #3", keywords: ["3", "third"], x: 68, y: 470, width: 315, maxY: 720 },
          { id: "spark4", label: "Spark #4", keywords: ["4", "fourth"], x: 412, y: 470, width: 315, maxY: 720 },
        ],
        aiFormatPrompt:
          `Template is "Idea Journal" (2x3 grid of Idea Spark cards). Structure ideas into concise numbered Spark cards ("## Spark #1", "## Spark #2", etc.).`,
      };

    case "research":
      return {
        id: "research",
        marginX: 68,
        startY: 170,
        defaultWidth: 315,
        zones: [
          { id: "hypothesis", label: "Research Question / Hypothesis", keywords: ["question", "hypothesis", "goal"], x: 72, y: 175, width: safeW - 144, maxY: 265 },
          { id: "sources", label: "Sources & Citations", keywords: ["source", "citation", "reference", "paper"], x: 68, y: 315, width: 315, maxY: safeH - 200 },
          { id: "findings", label: "Findings & Evidence", keywords: ["finding", "evidence", "result", "data", "analysis"], x: 412, y: 315, width: 315, maxY: safeH - 200 },
          { id: "conclusions", label: "Conclusions & Next Experiments", keywords: ["conclusion", "next", "summary", "experiment"], x: 72, y: safeH - 165, width: safeW - 144, maxY: safeH - 65 },
        ],
        aiFormatPrompt:
          `Template is "Research" with 4 fixed zones:\n` +
          `1. Research Question / Hypothesis (top banner: x=72, y=175, width=${safeW - 144})\n` +
          `2. Sources & Citations (mid-left: x=68, y=315, width=315)\n` +
          `3. Findings & Evidence (mid-right: x=412, y=315, width=315)\n` +
          `4. Conclusions & Next Experiments (bottom: x=72, y=${safeH - 165}, width=${safeW - 144})\n` +
          `Organize responses using those exact 4 section headings.`,
      };

    case "project-plan":
      return {
        id: "project-plan",
        marginX: 66,
        startY: 170,
        defaultWidth: 205,
        zones: [
          { id: "milestones", label: "Milestones & Timeline", keywords: ["milestone", "timeline", "phase", "roadmap"], x: 68, y: 175, width: safeW - 136, maxY: 410 },
          { id: "backlog", label: "Backlog", keywords: ["backlog", "todo", "planned"], x: 66, y: 470, width: 205, maxY: safeH - 80 },
          { id: "in-progress", label: "In Progress", keywords: ["progress", "active", "doing"], x: 295, y: 470, width: 205, maxY: safeH - 80 },
          { id: "done", label: "Done", keywords: ["done", "complete", "shipped"], x: 524, y: 470, width: 205, maxY: safeH - 80 },
        ],
        aiFormatPrompt:
          `Template is "Project Plan" with "## Milestones & Timeline" (top table/list x=68, y=175, w=${safeW - 136}) and 3 task board columns below: "## Backlog" (x=66, w=205), "## In Progress" (x=295, w=205), "## Done" (x=524, w=205), y=470..${safeH - 80}.`,
      };

    case "technical-notes":
      return {
        id: "technical-notes",
        marginX: 68,
        startY: 175,
        defaultWidth: safeW - 136,
        zones: [
          { id: "context", label: "System Context & Constraints", keywords: ["context", "constraint", "overview", "architecture"], x: 68, y: 175, width: safeW - 136, maxY: 360 },
          { id: "code", label: "Code / Schema", keywords: ["code", "schema", "api", "snippet", "implementation"], x: 68, y: 400, width: safeW - 136, maxY: 660 },
          { id: "decisions", label: "Key Decisions", keywords: ["decision", "choice", "adr"], x: 68, y: 710, width: 315, maxY: safeH - 80 },
          { id: "tradeoffs", label: "Trade-offs & Follow-ups", keywords: ["trade", "risk", "follow", "next", "caveat"], x: 412, y: 710, width: 315, maxY: safeH - 80 },
        ],
        aiFormatPrompt:
          `Template is "Technical Notes" with 4 zones:\n` +
          `1. System Context & Constraints (top: x=68, y=175, width=${safeW - 136})\n` +
          `2. Code / Schema snippet (middle: x=68, y=400, width=${safeW - 136})\n` +
          `3. Key Decisions (bottom-left: x=68, y=710, width=315)\n` +
          `4. Trade-offs & Follow-ups (bottom-right: x=412, y=710, width=315)\n` +
          `Format responses with "## System Context & Constraints", fenced code block, "## Key Decisions", and "## Trade-offs & Follow-ups".`,
      };

    case "blank":
    default:
      return {
        id: "blank",
        marginX: 44,
        startY: 48,
        defaultWidth: Math.min(580, safeW - 88),
        zones: [],
        aiFormatPrompt: `Template is "Blank" (freeform canvas).`,
      };
  }
}

export function matchTemplateZone(
  spec: TemplateLayoutSpec,
  headingOrText: string,
  elementType: string
): TemplateZone | null {
  if (spec.zones.length === 0) return null;
  const lower = headingOrText.toLowerCase();

  for (const zone of spec.zones) {
    if (zone.keywords.some((kw) => lower.includes(kw))) {
      return zone;
    }
  }

  // Type-based zone match (e.g. code -> Technical Notes code zone, table -> Project Plan milestones)
  if (elementType === "code") {
    const codeZone = spec.zones.find((z) => z.id === "code");
    if (codeZone) return codeZone;
  }
  if (elementType === "table" && spec.id === "project-plan") {
    const mZone = spec.zones.find((z) => z.id === "milestones");
    if (mZone) return mZone;
  }

  return null;
}
