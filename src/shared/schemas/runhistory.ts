import { z } from "zod";

// ── 枚举 ──────────────────────────────────────────────────

/**
 * 调用执行状态。
 */
export const runStatusSchema = z
  .enum(["success", "error"])
  .describe("调用执行状态：success 表示成功，error 表示失败");

export type RunStatus = z.infer<typeof runStatusSchema>;

/**
 * Span 类型，决定瀑布图中的颜色区分。
 */
export const spanTypeSchema = z
  .enum(["llm", "tool", "agent", "retrieval", "other"])
  .describe(
    "Span 类型：llm=LLM 文本生成调用, tool=工具/函数调用, agent=Agent 路由或决策, retrieval=知识库/向量检索, other=其他未分类阶段"
  );

export type SpanType = z.infer<typeof spanTypeSchema>;

// ── 基础 Span 字段（扁平/树形共享）──────────────────────────

const spanBaseFields = {
  id: z
    .string()
    .min(1)
    .describe("Span 唯一标识，CUID 格式"),

  runId: z
    .string()
    .min(1)
    .describe("所属 Run 的 ID"),

  parentId: z
    .string()
    .nullable()
    .describe("父 Span ID，null 表示根 Span"),

  name: z
    .string()
    .min(1)
    .max(200)
    .describe('Span 名称，如 "deepseek-generate"'),

  type: spanTypeSchema,

  startTime: z
    .number()
    .int()
    .min(0)
    .describe("开始时间戳（Unix 毫秒）"),

  endTime: z
    .number()
    .int()
    .min(0)
    .describe("结束时间戳（Unix 毫秒）"),

  durationMs: z
    .number()
    .int()
    .min(0)
    .describe("耗时（毫秒），endTime - startTime"),

  input: z
    .string()
    .max(65535)
    .nullable()
    .describe("输入数据（JSON 序列化字符串），超过 65535 字符需截断"),

  output: z
    .string()
    .max(65535)
    .nullable()
    .describe("输出数据（JSON 序列化字符串），超过 65535 字符需截断"),

  error: z
    .string()
    .nullable()
    .describe("错误信息，成功时为 null"),

  metadata: z
    .string()
    .nullable()
    .describe("额外元数据（JSON 序列化字符串）"),

  depth: z
    .number()
    .int()
    .min(0)
    .max(5)
    .describe("嵌套深度，0=根，5=最大深度，超过截断"),
};

// ── 扁平 Span：数据库存储 / API 传输 ───────────────────────

/**
 * 扁平 Span 结构，用于 Drizzle/Turso 数据库存储和 API 批量传输。
 * 所有 Span 平铺为一个数组，通过 parentId 自引用表达父子关系。
 */
export const spanFlatSchema = z.object(spanBaseFields).describe(
  "扁平 Span 结构，用于数据库存储和 API 传输"
);

export type SpanFlat = z.infer<typeof spanFlatSchema>;

// ── 递归 Span 树：前端瀑布图渲染 ───────────────────────────

/**
 * Span 树节点类型，children 为递归的 SpanTreeNode 数组。
 */
export interface SpanTreeNode {
  id: string;
  runId: string;
  parentId: string | null;
  name: string;
  type: SpanType;
  startTime: number;
  endTime: number;
  durationMs: number;
  input: string | null;
  output: string | null;
  error: string | null;
  metadata: string | null;
  depth: number;
  children: SpanTreeNode[];
}

/**
 * 递归 Span 树结构，用于前端瀑布图渲染。
 * 由服务端将扁平 Span 数组重建为树后返回给前端。
 */
export const spanTreeSchema: z.ZodType<SpanTreeNode> = z.lazy(() =>
  z
    .object({
      ...spanBaseFields,
      children: z
        .array(spanTreeSchema)
        .min(0)
        .max(50)
        .describe("子 Span 列表，递归嵌套，最多 50 个直接子节点"),
    })
    .describe("递归 Span 树节点，children 字段实现无限嵌套")
);

export type SpanTree = z.infer<typeof spanTreeSchema>;

// ── Run：一次完整调用 ─────────────────────────────────────

/**
 * 一次完整的 AI 调用记录（Run）。
 * 每次 Playground 调用完成后生成一条 Run 记录和对应的 N 条 Span 记录。
 */
