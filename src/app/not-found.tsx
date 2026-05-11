// [Prep-03] Migrated from react-router to Next.js App Router
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h1 className="text-[60px] font-semibold tracking-tight text-fg-muted">404</h1>
      <p className="text-fg-secondary">页面不见了</p>
      <Link
        href="/"
        className="mt-4 h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)] inline-flex items-center"
      >
        回首页
      </Link>
    </div>
  );
}
