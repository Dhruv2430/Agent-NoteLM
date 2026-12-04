import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  deleteUserNotebook,
  renameUserNotebook,
} from "@/lib/notebooks/queries";
import { deleteNotebookCoverFromStorage } from "@/lib/storage/s3";

export async function PATCH(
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
  if (!rawTitle) {
    return NextResponse.json(
      { error: "Please enter a name for your notebook." },
      { status: 400 }
    );
  }
  if (rawTitle.length > 80) {
    return NextResponse.json(
      { error: "Notebook name must be 80 characters or fewer." },
      { status: 400 }
    );
  }

  try {
    const updated = await renameUserNotebook({
      id,
      userId: user.id,
      title: rawTitle,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Notebook not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ notebook: updated }, { status: 200 });
  } catch (error) {
    console.error("Failed to rename notebook:", error);
    return NextResponse.json(
      { error: "Unable to rename notebook right now. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
    const deleted = await deleteUserNotebook({
      id,
      userId: user.id,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Notebook not found." },
        { status: 404 }
      );
    }

    if (
      deleted.coverType === "custom" &&
      deleted.coverImageKey &&
      deleted.coverImageKey.startsWith(`covers/${user.id}/`)
    ) {
      try {
        await deleteNotebookCoverFromStorage(deleted.coverImageKey);
      } catch (storageError) {
        console.warn(
          "Notebook deleted from DB, but failed to clean up custom cover from S3:",
          storageError
        );
      }
    }

    return NextResponse.json({ deletedId: deleted.id }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete notebook:", error);
    return NextResponse.json(
      { error: "Unable to delete notebook right now. Please try again." },
      { status: 500 }
    );
  }
}
