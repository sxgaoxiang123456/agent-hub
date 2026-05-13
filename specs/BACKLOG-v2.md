# AgentHub v2 修复待办清单

**Created**: 2026-05-13
**Source**: `/speckit-checklist` 质量门禁最终审查
**Scope**: Playground (001) / RunHistory (002) / Settings (003) 三页

---

## 概述

本清单汇总质量门禁中标记为 **⚠️ 建议 v2 修复** 的全部项目，按优先级排序，供后续迭代开发参考。所有项均不影响当前版本核心功能，但会显著改善可访问性、交互体验和工程可维护性。

---

## P2 — 交互体验

### FIX-001: 补充交互 active 态

**问题**: 当前大量可交互元素只有 `default` + `hover` + `focus-visible`，缺少 `active`（按下）态。用户在鼠标按下或触屏点击时无即时反馈，体感延迟。

**涉及文件**:
- `src/components/playground/prompt-input.tsx` — 发送/清空按钮
- `src/components/settings/api-key-manager.tsx` — 保存/取消/配置/删除按钮
- `src/components/settings/model-selector-radio.tsx` — Radio 选项卡片
- `src/components/runhistory/run-list.tsx` — "加载更多" 按钮
- `src/components/runhistory/filter-bar.tsx` — 清除筛选按钮

**修复方案**:
为所有自定义按钮/卡片增加 `active:` 变体：
```tsx
// 示例：按钮 active 态
className="... hover:bg-bg-muted active:bg-bg-elevated active:scale-[0.98] transition-all"

// 示例：Radio 卡片 active 态
className="... hover:border-muted-foreground/30 active:border-primary/50 active:bg-primary/10"
```

**验收标准**:
- [ ] 所有 `<Button>` 和自定义 button 元素均有 `active:` 样式
- [ ] 所有可点击卡片（Radio 选项、RunListItem）均有 `active:` 样式
- [ ] active 态与 hover 态有明显区分（亮度变化或 scale 微动）

---

## P2 — 可访问性 (a11y)

### FIX-002: 补充 aria-label / aria-labelledby

**问题**: 屏幕阅读器用户无法获知部分交互元素的语义。当前仅有 `trace-waterfall.tsx` 和 `filter-bar.tsx` 的日期输入框有 `aria-label`，大量元素缺失。

**缺失清单**:

| 元素 | 所在文件 | 建议 aria-label |
|------|----------|-----------------|
| 模型选择下拉框（SelectTrigger） | `model-selector.tsx` | `aria-label="选择模型"` |
| Radio 选项（每个模型） | `model-selector-radio.tsx` | `aria-label="${model.name}，${provider}，输入$X/M"` |
| Run 列表项（每条记录） | `run-list-item.tsx` | `aria-label="${promptSummary}，${modelId}，${status}"` |
| 复制 JSON 按钮 | `response-area.tsx` | `aria-label="复制原始 JSON"` |
| 保存到 RunHistory 按钮 | `response-area.tsx` | `aria-label="保存到运行记录"` |
| 显示/隐藏 Key 按钮（眼睛图标） | `api-key-manager.tsx` | `aria-label={showRaw ? "隐藏 API Key" : "显示 API Key"}` |
| Token 预估区域 | `token-estimate.tsx` | `aria-live="polite" aria-atomic="true"` |

**验收标准**:
- [ ] 所有 `<Select>` 触发器有 `aria-label`
- [ ] 所有列表项有 `aria-label` 或包裹在语义化父元素中
- [ ] 所有纯图标按钮有 `aria-label`
- [ ] 动态更新内容（Token 预估）使用 `aria-live` 区域
- [ ] 用 Chrome DevTools Accessibility Tree 验证无 " unnamed " 节点

---

### FIX-003: RunListItem 补充 hover 态

**问题**: `run-list-item.tsx` 当前只有 `isSelected` 态（`bg-bg-muted`），无 hover 态。鼠标悬停时视觉无变化，用户不确定元素是否可点击。

