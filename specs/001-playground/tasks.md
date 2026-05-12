# Tasks: Playground 页

**Input**: Design documents from `specs/001-playground/`
**Prerequisites**: plan.md ✅, spec.md ✅, shared/schemas/playground.ts ✅, app/api/playground/stream/route.ts ✅

**Tests**: Not requested for v1 prototype.

**Organization**: Tasks grouped by user story for independent implementation and testing. P1 stories (US1+US2) together form MVP.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install missing npm dependencies. Schema and API Route already exist.

- [x] T001 Install npm dependencies: `zod`, `@upstash/ratelimit`, `@upstash/redis`, `gpt-tokenizer`, `marked` (手动执行 `npm install zod @upstash/ratelimit @upstash/redis gpt-tokenizer marked`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared UI infrastructure needed before any component can render.

**⚠️ CRITICAL**: No component task can begin until T002 and T003 are complete.

- [x] T002 [P] Add skeleton pulse `@keyframes` animation to `src/app/globals.css` (`.animate-skeleton-pulse` utility class: 1.5s ease-in-out infinite, bg-muted → bg-elevated → bg-muted)
- [x] T003 [P] Create `src/components/playground/` directory (if not exists)
- [x] T004 Add "Playground" nav link to Header in `src/app/layout.tsx` (insert `<Link href="/playground">` in existing nav, use `lucide-react` `Play` icon)

**Checkpoint**: Foundation ready — components can now be built and rendered.

---

## Phase 3: User Story 1 — 模型选择与 Prompt 输入 (Priority: P1) 🎯 MVP

**Goal**: 用户可以选择模型、输入 prompt、看到 token 估算、Cmd+Enter 发送、流中 disabled。

**Independent Test**: 打开 /playground → 选择 Claude 4.7 → 输入 "Say hello" → 看到 token 计数 → Cmd+Enter → 确认网络请求发出（DevTools Network 可见 POST /api/playground/stream）。

### Implementation for User Story 1

- [x] T005 [P] [US1] Create `src/components/playground/model-selector.tsx` — shadcn/ui Select with 5 options (3 enabled: GPT-5.3 / Claude 4.7 / DeepSeek V3.2; 2 disabled with "即将上线" badge: Gemini / Qwen), default "claude-4.7", disabled prop when `isLoading`, onChange → clear callback per spec盲点4-B
- [x] T006 [P] [US1] Create `src/components/playground/prompt-input.tsx` — shadcn/ui Textarea multiline + Cmd+Enter handler + token counter display using `gpt-tokenizer` (cl100k_base encoder), 80%→yellow, 100%→red + send disabled; includes "发送" (disabled when empty/loading) and "清空" buttons
- [x] T007 [US1] Create `src/app/playground/page.tsx` shell — `"use client"` wrapper, useState for modelId/prompt, combine ModelSelector + PromptInput, handleSubmit/handleClear callbacks, Cmd+Enter keyboard event, model change → clear per US1-AC5 (depends on T005, T006)

**Checkpoint**: 页面可交互 — 选择模型、输入 prompt、点击发送触发 API 调用（响应区暂时空白）。

---

## Phase 4: User Story 2 — 流式结构化卡片渲染 (Priority: P1) 🎯 MVP

**Goal**: AI 响应以 3 张独立卡片流式渲染 — 思考过程 timeline 卡、工具调用表格卡、最终答案 markdown 卡，每张独立骨架屏，部分字段未到齐不阻塞。

**Independent Test**: 发送 prompt → 确认先出现 ThinkingCard 骨架屏 → 逐步填充 → ToolCallCard（若有）→ AnswerCard 逐步增量 → 全部完成后骨架屏消失。

### Implementation for User Story 2

- [x] T008 [P] [US2] Create `src/components/playground/thinking-card.tsx` — timeline 样式卡片，接收 `ThinkingStep[]` + `cardState`，每条渲染: timestamp 靠左 + content 纯文本（非 markdown），cardState="missing"时不渲染，isLoading + 空数组时显示 3 行骨架屏，complete 时骨架屏消失
- [x] T009 [P] [US2] Create `src/components/playground/tool-call-card.tsx` — shadcn/ui Table 卡片，接收 `ToolCall[]` + `cardState`，列: 工具名 / 参数（JSON.stringify 缩略）/ 结果 / 状态标签，result 为 null 时结果列显示骨架屏闪烁脉冲，status="error"时结果列红色
- [x] T010 [P] [US2] Create `src/components/playground/answer-card.tsx` — markdown 渲染卡片，接收 `answer: string` + `cardState`，使用 `marked` 库渲染（仅处理标题/列表/代码块/粗斜体/链接），无内容+isLoading 时显示 5 行骨架屏，内容增量追加不闪烁
- [x] T011 [US2] Create `src/components/playground/response-area.tsx` — 响应区容器，接收 `DeepPartial<AgentRunRecord>` + `isLoading` + `error`，根据 cardStates 决定渲染哪些卡片：thinking≠missing→ThinkingCard, toolCalls≠missing→ToolCallCard, answer存在→AnswerCard，底部预留"复制JSON"和"保存到RunHistory"按钮位置（Phase 5/8 填充），流完成(status=complete)后显示操作按钮区（depends on T008, T009, T010）
- [x] T012 [US2] Wire `useObject` hook into `src/app/playground/page.tsx` — import `useObject` from `@ai-sdk/react`, pass `agentRunRecordSchema` 前后端共用，配置 `onFinish` / `onError` 回调，绑定 `AbortController` 到 `fetch` 实现真中断，整合 ResponseArea 替代 placeholder（depends on T007, T011）

**Checkpoint**: MVP 可用 — 用户发送 prompt，看到三张卡片流式渲染，完成后显示操作按钮区。

---

## Phase 5: User Story 3 — 复制原始 JSON (Priority: P2)

**Goal**: 用户可复制完整结构化 JSON 数据，流中也能复制已接收的部分。

**Independent Test**: 发送 prompt → 等待响应完成 → 点击"复制原始 JSON"→ 粘贴到编辑器验证结构完整。

### Implementation for User Story 3

- [x] T013 [US3] Add CopyJsonButton to `src/components/playground/response-area.tsx` — 按钮图标 `Copy` (lucide-react)，点击将 `rawObject` 序列化为 `JSON.stringify(object, null, 2)` 写入 `navigator.clipboard.writeText()`，成功后 sonner toast "已复制"，流中也能复制当前 partial 数据

---

## Phase 6: User Story 4 — 错误展示 (Priority: P2)

**Goal**: 4 类错误分别展示不同 UI — auth 红色、rate_limit 橙色+倒计时、server 红色+重试、network 黄色+保留部分卡片。

**Independent Test**: 用无效 API key 发送 → 确认红色"API Key 无效"卡片出现。触发限流 → 确认橙色卡片+倒计时。

### Implementation for User Story 4

- [x] T014 [P] [US4] Create `src/components/playground/error-card.tsx` — 接收 `PlaygroundError` 对象，按 type 渲染 4 种 UI：① auth → 红色 Card + AlertTriangle 图标 + "API Key 无效" 标题 + 提示文本；② rate_limit → 橙色 Card + Clock 图标 + "速率限制" 标题 + 倒计时按钮（setInterval 递减 retryAfter）；③ server → 红色 Card + Server icon + "服务异常" 标题 + 重试按钮；④ network → 黄色 Card + WifiOff 图标 + "连接中断" 标题 + 保留已渲染卡片的黄色横幅样式。复用 globals.css 的 `--color-status-*` token
- [x] T015 [US4] Integrate ErrorCard into `src/components/playground/response-area.tsx` — 当 `error` prop 非空且 `!isLoading` 时渲染 ErrorCard（depends on T011, T014）

---

## Phase 7: User Story 5 — 暗色模式支持 (Priority: P3)

**Goal**: 页面跟随系统 `prefers-color-scheme` 自动切换 light/dark 主题。

**Independent Test**: 切换系统外观 → 确认 Playground 所有 UI 在两种模式下可读。

### Implementation for User Story 5

- [x] T016 [US5] Audit all playground components for dark mode — 验证所有组件使用 `next-themes` + `@theme` 语义 token（`bg-base` / `fg-default` / `border` 等），骨架屏在 dark 模式下可辨识，错误卡片红/橙/黄色在两种背景下对比度 ≥ 4.5:1。如发现硬编码颜色，替换为 token

---

## Phase 8: Polish & Save-to-RunHistory Placeholder

**Purpose**: 集成收尾 + "保存到 RunHistory"按钮占位。

- [x] T017 [P] Add "保存到 RunHistory" placeholder button to ResponseArea — 按钮图标 `Save` (lucide-react)，点击后 sonner toast "RunHistory 尚未接入"，disabled 样式但可点击（占位未来 API）
- [x] T018 End-to-end validation: `npm run dev` → 浏览器访问 /playground → 验证 US1-US5 全部 15 条 Acceptance Scenarios 通过，DevTools 无红色报错（需先完成 T001 npm install + 配置 API keys）
- [x] T019 [P] Code cleanup: 移除 `console.log`（保留 `console.error`），确认所有 import 使用 `@/` 绝对路径，确认无硬编码 hex 色值

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) ──── 无前置 ──→ 可立即开始
Phase 2 (Foundational) ──────→ 依赖 Phase 1
Phase 3 (US1: 输入) ─────────→ 依赖 Phase 2
Phase 4 (US2: 卡片) ─────────→ 依赖 Phase 3 (T007) + Phase 2
Phase 5 (US3: 复制JSON) ────→ 依赖 Phase 4 (T011 ResponseArea)
Phase 6 (US4: 错误展示) ────→ 依赖 Phase 4 (T011 ResponseArea)
Phase 7 (US5: 暗色模式) ────→ 依赖 Phase 4 (所有卡片已存在)
Phase 8 (Polish) ────────────→ 依赖 Phase 3-7
```

### Task Dependency Graph

```
T001 ──→ T002, T003, T004
                 │
     ┌───────────┼───────────┐
     ▼           ▼           ▼
   T005        T006         ───
     │           │
     └─────┬─────┘
           ▼
          T007 ───────────────┐
           │                  │
     ┌─────┼─────┐            │
     ▼     ▼     ▼            │
   T008   T009   T010         │
     │     │     │            │
     └─────┼─────┘            │
           ▼                  │
          T011 ◄──────────────┘
           │
     ┌─────┼──────────┐
     ▼     ▼          ▼
   T012  T013(US3)  T014(US4)──T015(US4)
     │                │
     ▼                ▼
   T016(US5)         ...
     │
     ▼
   T017, T018, T019
