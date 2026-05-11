"use client";

// [Prep-03] Migrated from react-router to Next.js App Router
import { useState } from 'react';
import { Plus, Play, Save, Database, Brain, Wrench, FileOutput, FileInput } from 'lucide-react';

type Node = {
  id: string;
  type: 'input' | 'retrieval' | 'llm' | 'tool' | 'output';
  label: string;
  x: number;
  y: number;
};

const initialNodes: Node[] = [
  { id: 'n1', type: 'input', label: '用户输入', x: 60, y: 200 },
  { id: 'n2', type: 'retrieval', label: '向量检索', x: 260, y: 100 },
  { id: 'n3', type: 'llm', label: 'GPT-5 推理', x: 480, y: 200 },
  { id: 'n4', type: 'tool', label: '调用工具', x: 260, y: 320 },
  { id: 'n5', type: 'output', label: '输出', x: 700, y: 200 },
];

const edges: [string, string][] = [
  ['n1', 'n2'], ['n1', 'n4'], ['n2', 'n3'], ['n4', 'n3'], ['n3', 'n5'],
];

const typeMeta: Record<Node['type'], { color: string; icon: typeof Database }> = {
  input: { color: 'hsl(220, 90%, 60%)', icon: FileInput },
  retrieval: { color: 'hsl(160, 70%, 50%)', icon: Database },
  llm: { color: 'hsl(280, 70%, 60%)', icon: Brain },
  tool: { color: 'hsl(38, 90%, 55%)', icon: Wrench },
  output: { color: 'hsl(0, 70%, 60%)', icon: FileOutput },
};

export default function Pipeline() {
  const [nodes] = useState(initialNodes);
  const [selectedId, setSelectedId] = useState<string | null>('n3');
  const selected = nodes.find((n) => n.id === selectedId);

  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-6 w-full flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1>编排</h1>
            <p className="text-[13px] text-fg-muted mt-1">用节点把多个 Agent 与工具串成一条 Pipeline</p>
          </div>
          <div className="flex gap-2">
            <button className="h-8 px-3 rounded-md border border-border bg-bg-subtle text-[13px] hover:border-[var(--border-strong)] hover:bg-bg-muted active:bg-bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base transition-colors flex items-center gap-1.5">
              <Plus className="size-3.5" /> 添加节点
            </button>
            <button className="h-8 px-3 rounded-md border border-border bg-bg-subtle text-[13px] hover:border-[var(--border-strong)] hover:bg-bg-muted active:bg-bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base transition-colors flex items-center gap-1.5">
              <Save className="size-3.5" /> 保存
            </button>
            <button className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base transition-colors flex items-center gap-1.5">
              <Play className="size-3.5" /> 运行
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 flex-1 min-h-[560px]">
          <div className="rounded-md border border-border bg-bg-subtle relative overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(circle, var(--border-subtle) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {edges.map(([from, to]) => {
                const a = nodes.find((n) => n.id === from)!;
                const b = nodes.find((n) => n.id === to)!;
                return (
                  <line key={`${from}-${to}`}
                    x1={a.x + 80} y1={a.y + 28}
                    x2={b.x} y2={b.y + 28}
                    stroke="var(--border-strong)" strokeWidth={1.5} markerEnd="url(#arrow)"
                  />
                );
              })}
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--border-strong)" />
                </marker>
              </defs>
            </svg>
            {nodes.map((n) => {
              const { color, icon: Icon } = typeMeta[n.type];
              const isSelected = selectedId === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className={`absolute w-40 rounded-md border bg-bg-base p-2 text-left transition-colors ${
                    isSelected ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:bg-bg-muted'
                  }`}
                  style={{ left: n.x, top: n.y }}
                >
                  <div className="flex items-center gap-2">
                    <span className="size-6 rounded-md grid place-items-center" style={{ background: color }}>
                      <Icon className="size-3.5 text-white" />
                    </span>
                    <span className="text-[13px] font-medium truncate">{n.label}</span>
                  </div>
                  <div className="text-[11px] text-fg-muted mt-1 capitalize">{n.type}</div>
                </button>
              );
            })}
          </div>

          <aside className="rounded-md border border-border bg-bg-subtle p-5 h-fit">
            <div className="text-[12px] text-fg-muted uppercase tracking-wide mb-3">节点属性</div>
            {selected ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] mb-1.5">节点名称</label>
                  <input defaultValue={selected.label} className="w-full h-9 px-3 rounded-md border border-border bg-bg-base text-[13px]" />
                </div>
                <div>
                  <label className="block text-[13px] mb-1.5">类型</label>
                  <div className="text-[13px] capitalize px-3 py-2 rounded-md bg-bg-muted">{selected.type}</div>
                </div>
                {selected.type === 'llm' && (
                  <>
                    <div>
                      <label className="block text-[13px] mb-1.5">模型</label>
                      <select className="w-full h-9 px-3 rounded-md border border-border bg-bg-base text-[13px]">
                        <option>GPT-5</option><option>Claude 4.7</option><option>DeepSeek V4</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[13px] mb-1.5">系统提示词</label>
                      <textarea className="w-full px-3 py-2 rounded-md border border-border bg-bg-base text-[13px] resize-none h-24" defaultValue="你是一个严谨的助理…" />
                    </div>
                  </>
                )}
                <button className="w-full px-3 py-2 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)]">应用更改</button>
              </div>
            ) : (
              <div className="text-[13px] text-fg-muted">选中一个节点后可在此编辑</div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
