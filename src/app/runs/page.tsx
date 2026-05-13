import { desc } from "drizzle-orm";
import { db } from "@/db";
import { runs } from "@/db/schema";
import { RunsPageClient } from "@/components/runhistory/runs-page-client";

export const metadata = {
  title: "运行记录 — AgentHub",
};

export default async function RunsPage() {
  const initialRuns = await db
    .select()
    .from(runs)
    .orderBy(desc(runs.createdAt))
    .limit(20);

  const formattedRuns = initialRuns.map((r) => ({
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
  }));

  return (
    <RunsPageClient
      initialItems={formattedRuns}
      initialHasMore={initialRuns.length === 20}
      initialNextCursor={
        initialRuns.length > 0
          ? btoa(
              JSON.stringify({
                createdAt: initialRuns[initialRuns.length - 1].createdAt.getTime(),
                id: initialRuns[initialRuns.length - 1].id,
              })
            )
          : null
      }
    />
  );
}
