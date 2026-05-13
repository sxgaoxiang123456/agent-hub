# Quickstart: 粒子背景组件

**Feature**: Landing Hero 粒子背景

---

## 使用方式

```tsx
import { ParticleBackground } from '@/components/particle-background';

// 在 Hero section 中使用
<section className="relative overflow-hidden">
  <ParticleBackground />
  <div className="relative z-10">
    {/* Hero 内容 */}
  </div>
</section>
```

## 行为说明

- 组件自动检测视口宽度，桌面渲染 ~60 粒子，移动端渲染 ~20 粒子。
- 粒子颜色自动读取当前主题的 `--color-primary-default` CSS 变量。
- 若用户开启系统"减少动态效果"，组件自动降级为不渲染（透明背景）。
- 窗口大小变化时自动重新初始化粒子位置。

## 无需配置

组件无 props，零配置接入。所有参数（数量、颜色、速度范围）已在组件内按 spec 要求固化。
