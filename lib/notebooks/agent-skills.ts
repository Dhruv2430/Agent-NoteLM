export interface NotebookAgentSkill {
  id: string;
  name: string;
  description: string;
  triggers: string[];
  instructions: string;
}

export const NOTEBOOK_AGENT_SKILLS: NotebookAgentSkill[] = [
  {
    id: "sketchnote-illustrator",
    name: "Visual Sketchnote Illustrator",
    description:
      "Creates colorful, handwritten sketchnote pages combining visual diagrams, labeled drawing shapes, arrows, and color-coded sticky takeaways.",
    triggers: [
      "sketchnote",
      "illustrat",
      "visual notes",
      "study guide",
      "brainstorm",
      "design principles",
      "concept map",
    ],
    instructions: [
      "SKILL ACTIVE: Visual Sketchnote Illustrator",
      "- Compose an expressive, colorful notebook spread inspired by hand-drawn sketchnotes:",
      "  1. Start with a bold handwritten banner title (`add_element` with `type: \"text\"`, `fontFamily: \"handwriting\"`, `fontSize: 26`, `fontWeight: \"bold\"`, `color: \"#172F29\"`).",
      "  2. Pick colored section headings (`fontSize: 20`, `fontWeight: \"bold\"`, using distinct ink colors like `#4F46E5`, `#059669`, `#D97706`, `#2563EB`).",
      "  3. Use `draw_diagram` with rich, non-flowchart Mermaid formats (`mindmap`, `sequenceDiagram` with colored `rect rgb(...)` bands, `timeline`, `stateDiagram-v2`, `erDiagram`, `quadrantChart`, `pie`, OR colorful `flowchart` using vibrant `classDef` fills + `subgraph` groups).",
      "  4. Pair diagrams with proper canvas drawing elements (`add_element` with `type: \"shape\"` rectangles/ellipses/arrows using varied pastel `fillColor` + vivid `strokeColor` and clear `label`/`sublabel`, plus colorful `sticky-note` key callouts).",
      "  5. Keep all text notes in `handwriting` font (`fontFamily: \"handwriting\"`). If content extends past one page, continue seamlessly — pages automatically overflow without cutting diagrams.",
    ].join("\n"),
  },
  {
    id: "diagram-architect",
    name: "Multi-Style Diagram Architect",
    description:
      "Selects the clearest visual diagram syntax (`mindmap`, `sequenceDiagram`, `architecture`, `stateDiagram-v2`, `erDiagram`, `timeline`, `quadrantChart`, or color-styled `classDef` diagrams) instead of defaulting to monochrome flowcharts.",
    triggers: [
      "diagram",
      "flowchart",
      "sequence",
      "mindmap",
      "mind map",
      "architecture",
      "timeline",
      "state",
      "entity",
      "er",
      "chart",
      "draw",
      "pipeline",
      "cycle",
    ],
    instructions: [
      "SKILL ACTIVE: Multi-Style Diagram Architect",
      "- NEVER default to plain monochrome flowcharts when another visual form explains the topic better:",
      "  * Concept hierarchy / brainstorming / overview -> `mindmap`",
      "  * API / Auth / Frontend-Backend-DB interactions -> `sequenceDiagram` (declare `actor`/`participant`, enable `autonumber`, use `alt`/`else`, `loop`, `Note`, and colored `rect rgb(238, 242, 255)` / `rect rgb(220, 252, 231)` blocks)",
      "  * Lifecycle / states / transitions -> `stateDiagram-v2`",
      "  * Schemas / tables / relationships -> `erDiagram` or `classDiagram`",
      "  * Steps over time / roadmap -> `timeline` or `journey`",
      "  * Priority / matrix / proportions -> `quadrantChart` or `pie`",
      "  * Component architecture -> colorful `flowchart` / `block-beta` using `subgraph`s AND explicit `classDef` colors (`#EEF2FF`/`#4F46E5`, `#DCFCE7`/`#059669`, `#FEF3C7`/`#D97706`, `#DBEAFE`/`#2563EB`, `#FCE7F3`/`#DB2777`).",
      "- Quote any label containing spaces/parentheses/colons (`A[\"Step 1: Init (Auth)\"]`).",
      "- Include an explanatory handwritten takeaway note (`explanation` on `draw_diagram` or a `sticky-note` via `add_element`) beside/below the diagram.",
    ].join("\n"),
  },
  {
    id: "handwritten-study-notes",
    name: "Handwritten Study Notes Builder",
    description:
      "Turns PDFs, lectures, or prompts into clean handwritten-style notebook notes with clear visual hierarchy, checklists, tables, and sticky-note recaps.",
    triggers: [
      "make notes",
      "study notes",
      "summarize",
      "summary",
      "notes",
      "explain",
      "checklist",
      "outline",
      "template",
    ],
    instructions: [
      "SKILL ACTIVE: Handwritten Study Notes Builder",
      "- Write all text blocks, headings, and lists in handwritten style (`fontFamily: \"handwriting\"`) at clean readable sizes (`19px` body, `22–26px` headings).",
      "- Structure notes cleanly into thematic sections with bulleted/checklist `list` blocks, structured `table` comparisons when contrasting items, and at least one colored `sticky-note` recap (`yellow`, `blue`, `green`, `pink`, or `purple`).",
      "- Match the active page template (`lined` text alignment above 32px rules, or exact template zones for `cornell-notes`, `study-notes`, `technical-notes`, etc.) and let long multi-section notes continue naturally onto the next page.",
    ].join("\n"),
  },
];

export function getSkillById(skillId: string): NotebookAgentSkill | undefined {
  return NOTEBOOK_AGENT_SKILLS.find((s) => s.id === skillId);
}

export function selectActiveSkillsForRequest(params: {
  userText: string;
  mode: "chat" | "write";
  wantsDiagram: boolean;
  requestedSkillId?: string;
}): NotebookAgentSkill[] {
  const chosen: NotebookAgentSkill[] = [];
  const addUnique = (skill: NotebookAgentSkill | undefined) => {
    if (skill && !chosen.some((s) => s.id === skill.id)) {
      chosen.push(skill);
    }
  };

  if (params.requestedSkillId) {
    addUnique(getSkillById(params.requestedSkillId));
  }

  const lower = params.userText.toLowerCase();
  for (const skill of NOTEBOOK_AGENT_SKILLS) {
    if (skill.triggers.some((kw) => lower.includes(kw))) {
      addUnique(skill);
    }
  }

  if (params.wantsDiagram) {
    addUnique(getSkillById("diagram-architect"));
    if (/\b(note|study|explain|illustrat|concept|sketchnote|visual)\b/i.test(lower)) {
      addUnique(getSkillById("sketchnote-illustrator"));
    }
  } else if (params.mode === "write" && chosen.length === 0) {
    addUnique(getSkillById("handwritten-study-notes"));
  }

  return chosen.slice(0, 2);
}

export function formatSkillsCatalogForPrompt(): string {
  return NOTEBOOK_AGENT_SKILLS.map(
    (s) => `- \`${s.id}\`: ${s.description}`
  ).join("\n");
}
