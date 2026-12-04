"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  Layers,
  Settings,
  Sparkles,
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
import type { NotebookItem } from "@/components/notebook-shelf/notebook-data";
import type {
  AccountDialogSection,
  ShelfUser,
} from "@/components/notebook-shelf/shelf-header";

interface CreateNotebookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateNotebookDialog({
  open,
  onOpenChange,
}: CreateNotebookDialogProps) {
  const starterFormats = [
    {
      icon: BookOpen,
      title: "Blank Paper Canvas",
      description: "Freeform writing, sketches, sticky notes, and blocks.",
    },
    {
      icon: Layers,
      title: "Research & Reading",
      description: "Source citations, summaries, and grounded agent prompts.",
    },
    {
      icon: GraduationCap,
      title: "Study & Lecture Notes",
      description: "Structured outlines, key terms, and review cues.",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-[4px] border border-[#E5E1D7] bg-[#F7F4EC] px-2 py-0.5 text-[11px] font-medium text-[#62675F]">
            <span className="size-1.5 rounded-full bg-[#D98252]" />
            <span>Coming in the next step</span>
          </div>
          <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
            Create a new notebook
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
            Notebook creation, cover selection, and database persistence will be
            implemented in the next step.
          </DialogDescription>
        </DialogHeader>

        <div className="divide-y divide-[#E5E1D7] border-y border-[#E5E1D7] py-1">
          {starterFormats.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3 py-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#DCE8E1] text-[#23483D]">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#252923]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-normal text-[#62675F]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter className="-mx-6 -mb-6 mt-1 border-t border-[#E5E1D7] bg-[#F7F4EC] px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-4 text-sm font-medium text-[#252923] hover:bg-[#EFECE3]"
          >
            Close
          </Button>
          <Button
            type="button"
            disabled
            className="h-10 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] opacity-55"
          >
            Create Notebook
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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
                  Development Preview
                </p>
                <span className="rounded-[4px] bg-[#DCE8E1] px-2 py-0.5 text-[11px] font-medium text-[#172F29]">
                  Active
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#62675F]">
                No subscription is required while notebook creation and editing
                are being built.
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
                Latest design and workspace foundations.
              </DialogDescription>
            </DialogHeader>

            <ul className="divide-y divide-[#E5E1D7] border-y border-[#E5E1D7] text-[13px]">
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
              <li className="flex items-start gap-2.5 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#477A5C]" />
                <div>
                  <p className="font-medium text-[#252923]">
                    Notebook Shelf &amp; Search
                  </p>
                  <p className="mt-0.5 text-xs text-[#62675F]">
                    Empty-shelf onboarding, header search (
                    <kbd className="rounded border border-[#E5E1D7] bg-[#F7F4EC] px-1 font-mono text-[11px]">
                      /
                    </kbd>
                    ), and account menu.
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
  notebook: NotebookItem | null;
  onOpenChange: (open: boolean) => void;
}

export function NotebookPreviewDialog({
  notebook,
  onOpenChange,
}: NotebookPreviewDialogProps) {
  return (
    <Dialog open={notebook !== null} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-[#E5E1D7] bg-[#FFFEFA] p-6 text-[#252923] shadow-[0_18px_40px_-12px_rgba(23,47,41,0.16)] ring-0 sm:max-w-md">
        {notebook && (
          <>
            <DialogHeader className="gap-1.5">
              {notebook.category && (
                <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-[4px] bg-[#DCE8E1] px-2 py-0.5 text-[11px] font-medium text-[#172F29]">
                  <FileText className="size-3" />
                  <span>{notebook.category}</span>
                </div>
              )}
              <DialogTitle className="font-serif text-[28px] leading-tight font-normal tracking-[-0.02em] text-[#172F29]">
                {notebook.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#62675F]">
                The interactive notebook editor will open here once notebook
                creation and storage are connected.
              </DialogDescription>
            </DialogHeader>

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