```

### Parallel Opportunities

```
Phase 2: T002 ‖ T003 (different files)
Phase 3: T005 ‖ T006 (different components)
Phase 4: T008 ‖ T009 ‖ T010 (three cards, zero overlap)
Phase 5 ‖ Phase 6: T013 + T014 can run in parallel (CopyJsonButton vs ErrorCard, different files)
Phase 8: T017 ‖ T019 (different concerns)
```

---

## Parallel Example: Phase 4 (US2 — Cards)

```bash
# Launch all 3 card components in parallel:
Task: T008 "Create ThinkingCard in src/components/playground/thinking-card.tsx"
Task: T009 "Create ToolCallCard in src/components/playground/tool-call-card.tsx"
Task: T010 "Create AnswerCard in src/components/playground/answer-card.tsx"

# Then sequentially:
Task: T011 "Create ResponseArea (depends on T008, T009, T010)"
Task: T012 "Wire useObject into page.tsx (depends on T007, T011)"
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Phase 1: `npm install` missing deps (~2 min)
2. Phase 2: Skeleton CSS + nav link (~10 min)
3. Phase 3: ModelSelector + PromptInput + page shell (~35 min)
4. Phase 4: 3 cards + ResponseArea + useObject wire-up (~65 min)
5. **STOP and VALIDATE**: Test US1 and US2 independently — can send prompt and see cards stream
6. Deploy/demo if ready

