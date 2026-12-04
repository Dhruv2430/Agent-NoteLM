"use client";

import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  ImagePlus,
  Loader2,
  NotebookPen,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  COVER_PRESETS,
  findCoverPreset,
  findPageTemplate,
  PAGE_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type CoverPresetId,
  type PageTemplateId,
  type TemplateCategoryId,
} from "@/lib/notebooks/catalog";
import type { SerializedNotebook } from "@/lib/notebooks/queries";
import { CoverArtwork } from "@/components/notebook-shelf/cover-artwork";
import { TemplatePreview } from "@/components/notebook-shelf/template-preview";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

interface ModalErrorBoundaryProps {
  onReset: () => void;
  children: React.ReactNode;
}

interface ModalErrorBoundaryState {
  hasError: boolean;
}

class ModalErrorBoundary extends Component<
  ModalErrorBoundaryProps,
  ModalErrorBoundaryState
> {
  state: ModalErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("CreateNotebookDialog render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          <AlertCircle className="size-8 text-red-600" />
          <p className="text-sm font-semibold text-gray-900">
            Something went wrong while rendering the notebook options.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onReset();
            }}
            className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
          >
            Reset dialog
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

interface CreateNotebookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (notebook: SerializedNotebook) => void;
}

type TemplateFilter = "all" | TemplateCategoryId;

