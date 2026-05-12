# Implementation Plan: Playground 页

**Branch**: `001-playground` | **Date**: 2026-05-11 | **Spec**: `specs/001-playground/spec.md`
**Input**: Feature specification from `/specs/001-playground/spec.md` (含 clarify 后 8 盲点补充)

## Summary

Playground 页是 AgentHub 的 AI 模型交互沙箱：用户输入 prompt → 选择模型 → 流式渲染结构化 UI 卡片（思考过程 timeline 卡 + 工具调用表格卡 + 最终答案 markdown 卡）。核心技术路径：Zod schema 前后端共用 → Edge Runtime API Route → Vercel AI SDK `streamObject` → React `useObject` hook → 独立卡片骨架屏渐进渲染。

## Technical Context

**Language/Version**: TypeScript 5 + React 19.2 + Next.js 16.2
**Primary Dependencies**: Vercel AI SDK v6 (`ai` + `@ai-sdk/openai` + `@ai-sdk/anthropic` + `@ai-sdk/react`)、Zod、shadcn/ui、lucide-react、sonner、next-themes、@upstash/ratelimit、gpt-tokenizer
**Storage**: N/A（Playground 自身不持久化; "保存到 RunHistory"按钮为未来 API 预留接口）
**Testing**: 暂不写测试 (v1 原型阶段)
**Target Platform**: Web (768px+ 响应式, 1280px+ 核心体验)
**Project Type**: Next.js 15+ App Router 单仓库 full-stack
**Performance Goals**: 首 token < 2s (Edge Runtime 冷启动 + AI SDK 流建立)
**Constraints**: 仅 Edge Runtime API Route; 无 fetch + SSE 手动解析; 流式路径 100% 走 streamObject
**Scale/Scope**: 单页面 5 个用户故事, 1 个 API Route, 5 个新组件, ~800 行增量代码

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 法衣 | 规则 | 本 Plan 合规状态 |
|------|------|-----------------|
| 第一法衣 — Spec-Kit 业务 | spec → plan → tasks → implement | ✅ 当前 step: plan（spec 已完成 + clarify） |
| 第一法衣 | 实现禁止越权 | ✅ 仅动 Playground 相关文件，不改现有页面 |
| 第二法衣 — StyleSeed 视觉 | 颜色禁用 hardcoded hex | ✅ 全部走 `@theme` token（`--color-*`），暗色模式跟随 `next-themes` |
| 第二法衣 | 间距走 4px 阶梯 | ✅ 使用 Tailwind spacing scale（`p-4`、`gap-6`、卡片间距 `gap-6` = 24px） |
| 第二法衣 | 交互 5 态 | ✅ 发送按钮覆盖 default/hover/active/focus-visible/disabled |
| 第二法衣 | 图标用 lucide-react | ✅ Send、Trash2、Copy、Save、RotateCw 等全部来自 lucide-react |
| 第三法衣 — Figma Variables | 语义化命名 | ✅ 使用现有 `--color-status-success/warning/error` token，新增 token 遵循 `--color-*` 命名空间 |
| 第三法衣 | Figma ↔ Tailwind 一一对应 | ✅ 不新增裸色值，所有状态色引用 globals.css 已有 token |

## Project Structure

### Documentation (this feature)

```text
specs/001-playground/
├── spec.md              # Feature spec (已完成)
├── plan.md              # This file
└── tasks.md             # Phase 2: /speckit.tasks 生成
```

### Source Code (repository root — 新增/修改文件清单)

