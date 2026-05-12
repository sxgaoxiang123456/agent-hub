"use client";

import { useMemo } from "react";
import { marked } from "marked";
import { cn } from "@/lib/utils";

type Props = {
  answer: string;
  cardState?: string;
  isLoading?: boolean;
};

function SkeletonLine({ width }: { width: string }) {
  return (
    <div
      className={cn("h-4 rounded bg-bg-muted animate-skeleton-pulse", width)}
    />
  );
}

export function AnswerCard({ answer, cardState, isLoading }: Props) {
  const html = useMemo(() => {
    if (!answer) return "";
    const raw = marked.parse(answer, { async: false }) as string;
    return raw;
  }, [answer]);

  if (!answer && !isLoading) return null;

  const showSkeleton = isLoading && !answer;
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
        <h3 className="text-sm font-medium text-fg-default">最终答案</h3>
        {isComplete && (
          <span className="size-2 rounded-full bg-status-success" />
        )}
        {!isComplete && isLoading && (
          <span className="size-2 rounded-full bg-status-warning animate-skeleton-pulse" />
        )}
      </div>

      {/* 骨架屏 */}
      {showSkeleton && (
        <div className="flex flex-col gap-2">
          <SkeletonLine width="w-full" />
          <SkeletonLine width="w-5/6" />
          <SkeletonLine width="w-4/6" />
          <SkeletonLine width="w-full" />
          <SkeletonLine width="w-3/6" />
        </div>
      )}

      {/* Markdown 渲染 */}
      {html && (
        <div
          className="prose prose-sm prose-invert max-w-none text-fg-secondary [&_h1]:text-fg-default [&_h2]:text-fg-default [&_h3]:text-fg-default [&_code]:bg-bg-muted [&_code]:text-status-warning [&_pre]:bg-bg-muted [&_pre]:border [&_pre]:border-border [&_a]:text-primary-default [&_blockquote]:border-l-primary-default [&_blockquote]:text-fg-muted [&_hr]:border-border [&_table]:border-border [&_th]:border-border [&_td]:border-border"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}
