"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ModelOption = {
  id: string;
  label: string;
  available: boolean;
};

const MODELS: ModelOption[] = [
  { id: "claude-4.7", label: "Claude 4.7", available: true },
  { id: "gpt-5.3", label: "GPT-5.3", available: true },
  { id: "deepseek-v3.2", label: "DeepSeek V3.2", available: true },
  { id: "gemini-3.1-flash", label: "Gemini 3.1 Flash", available: false },
  { id: "qwen-3.5-flash", label: "Qwen 3.5 Flash", available: false },
];

type Props = {
  value: string;
  onChange: (modelId: string) => void;
  disabled?: boolean;
};

export function ModelSelector({ value, onChange, disabled }: Props) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-fg-secondary">模型</label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          className={cn(
            "w-[240px]",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <SelectValue placeholder="选择模型" />
        </SelectTrigger>
        <SelectContent>
          {MODELS.map((m) => (
            <SelectItem
              key={m.id}
              value={m.id}
              disabled={!m.available}
              className={cn(!m.available && "text-fg-disabled")}
            >
              <span className="flex items-center gap-2">
                {m.label}
                {!m.available && (
                  <span className="text-[11px] px-2 py-1 rounded bg-bg-muted text-fg-muted">
                    即将上线
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
