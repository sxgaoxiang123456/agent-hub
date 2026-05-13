"use client";

import { useState, useMemo } from "react";
import type { SpanTreeNode, SpanType } from "@/shared/schemas/runhistory";

interface TraceWaterfallProps {
  spanTree: SpanTreeNode;
  runStartTime: number;
  runDurationMs: number;
}

const TYPE_COLORS: Record<SpanType, string> = {
  llm: "hsl(220, 90%, 60%)",       // indigo
  tool: "hsl(160, 70%, 50%)",      // emerald
  agent: "hsl(38, 90%, 55%)",      // amber
  retrieval: "hsl(280, 70%, 60%)", // violet
  other: "hsl(220, 10%, 55%)",     // gray
};

function getDurationColor(ms: number): string {
  if (ms < 200) return "var(--status-success)";
  if (ms < 1000) return "var(--status-warning)";
  return "var(--status-error)";
}

function getDurationText(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${ms}ms`;
}

function flattenVisibleSpans(
  span: SpanTreeNode,
  expandedIds: Set<string>,
  list: SpanTreeNode[] = []
): SpanTreeNode[] {
  list.push(span);
  if (expandedIds.has(span.id) || span.children.length === 0) {
    for (const child of span.children) {
      flattenVisibleSpans(child, expandedIds, list);
    }
  }
  return list;
}

export function TraceWaterfall({
  spanTree,
  runStartTime,
  runDurationMs,
}: TraceWaterfallProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const ROW_HEIGHT = 36;
  const LEFT_PADDING = 160;
  const RIGHT_PADDING = 80;
  const TIME_AXIS_HEIGHT = 32;
  const INDENT_PER_DEPTH = 24;
  const SVG_WIDTH = 800;

  const totalDuration = Math.max(runDurationMs, 1);

  const visibleSpans = useMemo(() => {
    return flattenVisibleSpans(spanTree, expandedIds);
  }, [spanTree, expandedIds]);

  const totalHeight =
    visibleSpans.length * ROW_HEIGHT + TIME_AXIS_HEIGHT + 16;

  const timeToX = (ts: number) => {
    const ratio = (ts - runStartTime) / totalDuration;
    return LEFT_PADDING + ratio * (SVG_WIDTH - LEFT_PADDING - RIGHT_PADDING);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // 时间刻度
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const ratio = i / tickCount;
    const ts = runStartTime + ratio * totalDuration;
    const x = timeToX(ts);
    return { x, label: getDurationText(Math.round(ratio * totalDuration)) };
  });

  return (
    <div className="trace-waterfall overflow-x-auto">
      <svg
        width={SVG_WIDTH}
        height={totalHeight}
        className="block"
        role="img"
        aria-label="Trace 瀑布图"
      >
        {/* 时间刻度轴 */}
        <g className="time-axis">
          <line
            x1={LEFT_PADDING}
            y1={TIME_AXIS_HEIGHT - 4}
            x2={SVG_WIDTH - RIGHT_PADDING}
            y2={TIME_AXIS_HEIGHT - 4}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          {ticks.map((t, i) => (
            <g key={i}>
              <line
                x1={t.x}
                y1={TIME_AXIS_HEIGHT - 10}
                x2={t.x}
                y2={TIME_AXIS_HEIGHT - 4}
                stroke="currentColor"
                strokeOpacity={0.3}
              />
              <text
                x={t.x}
                y={TIME_AXIS_HEIGHT - 14}
                textAnchor="middle"
                fontSize={10}
                fill="currentColor"
                fillOpacity={0.5}
              >
                {t.label}
              </text>
            </g>
          ))}
        </g>

        {/* Span 行 */}
        {visibleSpans.map((span, idx) => {
          const y = TIME_AXIS_HEIGHT + idx * ROW_HEIGHT + 6;
          const x = timeToX(span.startTime);
          const width = Math.max(
            3,
            timeToX(span.endTime) - x
          );
          const indent = span.depth * INDENT_PER_DEPTH;
          const hasChildren = span.children.length > 0;
          const isExpanded = expandedIds.has(span.id);
          const durationColor = getDurationColor(span.durationMs);

          return (
            <g
              key={span.id}
              className="span-row cursor-pointer"
              onClick={() => toggleExpand(span.id)}
              role="button"
              aria-label={`${span.name}，${span.type}，${getDurationText(
                span.durationMs
              )}`}
              tabIndex={0}
            >
              {/* 缩进虚线 */}
              {span.depth > 0 && (
                <line
                  x1={12 + (span.depth - 1) * INDENT_PER_DEPTH}
                  y1={y + ROW_HEIGHT / 2 - 2}
                  x2={12 + span.depth * INDENT_PER_DEPTH}
                  y2={y + ROW_HEIGHT / 2 - 2}
                  stroke="currentColor"
                  strokeDasharray="3 3"
                  strokeOpacity={0.2}
                  strokeWidth={1}
                />
              )}

              {/* 展开/折叠指示器 */}
              {hasChildren && (
                <text
                  x={8 + indent}
                  y={y + 12}
                  fontSize={10}
                  fill="currentColor"
                  fillOpacity={0.5}
                >
                  {isExpanded ? "▼" : "▶"}
                </text>
              )}

              {/* Span 名称 */}
              <text
                x={20 + indent}
                y={y + 12}
                fontSize={12}
                fill="currentColor"
                fontWeight={500}
              >
                {span.name}
              </text>

              {/* Span 时间条 */}
              <rect
                x={x}
                y={y + 2}
                width={width}
                height={18}
                rx={3}
                fill={TYPE_COLORS[span.type]}
                fillOpacity={0.85}
                stroke={durationColor}
                strokeWidth={1.5}
              />

              {/* 耗时标签（放在条内或条右） */}
              <text
                x={x + width + 5}
                y={y + 14}
                fontSize={10}
                fill={durationColor}
                fontWeight={600}
              >
                {getDurationText(span.durationMs)}
              </text>

              {/* 展开详情 */}
              {isExpanded && (span.input || span.output || span.error) && (
                <foreignObject
                  x={20 + indent}
                  y={y + 22}
                  width={SVG_WIDTH - 40 - indent}
                  height={80}
                >
                  <div className="text-[11px] text-fg-muted space-y-1">
                    {span.input && (
                      <div className="truncate" title={span.input}>
                        <span className="text-fg-secondary">输入:</span>{" "}
                        {span.input.slice(0, 120)}
                        {span.input.length > 120 ? "…" : ""}
                      </div>
                    )}
                    {span.output && (
                      <div className="truncate" title={span.output}>
                        <span className="text-fg-secondary">输出:</span>{" "}
                        {span.output.slice(0, 120)}
                        {span.output.length > 120 ? "…" : ""}
                      </div>
                    )}
                    {span.error && (
                      <div className="text-status-error truncate" title={span.error}>
                        <span className="font-medium">错误:</span>{" "}
                        {span.error.slice(0, 120)}
                        {span.error.length > 120 ? "…" : ""}
                      </div>
                    )}
                  </div>
                </foreignObject>
              )}

              {/* 嵌套过深警告 */}
              {span.depth >= 5 && (
                <rect
                  x={x - 1}
                  y={y + 1}
                  width={width + 2}
                  height={20}
                  rx={3}
                  fill="none"
                  stroke="var(--status-error)"
                  strokeWidth={1}
                  strokeDasharray="4 2"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
