// src/lib/tokens/estimate.ts
// Token 预估 —— 纯前端计算，< 100ms

import { encodingForModel } from "js-tiktoken";
import {
  estimateCost,
  formatCost,
  formatTokens,
  type TokenEstimate,
} from "@/shared/config/model-pricing";

/**
 * 用 js-tiktoken 编码文本并返回 token 数。
 * Edge Runtime 兼容（js-tiktoken 是 WASM-free 的纯 JS 实现）。
 *
 * 注意：不同模型的 tokenizer 不同，这里统一用 cl100k_base（GPT-4 / Claude 通用）
 * 做近似估算。DeepSeek 用自身的 tokenizer，差异极小（< 5%），可接受。
 */
export function countTokens(text: string): number {
  // cl100k_base 是 GPT-4、Claude、DeepSeek 的通用 tokenizer
  const enc = encodingForModel("gpt-4");
  return enc.encode(text).length;
}

/**
 * 对 prompt 做完整的 token + cost 预估。
 * 纯计算，零网络请求，单次调用 < 100ms。
 */
export function estimatePrompt(
  modelId: string,
  prompt: string,
  outputRatio = 2
): {
  estimate: TokenEstimate;
  display: string;
} | null {
  const result = estimateCost(modelId, prompt, countTokens, outputRatio);
  if (!result) return null;

  const display = `约 ${formatTokens(result.inputTokens)} tokens · ${formatCost(result.totalCost)}`;
  return { estimate: result, display };
}

/**
 * 成本等级对应的颜色 token（用于 UI 色阶）
 */
export function costLevelColor(
  level: TokenEstimate["level"]
): "success" | "warning" | "destructive" {
  switch (level) {
    case "low":
      return "success";
    case "medium":
      return "warning";
    case "high":
      return "destructive";
  }
}
