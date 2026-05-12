import { z } from "zod";

// ── 请求体 ──────────────────────────────────────────────

/**
 * Playground 页 → API Route 的请求体。
 * 前端组装后 POST /api/playground/stream，API Route 用同一个 schema 做 parse。
 */
export const playgroundRequestSchema = z.object({
  /** 模型标识。v1 可用模型仅 3 个 */
  modelId: z
    .enum(["gpt-5.3", "claude-4.7", "deepseek-v3.2"])
    .describe("要使用的 AI 模型标识，必须是 gpt-5.3 / claude-4.7 / deepseek-v3.2 之一"),

  /** 用户输入的 prompt，前端已做字符数限制，后端再次校验 */
  prompt: z
    .string()
    .min(1, "prompt 不能为空")
    .max(10000, "prompt 最长 10000 字符")
    .describe("用户输入给 AI 的提示文本，纯字符串，不要包含特殊控制字符"),
});

export type PlaygroundRequest = z.infer<typeof playgroundRequestSchema>;

// ── 嵌套实体 ──────────────────────────────────────────────

/**
 * 单条思考记录。
 * 多个 provider 的原始 thinking 格式已在 API Route 层归一化为纯文本 content。
 */
export const thinkingStepSchema = z.object({
  /** 唯一标识，前端用 key 渲染列表 */
  id: z
    .string()
    .min(1)
    .describe("本条思考记录的唯一 ID，使用 cuid 或 uuid 生成"),

  /** 归一化后的纯文本思考内容 */
  content: z
    .string()
    .min(1, "思考内容不能为空字符串")
    .max(2000, "单条思考内容最长 2000 字符")
    .describe("AI 思考过程的纯文本内容，由 API Route 从 provider 原始格式归一化得到"),

  /** ISO 8601 时间戳 */
  timestamp: z
    .string()
    .datetime()
    .describe("本条思考记录产生的时间，ISO 8601 格式"),
});

export type ThinkingStep = z.infer<typeof thinkingStepSchema>;

/**
 * 单次工具调用记录。
 * 流式过程中 result 可能为 null（工具尚未返回），此时 UI 显示骨架屏。
 */
export const toolCallSchema = z.object({
  /** 唯一标识 */
  id: z
    .string()
    .min(1)
    .describe("本次工具调用的唯一 ID"),

  /** 工具名称，如 read_file / search_code */
  name: z
    .string()
    .min(1, "工具名不能为空")
    .max(80, "工具名最长 80 字符")
    .describe("被调用的工具名称，如 read_file / search_code / web_search"),

  /** 传给工具的参数 JSON */
  parameters: z
    .record(z.string(), z.unknown())
    .describe("传给工具的键值对参数，字段名和类型由工具定义决定"),

  /** 工具返回结果，null 表示尚未返回（流式中） */
  result: z
    .string()
    .nullable()
    .describe("工具返回的结果文本，null 表示流式过程中结果尚未到达"),

  /** 本条工具调用的当前状态 */
  status: z
    .enum(["pending", "running", "complete", "error"])
    .describe(
      "工具调用状态：pending=尚未发起, running=执行中, complete=已完成, error=执行出错"
    ),
});

export type ToolCall = z.infer<typeof toolCallSchema>;

// ── 卡片独立状态 ──────────────────────────────────────────

/**
 * 每张卡片的完成状态。
 * 流中断时：已完成的卡片标记 complete，未完成的标记 partial/missing。
 */
export const cardStateSchema = z.object({
  thinking: z
    .enum(["complete", "partial", "missing"])
    .describe("思考过程卡状态：complete=全部到齐, partial=部分到齐(流中断), missing=无思考内容"),
  toolCalls: z
    .enum(["complete", "partial", "missing"])
    .describe("工具调用卡状态"),
  answer: z
    .enum(["complete", "partial", "missing"])
    .describe("最终答案卡状态"),
});

export type CardState = z.infer<typeof cardStateSchema>;

// ── 顶层响应（streamObject 的 schema） ─────────────────────

/**
 * AgentRunRecord — streamObject 输出的顶层对象。
 * AI 必须在 system prompt 指导下按顺序生成 thinking → toolCalls → answer。
 */
export const agentRunRecordSchema = z.object({
  /** 思考过程数组，无 thinking 能力的模型返回空数组 */
  thinking: z
    .array(thinkingStepSchema)
    .min(0)
    .max(50, "思考过程最多 50 条")
    .describe(
      "AI 的思考过程记录。按时间顺序排列，无思考能力时为空数组。Claude 的 redacted_thinking 块已在 API Route 层拼接为纯文本"
    ),

  /** 工具调用数组，无工具调用的 prompt 返回空数组 */
  toolCalls: z
    .array(toolCallSchema)
    .min(0)
    .max(20, "工具调用最多 20 次")
    .describe(
      "AI 在生成答案过程中调用的工具列表。按调用顺序排列，无工具调用时为空数组"
    ),

  /** 最终答案 markdown 文本 */
  answer: z
    .string()
    .max(50000, "最终答案最长 50000 字符")
    .describe(
      "AI 生成的最终答案，markdown 格式。流式过程中逐步追加，初期可能为空字符串"
    ),

  /** 回显请求时的 modelId */
  modelId: z
    .string()
    .describe("生成此响应的模型标识"),

  /** 整体运行状态 */
  status: z
    .enum(["running", "complete", "partial", "error"])
    .describe(
      "运行状态：running=流式进行中, complete=正常完成, partial=流中断部分完成, error=出错"
    ),

  /** 每张卡片的独立完成状态，用于流中断时前端标记 */
  cardStates: cardStateSchema.describe("每张卡片的独立完成状态"),

  /** 完成时间，流结束后才有值 */
  finishedAt: z
    .string()
    .datetime()
    .nullable()
    .describe("流结束时间（ISO 8601），null 表示仍在进行中"),
});

export type AgentRunRecord = z.infer<typeof agentRunRecordSchema>;

// ── 前端状态（仅类型，不参与网络传输） ──────────────────────

/**
 * Playground 页面前端状态。不经过网络传输，仅用于 UI 状态管理。
 */
export const playgroundErrorSchema = z.object({
  type: z
    .enum(["auth", "rate_limit", "server", "network"])
    .describe("错误分类：auth=鉴权失败, rate_limit=速率限制, server=服务端错误, network=网络中断"),
  message: z
    .string()
    .describe("用户可读的错误描述"),
  retryAfter: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("建议等待秒数，仅 rate_limit 类型有值"),
});

export type PlaygroundError = z.infer<typeof playgroundErrorSchema>;

// ── 校验消费示例 ──────────────────────────────────────────

/**
 * 非流式场景下的校验消费示例：
 *
 * ```ts
 * import { agentRunRecordSchema, type AgentRunRecord } from "@/shared/schemas/playground-run";
 *
 * // safeParse — 不抛异常，用于 API Route 校验外部输入
 * const result = agentRunRecordSchema.safeParse(rawJson);
 * if (!result.success) {
 *   console.error(result.error.format());
 *   return Response.json({ error: "invalid_response", details: result.error.format() }, { status: 422 });
 * }
 * const record: AgentRunRecord = result.data;
 *
 * // parse — 抛异常，用于内部数据流（你确信数据来自可信源）
 * const record = agentRunRecordSchema.parse(trustedJson);
 * ```
 */
