---
description: 生成 Next.js 流式 AI API 路由，让 AI 输出边生成边显示而不是一次性吐完
argument-hint: "[路由路径]"
allowed-tools: Read, Write, Edit, Bash
---

## 第 1 步：判断你是不是真的需要流式

流式不是银弹。很多场景一个普通 API + loading spinner 体验反而更好（少写一半代码，少踩一半坑）。先花 30 秒做判断：

**Q1**：你的 AI 响应是否**超过 3 秒**？

> 如果模型 1 秒就出结果，流式只会让你的代码多一套 stream 处理逻辑，用户体感毫无区别。

**Q2**：用户是否**需要看到生成过程**？

> 比如 ChatGPT 那样逐字蹦出来、或者在 agent 执行中看到每一步工具调用的进展。如果用户只需要一个最终结果（比如翻译一段文字、给一张图打分），等 3 秒看个 loading 比盯着屏幕看 AI 打字舒服得多。

**Q3**：你的前端是否**有能力处理流式数据**？

> 用了 Vercel AI SDK 的 `useObject` / `useChat` / `useCompletion` hook？还是只写了 `fetch().then(res.json())`？后者不接流式，硬上只会报错。

---

### 判断规则

- ✅ **3 个全 Y** → 你需要流式 API，继续往下走
- ❌ **任意一个 N** → 用普通 API Route（`Response.json()`）+ 前端 loading spinner 就够了，不要过度工程化

典型不需要流式的场景：给图片打分、提取一段文字的实体、翻译 200 字短文——这些都在 3 秒内完成，loading 一下就好。

---

如果你判断结果是"需要"，告诉我以下信息，我们进入第 2 步。

## 第 2 步：收集关键信息

我需要知道 4 件事：

1. **AI provider**：OpenAI / Anthropic / DeepSeek / 其他？
2. **模型 ID**：比如 `gpt-5.4-mini`、`claude-sonnet-4-6`、`deepseek-v3.2`
3. **Zod schema**：有没有已经设计好的？没有的话推荐先调 `/schema-design` 造一个
4. **预估最长响应时间**：用来设 `maxDuration`（默认 60 秒）

**但**——如果你上一句话已经说清楚了「路由路径 + 输入结构 + 要产出什么形状」，我不会再挨个问上面 4 个问题，直接用以下默认值开工，并在代码顶部标注清楚让你一眼看到改哪里：

| 项目 | 默认值 | 代码标注位置 |
|------|--------|-------------|
| Provider | OpenAI | `createOpenAI({...})` 调用处 |
| Model | `openai/gpt-5.4-mini` | `streamObject` 的 `model` 参数 |
| Schema | 基于你的描述现造一段示范 schema | route.ts 顶部 import |
| maxDuration | 60 秒 | `export const maxDuration = 60` |

---

## 第 3 步：你会拿到 4 件套

### 产出 1：完整的 Next.js API Route 代码

每条路由都遵守以下硬性标准：

- **Edge Runtime** — `export const runtime = "edge"` 写死在文件顶部，流式必须跑在 Edge 上
- **maxDuration 显式声明** — `export const maxDuration = 60`，不会被 Vercel 的默认 10 秒砍断
- **onError 回调** — `streamObject` 必须带 `onError`，否则流断了前端收不到任何通知，用户盯着空白页面发呆
- **toTextStreamResponse 序列化** — 用 `toTextStreamResponse()` 而不是已废弃的 `toAIStreamResponse()`
- **system prompt 强制约束** — prompt 第一句就是"严格遵守以下 JSON schema"，最后一句重申"不要返回纯文本，所有内容必须塞进 schema 的对应字段"
- **createOpenAI 工厂模式** — 不用裸 `import { openai }`，而是 `createOpenAI({ apiKey, baseURL })`，方便切换 provider 或走代理

代码骨架如下（我会根据你的 provider 和 schema 填好具体内容）：

```ts
// app/api/your-route/route.ts
import { createOpenAI } from "@ai-sdk/openai";
import { streamObject } from "ai";
import { z } from "zod";

export const runtime = "edge";
export const maxDuration = 60; // [可改] 按你的预估最长响应时间调整

// [可改] 替换为你的 schema
const outputSchema = z.object({
  // ...
});

// [可改] 替换 baseURL 走代理/OpenRouter，不设则走 OpenAI 官方
const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL, // 可选
});

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const result = streamObject({
    model: openai("gpt-5.4-mini"), // [可改] 替换模型
    schema: outputSchema,
    system: `严格遵守以下 JSON schema，不要返回纯文本，所有内容必须塞进 schema 的对应字段。\n${JSON.stringify(outputSchema.shape, null, 2)}`,
    prompt,
    onError: (error) => {
      console.error("streamObject 流式错误:", error);
    },
  });

  return result.toTextStreamResponse();
}
```

