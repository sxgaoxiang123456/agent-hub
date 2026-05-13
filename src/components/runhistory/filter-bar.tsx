"use client";

import { useState } from "react";
import { X, Filter, Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface FilterState {
  status: string;
  modelId: string;
  startTime: string;
  endTime: string;
}

interface FilterBarProps {
  onFilterChange: (filters: FilterState) => void;
}

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function FilterBar({ onFilterChange }: FilterBarProps) {
  const [status, setStatus] = useState<string>("all");
  const [modelId, setModelId] = useState<string>("all");
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");

  const hasFilters =
    status !== "all" || modelId !== "all" || startTime !== "" || endTime !== "";

  const emitChange = (
    s: string,
    m: string,
    start: string,
    end: string
  ) => {
    onFilterChange({
      status: s === "all" ? "" : s,
      modelId: m === "all" ? "" : m,
      startTime: start,
      endTime: end,
    });
  };

  const handleStatusChange = (value: string) => {
    setStatus(value);
    emitChange(value, modelId, startTime, endTime);
  };

  const handleModelChange = (value: string) => {
    setModelId(value);
    emitChange(status, value, startTime, endTime);
  };

  const handleStartChange = (value: string) => {
    setStartTime(value);
    emitChange(status, modelId, value, endTime);
  };

  const handleEndChange = (value: string) => {
    setEndTime(value);
    emitChange(status, modelId, startTime, value);
  };

  const clearFilters = () => {
    setStatus("all");
    setModelId("all");
    setStartTime("");
    setEndTime("");
    onFilterChange({ status: "", modelId: "", startTime: "", endTime: "" });
  };

  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle flex-wrap"
    >
      <div className="flex items-center gap-1.5 text-[13px] text-fg-muted"
      >
        <Filter className="size-3.5" />
        <span>筛选</span>
      </div>

      <Select value={status} onValueChange={handleStatusChange}
      >
        <SelectTrigger className="h-8 w-[120px] text-[13px] bg-bg-base border-border-subtle"
        >
          <SelectValue placeholder="状态" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部状态</SelectItem>
          <SelectItem value="success">成功</SelectItem>
          <SelectItem value="error">失败</SelectItem>
        </SelectContent>
      </Select>

      <Select value={modelId} onValueChange={handleModelChange}
      >
        <SelectTrigger className="h-8 w-[150px] text-[13px] bg-bg-base border-border-subtle"
        >
          <SelectValue placeholder="模型" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部模型</SelectItem>
          <SelectItem value="gpt-5.3">GPT-5.3</SelectItem>
          <SelectItem value="claude-4.7">Claude-4.7</SelectItem>
          <SelectItem value="deepseek-v3.2">DeepSeek-v3.2</SelectItem>
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <Calendar className="size-3 text-fg-muted" />
          <input
            type="date"
            value={startTime}
            onChange={(e) => handleStartChange(e.target.value)}
            className="h-8 px-2 text-[13px] bg-bg-base border border-border-subtle rounded-md text-fg-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            aria-label="开始日期"
          />
        </div>
        <span className="text-[12px] text-fg-muted">至</span>
        <input
          type="date"
          value={endTime}
          onChange={(e) => handleEndChange(e.target.value)}
          className="h-8 px-2 text-[13px] bg-bg-base border border-border-subtle rounded-md text-fg-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="结束日期"
        />
      </div>

      {hasFilters && (
        <button
          onClick={clearFilters}
          className="inline-flex items-center gap-1 text-[12px] text-fg-muted hover:text-fg-default transition-colors"
        >
          <X className="size-3" />
          清除筛选
        </button>
      )}
    </div>
  );
}
