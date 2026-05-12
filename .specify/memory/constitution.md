# [PROJECT_NAME] Constitution
<!-- Example: Spec Constitution, TaskFlow Constitution, etc. -->

## Core Principles

### [PRINCIPLE_1_NAME]
<!-- Example: I. Library-First -->
[PRINCIPLE_1_DESCRIPTION]
<!-- Example: Every feature starts as a standalone library; Libraries must be self-contained, independently testable, documented; Clear purpose required - no organizational-only libraries -->

### [PRINCIPLE_2_NAME]
<!-- Example: II. CLI Interface -->
[PRINCIPLE_2_DESCRIPTION]
<!-- Example: Every library exposes functionality via CLI; Text in/out protocol: stdin/args → stdout, errors → stderr; Support JSON + human-readable formats -->

### [PRINCIPLE_3_NAME]
<!-- Example: III. Test-First (NON-NEGOTIABLE) -->
[PRINCIPLE_3_DESCRIPTION]
<!-- Example: TDD mandatory: Tests written → User approved → Tests fail → Then implement; Red-Green-Refactor cycle strictly enforced -->

### [PRINCIPLE_4_NAME]
<!-- Example: IV. Integration Testing -->
[PRINCIPLE_4_DESCRIPTION]
<!-- Example: Focus areas requiring integration tests: New library contract tests, Contract changes, Inter-service communication, Shared schemas -->

### [PRINCIPLE_5_NAME]
<!-- Example: V. Observability, VI. Versioning & Breaking Changes, VII. Simplicity -->
[PRINCIPLE_5_DESCRIPTION]
<!-- Example: Text I/O ensures debuggability; Structured logging required; Or: MAJOR.MINOR.BUILD format; Or: Start simple, YAGNI principles -->

## [SECTION_2_NAME]
<!-- Example: Additional Constraints, Security Requirements, Performance Standards, etc. -->

[SECTION_2_CONTENT]
<!-- Example: Technology stack requirements, compliance standards, deployment policies, etc. -->

## [SECTION_3_NAME]
<!-- Example: Development Workflow, Review Process, Quality Gates, etc. -->

[SECTION_3_CONTENT]
<!-- Example: Code review requirements, testing gates, deployment approval process, etc. -->

## Governance
<!-- Example: Constitution supersedes all other practices; Amendments require documentation, approval, migration plan -->

[GOVERNANCE_RULES]
<!-- Example: All PRs/reviews must verify compliance; Complexity must be justified; Use [GUIDANCE_FILE] for runtime development guidance -->

**Version**: [CONSTITUTION_VERSION] | **Ratified**: [RATIFICATION_DATE] | **Last Amended**: [LAST_AMENDED_DATE]
<!-- Example: Version: 2.1.1 | Ratified: 2025-06-13 | Last Amended: 2025-07-16 -->

---

## 三法衣原则（由 /spec-kit-patch 注入）

以下三层约束对所有 `/speckit-plan` 和 `/speckit-implement` 命令自动生效。

### 第一法衣：Spec-Kit 业务法衣

所有功能开发必须遵循结构化流程，不允许跳过步骤直接写代码。

1. **spec → plan → tasks → implement 四步流水线**
   - 任何新功能必须先写 spec（用户故事 + 验收标准 + 约束条件），不允许直接跳到实现。
   - spec 通过 review 后才能进入 plan 阶段，plan 必须包含技术方案和关键决策的 trade-off 分析。
   - plan 通过后拆成 tasks（每个 task 独立可测试），最后才进入 implement。

2. **每个 spec 必须包含三要素**
   - **User Story**：作为（角色），我想要（功能），以便（价值）。至少一条，推荐用 Gherkin 格式（Given/When/Then）。
   - **Acceptance Criteria**：可验证的验收条件列表，每条用 checkbox 标记。
   - **Constraints**：明确的技术约束（必须用什么库、必须兼容什么版本、不能引入什么依赖等）。

3. **实现阶段禁止越权**
   - implement 只能改动 spec 中声明的文件和模块。
   - 不得顺便"优化"无关代码、不得引入 spec 未提及的依赖、不得修改已有的 UI 组件除非 spec 明确要求。

---

### 第二法衣：StyleSeed 视觉法衣

所有 UI 代码必须遵守 `.styleseed/rules.md` 中定义的 69 条视觉规则。以下是不可逾越的 4 条红线，完整规则见引用文件。

> 完整 69 条规则文件：`.styleseed/rules.md`

1. **颜色禁止 hardcoded hex**
   - 所有颜色必须使用 Tailwind CSS 4 的 `@theme` 变量或 `--color-*` CSS 自定义属性。
   - 禁止在组件中直接写 `#1a2b3c`、`rgb(26, 43, 60)` 等裸色值。
   - 正确示例：`bg-primary`、`text-muted-foreground`、`border-border`。

2. **间距必须走 4px 阶梯**
   - 所有 margin、padding、gap 必须是 4 的倍数（4、8、12、16、20、24、32、40、48、56、64）。
   - 禁止使用 10px、15px、22px 等非 4px 阶梯值。
   - 正确示例：Tailwind spacing scale 的 `p-4`（16px）、`gap-3`（12px）、`m-8`（32px）。

3. **交互必须支持 5 态**
   - 每个可交互元素必须覆盖：`default`、`hover`、`active`、`focus`（含 focus-visible）、`disabled`。
   - 禁止只有 default 和 hover 两态就交付。
   - focus 态必须使用 `ring` 或 `outline`，不得仅依赖颜色变化（无障碍要求）。

4. **图标必须用 lucide-react**
   - 所有功能性图标（按钮图标、导航图标、状态指示图标）必须使用 `lucide-react` 组件。
   - 禁止使用 emoji 作为功能图标（装饰性 emoji 除外）。
   - 正确示例：`import { Search, ChevronRight, Check } from "lucide-react"`。

---

### 第三法衣：Figma Variables 设计法衣

设计稿和代码之间的映射必须可追溯、可自动化。

1. **设计稿必须 Variables 化**
   - Figma 文件中的颜色、字号、间距必须定义为 Figma Variables，不允许直接写裸值。
   - Variables 命名分层：`bg/`、`fg/`、`border/`、`primary/`、`destructive/` 等命名空间。

2. **命名语义化，禁止值语义**
   - 正确：`color/primary/default`、`color/bg/container`、`spacing/section`
   - 错误：`color/blue500`、`color/gray100`、`spacing/16`
   - 语义化命名的好处：切换主题（比如从蓝色系切到绿色系）时，变量名不变，只改变量值。

3. **Figma Variables 与 Tailwind @theme 一一对应**
   - Figma 侧的 `color/primary/default` 对应代码侧 `@theme { --color-primary: ... }`。
   - 新增一个 Figma 变量 → 必须在 Tailwind @theme 中新增同名 token。
   - 删除一个代码 token → 必须确认 Figma 侧没有仍在引用它的设计组件。
   - 目标是：从 Figma Dev Mode 复制出来的 CSS 变量名，直接等于 Tailwind 的 theme key。
