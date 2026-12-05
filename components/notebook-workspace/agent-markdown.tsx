"use client";

import React, { useMemo, useState } from "react";
import katex from "katex";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { DiagramBlock } from "@/components/notebook-workspace/diagram-block";
import { splitContentWithDiagrams } from "@/lib/notebooks/mermaid-utils";
import { cn } from "@/lib/utils";

type BlockNode =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; language: string; code: string }
  | { type: "equation"; latex: string }
  | { type: "table"; rows: string[][] }
  | {
      type: "list";
      kind: "bullet" | "numbered" | "checklist";
      items: Array<{ text: string; checked?: boolean }>;
    };

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = trimmed
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function parseMarkdownBlocks(markdown: string): BlockNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    const fence = trimmed.match(/^```([a-zA-Z0-9_+-]*)/);
    if (fence) {
      const language = fence[1] || "text";
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) {
        i += 1;
      }
      blocks.push({ type: "code", language, code: codeLines.join("\n") });
      continue;
    }

    if (trimmed.startsWith("$$") || trimmed.startsWith("\\[")) {
      const isBracket = trimmed.startsWith("\\[");
      const endDelim = isBracket ? "\\]" : "$$";
      const singleLine =
        trimmed.length > 4 &&
        trimmed.endsWith(endDelim) &&
        trimmed.indexOf(endDelim, 2) === trimmed.length - endDelim.length;

      let latex = "";
      if (singleLine) {
        latex = trimmed.slice(2, -2).trim();
        i += 1;
      } else {
        const mathLines = [trimmed.slice(2)];
        i += 1;
        while (i < lines.length && !lines[i].trim().includes(endDelim)) {
          mathLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) {
          mathLines.push(lines[i].trim().replace(endDelim, ""));
          i += 1;
        }
        latex = mathLines.join("\n").trim();
      }
      if (latex) {
        blocks.push({ type: "equation", latex });
      }
      continue;
    }

    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const header = splitTableRow(lines[i]);
      const rows: string[][] = [header];
      i += 2;
      while (
        i < lines.length &&
        lines[i].trim().includes("|") &&
        lines[i].trim() !== ""
      ) {
        const row = splitTableRow(lines[i]);
        while (row.length < header.length) row.push("");
        rows.push(row.slice(0, header.length));
        i += 1;
      }
      blocks.push({ type: "table", rows });
      continue;
    }

    const checklistMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
    const bulletMatch = trimmed.match(/^[-*+]\s+(.*)$/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (checklistMatch || bulletMatch || numberedMatch) {
      const kind = checklistMatch
        ? "checklist"
        : numberedMatch
          ? "numbered"
          : "bullet";
      const items: Array<{ text: string; checked?: boolean }> = [];

      while (i < lines.length) {
        const cur = lines[i].trim();
        const cMatch = cur.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
        const bMatch = cur.match(/^[-*+]\s+(.*)$/);
        const nMatch = cur.match(/^\d+[.)]\s+(.*)$/);
        if (kind === "checklist" && cMatch) {
          items.push({
            text: cMatch[2],
            checked: cMatch[1].toLowerCase() === "x",
          });
        } else if (kind === "bullet" && bMatch && !cMatch) {
          items.push({ text: bMatch[1] });
        } else if (kind === "numbered" && nMatch) {
          items.push({ text: nMatch[1] });
        } else {
          break;
        }
        i += 1;
      }
      blocks.push({ type: "list", kind, items });
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: headingMatch[2] });
      i += 1;
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("```") ||
        cur.startsWith("$$") ||
        cur.startsWith("\\[") ||
        /^#{1,3}\s+/.test(cur) ||
        /^[-*+]\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur) ||
        (cur.includes("|") &&
          i + 1 < lines.length &&
          isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur.replace(/^>\s?/, ""));
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return blocks;
}

