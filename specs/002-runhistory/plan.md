# Implementation Plan: Run History Page

**Feature**: Run History 调用历史页
**Spec**: [spec.md](./spec.md)
**Schema**: [src/shared/schemas/runhistory.ts](../../src/shared/schemas/runhistory.ts)
**Created**: 2026-05-12

---

## 1. Overview

基于 `spec.md` 中定义的 14 条功能需求，本方案覆盖从数据层到展示层的全链路：

- **数据层**：Drizzle ORM + Turso (SQLite) 持久化 Run 和 Span
- **采集层**：Playground stream route 内嵌埋点，Edge Runtime 下用 `ctx.waitUntil` 异步写库
- **API 层**：两个 API route（列表分页 + Trace 详情）
- **展示层**：左列表（Server Component）+ 右详情 SVG 瀑布图（Client Component）

---

## 2. Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         Playground 调用                          │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │  Start Run   │───▶│  LLM Stream  │───▶│  End Run     │      │
│  │  (record     │    │  (record     │    │  (update     │      │
│  │   startTime) │    │   spans)     │    │   status)    │      │
│  └──────────────┘    └──────────────┘    └──────────────┘      │
│         │                   │                   │               │
│         └───────────────────┴───────────────────┘               │
│                             │                                   │
│                    ┌────────▼────────┐                          │
│                    │ ctx.waitUntil() │  ← Edge Runtime 异步写库  │
│                    │   writeToDB()   │    不阻塞流式响应          │
│                    └────────┬────────┘                          │
└─────────────────────────────┼───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        RunHistory 页面                           │
│  ┌──────────────────────┐    ┌──────────────────────────────┐  │
│  │   Run List (SC)      │    │   Trace Waterfall (CC)       │  │
│  │  ┌────────────────┐  │    │  ┌────────────────────────┐  │  │
│  │  │ Status ●       │  │───▶│  │  ┌────┐               │  │  │
│  │  │ Prompt summary │  │    │  │  │llm │────┐          │  │  │
│  │  │ 234ms · 1.2k   │  │    │  │  └────┘    │tool     │  │  │
│  │  └────────────────┘  │    │  │            └────┘     │  │  │
│  │  (cursor pagination) │    │  │  SVG 时间轴 + 交互     │  │  │
│  └──────────────────────┘    │  └────────────────────────┘  │  │
│                              └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

**关键设计**：写操作在 Edge Runtime 中通过 `ctx.waitUntil` 异步执行，确保流式响应不被 DB 写入阻塞。

---

## 3. Database Design

### 3.1 Schema (`src/db/schema.ts`)

```ts
// ── runs 表 ──
export const runs = sqliteTable("runs", {
  id: text("id").primaryKey(),              // CUID
  status: text("status", { enum: ["success", "error"] }).notNull(),
  promptSummary: text("prompt_summary").notNull(),
  modelId: text("model_id").notNull(),
  totalDurationMs: integer("total_duration_ms").notNull(),
  totalTokens: integer("total_tokens"),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  errorMessage: text("error_message"),
});

// ── spans 表 ──
export const spans = sqliteTable("spans", {
  id: text("id").primaryKey(),              // CUID
  runId: text("run_id").notNull().references(() => runs.id, { onDelete: "cascade" }),
  parentId: text("parent_id"),              // 自引用，null=根
  name: text("name").notNull(),
  type: text("type", { enum: ["llm", "tool", "agent", "retrieval", "other"] }).notNull(),
  startTime: integer("start_time").notNull(),   // Unix ms
  endTime: integer("end_time").notNull(),
  durationMs: integer("duration_ms").notNull(),
  input: text("input"),
  output: text("output"),
  error: text("error"),
  metadata: text("metadata"),
  depth: integer("depth").notNull().default(0),
});
```

### 3.2 Indexes

| 表 | 索引字段 | 用途 |
|--|---------|------|
| `runs` | `(createdAt DESC)` | 列表按时间倒序 |
| `spans` | `(runId, startTime)` | 按 Run 查 Span，按时间排 |
| `spans` | `(parentId)` | 自引用查子 Span（重建树时用） |

