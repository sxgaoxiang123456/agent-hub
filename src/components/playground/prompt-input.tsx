"use client";

import { useState, useCallback, useEffect, type KeyboardEvent } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Send, Trash2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/lib/hooks/use-debounce";
import {
  estimateCost,
  formatCost,
  formatTokens,
  getModelById,
} from "@/shared/config/model-pricing";
import { countTokens } from "@/lib/tokens/estimate";

// ── 阈值配置（从 localStorage 读取）──

const THRESHOLD_KEY = "agenthub:token-threshold";

function getThreshold(): number {
  if (typeof window === "undefined") return 0.5;
  const raw = localStorage.getItem(THRESHOLD_KEY);
  if (!raw) return 0.5;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0.5;
}

// ── Token 上限 ──

const MODEL_TOKEN_LIMITS: Record<string, number> = {
  "claude-4.7": 200_000,
  "claude-4.7-haiku": 200_000,
  "gpt-5.3": 128_000,
  "gpt-5.3-mini": 128_000,
  "deepseek-v3.2": 64_000,
  "deepseek-v3.2-lite": 64_000,
};

// ── 金额格式化 ──

const costFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

// ── 色阶 class ──

function levelColorClass(level: "low" | "medium" | "high"): string {
  switch (level) {
    case "low":
      return "text-status-success";
    case "medium":
      return "text-status-warning";
    case "high":
      return "text-status-error";
  }
}

// ── Props ──

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  disabled?: boolean;
  modelId: string;
};

export function PromptInput({
  value,
  onChange,
  onSubmit,
  onClear,
  disabled,
  modelId,
}: Props) {
  const [tokenCount, setTokenCount] = useState(0);
  const [estimate, setEstimate] = useState<{
    totalCost: number;
    level: "low" | "medium" | "high";
    display: string;
  } | null>(null);
  const [threshold, setThreshold] = useState(0.5);

  // 从 localStorage 读取阈值（组件挂载时）
  useEffect(() => {
    setThreshold(getThreshold());
  }, []);

  // 监听 localStorage 变化（Settings 页修改后同步）
  useEffect(() => {
    const handler = () => setThreshold(getThreshold());
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  // debounce 后的 prompt
  const debouncedPrompt = useDebounce(value, 300);

  // token 计数（实时）
  useEffect(() => {
    setTokenCount(countTokens(value));
  }, [value]);

  // cost 预估（debounce 后）
  useEffect(() => {
    if (!debouncedPrompt.trim()) {
      setEstimate(null);
      return;
    }
    const model = getModelById(modelId);
    if (!model) {
      setEstimate(null);
      return;
    }
    const result = estimateCost(modelId, debouncedPrompt, countTokens, 2);
    if (!result) {
      setEstimate(null);
      return;
    }
    setEstimate({
      totalCost: result.totalCost,
      level: result.level,
      display: `约 ${formatTokens(result.inputTokens)} tokens · ${formatCost(result.totalCost)}`,
    });
  }, [debouncedPrompt, modelId]);

  const limit = MODEL_TOKEN_LIMITS[modelId] ?? 128_000;
  const ratio = limit > 0 ? tokenCount / limit : 0;
  const isOver80 = ratio > 0.8 && ratio <= 1.0;
  const isOver100 = ratio > 1.0;
  const isEmpty = value.trim().length === 0;
  const charCount = value.length;
  const isOver10k = charCount > 10000;
  const cannotSubmit = isEmpty || disabled || isOver100 || isOver10k;

  const overThreshold = estimate !== null && estimate.totalCost > threshold;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!cannotSubmit) onSubmit();
      }
    },
    [cannotSubmit, onSubmit]
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入你的 prompt，Cmd+Enter 发送…"
          disabled={disabled}
          rows={6}
          className={cn(
            "w-full resize-none font-mono text-sm",
            "border-border bg-bg-subtle text-fg-default",
            "placeholder:text-fg-muted",
            "focus-visible:ring-2 focus-visible:ring-primary/40",
            disabled && "opacity-50"
          )}
        />
      </div>

      {/* Token 预估 —— 输入框下方 8px，右对齐 */}
      <div className="flex justify-end min-h-[20px]">
        {estimate ? (
          <div className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                "tabular-nums font-medium",
                levelColorClass(estimate.level)
              )}
            >
              {estimate.display}
            </span>
            {overThreshold && (
              <span className="flex items-center gap-1 text-status-error font-medium">
                <AlertTriangle className="size-3" />
                这次调用估计会花 {costFormatter.format(estimate.totalCost)}，
                超过你设的 {costFormatter.format(threshold)} 阈值，确定要发吗？
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-fg-muted">
            输入 prompt 后显示预估
          </span>
        )}
      </div>

      {/* 底部栏：token 计数 + 按钮 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs">
          <span
            className={cn(
              "tabular-nums",
              isOver100 || isOver10k
                ? "text-status-error font-medium"
                : isOver80
                  ? "text-status-warning font-medium"
                  : "text-fg-muted"
            )}
          >
            {tokenCount} tokens
          </span>
          <span className="text-fg-disabled">/</span>
          <span
            className={cn(
              "tabular-nums",
              isOver10k ? "text-status-error font-medium" : "text-fg-muted"
            )}
          >
            {charCount}/10000 字符
          </span>
          {isOver80 && !isOver100 && (
            <span className="text-status-warning text-xs font-medium">
              接近上限
            </span>
          )}
          {isOver100 && (
            <span className="text-status-error text-xs font-medium">
              超出模型上下文限制
            </span>
          )}
          {isOver10k && (
            <span className="text-status-error text-xs font-medium">
              超出字符限制
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={disabled || isEmpty}
            className="text-fg-muted hover:text-fg-default hover:bg-bg-muted"
          >
            <Trash2 className="size-4" />
            <span>清空</span>
          </Button>
          <Button
            size="sm"
            onClick={onSubmit}
            disabled={cannotSubmit}
            className="gap-1.5"
          >
            <Send className="size-4" />
            <span>发送</span>
          </Button>
        </div>
      </div>

      <p className="text-[11px] text-fg-muted">
        Cmd+Enter 发送 · prompt 限制 10000 字符 · 不同模型 token 计数为估算值
      </p>
    </div>
  );
}
