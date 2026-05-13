# Feature Specification: Run History Page

**Feature Branch**: `003-run-history`
**Created**: 2026-05-12
**Status**: Draft
**Input**: User description: "RunHistory 页 - 查看 AI 调用历史、Trace 瀑布图、嵌套调用分析、筛选与分页"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 查看最近的 AI 调用列表 (Priority: P1)

作为 AgentHub 用户，我希望在调用历史页看到一个按时间倒序排列的 AI 调用列表，每条记录显示调用状态、提示词摘要、总耗时和 Token 总数，这样我能快速了解最近的调用情况。

**Why this priority**: 这是调用历史页的核心功能，没有列表就无法查看任何历史记录。

**Independent Test**: 用户打开调用历史页，应能看到按时间倒序排列的调用记录列表，每行包含状态图标、提示词摘要、耗时和 Token 数。

**Acceptance Scenarios**:

1. **Given** 用户已登录并进入调用历史页，**When** 页面加载完成，**Then** 显示最近最多 50 条调用记录，按时间倒序排列
2. **Given** 调用历史列表已加载，**When** 用户滚动到列表底部，**Then** 自动加载下一页记录（cursor-based 分页）
3. **Given** 列表中存在多条记录，**When** 用户点击筛选条件（状态、模型、时间范围），**Then** 列表按筛选条件刷新

---

### User Story 2 - 查看单次调用的完整 Trace 瀑布图 (Priority: P1)

作为 AgentHub 用户，我希望点击某条调用记录后，在右侧看到完整的 Trace 瀑布图，每个 Span 一行，横轴为时间，用不同颜色区分 LLM 调用和工具调用，这样我能直观地看到调用内部的时间分布。

**Why this priority**: 瀑布图是排查调用性能问题的关键工具，与列表功能共同构成核心价值。

**Independent Test**: 用户点击列表中任意一条记录，右侧应显示该次调用的完整 Trace 瀑布图，包含所有 Span 的时间线。

**Acceptance Scenarios**:

1. **Given** 用户已在调用历史页，**When** 点击列表中的某条记录，**Then** 右侧展示该次调用的完整 Trace 瀑布图
2. **Given** 瀑布图已展示，**When** 用户查看时间轴，**Then** 每个 Span 占据一行，横轴表示相对时间，不同调用类型用不同颜色区分
3. **Given** 瀑布图中存在耗时不同的 Span，**When** 用户查看色阶，**Then** 耗时小于 200ms 显示绿色、200-1000ms 显示黄色、大于 1000ms 显示红色

---

### User Story 3 - 展开 Span 查看输入输出详情 (Priority: P2)

作为 AgentHub 用户，我希望点击瀑布图中的某个 Span 后展开查看其输入、输出和错误详情，这样我能排查"某个工具调用为什么失败"或"某个 LLM 调用返回了什么"。

**Why this priority**: 这是深度调试的核心能力，对排查问题至关重要，但相对于列表和瀑布图是次级需求。

**Independent Test**: 用户在瀑布图中点击任意 Span，应能展开看到该 Span 的 input、output 和 error 详情。

**Acceptance Scenarios**:

1. **Given** 瀑布图已展示，**When** 用户点击某个 Span，**Then** 该 Span 展开显示 input、output 和 error 详情
2. **Given** 一个已展开的 Span，**When** 用户再次点击，**Then** 该 Span 收起
3. **Given** 瀑布图中存在嵌套调用，**When** 用户查看子调用，**Then** 子调用相对于父调用缩进显示，并用虚线连接

---

### User Story 4 - 筛选调用记录 (Priority: P2)

作为 AgentHub 用户，我希望通过状态（成功/失败）、模型和时间范围来筛选调用记录，这样我能快速定位特定类型的调用进行排查。

**Why this priority**: 筛选功能提升大数据量下的使用效率，但在记录量较小时影响较小。

**Independent Test**: 用户在筛选栏选择条件后，列表应只显示符合条件的记录。

**Acceptance Scenarios**:

1. **Given** 调用历史列表已加载，**When** 用户选择"只显示失败的调用"，**Then** 列表只展示状态为 error 的记录
2. **Given** 调用历史列表已加载，**When** 用户选择特定模型和时间范围，**Then** 列表同时应用模型和时间筛选
3. **Given** 筛选条件已应用，**When** 用户清除筛选，**Then** 列表恢复显示所有记录

---

### Edge Cases

- 当某次调用没有任何 Span 时，瀑布图区域应显示"本次调用暂无 Trace 数据"
- 当 Span 嵌套深度超过 5 层时，只展示前 5 层，超出部分折叠并提示"嵌套过深"
- 当列表为空（无历史记录或筛选结果为空）时，显示空状态插图和提示文字
- 当某条记录的耗时或 Token 数据缺失时，显示占位符"—"而不是空白或错误
- 当瀑布图中某个 Span 的错误信息过长时，提供展开/收起功能

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统 MUST 在调用历史页展示 AI 调用记录列表，每条记录包含状态、提示词摘要、总耗时和 Token 总数
- **FR-002**: 系统 MUST 支持按时间倒序排列调用记录
- **FR-003**: 系统 MUST 支持分页加载，单次最多加载 50 条记录
- **FR-004**: 用户 MUST 能够通过点击列表中的记录查看该次调用的完整 Trace 瀑布图
- **FR-005**: 瀑布图 MUST 展示每个 Span 的时间分布，横轴为相对时间，纵轴为 Span 列表
- **FR-006**: 系统 MUST 使用不同颜色区分 LLM 调用和工具调用两种 Span 类型
- **FR-007**: 瀑布图 MUST 使用时间色阶标识 Span 耗时：小于 200ms 为绿色、200-1000ms 为黄色、大于 1000ms 为红色
- **FR-008**: 用户 MUST 能够点击瀑布图中的 Span 展开查看其输入、输出和错误详情
- **FR-009**: 系统 MUST 支持嵌套 Span 的缩进展示，并用虚线连接父子关系
- **FR-010**: 系统 MUST 支持按状态（成功/失败）筛选调用记录
- **FR-011**: 系统 MUST 支持按模型筛选调用记录
- **FR-012**: 系统 MUST 支持按时间范围筛选调用记录
- **FR-013**: 每次 Playground 调用完成后，系统 MUST 自动保存一条 Run 记录和对应的 N 条 Span 记录
- **FR-014**: Trace 数据结构 MUST 支持递归嵌套（Span 的 children 仍是 Span）

### Key Entities *(include if feature involves data)*

- **Run**: 代表一次完整的 AI 调用，包含状态、提示词摘要、总耗时、Token 总数、时间戳等属性
- **Span**: 代表调用过程中的一个阶段（LLM 调用或工具调用），包含名称、类型、开始时间、耗时、输入、输出、错误信息、子 Span 列表等属性
- **Trace**: 代表一次 Run 的完整 Span 树，是 Span 的递归集合

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 用户能够在 2 次点击内查看任意单次调用的完整 Trace 瀑布图
- **SC-002**: 瀑布图能够清晰展示所有 Span 的时间分布，时间刻度线间隔不超过 4px
- **SC-003**: 列表分页加载下一页的时间不超过 1 秒
- **SC-004**: 筛选条件应用后，列表刷新时间不超过 1 秒
- **SC-005**: 单次 Run 的 Span 数据保存成功率达到 100%（只要调用完成就必有记录）
- **SC-006**: 用户能够无障碍访问瀑布图中的所有文本内容（可复制、可屏幕阅读）

## Assumptions

- 调用历史页的数据来源于 Playground 页面的 AI 调用，其他入口的调用不在 v1 范围内
- 数据持久化使用 Drizzle ORM + Turso 数据库
- 列表分页使用 cursor-based 方式，避免大数据量下 offset 分页性能问题
- 瀑布图使用 SVG 渲染，确保可访问性和文本可复制
- 所有颜色和间距遵循设计系统 tokens
- Trace 最大嵌套深度限制为 5 层，超过视为设计问题
- 不做 Trace 的时间线重放功能（Langfuse 有，太复杂，v2 考虑）
- 不做跨 Run 的聚合分析（v2）
- 不做告警推送（v2）