### 3.3 为什么 Drizzle + Turso？

- **Edge Runtime 友好**：Turso 是 libSQL，有 HTTP 接口，Edge Function 可直接连接
- **轻量**：比 Prisma 小得多，冷启动快
- **类型安全**：Drizzle 的 schema 定义即 TypeScript 类型，和 `zod` 天然互补
- **已决策**：Spec 中已指定此技术栈

---

## 4. API Routes

### 4.1 `GET /api/runs` — 列表分页

- **参数**：`cursor?` (上一页最后一条的 createdAt + id)、`limit=50`、`status?`、`modelId?`、`startTime?` + `endTime?`
- **返回**：`RunListResponse` (zod schema 已定义)
- **实现**：Server Action 或 API Route。用 `cursor-based`：WHERE `(createdAt, id) < (cursorTime, cursorId)` ORDER BY createdAt DESC LIMIT 50

### 4.2 `GET /api/runs/[id]` — Trace 详情

- **参数**：`runId`
- **实现**：
  1. 查 `runs` 表得 Run 记录
  2. 查 `spans` 表得该 runId 下所有 Span（扁平数组）
  3. 服务端重建树：`buildSpanTree(spans)` — O(n) 哈希表法
  4. 返回 `Trace` 结构（`{ run, spanTree, spanCount }`）

### 4.3 `POST /api/runs` — 内部写入（不对外）

- 仅由 Playground stream route 内部调用
- 批量写入：`db.insert(runs).values(...)` + `db.insert(spans).values([...])`

---

## 5. Frontend Architecture

### 5.1 页面结构 (`src/app/runs/page.tsx`)

```
runs/page.tsx (Server Component)
├── 获取第一页数据（直接 Drizzle 查询）
├── 渲染左右两栏布局
│   ├── Left: RunList (Server Component)
│   │   └── 首屏 20 条 + "加载更多" 按钮
│   └── Right: TracePanel (Client Component)
│       └── TraceWaterfall (SVG)
└── 空状态处理
```

### 5.2 组件拆分

| 组件 | 类型 | 路径 | 职责 |
|------|------|------|------|
| `RunList` | SC | `src/components/runhistory/run-list.tsx` | 渲染列表，首屏由 SC 渲染，后续分页走 Client fetch |
| `RunListItem` | SC | inline | 单行渲染：状态图标 + 摘要 + 耗时 + Token |
| `TracePanel` | CC | `src/components/runhistory/trace-panel.tsx` | 管理选中态，加载 Trace |
| `TraceWaterfall` | CC | `src/components/runhistory/trace-waterfall.tsx` | SVG 瀑布图核心 |
| `SpanBar` | CC | inline | 单个 Span 的 SVG 矩形 + 标签 |
| `SpanDetail` | CC | inline | Span 展开后的 input/output/error |
| `FilterBar` | CC | `src/components/runhistory/filter-bar.tsx` | 状态/模型/时间筛选 |

### 5.3 为什么 SC + CC 混合？

- **列表用 SC**：首屏数据在服务端查好直出，SEO 友好，减少客户端 JS
- **瀑布图用 CC**：需要 hover tooltip、click 展开、折叠动画等交互
- **SVG 不用 Canvas**：
  - 无障碍：SVG 元素可附加 `aria-label`，可被屏幕阅读器识别
  - 可复制：用户可选中文字
  - 可缩放：CSS 即可响应式，无需重绘

---

## 6. Waterfall Rendering Algorithm

### 6.1 输入

```ts
interface WaterfallInput {
  spanTree: SpanTree;        // 递归 Span 树
  runStartTime: number;      // Run 开始时间戳
  runDurationMs: number;     // Run 总耗时
}
```

### 6.2 坐标映射

```
时间 → x 坐标:
  x = LEFT_PADDING + (span.startTime - runStartTime) / runDurationMs * (svgWidth - LEFT_PADDING - RIGHT_PADDING)

宽度:
  w = span.durationMs / runDurationMs * (svgWidth - LEFT_PADDING - RIGHT_PADDING)
  w = max(w, 2)  // 最小 2px，避免零耗时 Span 不可见

y 坐标:
  y = TIME_AXIS_HEIGHT + rowIndex * ROW_HEIGHT
```