```text
src/
├── shared/                              # 🆕 前后端共用层（当前不存在）
│   └── schemas/
│       └── playground-run.ts            # 🆕 Zod schema: AgentRunRecord / ThinkingStep / ToolCall / PlaygroundRequest
├── app/
│   ├── api/
│   │   └── playground/
│   │       └── stream/
│   │           └── route.ts             # 🆕 POST: Edge Runtime streamObject API Route
│   ├── playground/
│   │   └── page.tsx                     # 🆕 Playground 页面入口（"use client"）
│   ├── layout.tsx                       # ✏️ 修改: 在 nav 中增加 Playground 链接
│   └── globals.css                      # ✏️ 修改: 追加骨架屏闪烁动画 @keyframes
├── components/
│   ├── playground/
│   │   ├── model-selector.tsx           # 🆕 模型下拉选择器（5 项，2 项 disabled）
│   │   ├── prompt-input.tsx             # 🆕 多行输入框 + token 计数器 + Cmd+Enter
│   │   ├── response-area.tsx            # 🆕 响应区容器：管理 cardStates + error 展示
│   │   ├── thinking-card.tsx            # 🆕 思考过程 timeline 卡片（含骨架屏态）
│   │   ├── tool-call-card.tsx           # 🆕 工具调用表格卡片（含参数已就绪/结果待返骨架屏）
│   │   ├── answer-card.tsx              # 🆕 最终答案 markdown 增量渲染卡片
│   │   └── error-card.tsx               # 🆕 分类型错误卡片（auth/rate-limit/server/network）
│   └── ui/                              # 复用已有 shadcn/ui 组件
│       ├── select.tsx                   # 复用: 模型选择器下拉
│       ├── textarea.tsx                 # 复用: 多行输入框
│       ├── skeleton.tsx                 # 复用: 骨架屏基础
│       ├── table.tsx                    # 复用: 工具调用表格
│       ├── button.tsx                   # 复用: 发送/清空/复制/保存按钮
│       └── card.tsx                     # 复用: 卡片容器
├── lib/
│   ├── utils.ts                         # 复用: cn() 工具函数
│   └── mock-data.ts                     # 复用: 已有 seededRandom（不直接用于 Playground）
└── providers/
    └── ...                              # 复用: next-themes ThemeProvider 暗色模式
```

**Structure Decision**: 采用 Next.js App Router 单仓库结构。新增 `src/shared/schemas/` 作为前后端共用 schema 目录（符合 FR-009）。新增 `src/components/playground/` 集中管理 Playground 专属组件。新增 `src/app/api/playground/stream/` 为唯一 API Route。修改 `layout.tsx` 增加导航入口，修改 `globals.css` 增加骨架屏动画。

---

## 1. 文件结构（逐个职责）

| 文件 | 职责 |
|------|------|
| `src/shared/schemas/playground-run.ts` | Zod schema 定义：PlaygroundRequest（请求体）、AgentRunRecord（顶层响应）、ThinkingStep、ToolCall。前后端 import 同一份 schema，保证类型一致 |
| `src/app/api/playground/stream/route.ts` | Edge Runtime POST handler：校验请求体 → Upstash rate limit 检查 → 按 modelId 路由到 OpenAI/Anthropic SDK → 调用 `streamObject` → 返回 streaming Response |
| `src/app/playground/page.tsx` | Playground 页面入口，`"use client"`。组合 ModelSelector + PromptInput + ResponseArea，管理 PlaygroundState 状态机 |
| `src/components/playground/model-selector.tsx` | 模型下拉选择器：渲染 5 个模型项（3 可选中 + 2 disabled），流式进行时 disabled，切换后触发清空回调。使用 shadcn/ui Select |
| `src/components/playground/prompt-input.tsx` | 多行输入框 + token 计数器：Cmd+Enter 提交，gpt-tokenizer 实时估算 token 数，超 80% 黄/100% 红 + 发送 disabled。使用 shadcn/ui Textarea |
| `src/components/playground/response-area.tsx` | 响应区状态容器：接收 `useObject` 返回的 `{ object, isLoading, error }`，根据 cardStates 决定渲染哪些卡片。流结束且无错误时显示"保存到 RunHistory"和"复制原始 JSON"按钮 |
| `src/components/playground/thinking-card.tsx` | 思考过程 timeline 卡片：骨架屏态（3 行灰色闪烁占位）→ 流式逐条填充。无 thinking 能力的模型不渲染此卡片 |
| `src/components/playground/tool-call-card.tsx` | 工具调用表格卡片：参数列先到 → 结果列骨架屏闪烁 → 结果到齐后替换。使用 shadcn/ui Table |
| `src/components/playground/answer-card.tsx` | 最终答案卡片：markdown 文本增量渲染（用 react-markdown 或 dangerouslySetInnerHTML + markdown-it 轻量方案） |
| `src/components/playground/error-card.tsx` | 错误卡片：按 error.type 渲染不同 UI——auth（红色+key 提示）、rate_limit（橙色+倒计时）、server/network（红色+重试按钮）。使用 shadcn/ui Card + Alert |
| `src/app/layout.tsx` | 修改：在现有 Header 导航栏中增加"Playground"链接入口 |
| `src/app/globals.css` | 修改：追加骨架屏闪烁 `@keyframes skeleton-pulse` 动画、卡片 border/radius 相关的 `@theme` token（如需新增） |

