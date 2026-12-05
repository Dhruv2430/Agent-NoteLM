import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  formatSkillsCatalogForPrompt,
  getSkillById,
  selectActiveSkillsForRequest,
  type NotebookAgentSkill,
} from "@/lib/notebooks/agent-skills";
import {
  getAgentToolDefinitions,
  getDiagramToolDefinitions,
  loadAgentSkillToolSchema,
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
  repairDiagram?: boolean;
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
  ...(process.env.GROQ_MODEL?.trim()
    ? [
        {
          tier: "env",
          id: process.env.GROQ_MODEL.trim(),
          label: process.env.GROQ_MODEL.trim(),
          description: "Groq · Configured",
        },
      ]
    : []),
  {
    tier: "reasoning",
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    description: "Groq · Reasoning",
  },
  {
    tier: "default",
    id: "llama-3.3-70b-versatile",
    label: "Llama 3.3 70B",
    description: "Groq · Default",
  },
  {
    tier: "fast",
    id: "llama-3.1-8b-instant",
    label: "Llama 3.1 8B",
    description: "Groq · Instant",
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

const NON_CHAT_MODEL_PATTERN =
  /(whisper|tts|orpheus|guard|safeguard|embed|rerank|transcribe|distil-whisper|allam)/i;

const GROQ_PREFERRED_ORDER = [
  "openai/gpt-oss-120b",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-3.3-70b-versatile",
  "qwen/qwen3-32b",
  "moonshotai/kimi-k2-instruct",
  "openai/gpt-oss-20b",
  "llama-3.1-8b-instant",
];

function formatGroqModelLabel(id: string): string {
  if (id === "openai/gpt-oss-120b") return "GPT-OSS 120B";
  if (id === "openai/gpt-oss-20b") return "GPT-OSS 20B";
  if (id === "llama-3.3-70b-versatile") return "Llama 3.3 70B";
  if (id === "llama-3.1-8b-instant") return "Llama 3.1 8B";
  if (id.includes("llama-4-maverick")) return "Llama 4 Maverick";
  if (id.includes("llama-4-scout")) return "Llama 4 Scout";
  if (id.includes("qwen3-32b")) return "Qwen3 32B";
  if (id.includes("kimi-k2")) return "Kimi K2";
  return id.split("/").pop() || id;
}

const blockedModelIds = new Set<string>();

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
    const activeCached = cachedModels.models.filter(
      (m) => !blockedModelIds.has(m.id)
    );
    return {
      provider: cfg.provider,
      configured: Boolean(cfg.apiKey),
      baseUrl: cfg.baseUrl,
      models:
        activeCached.length > 0 ? activeCached : [...DEFAULT_GROQ_MODELS],
    };
  }

  let models: ModelOption[] =
    cfg.provider === "groq"
      ? DEFAULT_GROQ_MODELS.filter((m) => !blockedModelIds.has(m.id))
      : DEFAULT_CLOUDHIKE_MODELS.filter((m) => !blockedModelIds.has(m.id));

  if (cfg.apiKey) {
    try {
      const res = await fetch(cfg.modelsUrl, {
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data?: Array<{ id?: string; active?: boolean }>;
        };
        const availableIds = (json.data ?? [])
          .filter((m) => m.active !== false)
          .map((m) => m.id)
          .filter(
            (id): id is string =>
              typeof id === "string" &&
              id.length > 0 &&
              !blockedModelIds.has(id)
          );

        if (cfg.provider === "groq" && availableIds.length > 0) {
          const chatIds = availableIds.filter(
            (id) => !NON_CHAT_MODEL_PATTERN.test(id)
          );
          const envPreferred = process.env.GROQ_MODEL?.trim();
          const rankOf = (id: string) => {
            if (envPreferred && id === envPreferred) return -1;
            const exact = GROQ_PREFERRED_ORDER.indexOf(id);
            if (exact !== -1) return exact;
            if (id.includes("gpt-oss-120b")) return 10;
            if (id.includes("llama-4")) return 11;
            if (id.includes("70b")) return 12;
            if (id.includes("32b")) return 13;
            if (id.includes("8b")) return 20;
            return 30;
          };

          const sorted = Array.from(new Set(chatIds)).sort(
            (a, b) => rankOf(a) - rankOf(b)
          );

          if (sorted.length > 0) {
            models = sorted.slice(0, 8).map((id, idx) => ({
              tier: idx === 0 ? "default" : id.includes("8b") ? "fast" : "chat",
              id,
              label: formatGroqModelLabel(id),
              description: idx === 0 ? "Groq · Default" : "Groq · Available",
            }));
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

  if (models.length === 0) {
    models =
      cfg.provider === "groq"
        ? [...DEFAULT_GROQ_MODELS]
        : [...DEFAULT_CLOUDHIKE_MODELS];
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
  wantsDiagram: boolean;
  repairDiagram?: boolean;
  activeSkills: NotebookAgentSkill[];
  notebookTitle: string;
  pageSummary: string;
  pagesSnapshot: PageSnapshotItem[];
  attachments: AttachedDocumentContext[];
}): string {
  if (params.repairDiagram) {
    return [
      "You are a Mermaid.js v11 syntax repair assistant.",
      "Given broken Mermaid diagram syntax and its parser error, output ONLY a valid repaired ```mermaid code block.",
      "Quote any node labels containing spaces, parentheses, colons, or punctuation (e.g. A[\"Step 1: Parse (JSON)\"]).",
      "Do NOT wrap the output in JSON and do NOT include prose outside the fenced ```mermaid block.",
    ].join(" ");
  }
  const pagesList = params.pagesSnapshot
    .map((p) => {
      const header = `- Page ${p.pageNumber} (id=${p.id}, template=${p.template}, elements=${p.elementCount})`;
      if (params.mode === "chat" && p.summary) {
        return `${header}\n${p.summary.slice(0, 1200)}`;
      }
      return header;
    })
    .join("\n");

  const skillsSection =
    params.activeSkills.length > 0
      ? `\n\n## Loaded Notebook Agent Skills\n${params.activeSkills
          .map((s) => s.instructions)
          .join("\n\n")}\n\nAdditional available skills (load via \`load_agent_skill\` if needed):\n${formatSkillsCatalogForPrompt()}`
      : `\n\n## Available Notebook Agent Skills\n${formatSkillsCatalogForPrompt()}`;

  const base = [
    `You are Inkfolio's AI Notebook Agent working inside the notebook "${params.notebookTitle}".`,
    `You have live visibility into the user's current page, other notebook pages, uploaded PDF/DOC attachments, and specialized visual sketchnote/diagram skills.`,
    ``,
    `## Current Active Page Context`,
    params.pageSummary || "(Blank page)",
    pagesList ? `\n## All Notebook Pages\n${pagesList}` : "",
    skillsSection,
    buildAttachmentsPrompt(params.attachments),
  ]
    .filter(Boolean)
    .join("\n");

  if (params.mode === "write" || params.wantsDiagram) {
    const isDiagramAssist = params.mode === "chat" && params.wantsDiagram;
    return `${base}

## Mode: ${isDiagramAssist ? "DRAW DIAGRAM ON NOTEBOOK + EXPLAIN IN CHAT" : "WRITE TO NOTEBOOK"}
You have live canvas & drawing tools!
- \`draw_diagram\`: **ALWAYS use this tool when the user asks to draw a diagram, illustration, mind map, sequence, timeline, architecture, schema, chart, or visual concept.**
  - **Do NOT just draw plain monochrome flowcharts.** Choose the BEST illustration style for the topic:
    - Concepts / Study Notes / Overview -> \`mindmap\`
    - Workflows / APIs / Interactions / Auth -> \`sequenceDiagram\` (use colored \`rect rgb(238,242,255)\` blocks and \`Note right of\` callouts!)
    - States / Lifecycles -> \`stateDiagram-v2\`
    - Schemas / Models -> \`erDiagram\` or \`classDiagram\`
    - History / Steps / Roadmaps -> \`timeline\` or \`journey\`
    - Comparisons / Proportions -> \`quadrantChart\`, \`pie\`, or \`xychart-beta\`
    - System Architecture -> \`flowchart\` or \`block-beta\` using \`subgraph\` sections AND explicit colorful \`classDef\` styles (e.g., \`classDef blue fill:#DBEAFE,stroke:#2563EB,color:#1E3A8A; classDef green fill:#DCFCE7,stroke:#059669,color:#064E3B; classDef amber fill:#FEF3C7,stroke:#D97706,color:#78350F; classDef purple fill:#F3E8FF,stroke:#7C3AED,color:#4C1D95;\`).
  - Quote node labels with special punctuation like \`A["Input (PDF)"]\` so \`mermaid.render()\` parses cleanly.
  - Do NOT wrap \`mermaidCode\` in backticks or raw JSON text.
- \`add_element\`: Companion drawing & note elements! Combine diagrams with colorful \`shape\` callouts (set \`fillColor\`, \`strokeColor\`, \`label\`, \`sublabel\`), \`sticky-note\` insight cards (\`yellow\`, \`blue\`, \`green\`, \`pink\`, \`purple\`), structured \`list\`, \`table\`, \`code\`, \`equation\`, or \`text\` blocks for a complete illustrated explanation.
- Automatic page continuation: If your diagram or notes do not fit cleanly on the current page, the canvas automatically continues onto the next page WITHOUT cutting any diagram in half!
${
  isDiagramAssist
    ? `- \`create_page\`: Use if starting an illustration on a dedicated fresh page.`
    : `- \`update_element\`: Edit an existing element by its exact \`elementId\`.
- \`delete_element\`: Remove an element by \`elementId\` when requested.
- \`create_page\`: Add a new page (with optional template & title).
- \`change_page_template\`: Switch a page's background template.
- \`read_page\`: Inspect elements on another page by \`pageNumber\` or \`pageId\`.`
}

Placement & Template Format Rules:
1. ALWAYS follow the Active Page's "Template Format Guide" above:
   - If the active page is "lined", place text at x=84 (to the right of the red margin) with width<=640 so it aligns cleanly above the 32px ruled lines.
   - If the active page is a structured template ("cornell-notes", "study-notes", "daily-planner", "weekly-planner", "monthly-planner", "content-planner", "brainstorm", "idea-journal", "research", "project-plan", "technical-notes"), write notes into that template's exact zone coordinates (x, y, width) and match its sections!
2. NEVER place new elements overlapping existing coordinates shown in the active page context. Leave at least 16px gaps, or omit x/y so the workspace places them in free space automatically.
3. For math, use \`equation\` with clean KaTeX LaTeX (without outer $$). For structured comparisons, use \`table\`. For action items/steps, use \`list\` where each item is \`{"text": "...", "checked": false}\`. For key takeaways/recaps, use \`sticky-note\`.
4. After calling tools, stream a helpful explanation in your reply describing the diagram/elements you created and reminding the user they can Keep, Discard, drag, or edit them.`;
  }

  return `${base}

## Mode: REPLY IN CHAT
Respond clearly and concisely in clean Markdown.
- ALWAYS structure your response to fit the Active Page's "Template Format Guide" above (for example, use "## Cues & Questions", "## Detailed Notes", and "## Summary" on Cornell Notes, or day/section headings on Planners/Study Notes/Research/Technical Notes) so that when the user clicks "Add to notebook", each section snaps straight into its matching template zone!
- Use Markdown headings, bullet/numbered/checklist lists, tables, fenced code blocks (\`\`\`lang), fenced Mermaid diagrams (\`\`\`mermaid ... \`\`\`), and KaTeX display math (\`$$...$$\`) when helpful so the user can also click "Add to notebook" to convert your reply directly into notebook elements.
- Never output raw \`{"mermaidCode": ...}\` JSON in prose — always use fenced \`\`\`mermaid syntax if showing a diagram in chat.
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
  modelId: string;
  content: string;
  toolCalls: AccumulatedToolCall[];
}> {
  let lastErrorText = "";

  const tryCandidate = async (
    modelId: string,
    includeTools: boolean
  ): Promise<{
    stream: ReadableStream<Uint8Array>;
    modelId: string;
  } | null> => {
    const bodyPayload: Record<string, unknown> = {
      model: modelId,
      messages: params.messages,
      stream: true,
      temperature: 0.3,
    };
    if (includeTools && params.tools && params.tools.length > 0) {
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
      return { stream: attempt.body, modelId };
    }

    lastErrorText = await attempt.text().catch(() => attempt.statusText);
    const lowerErr = lastErrorText.toLowerCase();
    if (
      attempt.status === 404 ||
      lowerErr.includes("model_not_found") ||
      lowerErr.includes("does not exist or you do not have access")
    ) {
      blockedModelIds.add(modelId);
      cachedModels = null;
      return null;
    }

    if (attempt.status === 400) {
      return null;
    }

    throw new Error(
      `AI request failed (${attempt.status}): ${lastErrorText.slice(0, 300)}`
    );
  };

  const readAttemptStream = async (
    bodyStream: ReadableStream<Uint8Array>
  ): Promise<{
    content: string;
    toolCalls: AccumulatedToolCall[];
  }> => {
    const reader = bodyStream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";
    let reasoningFallback = "";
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
              reasoning?: string | null;
              reasoning_content?: string | null;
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
        } else if (
          typeof delta.reasoning === "string" &&
          delta.reasoning.length > 0
        ) {
          reasoningFallback += delta.reasoning;
        } else if (
          typeof delta.reasoning_content === "string" &&
          delta.reasoning_content.length > 0
        ) {
          reasoningFallback += delta.reasoning_content;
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

    const toolCalls = Array.from(toolCallsMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([, v]) => v);

    // If a reasoning model produced output inside reasoning containing Mermaid/JSON when content is empty, recover it
    if (!content.trim() && toolCalls.length === 0 && reasoningFallback.trim()) {
      const jsonMatch = reasoningFallback.match(
        /\{\s*"title"\s*:[\s\S]*?"mermaidCode"\s*:[\s\S]*?\}/
      );
      const fenceMatch = reasoningFallback.match(/```mermaid[\s\S]*?```/i);
      const recovered = jsonMatch?.[0] || fenceMatch?.[0] || "";
      if (recovered) {
        content = recovered;
        params.onDelta(recovered);
      }
    }

    return { content, toolCalls };
  };

  const hasTools = Boolean(params.tools && params.tools.length > 0);
  const attempts: Array<{ modelId: string; withTools: boolean }> = [];
  for (const modelId of params.modelCandidates) {
    if (!blockedModelIds.has(modelId)) {
      attempts.push({ modelId, withTools: hasTools });
    }
  }
  if (hasTools) {
    for (const modelId of params.modelCandidates) {
      if (!blockedModelIds.has(modelId)) {
        attempts.push({ modelId, withTools: false });
      }
    }
  }

  for (const plan of attempts) {
    if (blockedModelIds.has(plan.modelId)) continue;
    const opened = await tryCandidate(plan.modelId, plan.withTools);
    if (!opened) continue;

    const result = await readAttemptStream(opened.stream);
    if (result.content.trim().length > 0 || result.toolCalls.length > 0) {
      return {
        modelId: opened.modelId,
        content: result.content,
        toolCalls: result.toolCalls,
      };
    }
    lastErrorText = `Model ${opened.modelId} returned an empty response.`;
  }

  throw new Error(
    `AI model unavailable: ${lastErrorText.slice(0, 300) || "No accessible models returned a response."}`
  );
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

  const resolvedIds = resolved.models.map((m) => m.id);
  const groqFallbackIds =
    provider === "groq"
      ? [
          process.env.GROQ_MODEL?.trim(),
          "openai/gpt-oss-120b",
          "meta-llama/llama-4-maverick-17b-128e-instruct",
          "meta-llama/llama-4-scout-17b-16e-instruct",
          "qwen/qwen3-32b",
          "llama-3.1-8b-instant",
          "openai/gpt-oss-20b",
          "llama-3.3-70b-versatile",
        ].filter((v): v is string => Boolean(v))
      : DEFAULT_CLOUDHIKE_MODELS.map((m) => m.id);

  let primaryModels: string[];
  if (!requestedModel || requestedModel === "default" || requestedModel === "haiku") {
    primaryModels = resolvedIds;
  } else if (requestedModel === "sonnet") {
    primaryModels = [resolvedIds[1] || resolvedIds[0]].filter(Boolean);
  } else if (requestedModel === "gpt-oss-120b") {
    const gptOssId = resolvedIds.find((id) =>
      id.toLowerCase().includes("gpt-oss-120b")
    );
    primaryModels = [
      gptOssId || "openai/gpt-oss-120b",
      ...resolvedIds,
    ];
  } else {
    primaryModels = [requestedModel, ...resolvedIds];
  }

  const allCandidates = Array.from(
    new Set([...primaryModels, ...resolvedIds, ...groqFallbackIds])
  ).filter((id) => Boolean(id) && !blockedModelIds.has(id));

  const modelCandidates =
    allCandidates.length > 0
      ? allCandidates
      : Array.from(new Set([...primaryModels, ...groqFallbackIds]));

  const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
  const pagesSnapshot = Array.isArray(body.pagesSnapshot)
    ? body.pagesSnapshot
    : [];
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];

  const repairDiagram = Boolean(body.repairDiagram);
  const lastUserText =
    [...incomingMessages].reverse().find((m) => m.role === "user")?.content ?? "";
  const explicitlyRequestsJsonOutput =
    /"mermaidCode"\s*:|return\s+only\s+a\s+valid\s+json|strict\s+output\s+rules/i.test(
      lastUserText
    );
  const wantsDiagram =
    !repairDiagram &&
    !(mode === "chat" && explicitlyRequestsJsonOutput) &&
    /\b(draw|diagram|illustrat\w*|sketchnote\w*|flowchart|flow\s*chart|mind\s*map|mindmap|sequence|timeline|er\s*diagram|state\s*diagram|architecture|visuali[sz]e|sketch|pipeline|cycle|mermaid|chart)\b/i.test(
      lastUserText
    );

  const activeSkills = repairDiagram
    ? []
    : selectActiveSkillsForRequest({
        userText: lastUserText,
        mode,
        wantsDiagram,
      });

  const systemPrompt = buildSystemPrompt({
    mode,
    wantsDiagram,
    repairDiagram,
    activeSkills,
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

  // Enable full tools in write mode, diagram tools when user asks to draw a diagram in chat mode,
  // and omit tools for pure Q&A so casual chat/PDF Q&A streams directly.
  const tools = repairDiagram
    ? undefined
    : mode === "write"
      ? getAgentToolDefinitions()
      : wantsDiagram
        ? getDiagramToolDefinitions()
        : undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const collectedWriteCalls: AgentWriteToolCall[] = [];
      let fullAssistantText = "";

      try {
        const maxRounds = tools ? 4 : 1;
        let sentMeta = false;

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

          if (!sentMeta) {
            sentMeta = true;
            controller.enqueue(
              encodeSSE("meta", {
                model: turnResult.modelId,
                provider,
                mode,
              })
            );
            for (const skill of activeSkills) {
              controller.enqueue(
                encodeSSE("step", {
                  id: `skill-${skill.id}`,
                  name: "load_agent_skill",
                  label: `Skill: ${skill.name}`,
                })
              );
            }
          }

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

            if (tc.name === "load_agent_skill") {
              let parsedArgs: unknown = {};
              try {
                parsedArgs = JSON.parse(tc.arguments);
              } catch {
                parsedArgs = {};
              }
              const parsedSkill = loadAgentSkillToolSchema.safeParse(parsedArgs);
              const skill = parsedSkill.success
                ? getSkillById(parsedSkill.data.skillId)
                : undefined;
              if (skill) {
                controller.enqueue(
                  encodeSSE("step", {
                    id: tc.id,
                    name: "load_agent_skill",
                    label: `Skill: ${skill.name}`,
                  })
                );
              }
              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                content: skill
                  ? skill.instructions
                  : "Skill not found. Available: sketchnote-illustrator, diagram-architect, handwritten-study-notes.",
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
          collectedWriteCalls.length > 0 &&
          !fullAssistantText.trim()
        ) {
          const fallbackMsg = `Done. Applied ${collectedWriteCalls.length} change${collectedWriteCalls.length === 1 ? "" : "s"} to your notebook — review the outlined preview and choose Keep or Discard.`;
          controller.enqueue(encodeSSE("delta", { text: fallbackMsg }));
        } else if (
          collectedWriteCalls.length === 0 &&
          !fullAssistantText.trim()
        ) {
          controller.enqueue(
            encodeSSE("error", {
              message:
                "The AI model returned an empty response. Please try again or switch models.",
            })
          );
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
