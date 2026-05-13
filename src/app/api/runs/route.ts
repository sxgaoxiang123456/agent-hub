import { NextResponse } from "next/server";
import { desc, and, eq, gte, lte, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { runs } from "@/db/schema";
import { decodeCursor } from "@/lib/runhistory/cursor-pagination";
import { runListResponseSchema } from "@/shared/schemas/runhistory";

export async function GET(req: Request) {
  if (!db) {
    return NextResponse.json({ error: "数据库未初始化" }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);

  // 分页参数
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);
  const cursorStr = searchParams.get("cursor");

  // 筛选参数
  const statusFilter = searchParams.get("status");
  const modelIdFilter = searchParams.get("modelId");
  const startTime = searchParams.get("startTime");
  const endTime = searchParams.get("endTime");

  const cursor = cursorStr ? decodeCursor(cursorStr) : null;

  // 构建 WHERE 条件
  const conditions = [];

  if (statusFilter) {
    conditions.push(eq(runs.status, statusFilter as "success" | "error"));
  }
  if (modelIdFilter) {
    conditions.push(eq(runs.modelId, modelIdFilter));
  }
  if (startTime) {
    conditions.push(gte(runs.createdAt, new Date(parseInt(startTime, 10))));
  }
  if (endTime) {
    conditions.push(lte(runs.createdAt, new Date(parseInt(endTime, 10))));
  }

  // Cursor 分页条件
  if (cursor) {
    conditions.push(
      or(
        lt(runs.createdAt, new Date(cursor.createdAt)),
        and(
          eq(runs.createdAt, new Date(cursor.createdAt)),
          lt(runs.id, cursor.id)
        )
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 查询数据
  const items = await db
    .select()
    .from(runs)
    .where(whereClause)
    .orderBy(desc(runs.createdAt), desc(runs.id))
    .limit(limit + 1);

  const hasMore = items.length > limit;
  const resultItems = hasMore ? items.slice(0, limit) : items;

  // 构建响应
  const nextCursor =
    hasMore && resultItems.length > 0
      ? btoa(
          JSON.stringify({
            createdAt: resultItems[resultItems.length - 1].createdAt.getTime(),
            id: resultItems[resultItems.length - 1].id,
          })
        )
      : null;

  const response = {
    items: resultItems.map((r) => ({
      id: r.id,
      status: r.status,
      promptSummary: r.promptSummary,
      modelId: r.modelId,
      totalDurationMs: r.totalDurationMs,
      totalTokens: r.totalTokens,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      createdAt: r.createdAt.getTime(),
      errorMessage: r.errorMessage,
    })),
    nextCursor,
    hasMore,
  };

  // Zod 校验
  const parsed = runListResponseSchema.safeParse(response);
  if (!parsed.success) {
    console.error("[api/runs] 响应校验失败:", parsed.error.format());
    return NextResponse.json({ error: "响应构造错误" }, { status: 500 });
  }

  return NextResponse.json(parsed.data);
}
