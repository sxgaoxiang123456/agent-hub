"use client";

import { useState, useEffect, useCallback } from "react";
import type { PlaygroundError } from "@/shared/schemas/playground";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Clock,
  Server,
  WifiOff,
  RotateCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  error: PlaygroundError;
  onRetry: () => void;
};

export function ErrorCard({ error, onRetry }: Props) {
  const { type, message, retryAfter } = error;

  // 速率限制倒计时
  const [countdown, setCountdown] = useState(retryAfter ?? 0);

  useEffect(() => {
    if (type !== "rate_limit" || !retryAfter) return;
    setCountdown(retryAfter);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [type, retryAfter]);

  const handleRetry = useCallback(() => {
    onRetry();
  }, [onRetry]);

  // ── auth ──
  if (type === "auth") {
    return (
      <div className="rounded-lg border border-status-error/40 bg-status-error/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="size-5 text-status-error mt-1 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-status-error">
              API Key 无效
            </h4>
            <p className="text-sm text-fg-secondary mt-1">{message}</p>
          </div>
        </div>
      </div>
    );
  }

  // ── rate_limit ──
  if (type === "rate_limit") {
    return (
      <div className="rounded-lg border border-status-warning/40 bg-status-warning/5 p-4">
        <div className="flex items-start gap-3">
          <Clock className="size-5 text-status-warning mt-1 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-status-warning">
              速率限制
            </h4>
            <p className="text-sm text-fg-secondary mt-1">{message}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRetry}
            disabled={countdown > 0}
            className="gap-1.5"
          >
            <RotateCw
              className={cn("size-4", countdown > 0 && "animate-spin")}
            />
            重试
          </Button>
          {countdown > 0 && (
            <span className="text-xs text-fg-muted tabular-nums">
              请等待 {countdown}s
            </span>
          )}
        </div>
      </div>
    );
  }

  // ── server ──
  if (type === "server") {
    return (
      <div className="rounded-lg border border-status-error/40 bg-status-error/5 p-4">
        <div className="flex items-start gap-3">
          <Server className="size-5 text-status-error mt-1 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-status-error">服务异常</h4>
            <p className="text-sm text-fg-secondary mt-1">{message}</p>
          </div>
        </div>
        <div className="mt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRetry}
            className="gap-1.5"
          >
            <RotateCw className="size-4" />
            重试
          </Button>
        </div>
      </div>
    );
  }

  // ── network ──
  if (type === "network") {
    return (
      <div className="rounded-lg border border-status-warning/40 bg-status-warning/5 p-4">
        <div className="flex items-start gap-3">
          <WifiOff className="size-5 text-status-warning mt-1 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-status-warning">
              连接中断
            </h4>
            <p className="text-sm text-fg-secondary mt-1">{message}</p>
          </div>
        </div>
        <div className="mt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRetry}
            className="gap-1.5"
          >
            <RotateCw className="size-4" />
            重试
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
