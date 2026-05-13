"use client";

import { useState, useEffect } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  MODEL_PRICING,
  getAvailableModels,
  type Provider,
  type ModelPricing,
} from "@/shared/config/model-pricing";
import { cn } from "@/lib/utils";

// ── Provider 标签样式 ──

const PROVIDER_STYLES: Record<
  Provider,
  { label: string; badge: string }
> = {
  openai: { label: "OpenAI", badge: "bg-status-success/10 text-status-success" },
  anthropic: {
    label: "Anthropic",
    badge: "bg-status-warning/10 text-status-warning",
  },
  deepseek: { label: "DeepSeek", badge: "bg-primary-default/10 text-primary-default" },
};

// ── 单条模型选项 ──

function ModelOption({
  model,
  selected,
}: {
  model: ModelPricing;
  selected: boolean;
}) {
  const ps = PROVIDER_STYLES[model.provider];

  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-lg border p-4 transition-colors cursor-pointer",
        selected
          ? "border-primary bg-primary/5"
          : "border-border hover:border-muted-foreground/30"
      )}
    >
      <div className="flex items-center gap-3">
        <RadioGroupItem value={model.id} id={`model-${model.id}`} />
        <div className="flex flex-col gap-0.5">
          <Label
            htmlFor={`model-${model.id}`}
            className="font-medium cursor-pointer"
          >
            {model.name}
          </Label>
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className={cn("text-[11px] font-normal", ps.badge)}
            >
              {ps.label}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {model.contextWindow.toLocaleString("en-US")} ctx
            </span>
          </div>
        </div>
      </div>

      <div className="text-right text-xs text-muted-foreground">
        <div>输入 ${model.inputPrice}/M</div>
        <div>输出 ${model.outputPrice}/M</div>
      </div>
    </div>
  );
}

// ── localStorage 持久化 ──

const DEFAULT_MODEL_KEY = "agenthub:default-model";
const DEFAULT_MODEL = "claude-4.7";

function getStoredModel(): string {
  if (typeof window === "undefined") return DEFAULT_MODEL;
  return localStorage.getItem(DEFAULT_MODEL_KEY) || DEFAULT_MODEL;
}

function setStoredModel(id: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(DEFAULT_MODEL_KEY, id);
}

// ── 组件 ──

type Props = {
  value?: string;
  onChange?: (modelId: string) => void;
};

export function ModelSelectorRadio({ value, onChange }: Props) {
  const [selectedId, setSelectedId] = useState(value || getStoredModel());

  useEffect(() => {
    if (value) setSelectedId(value);
  }, [value]);

  const available = getAvailableModels();

  return (
    <RadioGroup
      value={selectedId}
      onValueChange={(id) => {
        setSelectedId(id);
        setStoredModel(id);
        onChange?.(id);
      }}
      className="flex flex-col gap-3"
    >
      {available.map((model) => (
        <ModelOption
          key={model.id}
          model={model}
          selected={selectedId === model.id}
        />
      ))}
    </RadioGroup>
  );
}

// ── 导出数据（供 settings 页做 SSR 或静态渲染时引用）──

export { MODEL_PRICING, getAvailableModels };
