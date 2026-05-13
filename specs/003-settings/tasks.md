# Tasks: Settings 页 — 模型、Key 与 Token 管理

**Branch**: `004-settings-tokens` | **Plan**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

---

## Phase 1: 基础设施（已有产出，需验证集成）

- [ ] **T001**: 安装 `js-tiktoken` (`pnpm add js-tiktoken`)
- [ ] **T002**: 验证 `src/shared/config/model-pricing.ts` 已覆盖所有 MODEL_REGISTRY 模型
- [ ] **T003**: 验证 `src/lib/tokens/estimate.ts` 的 cost 计算与 spec 色阶规则对齐

## Phase 2: Playground Token 预估

- [ ] **T004**: 实现 `components/playground/token-estimator.tsx`
  - Debounce 300ms（useDebounce hook）
  - 集成 js-tiktoken 计数
  - 调用 `estimatePrompt` 算 cost
  - 色阶显示（绿/黄/红 → success/warning/destructive tokens）
  - 金额格式：Intl.NumberFormat('USD', minimumFractionDigits: 4)
  - UI 位置：输入框下方 8px，右对齐
- [ ] **T005**: 将 TokenEstimator 嵌入 Playground 页输入框下方
- [ ] **T006**: 阈值超限警告："这次调用估计会花 $X.XXX，超过你设的 $Y.YY 阈值，确定要发吗？"

## Phase 3: Settings 页

- [ ] **T007**: 实现 `app/settings/page.tsx` (Server Component)
  - 读取 process.env 中 3 个 provider 的 Key 配置状态
  - 传递给客户端组件
- [ ] **T008**: 实现 `components/settings/api-key-manager.tsx`
  - 脱敏格式：`sk-****1234`（前 3 + 4 星 + 末 4）
  - 展示已配置/未配置状态
  - 编辑：密码输入框（圆点），带眼睛图标切换显示/隐藏
  - 删除：确认后移除
  - **注意**：API Key 管理仅前端展示状态，实际写入 .env.local 需用户手动操作或走服务端 API（v1 简化：只读展示 + 编辑表单提交到 Server Action）
- [ ] **T009**: 实现 `components/settings/threshold-input.tsx`
  - Number input，范围 $0.01 - $10
  - 超出范围时阻止输入并提示
  - 持久化到 localStorage
- [ ] **T010**: 组装 Settings 页：模型选择 + API Key 管理 + 阈值设置三区块

## Phase 4: 联调与验收

- [ ] **T011**: Playground 页：输入 prompt 观察 Token 预估实时更新
- [ ] **T012**: Settings 页：切换模型 → Playground 默认模型同步变更
- [ ] **T013**: Settings 页：设置阈值 → Playground 超限警告生效
- [ ] **T014**: 验证 bundle 体积：Token 预估相关 JS < 100KB (gzip)

---

## Notes

- `model-selector-radio.tsx` 和 `token-estimate.tsx` 已在 schema-design 阶段产出，本 tasks 中 T004/T007 可能直接复用或微调。
- API Key 的"编辑/保存"在 v1 中简化为：前端表单 → Server Action → 写入 .env.local（需讨论是否可行，Next.js 运行时写入文件系统有限制）。
  - **替代方案**：Settings 页只读展示当前 env 状态，编辑指引用户手动修改 .env.local 后重启服务。
