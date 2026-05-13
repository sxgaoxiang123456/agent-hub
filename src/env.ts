// src/env.ts
// Build-time 环境变量校验 —— 在 next.config.ts import 时执行
// T3 Stack 模式：server / client / shared 三区分隔离

import { z } from "zod";

// ── Server-only（密钥、数据库连接串等，绝不泄露到客户端）──
const serverSchema = z.object({
  // ── LLM Provider API Keys ──
  OPENAI_API_KEY: z
    .string()
    .startsWith("sk-", { message: "OPENAI_API_KEY 必须以 sk- 开头" })
    .optional(),
  ANTHROPIC_API_KEY: z
    .string()
    .startsWith("sk-ant-", { message: "ANTHROPIC_API_KEY 必须以 sk-ant- 开头" })
    .optional(),
  DEEPSEEK_API_KEY: z
    .string()
    .startsWith("sk-", { message: "DEEPSEEK_API_KEY 必须以 sk- 开头" })
    .optional(),

  // ── LLM Provider Base URLs（可选，走代理或 OpenRouter 时用）──
  OPENAI_BASE_URL: z
    .string()
    .url({ message: "OPENAI_BASE_URL 必须是合法的 URL" })
    .optional(),
  ANTHROPIC_BASE_URL: z
    .string()
    .url({ message: "ANTHROPIC_BASE_URL 必须是合法的 URL" })
    .optional(),
  DEEPSEEK_BASE_URL: z
    .string()
    .url({ message: "DEEPSEEK_BASE_URL 必须是合法的 URL" })
    .optional(),

  // ── Database ──
  // 本地开发用 file: 前缀，生产用 libsql:// 前缀，所以不做 .url() 校验
  TURSO_DATABASE_URL: z
    .string()
    .min(1, { message: "TURSO_DATABASE_URL 不能为空" }),
  TURSO_AUTH_TOKEN: z
    .string()
    .optional(),

  // ── Redis / Rate Limiting（未配置时跳过限流）──
  UPSTASH_REDIS_REST_URL: z
    .string()
    .url({ message: "UPSTASH_REDIS_REST_URL 必须是合法的 URL" })
    .optional(),
  UPSTASH_REDIS_REST_TOKEN: z
    .string()
    .min(10, { message: "UPSTASH_REDIS_REST_TOKEN 长度不足（至少 10 位）" })
    .optional(),
});

// ── Client（NEXT_PUBLIC_ 前缀，会打进浏览器 bundle）──
// 当前项目无客户端环境变量
const clientSchema = z.object({});

// ── Shared（两端都要读的非敏感变量）──
// 占位，保持代码形状统一，别删
const sharedSchema = z.object({});

// ── Build-time 校验 ──
function formatZodErrors(error: z.core.$ZodError) {
  return error.issues
    .map((e: z.core.$ZodIssue) => {
      const path = e.path.join(".");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const received = String((e as any).received ?? "");
      // 脱敏：只显示值的前 8 个字符
      const safe =
        received.length > 8 ? received.slice(0, 8) + "..." : received;
      return `❌ ${path}\n   期望: ${e.message}\n   实际: ${safe}`;
    })
    .join("\n\n");
}

const merged = serverSchema.merge(clientSchema).merge(sharedSchema);
const parsed = merged.safeParse(process.env);

if (!parsed.success) {
  console.error("\n" + formatZodErrors(parsed.error) + "\n");
  throw new Error("环境变量校验失败，请检查上面的错误信息");
}

export const env = parsed.data;
