import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAgentToolDefinitions,
  parseAgentToolCall,
  readPageToolSchema,
  type AgentWriteToolCall,
} from "@/lib/notebooks/elements";
import type { AttachedDocumentContext } from "@/lib/notebooks/page-summary";

export const runtime = "nodejs";

type AgentMode = "chat" | "write";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

interface PageSnapshotItem {
  id: string;
  pageNumber: number;
  template: string;
  dimensions?: { width: number; height: number };
  elementCount: number;
  summary: string;
}

interface AgentRequestBody {
  notebookId?: string;
  notebookTitle?: string;
  mode?: AgentMode;
  model?: string;
  pageSummary?: string;
  pagesSnapshot?: PageSnapshotItem[];
  messages?: IncomingMessage[];
  attachments?: AttachedDocumentContext[];
}

interface OpenAIChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

interface ModelOption {
  tier: string;
  id: string;
  label: string;
  description: string;
}

function getAIConfig() {
  const groqKey =
    process.env.GROQ_API_KEY?.trim() ||
    process.env.GROQ_API?.trim() ||
    process.env.GROG_API?.trim() ||
    "";

  const cloudhikeKey =
    process.env.AI_API_KEY?.trim() ||
    process.env.CLOUDHIKE_AI_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    "";

  const explicitBase =
    process.env.GROQ_BASE_URL?.trim() ||
    process.env.AI_BASE_URL?.trim() ||
    process.env.CLOUDHIKE_AI_BASE_URL?.trim() ||
    process.env.OPENAI_BASE_URL?.trim() ||
    "";

  const useGroq =
    Boolean(groqKey) ||
    explicitBase.toLowerCase().includes("groq.com") ||
    (!cloudhikeKey && Boolean(groqKey));

  const apiKey = useGroq ? groqKey || cloudhikeKey : cloudhikeKey || groqKey;
  const rawBase =
    explicitBase ||
    (useGroq
      ? "https://api.groq.com/openai/v1"
      : "https://cloudhike.dev/api/ai/v1");

  const baseUrl = rawBase.replace(/\/+$/, "");
  const completionsUrl = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;
  const modelsUrl = baseUrl.endsWith("/chat/completions")
    ? `${baseUrl.slice(0, -"/chat/completions".length)}/models`
    : `${baseUrl}/models`;

  return {
    provider: useGroq ? ("groq" as const) : ("cloudhike" as const),
    baseUrl,
    completionsUrl,
    modelsUrl,
    apiKey,
  };
}

const DEFAULT_GROQ_MODELS: ModelOption[] = [
  {
    tier: "default",
    id: process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile",
    label: "Llama 3.3 70B",
    description: "Groq · Default & tool use",
  },
  {
    tier: "fast",
    id: "llama-3.1-8b-instant",
    label: "Llama 3.1 8B",
    description: "Groq · Ultra-fast",
  },
];

const DEFAULT_CLOUDHIKE_MODELS: ModelOption[] = [
  {
    tier: "default",
    id:
      process.env.AI_MODEL_HAIKU?.trim() ||
      process.env.AI_DEFAULT_MODEL?.trim() ||
      "anthropic/claude-haiku-4.5",
    label: "Claude Haiku",
    description: "CloudHike · Default",
  },
  {
    tier: "sonnet",
    id: process.env.AI_MODEL_SONNET?.trim() || "anthropic/claude-sonnet-4.6",
    label: "Claude Sonnet",
    description: "CloudHike · Deep reasoning",
  },
];

let cachedModels: {
  cacheKey: string;
  fetchedAt: number;
  models: ModelOption[];
} | null = null;