### Incremental Delivery

| 交付 | 覆盖 Phase | 累计任务 | 功能 |
|------|-----------|---------|------|
| **MVP** | 1-4 | T001–T012 | 选择模型 + 输入 prompt + 流式卡片 |
| **+Debug** | 5-6 | T013–T015 | 复制 JSON + 错误分类展示 |
| **+Polish** | 7-8 | T016–T019 | 暗色模式 + 保存占位 + e2e |

### Single Developer Estimated Time

| Phase | Tasks | Estimated |
|-------|-------|-----------|
| Setup | T001 | 2 min |
| Foundational | T002–T004 | 10 min |
| US1 | T005–T007 | 35 min |
| US2 | T008–T012 | 65 min |
| US3 | T013 | 10 min |
| US4 | T014–T015 | 25 min |
| US5 | T016 | 10 min |
| Polish | T017–T019 | 15 min |
| **Total** | 19 tasks | **~172 min (≈3h)** |

---

## Notes

- [P] tasks = different files, can run in parallel
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- `src/shared/schemas/playground.ts` and `src/app/api/playground/stream/route.ts` are already complete — do NOT recreate
- `src/app/globals.css` `@theme` tokens already exist — only add `@keyframes` animation, don't touch existing tokens
- Use `gpt-tokenizer` not `tiktoken` (lighter, pure JS, no WASM needed)
- Use `marked` not `react-markdown` (lighter bundle, simpler API for incremental streaming)
- All icons MUST use `lucide-react` (第二法衣要求)
- All colors MUST use `@theme` semantic tokens (第二法衣要求)