export const runSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .describe("Run 唯一标识，CUID 格式"),

    status: runStatusSchema,

    promptSummary: z
      .string()
      .min(1)
      .max(500)
      .describe("提示词摘要，列表页展示用。取用户输入前 80 字符，超出加 '...'，为空时填入 '(empty prompt)'"),

    modelId: z
      .string()
      .min(1)
      .describe("使用的模型 ID，如 'deepseek-v4-pro'"),

    totalDurationMs: z
      .number()
      .int()
      .min(0)
      .describe("总耗时（毫秒）"),

    totalTokens: z
      .number()
      .int()
      .min(0)
      .nullable()
      .describe("总 Token 数"),

    inputTokens: z
      .number()
      .int()
      .min(0)
      .nullable()
      .describe("输入 Token 数"),

    outputTokens: z
      .number()
      .int()
      .min(0)
      .nullable()
      .describe("输出 Token 数"),

    createdAt: z
      .number()
      .int()
      .describe("创建时间戳（Unix 毫秒）"),

    errorMessage: z
      .string()
      .nullable()
      .describe("Run 级别的错误信息，成功时为 null"),
  })
  .describe("一次完整的 AI 调用记录");

export type Run = z.infer<typeof runSchema>;

// ── 列表查询响应 ──────────────────────────────────────────

/**
 * 调用历史列表的单条记录，用于列表页展示。
 */
export const runListItemSchema = runSchema;

export type RunListItem = z.infer<typeof runListItemSchema>;

/**
 * 调用历史列表分页响应。
 */
export const runListResponseSchema = z.object({
  items: z
    .array(runListItemSchema)
    .describe("Run 列表"),

  nextCursor: z
    .string()
    .nullable()
    .describe("下一页游标，null 表示没有更多数据"),

  hasMore: z
    .boolean()
    .describe("是否还有更多数据"),
});

export type RunListResponse = z.infer<typeof runListResponseSchema>;

// ── 完整 Trace：Run + Span 树 ─────────────────────────────

/**
 * 完整 Trace 响应，包含 Run 记录和递归 Span 树。
 * 用于详情页（瀑布图）的数据源。
 */
export const traceSchema = z.object({
  run: runSchema.describe("Run 记录"),

  spanTree: spanTreeSchema.describe("Span 树根节点"),

  spanCount: z
    .number()
    .int()
    .min(0)
    .describe("本次 Trace 的 Span 总数（含所有嵌套层级）"),
});

export type Trace = z.infer<typeof traceSchema>;

// ── 筛选条件 ──────────────────────────────────────────────

/**
 * 列表筛选条件。
 */
export const runFilterSchema = z.object({
  status: z
    .enum(["success", "error"])
    .optional()
    .describe("按状态筛选"),

  modelId: z
    .string()
    .optional()
    .describe("按模型 ID 筛选"),

  timeRange: z
    .object({
      start: z.number().int().describe("起始时间戳（Unix 毫秒）"),
      end: z.number().int().describe("结束时间戳（Unix 毫秒）"),
    })
    .optional()
    .describe("按时间范围筛选"),
});

export type RunFilter = z.infer<typeof runFilterSchema>;

// ── 校验消费示例 ──────────────────────────────────────────

/**
 * 非流式场景下的校验消费示例：
 *
 * ```ts
 * import { traceSchema, type Trace } from "@/shared/schemas/runhistory";
 * import { spanFlatSchema, type SpanFlat } from "@/shared/schemas/runhistory";
 *
 * // 1. 校验从 API 返回的完整 Trace（详情页）
 * const traceResult = traceSchema.safeParse(apiResponse);
 * if (!traceResult.success) {
 *   console.error(traceResult.error.format());
 *   return;
 * }
 * const trace: Trace = traceResult.data;
 *
 * // 2. 校验批量插入前的扁平 Span 数组（服务端）
 * const spanResult = spanFlatSchema.safeParse(spanRecord);
 * if (!spanResult.success) {
 *   console.error("Span 数据非法:", spanResult.error.format());
 * }
 *
 * // 3. 校验列表响应（列表页）
 * const listResult = runListResponseSchema.safeParse(apiResponse);
 * if (!listResult.success) {
 *   console.error("列表响应非法:", listResult.error.format());
 * }
 * ```
 */
