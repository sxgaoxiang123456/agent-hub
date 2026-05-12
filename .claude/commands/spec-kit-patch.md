---
description: 将三法衣原则写入项目宪法，让所有 AI 命令自动遵守业务/视觉/设计规范
argument-hint: ""
allowed-tools: Read, Write, Edit, Bash
---

## 这是什么

`/spec-kit-patch` 把"三法衣"原则注入项目的 `.specify/memory/constitution.md`。

前 3 个 command（/schema-design、/stream-api-route、/zod-env）是**工具级**——教你做一件事。这个是**宪法级**——让 Spec-kit 的所有后续命令（`/speckit-plan`、`/speckit-implement`）都自动对齐这三层约束，不需要每次手动提醒。

---

## 三法衣是什么

| 法衣 | 管什么 | 一句话 |
|------|--------|--------|
| **第一法衣** — Spec-Kit 业务 | 怎么把需求变成代码 | 所有功能必须先 spec → plan → tasks → implement |
| **第二法衣** — StyleSeed 视觉 | 长什么样 | 颜色、间距、交互、图标统一到 69 条规则 |
| **第三法衣** — Figma Variables 设计 | 设计和代码怎么对齐 | Figma 变量名 = Tailwind @theme token，一一对应不翻译 |

---

## 第 1 步：检查 Spec-kit 是否已初始化

我会先做 2 项检查：

- `.specify/` 目录是否存在
- `.specify/memory/constitution.md` 是否存在

如果**都不存在**，说明项目还没初始化 Spec-kit，我会提示：

> "这个项目还没初始化 Spec-kit。请先运行 `/speckit-constitution` 创建项目宪法，然后再回来跑 `/spec-kit-patch` 注入三法衣。"

如果 `.specify/` 存在但 `constitution.md` 不存在，我也会给出同样的提示——没有宪法文件就没有追加的目标。

---

## 第 2 步：备份 + 追加三法衣

确认 constitution.md 存在后，我会做两件事：

### 2.1 先备份

```bash
cp .specify/memory/constitution.md .specify/memory/constitution.backup.md
```

保证出问题可以回滚，不会弄脏你的原始宪法。

### 2.2 追加三法衣内容

我会在 constitution.md **末尾追加**（不是覆盖）以下三段内容：

---

**追加内容如下：**

```markdown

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
```

---

```markdown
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
```

---

```markdown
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
```

---

### 2.3 确认追加结果

追加完成后，我会读取 constitution.md 末尾 30 行，确认三段内容完整写入，然后告诉你：

> "三法衣已写入 constitution.md，备份保存在 constitution.backup.md。"

---

## 第 3 步：生成验证报告

追加成功后，我会输出一份"三法衣生效清单"：

```markdown
## 三法衣生效清单

| 法衣 | 状态 | 影响范围 |
|------|------|---------|
| 第一法衣 — Spec-Kit 业务 | ✅ 已生效 | /speckit-plan、/speckit-implement 自动遵守 spec→plan→tasks→implement 流程 |
| 第二法衣 — StyleSeed 视觉 | ✅ 已生效 | 所有 UI 代码生成自动走 4px 阶梯、@theme 颜色、5 态交互、lucide-react 图标 |
| 第三法衣 — Figma Variables 设计 | ✅ 已生效 | 新增组件必须同步 Figma 和 Tailwind @theme 的 token 命名 |
```

然后告诉你：

> "从现在开始，后续 `/speckit-plan` 和 `/speckit-implement` 都会自动对齐这 3 法衣。你不需要每次手动提醒 AI 遵守这些规则——它们已经写进项目宪法了。"

---

## 回滚方法

如果三法衣不适合当前项目，运行以下命令回滚到注入前的状态：

```bash
cp .specify/memory/constitution.backup.md .specify/memory/constitution.md
```

备份文件不会被 Spec-kit 读取，只在你手动回滚时使用。

---

以上就是 /spec-kit-patch 的完整流程。现在告诉我"开始"，我来检查你的项目状态并注入三法衣。
