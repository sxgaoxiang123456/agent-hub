import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { streamObject } from "ai";
import { after } from "next/server";
import {
  playgroundRequestSchema,
  agentRunRecordSchema,
} from "@/shared/schemas/playground";
import { writeRunAndSpans } from "@/lib/runhistory/write-run";
import type { SpanFlat } from "@/shared/schemas/runhistory";

// ═══════════════════════════════════════════════════════════
// [可改] Runtime & Duration
// ═══════════════════════════════════════════════════════════

export const runtime = "edge";
export const maxDuration = 60; // 最长 60s，按实际模型响应时间调整

// ═══════════════════════════════════════════════════════════
// [可改] Provider 工厂
// ═══════════════════════════════════════════════════════════

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL, // 可选：走代理或 OpenRouter
});

const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.ANTHROPIC_BASE_URL, // 可选
});

const deepseek = createOpenAICompatible({
  name: "deepseek",
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1",
});

// ═══════════════════════════════════════════════════════════
// System Prompt — 强制结构化 JSON 输出
// ═══════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `你正在被 AgentHub Playground 调用。请将你的思考过程、工具调用（如有）、和最终答案输出为以下 JSON 格式。严格遵守，不要返回任何 schema 之外的文字。

{
  "thinking": [
    {
      "id": "请生成唯一ID如 thk_001, thk_002...",
      "content": "你的真实思考内容，纯文本",
      "timestamp": "请填写当前真实ISO 8601时间"
    }
  ],
  "toolCalls": [],
  "answer": "你的最终答案，markdown 格式",
  "modelId": "请填写用户在请求中指定的模型ID",
  "status": "complete",
  "cardStates": {
    "thinking": "complete",
    "toolCalls": "missing",
    "answer": "complete"
  },
  "finishedAt": "请填写当前真实ISO 8601时间"
}

