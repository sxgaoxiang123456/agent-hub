# Tasks: Landing Hero 粒子背景

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Branch**: `004-particle-background`

---

## Summary

- **Total Tasks**: 7
- **User Stories Covered**: US1 (桌面端), US2 (移动端), US3 (无障碍)
- **Parallel Opportunities**: T001-T003 可部分并行（不同逻辑模块），但因单文件实现，建议线性开发
- **MVP Scope**: T001-T005 完成即具备核心功能，T006-T007 为验证

---

## Dependencies

```
T001 → T002 → T003 → T004 → T005 → T006 → T007
```

线性依赖：所有任务在同一组件文件或同一 page.tsx 上，必须串行。

---

## Phase 3: User Story 1 — 桌面端粒子动画 (P1)

**Story Goal**: 桌面浏览器访问首页时，Hero 区背后出现 60 个缓慢漂浮的粒子，颜色取自主题 primary-default。

**Independent Test**: 桌面 Chrome 打开 `/`，Hero 区可见半透明粒子缓慢移动，颜色为蓝色系。

### Tasks

- [ ] T001 [US1] 创建 `src/components/particle-background.tsx` 组件骨架： `"use client"` 声明、Canvas ref、ResizeObserver 容器监听、 RAF 动画循环框架、组件卸载清理
- [ ] T002 [US1] 实现粒子数据模型与初始化逻辑：定义 `Particle` 接口、根据视口宽度初始化 60 个粒子（位置/速度/半径/透明度随机）、窗口 resize 时重新初始化
- [ ] T003 [US1] 实现 Canvas 渲染与主题色读取：每帧 `clearRect` 后遍历粒子绘制 `arc` 填充圆、通过 `getComputedStyle(canvas).getPropertyValue('--color-primary-default')` 读取主题色并解析为 RGB、应用粒子 individual 透明度

---

## Phase 4: User Story 2 — 移动端性能适配 (P2)

**Story Goal**: 移动设备访问时，粒子数量降级到 20 个，保持流畅。

**Independent Test**: Chrome DevTools iPhone 14 模拟器打开 `/`，Hero 区可见约 20 个粒子，滚动页面不卡顿。

### Tasks

- [ ] T004 [US2][US3] 实现响应式分叉与无障碍降级：检测 `window.innerWidth < 768` 时粒子数量设为 20、检测 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 时直接返回 `null` 不渲染 Canvas、监听 `matchMedia` 变化动态切换

---

## Phase 5: User Story 3 — 无障碍偏好支持 (P2)

**Story Goal**: 开启系统"减少动态效果"后，Hero 区显示静态背景，无动画粒子。

**Independent Test**: macOS 系统设置 → 辅助功能 → 显示 → 减少动态效果 → 刷新 `/`，Hero 区无粒子动画。

> 已实现于 T004，本 Story 无新增任务。

---

## Final Phase: 集成验证

### Tasks

- [ ] T005 修改 `src/app/page.tsx`：Hero section 加 `relative overflow-hidden`、插入 `<ParticleBackground />` 作为第一个子元素、hero 内容（div 包含标题/按钮）包一层 `relative z-10`
- [ ] T006 运行 `pnpm build` 验证：编译零错误、零 hydration warning、7 路由全部 200
- [ ] T007 E2E 浏览器验证：Chrome 桌面 `/` 可见粒子漂浮、DevTools Performance 面板帧率 ≥ 55fps、DevTools 移动端模拟粒子数 ≈ 20、系统开启 reduced-motion 后刷新无粒子

---

## Implementation Strategy

**MVP First**: T001-T005 完成后即可部署核心功能。T006-T007 为质量门禁。

**增量交付**:
1. T001-T003 完成 = 桌面端 60 粒子基础动画可用
2. T004 完成 = 移动端适配 + 无障碍支持到位
3. T005 完成 = 组件集成到 Landing 页
4. T006-T007 完成 = 构建通过 + 目视/帧率验证通过

---

## File Impact

| 操作 | 文件 |
|------|------|
| 新建 | `src/components/particle-background.tsx` |
| 修改 | `src/app/page.tsx` |
