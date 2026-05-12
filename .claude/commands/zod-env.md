---
description: 用 Zod 校验环境变量，把配错拦截在 build 阶段而不是线上崩掉
argument-hint: ""
allowed-tools: Read, Write, Edit, Bash
---

## 第 1 步：扫描项目现状

我会先自动扫描你的项目，不用你手动翻文件。具体做 3 件事：

1. **读 `.env` / `.env.local` / `.env.example`** — 找出所有声明过的环境变量
2. **读 `next.config.ts`** — 找出里面引用的 `process.env.XXX`
3. **grep 全项目 `process.env.`** — 找出代码里所有访问环境变量的位置

然后告诉你：

> "你的项目用到了 **N** 个环境变量，其中 **M** 个是 server-only，**K** 个是 `NEXT_PUBLIC_` 前缀会打进客户端 bundle。"

这一步完全自动，你什么都不用做。

---

## 第 2 步：分类与校验规则

扫描完后，我会按命名规则自动推断每个变量的校验策略。你确认即可，不用从头设计。

### 自动推断规则

| 命名特征 | 自动套用的规则 | 示例 |
|---------|--------------|------|
| 含 `_API_KEY` / `_SECRET` / `_TOKEN` | **必填** + `startsWith` 前缀校验 | `OPENAI_API_KEY` → `.startsWith("sk-")` |
| 以 `NEXT_PUBLIC_` 开头 | 放 **client schema**（会打进 bundle） | `NEXT_PUBLIC_APP_URL` |
| 含 `_URL` | 必填 + `.url()` | `DATABASE_URL` |
| 含 `_PORT` / `_TIMEOUT` / `_LIMIT` | `z.coerce.number()` | `API_TIMEOUT` |
| 没有明确特征 | **当必填处理**，注释标注"可改为 .optional()" | `NODE_ENV` |

### API Key 前缀速查

| Provider | 前缀 | Zod 写法 |
|----------|------|---------|
| OpenAI | `sk-` | `.startsWith("sk-")` |
| Anthropic | `sk-ant-` | `.startsWith("sk-ant-")` |
| DeepSeek | `sk-` | `.startsWith("sk-")` |
| 其他未知 provider | — | `.min(10)`（只保底长度） |

**我只在一种情况下停下来问你**：你只说"帮我做 env 校验"，没提供任何 .env 文件也没有 process.env 引用。其他情况直接出产物。

---

## 第 3 步：你会拿到 4 件套

### 产出 1：`src/env.ts` 文件

每条铁律：

- **分 server / client / shared 三个 schema** — T3 Stack 经典模式，server 管密钥、client 管 `NEXT_PUBLIC_`、shared 管两端都要读的非敏感变量（如 `NODE_ENV`）
- **shared 没有变量也保留** — 写成 `z.object({})` 占位，注释标明"占位，保持代码形状统一，别删"
- **build 时执行校验** — `pnpm build` 阶段如果环境变量配错，直接挂掉而不是部署到 Vercel 才崩
- **API Key 用 `startsWith` 校验前缀** — 防止把 `sk-xxx-replace-me` 这种 placeholder 漏过去
- **解析失败给友好错误** — 不是一行 `ZodError` 堆栈甩脸上，而是格式化输出"哪个变量错了、应该是什么格式、你的实际值开头是什么（脱敏后）"

代码骨架：

```ts
// src/env.ts
import { z } from "zod";

// ── Server-only（密钥、数据库连接串等，绝不泄露到客户端）──
const serverSchema = z.object({
  OPENAI_API_KEY: z
    .string()
    .startsWith("sk-", { message: "OPENAI_API_KEY 必须以 sk- 开头" }),
  ANTHROPIC_API_KEY: z
    .string()
    .startsWith("sk-ant-", { message: "ANTHROPIC_API_KEY 必须以 sk-ant- 开头" })
    .optional(), // 可改：不用 Claude 模型可以删掉这行
  DATABASE_URL: z
    .string()
    .url({ message: "DATABASE_URL 必须是合法的 URL" }),
  // 来自 .env.example 的变量会自动带进这里
});

// ── Client（NEXT_PUBLIC_ 前缀，会打进浏览器 bundle）──
const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url({ message: "NEXT_PUBLIC_APP_URL 必须是合法的 URL" })
    .optional(),
});

// ── Shared（两端都要读的非敏感变量）──
// 占位，保持代码形状统一，别删
const sharedSchema = z.object({});

// ── Build-time 校验 ──
function formatZodErrors(error: z.ZodError) {
  return error.errors
    .map((e) => {
      const path = e.path.join(".");
      const received = String(e.received ?? "");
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
```

