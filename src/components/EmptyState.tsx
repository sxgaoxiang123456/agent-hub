// [Prep-02] 修复 #3: 统一空态组件，线条 SVG + 15 字内引导 + 主/次 CTA
import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  hint,
  primary,
  secondary,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  primary?: { label: string; onClick?: () => void };
  secondary?: { label: string; onClick?: () => void };
}) {
  return (
    <div className="rounded-md border border-dashed border-border p-10 text-center">
      <div className="mx-auto mb-4 size-14 grid place-items-center text-fg-muted">{icon}</div>
      <div className="text-[14px] text-fg-default font-medium">{title}</div>
      {hint && <div className="text-[12px] text-fg-muted mt-1">{hint}</div>}
      {(primary || secondary) && (
        <div className="mt-5 flex items-center justify-center gap-2">
          {primary && (
            <button
              onClick={primary.onClick}
              className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
            >
              {primary.label}
            </button>
          )}
          {secondary && (
            <button
              onClick={secondary.onClick}
              className="px-3 py-1.5 rounded-md border border-border bg-bg-subtle text-[13px] hover:border-[var(--border-strong)] hover:bg-bg-muted"
            >
              {secondary.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const stroke = { stroke: 'currentColor', strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const TelescopeIcon = () => (
  <svg viewBox="0 0 48 48" className="size-12" {...stroke}>
    <path d="M8 32l24-12 4 8-24 12z" />
    <path d="M32 20l6-3 4 8-6 3" />
    <circle cx="14" cy="36" r="2" />
    <path d="M22 36v8M14 38v6M30 36v8" />
  </svg>
);

export const ClockIcon = () => (
  <svg viewBox="0 0 48 48" className="size-12" {...stroke}>
    <circle cx="24" cy="24" r="16" />
    <path d="M24 14v10l7 4" />
  </svg>
);

export const KeyIcon = () => (
  <svg viewBox="0 0 48 48" className="size-12" {...stroke}>
    <circle cx="16" cy="24" r="6" />
    <path d="M22 24h20l-4 4M34 24v6" />
  </svg>
);

export const SparkIcon = () => (
  <svg viewBox="0 0 48 48" className="size-12" {...stroke}>
    <path d="M24 8v8M24 32v8M8 24h8M32 24h8M14 14l5 5M29 29l5 5M34 14l-5 5M19 29l-5 5" />
  </svg>
);