**需新增的 npm 依赖**：

| 包 | 用途 | 现有状态 |
|----|------|---------|
| `zod` | Schema 定义（前后端共用） | ❌ 需安装 |
| `@upstash/ratelimit` | Edge Runtime 兼容 rate limiter | ❌ 需安装 |
| `gpt-tokenizer` | 前端 token 估算 | ❌ 需安装 |
| `react-markdown` 或 `marked` | 最终答案 markdown 渲染 | ❌ 需安装（选最轻方案） |

---

## 2. 数据流

### 完整链路

```
[用户输入 prompt + 选模型]
        │
        ▼
┌─────────────────────────────┐
│ PromptInput 状态更新          │  UI 层
│  - prompt: string            │  - useState 管理输入文本
│  - tokenCount: number        │  - gpt-tokenizer 实时估算
│  - 超 100% → 发送 disabled    │  - Cmd+Enter 或点击"发送"
└─────────────────────────────┘
        │ 点击"发送"
        ▼
┌─────────────────────────────┐
│ PlaygroundPage 组装请求       │  UI 层
│  - POST /api/playground/stream │  - fetch() 或 useObject hook
│  - body: {                    │  - 使用 Vercel AI SDK @ai-sdk/react
│      modelId: string          │    的 useObject hook
│      prompt: string           │  - onFinish: 标记完成
│    }                          │  - onError: 分类型处理错误
└─────────────────────────────┘
        │ HTTP POST (streaming)
        ▼
┌─────────────────────────────┐
│ API Route 层                  │  Edge Runtime
│  route.ts                    │
│  1. 校验请求体 (Zod parse)     │  Zod: PlaygroundRequest
│  2. Upstash rate limit 检查   │  @upstash/ratelimit
│     - 超限 → 429 + Retry-After│  RatelimitResponse
│  3. modelId → provider 路由  │
│     "gpt-5.3"      → openai()│  @ai-sdk/openai
│     "claude-4.7"   → anthropic()│ @ai-sdk/anthropic
│     "deepseek-v3.2"→ openai() + baseURL│ @ai-sdk/openai
│  4. 构造 system prompt       │  要求 AI 返回结构化 JSON
│     (强制遵循 Zod schema)     │  + 工具定义 (tools)
│  5. streamObject({           │  AI SDK v6 streamObject
│      model,                  │  - schema: playgroundRunSchema
│      schema,                 │  - onFinish: 归一化 thinking
│      messages,               │  - onError: 类型化错误
│      tools                   │
│     })                       │
└─────────────────────────────┘
        │ ReadableStream<RunRecordChunk>
        ▼
┌─────────────────────────────┐
│ useObject 流式消费            │  UI 层
│  const { object, error }     │  @ai-sdk/react useObject
│   = useObject({              │
│      api: "/api/playground/stream",│
│      schema: playgroundRunSchema,  │  ← 同一个 Zod schema!
│      body: { modelId, prompt }     │
│     })                       │
│                              │
│  object:                     │  streamObject 返回的 JSON 对象
│  - thinking: ThinkingStep[]  │  ── 流式中逐步填充 ──→
│  - toolCalls: ToolCall[]     │     每收到一个 chunk
│  - answer: string            │     React 自动 re-render
│  - status: "running"|"complete"|...│
└─────────────────────────────┘
        │ 每个 chunk 触发 re-render
        ▼
┌─────────────────────────────┐
│ ResponseArea 分流渲染         │  UI 层
│                              │
│  if object.thinking.length > 0 → ThinkingCard (timeline)
│     - 每条一步渲染            │     - 独立骨架屏
│     - timestamp + content    │
│                              │
│  if object.toolCalls.length > 0 → ToolCallCard (table)
│     - name + parameters 先到  │     - 参数列已填充
│     - result 后到 → 替换骨架   │     - 结果列骨架屏闪烁
│                              │
│  if object.answer → AnswerCard (markdown)
│     - 增量内容逐步拼接         │     - 不闪屏，平滑追加
│                              │
│  if object.status === "complete" → 显示"复制 JSON" + "保存"按钮
│                              │
│  if error → ErrorCard        │
│     - error.type 决定 UI      │     - auth/rate-limit/server/network
└─────────────────────────────┘
```

