import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

// ── runs 表 ───────────────────────────────────────────────

export const runs = sqliteTable(
  "runs",
  {
    id: text("id").primaryKey(),
    status: text("status", { enum: ["success", "error"] }).notNull(),
    promptSummary: text("prompt_summary").notNull(),
    modelId: text("model_id").notNull(),
    totalDurationMs: integer("total_duration_ms").notNull(),
    totalTokens: integer("total_tokens"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    errorMessage: text("error_message"),
  },
  (table) => [
    index("runs_createdAt_idx").on(table.createdAt),
    index("runs_status_idx").on(table.status),
    index("runs_modelId_idx").on(table.modelId),
  ]
);

// ── spans 表 ──────────────────────────────────────────────

export const spans = sqliteTable(
  "spans",
  {
    id: text("id").primaryKey(),
    runId: text("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    name: text("name").notNull(),
    type: text("type", { enum: ["llm", "tool", "agent", "retrieval", "other"] }).notNull(),
    startTime: integer("start_time").notNull(),
    endTime: integer("end_time").notNull(),
    durationMs: integer("duration_ms").notNull(),
    input: text("input"),
    output: text("output"),
    error: text("error"),
    metadata: text("metadata"),
    depth: integer("depth").notNull().default(0),
  },
  (table) => [
    index("spans_runId_startTime_idx").on(table.runId, table.startTime),
    index("spans_parentId_idx").on(table.parentId),
  ]
);