function renderInlineTokens(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex =
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#111827] dark:text-zinc-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-[#F3F4F6] px-1 py-0.5 font-mono text-[11.5px] text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA] dark:text-indigo-400"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function CodeBlockSnippet({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="my-2 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-2.5 py-1 dark:border-zinc-700 dark:bg-zinc-950">
        <span className="font-mono text-[10.5px] font-medium text-[#6B7280] uppercase dark:text-zinc-400">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <HugeiconsIcon
            icon={copied ? Tick02Icon : Copy01Icon}
            size={11}
            strokeWidth={2}
          />
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-2.5 font-mono text-[11.5px] leading-relaxed text-[#111827] dark:text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function KatexBlock({ latex }: { latex: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: false,
        displayMode: true,
      });
    } catch {
      return "";
    }
  }, [latex]);

  if (!html) {
    return (
      <pre className="my-2 rounded-lg bg-[#F8F9FA] p-2 font-mono text-xs dark:bg-zinc-900">
        {latex}
      </pre>
    );
  }

  return (
    <div
      className="my-2 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-center dark:border-zinc-700 dark:bg-zinc-900"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function AgentMarkdown({
  content,
  notebookId,
  isStreaming = false,
  onDiagramRepaired,
  className,
}: {
  content: string;
  notebookId?: string;
  isStreaming?: boolean;
  onDiagramRepaired?: (oldCode: string, nextCode: string) => void;
  className?: string;
}) {
  const segments = useMemo(
    () => splitContentWithDiagrams(content, { isStreaming }),
    [content, isStreaming]
  );

  if (!content.trim()) return null;

  return (
    <div
      className={cn(
        "space-y-2 text-[13px] leading-relaxed text-[#1F2937] select-text dark:text-zinc-200",
        className
      )}
    >
      {segments.map((seg, segIdx) => {
        if (seg.type === "diagram") {
          return (
            <div key={`diag-${segIdx}`} className="my-2 space-y-1.5">
              <DiagramBlock
                compact
                editable={false}
                notebookId={notebookId}
                title={seg.title}
                mermaidCode={seg.mermaidCode}
                isStreaming={seg.isStreaming}
                onUpdate={(next) => {
                  onDiagramRepaired?.(seg.mermaidCode, next.mermaidCode);
                }}
              />
              {seg.explanation && (
                <p className="text-[12px] leading-relaxed text-[#4B5563] dark:text-zinc-400">
                  {renderInlineTokens(seg.explanation)}
                </p>
              )}
            </div>
          );
        }

        const blocks = parseMarkdownBlocks(seg.content);
        return blocks.map((block, idx) => {
          const blockKey = `${segIdx}-${idx}`;
          if (block.type === "heading") {
            const sizeClass =
              block.level === 1
                ? "text-[15px] font-bold"
                : block.level === 2
                  ? "text-[14px] font-semibold"
                  : "text-[13.5px] font-semibold";
            return (
              <h4
                key={blockKey}
                className={cn(
                  "pt-1 text-[#111827] dark:text-zinc-100",
                  sizeClass
                )}
              >
                {renderInlineTokens(block.text)}
              </h4>
            );
          }

          if (block.type === "code") {
            return (
              <CodeBlockSnippet
                key={blockKey}
                language={block.language}
                code={block.code}
              />
            );
          }

          if (block.type === "equation") {
            return <KatexBlock key={blockKey} latex={block.latex} />;
          }

          if (block.type === "table") {
            return (
              <div
                key={blockKey}
                className="my-2 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white dark:border-zinc-700 dark:bg-zinc-900"
              >
                <table className="w-full border-collapse text-left text-[12px]">
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={cn(
                          rIdx === 0 &&
                            "bg-[#F8F9FA] font-semibold text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
                        )}
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="border-r border-b border-[#E5E7EB] px-2.5 py-1.5 last:border-r-0 dark:border-zinc-700"
                          >
                            {renderInlineTokens(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }

          if (block.type === "list") {
            return (
              <ul key={blockKey} className="space-y-1 pl-1">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2">
                    {block.kind === "checklist" ? (
                      <span
                        className={cn(
                          "mt-1 inline-flex size-3.5 shrink-0 items-center justify-center rounded border text-[9px]",
                          item.checked
                            ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                            : "border-[#D1D5DB] bg-white dark:border-zinc-600 dark:bg-zinc-900"
                        )}
                      >
                        {item.checked ? "✓" : ""}
                      </span>
                    ) : block.kind === "numbered" ? (
                      <span className="w-4 shrink-0 text-right text-[12px] font-semibold text-[#6B7280] tabular-nums">
                        {itemIdx + 1}.
                      </span>
                    ) : (
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#4F46E5] dark:bg-indigo-400" />
                    )}
                    <span
                      className={cn(
                        "min-w-0 flex-1",
                        block.kind === "checklist" &&
                          item.checked &&
                          "text-[#9CA3AF] line-through"
                      )}
                    >
                      {renderInlineTokens(item.text)}
                    </span>
                  </li>
                ))}
              </ul>
            );
          }

          return <p key={blockKey}>{renderInlineTokens(block.text)}</p>;
        });
      })}
    </div>
  );
}