### 关键技术点标注

| 环节 | 技术 |
|------|------|
| 请求体校验（API 侧） | `ZodError` → 400 JSON 响应 |
| Rate limit | `@upstash/ratelimit` + `Ratelimit.slidingWindow(20, "60s")` |
| Streaming | `streamObject()` from `ai` package |
| 前端消费流 | `useObject()` from `@ai-sdk/react` |
| Schema 共用 | `src/shared/schemas/playground-run.ts` 被 API Route 和 Page 两端 import |
| Thinking 归一化 | API Route 的 `onFinish` 回调：Anthropic redacted_thinking 块拼接为纯文本 |
| 骨架屏 | CSS `@keyframes skeleton-pulse` + shadcn/ui Skeleton 组件 |
| 暗色模式 | `next-themes` ThemeProvider（项目已安装），卡片使用 `bg-base-subtle` 等语义 token |

---

## 3. Schema 设计（结构描述，代码由 /schema-design 生成）

### PlaygroundRequest（请求体）

```
PlaygroundRequest {
  modelId:        enum("gpt-5.3" | "claude-4.7" | "deepseek-v3.2")  // 3 个可用模型
  prompt:         string                                                // min: 1, max: 10000
}
```

### AgentRunRecord（顶层响应 — streamObject 的 schema）

```
AgentRunRecord {
  thinking:       ThinkingStep[]     // optional — 流前段可能为空数组
  toolCalls:      ToolCall[]         // optional — 无工具调用时为空
  answer:         string             // optional — 流前段为 ""，逐步 append
  modelId:        string             // 回显请求的 modelId
  status:         enum("running" | "complete" | "partial" | "error")
  finishedAt:     string | null      // ISO datetime, 流结束后才有值
}
```

### ThinkingStep（嵌套）

```
ThinkingStep {
  id:             string             // cuid 或 uuid
  content:        string             // 归一化纯文本 (API Route 层已处理)
  timestamp:      string             // ISO datetime
}
```

### ToolCall（嵌套）

```
ToolCall {
  id:             string             // cuid 或 uuid
  name:           string             // 工具名 (e.g. "read_file", "search_code")
  parameters:     object             // JSON object, 不限深度
  result:         string | null      // null 表示工具尚未返回结果（流式中）
  status:         enum("pending" | "running" | "complete" | "error")
}
```

### 字段 Optional 策略（流式关键设计）

| 字段 | Optional? | 原因 |
|------|-----------|------|
| `thinking` | 是（可空数组） | 非 Claude 模型可能无 thinking |
| `thinking[].content` | 否（有 thinking 则必有内容） | — |
| `toolCalls` | 是（可空数组） | 无工具调用的 prompt 不触发 |
| `toolCalls[].result` | 是（null） | 流式中工具结果尚未返回 |
| `answer` | 是（空字符串） | 流前段 thinking/tool 阶段 answer 尚未生成 |
| `status` | 否 | 始终有值（running 开始，complete/error 结束） |
| `finishedAt` | 是（null） | 仅 status 为 complete/error 时填充 |

---

## 4. API 边界

### POST /api/playground/stream

| 属性 | 值 |
|------|-----|
| **Method** | POST |
| **Runtime** | Edge (`export const runtime = 'edge'`) |
| **Content-Type** | `application/json` → `text/event-stream` (streaming) |
| **请求体** | `{ modelId: "claude-4.7", prompt: "..." }` |
| **请求体校验** | Zod `PlaygroundRequest` schema parse → 400 if invalid |
| **Rate Limit** | Upstash sliding window: 每 IP 每 60s 最多 20 次 → 429 + `Retry-After` |

### 响应结构

**成功流**:
```
HTTP 200
Content-Type: text/event-stream (由 streamObject 自动设置)

// SSE events 由 Vercel AI SDK 内部管理
// 每个 event 携带 AgentRunRecord 的部分更新
// 前端 useObject 自动解析并合并到 object 状态
```

