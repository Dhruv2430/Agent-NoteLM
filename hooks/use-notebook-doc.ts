"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { generateElementId } from "@/components/notebook-workspace/element-factory";
import {
  PAPER_DIMENSIONS,
  type PagePaperFormat,
  type WorkspacePage,
  type WorkspacePageTemplate,
} from "@/components/notebook-workspace/types";
import {
  buildPageSummary,
  type PageContextSummary,
} from "@/lib/notebooks/page-summary";

export interface NotebookDocSnapshot {
  pages: WorkspacePage[];
  defaultTemplate: WorkspacePageTemplate;
}

export interface AgentPreviewBatch {
  id: string;
  label: string;
  addedElementIds: string[];
  updatedElementIds: string[];
  createdPageIds: string[];
  /** Snapshot immediately before this agent batch, used for Discard */
  beforeSnapshot: NotebookDocSnapshot;
}

const MAX_HISTORY_STEPS = 60;

function cloneDocSnapshot(snapshot: NotebookDocSnapshot): NotebookDocSnapshot {
  return structuredClone(snapshot);
}

function createInitialPages(
  primaryTemplate: WorkspacePageTemplate
): WorkspacePage[] {
  const dims = {
    format: "a4" as const,
    width: PAPER_DIMENSIONS.a4.width,
    height: PAPER_DIMENSIONS.a4.height,
  };
  return [
    {
      id: generateElementId(),
      pageIndex: 0,
      template: primaryTemplate,
      dimensions: dims,
      hasSampleContent: true,
      elements: [],
    },
    {
      id: generateElementId(),
      pageIndex: 1,
      template: primaryTemplate,
      dimensions: dims,
      hasSampleContent: false,
      elements: [],
    },
    {
      id: generateElementId(),
      pageIndex: 2,
      template: primaryTemplate,
      dimensions: dims,
      hasSampleContent: false,
      elements: [],
    },
  ];
}