**修复方案**:
```tsx
<div className={cn(
  "w-full text-left p-4 border-b border-border-subtle transition-colors",
  isSelected ? "bg-bg-muted" : "hover:bg-bg-muted/50"
)}>
```

**验收标准**:
- [ ] 未选中项悬停时有视觉反馈（背景色变化）
- [ ] 选中项悬停时保持选中态，不闪烁

---

### FIX-004: ModelSelectorRadio 选项补充 focus-visible

**问题**: Radio 选项使用自定义 `div` 包裹，键盘聚焦时无 ring 指示，用户不知道当前焦点在哪。

**修复方案**:
```tsx
<div
  className={cn(
    "flex items-center justify-between rounded-lg border p-4 transition-colors cursor-pointer",
    "focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
    selected
      ? "border-primary bg-primary/5"
      : "border-border hover:border-muted-foreground/30"
  )}
  tabIndex={0}
  role="radio"
  aria-checked={selected}
>
```

**验收标准**:
- [ ] Tab 键可聚焦到每个 Radio 选项
- [ ] 聚焦时有 `ring-2 ring-primary/40` 视觉指示
- [ ] Space/Enter 可选中当前聚焦项

---

## P2 — 性能

### FIX-005: 首屏加载性能测量与优化

**问题**: 未验证 3 页首屏是否 < 2s。

**测量方法**:
```bash
# 1. 构建生产包
pnpm build

# 2. 启动生产服务器
pnpm start

# 3. 用 Lighthouse CI 测量
npx lighthouse http://localhost:3000/playground --output=json
npx lighthouse http://localhost:3000/runs --output=json
npx lighthouse http://localhost:3000/settings --output=json
```

**优化方向（若 > 2s）**:
- Playground: `js-tiktoken` 是否阻塞主线程？考虑 Web Worker 或懒加载
- RunHistory: 列表页 SSR 数据量是否过大？考虑减少 `initialItems`（目前 20 条）
- Settings: Server Component 读取 env 是否耗时？几乎无优化空间

**验收标准**:
- [ ] 3 页 LCP（Largest Contentful Paint）均 < 2s（桌面 4G）
- [ ] 3 页 TTFB（Time to First Byte）均 < 600ms

---

### FIX-006: Playground 首个 token 延迟测量

**问题**: 未实测从点击"发送"到收到首个 token 的延迟是否 < 2s。

**测量方法**:
在浏览器 DevTools Network 面板中：
1. 打开 Playground 页
2. 输入 prompt，点击发送
3. 查看 `/api/playground/stream` 请求的 **TTFB**
4. 或用 Performance API 打点：
```ts
const start = performance.now();
// 调用 submit()
// 在 onError / 首个 chunk 到达时
const ttft = performance.now() - start;
```

**优化方向（若 > 2s）**:
- 检查 `checkRateLimit()` 是否引入额外延迟（Upstash Redis 连接）
- 检查 `req.json()` + `zod.parse` 是否在 Edge Runtime 中过慢
- 考虑预连接 LLM provider（`keep-alive`）

**验收标准**:
- [ ] 本地测试：DeepSeek / OpenAI / Anthropic 三个 provider 的 TTFT 均 < 2s
- [ ] 生产环境：TTFT < 3s（考虑网络波动）

---

### FIX-007: Bundle size 分析与优化

**问题**: 未运行 `@next/bundle-analyzer`，不知道 Token 预估相关 bundle 是否 < 100KB (gzip)。

**测量方法**:
```bash
# 1. 安装分析器
pnpm add -D @next/bundle-analyzer

# 2. 配置 next.config.ts
import withBundleAnalyzer from '@next/bundle-analyzer';
export default withBundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })(nextConfig);

# 3. 构建并分析
ANALYZE=true pnpm build
```

**关注指标**:
- `js-tiktoken` 单独 chunk 体积
- Playground page bundle（含 `js-tiktoken` + `model-pricing`）
- Settings page bundle（不含 `js-tiktoken`，但含 Radio 组件）