---

### 产出 2：`.env.example` 自动生成

基于 schema 反向生成 `.env.example`，每个变量带注释说明：

```bash
# ── Server ──
# OpenAI API Key — 在 https://platform.openai.com/api-keys 获取
# 格式: sk- 开头
OPENAI_API_KEY=sk-xxx

# Anthropic API Key — 在 https://console.anthropic.com/keys 获取
# 格式: sk-ant- 开头（不用 Claude 模型可留空）
ANTHROPIC_API_KEY=sk-ant-xxx

# Database URL — 数据库连接字符串
DATABASE_URL=postgresql://localhost:5432/agenthub

# ── Client ──
# 应用 URL — 生产环境用真实域名，本地开发用 http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

### 产出 3：`next.config.ts` 改动指南

要让 build-time 校验生效，需要在 `next.config.ts` 顶部 import env.ts。

**但有一个关键前提**：你的 `.env.local` 里的值必须是**真实可用的**，不能还是 placeholder。

我会在你的 `next.config.ts` 里加注释行，而不是直接启用：

```ts
// next.config.ts
// ⚠️ 等你把 .env.local 的 API key 换成真实值后，取消下面这行注释
// import "./src/env";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ...
};

export default nextConfig;
```

这样做的好处：
- 现在 `pnpm build` 不会因为 key 还是 `sk-xxx` 就挂掉
- 等你换了真实值，取消注释一行就启用校验
- 不会出现"忘了启用校验就部署了"的情况——注释行就写在那，每次打开文件都提醒你

---

### 产出 4：判断力检查——这个 env.ts 还能怎么更健壮

> **① 所有 env 值都是明文 → 引入 `dotenv-vault` 做加密存储**
> **为什么需要**：`.env.local` 在 `.gitignore` 里不会提交，但团队成员之间同步 `.env` 靠口头传、飞书发、粘贴到记事本——这些渠道都不安全。`dotenv-vault` 把 env 加密成 `.env.vault` 文件，可以安全地提交到 git，团队成员用 `npx dotenv-vault pull` 解密到本地。

> **② prod 和 dev 用同一套 schema → 拆成 `devSchema` 和 `prodSchema`**
> **为什么需要**：本地开发你可以用 `http://localhost:3000` 作为 `APP_URL`，但生产环境必须是 `https://agenthub.com`。一套 schema 管两端会让 dev 的宽松校验（比如允许 localhost URL）也被 prod 接受。在 `env.ts` 里按 `NODE_ENV` 分支加载不同 schema 更安全。

> **③ 没有处理 Vercel / 平台注入变量 → 区分 `process.env` 来源**
> **为什么需要**：Vercel 会在 build 时把 dashboard 里配的 env vars 注入 `process.env`，但**不会**注入到 `next.config.ts` 的 import 阶段。如果你的校验在 `next.config.ts` import 时执行，可能读到的是空的。推荐在 `src/env.ts` 里区分：build-time 检查只做格式校验，运行时再做必填校验。

> **④ 变更没有记录 → 在 schema 里加 `_meta` 字段记录最后修改人和时间**
> **为什么需要**：3 个月后团队里有人删了一个 env var，没人记得为什么当初加了它。在 `serverSchema` 里加一个 `_meta: z.object({ lastUpdated: z.string(), description: z.string() })` 虽然不会被 parse，但代码里看到这行注释能省掉一次考古。

> **⑤ 没有考虑 monorepo → 多 app 共享 env 校验**
> **为什么需要**：如果 AgentHub 以后拆成 `apps/web` 和 `apps/api`，两边的 env 需求不同但又有重叠。把 `env.ts` 抽到 `packages/env` 里，每个 app 只 import 自己需要的 schema slice，避免 API 端被迫配 `NEXT_PUBLIC_` 变量。

---

以上就是 /zod-env 的完整流程。现在告诉我"开始"或直接描述你的 env 需求，我来扫描和生成。
