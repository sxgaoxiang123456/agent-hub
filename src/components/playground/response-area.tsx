"use client";

import type { AgentRunRecord, ThinkingStep, ToolCall } from "@/shared/schemas/playground";
import { ThinkingCard } from "@/components/playground/thinking-card";
import { ToolCallCard } from "@/components/playground/tool-call-card";
import { AnswerCard } from "@/components/playground/answer-card";
import { ErrorCard } from "@/components/playground/error-card";
import { Button } from "@/components/ui/button";
import { Copy, Save } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Props = {
  thinking: ThinkingStep[];
  toolCalls: ToolCall[];
  answer: string;
  status: string;
  cardStates?: AgentRunRecord["cardStates"];
  isLoading: boolean;
  error: Error | null;
  rawObject?: AgentRunRecord;
  onRetry: () => void;
};

export function ResponseArea({
  thinking,
  toolCalls,
  answer,
  status,
  cardStates,
  isLoading,
  error,
  rawObject,
  onRetry,
}: Props) {
  const hasContent =
    thinking.length > 0 || toolCalls.length > 0 || answer.length > 0;
  const isComplete = status === "complete";
  const isPartial = status === "partial";

  if (!hasContent && !isLoading && !error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-fg-muted">
        <p className="text-sm">输入 prompt 并点击发送，AI 响应将在此展示</p>
      </div>
    );
  }

  const handleCopyJson = async () => {
    if (!rawObject) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(rawObject, null, 2)
      );
      toast.success("已复制");
    } catch {
      toast.error("复制失败，请重试");
    }
  };

  const handleSaveToRunHistory = () => {
    toast.info("RunHistory 尚未接入");
  };

  // 构建 PlaygroundError 供 ErrorCard 使用
  const playgroundError = error
    ? (() => {
        const errObj = error as unknown as Record<string, unknown>;
        const statusCode = errObj?.statusCode as number | undefined;
        if (statusCode === 401 || statusCode === 403) {
          return {
            type: "auth" as const,
            message: "API Key 无效，请检查环境变量 OPENAI_API_KEY / ANTHROPIC_API_KEY / DEEPSEEK_API_KEY",
          };
        }
        if (statusCode === 429) {
          return {
            type: "rate_limit" as const,
            message: error.message || "请求过于频繁",
            retryAfter: (errObj?.retryAfter as number) ?? 30,
          };
        }
        // 检测网络中断（无 statusCode 且是 TypeError 或包含 fetch/network 关键字）
        if (!statusCode && (
          error.name === "TypeError" ||
          error.message?.toLowerCase().includes("fetch") ||
          error.message?.toLowerCase().includes("network")
        )) {
          return {
            type: "network" as const,
            message: "连接中断，已保留已渲染的卡片内容",
          };
        }
        return {
          type: "server" as const,
          message: error.message || "服务异常",
        };
      })()
    : null;

  return (
    <div className="flex flex-col gap-6">
      {/* 流中断横幅 */}
      {isPartial && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-md bg-status-warning/10 border border-status-warning/30 text-status-warning text-sm">
          <span className="size-2 rounded-full bg-status-warning" />
          流中断 — 部分卡片内容不完整
        </div>
      )}

      {/* 三张卡片 */}
      <ThinkingCard
        steps={thinking}
        cardState={cardStates?.thinking}
        isLoading={isLoading}
      />
      <ToolCallCard
        calls={toolCalls}
        cardState={cardStates?.toolCalls}
        isLoading={isLoading}
      />
      <AnswerCard
        answer={answer}
        cardState={cardStates?.answer}
        isLoading={isLoading}
      />

      {/* 错误卡片 */}
      {playgroundError && !isLoading && (
        <ErrorCard error={playgroundError} onRetry={onRetry} />
      )}

      {/* 操作按钮区 — 有内容或加载中时显示 */}
      {(hasContent || isLoading) && rawObject && (
        <div
          className={cn(
            "flex items-center gap-3 p-4 rounded-lg border border-border bg-bg-subtle"
          )}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyJson}
            className="gap-1.5"
          >
            <Copy className="size-4" />
            {isComplete ? "复制原始 JSON" : "复制当前 JSON (partial)"}
          </Button>
          {isComplete && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveToRunHistory}
              className="gap-1.5 text-fg-muted"
            >
              <Save className="size-4" />
              保存到 RunHistory
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
