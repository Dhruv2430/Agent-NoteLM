"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Pin, Plus, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  findPageTemplate,
  getTemplateCategoryLabel,
} from "@/lib/notebooks/catalog";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { CreateNotebookDialog } from "@/components/notebook-shelf/create-notebook-dialog";
import {
  CreateNotebookPlaceholderCard,
  NotebookCard,
} from "@/components/notebook-shelf/notebook-card";
import {
  AccountSectionDialog,
  DeleteNotebookDialog,
  RenameNotebookDialog,
} from "@/components/notebook-shelf/shelf-dialogs";
import {
  ShelfHeader,
  type AccountDialogSection,
  type ShelfUser,
} from "@/components/notebook-shelf/shelf-header";

interface NotebookShelfProps {
  user: ShelfUser;
  initialNotebooks?: SerializedNotebook[];
}

type ShelfFilter = "all" | "pinned";

const EMPTY_NOTEBOOKS: SerializedNotebook[] = [];

export function NotebookShelf({
  user,
  initialNotebooks = EMPTY_NOTEBOOKS,
}: NotebookShelfProps) {
  const router = useRouter();
  const [notebooks, setNotebooks] =
    useState<SerializedNotebook[]>(initialNotebooks);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ShelfFilter>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [accountSection, setAccountSection] =
    useState<AccountDialogSection | null>(null);
  const [notebookToRename, setNotebookToRename] =
    useState<SerializedNotebook | null>(null);
  const [notebookToDelete, setNotebookToDelete] =
    useState<SerializedNotebook | null>(null);

  const initialKey = initialNotebooks
    .map((n) => `${n.id}:${n.title}:${n.updatedAt}`)
    .join("|");
  useEffect(() => {
    setNotebooks(initialNotebooks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasNotebooks = notebooks.length > 0;

  const filteredNotebooks = useMemo(() => {
    return notebooks.filter((notebook) => {
      if (activeFilter === "pinned" && !notebook.pinned) {
        return false;
      }
      if (!normalizedQuery) return true;
      const templateName = findPageTemplate(
        notebook.defaultTemplate
      ).name.toLowerCase();
      const categoryLabel = getTemplateCategoryLabel(
        notebook.templateCategory
      ).toLowerCase();
      return (
        notebook.title.toLowerCase().includes(normalizedQuery) ||
        templateName.includes(normalizedQuery) ||
        categoryLabel.includes(normalizedQuery)
      );
    });
  }, [notebooks, activeFilter, normalizedQuery]);

  function handleNotebookCreated(created: SerializedNotebook) {
    setNotebooks((prev) => [created, ...prev]);
    setActiveFilter("all");
    setSearchQuery("");
    router.push(`/notebooks/${created.id}`);
  }

  function handleOpenNotebook(notebook: SerializedNotebook) {
    router.push(`/notebooks/${notebook.id}`);
  }

  function handleNotebookRenamed(updated: SerializedNotebook) {
    setNotebooks((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    router.refresh();
  }

  function handleNotebookDeleted(deletedId: string) {
    setNotebooks((prev) => prev.filter((item) => item.id !== deletedId));
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#252923]">
      <ShelfHeader
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onCreateNotebookClick={() => setCreateDialogOpen(true)}
        onSelectAccountSection={setAccountSection}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-6 md:py-10 xl:px-10">
        {/* Main Area: Personalized Greeting */}
        <section className="flex flex-col justify-between gap-4 border-b border-[#E5E1D7] pb-6 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h1 className="text-[26px] leading-[1.2] font-semibold tracking-[-0.02em] text-[#252923] sm:text-[30px]">
              Welcome back, {user.name}
            </h1>
            <p className="text-sm leading-[1.55] text-[#62675F]">
              {hasNotebooks
                ? "Pick up where you left off or add a new notebook."
                : "Start your first notebook to capture notes, sketches, and research."}
            </p>
          </div>

          {hasNotebooks && (
            <div
              role="tablist"
              aria-label="Filter notebooks"
              className="inline-flex w-fit items-center gap-1 rounded-lg border border-[#E5E1D7] bg-[#FFFEFA] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === "all"}
                onClick={() => setActiveFilter("all")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-[140ms]",
                  activeFilter === "all"
                    ? "bg-[#DCE8E1] text-[#172F29]"
                    : "text-[#62675F] hover:text-[#252923]"
                )}
              >
                <BookOpen className="size-3.5" />
                <span>All notebooks ({notebooks.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === "pinned"}
                onClick={() => setActiveFilter("pinned")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-[140ms]",
                  activeFilter === "pinned"
                    ? "bg-[#DCE8E1] text-[#172F29]"
                    : "text-[#62675F] hover:text-[#252923]"
                )}
              >
                <Pin className="size-3.5" />
                <span>Pinned</span>
              </button>
            </div>
          )}
        </section>

        {/* Notebook Shelf */}
        <section aria-label="Notebook Shelf" className="pt-8">
          {!hasNotebooks ? (
            normalizedQuery ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] px-6 py-14 text-center">
                <span className="mb-3 flex size-11 items-center justify-center rounded-lg bg-[#F7F4EC] text-[#62675F]">
                  <SearchX className="size-5" />
                </span>
                <h2 className="text-base font-semibold text-[#252923]">
                  No notebooks to search yet
                </h2>
                <p className="mt-1 max-w-sm text-sm text-[#62675F]">
                  Your shelf doesn&apos;t have any notebooks matching{" "}
                  <span className="font-medium text-[#252923]">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </span>{" "}
                  yet. Create your first notebook to get started.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    onClick={() => setCreateDialogOpen(true)}
                    className="h-10 gap-2 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
                  >
                    <Plus className="size-4" />
                    <span>Add New Notebook</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSearchQuery("")}
                    className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-4 text-sm font-medium text-[#252923] hover:bg-[#F7F4EC]"
                  >
                    Clear search
                  </Button>
                </div>
              </div>
            ) : (
              /* New User Empty State: Placeholder Card + Editorial Invitation */
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                <div className="md:col-span-5 lg:col-span-4 xl:col-span-3">
                  <CreateNotebookPlaceholderCard
                    onClick={() => setCreateDialogOpen(true)}
                  />
                </div>

                <div className="space-y-4 md:col-span-7 lg:col-span-8 xl:col-span-9">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#23483D]">
                    <span className="size-1.5 rounded-full bg-[#D98252]" />
                    <span>Empty shelf</span>
                  </div>
                  <h2 className="font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.02em] text-[#172F29] sm:text-[40px]">
                    Your desk is ready for your first notebook.
                  </h2>
                  <p className="max-w-lg text-sm leading-[1.6] text-[#62675F]">
                    Keep reading notes, freeform sketches, sticky notes, and
                    research sources organized in one calm paper workspace.
                    Create a notebook to begin.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button
                      type="button"
                      onClick={() => setCreateDialogOpen(true)}
                      className="h-11 gap-2 rounded-lg bg-[#23483D] px-5 text-sm font-semibold text-[#FFFEFA] transition-colors duration-[140ms] hover:bg-[#172F29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
                    >
                      <Plus className="size-4 stroke-[2]" />
                      <span>Add New Notebook</span>
                    </Button>
                  </div>
                </div>
              </div>
            )
          ) : filteredNotebooks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] px-6 py-14 text-center">
              <span className="mb-3 flex size-11 items-center justify-center rounded-lg bg-[#F7F4EC] text-[#62675F]">
                <SearchX className="size-5" />
              </span>
              <h2 className="text-base font-semibold text-[#252923]">
                No matching notebooks
              </h2>
              <p className="mt-1 max-w-sm text-sm text-[#62675F]">
                No notebooks matched your current search or filter.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                }}
                className="mt-4 h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-4 text-sm font-medium text-[#252923] hover:bg-[#F7F4EC]"
              >
                Reset filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {!normalizedQuery && activeFilter === "all" && (
                <CreateNotebookPlaceholderCard
                  onClick={() => setCreateDialogOpen(true)}
                />
              )}
              {filteredNotebooks.map((notebook) => (
                <NotebookCard
                  key={notebook.id}
                  notebook={notebook}
                  onSelect={handleOpenNotebook}
                  onRename={setNotebookToRename}
                  onDelete={setNotebookToDelete}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <CreateNotebookDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={handleNotebookCreated}
      />

      <AccountSectionDialog
        section={accountSection}
        user={user}
        onOpenChange={(open) => {
          if (!open) setAccountSection(null);
        }}
      />

      <RenameNotebookDialog
        notebook={notebookToRename}
        onOpenChange={(open) => {
          if (!open) setNotebookToRename(null);
        }}
        onRenamed={handleNotebookRenamed}
      />

      <DeleteNotebookDialog
        notebook={notebookToDelete}
        onOpenChange={(open) => {
          if (!open) setNotebookToDelete(null);
        }}
        onDeleted={handleNotebookDeleted}
      />
    </div>
  );
}
