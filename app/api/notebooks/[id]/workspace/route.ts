import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  loadNotebookWorkspace,
  saveNotebookWorkspace,
  type WorkspaceBatchSavePayload,
} from "@/lib/notebooks/workspace-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { error: "Notebook ID is required." },
      { status: 400 }
    );
  }

  try {
    const data = await loadNotebookWorkspace({
      notebookId: id,
      userId: user.id,
    });

    if (!data) {
      return NextResponse.json(
        { error: "Notebook not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Failed to load notebook workspace:", error);
    return NextResponse.json(
      { error: "Unable to load notebook workspace." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { error: "Notebook ID is required." },
      { status: 400 }
    );
  }

  let body: WorkspaceBatchSavePayload;
  try {
    body = (await request.json()) as WorkspaceBatchSavePayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!body || !Array.isArray(body.pages)) {
    return NextResponse.json(
      { error: "Workspace payload must include a pages array." },
      { status: 400 }
    );
  }

  try {
    const result = await saveNotebookWorkspace({
      notebookId: id,
      userId: user.id,
      payload: body,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Notebook not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error && error.message.startsWith("Unauthorized")
        ? error.message
        : "Unable to save notebook workspace.";
    const status = message.startsWith("Unauthorized") ? 403 : 500;
    console.error("Failed to save notebook workspace:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
