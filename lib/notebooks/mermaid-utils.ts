export interface ExtractedMermaidDiagram {
  title?: string;
  mermaidCode: string;
  explanation?: string;
}

export type MessageRenderSegment =
  | {
      type: "markdown";
      content: string;
    }
  | {
      type: "diagram";
      title?: string;
      mermaidCode: string;
      explanation?: string;
      isStreaming?: boolean;
    };

const MERMAID_HEADER_REGEX =
  /^\s*(%%\{[\s\S]*?\}%%\s*)?(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|gantt|pie|mindmap|timeline|gitGraph|quadrantChart|requirementDiagram|C4Context|C4Container|C4Component|C4Dynamic|C4Deployment|xychart-beta|block-beta|sankey-beta|packet-beta|architecture-beta|kanban)\b/i;

export function normalizeMermaidCode(raw: string): string {
  let cleaned = raw.replace(/\r\n/g, "\n").trim();

  // Strip surrounding markdown code fences if present
  const fenceMatch = cleaned.match(/^```(?:mermaid)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  // Handle double-escaped newlines if the LLM escaped them twice
  if (!cleaned.includes("\n") && cleaned.includes("\\n")) {
    cleaned = cleaned.replace(/\\n/g, "\n").replace(/\\t/g, "  ");
  }

  return cleaned.trim();
}

export function looksLikeMermaidSyntax(raw: string): boolean {
  const normalized = normalizeMermaidCode(raw);
  return MERMAID_HEADER_REGEX.test(normalized);
}

/**
 * Safely parses a JSON payload (or JSON inside markdown fences) for a Mermaid diagram.
 */
export function parseMermaidJsonObject(
  rawJson: string
): ExtractedMermaidDiagram | null {
  const trimmed = rawJson
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!trimmed.startsWith("{")) return null;

  const candidates = [trimmed, trimmed.replace(/,\s*([}\]])/g, "$1")];
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object") continue;

      const rawCode =
        typeof parsed.mermaidCode === "string"
          ? parsed.mermaidCode
          : typeof parsed.mermaid === "string"
            ? parsed.mermaid
            : typeof parsed.diagramCode === "string"
              ? parsed.diagramCode
              : typeof parsed.code === "string" &&
                  looksLikeMermaidSyntax(parsed.code)
                ? parsed.code
                : null;

      if (!rawCode) continue;

      const mermaidCode = normalizeMermaidCode(rawCode);
      if (!mermaidCode) continue;

      const title =
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : undefined;
      const explanation =
        typeof parsed.explanation === "string" && parsed.explanation.trim()
          ? parsed.explanation.trim()
          : undefined;

      return { title, mermaidCode, explanation };
    } catch {
      // Try next candidate or regex salvage
    }
  }

  // Fallback salvage if JSON contains escaped control chars/newlines inside mermaidCode
  const codeFieldMatch = trimmed.match(
    /"(?:mermaidCode|mermaid|diagramCode)"\s*:\s*"([\s\S]*?)"(?:\s*,\s*"|\s*\})/
  );
  if (codeFieldMatch) {
    const rawVal = codeFieldMatch[1]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "  ");
    const mermaidCode = normalizeMermaidCode(rawVal);
    if (mermaidCode) {
      const titleMatch = trimmed.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const expMatch = trimmed.match(/"explanation"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      return {
        title: titleMatch?.[1]?.replace(/\\"/g, '"').trim() || undefined,
        mermaidCode,
        explanation: expMatch?.[1]?.replace(/\\"/g, '"').replace(/\\n/g, "\n").trim() || undefined,
      };
    }
  }

  return null;
}

/**
 * Finds a balanced `{ ... }` JSON object starting at `startIdx`, respecting string literals.
 * Returns end index (exclusive), or -1 if incomplete while streaming.
 */
function findBalancedJsonEnd(source: string, startIdx: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return i + 1;
      }
    }
  }

  return -1;
}

/**
 * Intercepts ```mermaid fences, ```json { mermaidCode } fences, and raw inline JSON
 * diagram payloads in AI responses so neither chat nor canvas renders raw JSON strings.
 */
export function splitContentWithDiagrams(
  rawText: string,
  options?: { isStreaming?: boolean }
): MessageRenderSegment[] {
  const text = rawText.replace(/\r\n/g, "\n");
  if (!text.trim()) return [];

  const segments: MessageRenderSegment[] = [];
  let cursor = 0;

  const pushMarkdown = (slice: string) => {
    const clean = slice.trim();
    if (!clean) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === "markdown") {
      prev.content = `${prev.content}\n\n${clean}`;
    } else {
      segments.push({ type: "markdown", content: clean });
    }
  };

  while (cursor < text.length) {
    // Look for next fenced block or candidate JSON object containing mermaidCode
    const nextFenceIdx = text.indexOf("```", cursor);
    const remaining = text.slice(cursor);
    const jsonKeyOffset = remaining.search(
      /\{\s*(?:"title"|"mermaidCode"|"mermaid"|"diagramCode")\s*:/
    );
    const nextJsonIdx = jsonKeyOffset >= 0 ? cursor + jsonKeyOffset : -1;

    // Decide whichever marker comes first
    let nextIdx = -1;
    let kind: "fence" | "json" | null = null;

    if (nextFenceIdx >= 0 && (nextJsonIdx < 0 || nextFenceIdx <= nextJsonIdx)) {
      nextIdx = nextFenceIdx;
      kind = "fence";
    } else if (nextJsonIdx >= 0) {
      nextIdx = nextJsonIdx;
      kind = "json";
    }

    if (nextIdx < 0 || !kind) {
      pushMarkdown(text.slice(cursor));
      break;
    }

    if (nextIdx > cursor) {
      pushMarkdown(text.slice(cursor, nextIdx));
    }

    if (kind === "fence") {
      const afterTicks = text.slice(nextIdx + 3);
      const headerLineEnd = afterTicks.indexOf("\n");
      const lang =
        headerLineEnd >= 0
          ? afterTicks.slice(0, headerLineEnd).trim().toLowerCase()
          : afterTicks.trim().toLowerCase();

      const bodyStart = headerLineEnd >= 0 ? nextIdx + 3 + headerLineEnd + 1 : text.length;
      const closeFenceIdx = text.indexOf("\n```", bodyStart);
      const inlineCloseIdx =
        closeFenceIdx >= 0 ? closeFenceIdx : text.indexOf("```", bodyStart);

      if (lang === "mermaid") {
        if (inlineCloseIdx >= 0) {
          const code = normalizeMermaidCode(text.slice(bodyStart, inlineCloseIdx));
          if (code) {
            segments.push({ type: "diagram", mermaidCode: code });
          }
          const closeLineEnd = text.indexOf("\n", inlineCloseIdx + 3);
          cursor = closeLineEnd >= 0 ? closeLineEnd + 1 : text.length;
          continue;
        }
        // Unclosed mermaid fence (e.g. still streaming)
        const partialCode = normalizeMermaidCode(text.slice(bodyStart));
        segments.push({
          type: "diagram",
          mermaidCode: partialCode,
          isStreaming: Boolean(options?.isStreaming),
        });
        cursor = text.length;
        continue;
      }

      if (lang === "json" || lang === "") {
        if (inlineCloseIdx >= 0) {
          const body = text.slice(bodyStart, inlineCloseIdx).trim();
          const parsedDiagram = parseMermaidJsonObject(body);
          if (parsedDiagram) {
            segments.push({
              type: "diagram",
              title: parsedDiagram.title,
              mermaidCode: parsedDiagram.mermaidCode,
              explanation: parsedDiagram.explanation,
            });
            const closeLineEnd = text.indexOf("\n", inlineCloseIdx + 3);
            cursor = closeLineEnd >= 0 ? closeLineEnd + 1 : text.length;
            continue;
          }
        } else {
          const partialBody = text.slice(bodyStart);
          if (
            /"(?:mermaidCode|mermaid|diagramCode)"\s*:/.test(partialBody) &&
            options?.isStreaming
          ) {
            segments.push({
              type: "diagram",
              mermaidCode: "",
              isStreaming: true,
            });
            cursor = text.length;
            continue;
          }
        }
      }

      // Not a mermaid or mermaid-json fence; consume entire fence as plain markdown so we don't loop
      if (inlineCloseIdx >= 0) {
        const closeLineEnd = text.indexOf("\n", inlineCloseIdx + 3);
        const endPos = closeLineEnd >= 0 ? closeLineEnd + 1 : text.length;
        pushMarkdown(text.slice(nextIdx, endPos));
        cursor = endPos;
      } else {
        pushMarkdown(text.slice(nextIdx));
        cursor = text.length;
      }
      continue;
    }

    // kind === "json"
    const jsonEnd = findBalancedJsonEnd(text, nextIdx);
    if (jsonEnd > nextIdx) {
      const candidate = text.slice(nextIdx, jsonEnd);
      const parsedDiagram = parseMermaidJsonObject(candidate);
      if (parsedDiagram) {
        segments.push({
          type: "diagram",
          title: parsedDiagram.title,
          mermaidCode: parsedDiagram.mermaidCode,
          explanation: parsedDiagram.explanation,
        });
        cursor = jsonEnd;
        continue;
      }
      pushMarkdown(candidate);
      cursor = jsonEnd;
      continue;
    }

    // Incomplete JSON while streaming — hide raw JSON if it appears to contain diagram keys
    const tail = text.slice(nextIdx);
    if (
      /"(?:mermaidCode|mermaid|diagramCode)"\s*:/.test(tail) ||
      (options?.isStreaming && /^\{\s*"title"\s*:/.test(tail))
    ) {
      const salvaged = parseMermaidJsonObject(`${tail}"}`);
      segments.push({
        type: "diagram",
        title: salvaged?.title,
        mermaidCode: salvaged?.mermaidCode ?? "",
        isStreaming: Boolean(options?.isStreaming),
      });
      cursor = text.length;
      continue;
    }

    pushMarkdown(tail);
    cursor = text.length;
  }

  return segments;
}

export function extractDiagramsFromText(rawText: string): ExtractedMermaidDiagram[] {
  return splitContentWithDiagrams(rawText)
    .filter(
      (seg): seg is Extract<MessageRenderSegment, { type: "diagram" }> =>
        seg.type === "diagram" && seg.mermaidCode.trim().length > 0
    )
    .map((seg) => ({
      title: seg.title,
      mermaidCode: seg.mermaidCode,
      explanation: seg.explanation,
    }));
}

export function looksLikeRawDiagramJson(text: string): boolean {
  const trimmed = text.trim();
  return (
    trimmed.startsWith("{") &&
    /"(?:mermaidCode|mermaid|diagramCode)"\s*:/.test(trimmed)
  );
}

function sanitizeMermaidId(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, "_");
  if (!cleaned) return fallback;
  return /^[a-zA-Z]/.test(cleaned) ? cleaned : `n_${cleaned}`;
}

function escapeMermaidLabel(label: string): string {
  return label
    .replace(/"/g, "'")
    .replace(/[<>]/g, " ")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

export function nodesEdgesToMermaid(input: {
  layout?: "horizontal" | "vertical" | "grid" | "hub-spoke" | "cycle";
  nodes: Array<{
    id: string;
    label: string;
    sublabel?: string;
    shape?: "rectangle" | "ellipse";
  }>;
  edges?: Array<{ from: string; to: string; label?: string }>;
}): string {
  const dir = input.layout === "vertical" ? "TD" : "LR";
  const idMap = new Map<string, string>();
  const lines: string[] = [`flowchart ${dir}`];

  input.nodes.forEach((node, idx) => {
    const safeId = sanitizeMermaidId(node.id, `N${idx + 1}`);
    idMap.set(node.id, safeId);
    const labelText = node.sublabel?.trim()
      ? `${escapeMermaidLabel(node.label)}\\n${escapeMermaidLabel(node.sublabel)}`
      : escapeMermaidLabel(node.label);
    if (node.shape === "ellipse") {
      lines.push(`  ${safeId}(["${labelText}"])`);
    } else {
      lines.push(`  ${safeId}["${labelText}"]`);
    }
  });

  const edges: Array<{ from: string; to: string; label?: string }> =
    input.edges && input.edges.length > 0
      ? input.edges
      : input.nodes.slice(0, -1).map((n, idx) => ({
          from: n.id,
          to: input.nodes[idx + 1].id,
        }));

  for (const edge of edges) {
    const fromId = idMap.get(edge.from);
    const toId = idMap.get(edge.to);
    if (!fromId || !toId) continue;
    const label = edge.label ? escapeMermaidLabel(edge.label) : "";
    if (label) {
      lines.push(`  ${fromId} -->|"${label}"| ${toId}`);
    } else {
      lines.push(`  ${fromId} --> ${toId}`);
    }
  }

  return lines.join("\n");
}
