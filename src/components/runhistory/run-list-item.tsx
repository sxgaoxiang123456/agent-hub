import { CheckCircle2, XCircle } from "lucide-react";
import type { RunListItem } from "@/shared/schemas/runhistory";

interface RunListItemProps {
  run: RunListItem;
  isSelected: boolean;
}

/**
 * Server Component — 纯展示单个 Run 列表项。
 * 交互（点击选中）由父级 Client Component 处理。
 */
export function RunListItem({ run, isSelected }: RunListItemProps) {
  return (
    <div
      className={`w-full text-left p-4 border-b border-border-subtle transition-colors ${
        isSelected ? "bg-bg-muted" : ""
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
        <span className="truncate">{run.modelId}</span>
        <span className="font-mono tabular-nums">{run.totalDurationMs}ms</span>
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
    </div>
  );
}