export function CreateNotebookDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateNotebookDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [coverType, setCoverType] = useState<"preset" | "custom">("preset");
  const [selectedPreset, setSelectedPreset] = useState<CoverPresetId>("aurora");
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customPreviewUrl, setCustomPreviewUrl] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);

  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>("all");
  const [selectedTemplate, setSelectedTemplate] =
    useState<PageTemplateId>("blank");

  const [submitPhase, setSubmitPhase] = useState<
    "idle" | "uploading-cover" | "saving-notebook"
  >("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isSubmitting = submitPhase !== "idle";

  useEffect(() => {
    return () => {
      if (customPreviewUrl) {
        URL.revokeObjectURL(customPreviewUrl);
      }
    };
  }, [customPreviewUrl]);

  function resetForm() {
    setTitle("");
    setTitleError(null);
    setCoverType("preset");
    setSelectedPreset("aurora");
    if (customPreviewUrl) {
      URL.revokeObjectURL(customPreviewUrl);
    }
    setCustomFile(null);
    setCustomPreviewUrl(null);
    setCoverError(null);
    setTemplateFilter("all");
    setSelectedTemplate("blank");
    setSubmitPhase("idle");
    setSubmitError(null);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (isSubmitting) return;
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  }

  function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    setCoverError(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setCoverError(
        "Unsupported file format. Please choose a JPG, PNG, WebP, or AVIF image."
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setCoverError("Custom cover image must be smaller than 5 MB.");
      return;
    }

    if (customPreviewUrl) {
      URL.revokeObjectURL(customPreviewUrl);
    }

    const preview = URL.createObjectURL(file);
    setCustomFile(file);
    setCustomPreviewUrl(preview);
    setCoverType("custom");
  }

  function handleRemoveCustomCover() {
    if (customPreviewUrl) {
      URL.revokeObjectURL(customPreviewUrl);
    }
    setCustomFile(null);
    setCustomPreviewUrl(null);
    setCoverError(null);
    setCoverType("preset");
  }

  const templateGroups = useMemo(() => {
    if (templateFilter === "all") {
      return TEMPLATE_CATEGORIES.map((category) => ({
        category,
        templates: PAGE_TEMPLATES.filter((t) => t.category === category.id),
      }));
    }
    const category =
      TEMPLATE_CATEGORIES.find((c) => c.id === templateFilter) ??
      TEMPLATE_CATEGORIES[0];
    return [
      {
        category,
        templates: PAGE_TEMPLATES.filter((t) => t.category === category.id),
      },
    ];
  }, [templateFilter]);

  const activeCoverLabel =
    coverType === "custom" && customFile
      ? "Custom"
      : findCoverPreset(selectedPreset).name;
  const activeTemplateObj = findPageTemplate(selectedTemplate);
  const displayTitle = title.trim() || "Untitled notebook";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setCoverError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Please enter a name for your notebook.");
      nameInputRef.current?.focus();
      return;
    }
    if (trimmedTitle.length > 80) {
      setTitleError("Notebook name must be 80 characters or fewer.");
      nameInputRef.current?.focus();
      return;
    }
    setTitleError(null);

    try {
      let coverImageKey: string | null = null;

      if (coverType === "custom") {
        if (!customFile) {
          setCoverError("Please upload a custom cover image or choose a preset.");
          return;
        }

        setSubmitPhase("uploading-cover");
        const formData = new FormData();
        formData.append("file", customFile);

        const uploadResponse = await fetch("/api/storage/covers", {
          method: "POST",
          body: formData,
        });

        const uploadPayload = (await uploadResponse.json()) as {
          key?: string;
          error?: string;
        };

        if (!uploadResponse.ok || !uploadPayload.key) {
          setSubmitError(
            uploadPayload.error || "Unable to upload custom cover image."
          );
          setSubmitPhase("idle");
          return;
        }

        coverImageKey = uploadPayload.key;
      }

      setSubmitPhase("saving-notebook");
      const createResponse = await fetch("/api/notebooks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          coverType,
          coverPreset: selectedPreset,
          coverImageKey,
          defaultTemplate: selectedTemplate,
        }),
      });

      const createPayload = (await createResponse.json()) as {
        notebook?: SerializedNotebook;
        error?: string;
      };

      if (!createResponse.ok || !createPayload.notebook) {
        setSubmitError(
          createPayload.error || "Unable to create notebook. Please try again."
        );
        setSubmitPhase("idle");
        return;
      }

      onCreated(createPayload.notebook);
      resetForm();
      onOpenChange(false);
    } catch {
      setSubmitError(
        "Network error while creating your notebook. Please try again."
      );
      setSubmitPhase("idle");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[90vh] max-h-[760px] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border border-gray-200 bg-white p-0 text-gray-900 shadow-2xl ring-0 sm:max-w-4xl lg:h-[min(720px,90vh)] lg:max-w-5xl"
      >
        <ModalErrorBoundary onReset={resetForm}>
          {/* 1. Modal Header */}
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-sm">
                <NotebookPen className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-lg leading-tight font-semibold text-gray-900">
                  Create a new notebook
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-gray-500">
                  Name it, dress it up, and pick the page style you&apos;ll
                  write on.
                </DialogDescription>
              </div>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleDialogOpenChange(false)}
              aria-label="Close modal"
              className="inline-flex size-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none disabled:opacity-50"
            >
              <X className="size-5" />
            </button>
          </header>

          {/* 2. Two-Column Main Body */}
          <form
            id="create-notebook-form"
            onSubmit={handleSubmit}
            noValidate
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
              {/* Left Column (~38% width, scrollable) */}
              <div className="w-full shrink-0 space-y-6 p-6 lg:w-[38%] lg:overflow-y-auto">
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Live Notebook Preview + Name Input */}
                <div className="flex items-start gap-4">
                  {/* 3:4 3D-styled Notebook Cover Preview */}
                  <div className="w-24 shrink-0 sm:w-28">
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl shadow-[0_12px_24px_-8px_rgba(17,24,39,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] ring-1 ring-black/10">
                      <CoverArtwork
                        coverType={coverType}
                        coverPreset={selectedPreset}
                        coverImageUrl={customPreviewUrl}
                        alt={displayTitle}
                        showSpine
                      />

                      {/* Subtle page-edge rim on right */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-1.5 right-0 w-1 rounded-l-[2px] bg-white/30"
                      />

                      {/* Bottom readability scrim */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
                      />

                      {/* Top-left badge icon */}
                      <span className="absolute top-2 left-3.5 z-10 inline-flex size-6 items-center justify-center rounded-md bg-white/20 text-white backdrop-blur-sm ring-1 ring-white/25">
                        <BookOpen className="size-3.5" />
                      </span>

                      {/* Bottom-left live title */}
                      <p className="absolute right-2.5 bottom-2.5 left-3.5 z-10 line-clamp-3 text-xs leading-snug font-semibold text-white">
                        {displayTitle}
                      </p>
                    </div>
                  </div>

                  {/* Name Input */}
                  <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                    <label
                      htmlFor="notebook-name-input"
                      className="block text-sm font-medium text-gray-900"
                    >
                      Notebook name
                    </label>
                    <input
                      ref={nameInputRef}
                      id="notebook-name-input"
                      name="title"
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (titleError && e.target.value.trim()) {
                          setTitleError(null);
                        }
                      }}
                      placeholder="e.g. Product research"
                      maxLength={80}
                      autoFocus
                      disabled={isSubmitting}
                      aria-invalid={Boolean(titleError)}
                      aria-describedby="notebook-name-helper"
                      className={cn(
                        "h-10 w-full rounded-xl border bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2",
                        titleError
                          ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                          : "border-gray-300 focus:border-violet-600 focus:ring-violet-600/20"
                      )}
                    />
                    <p
                      id="notebook-name-helper"
                      className="text-xs text-gray-500"
                    >
                      {title.length}/80 &middot; Uses the{" "}
                      {activeTemplateObj.name.toLowerCase()} template
                    </p>
                    {titleError && (
                      <p className="text-xs font-medium text-red-600">
                        {titleError}
                      </p>
                    )}
                  </div>
                </div>

                {/* Cover Picker Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">
                        Cover
                      </h3>
                      <p className="text-xs text-gray-500">
                        Choose a design or upload your own
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none"
                    >
                      <ImagePlus className="size-3.5 text-violet-600" />
                      <span>Upload</span>
                    </button>
                  </div>

                  {coverError && (
                    <p className="text-xs font-medium text-red-600">
                      {coverError}
                    </p>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    onChange={handleFileSelected}
                    disabled={isSubmitting}
                    className="sr-only"
                    aria-label="Upload custom notebook cover"
                  />

                  {/* 4-column Cover Swatch Grid */}
                  <div className="grid grid-cols-4 gap-2.5 p-0.5">
                    {/* 1. Upload Tile */}
                    <div className="flex flex-col items-center">
                      <div className="relative w-full">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => {
                            if (customPreviewUrl && coverType !== "custom") {
                              setCoverType("custom");
                            } else {
                              fileInputRef.current?.click();
                            }
                          }}
                          aria-pressed={
                            coverType === "custom" && Boolean(customPreviewUrl)
                          }
                          className={cn(
                            "relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none",
                            coverType === "custom" && customPreviewUrl
                              ? "ring-2 ring-[#7C3AED] ring-offset-2 ring-offset-white"
                              : "border-2 border-dashed border-gray-300 bg-gray-50 text-gray-500 hover:border-violet-400 hover:bg-violet-50/40 hover:text-violet-600"
                          )}
                        >
                          {customPreviewUrl ? (
                            <CoverArtwork
                              coverType="custom"
                              coverImageUrl={customPreviewUrl}
                              alt="Custom cover swatch"
                              showSpine={false}
                            />
                          ) : (
                            <Plus className="size-5" />
                          )}
                        </button>

                        {coverType === "custom" && customPreviewUrl && (
                          <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm ring-2 ring-white">
                            <Check className="size-3 stroke-[2.5]" />
                          </span>
                        )}

                        {customPreviewUrl && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={handleRemoveCustomCover}
                            aria-label="Remove custom cover"
                            className="absolute right-1 bottom-1 z-10 flex size-5 items-center justify-center rounded-md bg-black/60 text-white transition-colors hover:bg-red-600"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>
                      <span className="mt-1.5 w-full truncate text-center text-[11px] font-medium text-gray-600">
                        Upload
                      </span>
                    </div>

                    {/* 2-17. Cover Presets */}
                    {COVER_PRESETS.map((preset) => {
                      const isSelected =
                        coverType === "preset" && selectedPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => {
                            setCoverType("preset");
                            setSelectedPreset(preset.id);
                            setCoverError(null);
                          }}
                          aria-pressed={isSelected}
                          className="group flex flex-col items-center focus-visible:outline-none"
                        >
                          <div className="relative w-full">
                            <div
                              className={cn(
                                "aspect-[4/3] w-full overflow-hidden rounded-xl transition-all group-focus-visible:ring-2 group-focus-visible:ring-violet-600",
                                isSelected
                                  ? "ring-2 ring-[#7C3AED] ring-offset-2 ring-offset-white"
                                  : "ring-1 ring-black/10 group-hover:ring-violet-400"
                              )}
                            >
                              <CoverArtwork
                                coverType="preset"
                                coverPreset={preset.id}
                                alt={preset.name}
                                showSpine={false}
                              />
                            </div>

                            {isSelected && (
                              <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm ring-2 ring-white">
                                <Check className="size-3 stroke-[2.5]" />
                              </span>
                            )}
                          </div>
                          <span
                            className={cn(
                              "mt-1.5 w-full truncate text-center text-[11px] font-medium",
                              isSelected ? "text-[#7C3AED]" : "text-gray-600"
                            )}
                          >
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] leading-relaxed text-gray-500">
                    Custom covers: JPG, PNG, WebP or AVIF, up to 5 MB. A tall
                    3:4 image looks best.
                  </p>
                </div>
              </div>

              {/* Right Column (~62% width, vertical divider, scrollable) */}
              <div className="flex min-h-0 flex-1 flex-col border-t border-gray-200 p-6 lg:w-[62%] lg:border-t-0 lg:border-l">
                {/* Page Template Header */}
                <div className="shrink-0">
                  <h3 className="text-base font-semibold text-gray-900">
                    Page template
                  </h3>
                  <p className="mt-0.5 text-xs text-gray-500">
                    New pages in this notebook start from this
                  </p>

                  {/* Category Filter Pills */}
                  <div
                    role="tablist"
                    aria-label="Template categories"
                    className="mt-3.5 flex flex-wrap gap-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={templateFilter === "all"}
                      onClick={() => setTemplateFilter("all")}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none",
                        templateFilter === "all"
                          ? "bg-[#111827] text-white"
                          : "bg-[#F3F4F6] text-gray-700 hover:bg-gray-200"
                      )}
                    >
                      All
                    </button>
                    {TEMPLATE_CATEGORIES.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        role="tab"
                        aria-selected={templateFilter === category.id}
                        onClick={() => setTemplateFilter(category.id)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none",
                          templateFilter === category.id
                            ? "bg-[#111827] text-white"
                            : "bg-[#F3F4F6] text-gray-700 hover:bg-gray-200"
                        )}
                      >
                        {category.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scrollable Categorized Template Grid */}
                <div className="mt-5 min-h-0 flex-1 space-y-6 pr-1 lg:overflow-y-auto">
                  {templateGroups.map(({ category, templates }) => (
                    <div key={category.id} className="space-y-2.5">
                      <h4 className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase">
                        {category.label}
                      </h4>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {templates.map((template) => {
                          const isSelected = selectedTemplate === template.id;
                          return (
                            <button
                              key={template.id}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => setSelectedTemplate(template.id)}
                              aria-pressed={isSelected}
                              className={cn(
                                "relative flex flex-col rounded-xl bg-white p-2.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none",
                                isSelected
                                  ? "border-2 border-[#7C3AED] bg-violet-50/30 shadow-sm"
                                  : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"
                              )}
                            >
                              {isSelected && (
                                <span className="absolute top-1.5 right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm">
                                  <Check className="size-3 stroke-[2.5]" />
                                </span>
                              )}

                              <TemplatePreview templateId={template.id} />

                              <div className="mt-2.5 px-0.5">
                                <p className="truncate text-xs font-semibold text-gray-900">
                                  {template.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-gray-500">
                                  {template.description}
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
            </div>

            {/* 3. Modal Footer */}
            <footer className="flex shrink-0 flex-col gap-3 border-t border-gray-200 bg-white px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="truncate text-xs text-gray-500">
                <span className="font-medium text-gray-800">
                  {displayTitle}
                </span>
                {" · "}
                {activeCoverLabel} cover
                {" · "}
                {activeTemplateObj.name}
              </p>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDialogOpenChange(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-5 text-sm font-semibold text-white shadow-sm transition-all hover:from-violet-500 hover:via-purple-500 hover:to-fuchsia-500 focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>
                        {submitPhase === "uploading-cover"
                          ? "Uploading cover..."
                          : "Creating notebook..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus className="size-4 stroke-[2.2]" />
                      <span>Create notebook</span>
                    </>
                  )}
                </button>
              </div>
            </footer>
          </form>
        </ModalErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}
