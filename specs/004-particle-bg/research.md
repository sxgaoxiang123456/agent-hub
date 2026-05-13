# Research: 粒子背景技术选型

**Feature**: Landing Hero 粒子背景  
**Date**: 2026-05-13

---

## Decision: 使用原生 Canvas 2D 自研实现

**Rationale**: 粒子背景是纯视觉效果，无复杂交互，自研实现仅需约 100 行代码，远轻于引入第三方库。零依赖保证 bundle 最小化，且与现有 Tailwind @theme 体系无缝集成。

**Alternatives considered**:

| 方案 | 体积 | 依赖 | 自定义 | 结论 |
|------|------|------|--------|------|
| **原生 Canvas 2D** | ~2KB | 0 | 完全可控 | **选用** ✅ |
| tsparticles | ~100KB+ | 1 | 中等 | 过度设计，拒绝 ❌ |
| react-tsparticles | ~110KB+ | 2 | 中等 | 过度设计，拒绝 ❌ |

**关键差异**：
- tsparticles/react-tsparticles 提供大量预设和插件，但我们只需要"随机漂浮粒子"这一个最简单模式，99% 的功能是冗余的。
- 自研实现可精确控制粒子数量（60/20 分叉）、颜色读取方式（getComputedStyle）、 prefers-reduced-motion 降级逻辑，无需适配第三方 API。

## 颜色读取策略

**Decision**: 运行时通过 `getComputedStyle(canvas).getPropertyValue('--color-primary-default')` 读取主题色。

**Rationale**: 不修改 @theme，不引入新的 CSS 变量。暗色主题下 `--color-primary-default` 为 `hsl(220 90% 60%)`，与需求一致。若用户切换系统主题，页面刷新后自动生效（无需实时监听，因 spec 明确不要求主题切换响应）。

## 动画循环策略

**Decision**: 使用 `requestAnimationFrame` + `canvas.getContext('2d')`。

**Rationale**: 标准浏览器 API，无需 polyfill。`requestAnimationFrame` 自动与显示器刷新率同步，并在页面后台时自动节流，性能最优。移动端浏览器对 RAF 有良好的省电优化。

## prefers-reduced-motion 降级

**Decision**: 使用 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 检测，若匹配则完全不创建 Canvas，改用 CSS 静态渐变背景（`bg-gradient-to-b from-primary/5 to-transparent`）。

**Rationale**: 彻底禁用动画比降低帧率更符合用户意图，且实现最简单可靠。静态渐变与动态粒子在视觉上保持同色系，切换无突兀感。
