import { z } from "zod";
import { PAGE_TEMPLATES } from "@/lib/notebooks/catalog";

export const pageElementTypeSchema = z.enum([
  "text",
  "sticky-note",
  "shape",
  "stroke",
  "image",
  "file",
  "table",
  "link",
  "code",
  "equation",
  "list",
]);

export const stickyColorSchema = z.enum([
  "yellow",
  "blue",
  "green",
  "pink",
  "purple",
]);

export const shapeKindSchema = z.enum([
  "rectangle",
  "ellipse",
  "line",
  "arrow",
]);

export const listKindSchema = z.enum(["bullet", "numbered", "checklist"]);

export const fontWeightSchema = z.enum([
  "normal",
  "medium",
  "semibold",
  "bold",
]);

export const textContentSchema = z.object({
  text: z.string(),
});

export const textStyleSchema = z.object({
  fontSize: z.number().min(10).max(48).optional(),
  fontWeight: fontWeightSchema.optional(),
  color: z.string().optional(),
});

export const stickyNoteContentSchema = z.object({
  text: z.string(),
});

export const stickyNoteStyleSchema = z.object({
  color: stickyColorSchema.optional(),
});

export const relativePointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export const shapeContentSchema = z.object({
  shapeType: shapeKindSchema,
  startRel: relativePointSchema.optional(),
  endRel: relativePointSchema.optional(),
});

export const shapeStyleSchema = z.object({
  strokeColor: z.string().optional(),
  fillColor: z.string().optional(),
  strokeWidth: z.number().min(1).max(12).optional(),
});

export const tableContentSchema = z.object({
  rows: z.array(z.array(z.string())).min(1),
});

export const tableStyleSchema = z.object({
  headerRow: z.boolean().optional(),
});

export const codeContentSchema = z.object({
  code: z.string(),
  language: z.string().default("typescript"),
});

export const equationContentSchema = z.object({
  latex: z.string(),
});

export const listItemSchema = z.object({
  id: z.string().optional(),
  text: z.string(),
  checked: z.boolean().optional(),
});

export const listContentSchema = z.object({
  listType: listKindSchema,
  items: z.array(listItemSchema).min(1),
});

export const linkContentSchema = z.object({
  url: z.string(),
  linkKind: z.enum(["video", "image", "bookmark"]).default("bookmark"),
  title: z.string().optional(),
  description: z.string().optional(),
  domain: z.string().optional(),
  favicon: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  embedUrl: z.string().nullable().optional(),
  provider: z.string().nullable().optional(),
});

export const pageTemplateIdSchema = z.enum(
  PAGE_TEMPLATES.map((t) => t.id) as [string, ...string[]]
);

/**
 * Tool schema: add_element
 * Adds a structured canvas element to a page in free space (or specified coordinates).
 */
export const addElementToolSchema = z.object({
  pageId: z
    .string()
    .optional()
    .describe(
      "Target page ID. Omit to add to the current active page (or the page just created)."
    ),
  type: z
    .enum([
      "text",
      "sticky-note",
      "list",
      "table",
      "code",
      "equation",
      "shape",
    ])
    .describe("Kind of notebook element to add."),
  x: z
    .number()
    .optional()
    .describe("Optional X coordinate on the page (0..pageWidth)."),
  y: z
    .number()
    .optional()
    .describe("Optional Y coordinate on the page (0..pageHeight)."),
  width: z.number().min(20).max(760).optional(),
  height: z.number().min(20).max(1000).optional(),
  // Text & sticky note fields
  text: z
    .string()
    .optional()
    .describe("Text body for 'text' or 'sticky-note' elements."),
  fontSize: z.number().min(10).max(40).optional(),
  fontWeight: fontWeightSchema.optional(),
  stickyColor: stickyColorSchema
    .optional()
    .describe("Sticky note color: yellow, blue, green, pink, or purple."),
  // List fields
  listType: listKindSchema
    .optional()
    .describe("List style: bullet, numbered, or checklist."),
  items: z
    .array(
      z.object({
        text: z.string(),
        checked: z.boolean().optional(),
      })
    )
    .optional()
    .describe("Items for 'list' elements."),
  // Table fields
  rows: z
    .array(z.array(z.string()))
    .optional()
    .describe("2D array of cell strings for 'table' (first row is header)."),
  // Code fields
  code: z.string().optional().describe("Source code for 'code' elements."),
  language: z
    .string()
    .optional()
    .describe("Programming language (typescript, python, bash, sql, json, etc.)."),
  // Equation fields
  latex: z
    .string()
    .optional()
    .describe("LaTeX expression for 'equation' elements."),
  // Shape fields
  shapeType: shapeKindSchema
    .optional()
    .describe("Shape kind for 'shape': rectangle, ellipse, line, or arrow."),
  strokeColor: z.string().optional(),
  fillColor: z.string().optional(),
  strokeWidth: z.number().min(1).max(10).optional(),
  startRel: relativePointSchema.optional(),
  endRel: relativePointSchema.optional(),
  diagramGroup: z
    .string()
    .optional()
    .describe(
      "Optional group ID when placing multiple connected shapes/labels together as one diagram."
    ),
});