**错误码**:

| HTTP Status | 场景 | 响应体 |
|-------------|------|--------|
| 400 | 请求体校验失败（ZodError） | `{ error: "invalid_request", details: [...fieldErrors] }` |
| 401 | AI provider 返回认证失败 | `{ error: "auth_error", provider: "openai|anthropic" }` |
| 429 | Upstash rate limit 触发 | `{ error: "rate_limited", retryAfter: 30 }` |
| 429 | AI provider 自身限流 | `{ error: "provider_rate_limited", provider: "...", retryAfter: 15 }` |
| 500 | 未知错误 / SDK 异常 | `{ error: "internal_error", message: "..." }` |

**注意**: `streamObject` 内部错误（stream 中途断）通过 `onError` 回调处理，UI 用 ErrorCard 展示，HTTP status 已在流建立时为 200。

---

## 5. 技术决策

### 决策 1: 为什么选 `streamObject` 不选 `streamText`

- `streamObject` 返回结构化 JSON（Zod schema 约束），AI 输出直接映射到 `AgentRunRecord` 的 `thinking`/`toolCalls`/`answer` 字段
- `streamText` 返回自由文本，需要前端自己解析 JSON——违反 FR-008 "禁止 fetch + SSE 手动解析"
- `streamObject` 的增量解析由 AI SDK 内部处理：每个 chunk 到达时，部分字段已就绪即可渲染，未就绪字段为 `undefined`，天然支持独立卡片独立出现
- **但有一个潜在问题**：`streamObject` 针对 structured output，某些模型（DeepSeek）的 JSON mode 兼容性需要验证。如果 DeepSeek 的 JSON mode 不稳定，fallback 方案是在 system prompt 中强调 JSON 格式，走 OpenAI-compatible response_format

### 决策 2: 为什么用 Edge Runtime

- Playground 是 AI 流式响应，请求生命周期可能长达 30-60s，Node.js Runtime 的 Serverless Function 有 10s/60s 超时限制（取决于平台），Edge Runtime 支持更长的 streaming 连接
- 全球部署场景下，Edge Runtime 离用户更近，减少首 token 延迟（帮助达成 SC-001 <2s）
- Vercel AI SDK 原生支持 Edge Runtime，`streamObject` 返回 `ReadableStream`
- **代价**: Edge Runtime 无 Node.js `fs`/`net` 等模块，但 Playground 不需要这些

### 决策 3: 为什么 schema 放 `src/shared/schemas/`

- FR-009 明确要求"前后端共用"
- `src/shared/schemas/` 是 Next.js App Router 项目的常见模式，和 `src/app/`、`src/components/` 并行
- 放在 `src/` 下（而不是项目根目录的 `/shared/`）确保 TypeScript 的路径解析一致（`@/shared/schemas/playground-run`）
- 与现有项目结构对齐：`src/lib/`、`src/components/` 都在 `src/` 下

### 决策 4: 为什么用 `useObject` hook 不用 `useSWR`

- `useObject` 是 Vercel AI SDK `@ai-sdk/react` 提供的专用 hook，专为 `streamObject` 设计——内部处理 SSE stream 解析、增量 JSON 合并、loading/error 状态
- `useSWR` 是通用数据获取库，不支持流式 SSE——需要手动 fetch + ReadableStream 解析 = 违反 FR-008
- `useObject` 的 API 签名和 `useChat` 同源，团队在 AgentHub 其他页面可以统一用 AI SDK hooks
- `useObject` 自带 schema 校验（传入同一个 Zod schema），流式数据每到一个 chunk 就校验一次——如果 AI 返回格式不对，前端能立刻知道

### 决策 5: 为什么不存历史（Playground 自身）

- Spec 明确 Out of Scope——"不做历史对话功能，由 RunHistory 负责"
- "保存到 RunHistory"按钮提供桥接：响应完成后用户主动触发保存，发送 AgentRunRecord 到 RunHistory 的待建 API
- 之所以不完全去掉持久化：防止用户刷新丢数据（盲点 5 的核心关注），但 spec 决策是"交给 RunHistory"而非在本 spec 内做
- 实现上：Playground 页面不调用任何 storage API（localStorage/sessionStorage/DB），纯粹的 runtime state

---

## 6. 风险预估

