# Feature Specification: Playground 页

**Feature Branch**: `001-playground`
**Created**: 2026-05-11
**Status**: Draft
**Input**: User description: "Playground 页 — 输入 prompt → 选择模型 → 流式渲染结构化 UI 卡片（思考过程卡 + 工具调用卡 + 最终答案卡）"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — 模型选择与 Prompt 输入 (Priority: P1)

作为一个同时使用多个 AI 模型的开发者，我希望在 Playground 页面选择一个模型并输入 prompt，以便开始一次模型调用。

**Why this priority**：这是 Playground 的入口交互，没有它任何后续流程都无法触发。P1 必须保证基本可用。

**Independent Test**：打开 Playground 页面 → 从下拉菜单选择 "Claude 4.7" → 在输入框输入 "Say hello" → 点击发送 → 确认请求已发出（网络请求可见或响应区出现加载态）。

**Acceptance Scenarios**：

1. **Given** Playground 页面已加载，**When** 用户点击模型选择器，**Then** 展示 5 个模型选项：GPT-5.3 / Claude 4.7 / DeepSeek V3.2 可选中（默认选中 Claude 4.7），Gemini 3.1 Flash / Qwen 3.5 Flash 显示为 disabled 并标注"即将上线"。
2. **Given** 输入框为空，**When** 用户点击"发送"按钮，**Then** 按钮处于 disabled 状态，不发送请求。
3. **Given** 输入框有内容，**When** 用户按 Cmd+Enter，**Then** 触发与点击"发送"相同的提交流程。
4. **Given** 响应正在流式生成中，**When** 用户点击"清空"按钮，**Then** 中断当前请求，清空输入框和响应区。
5. **Given** 流式响应已结束（不再 loading），**When** 用户切换模型选择器到另一个模型，**Then** 输入框和响应区全部清空重置，页面回到初始状态（避免用户混淆"这个响应是哪个模型生成的"）。
6. **Given** 输入框有内容，**When** 用户输入时，**Then** 实时显示估算 token 数（使用 `gpt-tokenizer` 轻量库，基于当前选中模型的 tokenizer 估算），超过模型上下文限制的 80% 时数字变黄，超过 100% 时变红 + 发送按钮 disabled。

---

### User Story 2 — 流式结构化卡片渲染 (Priority: P1)

作为一个 AI 开发者，我希望看到 AI 响应不是单一文本块，而是以结构化卡片（思考过程卡、工具调用卡、最终答案卡）流式逐步渲染，以便我能实时观察 AI 的每一步工作。

**Why this priority**：这是 Playground 的核心差异化价值——结构化流式 UI。与 P1 输入一起构成 MVP。

**Independent Test**：发送一个会触发工具调用的 prompt → 确认先出现思考过程卡（骨架屏→逐步填充）→ 然后出现工具调用卡 → 最后出现最终答案卡，每张卡片独立出现，无需等待全部数据到齐。

**Acceptance Scenarios**：

1. **Given** 用户已发送 prompt 且 AI 开始响应，**When** 思考过程数据开始到达，**Then** 思考过程卡以 timeline 样式渲染，每条思考记录独立一行，包含时间戳和内容。不同模型的 thinking 格式在 API Route 层统一归一化为纯文本 `content: string`（Anthropic 的 redacted_thinking 块拼接为连续文本，OpenAI 的 reasoning tokens 直接保留，无 thinking 的模型不显示此卡片）。
2. **Given** 工具调用数据开始到达，**When** 工具名称和参数已就绪但结果尚未返回，**Then** 工具调用卡显示骨架屏（表格式布局，参数列已有内容，结果列闪烁）。
3. **Given** 工具结果已返回，**When** 结果数据到达，**Then** 骨架屏替换为真实结果内容（表格卡，列：工具名 / 参数 / 结果）。
4. **Given** 最终答案数据开始到达，**When** 答案内容部分到齐，**Then** 最终答案卡以 markdown 渲染逐步增量显示，而非等全部内容到齐后一次性渲染。
5. **Given** 所有卡片渲染完毕，**When** 流结束，**Then** 所有卡片的骨架屏/加载态消失，显示完整内容。