输出规则：
1. 按 thinking → toolCalls → answer 顺序生成，不要先出 answer 再补 thinking
2. thinking 每条 content 用纯文本，你实际怎么思考就怎么写，不要写示例占位符
3. 没有调用工具时 toolCalls 为空数组 []
4. answer 用 markdown 格式，在思考/工具调用完成后才开始写
5. cardStates 如实标记：有内容写 "complete"，无内容写 "missing"
6. timestamp 和 finishedAt 必须填真实的当前 ISO 8601 时间
7. id 字段自行生成唯一字符串
8. 禁止返回纯文本，所有内容必须填入 JSON 字段中`;

// ═══════════════════════════════════════════════════════════
// Model → Provider 路由表
// ═══════════════════════════════════════════════════════════

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ModelConfig = {
  getModel: () => any; // 返回 LanguageModelV3 实例
  modelId: string;
};

const MODEL_REGISTRY: Record<string, ModelConfig> = {
  "gpt-5.3": {
    getModel: () => openai("gpt-5.3"),
    modelId: "gpt-5.3",
  },
  "claude-4.7": {
    getModel: () => anthropic("claude-sonnet-4-7"),
    modelId: "claude-sonnet-4-7",
  },
  "deepseek-v3.2": {
    // DeepSeek v4-pro 是 reasoning 模型，streamObject 时 content 为空
    // (所有输出放到 reasoning_content)。改用 deepseek-chat 非 reasoning
    // 模型，structured outputs 走 json_object 兜底。
    getModel: () =>
      deepseek.languageModel("deepseek-chat", {
        supportsStructuredOutputs: false,
      }),
    modelId: "deepseek-chat",
  },
};

// ═══════════════════════════════════════════════════════════
// Rate Limiter（降级友好：env 未配时跳过限流）
// ═══════════════════════════════════════════════════════════

async function checkRateLimit(
  req: Request
): Promise<{ allowed: boolean; retryAfter?: number }> {
  try {
    // Upstash rate limiter 需要 Redis URL + Token 环境变量
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      console.warn("[playground/stream] Upstash env 未配置，跳过 rate limit");
      return { allowed: true };
    }

    const { Ratelimit } = await import("@upstash/ratelimit");
    const { Redis } = await import("@upstash/redis");

    const redis = Redis.fromEnv();
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "60s"),
      analytics: false,
    });

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
    const { success, reset } = await ratelimit.limit(`playground:${ip}`);

    if (!success) {
      const retryAfter = Math.ceil((reset - Date.now()) / 1000);
      return { allowed: false, retryAfter };
    }

    return { allowed: true };
  } catch (err) {
    console.error("[playground/stream] rate limiter 初始化失败:", err);
    return { allowed: true }; // 降级：不限流
  }
}

// ═══════════════════════════════════════════════════════════
// Error 响应工厂
// ═══════════════════════════════════════════════════════════

function errorResponse(
  body: Record<string, unknown>,
  status: number
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// ═══════════════════════════════════════════════════════════
// POST /api/playground/stream
// ═══════════════════════════════════════════════════════════

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(req: Request): Promise<Response> {
  // 0. 初始化 Trace 采集
  const runId = makeId("run");
  const spanId = makeId("span");
  const runStartTime = Date.now();
  const spanStartTime = runStartTime;

  // 1. Rate limit 检查
  const rateLimit = await checkRateLimit(req);
  if (!rateLimit.allowed) {
    return errorResponse(
      {
        error: "rate_limited",
        retryAfter: rateLimit.retryAfter ?? 30,
      },
      429
    );
  }

  // 2. 请求体校验
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse(
      { error: "invalid_json", message: "请求体不是有效的 JSON" },
      400
    );
  }

  const parsed = playgroundRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      {
        error: "invalid_request",
        details: parsed.error.format(),
      },
      400
    );
  }

  const { modelId, prompt } = parsed.data;
  const promptSummary =
    prompt.trim().slice(0, 80) + (prompt.length > 80 ? "…" : "");

  // 3. Model routing
  const config = MODEL_REGISTRY[modelId];
  if (!config) {
    return errorResponse(
      {
        error: "unknown_model",
        message: `模型 ${modelId} 不在支持列表中`,
        supportedModels: Object.keys(MODEL_REGISTRY),
      },
      400
    );
  }

  // 4. streamObject
  try {
    const result = streamObject({
      model: config.getModel(),
      schema: agentRunRecordSchema,
      system: SYSTEM_PROMPT,
      prompt,
      temperature: 0.7,
      // ═══ onFinish: thinking 归一化 + modelId 回写 + Trace 写入 ═══
      onFinish: (event) => {
        const record = event.object;
        if (!record) return;

        // 回写实际请求的 modelId（AI 可能照抄 system prompt 中的示例值）
        record.modelId = modelId;

        // Anthropic 的 thinking 在 AI SDK 中可能以结构化块返回，
        // 此处做兜底：确保每条 thinking.content 为纯文本
        for (const step of record.thinking ?? []) {
          if (typeof step.content !== "string") {
            step.content = String(step.content ?? "");
          }
        }

        const runEndTime = Date.now();
        const durationMs = runEndTime - runStartTime;

        // 构建根 Span
        const rootSpan: SpanFlat = {
          id: spanId,
          runId,
          parentId: null,
          name: `${modelId}-generate`,
          type: "llm",
          startTime: spanStartTime,
          endTime: runEndTime,
          durationMs,
          input: JSON.stringify({ prompt }),
          output: JSON.stringify({
            answer: record.answer?.slice(0, 500) ?? "",
            thinkingCount: record.thinking?.length ?? 0,
            toolCallCount: record.toolCalls?.length ?? 0,
          }),
          error: null,
          metadata: JSON.stringify({ modelId, temperature: 0.7 }),
          depth: 0,
        };

        // 异步写入 Trace（不阻塞响应）
        after(async () => {
          try {
            await writeRunAndSpans(
              {
                id: runId,
                status: "success",
                promptSummary,
                modelId,
                totalDurationMs: durationMs,
                totalTokens: null,
                inputTokens: null,
                outputTokens: null,
                errorMessage: null,
              },
              [rootSpan]
            );
          } catch (err) {
            console.error("[playground/stream] 写入 Trace 失败:", err);
          }
        });
      },
      // ═══ onError: 类型化错误 + 错误状态 Trace 写入 ═══
      onError: (error) => {
        console.error("[playground/stream] streamObject error:", error);

        // 尝试提取 provider 错误码
        const errObj = error as Record<string, unknown> | undefined;
        const statusCode = errObj?.statusCode as number | undefined;

        if (statusCode === 401 || statusCode === 403) {
          console.error("→ 鉴权失败，请检查 API Key");
        } else if (statusCode === 429) {
          console.error("→ Provider 速率限制");
        } else {
          console.error("→ 流式错误:", errObj?.message ?? error);
        }

        // 错误时写入 Run（标记为 error）
        after(async () => {
          try {
            await writeRunAndSpans(
              {
                id: runId,
                status: "error",
                promptSummary,
                modelId,
                totalDurationMs: Date.now() - runStartTime,
                totalTokens: null,
                inputTokens: null,
                outputTokens: null,
                errorMessage:
                  error instanceof Error ? error.message : String(error),
              },
              []
            );
          } catch (err) {
            console.error(
              "[playground/stream] 错误时写入 Trace 失败:",
              err
            );
          }
        });
      },
    });

    return result.toTextStreamResponse();
  } catch (err) {
    // 流建立前的同步错误（如 provider 初始化失败）
    console.error("[playground/stream] 流建立失败:", err);

    // 同步错误也写入 Run
    after(async () => {
      try {
        await writeRunAndSpans(
          {
            id: runId,
            status: "error",
            promptSummary,
            modelId,
            totalDurationMs: Date.now() - runStartTime,
            totalTokens: null,
            inputTokens: null,
            outputTokens: null,
            errorMessage: err instanceof Error ? err.message : String(err),
          },
          []
        );
      } catch (e) {
        console.error("[playground/stream] 同步错误写入 Trace 失败:", e);
      }
    });

    return errorResponse(
      {
        error: "internal_error",
        message: err instanceof Error ? err.message : "流式初始化失败",
      },
      500
    );
  }
}
