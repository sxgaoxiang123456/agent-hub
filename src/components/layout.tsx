"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Play } from 'lucide-react';
import type { ReactNode } from 'react';

function NavLink({ href, children, icon: Icon }: { href: string; children: ReactNode; icon?: React.ComponentType<{ className?: string }> }) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
  return (
    <Link
      href={href}
      className={`px-3 py-1.5 rounded-md text-[13px] transition-colors flex items-center gap-1.5 ${
        isActive ? 'text-fg-default bg-bg-muted' : 'text-fg-secondary hover:text-fg-default hover:bg-bg-subtle'
      }`}
    >
      {Icon && <Icon className="size-3.5" />}
      {children}
    </Link>
  );
}

const links = [
  { href: '/gallery', label: '商店' },
  { href: '/playground', label: 'Playground', icon: Play },
  { href: '/runs', label: '运行记录' },
  { href: '/pipeline', label: '编排' },
  { href: '/pricing', label: '定价' },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg-base/90 backdrop-blur-sm">
      <div className="mx-auto max-w-[1280px] flex items-center justify-between h-14 px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid place-items-center size-7 rounded-md bg-primary text-primary-foreground">
            <Sparkles className="size-4" strokeWidth={2.2} />
          </span>
          <span className="font-semibold tracking-tight">AgentHub</span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map((l) => (
            <NavLink key={l.href} href={l.href} icon={l.icon}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/settings" className="px-3 py-1.5 text-[13px] text-fg-secondary hover:text-fg-default rounded-md hover:bg-bg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base">
            登录
          </Link>
          <Link
            href="/gallery"
            className="px-3 py-1.5 text-[13px] rounded-md bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
          >
            免费试用
          </Link>
        </div>
      </div>
    </header>
  );
}

const cols = [
  { title: '产品', links: ['商店', '编排', 'Playground', '定价'] },
  { title: '资源', links: ['文档', '更新日志', 'API 参考', '开发者博客'] },
  { title: '公司', links: ['关于我们', '联系我们', '加入我们', '媒体咨询'] },
  { title: '法律', links: ['服务条款', '隐私政策', 'Cookie 设置', '安全'] },
];

export function Footer() {
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto max-w-[1280px] px-6 py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <span className="size-6 rounded-md bg-primary" />
            <span className="font-semibold">AgentHub</span>
          </div>
          <p className="text-[13px] text-fg-muted">让 AI Agent 在每个工作流中跑起来。</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <div className="text-[13px] font-medium mb-3 text-fg-default">{c.title}</div>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l}>
                  <Link href="/" className="text-[13px] text-fg-secondary hover:text-fg-default">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border-subtle">
        <div className="mx-auto max-w-[1280px] px-6 py-4 text-[12px] text-fg-muted flex justify-between">
          <span>© 2026 AgentHub · 保留所有权利</span>
          <span>由开发者，为开发者</span>
        </div>
      </div>
    </footer>
  );
}
