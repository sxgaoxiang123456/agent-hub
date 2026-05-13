# Implementation Plan: Settings 页 — 模型、Key 与 Token 管理

**Branch**: `004-settings-tokens` | **Date**: 2026-05-13 | **Spec**: [specs/003-settings/spec.md](spec.md)
**Input**: Feature specification from `/specs/003-settings/spec.md`

---

## Summary

实现 Settings 页面，包含：模型选择（Radio 列表）、API Key 管理（脱敏展示）、Token 预警阈值设置；同时在 Playground 页集成实时 Token 预估（js-tiktoken + model-pricing 纯前端计算）。

---

## Technical Context

**Language/Version**: TypeScript 5.x / Next.js 16.x (App Router)
**Primary Dependencies**: React 19, Tailwind CSS 4, shadcn/ui, js-tiktoken, @ai-sdk/*
**Storage**: N/A（配置存于服务端环境变量 + localStorage 客户端偏好）
**Testing**: Vitest（项目已有配置）
**Target Platform**: Web (Edge Runtime compatible)
**Project Type**: web-service (Next.js full-stack)
**Performance Goals**: Token 预估 < 100ms, Settings 保存/加载 < 1s
**Constraints**: Token 预估 JS bundle < 100KB (gzip), Edge Runtime 兼容
**Scale/Scope**: 单用户本地部署，3 providers × 8 models

---

## Constitution Check

| 原则 | 检查项 | 结果 | 说明 |
|------|--------|------|------|
| Spec-Kit 业务法衣 | 是否有完整 spec | ✅ Pass | spec.md 已存在且通过 checklist |
| StyleSeed 视觉法衣 | 颜色走 tokens | ✅ Pass | 所有颜色使用 @theme tokens |
| StyleSeed 视觉法衣 | 间距 4px 阶梯 | ✅ Pass | shadcn/ui 默认遵循 |
| StyleSeed 视觉法衣 | 交互 5 态 | ✅ Pass | shadcn 组件已覆盖 |
| StyleSeed 视觉法衣 | 图标用 lucide-react | ✅ Pass | 项目统一使用 |
| Figma Variables 法衣 | token 语义化命名 | ✅ Pass | 已存在 --color-success/warning/destructive |

---

## Project Structure

### Documentation (this feature)

```text
specs/003-settings/
├── spec.md              # Feature specification
├── plan.md              # This file
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Task breakdown (Phase 2)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── settings/
│   │   └── page.tsx              # Settings 页 (Server Component)
│   └── playground/
│       └── page.tsx              # Playground 页（已存在，需集成 TokenEstimator）
├── components/
│   ├── settings/
│   │   ├── model-selector-radio.tsx    # 模型选择 Radio（已产出）
│   │   ├── api-key-manager.tsx         # API Key 管理（脱敏展示/编辑/删除）
│   │   └── threshold-input.tsx         # 阈值输入框 ($0.01-$10)
│   └── playground/
│       ├── token-estimate.tsx          # Token 预估组件（已产出）
│       └── token-estimator.tsx         # 集成 debounce + 阈值警告
├── lib/
│   └── tokens/
│       └── estimate.ts               # js-tiktoken 封装 + cost 计算（已产出）
├── shared/
│   └── config/
│       └── model-pricing.ts          # 模型定价表（已产出）
└── env.ts                             # Zod env 校验（已产出）
```

---

## Data Flow

```
Playground 输入框
    ↓ (onChange)
useDebounce(300ms)
    ↓
countTokens(prompt)          // js-tiktoken
    ↓
estimateCost(modelId, ...)   // 查 model-pricing.ts
    ↓
着色 (绿/黄/红)
    ↓
对比阈值 → 超限警告
```

---

## Key Decisions

| 决策 | 选择 | 原因 |
|------|------|------|
| Token 计数库 | js-tiktoken | Edge Runtime 兼容，WASM-free 纯 JS |
| 预估算法 | input × 2 = output | 输出长度不可预知，按输入 2 倍是行业惯例 |
| Key 存储 | .env.local (服务端) + localStorage (客户端偏好) | 安全要求 Key 永不暴露；模型偏好存 localStorage |
| 阈值持久化 | localStorage | 单用户场景，无需后端存储 |
| 颜色系统 | @theme tokens (success/warning/destructive) | StyleSeed 红线要求 |
| 金额格式 | Intl.NumberFormat('USD', 4位小数) | 用户明确要求 |

---

## Complexity Tracking

无超限。所有复杂度均在 spec 约束范围内。