export function useNotebookDoc(params: {
  initialTemplate: WorkspacePageTemplate;
  initialPages?: WorkspacePage[];
}) {
  const [defaultTemplate, setDefaultTemplate] =
    useState<WorkspacePageTemplate>(params.initialTemplate);

  const [pages, setPages] = useState<WorkspacePage[]>(() =>
    params.initialPages && params.initialPages.length > 0
      ? params.initialPages
      : createInitialPages(params.initialTemplate)
  );

  const [paperFormat, setPaperFormat] = useState<PagePaperFormat>(
    () => params.initialPages?.[0]?.dimensions?.format ?? "a4"
  );

  const [activePageId, setActivePageId] = useState<string>(
    () => params.initialPages?.[0]?.id ?? pages[0]?.id ?? ""
  );

  const [pendingAgentBatch, setPendingAgentBatch] =
    useState<AgentPreviewBatch | null>(null);
  const streamRunRef = useRef<{
    runId: string;
    beforeSnapshot: NotebookDocSnapshot;
  } | null>(null);

  const pastStackRef = useRef<NotebookDocSnapshot[]>([]);
  const futureStackRef = useRef<NotebookDocSnapshot[]>([]);
  const interactionSnapshotRef = useRef<NotebookDocSnapshot | null>(null);
  const textEditTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [historyCounts, setHistoryCounts] = useState({ past: 0, future: 0 });

  const pagesRef = useRef(pages);
  const defaultTemplateRef = useRef(defaultTemplate);
  const activePageIdRef = useRef(activePageId);

  useEffect(() => {
    pagesRef.current = pages;
    defaultTemplateRef.current = defaultTemplate;
    activePageIdRef.current = activePageId;
  }, [pages, defaultTemplate, activePageId]);

  useEffect(() => {
    return () => {
      if (textEditTimerRef.current) clearTimeout(textEditTimerRef.current);
    };
  }, []);

  const syncHistoryCounts = useCallback(() => {
    setHistoryCounts({
      past: pastStackRef.current.length,
      future: futureStackRef.current.length,
    });
  }, []);

  const pushHistorySnapshot = useCallback(
    (snapshot: NotebookDocSnapshot) => {
      pastStackRef.current = [
        ...pastStackRef.current.slice(-(MAX_HISTORY_STEPS - 1)),
        cloneDocSnapshot(snapshot),
      ];
      futureStackRef.current = [];
      syncHistoryCounts();
    },
    [syncHistoryCounts]
  );

  const flushPendingTextSnapshot = useCallback(() => {
    if (textEditTimerRef.current) {
      clearTimeout(textEditTimerRef.current);
      textEditTimerRef.current = null;
    }
    if (interactionSnapshotRef.current) {
      pushHistorySnapshot(interactionSnapshotRef.current);
      interactionSnapshotRef.current = null;
    }
  }, [pushHistorySnapshot]);

  const beginInteractionSnapshot = useCallback(() => {
    flushPendingTextSnapshot();
    interactionSnapshotRef.current = cloneDocSnapshot({
      pages: pagesRef.current,
      defaultTemplate: defaultTemplateRef.current,
    });
  }, [flushPendingTextSnapshot]);

  const commitInteractionSnapshot = useCallback(() => {
    if (interactionSnapshotRef.current) {
      pushHistorySnapshot(interactionSnapshotRef.current);
      interactionSnapshotRef.current = null;
    }
  }, [pushHistorySnapshot]);

  const scheduleDebouncedTextSnapshot = useCallback(() => {
    if (!interactionSnapshotRef.current) {
      interactionSnapshotRef.current = cloneDocSnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      });
    }
    if (textEditTimerRef.current) {
      clearTimeout(textEditTimerRef.current);
    }
    textEditTimerRef.current = setTimeout(() => {
      if (interactionSnapshotRef.current) {
        pushHistorySnapshot(interactionSnapshotRef.current);
        interactionSnapshotRef.current = null;
      }
      textEditTimerRef.current = null;
    }, 650);
  }, [pushHistorySnapshot]);

  /**
   * Apply a document transformation as a single undo step.
   */
  const update = useCallback(
    (
      updater: (current: NotebookDocSnapshot) => NotebookDocSnapshot,
      options?: { recordHistory?: boolean }
    ): NotebookDocSnapshot => {
      const recordHistory = options?.recordHistory ?? true;
      const currentSnapshot: NotebookDocSnapshot = {
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      };
      if (recordHistory) {
        flushPendingTextSnapshot();
        pushHistorySnapshot(currentSnapshot);
      }

      const nextSnapshot = updater(cloneDocSnapshot(currentSnapshot));
      pagesRef.current = nextSnapshot.pages;
      defaultTemplateRef.current = nextSnapshot.defaultTemplate;
      setPages(nextSnapshot.pages);
      setDefaultTemplate(nextSnapshot.defaultTemplate);
      if (nextSnapshot.pages[0]?.dimensions?.format) {
        setPaperFormat(nextSnapshot.pages[0].dimensions.format);
      }
      return currentSnapshot;
    },
    [flushPendingTextSnapshot, pushHistorySnapshot]
  );

  /**
   * Apply an agent run through `update` as a single undo step and mark
   * newly created/modified elements for outlined Keep/Discard preview.
   */
  const applyAgentBatch = useCallback(
    (params: {
      label: string;
      transform: (current: NotebookDocSnapshot) => {
        nextSnapshot: NotebookDocSnapshot;
        addedElementIds: string[];
        updatedElementIds?: string[];
        createdPageIds?: string[];
        nextActivePageId?: string;
      };
    }) => {
      let capturedAdded: string[] = [];
      let capturedUpdated: string[] = [];
      let capturedCreatedPages: string[] = [];
      let capturedNextActivePageId: string | undefined;

      const beforeSnapshot = update((current) => {
        const res = params.transform(current);
        capturedAdded = res.addedElementIds;
        capturedUpdated = res.updatedElementIds ?? [];
        capturedCreatedPages = res.createdPageIds ?? [];
        capturedNextActivePageId = res.nextActivePageId;
        return res.nextSnapshot;
      });

      if (capturedNextActivePageId) {
        activePageIdRef.current = capturedNextActivePageId;
        setActivePageId(capturedNextActivePageId);
      }

      if (
        capturedAdded.length > 0 ||
        capturedUpdated.length > 0 ||
        capturedCreatedPages.length > 0
      ) {
        setPendingAgentBatch({
          id: generateElementId(),
          label: params.label,
          addedElementIds: capturedAdded,
          updatedElementIds: capturedUpdated,
          createdPageIds: capturedCreatedPages,
          beforeSnapshot: cloneDocSnapshot(beforeSnapshot),
        });
      }
    },
    [update]
  );

  const applyAgentStreamStep = useCallback(
    (params: {
      runId: string;
      label: string;
      transform: (current: NotebookDocSnapshot) => {
        nextSnapshot: NotebookDocSnapshot;
        addedElementIds: string[];
        updatedElementIds?: string[];
        createdPageIds?: string[];
        nextActivePageId?: string;
      };
    }) => {
      const isFirstStep = streamRunRef.current?.runId !== params.runId;
      let capturedAdded: string[] = [];
      let capturedUpdated: string[] = [];
      let capturedCreatedPages: string[] = [];
      let capturedNextActivePageId: string | undefined;

      const beforeSnapshot = update(
        (current) => {
          const res = params.transform(current);
          capturedAdded = res.addedElementIds;
          capturedUpdated = res.updatedElementIds ?? [];
          capturedCreatedPages = res.createdPageIds ?? [];
          capturedNextActivePageId = res.nextActivePageId;
          return res.nextSnapshot;
        },
        { recordHistory: isFirstStep }
      );

      if (isFirstStep) {
        streamRunRef.current = {
          runId: params.runId,
          beforeSnapshot: cloneDocSnapshot(beforeSnapshot),
        };
      }

      if (capturedNextActivePageId) {
        activePageIdRef.current = capturedNextActivePageId;
        setActivePageId(capturedNextActivePageId);
      }

      if (
        capturedAdded.length > 0 ||
        capturedUpdated.length > 0 ||
        capturedCreatedPages.length > 0
      ) {
        const rootBefore =
          streamRunRef.current?.beforeSnapshot ?? cloneDocSnapshot(beforeSnapshot);
        setPendingAgentBatch((prev) => {
          if (prev && prev.id === params.runId) {
            return {
              ...prev,
              label: params.label,
              addedElementIds: Array.from(
                new Set([...prev.addedElementIds, ...capturedAdded])
              ),
              updatedElementIds: Array.from(
                new Set([...prev.updatedElementIds, ...capturedUpdated])
              ),
              createdPageIds: Array.from(
                new Set([...prev.createdPageIds, ...capturedCreatedPages])
              ),
            };
          }
          return {
            id: params.runId,
            label: params.label,
            addedElementIds: capturedAdded,
            updatedElementIds: capturedUpdated,
            createdPageIds: capturedCreatedPages,
            beforeSnapshot: rootBefore,
          };
        });
      }
    },
    [update]
  );

  const keepAgentBatch = useCallback(() => {
    streamRunRef.current = null;
    setPendingAgentBatch(null);
  }, []);

  const discardAgentBatch = useCallback(() => {
    if (!pendingAgentBatch) return;
    const before = cloneDocSnapshot(pendingAgentBatch.beforeSnapshot);
    flushPendingTextSnapshot();
    // Pop the matching agent step from past stack if it sits on top so Cmd+Z stays clean
    if (pastStackRef.current.length > 0) {
      pastStackRef.current.pop();
      syncHistoryCounts();
    }
    pagesRef.current = before.pages;
    defaultTemplateRef.current = before.defaultTemplate;
    setPages(before.pages);
    setDefaultTemplate(before.defaultTemplate);
    if (
      !before.pages.some((p) => p.id === activePageIdRef.current) &&
      before.pages[0]
    ) {
      setActivePageId(before.pages[0].id);
    }
    streamRunRef.current = null;
    setPendingAgentBatch(null);
  }, [flushPendingTextSnapshot, pendingAgentBatch, syncHistoryCounts]);

  const undo = useCallback(() => {
    flushPendingTextSnapshot();
    const previous = pastStackRef.current.pop();
    if (!previous) return false;

    futureStackRef.current.push(
      cloneDocSnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      })
    );
    pagesRef.current = previous.pages;
    defaultTemplateRef.current = previous.defaultTemplate;
    setPages(previous.pages);
    setDefaultTemplate(previous.defaultTemplate);
    if (previous.pages[0]?.dimensions?.format) {
      setPaperFormat(previous.pages[0].dimensions.format);
    }
    setPendingAgentBatch(null);
    syncHistoryCounts();
    return true;
  }, [flushPendingTextSnapshot, syncHistoryCounts]);

  const redo = useCallback(() => {
    flushPendingTextSnapshot();
    const next = futureStackRef.current.pop();
    if (!next) return false;

    pastStackRef.current.push(
      cloneDocSnapshot({
        pages: pagesRef.current,
        defaultTemplate: defaultTemplateRef.current,
      })
    );
    pagesRef.current = next.pages;
    defaultTemplateRef.current = next.defaultTemplate;
    setPages(next.pages);
    setDefaultTemplate(next.defaultTemplate);
    if (next.pages[0]?.dimensions?.format) {
      setPaperFormat(next.pages[0].dimensions.format);
    }
    setPendingAgentBatch(null);
    syncHistoryCounts();
    return true;
  }, [flushPendingTextSnapshot, syncHistoryCounts]);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) ?? pages[0],
    [pages, activePageId]
  );

  const getPageSummary = useCallback((pageId?: string): PageContextSummary => {
    const currentPages = pagesRef.current;
    const targetId = pageId ?? activePageIdRef.current;
    const targetPage =
      currentPages.find((p) => p.id === targetId) ?? currentPages[0];
    return buildPageSummary(targetPage, currentPages);
  }, []);

  return {
    pages,
    setPages,
    pagesRef,
    defaultTemplate,
    setDefaultTemplate,
    defaultTemplateRef,
    paperFormat,
    setPaperFormat,
    activePageId,
    setActivePageId,
    activePageIdRef,
    activePage,
    historyCounts,
    pushHistorySnapshot,
    flushPendingTextSnapshot,
    beginInteractionSnapshot,
    commitInteractionSnapshot,
    scheduleDebouncedTextSnapshot,
    update,
    undo,
    redo,
    pendingAgentBatch,
    applyAgentBatch,
    applyAgentStreamStep,
    keepAgentBatch,
    discardAgentBatch,
    getPageSummary,
  };
}