**OpenRouter 命名参考（2026-04 主流）**：

| Provider | 模型命名空间示例 |
|----------|-----------------|
| OpenAI | `openai/gpt-5.4-mini`、`openai/gpt-5.4-nano` |
| Anthropic | `anthropic/claude-haiku-4.5`、`anthropic/claude-sonnet-4.6` |
| Google | `google/gemini-2.5-flash`、`google/gemini-2.5-pro` |
| DeepSeek | `deepseek/deepseek-v3.2` |
| Qwen | `qwen/qwen3.5-flash-02-23` |

---

### 产出 2：前端 useObject hook 调用代码

拿来就能贴进组件的消费端代码：

```tsx
"use client";

import { useObject } from "@ai-sdk/react";
import type { YourOutputType } from "@/lib/schemas/your-schema";

export function YourComponent({ prompt }: { prompt: string }) {
  const { object, isLoading, error, stop } = useObject<YourOutputType>({
    api: "/api/your-route",
    body: { prompt },
  });

  // DeepPartial: 流式过程中字段尚未生成完时为 undefined
  const data = object as Partial<YourOutputType> | undefined;

  if (error) {
    return (
      <div className="rounded-lg border border-destructive p-4 text-destructive">
        <p className="font-medium">流式生成失败</p>
        <p className="text-sm mt-1">{error.message}</p>
      </div>
    );
  }

  return (
    <div>
      {isLoading && !data && <YourSkeleton />}
      {data && (
        <div>
          {/* 渲染 data 的各个字段，注意判空 */}
          {data.field1 && <p>{data.field1}</p>}
          {data.field2?.map((item, i) => (
            <div key={i}>{/* item 也可能为 undefined */}</div>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

### 产出 3：环境变量模板

我会生成 `.env.example` 条目，直接追加到项目里：

```bash
# AI Provider — 至少填一个
OPENAI_API_KEY=sk-xxx          # OpenAI API Key（必填）
OPENAI_BASE_URL=               # 可选：代理地址 / OpenRouter URL

# Anthropic（如果走 Claude 模型）
ANTHROPIC_API_KEY=sk-ant-xxx

# DeepSeek（如果走 DeepSeek 模型）
DEEPSEEK_API_KEY=sk-xxx
```

同时推荐搭配 `/zod-env` 做 build-time 环境变量校验，防止部署后才发现 key 没配。

---

### 产出 4：判断力检查——这个 API Route 还能怎么更健壮

> **① 没有 rate limit → 加上 `Vercel-KV` 或 `upstash/ratelimit` 做 IP 级限流**
> **为什么需要**：Edge Runtime 按请求量计费。有人拿你的路由当免费 GPT 用，一晚上能刷掉几百刀。最简单的方案是每个 IP 每分钟最多 20 次请求。

> **② 没有请求签名 → 加上简单的 `x-api-key` 头校验**
> **为什么需要**：如果你的前端页面是公开的（不需要登录），任何人都能 F12 拿到 API 路径直接调。在 route.ts 里加一行 `if (req.headers.get("x-api-key") !== process.env.API_SECRET) return new Response("Unauthorized", { status: 401 })` 就能挡住 90% 的滥用。

> **③ prompt 长度没有限制 → `req.json()` 后加 `.slice(0, 4000)` 截断**
> **为什么需要**：用户可能误粘贴了一整篇文章。GPT-5.4-mini 输入 token 不便宜，不做截断等于给用户开了张空白支票。

> **④ 没有 token 预估 → 在 prompt 前加一个轻量 token 计数器**
> **为什么需要**：如果输入超过模型上下文窗口（比如 128K），API 会直接报错。用 `tiktoken` 或 AI SDK 内置的 `countTokens` 在请求入口拦一道，超过阈值直接返回 400 并告诉用户"输入太长，请缩短"。

> **⑤ schema 没有 version 字段 → 加一个 `schemaVersion: z.literal(1)` 做向前兼容**
> **为什么需要**：你的 schema 会迭代。V2 加了新字段、删了旧字段后，存在数据库里的 V1 旧数据用 V2 schema 去 parse 会直接炸。加一个版本号字段，读数据时能知道用哪个版本的 schema 去解析。

---

以上就是 /stream-api-route 的完整流程。告诉我你的路由路径和要生成什么，我们开始造。
