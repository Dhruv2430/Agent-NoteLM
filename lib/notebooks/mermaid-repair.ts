"use client";

import {
  extractDiagramsFromText,
  normalizeMermaidCode,
} from "@/lib/notebooks/mermaid-utils";

export async function repairMermaidSyntaxViaApi(params: {
  notebookId?: string;
  title?: string;
  mermaidCode: string;
  errorMessage: string;
}): Promise<string> {
  const prompt = [
    "Fix the following invalid Mermaid.js v11 diagram syntax so that mermaid.render() succeeds cleanly.",
    "Preserve the exact meaning, nodes, and relationships, and return ONLY a single ```mermaid fenced code block with no extra commentary.",
    params.title ? `Diagram title: ${params.title}` : "",
    `Mermaid parse error: ${params.errorMessage}`,
    "Broken Mermaid code:",
    "```mermaid",
    params.mermaidCode,
    "```",
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      notebookId: params.notebookId || "demo",
      notebookTitle: "Mermaid Syntax Repair",
      mode: "chat",
      model: "gpt-oss-120b",
      repairDiagram: true,
      pageSummary: "",
      pagesSnapshot: [],
      attachments: [],
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errPayload.error || `Unable to auto-fix syntax (${res.status}).`
    );
  }

  if (!res.body) {
    throw new Error("Missing streaming response while fixing syntax.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = "";
  let currentEvent = "message";
  let collectedText = "";
  let streamError = "";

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

      try {
        const payload = JSON.parse(rawJson) as Record<string, unknown>;
        if (currentEvent === "delta" && typeof payload.text === "string") {
          collectedText += payload.text;
        } else if (
          currentEvent === "error" &&
          typeof payload.message === "string"
        ) {
          streamError = payload.message;
        }
      } catch {
        // Ignore malformed SSE line
      }
    }
  }

  if (streamError) {
    throw new Error(streamError);
  }

  const diagrams = extractDiagramsFromText(collectedText);
  if (diagrams.length > 0 && diagrams[0].mermaidCode.trim()) {
    return diagrams[0].mermaidCode.trim();
  }

  const normalized = normalizeMermaidCode(collectedText);
  if (normalized) {
    return normalized;
  }

  throw new Error("AI did not return valid Mermaid syntax.");
}