---

### User Story 3 — 复制原始 JSON (Priority: P2)

作为一个调试 prompt 链的开发者，我希望能看到并复制 AI 响应的原始结构化 JSON，以便我排查 schema 输出是否符合预期。

**Why this priority**：这是开发者的调试刚需，但 Playground 的核心体验不依赖它，P2 合适。

**Independent Test**：发送一个 prompt → 等待响应完成 → 点击"复制原始 JSON"按钮 → 粘贴到编辑器 → 验证 JSON 包含完整的 thinking/toolCalls/answer 结构。

**Acceptance Scenarios**：

1. **Given** 响应已完成（所有卡片出现），**When** 用户点击"复制原始 JSON"按钮，**Then** 完整的结构化 JSON 被复制到剪贴板，并显示"已复制"提示（toast 或 tooltip）。
2. **Given** 响应还在进行中，**When** 用户点击"复制原始 JSON"按钮，**Then** 按钮仍然可点击，复制当前已接收的部分 JSON（标记为 partial）。

---

### User Story 4 — 错误展示 (Priority: P2)

作为一个开发者，当 API 调用出错时，我希望看到分类型的明确错误信息而非静默失败，以便我能快速定位问题并采取正确的恢复操作。

**Why this priority**：错误处理是工程质量的底线，但不是 MVP 的核心交互，P2 合适。

**Independent Test**：使用无效 API key 发送请求 → 确认 UI 显示"API Key 无效"红色错误卡片（而非白屏或静默无响应）；触发限流 → 确认显示橙色限流卡片和倒计时。

**Acceptance Scenarios**：

1. **Given** API 返回 401/403（鉴权失败），**When** 错误被 onError 回调捕获，**Then** 响应区显示红色错误卡片，标题为"API Key 无效"，内容提示"请检查环境变量 OPENAI_API_KEY / ANTHROPIC_API_KEY / DEEPSEEK_API_KEY"。
2. **Given** API 返回 429（速率限制），**When** provider 或 Upstash 限流触发并返回 Retry-After，**Then** 响应区显示橙色警告卡片，包含"速率限制"标题、建议等待秒数、以及倒计时自动重试按钮。
3. **Given** API 返回 5xx（服务端错误），**When** 错误被 onError 回调捕获，**Then** 响应区显示红色错误卡片，标题为"服务异常"，包含 HTTP 状态码和错误消息，以及手动"重试"按钮。
4. **Given** 网络中断导致流断开，**When** 连接异常关闭，**Then** UI 显示黄色警告横幅"连接中断"，保留已渲染的卡片内容不清空，每张卡片独立标记完成状态——已完成的卡片显示绿色圆点，未完成的卡片以灰色虚线边框标记，提供手动"重试"按钮。

---

### User Story 5 — 暗色模式支持 (Priority: P3)

作为一个长时间使用 Playground 的开发者，我希望页面支持暗色模式，以便在夜间或低光环境下舒适使用。

**Why this priority**：开发者工具的体验标配，但不阻塞 MVP，P3 合适。

**Independent Test**：切换系统配色方案（macOS 设置 → 外观 → 深色）→ 确认 Playground 页面自动切为暗色主题，所有卡片、输入框、按钮、骨架屏在暗色模式下清晰可读。

**Acceptance Scenarios**：

1. **Given** 用户系统配色方案为暗色，**When** Playground 页面加载，**Then** 所有 UI 元素以暗色主题渲染（跟随 `prefers-color-scheme: dark`），卡片背景、文字、边框、骨架屏均在暗色背景下可辨识。
2. **Given** 用户系统配色方案为亮色，**When** Playground 页面加载，**Then** 所有 UI 元素以亮色主题渲染，与暗色模式有完整的设计覆盖。

---

### Edge Cases

