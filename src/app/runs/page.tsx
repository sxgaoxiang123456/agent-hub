"use client";

// [Prep-03] Migrated from react-router to Next.js App Router
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { runs, traceNodes } from '@/lib/mock-data';
import { RunRowSkeleton } from '@/components/Skeleton';
import { EmptyState, ClockIcon } from '@/components/EmptyState';

export default function RunHistory() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(runs[0]?.id);
  const selected = runs.find((r) => r.id === selectedId) ?? runs[0];
  const [tab, setTab] = useState<'input' | 'output' | 'metadata'>('input');
  // [Prep-02] 修复 #3: 列表加载骨架屏 600ms
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 600); return () => clearTimeout(t); }, []);

  if (!loading && runs.length === 0) {
    return (
      <>
        <div className="mx-auto max-w-[1280px] px-6 py-10 w-full">
          <h1 className="mb-6">运行记录</h1>
          <EmptyState
            icon={<ClockIcon />}
            title="还没有运行过 Agent"
            hint="去商店挑一个，跑起来就有记录了"
            primary={{ label: '去 Gallery 看看', onClick: () => router.push('/gallery') }}
          />
        </div>
      </>
    );
  }

  const totalDuration = Math.max(...traceNodes.map((n) => n.start + n.duration));

  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-6 w-full">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h1>运行记录</h1>
            <p className="text-[13px] text-fg-muted mt-1">查看每次 Agent 执行的 trace、耗时与开销</p>
          </div>
        </div>

        {/* [Prep-02] 修复 #4: md 下 sidebar 改为顶部水平 Tabs，lg 下回到左侧栏 */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 min-h-[600px]">
          <aside className="rounded-md border border-border bg-bg-subtle overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-border-subtle text-[12px] text-fg-muted uppercase tracking-wide hidden lg:block">
              共 {runs.length} 条运行
            </div>
            <ul className="flex-1 overflow-auto flex lg:block overflow-x-auto lg:overflow-x-hidden">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => <li key={i} className="lg:block hidden"><RunRowSkeleton /></li>)
              ) : (
                runs.map((r) => (
                  <li key={r.id} className="shrink-0 lg:w-auto w-60">
                    <button
                      onClick={() => setSelectedId(r.id)}
                      className={`w-full text-left p-4 border-b lg:border-b border-r lg:border-r-0 border-border-subtle transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${
                        selected.id === r.id ? 'bg-bg-muted' : 'hover:bg-bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium truncate">{r.agent}</span>
                        {r.status === 'success' ? (
                          <CheckCircle2 className="size-4 text-[var(--color-success)] shrink-0" />
                        ) : (
                          <XCircle className="size-4 text-[var(--color-error)] shrink-0" />
                        )}
                      </div>
                      <div className="text-[12px] text-fg-muted mt-1 flex justify-between">
                        <span>{r.timestamp}</span>
                        <span className="font-mono">{r.duration}</span>
                      </div>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </aside>

          <section className="rounded-md border border-border bg-bg-subtle p-6 flex flex-col gap-6 overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Stat label="Agent" value={selected.agent} />
              <Stat label="状态" value={
                <span className={`inline-flex items-center gap-1 ${selected.status === 'success' ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}>
                  {selected.status === 'success' ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                  {selected.status === 'success' ? '成功' : '失败'}
                </span>
              } />
              <Stat label="耗时" value={<span className="font-mono">{selected.duration}</span>} />
              <Stat label="开销" value={<span className="font-mono">{selected.cost}</span>} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3>Trace 瀑布图</h3>
                <span className="text-[12px] text-fg-muted font-mono">{totalDuration}ms</span>
              </div>
              <div className="rounded-md border border-border-subtle bg-bg-base p-4 space-y-2">
                {traceNodes.map((n) => (
                  <div key={n.name} className="flex items-center gap-3 text-[12px]">
                    <span className="w-36 text-fg-secondary truncate">{n.name}</span>
                    <div className="flex-1 relative h-5">
                      <div
                        className="absolute h-5 rounded-sm flex items-center justify-end px-1.5 text-[10px] text-white"
                        style={{
                          left: `${(n.start / totalDuration) * 100}%`,
                          width: `${(n.duration / totalDuration) * 100}%`,
                          backgroundColor: n.color,
                        }}
                      >
                        {n.duration}ms
                      </div>
                    </div>
                    <span className="text-fg-muted w-16 text-right capitalize">{n.type}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-3 flex-wrap text-[12px] text-fg-muted">
                <Legend color="hsl(220, 90%, 60%)" label="Parser" />
                <Legend color="hsl(160, 70%, 50%)" label="Retrieval" />
                <Legend color="hsl(280, 70%, 60%)" label="LLM" />
                <Legend color="hsl(38, 90%, 55%)" label="Tool" />
              </div>
            </div>

            <div>
              <div className="flex border-b border-border">
                {(['input', 'output', 'metadata'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-4 py-2 text-[13px] -mb-px border-b-2 transition-colors ${
                      tab === t ? 'border-primary text-fg-default' : 'border-transparent text-fg-secondary hover:text-fg-default'
                    }`}
                  >
                    {t === 'input' ? 'Input' : t === 'output' ? 'Output' : 'Metadata'}
                  </button>
                ))}
              </div>
              <pre className="mt-3 rounded-md border border-border-subtle bg-bg-base p-4 text-[12px] font-mono whitespace-pre-wrap min-h-[120px]">
                {tab === 'input' && selected.input}
                {tab === 'output' && '已根据输入返回结构化结果，详见 metadata。'}
                {tab === 'metadata' && JSON.stringify({ id: selected.id, agent: selected.agent, model: 'gpt-5', tokens: 1284, cost: selected.cost }, null, 2)}
              </pre>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-md border border-border-subtle bg-bg-base p-3">
      <div className="text-[11px] text-fg-muted uppercase tracking-wide">{label}</div>
      <div className="mt-1 text-[14px] font-medium truncate">{value}</div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}