async function resolveProviderModels(): Promise<{
  provider: "groq" | "cloudhike";
  configured: boolean;
  baseUrl: string;
  models: ModelOption[];
}> {
  const cfg = getAIConfig();
  const cacheKey = `${cfg.provider}:${cfg.baseUrl}:${Boolean(cfg.apiKey)}`;
  const now = Date.now();
  if (
    cachedModels &&
    cachedModels.cacheKey === cacheKey &&
    now - cachedModels.fetchedAt < 5 * 60_000
  ) {
    return {
      provider: cfg.provider,
      configured: Boolean(cfg.apiKey),
      baseUrl: cfg.baseUrl,
      models: cachedModels.models,
    };
  }

  let models: ModelOption[] =
    cfg.provider === "groq"
      ? [...DEFAULT_GROQ_MODELS]
      : [...DEFAULT_CLOUDHIKE_MODELS];

  if (cfg.apiKey) {
    try {
      const res = await fetch(cfg.modelsUrl, {
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: Array<{ id?: string }> };
        const availableIds = (json.data ?? [])
          .map((m) => m.id)
          .filter((id): id is string => typeof id === "string");

        if (cfg.provider === "groq" && availableIds.length > 0) {
          const picked: ModelOption[] = [];
          const llama70b =
            availableIds.find((id) => id === "llama-3.3-70b-versatile") ||
            availableIds.find((id) => id.includes("70b"));
          const llama8b =
            availableIds.find((id) => id === "llama-3.1-8b-instant") ||
            availableIds.find((id) => id.includes("8b"));
          const gptOss = availableIds.find((id) => id.includes("gpt-oss-120b"));
          const llama4 = availableIds.find((id) => id.includes("llama-4"));

          if (llama70b) {
            picked.push({
              tier: "default",
              id: llama70b,
              label: "Llama 3.3 70B",
              description: "Groq · Default",
            });
          }
          if (llama8b) {
            picked.push({
              tier: "fast",
              id: llama8b,
              label: "Llama 3.1 8B",
              description: "Groq · Instant",
            });
          }
          if (llama4) {
            picked.push({
              tier: "llama4",
              id: llama4,
              label: llama4.split("/").pop() || llama4,
              description: "Groq · Llama 4",
            });
          }
          if (gptOss) {
            picked.push({
              tier: "reasoning",
              id: gptOss,
              label: "GPT-OSS 120B",
              description: "Groq · Reasoning",
            });
          }
          if (picked.length > 0) {
            models = picked;
          }
        } else if (cfg.provider === "cloudhike" && availableIds.length > 0) {
          const claudeModels = availableIds.filter((id) =>
            id.toLowerCase().includes("claude")
          );
          const haiku = claudeModels.find((id) =>
            id.toLowerCase().includes("haiku")
          );
          const sonnet = claudeModels.find((id) =>
            id.toLowerCase().includes("sonnet")
          );
          if (haiku || sonnet) {
            models = [
              {
                tier: "default",
                id: haiku || DEFAULT_CLOUDHIKE_MODELS[0].id,
                label: "Claude Haiku",
                description: "CloudHike · Default",
              },
              {
                tier: "sonnet",
                id: sonnet || DEFAULT_CLOUDHIKE_MODELS[1].id,
                label: "Claude Sonnet",
                description: "CloudHike · Deep reasoning",
              },
            ];
          }
        }
      }
    } catch {
      // Fallback to default model options
    }
  }

  cachedModels = { cacheKey, fetchedAt: now, models };
  return {
    provider: cfg.provider,
    configured: Boolean(cfg.apiKey),
    baseUrl: cfg.baseUrl,
    models,
  };
}

export async function GET() {
  const resolved = await resolveProviderModels();
  return NextResponse.json(
    {
      configured: resolved.configured,
      provider: resolved.provider,
      baseUrl: resolved.baseUrl,
      defaultModel: resolved.models[0]?.id,
      models: resolved.models,
    },
    { status: 200 }
  );
}

function buildAttachmentsPrompt(attachments: AttachedDocumentContext[]): string {
  if (attachments.length === 0) return "";
  const sections = attachments.map((doc, idx) => {
    const pageBlocks =
      doc.pages && doc.pages.length > 0
        ? doc.pages
            .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
            .join("\n\n")
            .slice(0, 36_000)
        : doc.text.slice(0, 36_000);

    return `### Attached Document ${idx + 1}: ${doc.fileName} (${doc.totalPages} page${doc.totalPages === 1 ? "" : "s"})\n${pageBlocks}`;
  });
  return `\n\n## Attached User Documents (max 5 MB each)\nUse these exact document contents (including page numbers) to answer questions, summarize, or create notebook notes:\n\n${sections.join("\n\n")}`;
}

