"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const THRESHOLD_KEY = "agenthub:token-threshold";
const DEFAULT_THRESHOLD = 0.5;
const MIN_THRESHOLD = 0.01;
const MAX_THRESHOLD = 10;

function getStoredThreshold(): number {
  if (typeof window === "undefined") return DEFAULT_THRESHOLD;
  const raw = localStorage.getItem(THRESHOLD_KEY);
  if (!raw) return DEFAULT_THRESHOLD;
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return DEFAULT_THRESHOLD;
  return Math.max(MIN_THRESHOLD, Math.min(MAX_THRESHOLD, n));
}

function setStoredThreshold(value: number): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(THRESHOLD_KEY, String(value));
  // 广播变更，Playground 页可实时同步
  window.dispatchEvent(new StorageEvent("storage", { key: THRESHOLD_KEY }));
}

export function ThresholdInput() {
  const [value, setValue] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // 组件挂载时读取 localStorage
  useEffect(() => {
    const stored = getStoredThreshold();
    setValue(stored.toFixed(2));
  }, []);

  const handleChange = (raw: string) => {
    setValue(raw);
    setSaved(false);
    setError(null);

    if (raw.trim() === "") return;

    const num = parseFloat(raw);
    if (!Number.isFinite(num)) {
      setError("请输入有效的数字");
      return;
    }
    if (num < MIN_THRESHOLD) {
      setError(`阈值不能低于 $${MIN_THRESHOLD}`);
      return;
    }
    if (num > MAX_THRESHOLD) {
      setError(`阈值不能超过 $${MAX_THRESHOLD}`);
      return;
    }

    setStoredThreshold(num);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between"
      >
        <h2 className="text-base font-semibold"
        >Token 预警阈值</h2
        >
      </div
      >
      <div className="flex flex-col gap-2"
      >
        <Label htmlFor="threshold" className="text-sm text-fg-muted"
        >
          单次调用预估成本超过此值时，Playground 将显示红色警告
        </Label
        >
        <div className="flex items-center gap-3"
        >
          <div className="relative w-[200px]"
          >
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted text-sm"
            >
              $
            </span
            >
            <Input
              id="threshold"
              type="number"
              step={0.01}
              min={MIN_THRESHOLD}
              max={MAX_THRESHOLD}
              value={value}
              onChange={(e) => handleChange(e.target.value)}
              className="pl-6 font-mono"
            />
          </div
          >
          {saved && (
            <span className="text-xs text-status-success font-medium"
            >已保存</span
            >
          )}
        </div>
        {error && (
          <div className="flex items-center gap-1 text-xs text-status-error">
            <AlertTriangle className="size-3" />
            {error}
          </div>
        )}
        <p className="text-xs text-fg-muted">
          范围：${MIN_THRESHOLD.toFixed(2)} ~ ${MAX_THRESHOLD.toFixed(2)} · 默认值：${DEFAULT_THRESHOLD.toFixed(2)}
        </p>
      </div>
    </div>
  );
}
