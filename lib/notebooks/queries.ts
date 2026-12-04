import crypto from "crypto";
import { and, desc, eq } from "drizzle-orm";
import { db, notebooks, type Notebook } from "@/db";
import {
  resolveCoverPresetId,
  findPageTemplate,
  type CoverPresetId,
  type PageTemplateId,
  type TemplateCategoryId,
} from "@/lib/notebooks/catalog";

export interface SerializedNotebook {
  id: string;
  userId: string;
  title: string;
  coverType: "preset" | "custom";
  coverPreset: CoverPresetId;
  coverImageUrl: string | null;
  coverImageKey: string | null;
  templateCategory: TemplateCategoryId;
  defaultTemplate: PageTemplateId;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export function serializeNotebook(row: Notebook): SerializedNotebook {
  const validPreset = resolveCoverPresetId(row.coverPreset);
  const matchedTemplate = findPageTemplate(row.defaultTemplate);

  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    coverType: row.coverType === "custom" ? "custom" : "preset",
    coverPreset: validPreset,
    coverImageUrl: row.coverImageUrl ?? null,
    coverImageKey: row.coverImageKey ?? null,
    templateCategory: matchedTemplate.category,
    defaultTemplate: matchedTemplate.id,
    pinned: row.pinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listUserNotebooks(
  userId: string
): Promise<SerializedNotebook[]> {
  const rows = await db
    .select()
    .from(notebooks)
    .where(eq(notebooks.userId, userId))
    .orderBy(desc(notebooks.pinned), desc(notebooks.updatedAt));

  return rows.map(serializeNotebook);
}

export async function getUserNotebookById(params: {
  id: string;
  userId: string;
}): Promise<SerializedNotebook | null> {
  const [row] = await db
    .select()
    .from(notebooks)
    .where(and(eq(notebooks.id, params.id), eq(notebooks.userId, params.userId)))
    .limit(1);

  return row ? serializeNotebook(row) : null;
}

export async function createUserNotebook(params: {
  userId: string;
  title: string;
  coverType: "preset" | "custom";
  coverPreset: CoverPresetId;
  coverImageUrl: string | null;
  coverImageKey: string | null;
  templateCategory: TemplateCategoryId;
  defaultTemplate: PageTemplateId;
}): Promise<SerializedNotebook> {
  const now = new Date();
  const [inserted] = await db
    .insert(notebooks)
    .values({
      id: crypto.randomUUID(),
      userId: params.userId,
      title: params.title,
      coverType: params.coverType,
      coverPreset: params.coverPreset,
      coverImageUrl: params.coverImageUrl,
      coverImageKey: params.coverImageKey,
      templateCategory: params.templateCategory,
      defaultTemplate: params.defaultTemplate,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return serializeNotebook(inserted);
}

export async function renameUserNotebook(params: {
  id: string;
  userId: string;
  title: string;
}): Promise<SerializedNotebook | null> {
  const [updated] = await db
    .update(notebooks)
    .set({
      title: params.title,
      updatedAt: new Date(),
    })
    .where(and(eq(notebooks.id, params.id), eq(notebooks.userId, params.userId)))
    .returning();

  return updated ? serializeNotebook(updated) : null;
}

export async function deleteUserNotebook(params: {
  id: string;
  userId: string;
}): Promise<SerializedNotebook | null> {
  const [deleted] = await db
    .delete(notebooks)
    .where(and(eq(notebooks.id, params.id), eq(notebooks.userId, params.userId)))
    .returning();

  return deleted ? serializeNotebook(deleted) : null;
}
