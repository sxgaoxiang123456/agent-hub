"use client";

import { useState, useCallback, useEffect, type KeyboardEvent } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Send, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { encode } from "gpt-tokenizer";

// ── Token 估算（cl100k_base，适用于 GPT-4 / Claude / DeepSeek） ──

const MODEL_TOKEN_LIMITS: Record<string, number> = {
  "claude-4.7": 200000,
  "gpt-5.3": 128000,
  "deepseek-v3.2": 128000,
};

function estimateTokens(text: string): number {
  return encode(text).length;
}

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

  useEffect(() => {
    setTokenCount(estimateTokens(value));
  }, [value]);

  const limit = MODEL_TOKEN_LIMITS[modelId] ?? 128000;
  const ratio = limit > 0 ? tokenCount / limit : 0;
  const isOver80 = ratio > 0.8 && ratio <= 1.0;
  const isOver100 = ratio > 1.0;
  const isEmpty = value.trim().length === 0;
  const charCount = value.length;
  const isOver10k = charCount > 10000;
  const cannotSubmit = isEmpty || disabled || isOver100 || isOver10k;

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
