// [Prep-02] 修复 #3: 骨架屏，pulse 动效，不用 spinner
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-bg-muted ${className}`} />;
}

export function AgentCardSkeleton() {
  return (
    <div className="rounded-md border border-border bg-bg-subtle p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Skeleton className="size-10 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
      <div className="flex gap-1.5">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-5 w-14" />
        <Skeleton className="h-5 w-10" />
      </div>
      <div className="pt-2 border-t border-border-subtle flex justify-between">
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export function RunRowSkeleton() {
  return (
    <div className="p-4 border-b border-border-subtle">
      <div className="flex justify-between mb-2">
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="size-4 rounded-full" />
      </div>
      <div className="flex justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-10" />
      </div>
    </div>
  );
}

export function ThinkingDots() {
  return (
    <span className="inline-flex gap-1 items-center" aria-label="马上好">
      <span className="size-1.5 rounded-full bg-fg-muted animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="size-1.5 rounded-full bg-fg-muted animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="size-1.5 rounded-full bg-fg-muted animate-bounce" style={{ animationDelay: '300ms' }} />
    </span>
  );
}