/**
 * Tool schema: update_element
 * Updates an existing element's content, style, position, or dimensions.
 */
export const updateElementToolSchema = z.object({
  elementId: z.string().describe("Exact ID of the element to update."),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().min(20).max(780).optional(),
  height: z.number().min(20).max(1080).optional(),
  text: z.string().optional(),
  fontSize: z.number().min(10).max(40).optional(),
  fontWeight: fontWeightSchema.optional(),
  stickyColor: stickyColorSchema.optional(),
  listType: listKindSchema.optional(),
  items: z
    .array(
      z.object({
        id: z.string().optional(),
        text: z.string(),
        checked: z.boolean().optional(),
      })
    )
    .optional(),
  rows: z.array(z.array(z.string())).optional(),
  code: z.string().optional(),
  language: z.string().optional(),
  latex: z.string().optional(),
  strokeColor: z.string().optional(),
  fillColor: z.string().optional(),
  strokeWidth: z.number().min(1).max(10).optional(),
});

/**
 * Tool schema: delete_element
 * Deletes an element from the notebook by its ID.
 */
export const deleteElementToolSchema = z.object({
  elementId: z.string().describe("Exact ID of the element to delete."),
});

/**
 * Tool schema: create_page
 * Creates a new page in the notebook and optionally sets its template and heading.
 */
export const createPageToolSchema = z.object({
  template: z
    .string()
    .optional()
    .describe(
      "Page template ID (e.g. blank, lined, grid, dot-grid, cornell, weekly-planner, daily-planner, storyboard)."
    ),
  title: z
    .string()
    .optional()
    .describe("Optional heading text to place at the top of the new page."),
  afterPageId: z
    .string()
    .optional()
    .describe("Optional page ID after which to insert. Omit to append at end."),
});

/**
 * Tool schema: change_page_template
 * Updates a page's background template.
 */
export const changePageTemplateToolSchema = z.object({
  pageId: z.string().optional().describe("Target page ID (defaults to active page)."),
  template: z.string().describe("Template ID to apply to the page."),
});

/**
 * Tool schema: read_page
 * Reads elements from any page in the notebook by page number (1-based) or page ID.
 */
export const readPageToolSchema = z.object({
  pageNumber: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("1-based page number to inspect."),
  pageId: z.string().optional().describe("Page ID to inspect."),
});

export type AddElementToolInput = z.infer<typeof addElementToolSchema>;
export type UpdateElementToolInput = z.infer<typeof updateElementToolSchema>;
export type DeleteElementToolInput = z.infer<typeof deleteElementToolSchema>;
export type CreatePageToolInput = z.infer<typeof createPageToolSchema>;
export type ChangePageTemplateToolInput = z.infer<typeof changePageTemplateToolSchema>;
export type ReadPageToolInput = z.infer<typeof readPageToolSchema>;

export type AgentWriteToolCall =
  | { id: string; name: "add_element"; input: AddElementToolInput }
  | { id: string; name: "update_element"; input: UpdateElementToolInput }
  | { id: string; name: "delete_element"; input: DeleteElementToolInput }
  | { id: string; name: "create_page"; input: CreatePageToolInput }
  | { id: string; name: "change_page_template"; input: ChangePageTemplateToolInput };

