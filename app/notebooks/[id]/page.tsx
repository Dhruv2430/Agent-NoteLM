import React from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotebookById, type SerializedNotebook } from "@/lib/notebooks/queries";
import { loadNotebookWorkspace } from "@/lib/notebooks/workspace-queries";
import { NotebookWorkspace } from "@/components/notebook-workspace/notebook-workspace";

const DEMO_NOTEBOOK: SerializedNotebook = {
  id: "demo",
  userId: "demo-user",
  title: "Q4 Product Architecture & Research Notes",
  coverType: "preset",
  coverPreset: "cobalt",
  coverImageUrl: null,
  coverImageKey: null,
  templateCategory: "basic",
  defaultTemplate: "lined",
  pinned: false,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-04T15:00:00.000Z",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (id === "demo") {
    return {
      title: `${DEMO_NOTEBOOK.title} | Inkfolio`,
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { title: "Notebook Workspace | Inkfolio" };
  }

  const notebook = await getUserNotebookById({ id, userId: user.id });
  return {
    title: notebook ? `${notebook.title} | Inkfolio` : "Notebook | Inkfolio",
  };
}

export default async function NotebookWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "demo") {
    return <NotebookWorkspace notebook={DEMO_NOTEBOOK} isDemo />;
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/sign-in?next=/notebooks/${encodeURIComponent(id)}`);
  }

  const notebook = await getUserNotebookById({ id, userId: user.id });
  if (!notebook) {
    notFound();
  }

  const workspace = await loadNotebookWorkspace({
    notebookId: notebook.id,
    userId: user.id,
  });

  return (
    <NotebookWorkspace
      notebook={notebook}
      initialPages={workspace?.pages}
    />
  );
}
