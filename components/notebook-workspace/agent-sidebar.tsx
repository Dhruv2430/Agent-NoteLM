"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Attachment01Icon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Delete02Icon,
  Doc01Icon,
  NoteAddIcon,
  Pdf01Icon,
  RefreshIcon,
  SentIcon,
  SparklesIcon,
  StickyNote01Icon,
  StopIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { AgentMarkdown } from "@/components/notebook-workspace/agent-markdown";
import { DiagramBlock } from "@/components/notebook-workspace/diagram-block";
import { formatFileSize, generateElementId } from "@/components/notebook-workspace/element-factory";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { AgentPreviewBatch } from "@/hooks/use-notebook-doc";
import type { AgentWriteToolCall } from "@/lib/notebooks/elements";
import {
  buildAllPagesSnapshot,
  buildContextualSuggestions,
  buildPageSummary,
  type AttachedDocumentContext,
  type PageContextSummary,
} from "@/lib/notebooks/page-summary";
import type { WorkspacePage } from "@/lib/notebooks/workspace-types";
import { cn } from "@/lib/utils";

export type AgentMode = "chat" | "write";

interface AgentModelOption {
  tier: string;
  id: string;
  label: string;
  description: string;
}

interface AgentStepItem {
  id: string;
  label: string;
  status: "done" | "running";
}

interface AgentDiagramPreview {
  id: string;
  title?: string;
  mermaidCode: string;
  explanation?: string;
}

interface AgentChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: AgentMode;
  model?: string;
  steps?: AgentStepItem[];
  diagrams?: AgentDiagramPreview[];
  toolCallCount?: number;
  error?: string;
}

interface SelectionPopoverState {
  text: string;
  x: number;
  y: number;
}

