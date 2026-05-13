"use client";

import { useState } from "react";
import { X, Filter } from "lucide-react";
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
}

interface FilterBarProps {
  onFilterChange: (filters: FilterState) => void;
}

export function FilterBar({ onFilterChange }: FilterBarProps) {
  const [status, setStatus] = useState<string>("all");
  const [modelId, setModelId] = useState<string>("all");

  const hasFilters = status !== "all" || modelId !== "all";

  const handleStatusChange = (value: string) => {
    setStatus(value);
    onFilterChange({
      status: value === "all" ? "" : value,
      modelId: modelId === "all" ? "" : modelId,
    });
  };

  const handleModelChange = (value: string) => {
    setModelId(value);
    onFilterChange({
      status: status === "all" ? "" : status,
      modelId: value === "all" ? "" : value,
    });
  };

  const clearFilters = () => {
    setStatus("all");
    setModelId("all");
    onFilterChange({ status: "", modelId: "" });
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