function zodToToolParameters(schema: z.ZodType): Record<string, unknown> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  const rest = { ...jsonSchema };
  delete rest.$schema;
  return rest;
}

export function getReadOnlyToolDefinitions() {
  return [
    {
      type: "function" as const,
      function: {
        name: "read_page",
        description:
          "Read the contents and elements of any page in this notebook by pageNumber (1-based) or pageId.",
        parameters: zodToToolParameters(readPageToolSchema),
      },
    },
  ];
}

export function getAgentToolDefinitions() {
  return [
    {
      type: "function" as const,
      function: {
        name: "add_element",
        description:
          "Add a new element (text, sticky-note, list, table, code, equation, or shape) to the notebook page. New elements are automatically placed in free non-overlapping space if coordinates collide or are omitted.",
        parameters: zodToToolParameters(addElementToolSchema),
      },
    },
    {
      type: "function" as const,
      function: {
        name: "update_element",
        description:
          "Update an existing element on the page by elementId (edit text, checklist items, table rows, code, equation, colors, or size/position).",
        parameters: zodToToolParameters(updateElementToolSchema),
      },
    },
    {
      type: "function" as const,
      function: {
        name: "delete_element",
        description: "Delete an existing element by its elementId.",
        parameters: zodToToolParameters(deleteElementToolSchema),
      },
    },
    {
      type: "function" as const,
      function: {
        name: "create_page",
        description:
          "Create a new page in the notebook with an optional template and heading.",
        parameters: zodToToolParameters(createPageToolSchema),
      },
    },
    {
      type: "function" as const,
      function: {
        name: "change_page_template",
        description:
          "Change the template of a page (e.g. blank, lined, grid, dot-grid, cornell).",
        parameters: zodToToolParameters(changePageTemplateToolSchema),
      },
    },
    {
      type: "function" as const,
      function: {
        name: "read_page",
        description:
          "Read the contents and elements of another page in this notebook by pageNumber (1-based) or pageId.",
        parameters: zodToToolParameters(readPageToolSchema),
      },
    },
  ];
}

export function parseAgentToolCall(
  id: string,
  name: string,
  rawArgs: unknown
): { ok: true; call: AgentWriteToolCall } | { ok: false; error: string } {
  const args =
    typeof rawArgs === "string"
      ? (() => {
          try {
            return JSON.parse(rawArgs) as unknown;
          } catch {
            return null;
          }
        })()
      : rawArgs;

  if (!args || typeof args !== "object") {
    return { ok: false, error: `Invalid JSON arguments for tool ${name}` };
  }

  const normalizedArgs = { ...(args as Record<string, unknown>) };
  if (Array.isArray(normalizedArgs.items)) {
    normalizedArgs.items = normalizedArgs.items.map((it) =>
      typeof it === "string" ? { text: it, checked: false } : it
    );
  }

  switch (name) {
    case "add_element": {
      const res = addElementToolSchema.safeParse(normalizedArgs);
      return res.success
        ? { ok: true, call: { id, name, input: res.data } }
        : { ok: false, error: res.error.message };
    }
    case "update_element": {
      const res = updateElementToolSchema.safeParse(normalizedArgs);
      return res.success
        ? { ok: true, call: { id, name, input: res.data } }
        : { ok: false, error: res.error.message };
    }
    case "delete_element": {
      const res = deleteElementToolSchema.safeParse(args);
      return res.success
        ? { ok: true, call: { id, name, input: res.data } }
        : { ok: false, error: res.error.message };
    }
    case "create_page": {
      const res = createPageToolSchema.safeParse(args);
      return res.success
        ? { ok: true, call: { id, name, input: res.data } }
        : { ok: false, error: res.error.message };
    }
    case "change_page_template": {
      const res = changePageTemplateToolSchema.safeParse(args);
      return res.success
        ? { ok: true, call: { id, name, input: res.data } }
        : { ok: false, error: res.error.message };
    }
    default:
      return { ok: false, error: `Unsupported write tool: ${name}` };
  }
}
