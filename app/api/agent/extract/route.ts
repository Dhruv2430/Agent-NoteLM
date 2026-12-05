import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";

const MAX_AGENT_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".md",
  ".markdown",
  ".csv",
  ".json",
]);

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : "";
}

function extractLegacyDocText(buffer: Buffer): string {
  // Best-effort extraction of readable text runs from legacy binary .doc files
  const utf16Runs = buffer
    .toString("utf16le")
    .match(/[\w\s.,;:!?'"()\-–—/%$@#&*+=<>[\]{}]{6,}/g);
  const asciiRuns = buffer
    .toString("latin1")
    .match(/[A-Za-z0-9][A-Za-z0-9\s.,;:!?'"()\-–—/%$@#&*+=<>]{8,}/g);

  const combined = [...(utf16Runs ?? []), ...(asciiRuns ?? [])]
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => /[a-zA-Z]{2,}/.test(s));

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const line of combined) {
    if (!seen.has(line)) {
      seen.add(line);
      unique.push(line);
    }
  }
  return unique.join("\n").slice(0, 80_000);
}

function paginatePlainText(
  text: string,
  charsPerPage = 3200
): Array<{ pageNumber: number; text: string }> {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [{ pageNumber: 1, text: "" }];

  const pages: Array<{ pageNumber: number; text: string }> = [];
  let cursor = 0;
  let pageNumber = 1;
  while (cursor < clean.length) {
    let end = Math.min(clean.length, cursor + charsPerPage);
    if (end < clean.length) {
      const lastBreak = clean.lastIndexOf("\n", end);
      if (lastBreak > cursor + charsPerPage * 0.5) {
        end = lastBreak;
      }
    }
    pages.push({
      pageNumber,
      text: clean.slice(cursor, end).trim(),
    });
    cursor = end;
    pageNumber += 1;
  }
  return pages;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const demoHeader = request.headers.get("x-notebook-demo");
  if (!user && demoHeader !== "1") {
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
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a document or PDF file." },
      { status: 400 }
    );
  }

  if (file.size <= 0) {
    return NextResponse.json(
      { error: "The uploaded file is empty." },
      { status: 400 }
    );
  }

  if (file.size > MAX_AGENT_DOC_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 5 MB maximum limit." },
      { status: 400 }
    );
  }

  const ext = getExtension(file.name);
  const mime = (file.type || "").toLowerCase();
  const isPdf = ext === ".pdf" || mime === "application/pdf";
  const isDocx =
    ext === ".docx" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const isDoc = ext === ".doc" || mime === "application/msword";
  const isPlainText =
    ext === ".txt" ||
    ext === ".md" ||
    ext === ".markdown" ||
    ext === ".csv" ||
    ext === ".json" ||
    mime.startsWith("text/");

  if (!ALLOWED_EXTENSIONS.has(ext) && !isPdf && !isDocx && !isDoc && !isPlainText) {
    return NextResponse.json(
      {
        error:
          "Unsupported file format. Upload PDF, DOC, DOCX, TXT, MD, CSV, or JSON (max 5 MB).",
      },
      { status: 400 }
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);

    if (isPdf) {
      const extracted = await extractText(uint8, { mergePages: false });
      const rawPages = Array.isArray(extracted.text)
        ? extracted.text
        : [String(extracted.text ?? "")];
      const pages = rawPages.map((pageText, idx) => ({
        pageNumber: idx + 1,
        text: pageText.trim(),
      }));
      const combined = pages
        .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
        .join("\n\n")
        .slice(0, 120_000);

      return NextResponse.json(
        {
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "application/pdf",
          totalPages: extracted.totalPages || pages.length,
          pages,
          text: combined,
        },
        { status: 200 }
      );
    }

    if (isDocx) {
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.extractRawText({ buffer });
      const fullText = (result.value || "").trim().slice(0, 120_000);
      const pages = paginatePlainText(fullText);
      return NextResponse.json(
        {
          fileName: file.name,
          fileSize: file.size,
          mimeType:
            file.type ||
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          totalPages: pages.length,
          pages,
          text: fullText,
        },
        { status: 200 }
      );
    }

    if (isDoc) {
      const buffer = Buffer.from(arrayBuffer);
      // Try mammoth first in case a .docx was renamed to .doc
      let fullText = "";
      try {
        const result = await mammoth.extractRawText({ buffer });
        fullText = (result.value || "").trim();
      } catch {
        fullText = extractLegacyDocText(buffer);
      }
      if (!fullText) {
        fullText = extractLegacyDocText(buffer);
      }
      fullText = fullText.slice(0, 120_000);
      const pages = paginatePlainText(fullText);
      return NextResponse.json(
        {
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "application/msword",
          totalPages: pages.length,
          pages,
          text: fullText,
        },
        { status: 200 }
      );
    }

    const fullText = new TextDecoder("utf-8", { fatal: false })
      .decode(uint8)
      .slice(0, 120_000);
    const pages = paginatePlainText(fullText);
    return NextResponse.json(
      {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "text/plain",
        totalPages: pages.length,
        pages,
        text: fullText,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to extract document text:", error);
    return NextResponse.json(
      {
        error:
          "Unable to read this file. Make sure it is not password-protected or corrupted.",
      },
      { status: 422 }
    );
  }
}
