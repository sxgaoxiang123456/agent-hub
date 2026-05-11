"use client";

// [Prep-03] Migrated from react-router to Next.js App Router
import { useState, type ReactNode } from 'react';
import { User, Key as KeyIcon, CreditCard, Users, Plug, Copy, Plus } from 'lucide-react';
import { EmptyState, KeyIcon as KeySvgIcon } from '@/components/EmptyState';
import { rand } from '@/lib/mock-data';

const sections = [
  { key: 'profile', label: '个人资料', icon: User },
  { key: 'apikeys', label: 'API 密钥', icon: KeyIcon },
  { key: 'billing', label: '账单', icon: CreditCard },
  { key: 'team', label: '团队', icon: Users },
  { key: 'integrations', label: '集成', icon: Plug },
] as const;

type SectionKey = (typeof sections)[number]['key'];

export default function Settings() {
  const [active, setActive] = useState<SectionKey>('profile');

  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-8 w-full">
        <h1 className="mb-6">账户设置</h1>
        {/* [Prep-02] 修复 #4: md 下侧栏改顶部水平 Tabs（可横向滚动），lg 下回到左侧栏 */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
          <aside className="rounded-md border border-border bg-bg-subtle p-2 h-fit lg:block flex overflow-x-auto gap-1 lg:gap-0">
            {sections.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.key}
                  onClick={() => setActive(s.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2 rounded-md text-[13px] flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    active === s.key ? 'bg-bg-muted text-fg-default' : 'text-fg-secondary hover:bg-bg-muted/60 active:bg-bg-elevated'
                  }`}
                >
                  <Icon className="size-4" />
                  {s.label}
                </button>
              );
            })}
          </aside>

          <section className="rounded-md border border-border bg-bg-subtle p-6">
            {active === 'profile' && <ProfileForm />}
            {active === 'apikeys' && <ApiKeys />}
            {active === 'billing' && <Billing />}
            {active === 'team' && <Team />}
            {active === 'integrations' && <Integrations />}
          </section>
        </div>
      </div>
    </>
  );
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block mb-1.5 text-[13px]">{label}</label>
      {children}
      {hint && <div className="mt-1 text-[12px] text-fg-muted">{hint}</div>}
    </div>
  );
}

const inputCls = 'w-full h-9 px-3 rounded-md border border-border bg-bg-base text-[13px] outline-none focus:ring-2 focus:ring-primary/40';

function ProfileForm() {
  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h3>个人资料</h3>
        <p className="text-[13px] text-fg-muted mt-1">这些信息将展示在你发布的 Agent 上</p>
      </div>
      <div className="flex items-center gap-4">
        <div className="size-16 rounded-full bg-bg-elevated grid place-items-center text-[24px]">🟦</div>
        <div className="flex gap-2">
          <button className="px-3 py-1.5 rounded-md border border-border bg-bg-base text-[13px] hover:bg-bg-muted">更换头像</button>
          <button className="px-3 py-1.5 rounded-md text-[13px] text-fg-secondary hover:text-[var(--color-error)]">移除</button>
        </div>
      </div>
      <Field label="昵称"><input className={inputCls} defaultValue="张毅" /></Field>
      <Field label="邮箱" hint="用于登录与重要通知"><input className={inputCls} defaultValue="zhangyi@example.com" /></Field>
      <Field label="个人简介"><textarea className={`${inputCls} h-20 py-2 resize-none`} defaultValue="独立开发者，正在做一个 AI Agent 商店。" /></Field>
      <div className="pt-2 flex gap-2">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base disabled:opacity-50 disabled:cursor-not-allowed transition-colors">保存修改</button>
        <button className="h-9 px-4 rounded-md border border-border text-[13px] hover:border-[var(--border-strong)] hover:bg-bg-muted active:bg-bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base transition-colors">取消</button>
      </div>
    </div>
  );
}

function ApiKeys() {
  // [Prep-02] 修复 #3: API Key 列表空态
  const [keys, setKeys] = useState<{ name: string; key: string; created: string; last: string }[]>([
    { name: '默认密钥', key: 'sk-live-•••••••••••8a92', created: '2026-04-20', last: '今天 14:32' },
    { name: 'CI 流水线', key: 'sk-live-•••••••••••3c11', created: '2026-03-05', last: '昨天 23:08' },
  ]);
  const generate = () =>
    setKeys((prev) => [...prev, { name: `密钥 ${prev.length + 1}`, key: `sk-live-•••••••••••${rand().toString(36).slice(2, 6)}`, created: '2026-05-04', last: '刚刚' }]);
  if (keys.length === 0) {
    return (
      <EmptyState
        icon={<KeySvgIcon />}
        title="还没有 API Key"
        hint="生成一个就能在程序里调用 AgentHub"
        primary={{ label: '生成新 Key', onClick: generate }}
      />
    );
  }
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3>API 密钥</h3>
          <p className="text-[13px] text-fg-muted mt-1">用于在程序中调用 AgentHub API</p>
        </div>
        <button onClick={generate} className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base flex items-center gap-1.5">
          <Plus className="size-3.5" /> 新建密钥
        </button>
      </div>
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-[13px]">
          <thead className="bg-bg-muted text-fg-muted">
            <tr><th className="text-left p-3 font-medium">名称</th><th className="text-left p-3 font-medium">密钥</th><th className="text-left p-3 font-medium">创建时间</th><th className="text-left p-3 font-medium">最后使用</th><th /></tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.name} className="border-t border-border-subtle">
                <td className="p-3">{k.name}</td>
                <td className="p-3 font-mono">{k.key}</td>
                <td className="p-3 text-fg-secondary">{k.created}</td>
                <td className="p-3 text-fg-secondary">{k.last}</td>
                <td className="p-3 text-right">
                  <button className="text-fg-secondary hover:text-fg-default p-1.5 rounded hover:bg-bg-muted"><Copy className="size-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Billing() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h3>账单</h3>
        <p className="text-[13px] text-fg-muted mt-1">管理订阅与支付方式</p>
      </div>
      <div className="rounded-md border border-border bg-bg-base p-5">
        <div className="flex justify-between items-start">
          <div>
            <div className="text-[12px] text-fg-muted">当前计划</div>
            <div className="text-[20px] font-semibold mt-1">专业版</div>
            <div className="text-[12px] text-fg-muted mt-1">下次扣费：2026-06-01 · $20</div>
          </div>
          <button className="px-3 py-1.5 rounded-md border border-border text-[13px] hover:bg-bg-muted">变更计划</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="本月运行" value="3,217" />
        <Stat label="Token 消耗" value="124万" />
        <Stat label="账单合计" value="$12.84" />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-bg-base p-4">
      <div className="text-[12px] text-fg-muted">{label}</div>
      <div className="text-[20px] font-semibold mt-1 font-mono">{value}</div>
    </div>
  );
}

function Team() {
  const members = [
    { name: '张毅', email: 'zhangyi@example.com', role: '所有者' },
    { name: '李文博', email: 'liwb@example.com', role: '成员' },
    { name: 'Sara Lin', email: 'sara@example.com', role: '只读' },
  ];
  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <div><h3>团队</h3><p className="text-[13px] text-fg-muted mt-1">邀请成员加入工作区</p></div>
        <button className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[13px] hover:bg-[var(--primary-hover)]">邀请成员</button>
      </div>
      <div className="rounded-md border border-border divide-y divide-[color:var(--border-subtle)]">
        {members.map((m) => (
          <div key={m.email} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-full bg-bg-elevated grid place-items-center text-[13px]">{m.name[0]}</div>
              <div>
                <div className="text-[13px] font-medium">{m.name}</div>
                <div className="text-[12px] text-fg-muted">{m.email}</div>
              </div>
            </div>
            <span className="text-[12px] px-2 py-0.5 rounded bg-bg-muted text-fg-secondary">{m.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Integrations() {
  const items = [
    { name: 'Slack', desc: '运行结果与告警推送到 Slack 频道', enabled: true },
    { name: 'GitHub', desc: '在 PR 中触发代码评审 Agent', enabled: true },
    { name: 'Notion', desc: '将运行结果同步到 Notion 数据库', enabled: false },
    { name: 'Webhook', desc: '把任意事件推送到指定 URL', enabled: false },
  ];
  return (
    <div className="space-y-5">
      <div><h3>集成</h3><p className="text-[13px] text-fg-muted mt-1">连接你常用的工具</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((it) => (
          <div key={it.name} className="rounded-md border border-border bg-bg-base p-4 flex items-center gap-3">
            <div className="size-10 rounded-md bg-bg-muted grid place-items-center font-mono">{it.name[0]}</div>
            <div className="flex-1">
              <div className="text-[13px] font-medium">{it.name}</div>
              <div className="text-[12px] text-fg-muted">{it.desc}</div>
            </div>
            <button
              className={`px-3 py-1.5 rounded-md text-[12px] ${
                it.enabled ? 'border border-border hover:bg-bg-muted' : 'bg-primary text-primary-foreground hover:bg-[var(--primary-hover)]'
              }`}
            >
              {it.enabled ? '已连接' : '连接'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
