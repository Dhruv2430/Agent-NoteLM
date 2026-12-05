import crypto from "crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  db,
  notebookPages,
  notebooks,
  pageElements,
  type NotebookPageRow,
  type PageDimensions,
  type PageElementRow,
} from "@/db";
import { resolvePageTemplateId } from "@/lib/notebooks/catalog";
import type {
  CanvasElement,
  PageElementType,
  PagePaperFormat,
  WorkspacePage,
  WorkspacePageDimensions,
} from "@/lib/notebooks/workspace-types";

const ALLOWED_ELEMENT_TYPES = new Set<PageElementType>([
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
  "diagram",
]);

function normalizeDimensions(raw: PageDimensions | null | undefined): WorkspacePageDimensions {
  const format: PagePaperFormat = raw?.format === "letter" ? "letter" : "a4";
  const defaultWidth = format === "letter" ? 816 : 794;
  const defaultHeight = format === "letter" ? 1056 : 1123;
  return {
    format,
    width: typeof raw?.width === "number" && raw.width > 0 ? raw.width : defaultWidth,
    height: typeof raw?.height === "number" && raw.height > 0 ? raw.height : defaultHeight,
  };
}

export function serializePageElement(row: PageElementRow): CanvasElement {
  const safeType: PageElementType = ALLOWED_ELEMENT_TYPES.has(
    row.type as PageElementType
  )
    ? (row.type as PageElementType)
    : "text";

  return {
    id: row.id,
    pageId: row.pageId,
    type: safeType,
    x: row.x,
    y: row.y,
    width: row.width,
    height: row.height,
    zIndex: row.zIndex,
    rotation: row.rotation,
    style: row.style ?? {},
    content: row.content ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeNotebookPage(
  row: NotebookPageRow,
  elements: PageElementRow[]
): WorkspacePage {
  return {
    id: row.id,
    notebookId: row.notebookId,
    pageIndex: row.pageIndex,
    template: resolvePageTemplateId(row.template),
    dimensions: normalizeDimensions(row.dimensions),
    hasSampleContent: row.hasSampleContent,
    elements: elements.map(serializePageElement),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function loadNotebookWorkspace(params: {
  notebookId: string;
  userId: string;
}): Promise<{
  pages: WorkspacePage[];
  defaultTemplate: string;
} | null> {
  const [nb] = await db
    .select()
    .from(notebooks)
    .where(
      and(eq(notebooks.id, params.notebookId), eq(notebooks.userId, params.userId))
    )
    .limit(1);

  if (!nb) return null;

  let pageRows = await db
    .select()
    .from(notebookPages)
    .where(eq(notebookPages.notebookId, nb.id))
    .orderBy(asc(notebookPages.pageIndex));

  // Bootstrap initial 3 pages on first open if none exist yet in DB
  if (pageRows.length === 0) {
    const defaultTpl = resolvePageTemplateId(nb.defaultTemplate);
    const now = new Date();
    const initialRows = [0, 1, 2].map((idx) => ({
      id: crypto.randomUUID(),
      notebookId: nb.id,
      pageIndex: idx,
      template: defaultTpl,
      dimensions: { format: "a4" as const, width: 794, height: 1123 },
      hasSampleContent: idx === 0,
      createdAt: now,
      updatedAt: now,
    }));

    pageRows = await db
      .insert(notebookPages)
      .values(initialRows)
      .returning();
    pageRows.sort((a, b) => a.pageIndex - b.pageIndex);
  }

  const pageIds = pageRows.map((p) => p.id);
  const elementRows =
    pageIds.length > 0
      ? await db
          .select()
          .from(pageElements)
          .where(inArray(pageElements.pageId, pageIds))
          .orderBy(asc(pageElements.zIndex), asc(pageElements.createdAt))
      : [];

  const elementsByPage = new Map<string, PageElementRow[]>();
  for (const el of elementRows) {
    const list = elementsByPage.get(el.pageId) ?? [];
    list.push(el);
    elementsByPage.set(el.pageId, list);
  }

  const pages = pageRows.map((page) =>
    serializeNotebookPage(page, elementsByPage.get(page.id) ?? [])
  );

  return {
    pages,
    defaultTemplate: resolvePageTemplateId(nb.defaultTemplate),
  };
}

export interface WorkspaceBatchSavePayload {
  defaultTemplate?: string;
  pages: Array<{
    id: string;
    pageIndex: number;
    template: string;
    dimensions: WorkspacePageDimensions;
    hasSampleContent?: boolean;
    elements: Array<{
      id: string;
      type: PageElementType;
      x: number;
      y: number;
      width: number;
      height: number;
      zIndex: number;
      rotation: number;
      style: Record<string, unknown>;
      content: Record<string, unknown>;
    }>;
  }>;
  deletedPageIds?: string[];
  deletedElementIds?: string[];
}

export async function saveNotebookWorkspace(params: {
  notebookId: string;
  userId: string;
  payload: WorkspaceBatchSavePayload;
}): Promise<{ updatedAt: string } | null> {
  const [nb] = await db
    .select()
    .from(notebooks)
    .where(
      and(eq(notebooks.id, params.notebookId), eq(notebooks.userId, params.userId))
    )
    .limit(1);

  if (!nb) return null;

  const now = new Date();
  const { payload } = params;

  await db.transaction(async (tx) => {
    // Update notebook metadata (updatedAt and optionally defaultTemplate)
    const nextDefaultTemplate = payload.defaultTemplate
      ? resolvePageTemplateId(payload.defaultTemplate)
      : nb.defaultTemplate;

    await tx
      .update(notebooks)
      .set({
        defaultTemplate: nextDefaultTemplate,
        updatedAt: now,
      })
      .where(eq(notebooks.id, nb.id));

    // Verify incoming page IDs do not belong to another notebook
    const incomingPageIds = payload.pages.map((p) => p.id);
    if (incomingPageIds.length > 0) {
      const conflictingPages = await tx
        .select({ id: notebookPages.id, notebookId: notebookPages.notebookId })
        .from(notebookPages)
        .where(inArray(notebookPages.id, incomingPageIds));
      for (const row of conflictingPages) {
        if (row.notebookId !== nb.id) {
          throw new Error("Unauthorized page reference.");
        }
      }
    }

    // Fetch existing page IDs for ownership verification
    const existingPages = await tx
      .select({ id: notebookPages.id })
      .from(notebookPages)
      .where(eq(notebookPages.notebookId, nb.id));
    const existingPageIdSet = new Set(existingPages.map((p) => p.id));

    // Delete removed pages explicitly or any pages no longer in payload
    const incomingPageIdSet = new Set(incomingPageIds);
    const pagesToDelete = new Set<string>(
      (payload.deletedPageIds ?? []).filter((id) => existingPageIdSet.has(id))
    );
    for (const existingId of existingPageIdSet) {
      if (!incomingPageIdSet.has(existingId)) {
        pagesToDelete.add(existingId);
      }
    }

    if (pagesToDelete.size > 0) {
      await tx
        .delete(notebookPages)
        .where(
          and(
            eq(notebookPages.notebookId, nb.id),
            inArray(notebookPages.id, Array.from(pagesToDelete))
          )
        );
    }

    // Upsert pages
    for (const page of payload.pages) {
      const safeTemplate = resolvePageTemplateId(page.template);
      const safeDimensions = normalizeDimensions(page.dimensions);

      await tx
        .insert(notebookPages)
        .values({
          id: page.id,
          notebookId: nb.id,
          pageIndex: page.pageIndex,
          template: safeTemplate,
          dimensions: safeDimensions,
          hasSampleContent: Boolean(page.hasSampleContent),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: notebookPages.id,
          set: {
            pageIndex: page.pageIndex,
            template: safeTemplate,
            dimensions: safeDimensions,
            hasSampleContent: Boolean(page.hasSampleContent),
            updatedAt: now,
          },
        });
    }

    // Reconcile elements per active page
    const activePageIds = payload.pages.map((p) => p.id);
    const activePageIdSet = new Set(activePageIds);
    const existingElements =
      activePageIds.length > 0
        ? await tx
            .select({ id: pageElements.id, pageId: pageElements.pageId })
            .from(pageElements)
            .where(inArray(pageElements.pageId, activePageIds))
        : [];

    const incomingElementIds: string[] = [];
    for (const page of payload.pages) {
      for (const el of page.elements) {
        incomingElementIds.push(el.id);
      }
    }

    // Verify incoming element IDs do not collide with elements owned by other notebooks/pages
    if (incomingElementIds.length > 0) {
      const existingMatchingElements = await tx
        .select({ id: pageElements.id, pageId: pageElements.pageId })
        .from(pageElements)
        .where(inArray(pageElements.id, incomingElementIds));
      for (const row of existingMatchingElements) {
        if (!activePageIdSet.has(row.pageId)) {
          throw new Error("Unauthorized element reference.");
        }
      }
    }

    const incomingElementIdSet = new Set(incomingElementIds);

    const elementsToDelete = new Set<string>(
      (payload.deletedElementIds ?? []).filter((id) =>
        existingElements.some((e) => e.id === id)
      )
    );
    for (const existingEl of existingElements) {
      if (!incomingElementIdSet.has(existingEl.id)) {
        elementsToDelete.add(existingEl.id);
      }
    }

    if (elementsToDelete.size > 0) {
      await tx
        .delete(pageElements)
        .where(inArray(pageElements.id, Array.from(elementsToDelete)));
    }

    // Upsert all incoming elements
    for (const page of payload.pages) {
      for (const el of page.elements) {
        const safeType: PageElementType = ALLOWED_ELEMENT_TYPES.has(el.type)
          ? el.type
          : "text";

        await tx
          .insert(pageElements)
          .values({
            id: el.id,
            pageId: page.id,
            type: safeType,
            x: el.x,
            y: el.y,
            width: Math.max(12, el.width),
            height: Math.max(12, el.height),
            zIndex: Math.round(el.zIndex || 1),
            rotation: el.rotation || 0,
            style: el.style ?? {},
            content: el.content ?? {},
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: pageElements.id,
            set: {
              pageId: page.id,
              type: safeType,
              x: el.x,
              y: el.y,
              width: Math.max(12, el.width),
              height: Math.max(12, el.height),
              zIndex: Math.round(el.zIndex || 1),
              rotation: el.rotation || 0,
              style: el.style ?? {},
              content: el.content ?? {},
              updatedAt: now,
            },
          });
      }
    }
  });

  return { updatedAt: now.toISOString() };
}
