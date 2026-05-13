"use client";

import { useMemo } from "react";
import { estimatePrompt, costLevelColor } from "@/lib/tokens/estimate";
import { formatCost, formatTokens } from "@/shared/config/model-pricing";
import { cn } from "@/lib/utils";

// ── 颜色映射到 Tailwind class ──

const LEVEL_COLORS = {
  success: "text-status-success",
  warning: "text-status-warning",
  destructive: "text-status-error",
};

// ── 组件 ──

type Props = {
  modelId: string;
  prompt: string;
  outputRatio?: number; // 默认 2，可自定义
};

export function TokenEstimate({ modelId, prompt, outputRatio = 2 }: Props) {
  const result = useMemo(() => {
    if (!prompt.trim()) return null;
    return estimatePrompt(modelId, prompt, outputRatio);
  }, [modelId, prompt, outputRatio]);

  if (!result) {
    return (
      <span className="text-xs text-muted-foreground">
        输入 prompt 后显示预估
      </span>
    );
  }

  const { estimate } = result;
  const colorKey = costLevelColor(estimate.level);
  const colorClass = LEVEL_COLORS[colorKey];

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-muted-foreground">
        约 {formatTokens(estimate.inputTokens)} tokens
      </span>
      <span className="text-muted-foreground">·</span>
      <span className={cn("font-medium", colorClass)}>
        {formatCost(estimate.totalCost)}
      </span>
      {estimate.level === "high" && (
        <span className="text-status-error">⚠ 超过预警阈值</span>
      )}
    </div>
  );
}

// ── 简版：只显示文本字符串 ──

export function TokenEstimateText({
  modelId,
  prompt,
  outputRatio = 2,
}: Props) {
  const result = useMemo(() => {
    if (!prompt.trim()) return null;
    return estimatePrompt(modelId, prompt, outputRatio);
  }, [modelId, prompt, outputRatio]);

  if (!result) return null;
  return <span className="text-xs text-muted-foreground">{result.display}</span>;
}
