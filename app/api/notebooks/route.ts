import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  findCoverPreset,
  findPageTemplate,
  PAGE_TEMPLATES,
  type CoverPresetId,
} from "@/lib/notebooks/catalog";
import {
  createUserNotebook,
  listUserNotebooks,
} from "@/lib/notebooks/queries";
import { buildCoverUrl } from "@/lib/storage/s3";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const items = await listUserNotebooks(user.id);
    return NextResponse.json({ notebooks: items }, { status: 200 });
  } catch (error) {
    console.error("Failed to load user notebooks:", error);
    return NextResponse.json(
      { error: "Unable to load notebooks right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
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

  const coverType = body.coverType === "custom" ? "custom" : "preset";
  const rawPreset =
    typeof body.coverPreset === "string" ? body.coverPreset : "aurora";
  const coverPreset: CoverPresetId = findCoverPreset(rawPreset).id;

  let coverImageKey: string | null = null;
  let coverImageUrl: string | null = null;

  if (coverType === "custom") {
    const key =
      typeof body.coverImageKey === "string" ? body.coverImageKey.trim() : "";
    const expectedPrefix = `covers/${user.id}/`;
    if (!key || !key.startsWith(expectedPrefix) || key.includes("..")) {
      return NextResponse.json(
        { error: "Uploaded custom cover reference is invalid." },
        { status: 400 }
      );
    }
    coverImageKey = key;
    coverImageUrl = buildCoverUrl(key);
  }

  const rawTemplate =
    typeof body.defaultTemplate === "string" ? body.defaultTemplate : "blank";
  const matchedTemplate =
    PAGE_TEMPLATES.find((template) => template.id === rawTemplate) ??
    findPageTemplate(rawTemplate);

  try {
    const created = await createUserNotebook({
      userId: user.id,
      title: rawTitle,
      coverType,
      coverPreset,
      coverImageUrl,
      coverImageKey,
      templateCategory: matchedTemplate.category,
      defaultTemplate: matchedTemplate.id,
    });

    return NextResponse.json({ notebook: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create notebook in database:", error);
    return NextResponse.json(
      { error: "Unable to create notebook right now. Please try again." },
      { status: 500 }
    );
  }
}
