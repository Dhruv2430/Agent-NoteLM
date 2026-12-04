import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  ALLOWED_WORKSPACE_IMAGE_MIMES,
  buildWorkspaceUploadKey,
  getWorkspaceAssetFromStorage,
  MAX_WORKSPACE_UPLOAD_BYTES,
  uploadWorkspaceAssetToStorage,
} from "@/lib/storage/s3";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form payload." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const notebookId = String(formData.get("notebookId") ?? "").trim();
  const kind = String(formData.get("kind") ?? "file");
  const requestedKey = String(formData.get("key") ?? "").trim();

  if (!(file instanceof File) || !notebookId) {
    return NextResponse.json(
      { error: "File and notebookId are required." },
      { status: 400 }
    );
  }

  const contentType = file.type || "application/octet-stream";
  if (kind === "image" && !ALLOWED_WORKSPACE_IMAGE_MIMES.has(contentType)) {
    return NextResponse.json(
      { error: "Unsupported image format. Please use PNG, JPG, WebP, or GIF." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_WORKSPACE_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 25 MB." },
      { status: 400 }
    );
  }

  const expectedPrefix = `uploads/${user.id}/`;
  const key =
    requestedKey &&
    requestedKey.startsWith(expectedPrefix) &&
    !requestedKey.includes("..")
      ? requestedKey
      : buildWorkspaceUploadKey({
          userId: user.id,
          notebookId,
          fileName: file.name,
        });

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadWorkspaceAssetToStorage({
      key,
      bytes,
      contentType,
    });
    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    console.error("Failed to upload workspace asset:", error);
    return NextResponse.json(
      { error: "Unable to upload file right now." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";
  const download = request.nextUrl.searchParams.get("download") === "1";
  const filenameParam = request.nextUrl.searchParams.get("filename")?.trim();
  const expectedPrefix = `uploads/${user.id}/`;

  if (!key || !key.startsWith(expectedPrefix) || key.includes("..")) {
    return NextResponse.json({ error: "Invalid asset key." }, { status: 403 });
  }

  try {
    const object = await getWorkspaceAssetFromStorage(key);
    if (!object) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const headers: Record<string, string> = {
      "Content-Type": object.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
    };

    if (download) {
      const fallbackName = key.split("/").pop() || "attachment";
      const safeFilename = (filenameParam || fallbackName).replace(
        /["\r\n]/g,
        "_"
      );
      headers["Content-Disposition"] = `attachment; filename="${safeFilename}"`;
    }

    return new NextResponse(Buffer.from(object.bytes), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Failed to retrieve workspace asset:", error);
    return NextResponse.json(
      { error: "Unable to load asset." },
      { status: 500 }
    );
  }
}
