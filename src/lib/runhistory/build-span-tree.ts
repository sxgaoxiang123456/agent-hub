import type { SpanTreeNode, SpanFlat } from "@/shared/schemas/runhistory";

/**
 * 将扁平 Span 数组重建为递归 Span 树。
 * 时间复杂度 O(n)，空间复杂度 O(n)。
 */
export function buildSpanTree(flatSpans: SpanFlat[]): SpanTreeNode | null {
  if (flatSpans.length === 0) return null;

  const map = new Map<string, SpanTreeNode>();

  // 第一遍：全部放入 map，children 初始化为空数组
  for (const s of flatSpans) {
    map.set(s.id, {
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
      children: [],
    });
  }

  // 第二遍：挂到 parent 下
  let root: SpanTreeNode | null = null;
  for (const s of flatSpans) {
    const node = map.get(s.id)!;
    if (s.parentId === null) {
      root = node;
    } else {
      const parent = map.get(s.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  return root;
}