function buildSystemPrompt(params: {
  mode: AgentMode;
  notebookTitle: string;
  pageSummary: string;
  pagesSnapshot: PageSnapshotItem[];
  attachments: AttachedDocumentContext[];
}): string {
  const pagesList = params.pagesSnapshot
    .map((p) => {
      const header = `- Page ${p.pageNumber} (id=${p.id}, template=${p.template}, elements=${p.elementCount})`;
      if (params.mode === "chat" && p.summary) {
        return `${header}\n${p.summary.slice(0, 1200)}`;
      }
      return header;
    })
    .join("\n");

  const base = [
    `You are Inkfolio's AI Notebook Agent working inside the notebook "${params.notebookTitle}".`,
    `You have live visibility into the user's current page, other notebook pages, and any uploaded PDF/DOC attachments.`,
    ``,
    `## Current Active Page Context`,
    params.pageSummary || "(Blank page)",
    pagesList ? `\n## All Notebook Pages\n${pagesList}` : "",
    buildAttachmentsPrompt(params.attachments),
  ]
    .filter(Boolean)
    .join("\n");

  if (params.mode === "write") {
    return `${base}

## Mode: WRITE TO NOTEBOOK
You are in Write mode. Directly create, update, or organize real notebook elements using the provided tools:
- \`add_element\`: Create \`text\`, \`sticky-note\`, \`list\` (bullet/numbered/checklist), \`table\`, \`code\`, \`equation\` (LaTeX), or \`shape\` (rectangle, ellipse, line, arrow).
- \`update_element\`: Edit an existing element by its exact \`elementId\`.
- \`delete_element\`: Remove an element by \`elementId\` when requested.
- \`create_page\`: Add a new page (with optional template & title).
- \`change_page_template\`: Switch a page's background template (blank, lined, grid, dot-grid, cornell, weekly-planner, daily-planner, etc.).
- \`read_page\`: Inspect elements on another page by \`pageNumber\` or \`pageId\` before referencing or editing it.

Placement & Formatting Rules:
1. NEVER place new elements overlapping existing coordinates shown in the active page context. Leave at least 16px gaps, or omit x/y so the workspace places them in free space automatically.
2. When drawing a diagram (multiple shapes + arrows + labels), pass a shared \`diagramGroup\` (e.g. "flow-1") and clean relative coordinates (x, y, width, height) inside a free area so arrows connect cleanly.
3. For math, use \`equation\` with clean KaTeX LaTeX (without outer $$). For structured comparisons, use \`table\`. For action items/steps, use \`list\` where each item is \`{"text": "...", "checked": false}\`. For key takeaways/recaps, use \`sticky-note\`.
4. After calling tools, write a short 1-2 sentence confirmation explaining what you created or updated and reminding the user they can Keep, Discard, drag, or edit the elements.`;
  }

  return `${base}

## Mode: REPLY IN CHAT
Respond clearly and concisely in clean Markdown.
- Use Markdown headings, bullet/numbered/checklist lists, tables, fenced code blocks (\`\`\`lang), and KaTeX display math (\`$$...$$\`) when helpful so the user can also click "Add to notebook" to convert your reply directly into notebook elements.
- If the user asks about an uploaded PDF or document (or specific page numbers in it), cite the page numbers accurately.
- If the user asks about the current notebook page or another page, reference the actual elements on the page.`;
}

function encodeSSE(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(
    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  );
}

interface AccumulatedToolCall {
  id: string;
  name: string;
  arguments: string;
}