**验收标准**:
- [ ] `js-tiktoken` 相关 JS < 100KB (gzip)
- [ ] Playground page 首包 < 200KB (gzip)
- [ ] 分析报告落盘到 `.next/analyze/`

---

## P2 — 视觉 / 设计系统

### FIX-008: 对比度 WCAG AA 审计

**问题**: 未验证任何文本/背景组合的对比度是否达到 4.5:1。

**高风险区域**:
- `text-fg-muted`（hsl 220 10% 55%）在 `bg-bg-subtle`（hsl 220 15% 95%）上
- `text-status-warning`（hsl 38 90% 50%）在任意背景上（黄色通常对比度不足）
- `text-[11px]` 小字号文本（对比度要求更严格）

**审计方法**:
```bash
# 用 axe DevTools（浏览器扩展）扫描 3 页
# 或用 playwright 自动化
npx playwright test a11y.spec.ts
```

**修复方向（若未达标）**:
- 调暗 `fg-muted`（当前 55% → 建议 50%）
- 为 warning 文本增加背景衬底
- 小字号文本使用 `fg-secondary` 而非 `fg-muted`

**验收标准**:
- [ ] 3 页均通过 axe 扫描，0 个 contrast 错误
- [ ] 所有 `text-xs`（12px）及以上文本对比度 >= 4.5:1

---

## P3 — 工程规范

### FIX-009: 补充完整 StyleSeed 规则文件

**问题**: `.styleseed/rules.md` 不存在，当前只能校验 constitution.md 中定义的 4 条红线，无法覆盖全部 69 条规则。

**待补充规则（示例）**:
- 第 5-10 条: 字体层级规范（`text-xs`/`text-sm`/`text-base` 的使用场景）
- 第 11-20 条: 阴影/圆角规范（何时用 `rounded-md` vs `rounded-lg`）
- 第 21-30 条: 动画规范（过渡时长、缓动函数）
- 第 31-40 条: 布局规范（max-width、容器边距）
- 第 41-50 条: 表单规范（输入框高度、标签对齐）
- 第 51-60 条: 响应式断点规范
- 第 61-69 条: 暗色模式适配规范

**验收标准**:
- [ ] `.styleseed/rules.md` 存在且可被 `/speckit-checklist` 引用
- [ ] 规则编号连续（1-69），每条有"检查方法"和"反例代码"
- [ ] constitution.md 中的红线规则与 rules.md 保持一致

---

## 附录：颜色修复记录（v1 已完成）

以下硬编码颜色已在 2026-05-13 修复为 design tokens：

| 文件 | 原代码 | 修复后 |
|------|--------|--------|
| `token-estimate.tsx` | `text-emerald-600` / `text-amber-600` / `text-red-600` | `text-status-success` / `text-status-warning` / `text-status-error` |
| `token-estimate.tsx` | `text-red-500` | `text-status-error` |
| `prompt-input.tsx` | `text-emerald-600` / `text-amber-600` / `text-red-600` | `text-status-success` / `text-status-warning` / `text-status-error` |
| `prompt-input.tsx` | `text-red-600`（超限警告） | `text-status-error` |
| `api-key-manager.tsx` | `bg-emerald-100 text-emerald-700` | `bg-status-success/10 text-status-success` |
| `api-key-manager.tsx` | `bg-gray-100 text-gray-500` | `bg-bg-muted text-fg-muted` |
| `api-key-manager.tsx` | `text-red-600 hover:text-red-700` | `text-status-error hover:text-status-error` |
| `api-key-manager.tsx` | `text-red-600` / `text-emerald-600`（消息） | `text-status-error` / `text-status-success` |
| `model-selector-radio.tsx` | `bg-emerald-100 text-emerald-700` / `bg-orange-100 text-orange-700` / `bg-blue-100 text-blue-700` | `bg-status-success/10 text-status-success` / `bg-status-warning/10 text-status-warning` / `bg-primary-default/10 text-primary-default` |
| `threshold-input.tsx` | `text-emerald-600` | `text-status-success` |
| `threshold-input.tsx` | `text-red-600` | `text-status-error` |
