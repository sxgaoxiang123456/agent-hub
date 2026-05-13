"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Pencil, Trash2, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { updateApiKey } from "@/app/settings/actions";

// ── Provider 配置 ──

type ProviderConfig = {
  key: string;
  label: string;
  placeholder: string;
};

const PROVIDERS: ProviderConfig[] = [
  {
    key: "openai",
    label: "OpenAI",
    placeholder: "sk-...",
  },
  {
    key: "anthropic",
    label: "Anthropic",
    placeholder: "sk-ant-...",
  },
  {
    key: "deepseek",
    label: "DeepSeek",
    placeholder: "sk-...",
  },
];

// ── 脱敏 ──

function maskKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 7) return key;
  return key.slice(0, 3) + "****" + key.slice(-4);
}

// ── 单条 Key 卡片 ──

function KeyCard({
  provider,
  maskedValue,
  onUpdate,
}: {
  provider: ProviderConfig;
  maskedValue: string | null;
  onUpdate: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const configured = maskedValue !== null;

  const handleSave = async () => {
    if (!inputValue.trim()) return;
    setLoading(true);
    setMessage(null);
    const result = await updateApiKey(provider.key, inputValue.trim());
    setLoading(false);
    setMessage(result.message);
    if (result.success) {
      setEditing(false);
      setInputValue("");
      onUpdate();
    }
  };

  const handleDelete = async () => {
    if (!confirm(`确定要删除 ${provider.label} 的 API Key 吗？`)) return;
    setLoading(true);
    setMessage(null);
    const result = await updateApiKey(provider.key, null);
    setLoading(false);
    setMessage(result.message);
    if (result.success) {
      onUpdate();
    }
  };

  return (
    <div className="rounded-lg border border-border p-4 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between"
      >
        <div className="flex items-center gap-2"
        >
          <span className="text-sm font-medium"
          >{provider.label}</span
          >
          {configured ? (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-status-success/10 text-status-success font-medium"
            >
              已配置
            </span>
          ) : (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-bg-muted text-fg-muted font-medium"
            >
              未配置
            </span>
          )}
        </div
        >
        {!editing && configured && (
          <div className="flex items-center gap-1"
          >
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-status-error hover:text-status-error"
              onClick={handleDelete}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        )}
      </div>

      {configured && !editing ? (
        <div className="text-sm font-mono text-fg-muted bg-bg-muted rounded px-3 py-2"
        >
          {maskedValue}
        </div>
      ) : editing ? (
        <div className="flex flex-col gap-2"
        >
          <div className="relative"
          >
            <Input
              type={showRaw ? "text" : "password"}
              placeholder={provider.placeholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="pr-10 font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => setShowRaw(!showRaw)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-default"
            >
              {showRaw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {message && (
            <p className={cn(
              "text-xs",
              message.includes("失败") || message.includes("必须以")
                ? "text-status-error"
                : "text-status-success"
            )}
            >
              {message}
            </p>
          )}
          <div className="flex items-center gap-2"
          >
            <Button
              size="sm"
              onClick={handleSave}
              disabled={loading || !inputValue.trim()}
              className="gap-1"
            >
              <Check className="size-3.5" />
              保存
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(false);
                setInputValue("");
                setMessage(null);
              }}
              disabled={loading}
              className="gap-1"
            >
              <X className="size-3.5" />
              取消
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setEditing(true)}
          className="w-fit"
        >
          <Pencil className="size-3.5 mr-1" />
          配置 Key
        </Button>
      )}
    </div>
  );
}

// ── 组件 ──

type Props = {
  initialKeys: Record<string, string | null>;
};

export function ApiKeyManager({ initialKeys }: Props) {
  const [keys, setKeys] = useState(initialKeys);

  const refresh = () => {
    // 刷新页面以读取更新后的 env
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-4"
    >
      <div className="flex items-center justify-between"
      >
        <h2 className="text-base font-semibold"
        >API Key 管理</h2
        >
        <p className="text-xs text-fg-muted"
        >
          Key 仅存储在本地 .env.local，不会上传到任何服务器
        </p>
      </div
      >
      <div className="grid gap-3"
      >
        {PROVIDERS.map((p) => (
          <KeyCard
            key={p.key}
            provider={p}
            maskedValue={keys[p.key] ?? null}
            onUpdate={refresh}
          />
        ))}
      </div>
    </div>
  );
}