### 6.3 嵌套缩进

- 每增加一层 `depth`，左缩进增加 `INDENT_PER_DEPTH = 24px`
- 虚线连接线：从父 Span 右侧连接到子 Span 左侧
- 超过 5 层的 Span：正常渲染但附加警告样式（红色边框 + tooltip 提示"嵌套过深"）

### 6.4 色阶

| 条件 | 颜色 token | 含义 |
|------|-----------|------|
| `durationMs < 200` | `--color-fast` (green-500) | 快 |
| `200 <= durationMs < 1000` | `--color-medium` (yellow-500) | 中 |
| `durationMs >= 1000` | `--color-slow` (red-500) | 慢 |

### 6.5 类型颜色

| 类型 | 颜色 token |
|------|-----------|
| `llm` | `--color-span-llm` (indigo-500) |
| `tool` | `--color-span-tool` (emerald-500) |
| `agent` | `--color-span-agent` (amber-500) |
| `retrieval` | `--color-span-retrieval` (violet-500) |
| `other` | `--color-span-other` (gray-500) |

---

## 7. Data Collection in Playground

### 7.1 埋点位置

在 `src/app/api/playground/stream/route.ts` 中：

1. **Run 开始**（route handler 入口）：
   - 生成 `runId`
   - 记录 `startTime = Date.now()`
   - `promptSummary = prompt.slice(0, 80)`，超出加 `"..."`

2. **Span 创建**（每次 LLM 调用前）：
   - 生成 `spanId`
   - 记录 `spanStartTime`
   - `type = "llm"`

3. **Span 结束**（LLM 调用完成）：
   - 计算 `durationMs = Date.now() - spanStartTime`
   - 记录 `output`（流式结果摘要）

4. **Run 结束**（stream 完成或出错）：
   - 计算 `totalDurationMs`
   - 更新 `status`（success / error）
   - 通过 `ctx.waitUntil(writeRunAndSpans(...))` 异步写入数据库

### 7.2 `buildSpanTree` 算法

```ts
function buildSpanTree(flatSpans: SpanFlat[]): SpanTree {
  const map = new Map<string, SpanTree>();
  let root: SpanTree | null = null;

  // 第一遍：全部放入 map，children 初始化为空数组
  for (const s of flatSpans) {
    map.set(s.id, { ...s, children: [] });
  }

  // 第二遍：挂到 parent 下
  for (const s of flatSpans) {
    const node = map.get(s.id)!;
    if (s.parentId === null) {
      root = node;
    } else {
      const parent = map.get(s.parentId);
      if (parent) parent.children.push(node);
    }
  }

  return root!;
}
```

时间复杂度 O(n)，空间复杂度 O(n)。

---

## 8. Phase Breakdown

### Phase 1: 数据层 (DB + Schema)
- [ ] 安装 drizzle-orm, @libsql/client, drizzle-kit
- [ ] 配置 `drizzle.config.ts`
- [ ] 创建 `src/db/schema.ts`（runs + spans 表）
- [ ] 创建 `src/db/index.ts`（Turso client 初始化）
- [ ] 运行 `drizzle-kit generate` + `drizzle-kit migrate`
- [ ] 已有 `src/shared/schemas/runhistory.ts` 确认对齐

### Phase 2: Playground 埋点
- [ ] 在 stream route 中注入 Run/Span 采集逻辑
- [ ] 实现 `writeRunAndSpans()` 辅助函数
- [ ] 用 `ctx.waitUntil` 包裹写库操作
- [ ] 验证：调用 Playground 后数据库有记录

### Phase 3: API Routes
- [ ] `GET /api/runs` — 分页列表
- [ ] `GET /api/runs/[id]` — Trace 详情（含 buildSpanTree）
- [ ] 用 zod 校验请求参数和响应

