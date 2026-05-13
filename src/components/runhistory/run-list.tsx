"use client";

import { useState, useCallback } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import type { RunListItem, RunListResponse } from "@/shared/schemas/runhistory";

interface RunListProps {
  initialItems: RunListItem[];
  initialHasMore: boolean;
  initialNextCursor: string | null;
  onSelectRun: (runId: string) => void;
  selectedRunId: string | null;
  filters?: { status?: string; modelId?: string; startTime?: number; endTime?: number };
}

export function RunList({
  initialItems,
  initialHasMore,
  initialNextCursor,
  onSelectRun,
  selectedRunId,
  filters,
}: RunListProps) {
  const [items, setItems] = useState<RunListItem[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [loading, setLoading] = useState(false);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || !nextCursor) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ cursor: nextCursor, limit: "20" });
      if (filters?.status) params.set("status", filters.status);
      if (filters?.modelId) params.set("modelId", filters.modelId);
      if (filters?.startTime) params.set("startTime", String(filters.startTime));
      if (filters?.endTime) params.set("endTime", String(filters.endTime));

      const res = await fetch(`/api/runs?${params.toString()}`);
      const data: RunListResponse = await res.json();

      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
      setNextCursor(data.nextCursor);
    } catch (err) {
      console.error("加载更多失败:", err);
    } finally {
      setLoading(false);
    }
  }, [hasMore, loading, nextCursor, filters]);

  if (items.length === 0) {
    return null; // 由外层 EmptyState 处理
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border-subtle text-[12px] text-fg-muted uppercase tracking-wide flex items-center justify-between">
        <span>共 {items.length} 条运行</span>
      </div>
      <ul className="flex-1 overflow-auto">
        {items.map((run) => (
          <li key={run.id}>
            <button
              onClick={() => onSelectRun(run.id)}
              className={`w-full text-left p-4 border-b border-border-subtle transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${
                selectedRunId === run.id
                  ? "bg-bg-muted"
                  : "hover:bg-bg-muted/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium truncate flex-1">
                  {run.promptSummary || "(empty prompt)"}
                </span>
                {run.status === "success" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-status-success" />
                ) : (
                  <XCircle className="size-4 shrink-0 text-status-error" />
                )}
              </div>
              <div className="text-[12px] text-fg-muted mt-1.5 flex items-center justify-between">
                <span className="truncate">
                  {run.modelId}
                </span>
                <span className="font-mono tabular-nums">
                  {run.totalDurationMs}ms
                </span>
              </div>
              <div className="text-[11px] text-fg-muted/70 mt-0.5 flex items-center gap-2">
                <span>
                  {new Date(run.createdAt).toLocaleString("zh-CN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                {run.totalTokens != null && (
                  <span className="font-mono">{run.totalTokens} tokens</span>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
      {hasMore && (
        <div className="p-3 border-t border-border-subtle">
          <button
            onClick={loadMore}
            disabled={loading}
            className="w-full py-2 text-[13px] text-fg-secondary hover:text-fg-default border border-border-subtle rounded-md hover:bg-bg-muted transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                加载中…
              </>
            ) : (
              "加载更多"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
