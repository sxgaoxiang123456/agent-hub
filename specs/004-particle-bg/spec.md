# Feature Specification: Landing Hero 粒子背景

**Feature Branch**: `004-particle-background`  
**Created**: 2026-05-13  
**Status**: Draft  
**Input**: User description: "在 Landing 页 Hero 区（'下一代 AI Agent 构建、编排与分发平台' 那一屏）背后加一层动态粒子背景，让页面第一印象更高大上。使用 Canvas 2D 自己实现，不引入新依赖。粒子数量：桌面 60 / 移动 20。颜色：从 @theme 取 primary-default（hsl 220 90% 60%），透明度 0.3-0.6。不需要鼠标交互。响应 prefers-reduced-motion 降级为静态渐变不动。不需要主题切换响应（暗色为主）。"

---

## User Scenarios & Testing

### User Story 1 - 桌面端粒子动画（Priority: P1）

作为首次访问 AgentHub 的开发者，当我打开首页时，我希望看到 Hero 区背后有缓慢漂浮的粒子效果，以增强平台的技术感和现代感。

**Why this priority**: 这是核心功能，直接影响用户对平台的第一印象。

**Independent Test**: 在桌面浏览器打开 `/`，Hero 区应出现缓慢漂浮的半透明粒子，颜色为 primary-default 主题色，数量约 60 个。

**Acceptance Scenarios**:

1. **Given** 我在桌面浏览器访问首页，**When** 页面加载完成，**Then** Hero 区背后出现 60 个左右缓慢漂浮的粒子
2. **Given** 粒子动画正在运行，**When** 我观察数秒，**Then** 粒子以自然随机轨迹缓慢移动，不卡顿，帧率稳定

---

### User Story 2 - 移动端性能适配（Priority: P2）

作为使用移动设备访问的用户，我希望看到更轻量的粒子效果，避免耗电和卡顿。

**Why this priority**: 移动端性能敏感，减少粒子数量可保证流畅体验。

**Independent Test**: 在手机浏览器或 Chrome DevTools 模拟移动端打开 `/`，Hero 区应出现约 20 个粒子，动画仍然流畅。

**Acceptance Scenarios**:

1. **Given** 我在移动设备或模拟移动端访问首页，**When** 页面加载完成，**Then** Hero 区出现约 20 个粒子
2. **Given** 粒子动画在移动端运行，**When** 我滚动页面或与其他区域交互，**Then** 页面整体保持流畅，无掉帧

---

### User Story 3 - 无障碍偏好支持（Priority: P2）

作为偏好减少动画的用户（例如因前庭功能障碍），当我设置了系统级 `prefers-reduced-motion` 时，我希望看到静态背景而不是动画粒子。

**Why this priority**: 符合 WCAG 无障碍标准，尊重用户系统偏好。

**Independent Test**: 在系统设置中开启"减少动态效果"，刷新首页，Hero 区应显示静态渐变背景，无动画粒子。

**Acceptance Scenarios**:

1. **Given** 我的系统开启了 prefers-reduced-motion，**When** 我访问首页，**Then** Hero 区显示静态渐变背景，无动画粒子
2. **Given** 我的系统未开启 prefers-reduced-motion，**When** 我访问首页，**Then** Hero 区显示正常动态粒子背景

---

### Edge Cases

- 浏览器不支持 Canvas 2D 时如何降级？→ 透明背景，不影响内容可读性
- 页面从后台切回前台时动画是否恢复？→ requestAnimationFrame 自动暂停/恢复
- 窗口大小变化时粒子是否重新分布？→ 监听 resize，重新初始化粒子位置
- prefers-reduced-motion 动态切换（不刷新页面）是否生效？→ 使用 matchMedia 监听变化

---

## Requirements

### Functional Requirements

- **FR-001**: 系统必须在 Landing 页 Hero 区渲染一层动态粒子背景，位于 Hero 内容之后。
- **FR-002**: 粒子颜色必须取自当前主题的 `primary-default` CSS 变量（暗色主题下为 hsl(220 90% 60%)），单个粒子透明度在 0.3~0.6 之间随机。
- **FR-003**: 桌面端（宽度 ≥ 768px）渲染约 60 个粒子，移动端（宽度 < 768px）渲染约 20 个粒子。
- **FR-004**: 粒子动画必须使用 `requestAnimationFrame` 实现，目标帧率 60fps（桌面）/ 30fps（移动）。
- **FR-005**: 系统必须检测 `prefers-reduced-motion` 媒体查询；若用户偏好减少动画，则降级为静态渐变背景，不渲染也不运行动画粒子。
- **FR-006**: 粒子之间不得有线段连线（不实现 constellation 效果），保持简洁。
- **FR-007**: 不需要鼠标/触摸交互；粒子运动完全由初始随机速度和方向决定。
- **FR-008**: 窗口大小变化时，粒子系统必须自适应重新初始化。

### Key Entities

- **Particle**: 单个粒子，具有位置、速度、半径、透明度属性。
- **ParticleSystem**: 管理所有粒子的生命周期、动画循环和 Canvas 渲染。

---

## Success Criteria

### Measurable Outcomes

- **SC-001**: 页面加载后，粒子背景在 1 秒内开始渲染并可见。
- **SC-002**: 桌面端动画平均帧率 ≥ 55fps（Chrome DevTools Performance 面板测量）。
- **SC-003**: 开启 `prefers-reduced-motion` 后，Hero 区无动画，显示静态 CSS 渐变背景。
- **SC-004**: 功能实现不引入任何新的 npm 依赖，组件 bundle 增量 < 3KB（gzip 前）。
- **SC-005**: 移动端（iPhone 14 模拟）动画平均帧率 ≥ 28fps，不引起页面滚动卡顿。

---

## Assumptions

- 目标用户浏览器支持 Canvas 2D API 和 `requestAnimationFrame`（覆盖率 > 99%）。
- 暗色主题是当前主主题，不需要针对浅色主题单独调整粒子颜色。
- 无触摸/鼠标交互需求，粒子运动为纯随机漂移。
- Hero 区内容（标题、按钮等）保持现有样式和布局不变，仅在其背后插入背景层。

---

## Out of Scope

以下范围在本次功能中明确**不做**：

1. **不改 Landing 页其他 section**：精选 Agent、ValueProps、Stats、CTA 等 section 保持原样，不增加粒子背景。
2. **不动其他页面**：粒子背景仅限 Landing 页（`/`），不影响 `/gallery`、`/agents/*`、`/settings` 等页面。
3. **不引入新依赖**：不使用 `tsparticles`、`react-tsparticles` 或任何其他第三方粒子库，完全用原生 Canvas 2D 实现。
4. **不改 @theme**：不新增或修改 `globals.css` 中的 Tailwind @theme token，粒子颜色通过 `getComputedStyle` 运行时读取现有 token。
5. **不实现粒子连线/星座效果**：粒子之间不绘制连线，保持简洁漂浮效果。
6. **不支持鼠标/触摸交互**：粒子不响应鼠标移动或点击事件。
7. **不实现主题切换响应**：不需要监听主题变化来重新计算粒子颜色（暗色主题为主）。
8. **不改 Hero section 的文案、间距或布局**：仅在其 DOM 结构内插入背景层容器和内容层级调整。
