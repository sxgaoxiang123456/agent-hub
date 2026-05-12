"use client";

import type { ThinkingStep } from "@/shared/schemas/playground";
import { cn } from "@/lib/utils";

type Props = {
  steps: ThinkingStep[];
  cardState?: string;
  isLoading?: boolean;
};

function SkeletonRow({ width }: { width: string }) {
  return (
    <div
      className={cn("h-4 rounded bg-bg-muted animate-skeleton-pulse", width)}
    />
  );
}

export function ThinkingCard({ steps, cardState, isLoading }: Props) {
  if (cardState === "missing") return null;
  if (steps.length === 0 && !isLoading) return null;

  const showSkeleton = isLoading && steps.length === 0;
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
        <h3 className="text-sm font-medium text-fg-default">思考过程</h3>
        {isComplete && (
          <span className="size-2 rounded-full bg-status-success" />
        )}
        {!isComplete && isLoading && (
          <span className="size-2 rounded-full bg-status-warning animate-skeleton-pulse" />
        )}
      </div>

      {/* Timeline */}
      <div className="flex flex-col gap-2">
        {showSkeleton && (
          <>
            <SkeletonRow key="s1" width="w-3/4" />
            <SkeletonRow key="s2" width="w-2/3" />
            <SkeletonRow key="s3" width="w-4/5" />
          </>
        )}
        {steps.map((step) => (
          <div
            key={step.id}
            className="flex items-start gap-3 py-2 border-l-2 border-border pl-3"
          >
            <time className="text-[11px] text-fg-muted tabular-nums whitespace-nowrap mt-1">
              {new Date(step.timestamp).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </time>
            <p className="text-sm text-fg-secondary leading-relaxed">
              {step.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
