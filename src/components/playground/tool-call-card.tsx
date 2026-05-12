"use client";

import type { ToolCall } from "@/shared/schemas/playground";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type Props = {
  calls: ToolCall[];
  cardState?: string;
  isLoading?: boolean;
};

function StatusBadge({ status }: { status: ToolCall["status"] }) {
  const map: Record<string, { label: string; className: string }> = {
    pending: {
      label: "等待中",
      className: "text-fg-muted bg-bg-muted",
    },
    running: {
      label: "执行中",
      className: "text-status-warning bg-status-warning/10",
    },
    complete: {
      label: "完成",
      className: "text-status-success bg-status-success/10",
    },
    error: {
      label: "出错",
      className: "text-status-error bg-status-error/10",
    },
  };
  const s = map[status] ?? map.pending;
  return (
    <span
      className={cn(
        "inline-block text-[11px] px-2 py-1 rounded font-medium",
        s.className
      )}
    >
      {s.label}
    </span>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <div className="h-3 w-3/4 rounded bg-bg-muted animate-skeleton-pulse" />
      <div className="h-3 w-1/2 rounded bg-bg-muted animate-skeleton-pulse" />
    </div>
  );
}

export function ToolCallCard({ calls, cardState, isLoading }: Props) {
  if (cardState === "missing") return null;
  if (calls.length === 0 && !isLoading) return null;

  const showSkeleton = isLoading && calls.length === 0;
  const isComplete = cardState === "complete";

  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        isComplete
          ? "border-status-success/30 bg-bg-subtle"
          : cardState === "partial"
            ? "border-dashed border-fg-muted/30 bg-bg-subtle"
            : "border-border bg-bg-subtle"
      )}
    >
      {/* 头部 */}
      <div className="flex items-center gap-2 mb-3">
        <h3 className="text-sm font-medium text-fg-default">工具调用</h3>
        {isComplete && (
          <span className="size-2 rounded-full bg-status-success" />
        )}
        {!isComplete && isLoading && (
          <span className="size-2 rounded-full bg-status-warning animate-skeleton-pulse" />
        )}
      </div>

      {showSkeleton && (
        <div className="border border-border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">工具名</TableHead>
                <TableHead className="w-[200px]">参数</TableHead>
                <TableHead>结果</TableHead>
                <TableHead className="w-[80px]">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>
                  <div className="h-4 w-16 rounded bg-bg-muted animate-skeleton-pulse" />
                </TableCell>
                <TableCell>
                  <div className="h-4 w-32 rounded bg-bg-muted animate-skeleton-pulse" />
                </TableCell>
                <TableCell>
                  <ResultSkeleton />
                </TableCell>
                <TableCell>
                  <div className="h-5 w-12 rounded bg-bg-muted animate-skeleton-pulse" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      {calls.length > 0 && (
        <div className="border border-border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">工具名</TableHead>
                <TableHead className="w-[200px]">参数</TableHead>
                <TableHead>结果</TableHead>
                <TableHead className="w-[80px]">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => (
                <TableRow key={call.id}>
                  <TableCell className="font-mono text-xs text-fg-default">
                    {call.name}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-fg-muted max-w-[200px] truncate">
                    {JSON.stringify(call.parameters)}
                  </TableCell>
                  <TableCell className="text-xs text-fg-secondary max-w-[320px]">
                    {call.result === null ? (
                      <ResultSkeleton />
                    ) : call.status === "error" ? (
                      <span className="text-status-error">{call.result}</span>
                    ) : (
                      <span className="line-clamp-3">{call.result}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={call.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
