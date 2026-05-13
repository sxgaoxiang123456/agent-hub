# Feature Specification: Settings 页 — 模型、Key 与 Token 管理

**Feature Branch**: `003-settings-tokens`  
**Created**: 2026-05-13  
**Status**: Draft  
**Input**: User description: "Settings页：模型选择、API Key管理、Token预警与预估"

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — 模型选择与切换 (Priority: P1)

作为 AgentHub 用户，我进入 Settings 页，可以看到当前所有可用模型的列表（至少 6 个），每个模型展示名称、厂商、输入单价、输出单价。我可以通过 Radio 列表选择默认模型，选择后立即生效，后续在 Playground 中默认使用该模型。

**Why this priority**: 模型选择是 Settings 页的核心功能，直接影响 Playground 的使用体验，是用户最高频的操作之一。

**Independent Test**: 可以独立测试：进入 Settings 页 → 选择一个模型 → 刷新页面后选择仍然保持，且在 Playground 中默认使用选中的模型。

**Acceptance Scenarios**:

1. **Given** 用户已登录并进入 Settings 页，**When** 查看模型列表，**Then** 每个模型显示 name / 厂商 / 输入价 / 输出价
2. **Given** 用户在模型列表中，**When** 点击 Radio 选择一个新模型，**Then** 选择立即保存，刷新页面后选择保持不变
3. **Given** 用户已选择某默认模型，**When** 进入 Playground 页，**Then** 该模型被默认选中

---

### User Story 2 — API Key 管理 (Priority: P1)

作为 AgentHub 用户，我可以在 Settings 页查看当前已配置的各 provider（OpenAI / Anthropic / DeepSeek）的 API Key。每个 Key 以脱敏形式展示（如 `sk-****1234`），我可以编辑替换 Key 或删除某个 Key。Key 的值只存储在服务端环境变量中，UI 永不暴露完整值。

**Why this priority**: API Key 是调用 LLM 的前提，管理 Key 是 Settings 页的基础能力。安全脱敏是硬性要求。

**Independent Test**: 可以独立测试：进入 Settings 页 → 查看已配置 Key 的脱敏展示 → 编辑一个 Key → 保存后脱敏展示更新 → 删除 Key → 该 Key 不再显示。

**Acceptance Scenarios**:

1. **Given** 用户进入 Settings 页，**When** 查看 API Key 区域，**Then** 已配置的 Key 以 `sk-****末4位` 形式展示
2. **Given** 用户在 API Key 管理区，**When** 点击编辑并输入新 Key，**Then** 保存后展示更新为新的脱敏值
3. **Given** 用户在 API Key 管理区，**When** 点击删除某个 Key，**Then** 该 Key 从展示中移除，且后续调用该 provider 时报错提示

---

### User Story 3 — Token 预警阈值设置 (Priority: P2)

作为 AgentHub 用户，我可以在 Settings 页设置单次调用的 Token 消费预警阈值（范围 $0.01 - $10）。当 Playground 中的实时预估成本超过该阈值时，预估区域以红色高亮提示，提醒我可能产生较高费用。

**Why this priority**: 费用预警帮助用户控制成本，避免意外高额消费。属于体验增强功能，不影响基础使用。

**Independent Test**: 可以独立测试：进入 Settings 页 → 设置预警阈值为 $0.50 → 进入 Playground → 输入长 prompt → 预估成本超过 $0.50 时显示红色警告。

**Acceptance Scenarios**:

1. **Given** 用户在 Settings 页，**When** 设置预警阈值为 $0.50，**Then** 设置保存成功，刷新后保持
2. **Given** 用户已设置预警阈值，**When** 在 Playground 输入 prompt 后预估成本超过阈值，**Then** 预估区域显示红色警告样式
3. **Given** 用户在设置阈值时，**When** 输入超出 $0.01-$10 范围的值，**Then** 输入被拦截或报错提示

---

### User Story 4 — 实时 Token 预估 (Priority: P2)

作为 AgentHub 用户，我在 Playground 页的输入框中输入 prompt 时，输入框下方实时显示当前输入的预估 Token 数量、预估成本（USD），并根据成本大小显示不同颜色（绿 < $0.1 / 黄 $0.1-$0.5 / 红 > $0.5）。预估是前端本地计算，无需调用 API，响应时间在 100ms 内。

**Why this priority**: 实时预估帮助用户在发送请求前了解成本，做出 informed decision。属于体验增强功能。

**Independent Test**: 可以独立测试：进入 Playground → 在输入框输入文字 → 下方实时显示 token 数和 cost → 输入不同长度观察颜色和数值变化。

