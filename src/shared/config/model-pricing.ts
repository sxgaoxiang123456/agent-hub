// src/shared/config/model-pricing.ts
// 模型定价表 —— Settings 页模型选择 + Playground Token 预估 的唯一数据源
// ⚠️  pricing 单位为 USD / 1M tokens

export type Provider = "openai" | "anthropic" | "deepseek";

export interface ModelPricing {
  /** 模型唯一 ID，与 MODEL_REGISTRY 的 key 对齐 */
  id: string;
  /** 前端展示名称 */
  name: string;
  /** 厂商 */
  provider: Provider;
  /** 输入单价 ($ / 1M tokens) */
  inputPrice: number;
  /** 输出单价 ($ / 1M tokens) */
  outputPrice: number;
  /** 最大上下文长度 (tokens) */
  contextWindow: number;
  /** 是否已上线可用 */
  available: boolean;
}

// ───────────────────────────────────────────────────────────
// 静态定价表（人工维护，非 AI 生成）
// ───────────────────────────────────────────────────────────

export const MODEL_PRICING: ModelPricing[] = [
  // OpenAI
  {
    id: "gpt-5.3",
    name: "GPT-5.3",
    provider: "openai",
    inputPrice: 2.0,
    outputPrice: 6.0,
    contextWindow: 128_000,
    available: true,
  },
  {
    id: "gpt-5.3-mini",
    name: "GPT-5.3 Mini",
    provider: "openai",
    inputPrice: 0.15,
    outputPrice: 0.6,
    contextWindow: 128_000,
    available: true,
  },

  // Anthropic
  {
    id: "claude-4.7",
    name: "Claude 4.7",
    provider: "anthropic",
    inputPrice: 3.0,
    outputPrice: 15.0,
    contextWindow: 200_000,
    available: true,
  },
  {
    id: "claude-4.7-haiku",
    name: "Claude 4.7 Haiku",
    provider: "anthropic",
    inputPrice: 0.8,
    outputPrice: 4.0,
    contextWindow: 200_000,
    available: true,
  },

  // DeepSeek
  {
    id: "deepseek-v3.2",
    name: "DeepSeek V3.2",
    provider: "deepseek",
    inputPrice: 0.14,
    outputPrice: 0.28,
    contextWindow: 64_000,
    available: true,
  },
  {
    id: "deepseek-v3.2-lite",
    name: "DeepSeek V3.2 Lite",
    provider: "deepseek",
    inputPrice: 0.07,
    outputPrice: 0.14,
    contextWindow: 64_000,
    available: true,
  },

  // 即将上线（占位，展示未来扩展能力）
  {
    id: "gemini-3.1-flash",
    name: "Gemini 3.1 Flash",
    provider: "openai", // 走 OpenAI compatible 通道
    inputPrice: 0.35,
    outputPrice: 1.05,
    contextWindow: 1_000_000,
    available: false,
  },
  {
    id: "qwen-3.5-flash",
    name: "Qwen 3.5 Flash",
    provider: "openai", // 走 OpenAI compatible 通道
    inputPrice: 0.2,
    outputPrice: 0.6,
    contextWindow: 128_000,
    available: false,
  },
];

// ───────────────────────────────────────────────────────────
// 快捷查询工具
// ───────────────────────────────────────────────────────────

/** 按 ID 查模型配置 */
export function getModelById(id: string): ModelPricing | undefined {
  return MODEL_PRICING.find((m) => m.id === id);
}

/** 按厂商分组 */
export function getModelsByProvider(provider: Provider): ModelPricing[] {
  return MODEL_PRICING.filter((m) => m.provider === provider);
}

/** 所有可用模型 */
export function getAvailableModels(): ModelPricing[] {
  return MODEL_PRICING.filter((m) => m.available);
}

/** 所有可用模型的 ID 列表（用于下拉框 / radio） */
export function getAvailableModelIds(): string[] {
  return getAvailableModels().map((m) => m.id);
}

// ───────────────────────────────────────────────────────────
// Token 预估计算（纯前端，零网络请求）
// ───────────────────────────────────────────────────────────

export interface TokenEstimate {
  /** 输入 token 数 */
  inputTokens: number;
  /** 预估输出 token 数（按输入的 2 倍估算，可自定义） */
  outputTokens: number;
  /** 输入成本 ($) */
  inputCost: number;
  /** 预估输出成本 ($) */
  outputCost: number;
  /** 总预估成本 ($) */
  totalCost: number;
  /** 成本等级 */
  level: "low" | "medium" | "high";
}

/**
 * 计算 Token 预估成本
 * @param modelId   模型 ID
 * @param prompt    用户输入文本
 * @param tokenFn   token 计数函数（传入 js-tiktoken 的 encode 结果长度）
 * @param outputRatio 输出/输入 token 比例，默认 2（即假设输出是输入的 2 倍）
 */
export function estimateCost(
  modelId: string,
  prompt: string,
  tokenFn: (text: string) => number,
  outputRatio = 2
): TokenEstimate | null {
  const model = getModelById(modelId);
  if (!model) return null;

  const inputTokens = tokenFn(prompt);
  const outputTokens = Math.ceil(inputTokens * outputRatio);

  const inputCost = (inputTokens * model.inputPrice) / 1_000_000;
  const outputCost = (outputTokens * model.outputPrice) / 1_000_000;
  const totalCost = inputCost + outputCost;

  let level: TokenEstimate["level"];
  if (totalCost < 0.1) level = "low";
  else if (totalCost < 0.5) level = "medium";
  else level = "high";

  return {
    inputTokens,
    outputTokens,
    inputCost,
    outputCost,
    totalCost,
    level,
  };
}

/** 格式化成本显示（$0.036 或 <$0.01） */
export function formatCost(cost: number): string {
  if (cost < 0.01) return "<$0.01";
  return `$${cost.toFixed(3)}`;
}

/** 格式化 token 数显示（1,200） */
export function formatTokens(n: number): string {
  return n.toLocaleString("en-US");
}