- 用户在流式响应过程中切换模型会怎样？→ 输入框和模型选择器在流式进行时 disabled，防止切换。
- 流式响应结束后切换模型会怎样？→ 输入框和响应区全部清空重置（盲点 4-B 决策：切换清空一切，避免混淆响应归属）。
- 输入超长 prompt（>10k 字符或超过模型上下文 100%）会怎样？→ 前端限制 prompt 最大 10k 字符 + token 估算显示。超过 80% 时 token 计数变黄，超过 100% 时变红 + 发送按钮 disabled（盲点 3-C 决策：v1 渐进式，保留字符限制 + 加 token 估算）。
- 模型返回空响应会怎样？→ 显示"模型未返回响应"空状态，而非永久 loading。
- 同时快速多次点击"发送"会怎样？→ 发送后按钮立即 disabled，流结束后恢复。
- 用户绕过前端直接 curl 调 API Route 会怎样？→ 服务端 Upstash rate limiter 每 IP 每 60s 最多 20 次请求，超限返回 429 + `Retry-After` header（盲点 2-C 决策）。
- 流中断导致部分卡片不完整会怎样？→ 每张卡片独立标记完成状态：已完成的卡片显示绿色圆点 + 完整边框，未完成的卡片灰色虚线边框，顶部黄色横幅提示"流中断"。
- 页面刷新后当前轮对话保留吗？→ 不保留。Playground 不持久化任何数据。响应完成后出现"保存到 RunHistory"按钮（调用未来 RunHistory 的 API），由 RunHistory 负责存储（盲点 5-C 决策）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 页面 MUST 提供模型选择器，v1 包含 3 个可用模型（GPT-5.3 / Claude 4.7 / DeepSeek V3.2），加上 2 个 disabled 模型（Gemini 3.1 Flash / Qwen 3.5 Flash 标注"即将上线"），默认选中 Claude 4.7。
- **FR-002**: 输入框 MUST 支持多行输入，Cmd+Enter 提交。
- **FR-003**: 响应区 MUST 以结构化卡片流式渲染：思考过程卡（timeline 样式）、工具调用卡（表格样式）、最终答案卡（markdown 样式）。
- **FR-004**: 每张卡片 MUST 独立渲染，部分字段未到齐时显示骨架屏，不阻塞其他卡片。
- **FR-005**: 系统 MUST 提供"复制原始 JSON"按钮，复制完整的结构化响应数据。
- **FR-006**: 系统 MUST 提供"清空"按钮，中断当前请求并清空输入框和响应区。
- **FR-007**: API Route MUST 使用 Edge Runtime（`export const runtime = 'edge'`）。
- **FR-008**: 流式 MUST 使用 Vercel AI SDK v5 的 `streamObject`，禁止用 `fetch` + 手动 SSE 解析。
- **FR-009**: 响应 schema MUST 用 Zod 定义在 `src/shared/schemas/` 下，前后端共用。
- **FR-010**: 错误处理 MUST 走 `onError` 回调，UI 按 3 类错误分开展示：鉴权错误（401/403 → 红色卡片 + 提示检查 env key）、速率限制（429 → 橙色卡片 + 倒计时重试）、服务端/网络错误（5xx/网络中断 → 红色卡片 + 手动重试）。禁止静默吞错。
- **FR-011**: 所有颜色和间距 MUST 使用 `@theme` token，禁止硬编码 hex 或非 4px 阶梯值。
- **FR-012**: 流式过程 MUST 有明确 loading 态（骨架屏渐变闪烁）。
- **FR-013**: 卡片间距 MUST 为 24px。
- **FR-014**: API provider MUST 支持 3 个模型对应的 2 套 SDK：OpenAI SDK（覆盖 GPT-5.3 和 DeepSeek V3.2，后者通过 baseURL 指向 DeepSeek API）、Anthropic SDK（覆盖 Claude 4.7）。
- **FR-015**: 页面最小支持 768px 宽度，核心体验在 1280px+。
- **FR-016**: 服务端 MUST 使用 Upstash Redis rate limiter (`@upstash/ratelimit`)，每 IP 每 60s 最多 20 次请求，超限返回 429 + `Retry-After` header（盲点 2-C）。
- **FR-017**: 输入框 MUST 实时显示估算 token 数（使用 `gpt-tokenizer`），基于当前选中模型的 tokenizer 估算，超过模型上下文 80% 时数字变黄，超过 100% 时变红 + 发送 disabled（盲点 3-C）。
- **FR-018**: 不同模型的 thinking 输出 MUST 在 API Route 层统一归一化为纯文本 `content: string`，Anthropic 的 `redacted_thinking` 块拼接为连续文本，OpenAI 的 reasoning tokens 直接保留，无 thinking 能力的模型返回空数组（盲点 7-B）。
- **FR-019**: 响应完成后 MUST 显示"保存到 RunHistory"按钮，接收者为 RunHistory 待建 API，Playground 自身不持久化任何数据（盲点 5-C）。
- **FR-020**: 页面 MUST 支持 light/dark 双主题，跟随系统 `prefers-color-scheme` 自动切换，所有卡片、骨架屏、错误卡片在两种模式下均可读（盲点 8-A）。

