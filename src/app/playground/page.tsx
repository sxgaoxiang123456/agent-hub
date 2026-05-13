"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { experimental_useObject as useObject } from "@ai-sdk/react";
import type { AgentRunRecord } from "@/shared/schemas/playground";
import { agentRunRecordSchema } from "@/shared/schemas/playground";
import { ModelSelector } from "@/components/playground/model-selector";
import { PromptInput } from "@/components/playground/prompt-input";
import { ResponseArea } from "@/components/playground/response-area";

function getDefaultModel(): string {
  if (typeof window === "undefined") return "claude-4.7";
  return localStorage.getItem("agenthub:default-model") || "claude-4.7";
}

export default function PlaygroundPage() {
  const [modelId, setModelId] = useState(getDefaultModel);
  const [prompt, setPrompt] = useState("");
  const [shouldHide, setShouldHide] = useState(false);
  const isUserAbortRef = useRef(false);

  const { object, submit, stop, isLoading, error } = useObject({
    api: "/api/playground/stream",
    schema: agentRunRecordSchema,
    onError: (err: Error) => {
      if (isUserAbortRef.current) return;
      console.error("Playground stream error:", err);
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawObj = object as any as AgentRunRecord | undefined;

  // 修正 AI 无法自主填对的字段（modelId 和时间戳）
  const raw = rawObj
    ? {
        ...rawObj,
        modelId, // 用前端已知的 modelId 覆盖
        finishedAt:
          rawObj.status === "complete" || rawObj.status === "error"
            ? new Date().toISOString()
            : rawObj.finishedAt,
      }
    : undefined;

  const handleSubmit = useCallback(() => {
    if (!prompt.trim() || isLoading) return;
    isUserAbortRef.current = false;
    setShouldHide(false);
    submit({ modelId, prompt });
  }, [modelId, prompt, isLoading, submit]);

  const handleClear = useCallback(() => {
    isUserAbortRef.current = true;
    stop?.();
    setPrompt("");
    setShouldHide(true);
  }, [stop]);

  const handleModelChange = useCallback(
    (newModelId: string) => {
      if (isLoading) return;
      setModelId(newModelId);
      setPrompt("");
      setShouldHide(true);
      stop?.();
    },
    [isLoading, stop]
  );

  // Debug: log useObject state changes
  useEffect(() => {
    console.log("[debug] object:", object ? "present" : "undefined", "keys:", object ? Object.keys(object) : []);
    console.log("[debug] isLoading:", isLoading, "error:", error?.message);
  }, [object, isLoading, error]);

  // DeepPartial 安全访问
  const responseData = shouldHide ? undefined : raw;
  const thinking = responseData?.thinking ?? [];
  const toolCalls = responseData?.toolCalls ?? [];
  const answer = responseData?.answer ?? "";
  const status = responseData?.status ?? "running";
  const cardStates = responseData?.cardStates;

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 flex flex-col gap-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold text-fg-default">Playground</h1>
        <span className="text-xs px-2 py-0.5 rounded-full bg-bg-muted text-fg-muted">
          Beta
        </span>
      </div>

      {/* 模型选择器 + 输入区 */}
      <div className="flex flex-col gap-4 p-6 rounded-lg border border-border bg-bg-subtle">
        <ModelSelector
          value={modelId}
          onChange={handleModelChange}
          disabled={isLoading}
        />
        <PromptInput
          value={prompt}
          onChange={setPrompt}
          onSubmit={handleSubmit}
          onClear={handleClear}
          disabled={isLoading}
          modelId={modelId}
        />
      </div>

      {/* 响应区 */}
      <ResponseArea
        thinking={thinking}
        toolCalls={toolCalls}
        answer={answer}
        status={status}
        cardStates={cardStates}
        isLoading={isLoading}
        error={error ?? null}
        rawObject={raw}
        onRetry={handleSubmit}
      />
    </div>
  );
}
