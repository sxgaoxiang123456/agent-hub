import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { runs, spans } from "@/db/schema";
import { buildSpanTree } from "@/lib/runhistory/build-span-tree";
import { traceSchema } from "@/shared/schemas/runhistory";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!db) {
    return NextResponse.json({ error: "数据库未初始化" }, { status: 503 });
  }

  // 1. 查 Run
  const runRows = await db.select().from(runs).where(eq(runs.id, id)).limit(1);
  if (runRows.length === 0) {
    return NextResponse.json({ error: "Run 不存在" }, { status: 404 });
  }
  const run = runRows[0];

  // 2. 查 Spans
  const spanRows = await db
    .select()
    .from(spans)
    .where(eq(spans.runId, id))
    .orderBy(spans.startTime);

  // 3. 重建树
  const spanTree = buildSpanTree(
    spanRows.map((s) => ({
      id: s.id,
      runId: s.runId,
      parentId: s.parentId,
      name: s.name,
      type: s.type as "llm" | "tool" | "agent" | "retrieval" | "other",
      startTime: s.startTime,
      endTime: s.endTime,
      durationMs: s.durationMs,
      input: s.input,
      output: s.output,
      error: s.error,
      metadata: s.metadata,
      depth: s.depth,
    }))
  );

  // 4. 构建响应
  const response = {
    run: {
      id: run.id,
      status: run.status,
      promptSummary: run.promptSummary,
      modelId: run.modelId,
      totalDurationMs: run.totalDurationMs,
      totalTokens: run.totalTokens,
      inputTokens: run.inputTokens,
      outputTokens: run.outputTokens,
      createdAt: run.createdAt.getTime(),
      errorMessage: run.errorMessage,
    },
    spanTree: spanTree ?? {
      id: `empty_${id}`,
      runId: id,
      parentId: null,
      name: "无 Trace 数据",
      type: "other" as const,
      startTime: run.createdAt.getTime(),
      endTime: run.createdAt.getTime(),
      durationMs: 0,
      input: null,
      output: null,
      error: null,
      metadata: null,
      depth: 0,
      children: [],
    },
    spanCount: spanRows.length,
  };

  // 5. Zod 校验
  const parsed = traceSchema.safeParse(response);
  if (!parsed.success) {
    console.error("[api/runs/[id]] 响应校验失败:", parsed.error.format());
    return NextResponse.json({ error: "响应构造错误" }, { status: 500 });
  }

  return NextResponse.json(parsed.data);
}
