"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  findPageTemplate,
  getTemplateCategoryLabel,
} from "@/lib/notebooks/catalog";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { TemplatePreview } from "@/components/notebook-shelf/template-preview";
import type {
  AccountDialogSection,
  ShelfUser,
} from "@/components/notebook-shelf/shelf-header";

interface AccountSectionDialogProps {
  section: AccountDialogSection | null;
  user: ShelfUser;
  onOpenChange: (open: boolean) => void;
}

export function AccountSectionDialog({
  section,
  user,
  onOpenChange,
}: AccountSectionDialogProps) {
  return (
    <Dialog open={section !== null} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        {section === "settings" && (
          <>
            <DialogHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-[#23483D]">
                <Settings className="size-4" />
                <span className="text-xs font-medium tracking-wide uppercase">
                  Settings
                </span>
              </div>
              <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                Account &amp; Workspace
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                Signed-in profile details. Workspace preferences and connected
                services will be configurable here in a future step.
              </DialogDescription>
            </DialogHeader>

            <dl className="divide-y divide-[#E5E1D7] border-y border-[#E5E1D7] text-[13px]">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#62675F]">Name</dt>
                <dd className="font-medium text-[#252923]">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#62675F]">Email</dt>
                <dd className="truncate font-medium text-[#252923]">
                  {user.email}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#62675F]">Theme</dt>
                <dd className="font-medium text-[#23483D]">Inkfolio Paper</dd>
              </div>
            </dl>
          </>
        )}

        {section === "billing" && (
          <>
            <DialogHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-[#23483D]">
                <CreditCard className="size-4" />
                <span className="text-xs font-medium tracking-wide uppercase">
                  Pricing &amp; Billing
                </span>
              </div>
              <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                Plans &amp; Billing
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                Billing management is not yet configured for this workspace.
              </DialogDescription>
            </DialogHeader>

            <div className="border-y border-[#E5E1D7] py-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#252923]">
                  Workspace Preview
                </p>
                <span className="rounded-[4px] bg-[#DCE8E1] px-2 py-0.5 text-[11px] font-medium text-[#172F29]">
                  Active
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#62675F]">
                You can create notebooks and upload custom covers stored in
                CloudHike Storage without a billing plan.
              </p>
            </div>
          </>
        )}

        {section === "whats-new" && (
          <>
            <DialogHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-[#D98252]">
                <Sparkles className="size-4" />
                <span className="text-xs font-medium tracking-wide uppercase">
                  What&apos;s New
                </span>
              </div>
              <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                Recent Inkfolio updates
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                Latest workspace capabilities.
              </DialogDescription>
            </DialogHeader>

            <ul className="divide-y divide-[#E5E1D7] border-y border-[#E5E1D7] text-[13px]">
              <li className="flex items-start gap-2.5 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#477A5C]" />
                <div>
                  <p className="font-medium text-[#252923]">
                    Create, Rename &amp; Delete Notebooks
                  </p>
                  <p className="mt-0.5 text-xs text-[#62675F]">
                    Customize covers with CloudHike Storage uploads, pick page
                    templates, and manage notebooks directly from the shelf.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2.5 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#477A5C]" />
                <div>
                  <p className="font-medium text-[#252923]">
                    Inkfolio Paper Workspace
                  </p>
                  <p className="mt-0.5 text-xs text-[#62675F]">
                    Warm paper surfaces, deep forest controls, and the four-font
                    editorial typography system.
                  </p>
                </div>
              </li>
            </ul>
          </>
        )}

        <DialogFooter className="-mx-6 -mb-6 mt-1 border-t border-[#E5E1D7] bg-[#F7F4EC] px-6 py-4">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface NotebookPreviewDialogProps {
  notebook: SerializedNotebook | null;
  onOpenChange: (open: boolean) => void;
}

export function NotebookPreviewDialog({
  notebook,
  onOpenChange,
}: NotebookPreviewDialogProps) {
  const template = notebook
    ? findPageTemplate(notebook.defaultTemplate)
    : null;
  const categoryLabel = notebook
    ? getTemplateCategoryLabel(notebook.templateCategory)
    : "";

  return (
    <Dialog open={notebook !== null} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        {notebook && template && (
          <>
            <DialogHeader className="gap-1.5">
              <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-[4px] bg-[#DCE8E1] px-2 py-0.5 text-[11px] font-medium text-[#172F29]">
                <FileText className="size-3" />
                <span>
                  {categoryLabel} &middot; {template.name}
                </span>
              </div>
              <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                {notebook.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                Saved to your Inkfolio shelf with {template.name} as the default
                page template. The interactive notebook editor will open here in
                the next step.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#62675F]">
                Default page structure
              </p>
              <TemplatePreview templateId={template.id} />
            </div>

            <DialogFooter className="-mx-6 -mb-6 mt-1 border-t border-[#E5E1D7] bg-[#F7F4EC] px-6 py-4">
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
              >
                Back to shelf
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface RenameNotebookDialogProps {
  notebook: SerializedNotebook | null;
  onOpenChange: (open: boolean) => void;
  onRenamed: (updated: SerializedNotebook) => void;
}

export function RenameNotebookDialog({
  notebook,
  onOpenChange,
  onRenamed,
}: RenameNotebookDialogProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (notebook) {
      setTitle(notebook.title);
      setError(null);
    }
  }, [notebook]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!notebook || saving) return;

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a name for your notebook.");
      return;
    }
    if (trimmed.length > 80) {
      setError("Notebook name must be 80 characters or fewer.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/notebooks/${notebook.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      const payload = (await response.json()) as {
        notebook?: SerializedNotebook;
        error?: string;
      };

      if (!response.ok || !payload.notebook) {
        setError(payload.error || "Unable to rename notebook.");
        return;
      }

      onRenamed(payload.notebook);
      onOpenChange(false);
    } catch {
      setError("Network error while renaming notebook. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={notebook !== null}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="font-serif text-[26px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
            Rename notebook
          </DialogTitle>
          <DialogDescription className="text-sm text-[#62675F]">
            Enter a new name for this notebook.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#B94C43]/30 bg-[#B94C43]/8 px-3 py-2 text-xs text-[#B94C43]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label
              htmlFor="rename-notebook-input"
              className="text-[13px] font-medium text-[#252923]"
            >
              Notebook name
            </Label>
            <Input
              id="rename-notebook-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error && e.target.value.trim()) setError(null);
              }}
              maxLength={80}
              autoFocus
              disabled={saving}
              className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-3 text-sm text-[#252923] outline-none focus-visible:border-[#23483D] focus-visible:ring-2 focus-visible:ring-[#23483D]/20"
            />
            <p className="text-xs text-[#62675F]">{title.length}/80 characters</p>
          </div>

          <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E1D7] bg-[#F7F4EC] px-6 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-4 text-sm font-medium text-[#252923] hover:bg-[#EFECE3]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="h-10 gap-2 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save name</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteNotebookDialogProps {
  notebook: SerializedNotebook | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteNotebookDialog({
  notebook,
  onOpenChange,
  onDeleted,
}: DeleteNotebookDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setError(null);
  }, [notebook]);

  async function handleDelete() {
    if (!notebook || deleting) return;
    setError(null);
    setDeleting(true);

    try {
      const response = await fetch(`/api/notebooks/${notebook.id}`, {
        method: "DELETE",
      });

      const payload = (await response.json()) as {
        deletedId?: string;
        error?: string;
      };

      if (!response.ok || !payload.deletedId) {
        setError(payload.error || "Unable to delete notebook.");
        return;
      }

      onDeleted(payload.deletedId);
      onOpenChange(false);
    } catch {
      setError("Network error while deleting notebook. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={notebook !== null}
      onOpenChange={(nextOpen) => {
        if (!deleting) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        {notebook && (
          <>
            <DialogHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-[#B94C43]">
                <Trash2 className="size-4" />
                <span className="text-xs font-medium tracking-wide uppercase">
                  Delete notebook
                </span>
              </div>
              <DialogTitle className="font-serif text-[26px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                Delete &ldquo;{notebook.title}&rdquo;?
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                This permanently removes the notebook and its cover from your
                shelf. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#B94C43]/30 bg-[#B94C43]/8 px-3 py-2 text-xs text-[#B94C43]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#E5E1D7] bg-[#F7F4EC] px-6 py-4">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-4 text-sm font-medium text-[#252923] hover:bg-[#EFECE3]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="h-10 gap-2 rounded-lg bg-[#B94C43] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#9B3D35]"
              >
                {deleting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="size-4" />
                    <span>Delete notebook</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