### 风险 1: DeepSeek V3.2 的 structured output 兼容性

**问题**: `streamObject` 依赖 AI provider 的 JSON mode / structured output 能力。OpenAI 和 Anthropic 都有原生支持，但 DeepSeek 的 OpenAI-compatible API 可能不完全支持 `response_format: { type: "json_object" }`，或 JSON schema 约束不够强，导致返回非 JSON 格式的文本。

**应对**:
- 在 system prompt 中显式写"必须返回以下 JSON schema 格式"作为 fallback
- 如果 DeepSeek 在测试中不稳定，降级方案：v1 仅支持 GPT + Claude，DeepSeek 标为 "beta"
- `streamObject` 的 `onError` 回调捕获 JSON parse error 并通过 ErrorCard 展示给用户

### 风险 2: `streamObject` 部分字段的增量渲染时序

**问题**: AI SDK 的 `streamObject` 在流式过程中逐步填充 JSON 对象。如果 AI 先生成 `toolCalls` 再生成 `thinking`（或同时生成），前端 `useObject` 的 `object` 对象更新顺序可能与 spec 预期不一致（spec 假设 thinking 先出现）。此外，JSON 是整体解析的——`streamObject` 可能等到一个完整的 JSON key-value 对到达后才更新 `object`，导致卡片不是"逐字"而是"逐段"出现。

**应对**:
- 在 system prompt 中指导 AI 按照 thinking → toolCalls → answer 的顺序输出
- 如果 chunk 粒度过大（整段出现），在 UI 层不额外处理——"逐段出现"仍然满足 AC-4 的"部分字段未到齐时显示骨架屏"
- 在 AnswerCard 中，将 `answer` 字段每次更新视为追加（`useEffect` diff），避免闪烁

### 风险 3: Upstash Redis rate limiter 在 Edge Runtime 的兼容性

**问题**: `@upstash/ratelimit` 需要 Upstash Redis REST API。如果 `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` 未配置，rate limiter 初始化会抛错。

**应对**:
- 在 API Route 中 try-catch rate limiter 初始化，如果 env 未配置 → 降级为无 rate limit（打印 console.warn）
- 在 Assumptions 中已声明 Upstash 需配置，部署文档会说明
- fallback: 如果 Upstash 不可用，至少保留前端的按钮 disabled 防连点机制

### 风险 4: 骨架屏 → 真实内容切换时的布局跳动

**问题**: 骨架屏的占位尺寸如果和真实内容不一致，骨架屏消失时卡片高度突变，体验差。

**应对**:
- 骨架屏使用固定的 min-height（thinking 卡 3 行 ≈ 72px，toolCall 卡表格 1 行 ≈ 48px，answer 卡 5 行 ≈ 100px）
- 骨架屏的骨架线条数量对应最典型的内容行数，切换时用 CSS transition（`opacity 0.3s ease`）平滑过渡
- 如果卡片内容为 0（无 thinking 的模型），直接不渲染，不显示占位

### 风险 5: 多个模型 SDK 的 thinking 格式差异

**问题**: Claude 的 thinking 是结构化的 `ThinkingBlock`（含 `redacted_thinking` 和 `signature_delta`），OpenAI 的 reasoning 是纯文本。在 `streamObject` 的 schema 中，`thinking` 必须是统一的 `ThinkingStep[]` 结构。

**应对**:
- 在 `streamObject` 的 `onFinish` 回调中做归一化：Anthropic thinking blocks → 拼接 `content` 字符串
- `streamObject` 的 `onError` 同理：不同 SDK 的错误格式不同，统一转为 `{ type, message }` 结构
- 参考 FR-018：无 thinking 能力的模型返回空数组 `[]`，UI 层遇到空数组时不渲染 ThinkingCard

---

## 未解决项（待实现时确认）

- `react-markdown` vs `marked` vs `markdown-it`: 哪个 markdown 渲染库最轻？需实测 bundle size 后决定
- DeepSeek baseURL 是否用 `https://api.deepseek.com/v1`（OpenAI compatible）还是另一个 endpoint？需确认最新文档
- "保存到 RunHistory"按钮的具体 API 格式暂不定义（RunHistory 是未来 spec），当前仅渲染按钮 UI 占位，点击时 toast "RunHistory 尚未接入"