### Phase 4: 前端列表
- [ ] `RunList` Server Component
- [ ] `RunListItem` 行组件
- [ ] `FilterBar` 筛选栏
- [ ] Client-side "加载更多"（cursor pagination）

### Phase 5: 瀑布图
- [ ] `TraceWaterfall` SVG 组件
- [ ] 时间轴刻度渲染
- [ ] Span 矩形 + 颜色 + 缩进
- [ ] 点击展开详情
- [ ] 空状态 / 嵌套过深警告

### Phase 6: 集成测试
- [ ] E2E：Playground 调用 → 列表出现 → 点击 → 瀑布图展示
- [ ] 分页测试
- [ ] 筛选测试
- [ ] 空状态测试

---

## 9. Risk Assessment

| 风险 | 影响 | 缓解方案 |
|------|------|---------|
| **首屏慢**（数据量大） | 用户体验差 | 默认加载 20 条；Server Component 直出首屏；虚拟滚动（v2） |
| **Trace 嵌套过深** | 瀑布图横向溢出 | 最大深度 5 层警告；横向滚动容器 |
| **跨时区显示** | 时间戳理解偏差 | 所有时间戳存 UTC，展示用 `Intl.DateTimeFormat` + 用户时区 |
| **DB 写入阻塞流** | 流式响应卡顿 | Edge Runtime `ctx.waitUntil` 异步写入 |
| **SVG 性能**（>100 Span） | 渲染卡顿 | 虚拟列表只渲染可视区域；超过 100 Span 提示"数据量大" |
| **数据丢失**（waitUntil 失败） | Trace 不完整 | 服务端日志记录失败；不重试避免延迟 |

---

## 10. Decisions Log

| 决策 | 选项 A | 选项 B | 选择 | 理由 |
|------|--------|--------|------|------|
| 列表渲染 | Server Component | Client Component | A | 首屏性能 + SEO |
| 瀑布图渲染 | SVG | Canvas | SVG | 无障碍 + 可复制 |
| ORM | Drizzle | Prisma | Drizzle | 轻量 / Edge 友好 |
| 分页 | Cursor | Offset | Cursor | 大数据量性能 |
| 写库时机 | 同步 | waitUntil 异步 | 异步 | 不阻塞流式响应 |
| 时间戳格式 | Unix ms | ISO string | Unix ms | 瀑布图计算方便 |
| Span 存储 | 扁平 | 嵌套 JSON | 扁平 | 关系型查询友好 |

---

## 11. File Tree

```
src/
├── app/
│   ├── api/
│   │   └── runs/
│   │       ├── route.ts          # GET /api/runs (列表)
│   │       └── [id]/
│   │           └── route.ts      # GET /api/runs/:id (详情)
│   └── runs/
│       └── page.tsx              # RunHistory 主页面 (SC)
├── components/
│   └── runhistory/
│       ├── run-list.tsx          # 列表组件 (SC)
│       ├── run-list-item.tsx     # 列表行 (SC)
│       ├── trace-panel.tsx       # 详情面板容器 (CC)
│       ├── trace-waterfall.tsx   # SVG 瀑布图 (CC)
│       ├── filter-bar.tsx        # 筛选栏 (CC)
│       └── empty-state.tsx       # 空状态插图
├── db/
│   ├── schema.ts                 # Drizzle 表定义
│   └── index.ts                  # Turso client + Drizzle instance
├── lib/
│   └── runhistory/
│       ├── build-span-tree.ts    # 扁平 → 树算法
│       ├── write-run.ts          # 埋点写入辅助函数
│       └── cursor-pagination.ts  # cursor 分页辅助
└── shared/
    └── schemas/
        └── runhistory.ts         # Zod schema (已存在)
```

---

## 12. Dependencies

**新增**:
- `drizzle-orm`
- `@libsql/client`
- `drizzle-kit` (dev)

**已有**（Playground 带来）:
- `zod` (v4)
- `next` (v15)
- `react` (v19)
- `@ai-sdk/react`

---

**Ready for**: `/speckit.tasks` — 任务拆分与执行