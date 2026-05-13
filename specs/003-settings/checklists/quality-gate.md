# Quality Gate Checklist: AgentHub 3-Page Final Review

**Purpose**: 最终质量门禁检查 — 覆盖 Playground / RunHistory / Settings 三页实现质量
**Created**: 2026-05-13
**Scope**: 001-playground + 002-runhistory + 003-settings

---

## 三法衣遵守

- [ ] CHK001 Spec-Kit 三件套完整：001/002/003 均有 spec.md + plan.md + tasks.md [Completeness]
- [ ] CHK002 StyleSeed 红线无违反：颜色无 hardcoded hex / 间距走 4px 阶梯 / 交互 5 态齐全 / 图标用 lucide-react [Consistency]
- [ ] CHK003 Figma Variables：业务代码无 `bg-[#xxx]` 或 `p-[Npx]` 裸值 [Clarity]

## 工程深度

- [ ] CHK004 Edge Runtime：Playground API Route 声明 `runtime = "edge"` [Completeness]
- [ ] CHK005 maxDuration：流式 API 设置 `maxDuration = 60` [Completeness]
- [ ] CHK006 onError 回调：`streamObject` 调用包含 `onError` 处理 [Completeness]
- [ ] CHK007 toTextStreamResponse：使用 AI SDK v5/v6 API [Consistency]
- [ ] CHK008 Cursor Pagination：RunHistory 列表使用游标分页而非 offset [Completeness]
- [ ] CHK009 z.lazy()：Trace Span 树 schema 使用 `z.lazy` 实现递归 [Completeness]
- [ ] CHK010 ctx.waitUntil：Trace 写库使用 `after()` 异步执行（Node.js 18+ 替代方案） [Completeness]
- [ ] CHK011 js-tiktoken：Token 预估使用 js-tiktoken 纯前端计算 [Completeness]
- [ ] CHK012 env.ts：Zod schema 在 build 阶段校验环境变量 [Completeness]
- [ ] CHK013 server/client 分 schema：环境变量明确区分 server/client/shared [Consistency]

## 视觉一致性

- [ ] CHK014 所有颜色走 tokens：无 `text-red-600`、`bg-emerald-100` 等硬编码色值 [Consistency]
- [ ] CHK015 所有间距走 4px 阶梯：margin/padding/gap 均为 4 的倍数 [Consistency]
- [ ] CHK016 中文文案豆包风格：抽查 10 处，简洁口语化 [Clarity]
- [ ] CHK017 交互状态齐全：default/hover/active/focus/disabled 覆盖所有可交互元素 [Coverage]

## 可访问性

- [ ] CHK018 键盘可导航：Tab 可走完 3 页所有交互元素 [Coverage]
- [ ] CHK019 屏幕阅读器友好：关键交互元素有 aria-label/aria-labelledby [Coverage]
- [ ] CHK020 对比度 WCAG AA：文本与背景对比度 >= 4.5:1 [Measurability]

## 性能

- [ ] CHK021 首屏 < 2s：3 页分别通过 Lighthouse 测量 [Measurability]
- [ ] CHK022 Playground 首个 token < 2s：流式响应首 token 延迟 [Measurability]
- [ ] CHK023 bundle size 合理：`@next/bundle-analyzer` 分析结果 < 100KB (gzip) [Measurability]
