import { ModelSelectorRadio } from "@/components/settings/model-selector-radio";
import { ApiKeyManager } from "@/components/settings/api-key-manager";
import { ThresholdInput } from "@/components/settings/threshold-input";

// ── 脱敏函数 ──

function maskKey(key: string | undefined): string | null {
  if (!key || key.trim().length === 0) return null;
  if (key.length <= 7) return key;
  return key.slice(0, 3) + "****" + key.slice(-4);
}

// ── Server Component ──

export default function SettingsPage() {
  const apiKeys = {
    openai: maskKey(process.env.OPENAI_API_KEY),
    anthropic: maskKey(process.env.ANTHROPIC_API_KEY),
    deepseek: maskKey(process.env.DEEPSEEK_API_KEY),
  };

  return (
    <div className="mx-auto max-w-[800px] px-6 py-8 flex flex-col gap-10">
      <div>
        <h1 className="text-xl font-semibold text-fg-default">设置</h1>
        <p className="text-sm text-fg-muted mt-1">
          管理模型、API Key 和 Token 预警阈值
        </p>
      </div>

      {/* 模型选择 */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-fg-default">默认模型</h2>
          <p className="text-sm text-fg-muted mt-0.5">
            选择在 Playground 中默认使用的模型
          </p>
        </div>
        <ModelSelectorRadio />
      </section>

      <div className="h-px bg-border" />

      {/* API Key 管理 */}
      <section>
        <ApiKeyManager initialKeys={apiKeys} />
      </section>

      <div className="h-px bg-border" />

      {/* 阈值设置 */}
      <section>
        <ThresholdInput />
      </section>
    </div>
  );
}
