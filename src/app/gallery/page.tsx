"use client";

// [Prep-03] Migrated from react-router to Next.js App Router
import { useEffect, useMemo, useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { AgentCard } from '@/components/AgentCard';
import { agents, categories, providers, capabilityPool } from '@/lib/mock-data';
import { AgentCardSkeleton } from '@/components/Skeleton';
import { EmptyState, TelescopeIcon } from '@/components/EmptyState';

export default function Gallery() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [caps, setCaps] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 9;
  // [Prep-02] 修复 #3: 加载态骨架屏
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);
  const resetFilters = () => {
    setQuery(''); setCategory(null); setProvider(null); setCaps([]); setPage(1);
  };

  const filtered = useMemo(() => {
    return agents.filter((a) => {
      if (query && !(a.name.includes(query) || a.author.includes(query))) return false;
      if (category && a.category !== category) return false;
      if (provider && a.provider !== provider) return false;
      if (caps.length && !caps.every((c) => a.capabilities.includes(c))) return false;
      return true;
    });
  }, [query, category, provider, caps]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleCap = (c: string) =>
    setCaps((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  return (
    <>
      <div className="max-w-2xl mx-auto mb-10 px-6 pt-10">
        <h1 className="text-center mb-2">Agent 商店</h1>
        <p className="text-fg-secondary text-center mb-6">浏览社区精选与官方推荐的 Agent</p>
        <div className="relative">
          <Search className="size-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="搜索 Agent 名称、能力、作者…"
            className="w-full h-10 pl-10 pr-3 rounded-md border border-border bg-bg-subtle outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      {/* [Prep-02] 修复 #4: md 下筛选改为顶部横排，lg 下回到左侧栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 mx-auto max-w-[1280px] px-6">
        <aside className="space-y-6">
          <div>
            <div className="text-[12px] font-medium text-fg-muted mb-2 uppercase tracking-wide">分类</div>
            <ul className="space-y-1">
              <li>
                <button
                  onClick={() => { setCategory(null); setPage(1); }}
                  className={`w-full text-left px-2 py-1.5 rounded text-[13px] ${!category ? 'bg-bg-muted text-fg-default' : 'text-fg-secondary hover:bg-bg-subtle'}`}
                >
                  全部
                </button>
              </li>
              {categories.map((c) => (
                <li key={c}>
                  <button
                    onClick={() => { setCategory(c); setPage(1); }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[13px] ${category === c ? 'bg-bg-muted text-fg-default' : 'text-fg-secondary hover:bg-bg-subtle'}`}
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[12px] font-medium text-fg-muted mb-2 uppercase tracking-wide">提供商</div>
            <ul className="space-y-1">
              {[null, ...providers].map((p, i) => (
                <li key={i}>
                  <button
                    onClick={() => { setProvider(p as string | null); setPage(1); }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[13px] ${provider === p ? 'bg-bg-muted text-fg-default' : 'text-fg-secondary hover:bg-bg-subtle'}`}
                  >
                    {p ?? '全部'}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[12px] font-medium text-fg-muted mb-2 uppercase tracking-wide">能力</div>
            <div className="flex flex-wrap gap-1.5">
              {capabilityPool.map((c) => (
                <button
                  key={c}
                  onClick={() => { toggleCap(c); setPage(1); }}
                  className={`text-[12px] px-2 py-1 rounded border transition-colors ${
                    caps.includes(c)
                      ? 'border-primary bg-primary/15 text-fg-default'
                      : 'border-border bg-bg-subtle text-fg-secondary hover:bg-bg-muted'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="text-[13px] text-fg-muted">共找到 {filtered.length} 个 Agent</div>
            <select className="h-8 px-2 rounded-md border border-border bg-bg-subtle text-[13px]">
              <option>最热门</option>
              <option>最新</option>
              <option>评分最高</option>
            </select>
          </div>

          {/* [Prep-02] 修复 #3+#4: 加载骨架屏；空态线条插画；md 2 列 lg 3 列 */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <AgentCardSkeleton key={i} />)}
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={<TelescopeIcon />}
              title="没找到匹配的 Agent"
              hint="试试别的关键词，或者清空筛选条件"
              primary={{ label: '清除筛选', onClick: resetFilters }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visible.map((a) => (
                <AgentCard key={a.id} agent={a} />
              ))}
            </div>
          )}

          <div className="flex items-center justify-center gap-1 mt-8">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="size-8 grid place-items-center rounded-md border border-border bg-bg-subtle hover:bg-bg-muted disabled:opacity-50"
              disabled={page === 1}
            >
              <ChevronLeft className="size-4" />
            </button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={`size-8 rounded-md text-[13px] ${
                  page === i + 1 ? 'bg-primary text-primary-foreground' : 'border border-border bg-bg-subtle hover:bg-bg-muted'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="size-8 grid place-items-center rounded-md border border-border bg-bg-subtle hover:bg-bg-muted disabled:opacity-50"
              disabled={page === totalPages}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
