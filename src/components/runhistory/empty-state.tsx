import { MessageSquarePlus } from "lucide-react";
import Link from "next/link";

interface EmptyStateProps {
  variant?: "no-runs" | "no-filter-results";
}

export function EmptyState({ variant = "no-runs" }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="size-16 rounded-full bg-bg-muted flex items-center justify-center mb-4">
        <MessageSquarePlus className="size-8 text-fg-muted" />
      </div>
      <h3 className="text-[16px] font-medium text-fg-default mb-1">
        {variant === "no-runs"
          ? "空空如也，先去 Playground 聊一次吧"
          : "没找到符合条件的记录"}
      </h3>
      <p className="text-[13px] text-fg-muted mb-5">
        {variant === "no-runs"
          ? "每次调用都会自动记录，聊完再来这儿看 Trace"
          : "换个筛选条件试试，或者清除筛选看看全部记录"}
      </p>
      {variant === "no-runs" && (
        <Link
          href="/playground"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary-default text-primary-fg text-[13px] font-medium hover:bg-primary-hover transition-colors"
        >
          <MessageSquarePlus className="size-4" />
          去 Playground 试试
        </Link>
      )}
    </div>
  );
}
