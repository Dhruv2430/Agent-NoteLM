import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  ALLOWED_COVER_MIME_TO_EXT,
  getNotebookCoverFromStorage,
  MAX_COVER_SIZE_BYTES,
  uploadNotebookCoverToStorage,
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
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a cover image file." },
      { status: 400 }
    );
  }

  if (!ALLOWED_COVER_MIME_TO_EXT[file.type]) {
    return NextResponse.json(
      {
        error:
          "Unsupported image format. Please upload a JPG, PNG, WebP, AVIF, or GIF image.",
      },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_COVER_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Cover image must be smaller than 5 MB." },
      { status: 400 }
    );
  }

  try {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadNotebookCoverToStorage({
      userId: user.id,
      bytes: buffer,
      contentType: file.type,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    console.error("Failed to upload notebook cover to CloudHike storage:", error);
    return NextResponse.json(
      { error: "Unable to upload cover image right now. Please try again." },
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
  const expectedPrefix = `covers/${user.id}/`;

  if (!key || !key.startsWith(expectedPrefix) || key.includes("..")) {
    return NextResponse.json(
      { error: "Invalid cover key." },
      { status: 403 }
    );
  }

  try {
    const object = await getNotebookCoverFromStorage(key);
    if (!object) {
      return NextResponse.json(
        { error: "Cover image not found." },
        { status: 404 }
      );
    }

    return new NextResponse(Buffer.from(object.bytes), {
      status: 200,
      headers: {
        "Content-Type": object.contentType,
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Failed to retrieve notebook cover from CloudHike storage:", error);
    return NextResponse.json(
      { error: "Unable to load cover image." },
      { status: 500 }
    );
  }
}
