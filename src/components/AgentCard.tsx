// [Prep-03] Migrated from react-router to Next.js App Router
import Link from 'next/link';
import { Star } from 'lucide-react';
import type { Agent } from '@/lib/mock-data';

export function AgentCard({ agent }: { agent: Agent }) {
  return (
    // [Prep-02] 修复 #2: 卡片 hover 只加深 border，背景不变；focus 主色 ring
    <Link
      href={`/agents/${agent.id}`}
      className="group rounded-md border border-border bg-bg-subtle p-4 transition-colors flex flex-col gap-3 hover:border-[var(--border-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
    >
      <div className="flex items-start gap-3">
        <div className="size-10 rounded-md bg-bg-elevated grid place-items-center text-lg">{agent.avatar}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium truncate">{agent.name}</span>
            <span className="text-[12px] text-fg-muted shrink-0">{agent.price}</span>
          </div>
          <div className="text-[12px] text-fg-muted truncate">@{agent.author} · {agent.provider}</div>
        </div>
      </div>
      <p className="text-[13px] text-fg-secondary line-clamp-2">{agent.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {agent.capabilities.slice(0, 3).map((c) => (
          <span key={c} className="text-[11px] px-2 py-0.5 rounded bg-bg-muted text-fg-secondary">
            {c}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between text-[12px] text-fg-muted pt-1 border-t border-border-subtle">
        <span className="flex items-center gap-1">
          <Star className="size-3 fill-current text-[var(--color-warning)]" /> {agent.rating.toFixed(1)}
        </span>
        <span>{agent.runs.toLocaleString()} 次运行</span>
      </div>
    </Link>
  );
}