### Key Entities

- **AgentRunRecord**: 一次完整的模型调用的结构化记录。包含：`thinking`（归一化纯文本数组）、`toolCalls`（工具调用数组）、`answer`（最终答案 markdown 文本）、`modelId`（使用的模型标识）、`timestamp`（调用时间）、`status`（running / complete / partial / error）、`cardStates`（每张卡片的独立状态映射：`{ thinking: complete|partial|missing, toolCalls: complete|partial|missing, answer: complete|partial|missing }`）。
- **ThinkingStep**: 单条思考记录（已归一化）。包含：`id`、`content`（纯文本，由 API Route 从各 provider 的原始 thinking 格式归一化得出）、`timestamp`。
- **ToolCall**: 单次工具调用记录。包含：`id`、`name`（工具名）、`parameters`（参数 JSON）、`result`（返回结果，可能为 null 表示尚未返回）。
- **PlaygroundState**: 前端状态。包含：`selectedModel`、`prompt`、`tokenCount`（实时估算）、`runRecord`（当前运行记录，null 表示无活跃运行）、`error`（按类型分类：`{ type: "auth" | "rate_limit" | "server" | "network", message: string, retryAfter?: number }`）、`theme`（"light" | "dark"，跟随系统）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 首个 token 出现时间 < 2s（从点击发送到第一张卡片内容可见）。
- **SC-002**: 用户可以在 3 次点击内完成一次完整的 prompt→模型选择→发送交互（不包括打字时间）。
- **SC-003**: 页面在 1280px 宽度下，输入框和响应区均不出现横向滚动条。
- **SC-004**: 错误场景 100% 展示可读的错误信息（按 3 类分开展示），无静默失败。
- **SC-005**: `streamObject` 调用覆盖 100% 的流式路径，无 `fetch` + SSE 手动解析。
- **SC-006**: 页面在系统 light 和 dark 两种配色方案下均可读，无对比度不足导致的不可读元素。

## Assumptions

- 假设用户有稳定的网络连接，网络中断场景做分类型错误展示（保留部分卡片 + 重试按钮）。
- 假设 AI provider（OpenAI、Anthropic、DeepSeek）的 API key 已通过环境变量配置（`OPENAI_API_KEY`、`ANTHROPIC_API_KEY`、`DEEPSEEK_API_KEY`）。
- 移动端适配不在 v1 范围内（仅保证 768px+ 可用）。
- 不做历史对话功能——Playground 不持久化任何数据，响应完成后通过"保存到 RunHistory"按钮将数据交给 RunHistory 页面负责存储。
- 不做对话分享链接——v2 再考虑。
- 不做 markdown 数学公式渲染（KaTeX 体积太大）——markdown 渲染仅处理常规格式化（标题、列表、代码块、粗斜体）。
- 假设使用 `lucide-react` 作为图标库（符合第二法衣要求）。
- 假设 Upstash Redis 已配置（`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` 环境变量），用于 Edge Runtime 兼容的 rate limiting。
- v1 仅做 prompt 字符数 + token 估算的前端限制，不做精确的 context-window 感知和服务端 token 校验（v2 再完善）。
- 假设 `gpt-tokenizer` npm 包用于前端 token 估算，不同模型的 tokenizer 差异通过系数近似处理。
