"use client";

import { useState, useCallback, useEffect } from "react";
import { RunList } from "./run-list";
import { TracePanel } from "./trace-panel";
import { FilterBar, type FilterState } from "./filter-bar";
import { EmptyState } from "./empty-state";
import type { RunListItem } from "@/shared/schemas/runhistory";

interface RunsPageClientProps {
  initialItems: RunListItem[];
  initialHasMore: boolean;
  initialNextCursor: string | null;
}

export function RunsPageClient({
  initialItems,
  initialHasMore,
  initialNextCursor,
}: RunsPageClientProps) {
  const [items, setItems] = useState<RunListItem[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(
    initialItems[0]?.id ?? null
  );
  const [filters, setFilters] = useState<FilterState>({ status: "", modelId: "", startTime: "", endTime: "" });
  const [filterLoading, setFilterLoading] = useState(false);

  // 筛选变化时重新加载列表
  const handleFilterChange = useCallback(
    async (newFilters: FilterState) => {
      setFilters(newFilters);
      setFilterLoading(true);
      setSelectedRunId(null);

      try {
        const params = new URLSearchParams({ limit: "20" });
        if (newFilters.status) params.set("status", newFilters.status);
        if (newFilters.modelId) params.set("modelId", newFilters.modelId);
        if (newFilters.startTime) {
          const startDate = new Date(newFilters.startTime);
          startDate.setHours(0, 0, 0, 0);
          params.set("startTime", String(startDate.getTime()));
        }
        if (newFilters.endTime) {
          const endDate = new Date(newFilters.endTime);
          endDate.setHours(23, 59, 59, 999);
          params.set("endTime", String(endDate.getTime()));
        }

        const res = await fetch(`/api/runs?${params.toString()}`);
        const data = await res.json();

        setItems(data.items);
        setHasMore(data.hasMore);
        setNextCursor(data.nextCursor);

        // 自动选中第一条
        if (data.items.length > 0) {
          setSelectedRunId(data.items[0].id);
        }
      } catch (err) {
        console.error("筛选加载失败:", err);
      } finally {
        setFilterLoading(false);
      }
    },
    []
  );

  // 初始自动选中第一条
  useEffect(() => {
    if (initialItems.length > 0 && !selectedRunId) {
      setSelectedRunId(initialItems[0].id);
    }
  }, [initialItems, selectedRunId]);

  const isEmpty = items.length === 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 md:px-6 py-6 w-full min-h-screen">
      {/* Header */}
      <div className="flex items-end justify-between mb-5">
        <div>
          <h1 className="text-[20px] font-semibold text-fg-default">运行记录</h1>
          <p className="text-[13px] text-fg-muted mt-1">
            查看每次 Agent 执行的 Trace、耗时与开销
          </p>
        </div>
      </div>

      {isEmpty ? (
        <div className="rounded-md border border-border bg-bg-subtle">
          <EmptyState
            variant={
              filters.status || filters.modelId || filters.startTime || filters.endTime
                ? "no-filter-results"
                : "no-runs"
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 min-h-[600px]">
          {/* 左侧：列表 + 筛选 */}
          <aside className="rounded-md border border-border bg-bg-subtle overflow-hidden flex flex-col h-[calc(100vh-180px)] lg:h-auto lg:min-h-[600px]">
            <FilterBar onFilterChange={handleFilterChange} />
            {filterLoading ? (
              <div className="flex-1 flex items-center justify-center text-fg-muted text-[13px]">
                加载中…
              </div>
            ) : (
              <RunList
                initialItems={items}
                initialHasMore={hasMore}
                initialNextCursor={nextCursor}
                onSelectRun={setSelectedRunId}
                selectedRunId={selectedRunId}
                filters={
                  filters.status || filters.modelId || filters.startTime || filters.endTime
                    ? {
                        status: filters.status || undefined,
                        modelId: filters.modelId || undefined,
                        startTime: filters.startTime
                          ? new Date(filters.startTime).setHours(0, 0, 0, 0)
                          : undefined,
                        endTime: filters.endTime
                          ? new Date(filters.endTime).setHours(23, 59, 59, 999)
                          : undefined,
                      }
                    : undefined
                }
              />
            )}
          </aside>

          {/* 右侧：Trace 详情 */}
          <section className="rounded-md border border-border bg-bg-subtle p-4 md:p-6 overflow-auto min-h-[400px]">
            <TracePanel runId={selectedRunId} />
          </section>
        </div>
      )}
    </div>
  );
}