async function streamUpstreamTurn(params: {
  completionsUrl: string;
  apiKey: string;
  modelCandidates: string[];
  messages: OpenAIChatMessage[];
  tools?: ReturnType<typeof getAgentToolDefinitions>;
  onDelta: (text: string) => void;
  signal: AbortSignal;
}): Promise<{
  content: string;
  toolCalls: AccumulatedToolCall[];
}> {
  let response: Response | null = null;
  let lastErrorText = "";

  for (const modelId of params.modelCandidates) {
    const bodyPayload: Record<string, unknown> = {
      model: modelId,
      messages: params.messages,
      stream: true,
      temperature: 0.3,
    };
    if (params.tools && params.tools.length > 0) {
      bodyPayload.tools = params.tools;
      bodyPayload.tool_choice = "auto";
    }

    const attempt = await fetch(params.completionsUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify(bodyPayload),
      signal: params.signal,
    });

    if (attempt.ok && attempt.body) {
      response = attempt;
      break;
    }

    lastErrorText = await attempt.text().catch(() => attempt.statusText);
    if (attempt.status !== 400 && attempt.status !== 404) {
      throw new Error(
        `AI request failed (${attempt.status}): ${lastErrorText.slice(0, 300)}`
      );
    }
  }

  if (!response || !response.body) {
    throw new Error(
      `AI model unavailable: ${lastErrorText.slice(0, 300) || "No response body"}`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  const toolCallsMap = new Map<number, AccumulatedToolCall>();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith("data:")) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === "[DONE]") continue;

      let parsed: {
        choices?: Array<{
          delta?: {
            content?: string | null;
            tool_calls?: Array<{
              index?: number;
              id?: string;
              function?: { name?: string; arguments?: string };
            }>;
          };
        }>;
      };
      try {
        parsed = JSON.parse(dataStr) as typeof parsed;
      } catch {
        continue;
      }

      const delta = parsed.choices?.[0]?.delta;
      if (!delta) continue;

      if (typeof delta.content === "string" && delta.content.length > 0) {
        content += delta.content;
        params.onDelta(delta.content);
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index ?? 0;
          const existing = toolCallsMap.get(idx) ?? {
            id: tc.id || `call_${idx}_${Date.now()}`,
            name: "",
            arguments: "",
          };
          if (tc.id) existing.id = tc.id;
          if (tc.function?.name) existing.name += tc.function.name;
          if (tc.function?.arguments) existing.arguments += tc.function.arguments;
          toolCallsMap.set(idx, existing);
        }
      }
    }
  }

  return {
    content,
    toolCalls: Array.from(toolCallsMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([, v]) => v),
  };
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  let body: AgentRequestBody;
  try {
    body = (await request.json()) as AgentRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const isDemo = body.notebookId === "demo";
  if (!user && !isDemo) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { completionsUrl, apiKey, provider } = getAIConfig();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI API key is not configured. Add GROQ_API_KEY (or GROG_API / AI_API_KEY) to your .env file.",
      },
      { status: 503 }
    );
  }

  const mode: AgentMode = body.mode === "write" ? "write" : "chat";
  const resolved = await resolveProviderModels();
  const requestedModel = (body.model ?? "").trim();

  let modelCandidates: string[];
  if (!requestedModel || requestedModel === "default" || requestedModel === "haiku") {
    modelCandidates = Array.from(
      new Set([
        resolved.models[0]?.id,
        ...(provider === "groq"
          ? ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]
          : DEFAULT_CLOUDHIKE_MODELS.map((m) => m.id)),
      ].filter((v): v is string => Boolean(v)))
    );
  } else if (requestedModel === "sonnet") {
    modelCandidates = Array.from(
      new Set([
        resolved.models[1]?.id || resolved.models[0]?.id,
        ...(provider === "groq"
          ? ["llama-3.3-70b-versatile"]
          : [DEFAULT_CLOUDHIKE_MODELS[1].id]),
      ].filter((v): v is string => Boolean(v)))
    );
  } else {
    modelCandidates = Array.from(
      new Set([requestedModel, resolved.models[0]?.id].filter((v): v is string => Boolean(v)))
    );
  }

  const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
  const pagesSnapshot = Array.isArray(body.pagesSnapshot)
    ? body.pagesSnapshot
    : [];
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];

  const systemPrompt = buildSystemPrompt({
    mode,
    notebookTitle: body.notebookTitle || "Untitled Notebook",
    pageSummary: body.pageSummary || "",
    pagesSnapshot,
    attachments,
  });

  const conversation: OpenAIChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...incomingMessages
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string"
      )
      .slice(-16)
      .map((m) => ({
        role: m.role,
        content: m.content,
      })),
  ];

  // Omit tools in chat mode so casual chat and PDF Q&A stream directly without tool quirks
  const tools = mode === "write" ? getAgentToolDefinitions() : undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const collectedWriteCalls: AgentWriteToolCall[] = [];
      let fullAssistantText = "";

      try {
        controller.enqueue(
          encodeSSE("meta", {
            model: modelCandidates[0],
            provider,
            mode,
          })
        );

        const maxRounds = mode === "write" ? 4 : 1;

        for (let round = 0; round < maxRounds; round += 1) {
          const turnResult = await streamUpstreamTurn({
            completionsUrl,
            apiKey,
            modelCandidates,
            messages: conversation,
            tools: round < maxRounds - 1 ? tools : undefined,
            onDelta: (text) => {
              fullAssistantText += text;
              controller.enqueue(encodeSSE("delta", { text }));
            },
            signal: request.signal,
          });

          if (turnResult.toolCalls.length === 0) {
            break;
          }

          conversation.push({
            role: "assistant",
            content: turnResult.content || null,
            tool_calls: turnResult.toolCalls.map((tc) => ({
              id: tc.id,
              type: "function",
              function: {
                name: tc.name,
                arguments: tc.arguments,
              },
            })),
          });

          for (const tc of turnResult.toolCalls) {
            if (tc.name === "read_page") {
              let parsedArgs: unknown = {};
              try {
                parsedArgs = JSON.parse(tc.arguments);
              } catch {
                parsedArgs = {};
              }
              const parsedRead = readPageToolSchema.safeParse(parsedArgs);
              let toolOutput = "Page not found.";
              if (parsedRead.success) {
                const found = pagesSnapshot.find((p) =>
                  parsedRead.data.pageId
                    ? p.id === parsedRead.data.pageId
                    : p.pageNumber === parsedRead.data.pageNumber
                );
                if (found) {
                  toolOutput = `Page ${found.pageNumber} (id=${found.id}, template=${found.template}):\n${found.summary || "(empty page)"}`;
                }
              }
              controller.enqueue(
                encodeSSE("step", {
                  id: tc.id,
                  name: "read_page",
                  label: "Read notebook page",
                })
              );
              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                content: toolOutput,
              });
              continue;
            }

            const validated = parseAgentToolCall(tc.id, tc.name, tc.arguments);
            if (validated.ok) {
              collectedWriteCalls.push(validated.call);
              controller.enqueue(encodeSSE("tool_call", validated.call));
              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                content: JSON.stringify({
                  ok: true,
                  queued: true,
                  tool: validated.call.name,
                }),
              });
            } else {
              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                content: JSON.stringify({
                  ok: false,
                  error: validated.error,
                }),
              });
            }
          }
        }

        if (
          mode === "write" &&
          collectedWriteCalls.length > 0 &&
          !fullAssistantText.trim()
        ) {
          const fallbackMsg = `Done. Applied ${collectedWriteCalls.length} change${collectedWriteCalls.length === 1 ? "" : "s"} to your notebook — review the outlined preview and choose Keep or Discard.`;
          controller.enqueue(encodeSSE("delta", { text: fallbackMsg }));
        }

        controller.enqueue(
          encodeSSE("done", {
            toolCallsCount: collectedWriteCalls.length,
          })
        );
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          const message =
            error instanceof Error
              ? error.message
              : "Unexpected AI Agent error.";
          controller.enqueue(encodeSSE("error", { message }));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
