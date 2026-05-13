# Implementation Plan: Landing Hero 粒子背景

**Branch**: `004-particle-background` | **Date**: 2026-05-13 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/004-particle-bg/spec.md`

## Summary

在 Landing 页 Hero 区背后增加一层原生 Canvas 2D 动态粒子背景。桌面端 60 粒子，移动端 20 粒子，颜色取自主题 `primary-default`，支持 `prefers-reduced-motion` 降级为静态渐变。零依赖，bundle 增量 < 3KB。

## Technical Context

**Language/Version**: TypeScript 5.7 / React 19 / Next.js 16  
**Primary Dependencies**: Tailwind CSS 4（现有），lucide-react（现有）  
**Storage**: N/A（纯运行时内存对象）  
**Testing**: N/A（视觉特效，无单元测试需求，验收靠 E2E 目视）  
**Target Platform**: 现代浏览器（Chrome 90+, Firefox 90+, Safari 15+, Edge 90+）  
**Project Type**: Web application (Next.js App Router)  
**Performance Goals**: 60fps 桌面 / 30fps 移动端，首帧渲染 < 1s  
**Constraints**: bundle 增量 < 3KB（gzip 前），零新依赖  
**Scale/Scope**: 仅影响 `/` 路由的 Hero section

## Constitution Check

*GATE: Must pass before implementation. Re-check after design.*

| 法衣 | 检查项 | 状态 | 说明 |
|------|--------|------|------|
| 第一法衣：Spec-Kit 业务法衣 | spec → plan → tasks → implement 四步流水线 | ✅ | 正在执行 |
| 第一法衣 | spec 包含 User Story + Acceptance Criteria + Constraints | ✅ | spec.md 完整 |
| 第一法衣 | implement 只改动 spec 声明的文件 | ✅ | 仅 1 新文件 + 1 修改文件 |
| 第二法衣：StyleSeed 视觉法衣 | 颜色禁止 hardcoded hex | ✅ | 使用 `getComputedStyle` 读取 `--color-primary-default` |
| 第二法衣 | 间距必须走 4px 阶梯 | ✅ | Hero 区现有间距不变，背景层无额外间距需求 |
| 第二法衣 | 交互必须支持 5 态 | N/A | 背景层非交互元素 |
| 第二法衣 | 图标必须用 lucide-react | N/A | 背景层无图标 |
| 第三法衣：Figma Variables 设计法衣 | 设计稿 Variables 化 | ✅ | 复用现有 `--color-primary-default` token |

**Gate Result**: ✅ PASS，无违规项。

## Project Structure

### Documentation (this feature)

```text
specs/004-particle-bg/
├── plan.md              # This file
├── research.md          # Phase 0 技术选型对比
├── data-model.md        # Phase 1 Particle / ParticleSystem 数据结构
├── quickstart.md        # Phase 1 接入说明
└── tasks.md             # Phase 2 任务列表（由 /speckit.tasks 生成）
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── page.tsx              # [MODIFY] Hero section 插入 ParticleBackground
│   └── globals.css           # [UNCHANGED] @theme token 不动
├── components/
│   ├── particle-background.tsx  # [NEW] Canvas 粒子背景组件
│   └── ...                   # [UNCHANGED]
├── lib/
│   └── ...                   # [UNCHANGED]
└── ...
```

**Structure Decision**: 单组件方案。新建 `src/components/particle-background.tsx`（Client Component），在 `src/app/page.tsx` 的 Hero section 内引入。无服务端逻辑，无共享状态。

## 技术选型对比

| 方案 | Bundle 体积 | 新依赖 | 自定义灵活性 | 结论 |
|------|------------|--------|-------------|------|
| **原生 Canvas 2D 自研** | ~2KB | 0 | 完全可控，可直接读取 CSS 变量 | **✅ 选用** |
| tsparticles | ~100KB+ | 1 | 插件化架构，需适配配置 | ❌ 过度设计 |
| react-tsparticles | ~110KB+ | 2 | React wrapper，额外抽象层 | ❌ 过度设计 |

**推荐自研的理由**：
1. **需求极简**：只需要"随机漂浮粒子"一个模式，tsparticles 的 99% 功能是冗余的。
2. **零依赖承诺**：spec 明确要求不引入新依赖，自研是唯一能完全满足的方案。
3. **主题集成**：自研可直接用 `getComputedStyle` 读取 Tailwind @theme 变量，第三方库通常要求硬编码颜色。
4. **可访问性**：自研可精确控制 `prefers-reduced-motion` 降级逻辑（直接不渲染 Canvas），第三方库的降级行为不可控。
5. **维护成本**：100 行自研代码 < 学习并锁定一个第三方库的 API 版本。

## 文件影响面

| 操作 | 文件路径 | 影响说明 |
|------|----------|----------|
| **新建** | `src/components/particle-background.tsx` | 纯客户端组件，封装 Canvas 粒子系统全部逻辑 |
| **修改** | `src/app/page.tsx` | Hero section 加 `relative overflow-hidden`，插入 `<ParticleBackground />`，hero 内容包 `relative z-10` |

**总计**：1 新建 + 1 修改 = 2 个文件。

## Brownfield 安全承诺

以下现有文件在本次功能中**明确不会改动**（至少 10 个）：

1. `src/app/globals.css` — @theme token 不动，粒子颜色运行时读取
2. `src/app/layout.tsx` — 全局布局不变
3. `src/app/gallery/page.tsx` — 其他页面不受影响
4. `src/app/agents/*/page.tsx` — Agent 详情页不受影响
5. `src/app/settings/page.tsx` — 设置页不受影响
6. `src/components/AgentCard.tsx` — 现有组件不动
7. `src/components/ui/*.tsx` — shadcn/ui 组件不动
8. `src/lib/mock-data.ts` — Mock 数据不动
9. `src/lib/utils.ts` — 工具函数不动
10. `tailwind.config.ts` / `postcss.config.mjs` — 构建配置不动
11. `package.json` — 零新依赖，不修改
12. `tsconfig.json` — 编译配置不动
13. `next.config.ts` — Next.js 配置不动
14. `prisma/schema.prisma` — 数据库 schema 不动
15. `.specify/memory/constitution.md` — 宪法文件不动

## 性能目标

| 指标 | 目标 | 验证方式 |
|------|------|----------|
| 动画帧率 | ≥ 55fps（桌面）/ ≥ 28fps（移动） | Chrome DevTools Performance 面板 |
| 首帧渲染时间 | < 1s | 手动计时 + Lighthouse |
| Bundle 增量 | < 3KB（gzip 前） | `next build` 分析 |
| 新依赖数 | 0 | `package.json` diff |
| 内存占用 | 无泄漏，组件卸载后清理 RAF + ResizeObserver | Chrome DevTools Memory 面板 |

## 关键实现决策

1. **Canvas 尺寸策略**：Canvas 铺满 Hero section 容器（`width: 100%; height: 100%`），使用 `devicePixelRatio` 缩放避免模糊。
2. **粒子运动模型**：每帧 `x += vx; y += vy`，碰到边界反弹。速度值随机初始化后不变，保持运动轨迹可预测、不突兀。
3. **颜色读取时机**：组件 mount 时通过 `getComputedStyle(canvas).getPropertyValue('--color-primary-default')` 读取一次，不监听主题变化（spec 不要求）。
4. **降级策略**：`prefers-reduced-motion: reduce` 时直接返回 `null`（不渲染 Canvas），Hero section 的原有背景色自然显示，视觉不突兀。
5. **resize 处理**：使用 `ResizeObserver` 监听容器大小变化，debounced 重新初始化粒子位置，避免频繁重绘。

## 风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| Canvas 在低配设备上卡顿 | 中 | 中 | 移动端自动降级到 20 粒子，减少计算量 |
| `getComputedStyle` 在 SSR 时不可用 | 低 | 高 | 组件标记 `"use client"`，只在浏览器执行 |
| prefers-reduced-motion 检测不生效 | 低 | 低 | 使用标准 `matchMedia` API，浏览器支持率 > 99% |

## 验收标准映射

| Spec 验收标准 | 实现验证方式 |
|---------------|-------------|
| SC-001: 1 秒内渲染 | 目测 + Performance 面板 `FP` 指标 |
| SC-002: 桌面 ≥ 55fps | DevTools Performance 面板录制 5 秒取平均 |
| SC-003: reduced-motion 降级 | macOS/iOS 开启"减少动态效果"后刷新页面验证 |
| SC-004: bundle < 3KB，零依赖 | `next build` + `git diff --stat` |
| SC-005: 移动 ≥ 28fps | Chrome DevTools iPhone 14 模拟器验证 |
