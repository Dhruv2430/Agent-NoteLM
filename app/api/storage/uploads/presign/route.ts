import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotebookById } from "@/lib/notebooks/queries";
import {
  ALLOWED_WORKSPACE_IMAGE_MIMES,
  createPresignedWorkspaceUpload,
  MAX_WORKSPACE_UPLOAD_BYTES,
} from "@/lib/storage/s3";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    notebookId?: string;
    fileName?: string;
    contentType?: string;
    fileSize?: number;
    kind?: "image" | "file";
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const notebookId = typeof body.notebookId === "string" ? body.notebookId.trim() : "";
  const fileName = typeof body.fileName === "string" ? body.fileName.trim() : "";
  const contentType =
    typeof body.contentType === "string" && body.contentType.trim()
      ? body.contentType.trim()
      : "application/octet-stream";
  const fileSize = typeof body.fileSize === "number" ? body.fileSize : 0;
  const kind = body.kind === "image" ? "image" : "file";

  if (!notebookId || !fileName) {
    return NextResponse.json(
      { error: "Notebook ID and file name are required." },
      { status: 400 }
    );
  }

  const notebook = await getUserNotebookById({ id: notebookId, userId: user.id });
  if (!notebook) {
    return NextResponse.json(
      { error: "Notebook not found." },
      { status: 404 }
    );
  }

  if (kind === "image" && !ALLOWED_WORKSPACE_IMAGE_MIMES.has(contentType)) {
    return NextResponse.json(
      { error: "Unsupported image format. Please use PNG, JPG, WebP, or GIF." },
      { status: 400 }
    );
  }

  if (fileSize <= 0 || fileSize > MAX_WORKSPACE_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 25 MB." },
      { status: 400 }
    );
  }

  try {
    const presigned = await createPresignedWorkspaceUpload({
      userId: user.id,
      notebookId,
      fileName,
      contentType,
    });

    return NextResponse.json(
      {
        ...presigned,
        contentType,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to create presigned upload URL:", error);
    return NextResponse.json(
      { error: "Unable to initialize file upload right now." },
      { status: 500 }
    );
  }
}