interface AgentSidebarProps {
  open: boolean;
  notebookId: string;
  notebookTitle: string;
  isDemo?: boolean;
  pages: WorkspacePage[];
  activePageId: string;
  getPageSummary: (pageId?: string) => PageContextSummary;
  pendingAgentBatch: AgentPreviewBatch | null;
  onKeepBatch: () => void;
  onDiscardBatch: () => void;
  onAddMarkdownToNotebook: (markdown: string, label?: string) => void;
  onAddStickyNote: (text: string) => void;
  onStreamWriteToolCall: (
    runId: string,
    call: AgentWriteToolCall,
    label: string
  ) => void;
  onClose: () => void;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function formatToolStepLabel(call: AgentWriteToolCall): string {
  switch (call.name) {
    case "draw_diagram":
      return `Drew diagram "${call.input.title}"`;
    case "add_element":
      return `Added ${call.input.type}`;
    case "update_element":
      return "Updated element";
    case "delete_element":
      return "Deleted element";
    case "create_page":
      return call.input.title
        ? `Created page "${call.input.title}"`
        : "Created new page";
    case "change_page_template":
      return `Changed template to ${call.input.template}`;
  }
}

export function AgentSidebar({
  open,
  notebookId,
  notebookTitle,
  isDemo = false,
  pages,
  activePageId,
  getPageSummary,
  pendingAgentBatch,
  onKeepBatch,
  onDiscardBatch,
  onAddMarkdownToNotebook,
  onAddStickyNote,
  onStreamWriteToolCall,
  onClose,
}: AgentSidebarProps) {
  const [mode, setMode] = useState<AgentMode>("chat");
  const [selectedModelId, setSelectedModelId] = useState<string>("default");
  const [availableModels, setAvailableModels] = useState<AgentModelOption[]>([
    {
      tier: "default",
      id: "openai/gpt-oss-120b",
      label: "GPT-OSS 120B",
      description: "Groq · Default",
    },
    {
      tier: "fast",
      id: "llama-3.1-8b-instant",
      label: "Llama 3.1 8B",
      description: "Groq · Instant",
    },
  ]);
  const [aiProvider, setAiProvider] = useState<string>("groq");
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [followUpQuote, setFollowUpQuote] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachedDocumentContext[]>([]);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [selectionPopover, setSelectionPopover] =
    useState<SelectionPopoverState | null>(null);
  const [contextVersion, setContextVersion] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const messagesAreaRef = useRef<HTMLDivElement | null>(null);

  // Refresh page summary whenever panel opens, activePageId changes, or pages change
  const pageSummary = useMemo(() => {
    void contextVersion;
    const current = pages.find((p) => p.id === activePageId) ?? pages[0];
    return buildPageSummary(current, pages);
  }, [activePageId, pages, contextVersion]);

  const suggestions = useMemo(
    () => buildContextualSuggestions(pageSummary, attachments),
    [pageSummary, attachments]
  );

  // Check AI provider & available models when sidebar opens
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/agent")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            provider?: string;
            defaultModel?: string;
            models?: AgentModelOption[];
          } | null
        ) => {
          if (!active || !data) return;
          if (typeof data.configured === "boolean") {
            setAiConfigured(data.configured);
          }
          if (data.provider) {
            setAiProvider(data.provider);
          }
          if (Array.isArray(data.models) && data.models.length > 0) {
            setAvailableModels(data.models);
            setSelectedModelId((prev) =>
              data.models!.some((m) => m.id === prev)
                ? prev
                : data.defaultModel || data.models![0].id
            );
          }
        }
      )
      .catch(() => {
        // Ignore status probe errors
      });
    return () => {
      active = false;
    };
  }, [open]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isStreaming]);

  // Dismiss text selection popover on scroll or outside click or Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectionPopover(null);
      }
    }
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-agent-selection-popover='true']")) return;
      if (!target?.closest("[data-agent-reply-body='true']")) {
        setSelectionPopover(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleMouseDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleMouseDown);
    };
  }, []);

  const handleReplyTextSelect = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setSelectionPopover(null);
      return;
    }

    const selectedText = selection.toString().trim();
    if (!selectedText) {
      setSelectionPopover(null);
      return;
    }

    const anchorEl =
      selection.anchorNode instanceof HTMLElement
        ? selection.anchorNode
        : selection.anchorNode?.parentElement;
    const focusEl =
      selection.focusNode instanceof HTMLElement
        ? selection.focusNode
        : selection.focusNode?.parentElement;

    const insideReply =
      anchorEl?.closest("[data-agent-reply-body='true']") &&
      focusEl?.closest("[data-agent-reply-body='true']");
    if (!insideReply) {
      setSelectionPopover(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setSelectionPopover(null);
      return;
    }

    const popoverWidth = 290;
    const clampedX = Math.max(
      12,
      Math.min(
        window.innerWidth - popoverWidth - 12,
        rect.left + rect.width / 2 - popoverWidth / 2
      )
    );
    const clampedY = Math.max(64, rect.top - 46);

    setSelectionPopover({
      text: selectedText,
      x: clampedX,
      y: clampedY,
    });
  }, []);

  async function handleUploadDoc(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        `"${file.name}" is ${formatFileSize(file.size)}. Maximum allowed size is 5 MB.`
      );
      return;
    }

    setIsUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/agent/extract", {
        method: "POST",
        headers: isDemo ? { "x-notebook-demo": "1" } : undefined,
        body: formData,
      });

      const data = (await res.json()) as {
        fileName?: string;
        fileSize?: number;
        mimeType?: string;
        totalPages?: number;
        pages?: Array<{ pageNumber: number; text: string }>;
        text?: string;
        error?: string;
      };

      if (!res.ok) {
        setUploadError(data.error || "Could not read document.");
        return;
      }

      const attached: AttachedDocumentContext = {
        id: generateElementId(),
        fileName: data.fileName || file.name,
        fileSize: data.fileSize || file.size,
        mimeType: data.mimeType || file.type || "application/octet-stream",
        totalPages: data.totalPages || 1,
        pages: data.pages || [{ pageNumber: 1, text: data.text || "" }],
        text: data.text || "",
      };

      setAttachments((prev) => [...prev.slice(-2), attached]);
    } catch {
      setUploadError("Network error while reading document.");
    } finally {
      setIsUploadingDoc(false);
    }
  }

  const sendMessage = useCallback(
    async (
      rawPrompt: string,
      options?: { overrideMode?: AgentMode }
    ) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed || isStreaming) return;

      const activeMode = options?.overrideMode ?? mode;
      if (options?.overrideMode && options.overrideMode !== mode) {
        setMode(options.overrideMode);
      }

      // If there's an unconfirmed previous preview, keep it cleanly before next run
      if (pendingAgentBatch) {
        onKeepBatch();
      }

      const finalUserText = followUpQuote
        ? `Regarding:\n> ${followUpQuote.replace(/\n/g, "\n> ")}\n\n${trimmed}`
        : trimmed;

      const userMsg: AgentChatMessage = {
        id: generateElementId(),
        role: "user",
        content: finalUserText,
        mode: activeMode,
      };
      const assistantId = generateElementId();
      const activeModelLabel =
        availableModels.find((m) => m.id === selectedModelId)?.label ||
        availableModels[0]?.label ||
        "AI";
      const assistantPlaceholder: AgentChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        mode: activeMode,
        model: activeModelLabel,
        steps: [],
      };

      const nextMessages = [...messages, userMsg];
      setMessages([...nextMessages, assistantPlaceholder]);
      setInput("");
      setFollowUpQuote(null);
      setSelectionPopover(null);
      setIsStreaming(true);

      // Requirement 8: Refresh the page context immediately before every message
      const freshSummary = getPageSummary(activePageId);
      const pagesSnapshot = buildAllPagesSnapshot(pages);
      setContextVersion((v) => v + 1);

      const controller = new AbortController();
      abortRef.current = controller;

      const streamRunId = generateElementId();
      const collectedToolCalls: AgentWriteToolCall[] = [];
      let fullStreamedText = "";

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notebookId,
            notebookTitle,
            mode: activeMode,
            model: selectedModelId,
            pageSummary: freshSummary.detailedContext,
            pagesSnapshot,
            attachments,
            messages: nextMessages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          const errMsg =
            errPayload.error || `Agent request failed (${res.status}).`;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, error: errMsg } : m
            )
          );
          return;
        }

        if (!res.body) {
          throw new Error("Streaming response body missing.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = "";
        let currentEvent = "message";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });

          const lines = sseBuffer.split("\n");
          sseBuffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("event:")) {
              currentEvent = line.slice(6).trim();
              continue;
            }
            if (!line.startsWith("data:")) {
              if (line.trim() === "") currentEvent = "message";
              continue;
            }

            const rawJson = line.slice(5).trim();
            if (!rawJson) continue;

            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(rawJson) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (currentEvent === "meta" && typeof payload.model === "string") {
              const resolvedModel = payload.model;
              const matched = availableModels.find((m) => m.id === resolvedModel);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, model: matched?.label || resolvedModel }
                    : m
                )
              );
              if (resolvedModel !== selectedModelId) {
                fetch("/api/agent")
                  .then((r) => (r.ok ? r.json() : null))
                  .then(
                    (
                      data: {
                        models?: AgentModelOption[];
                      } | null
                    ) => {
                      if (data?.models && data.models.length > 0) {
                        setAvailableModels(data.models);
                        setSelectedModelId(
                          data.models.some((m) => m.id === resolvedModel)
                            ? resolvedModel
                            : data.models[0].id
                        );
                      }
                    }
                  )
                  .catch(() => {});
              }
            } else if (currentEvent === "delta" && typeof payload.text === "string") {
              const deltaText = payload.text;
              fullStreamedText += deltaText;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + deltaText }
                    : m
                )
              );
            } else if (currentEvent === "step") {
              const stepId =
                typeof payload.id === "string"
                  ? payload.id
                  : generateElementId();
              const label =
                typeof payload.label === "string"
                  ? payload.label
                  : "Inspecting notebook";
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        steps: [
                          ...(m.steps ?? []),
                          { id: stepId, label, status: "done" },
                        ],
                      }
                    : m
                )
              );
            } else if (currentEvent === "tool_call") {
              const call = payload as unknown as AgentWriteToolCall;
              collectedToolCalls.push(call);
              onStreamWriteToolCall(
                streamRunId,
                call,
                call.name === "draw_diagram"
                  ? `Diagram: ${call.input.title}`
                  : `AI Agent (${collectedToolCalls.length} change${collectedToolCalls.length === 1 ? "" : "s"})`
              );
              const nextDiagramPreview: AgentDiagramPreview | null =
                call.name === "draw_diagram" && call.input.mermaidCode
                  ? {
                      id: call.id,
                      title: call.input.title,
                      mermaidCode: call.input.mermaidCode,
                      explanation: call.input.explanation,
                    }
                  : null;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        diagrams: nextDiagramPreview
                          ? [...(m.diagrams ?? []), nextDiagramPreview]
                          : m.diagrams,
                        steps: [
                          ...(m.steps ?? []),
                          {
                            id: call.id,
                            label: formatToolStepLabel(call),
                            status: "done",
                          },
                        ],
                      }
                    : m
                )
              );
            } else if (currentEvent === "error") {
              const errMsg =
                typeof payload.message === "string"
                  ? payload.message
                  : "Agent error";
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, error: errMsg } : m
                )
              );
            } else if (currentEvent === "done") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, toolCallCount: collectedToolCalls.length }
                    : m
                )
              );
              if (
                activeMode === "write" &&
                collectedToolCalls.length === 0 &&
                fullStreamedText.trim()
              ) {
                onAddMarkdownToNotebook(
                  fullStreamedText,
                  "AI Agent draft"
                );
              }
            }
          }
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          const message =
            err instanceof Error ? err.message : "Failed to reach AI Agent.";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, error: message } : m
            )
          );
        }
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    [
      activePageId,
      attachments,
      availableModels,
      followUpQuote,
      getPageSummary,
      isStreaming,
      messages,
      mode,
      notebookId,
      notebookTitle,
      onAddMarkdownToNotebook,
      onKeepBatch,
      onStreamWriteToolCall,
      pages,
      pendingAgentBatch,
      selectedModelId,
    ]
  );

  function handleStop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }

  function handleComposerKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  return (
    <aside
      aria-label="AI Agent sidebar"
      className="flex h-full w-full flex-col border-l border-[#E5E7EB] bg-[#FFFEFA] text-[#111827] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
    >
      {/* Hidden PDF/DOC File Input (Max 5 MB) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.txt,.md,.markdown,.csv,.json,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleUploadDoc}
      />

      {/* Top Bar: Model Selector + Status + Clear + Close (no duplicate AI Agent title) */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-3.5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex min-w-0 items-center gap-2">
          <span
            title={
              aiConfigured === false
                ? "AI API key not configured"
                : aiProvider === "groq"
                  ? "Groq API connected"
                  : "CloudHike AI Models connected"
            }
            className={cn(
              "size-2 shrink-0 rounded-full",
              aiConfigured === false ? "bg-amber-500" : "bg-[#477A5C]"
            )}
          />
          <select
            aria-label="AI Model"
            value={selectedModelId}
            onChange={(e) => setSelectedModelId(e.target.value)}
            className="h-7 max-w-[180px] truncate rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-[11.5px] font-medium text-[#374151] outline-none focus:border-[#4F46E5] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            {availableModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear chat"
              aria-label="Clear chat"
              className="inline-flex size-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Agent"
            className="inline-flex size-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      {/* Mode Toggle Bar: Reply in chat / Write to notebook */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div
          role="group"
          aria-label="Agent mode"
          className="grid w-full grid-cols-2 rounded-lg border border-[#E5E7EB] bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900"
        >
          <button
            type="button"
            onClick={() => setMode("chat")}
            aria-pressed={mode === "chat"}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors",
              mode === "chat"
                ? "bg-[#111827] text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-900"
                : "text-[#6B7280] hover:text-[#111827] dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
          >
            Reply in chat
          </button>
          <button
            type="button"
            onClick={() => setMode("write")}
            aria-pressed={mode === "write"}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors",
              mode === "write"
                ? "bg-[#D98252] text-white shadow-2xs"
                : "text-[#6B7280] hover:text-[#111827] dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
          >
            Write to notebook
          </button>
        </div>
      </div>

      {/* Active Page Context Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB]/80 bg-[#FFFEFA] px-3.5 py-2 text-[11.5px] dark:border-zinc-800 dark:bg-zinc-950">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-[#374151] dark:text-zinc-300">
            {pageSummary.shortSummary}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setContextVersion((v) => v + 1)}
          title="Refresh page context"
          aria-label="Refresh page context"
          className="inline-flex size-6 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          <HugeiconsIcon icon={RefreshIcon} size={13} strokeWidth={1.9} />
        </button>
      </div>

      {/* Pending Preview Keep / Discard Bar */}
      {pendingAgentBatch && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D98252]/30 bg-[#F5E5D9]/65 px-3.5 py-2 dark:border-orange-800/40 dark:bg-orange-950/35">
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold text-[#111827] dark:text-orange-100">
              Preview: {pendingAgentBatch.label}
            </p>
            <p className="text-[10.5px] text-[#6B7280] dark:text-orange-200/75">
              Outlined on canvas · 1 undo step
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={onDiscardBatch}
              className="h-7 border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium text-[#374151] hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              Discard
            </Button>
            <Button
              type="button"
              size="xs"
              onClick={onKeepBatch}
              className="h-7 bg-[#477A5C] px-2.5 text-[11px] font-semibold text-white hover:bg-[#3A664C]"
            >
              <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} />
              <span>Keep</span>
            </Button>
          </div>
        </div>
      )}

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollRef}
        onScroll={() => setSelectionPopover(null)}
        className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
      >
        <div ref={messagesAreaRef} className="space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-[#F5E5D9] text-[#D98252]">
                  <HugeiconsIcon icon={SparklesIcon} size={13} strokeWidth={2} />
                </span>
                <div className="space-y-1">
                  <p className="text-[13px] font-semibold text-[#111827] dark:text-zinc-100">
                    Ready to help with Page {pageSummary.pageNumber}
                  </p>
                  <p className="text-[12px] leading-relaxed text-[#6B7280] dark:text-zinc-400">
                    {pageSummary.elementCount > 0
                      ? `I can see ${pageSummary.shortSummary}. Ask questions, attach a PDF/DOC (up to 5 MB), or switch to Write mode to add notes, tables, code, equations, or diagrams directly.`
                      : "This page is currently blank. Upload a PDF/DOC (max 5 MB), ask a question, or pick a quick action below to start building notes."}
                  </p>
                </div>
              </div>

              {aiConfigured === false && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  Set <code className="font-mono font-semibold">GROQ_API_KEY</code> (or{" "}
                  <code className="font-mono font-semibold">AI_API_KEY</code>) in{" "}
                  <code className="font-mono">.env</code> to connect the AI Agent.
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-xl rounded-br-xs bg-[#23483D] px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap text-white shadow-2xs dark:bg-indigo-600">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="space-y-2">
                  {/* Real tool steps checklist */}
                  {msg.steps && msg.steps.length > 0 && (
                    <div className="space-y-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-900">
                      {msg.steps.map((step) => (
                        <div
                          key={step.id}
                          className="flex items-center gap-2 text-[11.5px] font-medium text-[#374151] dark:text-zinc-300"
                        >
                          <HugeiconsIcon
                            icon={CheckmarkCircle01Icon}
                            size={13}
                            strokeWidth={2}
                            className="shrink-0 text-[#477A5C]"
                          />
                          <span className="truncate">{step.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Agent Reply Body */}
                  <div className="flex items-start gap-2">
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-[#D98252]" />
                    <div className="min-w-0 flex-1 space-y-2">
                      {/* Live Visual Miniature Preview for Tool-Generated Diagrams */}
                      {msg.diagrams && msg.diagrams.length > 0 && (
                        <div className="space-y-2">
                          {msg.diagrams.map((diag) => (
                            <DiagramBlock
                              key={diag.id}
                              compact
                              editable={false}
                              notebookId={notebookId}
                              title={diag.title}
                              mermaidCode={diag.mermaidCode}
                              onUpdate={(next) => {
                                setMessages((prev) =>
                                  prev.map((item) =>
                                    item.id === msg.id
                                      ? {
                                          ...item,
                                          diagrams: (item.diagrams ?? []).map((d) =>
                                            d.id === diag.id
                                              ? { ...d, mermaidCode: next.mermaidCode }
                                              : d
                                          ),
                                        }
                                      : item
                                  )
                                );
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {msg.error ? (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                          {msg.error}
                        </div>
                      ) : msg.content ? (
                        <div
                          data-agent-reply-body="true"
                          data-agent-message-id={msg.id}
                          onMouseUp={handleReplyTextSelect}
                          onKeyUp={handleReplyTextSelect}
                        >
                          <AgentMarkdown
                            content={msg.content}
                            notebookId={notebookId}
                            isStreaming={
                              isStreaming &&
                              msg.id === messages[messages.length - 1]?.id
                            }
                            onDiagramRepaired={(oldCode, nextCode) => {
                              setMessages((prev) =>
                                prev.map((item) => {
                                  if (item.id !== msg.id) return item;
                                  const updatedContent = oldCode
                                    ? item.content.replace(oldCode, nextCode)
                                    : item.content;
                                  return { ...item, content: updatedContent };
                                })
                              );
                            }}
                          />
                        </div>
                      ) : isStreaming ? (
                        <div className="flex items-center gap-2 py-1 text-[12px] text-[#6B7280] dark:text-zinc-400">
                          <Spinner className="size-3.5 text-[#D98252]" />
                          <span>Thinking with {msg.model || "AI"}…</span>
                        </div>
                      ) : null}

                      {/* Under each agent reply: Add to notebook & optional Keep button */}
                      {(msg.content || (msg.diagrams && msg.diagrams.length > 0)) &&
                        !msg.error && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const isLastMsg =
                                  msg.id === messages[messages.length - 1]?.id;
                                if (
                                  isLastMsg &&
                                  pendingAgentBatch &&
                                  (msg.toolCallCount ?? 0) > 0
                                ) {
                                  onKeepBatch();
                                  return;
                                }
                                const diagramMarkdown = (msg.diagrams ?? [])
                                  .map(
                                    (d) =>
                                      `${d.title ? `## ${d.title}\n\n` : ""}\`\`\`mermaid\n${d.mermaidCode}\n\`\`\`${d.explanation ? `\n\n${d.explanation}` : ""}`
                                  )
                                  .join("\n\n");
                                const combined = [diagramMarkdown, msg.content]
                                  .filter(Boolean)
                                  .join("\n\n");
                                onAddMarkdownToNotebook(
                                  combined,
                                  msg.diagrams && msg.diagrams.length > 0
                                    ? `Diagram: ${msg.diagrams[0].title || "Visual"}`
                                    : "Add reply to notebook"
                                );
                              }}
                              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium text-[#374151] transition-colors hover:border-[#D98252] hover:bg-[#F5E5D9]/40 hover:text-[#111827] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                            >
                              <HugeiconsIcon
                                icon={NoteAddIcon}
                                size={13}
                                strokeWidth={1.9}
                                className="text-[#D98252]"
                              />
                              <span>Add to notebook</span>
                            </button>

                            {pendingAgentBatch &&
                              msg.id === messages[messages.length - 1]?.id && (
                                <button
                                  type="button"
                                  onClick={onKeepBatch}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#477A5C] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#3A664C]"
                                >
                                  <HugeiconsIcon
                                    icon={Tick02Icon}
                                    size={12}
                                    strokeWidth={2.2}
                                  />
                                  <span>Keep</span>
                                </button>
                              )}
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Area: Attached Docs + Contextual Suggestion Chips + Composer */}
      <div className="shrink-0 space-y-2 border-t border-[#E5E7EB] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
        {/* Attached PDF / DOC chips */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {attachments.map((doc) => {
              const isPdf = doc.fileName.toLowerCase().endsWith(".pdf");
              return (
                <Badge
                  key={doc.id}
                  variant="secondary"
                  className="h-6 max-w-full gap-1.5 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2 text-[11px] font-medium text-[#111827] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <HugeiconsIcon
                    icon={isPdf ? Pdf01Icon : Doc01Icon}
                    size={12}
                    strokeWidth={1.9}
                    className="shrink-0 text-[#D98252]"
                  />
                  <span className="truncate max-w-[140px]">{doc.fileName}</span>
                  <span className="text-[10px] text-[#6B7280]">
                    ({doc.totalPages}p)
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${doc.fileName}`}
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((item) => item.id !== doc.id)
                      )
                    }
                    className="ml-0.5 rounded hover:text-red-600"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
                  </button>
                </Badge>
              );
            })}
          </div>
        )}

        {uploadError && (
          <p className="rounded-md bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-600 dark:bg-red-950/40 dark:text-red-300">
            {uploadError}
          </p>
        )}

        {/* Single-Row Horizontally Scrollable Quick Action Chips */}
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {suggestions.slice(0, 4).map((chip) => (
            <button
              key={chip.id}
              type="button"
              disabled={isStreaming}
              onClick={() =>
                void sendMessage(chip.prompt, {
                  overrideMode: chip.preferWriteMode ? "write" : undefined,
                })
              }
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-lg border border-[#E5E7EB] bg-[#FFFEFA] px-2.5 text-[11.5px] font-medium text-[#374151] transition-colors hover:border-[#D98252]/60 hover:bg-[#F5E5D9]/45 hover:text-[#111827] disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Quoted Follow-up Pill */}
        {followUpQuote && (
          <div className="flex items-start justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-1.5 text-[11px] text-[#4B5563] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            <p className="line-clamp-2 flex-1 italic">
              &ldquo;{followUpQuote}&rdquo;
            </p>
            <button
              type="button"
              aria-label="Clear follow-up quote"
              onClick={() => setFollowUpQuote(null)}
              className="shrink-0 text-[#6B7280] hover:text-[#111827]"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* Free-text Input Composer */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFEFA] p-2 focus-within:border-[#4F46E5] focus-within:ring-2 focus-within:ring-[#4F46E5]/15 dark:border-zinc-700 dark:bg-zinc-900">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleComposerKeyDown}
            rows={2}
            placeholder={
              mode === "write"
                ? "Ask AI to write notes, tables, code, or diagrams..."
                : "Ask about this page or attached PDF/doc..."
            }
            className="min-h-[48px] max-h-[140px] w-full resize-none border-0 bg-transparent p-1 text-[12.5px] leading-relaxed text-[#111827] shadow-none placeholder:text-[#9CA3AF] focus-visible:ring-0 dark:text-zinc-100"
          />

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isUploadingDoc || isStreaming}
                onClick={() => fileInputRef.current?.click()}
                title="Upload PDF, DOC, DOCX, TXT, or MD (Max 5 MB)"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {isUploadingDoc ? (
                  <Spinner className="size-3 text-[#D98252]" />
                ) : (
                  <HugeiconsIcon
                    icon={Attachment01Icon}
                    size={13}
                    strokeWidth={1.9}
                  />
                )}
                <span>{isUploadingDoc ? "Reading..." : "PDF / Doc"}</span>
              </button>
              <span className="text-[10px] text-[#9CA3AF]">Max 5 MB</span>
            </div>

            {isStreaming ? (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={handleStop}
                className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
              >
                <HugeiconsIcon icon={StopIcon} size={12} strokeWidth={2} />
                <span>Stop</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="xs"
                disabled={!input.trim()}
                onClick={() => void sendMessage(input)}
                className="h-7 gap-1 rounded-lg bg-[#4F46E5] px-2.5 text-[11px] font-semibold text-white hover:bg-[#4338CA] disabled:opacity-45"
              >
                <HugeiconsIcon icon={SentIcon} size={12} strokeWidth={2} />
                <span>Send</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Text Selection Floating Popover */}
      {selectionPopover && (
        <div
          data-agent-selection-popover="true"
          style={{
            left: `${selectionPopover.x}px`,
            top: `${selectionPopover.y}px`,
          }}
          className="fixed z-50 flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          <button
            type="button"
            onClick={() => {
              onAddMarkdownToNotebook(
                selectionPopover.text,
                "Add selected text"
              );
              window.getSelection()?.removeAllRanges();
              setSelectionPopover(null);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[#111827] hover:bg-[#F3F4F6] dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <HugeiconsIcon
              icon={NoteAddIcon}
              size={12}
              strokeWidth={1.9}
              className="text-[#4F46E5]"
            />
            <span>Add selection</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddStickyNote(selectionPopover.text);
              window.getSelection()?.removeAllRanges();
              setSelectionPopover(null);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[#111827] hover:bg-[#FEF9C3] dark:text-zinc-100 dark:hover:bg-amber-950/60"
          >
            <HugeiconsIcon
              icon={StickyNote01Icon}
              size={12}
              strokeWidth={1.9}
              className="text-amber-600"
            />
            <span>Add as sticky</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFollowUpQuote(selectionPopover.text);
              window.getSelection()?.removeAllRanges();
              setSelectionPopover(null);
              textareaRef.current?.focus();
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[#111827] hover:bg-[#F5E5D9]/60 dark:text-zinc-100 dark:hover:bg-orange-950/60"
          >
            <HugeiconsIcon
              icon={SparklesIcon}
              size={12}
              strokeWidth={1.9}
              className="text-[#D98252]"
            />
            <span>Ask follow-up</span>
          </button>
        </div>
      )}
    </aside>
  );
}
