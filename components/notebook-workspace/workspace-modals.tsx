"use client";

import React, { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Copy01Icon,
  InformationCircleIcon,
  LayoutTemplateIcon,
  Pdf01Icon,
  Settings01Icon,
  Share08Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TemplatePreview } from "@/components/notebook-shelf/template-preview";
import type { TemplateCategoryId } from "@/lib/notebooks/catalog";
import { cn } from "@/lib/utils";
import {
  findPageTemplate,
  PAGE_TEMPLATES,
  PAPER_DIMENSIONS,
  TEMPLATE_CATEGORIES,
  type PagePaperFormat,
  type WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";

export type WorkspaceModalType =
  | "share"
  | "export-pdf"
  | "page-setup"
  | "notebook-info"
  | "change-template"
  | null;

type CategoryFilter = "all" | TemplateCategoryId;

interface WorkspaceModalsProps {
  activeModal: WorkspaceModalType;
  onClose: () => void;
  notebookId: string;
  notebookTitle: string;
  totalPages: number;
  activePageNumber: number;
  defaultTemplate: WorkspacePageTemplate;
  onChangeDefaultTemplate: (template: WorkspacePageTemplate) => void;
  targetPageTemplate: WorkspacePageTemplate;
  targetPageNumber: number;
  onSelectTargetPageTemplate: (template: WorkspacePageTemplate) => void;
  paperFormat: PagePaperFormat;
  onChangePaperFormat: (format: PagePaperFormat) => void;
  createdAt?: string;
  updatedAt?: string;
  onNotify: (message: string) => void;
}

export function WorkspaceModals({
  activeModal,
  onClose,
  notebookId,
  notebookTitle,
  totalPages,
  activePageNumber,
  defaultTemplate,
  onChangeDefaultTemplate,
  targetPageTemplate,
  targetPageNumber,
  onSelectTargetPageTemplate,
  paperFormat,
  onChangePaperFormat,
  createdAt,
  updatedAt,
  onNotify,
}: WorkspaceModalsProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [linkAccess, setLinkAccess] = useState<"restricted" | "view">("view");
  const [exportRange, setExportRange] = useState<"all" | "current">("all");
  const [includeGridLines, setIncludeGridLines] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/notebooks/${notebookId}`
      : `https://inkfolio.app/notebooks/${notebookId}`;

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; still show UI feedback
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function handleExportPdf() {
    onClose();
    onNotify(
      exportRange === "all"
        ? `Prepared PDF export (${totalPages} ${totalPages === 1 ? "page" : "pages"})`
        : `Prepared PDF export (Page ${activePageNumber})`
    );
  }

  const templateGroups = useMemo(() => {
    if (categoryFilter === "all") {
      return TEMPLATE_CATEGORIES.map((category) => ({
        category,
        templates: PAGE_TEMPLATES.filter((t) => t.category === category.id),
      }));
    }
    const category =
      TEMPLATE_CATEGORIES.find((c) => c.id === categoryFilter) ??
      TEMPLATE_CATEGORIES[0];
    return [
      {
        category,
        templates: PAGE_TEMPLATES.filter((t) => t.category === category.id),
      },
    ];
  }, [categoryFilter]);

  const formattedCreated = formatDateLabel(createdAt);
  const formattedUpdated = formatDateLabel(updatedAt);
  const isWideModal =
    activeModal === "page-setup" || activeModal === "change-template";

  return (
    <Dialog
      open={activeModal !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={cn(
          "rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 text-[#111827] shadow-xl ring-0",
          isWideModal ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:outline-none"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.8} />
        </button>

        {/* 1. Share Modal */}
        {activeModal === "share" && (
          <>
            <DialogHeader className="gap-1.5 pr-8">
              <div className="flex items-center gap-2 text-[#4F46E5]">
                <HugeiconsIcon icon={Share08Icon} size={16} strokeWidth={2} />
                <span className="text-xs font-semibold tracking-wide uppercase">
                  Share Notebook
                </span>
              </div>
              <DialogTitle className="text-lg font-semibold text-[#111827]">
                {notebookTitle}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Control who can access this workspace and copy a direct link.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111827]">
                  Access level
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLinkAccess("restricted")}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-all",
                      linkAccess === "restricted"
                        ? "border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F8F9FA]"
                    )}
                  >
                    <p className="text-xs font-semibold text-[#111827]">
                      Private
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      Only you can open
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkAccess("view")}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-all",
                      linkAccess === "view"
                        ? "border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F8F9FA]"
                    )}
                  >
                    <p className="text-xs font-semibold text-[#111827]">
                      Anyone with link
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      Can view pages
                    </p>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#111827]">
                  Notebook link
                </span>
                <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-1.5 pl-3">
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#6B7280]">
                    {shareUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#4338CA]"
                  >
                    <HugeiconsIcon
                      icon={copiedLink ? Tick02Icon : Copy01Icon}
                      size={14}
                      strokeWidth={2}
                    />
                    <span>{copiedLink ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
              >
                Done
              </button>
            </DialogFooter>
          </>
        )}

        {/* 2. Export as PDF Modal */}
        {activeModal === "export-pdf" && (
          <>
            <DialogHeader className="gap-1.5 pr-8">
              <div className="flex items-center gap-2 text-[#4F46E5]">
                <HugeiconsIcon icon={Pdf01Icon} size={16} strokeWidth={2} />
                <span className="text-xs font-semibold tracking-wide uppercase">
                  Export as PDF
                </span>
              </div>
              <DialogTitle className="text-lg font-semibold text-[#111827]">
                Download printable notebook
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Choose which pages and background styles to include in your PDF.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111827]">
                  Page range
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExportRange("all")}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-all",
                      exportRange === "all"
                        ? "border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F8F9FA]"
                    )}
                  >
                    <p className="text-xs font-semibold text-[#111827]">
                      All pages
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      {totalPages} {totalPages === 1 ? "page" : "pages"}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportRange("current")}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-all",
                      exportRange === "current"
                        ? "border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F8F9FA]"
                    )}
                  >
                    <p className="text-xs font-semibold text-[#111827]">
                      Current page
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      Page {activePageNumber}
                    </p>
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-3.5 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#111827]">
                    Include page templates
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Render ruled lines, grids, planners, and layouts
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={includeGridLines}
                  onChange={(e) => setIncludeGridLines(e.target.checked)}
                  className="size-4 accent-[#4F46E5]"
                />
              </label>
            </div>

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                <HugeiconsIcon icon={Pdf01Icon} size={15} strokeWidth={1.9} />
                <span>Export PDF</span>
              </button>
            </DialogFooter>
          </>
        )}

        {/* 3. Page Setup Modal (All 15 templates + Paper format) */}
        {activeModal === "page-setup" && (
          <>
            <DialogHeader className="gap-1.5 pr-8">
              <div className="flex items-center gap-2 text-[#4F46E5]">
                <HugeiconsIcon
                  icon={Settings01Icon}
                  size={16}
                  strokeWidth={2}
                />
                <span className="text-xs font-semibold tracking-wide uppercase">
                  Page Setup
                </span>
              </div>
              <DialogTitle className="text-lg font-semibold text-[#111827]">
                Paper size &amp; default template
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Choose paper dimensions and the default template used when
                adding new pages.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111827]">
                  Paper format
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(["a4", "letter"] as PagePaperFormat[]).map((fmt) => {
                    const info = PAPER_DIMENSIONS[fmt];
                    const active = paperFormat === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => onChangePaperFormat(fmt)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left transition-all",
                          active
                            ? "border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]"
                            : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F8F9FA]"
                        )}
                      >
                        <p className="text-xs font-semibold text-[#111827]">
                          {info.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                          {info.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <TemplateGridPicker
                label="Default template for new pages"
                selectedTemplate={defaultTemplate}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                templateGroups={templateGroups}
                onSelect={onChangeDefaultTemplate}
              />
            </div>

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                Done
              </button>
            </DialogFooter>
          </>
        )}

        {/* 4. Visual Change Page Template Modal (All 15 templates) */}
        {activeModal === "change-template" && (
          <>
            <DialogHeader className="gap-1.5 pr-8">
              <div className="flex items-center gap-2 text-[#4F46E5]">
                <HugeiconsIcon
                  icon={LayoutTemplateIcon}
                  size={16}
                  strokeWidth={2}
                />
                <span className="text-xs font-semibold tracking-wide uppercase">
                  Change Template
                </span>
              </div>
              <DialogTitle className="text-lg font-semibold text-[#111827]">
                Choose template for Page {targetPageNumber}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Pick any of the 15 page templates across Basic, Planners,
                Creators, Learning, and Developers.
              </DialogDescription>
            </DialogHeader>

            <div className="py-1">
              <TemplateGridPicker
                selectedTemplate={targetPageTemplate}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                templateGroups={templateGroups}
                onSelect={(tpl) => {
                  onSelectTargetPageTemplate(tpl);
                  onClose();
                }}
              />
            </div>

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
            </DialogFooter>
          </>
        )}

        {/* 5. Notebook Info Modal */}
        {activeModal === "notebook-info" && (
          <>
            <DialogHeader className="gap-1.5 pr-8">
              <div className="flex items-center gap-2 text-[#4F46E5]">
                <HugeiconsIcon
                  icon={InformationCircleIcon}
                  size={16}
                  strokeWidth={2}
                />
                <span className="text-xs font-semibold tracking-wide uppercase">
                  Notebook Info
                </span>
              </div>
              <DialogTitle className="text-lg font-semibold text-[#111827]">
                {notebookTitle}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Workspace details and current document metadata.
              </DialogDescription>
            </DialogHeader>

            <dl className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-[13px]">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#6B7280]">Pages</dt>
                <dd className="font-semibold text-[#111827]">{totalPages}</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#6B7280]">Paper Format</dt>
                <dd className="font-medium text-[#111827]">
                  {PAPER_DIMENSIONS[paperFormat].label}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#6B7280]">Default Template</dt>
                <dd className="font-medium text-[#111827]">
                  {findPageTemplate(defaultTemplate).name}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#6B7280]">Created</dt>
                <dd className="font-medium text-[#111827]">
                  {formattedCreated}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#6B7280]">Last Updated</dt>
                <dd className="font-medium text-[#111827]">
                  {formattedUpdated}
                </dd>
              </div>
            </dl>

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                Close
              </button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function TemplateGridPicker({
  label,
  selectedTemplate,
  categoryFilter,
  onCategoryChange,
  templateGroups,
  onSelect,
}: {
  label?: string;
  selectedTemplate: WorkspacePageTemplate;
  categoryFilter: CategoryFilter;
  onCategoryChange: (filter: CategoryFilter) => void;
  templateGroups: {
    category: (typeof TEMPLATE_CATEGORIES)[number];
    templates: typeof PAGE_TEMPLATES;
  }[];
  onSelect: (templateId: WorkspacePageTemplate) => void;
}) {
  return (
    <div className="space-y-3">
      {label && (
        <span className="block text-xs font-semibold text-[#111827]">
          {label}
        </span>
      )}

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Template categories"
        className="flex flex-wrap gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === "all"}
          onClick={() => onCategoryChange("all")}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition-colors",
            categoryFilter === "all"
              ? "bg-[#111827] text-white"
              : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
          )}
        >
          All
        </button>
        {TEMPLATE_CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={categoryFilter === category.id}
            onClick={() => onCategoryChange(category.id)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              categoryFilter === category.id
                ? "bg-[#111827] text-white"
                : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
            )}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* Scrollable Categorized Template Grid */}
      <div className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
        {templateGroups.map(({ category, templates }) => (
          <div key={category.id} className="space-y-2">
            <h4 className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              {category.label}
            </h4>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {templates.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelect(tpl.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative flex flex-col rounded-xl bg-[#FFFFFF] p-2 text-left transition-all",
                      isSelected
                        ? "border-2 border-[#4F46E5] bg-[#EEF2FF]/35 shadow-2xs"
                        : "border border-[#E5E7EB] hover:border-[#9CA3AF]"
                    )}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-xs">
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          size={12}
                          strokeWidth={2.5}
                        />
                      </span>
                    )}
                    <TemplatePreview templateId={tpl.id} />
                    <div className="mt-2 px-0.5">
                      <p className="truncate text-xs font-semibold text-[#111827]">
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDateLabel(value: string | undefined): string {
  if (!value) return "Just now";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Just now";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
