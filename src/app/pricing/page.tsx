// [Prep-03] Migrated from react-router to Next.js App Router
import Link from 'next/link';
import { Check, X } from 'lucide-react';

const tiers = [
  {
    name: '免费版',
    price: '$0',
    suffix: '永久免费',
    desc: '面向个人开发者的入门计划，足够把第一个 Agent 跑起来。',
    cta: '免费开始',
    highlight: false,
    features: ['每月 100 次运行', '社区 Agent 全部可用', '基础 Trace 查看', '社区支持'],
  },
  {
    name: '专业版',
    price: '$20',
    suffix: '/月',
    desc: '面向独立开发者和小团队，解锁更多模型与高阶能力。',
    cta: '升级到专业版',
    highlight: true,
    features: ['每月 1 万次运行', '所有模型 Provider', '完整 Trace + 导出', '邮件支持', 'API 密钥管理'],
  },
  {
    name: '团队版',
    price: '$50',
    suffix: '/月/席',
    desc: '面向团队，提供权限、审计与协作能力。',
    cta: '联系销售',
    highlight: false,
    features: ['运行次数不限', '团队工作区', '审计日志 + SSO', '专属客户成功', 'SLA 99.9%'],
  },
];

const compareRows = [
  { name: '每月运行次数', free: '100', pro: '1万', team: '不限' },
  { name: '可用模型', free: '基础', pro: '全部', team: '全部' },
  { name: 'Trace 保留', free: '7 天', pro: '30 天', team: '180 天' },
  { name: '团队协作', free: false, pro: false, team: true },
  { name: 'SSO / SAML', free: false, pro: false, team: true },
  { name: '审计日志', free: false, pro: false, team: true },
  { name: 'API 密钥', free: false, pro: true, team: true },
  { name: '工单支持', free: false, pro: true, team: true },
];

const faqs = [
  { q: '可以随时升级或降级吗？', a: '可以，按比例计费，下个账期生效。' },
  { q: '运行次数怎么计算？', a: '每次成功调用 Agent 计为一次，失败重试不重复计费。' },
  { q: '支持哪些支付方式？', a: '支持 Visa / MasterCard / 美国运通，团队版可走对公转账。' },
  { q: '团队版可以试用吗？', a: '可以申请 14 天免费试用，联系销售开通。' },
  { q: '免费版会限流吗？', a: '在公平使用下，免费版与付费版享有同等的延迟与稳定性。' },
  { q: '可以自部署吗？', a: '团队版支持私有化部署，请联系商务沟通。' },
];

const cell = (v: string | boolean) =>
  typeof v === 'boolean' ? (
    v ? <Check className="size-4 text-[var(--color-success)] mx-auto" /> : <X className="size-4 text-fg-disabled mx-auto" />
  ) : <span>{v}</span>;

export default function Pricing() {
  return (
    <>
      {/* [Prep-02] 修复 #1: section padding 16→12，标题区 mb-12→mb-10 */}
      <div className="mx-auto max-w-[1280px] px-6 py-12 w-full">
        <div className="text-center mb-10">
          <h1>简单、可预期的定价</h1>
          <p className="text-fg-secondary mt-3">按需付费，随时升降，没有意外账单。</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative rounded-md border p-6 flex flex-col ${
                t.highlight ? 'border-primary bg-bg-subtle' : 'border-border bg-bg-subtle'
              }`}
            >
              {t.highlight && (
                <span className="absolute -top-2 right-4 text-[11px] px-2 py-0.5 rounded bg-primary text-primary-foreground">
                  最受欢迎
                </span>
              )}
              <h3>{t.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-[30px] font-semibold">{t.price}</span>
                <span className="text-[13px] text-fg-muted">{t.suffix}</span>
              </div>
              <p className="text-[13px] text-fg-secondary mt-3">{t.desc}</p>
              <ul className="mt-6 space-y-2 flex-1">
                {t.features.map((f) => (
                  <li key={f} className="flex gap-2 text-[13px]">
                    <Check className="size-4 text-[var(--color-success)] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/gallery"
                className={`mt-6 h-9 px-4 rounded-md text-center text-[13px] inline-flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base ${
                  t.highlight
                    ? 'bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)]'
                    : 'border border-border bg-bg-base hover:border-[var(--border-strong)] hover:bg-bg-muted active:bg-bg-elevated'
                }`}
              >
                {t.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* [Prep-02] 修复 #1: section 间距 mt-20→mt-14 */}
        <section className="mt-14">
          <h2 className="mb-6">特性对比</h2>
          <div className="rounded-md border border-border overflow-hidden">
            <table className="w-full text-[13px]">
              <thead className="bg-bg-subtle">
                <tr>
                  <th className="text-left p-3 font-medium">特性</th>
                  <th className="p-3 font-medium">免费版</th>
                  <th className="p-3 font-medium text-primary">专业版</th>
                  <th className="p-3 font-medium">团队版</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((r, i) => (
                  <tr key={r.name} className={i % 2 ? 'bg-bg-subtle/40' : ''}>
                    <td className="p-3 text-fg-secondary">{r.name}</td>
                    <td className="p-3 text-center">{cell(r.free)}</td>
                    <td className="p-3 text-center">{cell(r.pro)}</td>
                    <td className="p-3 text-center">{cell(r.team)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* [Prep-02] 修复 #1: section 间距 mt-20→mt-14 */}
        <section className="mt-14 max-w-3xl mx-auto">
          <h2 className="mb-6 text-center">常见问题</h2>
          <div className="rounded-md border border-border divide-y divide-[color:var(--border-subtle)]">
            {faqs.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer flex justify-between items-center font-medium">
                  {f.q}
                  <span className="text-fg-muted group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-fg-secondary mt-2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
