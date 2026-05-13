# Data Model: Settings 页

## Entities

### ModelPricing

| Field | Type | Description |
|-------|------|-------------|
| id | string | 模型唯一标识（如 gpt-5.3） |
| name | string | 前端展示名称 |
| provider | "openai" \| "anthropic" \| "deepseek" | 所属厂商 |
| inputPrice | number | 输入单价（USD / 1M tokens） |
| outputPrice | number | 输出单价（USD / 1M tokens） |
| contextWindow | number | 最大上下文长度 |
| available | boolean | 是否已上线可用 |

### ApiKeyEntry（运行时，从 env 读取）

| Field | Type | Description |
|-------|------|-------------|
| provider | string | 厂商名称 |
| maskedValue | string \| null | 脱敏展示值（如 sk-****1234），未配置时为 null |
| configured | boolean | 是否已配置 |

### TokenThreshold（客户端 localStorage）

| Field | Type | Description |
|-------|------|-------------|
| value | number | 阈值金额（USD），默认 0.50 |
| enabled | boolean | 是否启用预警 |

### TokenEstimate（运行时计算结果）

| Field | Type | Description |
|-------|------|-------------|
| inputTokens | number | 输入 token 数 |
| outputTokens | number | 预估输出 token 数 |
| inputCost | number | 输入成本（USD） |
| outputCost | number | 预估输出成本（USD） |
| totalCost | number | 总预估成本（USD） |
| level | "low" \| "medium" \| "high" | 成本等级 |

## State Transitions

N/A — 本 feature 为纯配置展示与计算，无复杂状态机。