**Acceptance Scenarios**:

1. **Given** 用户在 Playground 输入框中，**When** 输入一段 prompt，**Then** 100ms 内下方显示 "约 X tokens · $Y.YYY"
2. **Given** 实时预估显示中，**When** 预估成本 < $0.1，**Then** 显示为绿色（success token）
3. **Given** 实时预估显示中，**When** 预估成本在 $0.1-$0.5，**Then** 显示为黄色（warning token）
4. **Given** 实时预估显示中，**When** 预估成本 > $0.5，**Then** 显示为红色（destructive token）

---

### Edge Cases

- **空 Key 状态**: 当某个 provider 未配置 Key 时，Settings 页应显示"未配置"或占位状态，而非空白
- **非法 Key 格式**: 用户输入不符合该 provider Key 格式的值时，应前端校验并提示（如 OpenAI Key 应以 `sk-` 开头）
- **网络异常保存失败**: Settings 保存失败时，应回滚本地状态并提示用户
- **Token 计数超长文本**: 输入超长文本（如 10 万字）时，Token 预估仍应在 100ms 内完成
- **零输入状态**: 输入框为空时，预估区域应显示占位或归零，不显示错误
- **模型定价缺失**: 若某模型暂无定价数据，预估区域应显示 "定价未知" 而非计算错误

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Settings 页必须提供模型选择器，以 Radio 列表形式展示所有可用模型，每项包含模型名称、厂商、输入单价、输出单价
- **FR-002**: Settings 页必须提供 API Key 管理区，展示各 provider（OpenAI、Anthropic、DeepSeek）已配置的 Key，以脱敏格式（`sk-****末4位`）展示
- **FR-003**: API Key 管理区必须支持编辑操作：用户可输入新 Key 替换已有 Key，输入框应使用密码类型（显示为圆点）
- **FR-004**: API Key 管理区必须支持删除操作：用户可删除某个 provider 的 Key，删除后该 provider 不可用
- **FR-005**: Settings 页必须提供 Token 预警阈值设置，输入框范围为 $0.01 - $10，超出范围时阻止输入并提示
- **FR-006**: Playground 页必须在 prompt 输入框下方展示实时 Token 预估，格式为 "约 X tokens · $Y.YYY"
- **FR-007**: Token 预估必须根据成本区间显示颜色：绿色（<$0.1）、黄色（$0.1-$0.5）、红色（>$0.5）
- **FR-008**: Token 预估必须是纯前端计算，不调用任何 API，计算延迟不超过 100ms
- **FR-009**: API Key 的值必须仅存储在服务端环境变量中，UI 在任何场景下都不展示完整 Key
- **FR-010**: 所有颜色样式必须使用 design system tokens（success / warning / destructive），禁止硬编码色值

### Key Entities *(include if feature involves data)*

- **ModelConfig**: 表示一个可用 LLM 模型的配置信息，包含模型 ID、显示名称、所属厂商、输入 Token 单价（per 1K tokens）、输出 Token 单价（per 1K tokens）
- **ApiKeyEntry**: 表示一个 provider 的 API Key 配置，包含 provider 名称、脱敏展示值、配置状态（已配置/未配置）
- **TokenThreshold**: 表示 Token 消费预警阈值配置，包含阈值数值（USD）、启用状态
- **TokenEstimate**: 表示一次 Token 预估结果，包含输入 Token 数量、预估输入成本（USD）、预警状态（正常/警告/超限）

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 用户可以在 30 秒内完成默认模型的查看和切换操作
- **SC-002**: API Key 在 UI 任何状态下永不显示完整值，脱敏展示符合 `sk-****末4位` 格式
- **SC-003**: Token 预估在用户输入后 100ms 内完成并展示，不感知网络延迟
- **SC-004**: 超过预警阈值时，用户在 100ms 内获得视觉反馈（颜色变化）
- **SC-005**: Token 预估相关 JS bundle 体积不超过 100KB（gzip 后）
- **SC-006**: Settings 页所有设置项的保存/加载在 1 秒内完成

---

## Assumptions

- 用户自行负责 API Key 的获取和有效性，系统仅做格式校验不做有效性验证
- 模型定价数据由维护者手动更新，暂不支持自动同步厂商定价变更
- Token 预估仅基于输入 prompt 计算，不预估输出 Token（因输出长度不可预知）
- 当前版本为单用户本地部署场景，不涉及多用户 Key 隔离
- 环境变量变更需要重启服务才能生效（.env.local 的固有限制）
- js-tiktoken 的 token 计数与 OpenAI 官方 tokenizer 有微小差异，预估结果供参考而非精确计费
