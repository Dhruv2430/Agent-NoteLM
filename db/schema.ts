import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export interface PageDimensions {
  format?: "a4" | "letter";
  width: number;
  height: number;
}

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  image: text("image"),
  emailVerified: boolean("email_verified").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const notebooks = pgTable(
  "notebooks",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    coverType: text("cover_type").default("preset").notNull(),
    coverPreset: text("cover_preset").default("forest-linen").notNull(),
    coverImageUrl: text("cover_image_url"),
    coverImageKey: text("cover_image_key"),
    templateCategory: text("template_category").default("basic").notNull(),
    defaultTemplate: text("default_template").default("blank").notNull(),
    pinned: boolean("pinned").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notebooks_user_id_idx").on(table.userId)]
);

export const notebookPages = pgTable(
  "notebook_pages",
  {
    id: text("id").primaryKey(),
    notebookId: text("notebook_id")
      .notNull()
      .references(() => notebooks.id, { onDelete: "cascade" }),
    pageIndex: integer("page_index").notNull(),
    template: text("template").default("blank").notNull(),
    dimensions: jsonb("dimensions")
      .$type<PageDimensions>()
      .default({ format: "a4", width: 794, height: 1123 })
      .notNull(),
    hasSampleContent: boolean("has_sample_content").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("notebook_pages_notebook_id_idx").on(table.notebookId),
    index("notebook_pages_order_idx").on(table.notebookId, table.pageIndex),
  ]
);

export const pageElements = pgTable(
  "page_elements",
  {
    id: text("id").primaryKey(),
    pageId: text("page_id")
      .notNull()
      .references(() => notebookPages.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    x: doublePrecision("x").notNull(),
    y: doublePrecision("y").notNull(),
    width: doublePrecision("width").notNull(),
    height: doublePrecision("height").notNull(),
    zIndex: integer("z_index").default(1).notNull(),
    rotation: doublePrecision("rotation").default(0).notNull(),
    style: jsonb("style").$type<Record<string, unknown>>().default({}).notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("page_elements_page_id_idx").on(table.pageId)]
);

export const notebooksRelations = relations(notebooks, ({ many }) => ({
  pages: many(notebookPages),
}));

export const notebookPagesRelations = relations(notebookPages, ({ one, many }) => ({
  notebook: one(notebooks, {
    fields: [notebookPages.notebookId],
    references: [notebooks.id],
  }),
  elements: many(pageElements),
}));

export const pageElementsRelations = relations(pageElements, ({ one }) => ({
  page: one(notebookPages, {
    fields: [pageElements.pageId],
    references: [notebookPages.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Notebook = typeof notebooks.$inferSelect;
export type NewNotebook = typeof notebooks.$inferInsert;
export type NotebookPageRow = typeof notebookPages.$inferSelect;
export type NewNotebookPageRow = typeof notebookPages.$inferInsert;
export type PageElementRow = typeof pageElements.$inferSelect;
export type NewPageElementRow = typeof pageElements.$inferInsert;
