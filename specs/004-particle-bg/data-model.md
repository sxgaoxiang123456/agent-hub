# Data Model: 粒子背景

**Feature**: Landing Hero 粒子背景

---

## Entity: Particle

单个粒子，纯运行时内存对象，无持久化。

| 属性 | 类型 | 描述 |
|------|------|------|
| `x` | `number` | 粒子当前 X 坐标（px，Canvas 局部坐标） |
| `y` | `number` | 粒子当前 Y 坐标（px，Canvas 局部坐标） |
| `vx` | `number` | X 轴速度（px/frame，随机初始值 ±0.3~0.8） |
| `vy` | `number` | Y 轴速度（px/frame，随机初始值 ±0.2~0.5） |
| `radius` | `number` | 粒子半径（px，随机 1.5~3.5） |
| `opacity` | `number` | 不透明度（0.3~0.6 随机） |

## Entity: ParticleSystem

管理粒子的容器和动画循环。

| 属性 | 类型 | 描述 |
|------|------|------|
| `canvas` | `HTMLCanvasElement` | Canvas 元素引用 |
| `ctx` | `CanvasRenderingContext2D` | 2D 渲染上下文 |
| `particles` | `Particle[]` | 粒子数组，长度由视口宽度决定（60 或 20） |
| `animationId` | `number \| null` | `requestAnimationFrame` 返回 ID，用于取消动画 |
| `resizeObserver` | `ResizeObserver \| null` | 监听容器大小变化，自适应重绘 |

## 状态转换

```
[初始化] → prefers-reduced-motion ? [静态背景] : [创建 Canvas]
[创建 Canvas] → [初始化粒子数组] → [启动 RAF 循环]
[启动 RAF 循环] → [每帧: 清空 → 更新位置 → 绘制粒子]
[窗口 resize] → [重新初始化粒子数组]
[组件卸载] → [取消 RAF] → [清理 ResizeObserver]
```
