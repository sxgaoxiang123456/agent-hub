"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, XCircle, Loader2, AlertCircle } from "lucide-react";
import { TraceWaterfall } from "./trace-waterfall";
import type { Trace } from "@/shared/schemas/runhistory";

interface TracePanelProps {
  runId: string | null;
}

export function TracePanel({ runId }: TracePanelProps) {
  const [trace, setTrace] = useState<Trace | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!runId) {
      setTrace(null);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(`/api/runs/${runId}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: Trace) => {
        setTrace(data);
      })
      .catch((err) => {
        console.error("加载 Trace 失败:", err);
        setError(err instanceof Error ? err.message : "加载失败");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [runId]);

  if (!runId) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] text-fg-muted text-[13px]">
        点击左侧列表查看 Trace 详情
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]"
      >
        <Loader2 className="size-6 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] text-status-error text-[13px] gap-2"
      >
        <AlertCircle className="size-4" />
        加载 Trace 失败：{error}
      </div>
    );
  }

  if (!trace) return null;

  const { run, spanTree, spanCount } = trace;

  return (
    <div className="flex flex-col gap-5 h-full"
    >
      {/* Run 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3"
      >
        <StatCard label="模型" value={run.modelId} />
        <StatCard
          label="状态"
          value={
            <span
              className={`inline-flex items-center gap-1 ${
                run.status === "success"
                  ? "text-status-success"
                  : "text-status-error"
              }`}
            >
              {run.status === "success" ? (
                <CheckCircle2 className="size-3.5" />
              ) : (
                <XCircle className="size-3.5" />
              )}
              {run.status === "success" ? "成功" : "失败"}
            </span>
          }
        />
        <StatCard
          label="耗时"
          value={
            <span className="font-mono">
              {run.totalDurationMs >= 1000
                ? `${(run.totalDurationMs / 1000).toFixed(1)}s`
                : `${run.totalDurationMs}ms`}
            </span>
          }
        />
        <StatCard
          label="Token"
          value={
            <span className="font-mono">
              {run.totalTokens != null ? run.totalTokens : "—"}
            </span>
          }
        />
      </div>

      {/* 瀑布图 */}
      <div className="rounded-md border border-border-subtle bg-bg-base p-4 flex-1 overflow-auto"
      >
        <div className="flex items-center justify-between mb-3"
        >
          <h3 className="text-[14px] font-medium">Trace 瀑布图</h3>
          <span className="text-[12px] text-fg-muted font-mono">
            {spanCount} 个 Span · {run.totalDurationMs}ms
          </span>
        </div>

        {spanCount === 0 ? (
          <div className="text-[13px] text-fg-muted text-center py-8"
          >
            本次调用暂无 Trace 数据
          </div>
        ) : (
          <TraceWaterfall
            spanTree={spanTree}
            runStartTime={spanTree.startTime}
            runDurationMs={run.totalDurationMs}
          />
        )}

        {/* 图例 */}
        <div className="mt-4 flex gap-4 flex-wrap text-[12px] text-fg-muted"
        >
          <Legend color="hsl(220, 90%, 60%)" label="LLM" />
          <Legend color="hsl(160, 70%, 50%)" label="Tool" />
          <Legend color="hsl(38, 90%, 55%)" label="Agent" />
          <Legend color="hsl(280, 70%, 60%)" label="Retrieval" />
          <Legend color="hsl(220, 10%, 55%)" label="Other" />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-border-subtle bg-bg-base p-3"
    >
      <div className="text-[11px] text-fg-muted uppercase tracking-wide"
      >
        {label}
      </div>
      <div className="mt-1 text-[14px] font-medium truncate"
      >{value}</div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5"
    >
      <span className="size-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}
