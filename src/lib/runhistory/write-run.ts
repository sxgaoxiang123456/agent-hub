import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { runs, spans } from "@/db/schema";
import type { Run, SpanFlat } from "@/shared/schemas/runhistory";

/**
 * 将一次完整的 Run + Spans 写入数据库。
 * 使用批量插入，先写 Run 再写 Spans。
 *
 * ⚠️ Edge Runtime + file: scheme 环境下模块级 db 为 null。
 *    本函数在 after() 回调中运行时可能处于 Node.js 环境，
 *    因此尝试动态创建 db client；若仍失败则降级为 console.log。
 */
export async function writeRunAndSpans(
  runData: Omit<Run, "createdAt"> & { createdAt?: number },
  spanDataArray: SpanFlat[]
): Promise<void> {
  // 尝试获取或动态创建 db client
  let dbInstance: ReturnType<typeof drizzle> | null = null;

  try {
    const url = process.env.TURSO_DATABASE_URL ?? "file:./local.db";
    const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
    const client = createClient({ url, authToken });
    dbInstance = drizzle(client, { schema: { runs, spans } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      `[write-run] 动态创建 db 失败（${message}），` +
      `Run ${runData.id} 未持久化`
    );
    return;
  }

  try {
    // 1. 插入 Run
    await dbInstance.insert(runs).values({
      id: runData.id,
      status: runData.status,
      promptSummary: runData.promptSummary,
      modelId: runData.modelId,
      totalDurationMs: runData.totalDurationMs,
      totalTokens: runData.totalTokens,
      inputTokens: runData.inputTokens,
      outputTokens: runData.outputTokens,
      createdAt: runData.createdAt ? new Date(runData.createdAt) : new Date(),
      errorMessage: runData.errorMessage,
    });

    // 2. 批量插入 Spans（如果有）
    if (spanDataArray.length > 0) {
      await dbInstance.insert(spans).values(
        spanDataArray.map((s) => ({
          id: s.id,
          runId: s.runId,
          parentId: s.parentId,
          name: s.name,
          type: s.type,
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
    }

    console.log(`[write-run] 成功写入 Run ${runData.id} + ${spanDataArray.length} 个 Span`);
  } catch (err) {
    console.error("[write-run] 写入数据库失败:", err);
    throw err;
  }
}
