"use client";

// [Prep-03] Migrated from react-router to Next.js App Router
import { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Send, Plus, ChevronRight } from 'lucide-react';
import { AgentCard } from '@/components/AgentCard';
import { agents } from '@/lib/mock-data';
import { ThinkingDots } from '@/components/Skeleton';

const MODELS = ['GPT-5', 'Claude 4.7', 'Gemini 2.5 Pro', 'DeepSeek V4', 'Llama 4 70B'];

export default function AgentDetail() {
  const { id } = useParams();
  const agent = useMemo(() => agents.find((a) => a.id === id) ?? agents[0], [id]);
  const similar = useMemo(() => agents.filter((a) => a.id !== agent.id).slice(0, 4), [agent]);

  const [model, setModel] = useState(MODELS[0]);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);

  const send = () => {
    if (!input.trim()) return;
    setRunning(true);
    setOutput('');
    const text = `好的，我已经接收到你的请求："${input}"。\n\n这是一个由 ${agent.name} 处理的示例输出。在真实环境中，这里会以流式 token 的形式展示模型回复。`;
    let i = 0;
    const t = setInterval(() => {
      setOutput(text.slice(0, i++));
      if (i > text.length) {
        clearInterval(t);
        setRunning(false);
      }
    }, 20);
  };

  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-6 w-full">
        <nav className="text-[13px] text-fg-muted flex items-center gap-1 mb-5">
          <Link href="/gallery" className="hover:text-fg-default">商店</Link>
          <ChevronRight className="size-3" />
          <span>{agent.category}</span>
          <ChevronRight className="size-3" />
          <span className="text-fg-default">{agent.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-6">
          <aside className="rounded-md border border-border bg-bg-subtle p-6 h-fit">
            <div className="flex items-start gap-3">
              <div className="size-12 rounded-md bg-bg-elevated grid place-items-center text-2xl">{agent.avatar}</div>
              <div className="flex-1">
                <h2>{agent.name}</h2>
                <div className="text-[13px] text-fg-muted">@{agent.author} · {agent.provider}</div>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold">{agent.price}</span>
              <span className="text-[12px] text-fg-muted">起</span>
            </div>
            {/* [Prep-02] 修复 #2: 按钮加 active/focus 5 态 */}
            <button className="mt-4 w-full h-9 px-4 rounded-md bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base text-[13px] flex items-center justify-center gap-1.5 transition-colors">
              <Plus className="size-4" /> 添加到我的 Agent
            </button>
            <div className="mt-6">
              <div className="text-[12px] text-fg-muted mb-2 uppercase tracking-wide">能力标签</div>
              <div className="flex flex-wrap gap-1.5">
                {agent.capabilities.map((c) => (
                  <span key={c} className="text-[12px] px-2 py-0.5 rounded bg-bg-muted text-fg-secondary">{c}</span>
                ))}
              </div>
            </div>
            <div className="mt-6">
              <div className="text-[12px] text-fg-muted mb-2 uppercase tracking-wide">介绍</div>
              <p className="text-[13px] text-fg-secondary leading-6">
                {agent.description} 支持 streaming 输出与函数调用，可与现有的工作流通过 API 或 MCP 协议无缝对接。
              </p>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              <div><div className="font-semibold">{agent.runs.toLocaleString()}</div><div className="text-[12px] text-fg-muted">运行次数</div></div>
              <div><div className="font-semibold">{agent.rating.toFixed(1)}</div><div className="text-[12px] text-fg-muted">评分</div></div>
              <div><div className="font-semibold">3.2s</div><div className="text-[12px] text-fg-muted">平均延迟</div></div>
            </div>
          </aside>

          <section className="rounded-md border border-border bg-bg-subtle flex flex-col">
            <div className="flex items-center gap-3 p-4 border-b border-border-subtle flex-wrap">
              <div className="flex items-center gap-2">
                <label className="text-[12px] text-fg-muted">模型</label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="h-8 px-2 rounded-md border border-border bg-bg-base text-[13px]"
                >
                  {MODELS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[12px] text-fg-muted">温度</label>
                <input
                  type="range" min={0} max={2} step={0.1}
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-24 accent-[var(--primary-default)]"
                />
                <span className="text-[12px] font-mono w-8">{temperature.toFixed(1)}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[12px] text-fg-muted">最大输出长度</label>
                <input
                  type="number" min={64} max={8192} step={64}
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value || '0'))}
                  className="h-8 w-20 px-2 rounded-md border border-border bg-bg-base text-[13px] font-mono"
                />
              </div>
            </div>

            <div className="p-4 flex flex-col gap-3 min-h-[420px]">
              {/* [Prep-02] 修复 #3: Playground 空态浅色提示；运行中三点跳动 + 思考中 */}
              <div className="flex-1 rounded-md border border-border-subtle bg-bg-base p-4 overflow-auto relative">
                {running && (
                  <div className="absolute top-2 right-3 text-[12px] text-fg-muted flex items-center gap-1.5">
                    思考中 <ThinkingDots />
                  </div>
                )}
                {output ? (
                  <pre className="text-[13px] whitespace-pre-wrap leading-6">{output}</pre>
                ) : running ? (
                  <div className="h-full grid place-items-center"><ThinkingDots /></div>
                ) : (
                  <div className="h-full grid place-items-center text-fg-disabled text-[13px]">
                    试着问点什么…
                  </div>
                )}
              </div>

              <div className="rounded-md border border-border bg-bg-base">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="输入你想让 Agent 做的事…"
                  className="w-full bg-transparent p-3 text-[13px] resize-none outline-none min-h-[88px]"
                />
                <div className="flex items-center justify-between p-2 border-t border-border-subtle">
                  <span className="text-[12px] text-fg-muted font-mono">Token 预估：≈ {Math.ceil(input.length * 1.3)} · 费用：≈ $0.0{Math.max(1, Math.ceil(input.length / 100))}</span>
                  <button
                    onClick={send}
                    disabled={running}
                    className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-[12px] flex items-center gap-1.5 hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none transition-colors"
                  >
                    <Send className="size-3.5" /> 发送
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="mt-12">
          <h3 className="mb-4">相似 Agent</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {similar.map((a) => (
              <AgentCard key={a.id} agent={a} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
