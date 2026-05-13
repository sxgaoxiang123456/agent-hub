"use server";

import fs from "fs";
import path from "path";

const ENV_PATH = path.resolve(process.cwd(), ".env.local");

const KEY_MAP: Record<string, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  deepseek: "DEEPSEEK_API_KEY",
};

const PREFIX_RULES: Record<string, string> = {
  openai: "sk-",
  anthropic: "sk-ant-",
  deepseek: "sk-",
};

/** 验证 API Key 格式 */
function validateKey(provider: string, key: string): { ok: boolean; error?: string } {
  const prefix = PREFIX_RULES[provider];
  if (!prefix) return { ok: false, error: "未知的 provider" };
  if (!key.startsWith(prefix)) {
    return { ok: false, error: `Key 必须以 ${prefix} 开头` };
  }
  if (key.length < 20) {
    return { ok: false, error: "Key 长度不足，请检查是否完整" };
  }
  return { ok: true };
}

/** 更新或删除 .env.local 中的 API Key */
export async function updateApiKey(
  provider: string,
  key: string | null
): Promise<{ success: boolean; message: string }> {
  const envVar = KEY_MAP[provider];
  if (!envVar) {
    return { success: false, message: "未知的 provider" };
  }

  // 删除操作（key 为 null 或空字符串）
  if (!key || key.trim() === "") {
    try {
      if (!fs.existsSync(ENV_PATH)) {
        return { success: true, message: "已移除（本地无 .env.local 文件）" };
      }
      let content = fs.readFileSync(ENV_PATH, "utf-8");
      const lines = content.split("\n");
      const newLines = lines.filter(
        (line) => !line.startsWith(`${envVar}=`)
      );
      fs.writeFileSync(ENV_PATH, newLines.join("\n"), "utf-8");
      return {
        success: true,
        message: "已删除，请重启开发服务器使变更生效",
      };
    } catch {
      return { success: false, message: "写入 .env.local 失败，请检查文件权限" };
    }
  }

  // 新增/更新操作
  const validation = validateKey(provider, key.trim());
  if (!validation.ok) {
    return { success: false, message: validation.error! };
  }

  try {
    let content = "";
    if (fs.existsSync(ENV_PATH)) {
      content = fs.readFileSync(ENV_PATH, "utf-8");
    }

    const lines = content.split("\n");
    const idx = lines.findIndex((line) => line.startsWith(`${envVar}=`));

    if (idx >= 0) {
      lines[idx] = `${envVar}=${key.trim()}`;
    } else {
      lines.push(`${envVar}=${key.trim()}`);
    }

    // 确保文件末尾有换行
    const result = lines.join("\n").trimEnd() + "\n";
    fs.writeFileSync(ENV_PATH, result, "utf-8");

    return {
      success: true,
      message: "已保存，请重启开发服务器使变更生效",
    };
  } catch {
    return { success: false, message: "写入 .env.local 失败，请检查文件权限" };
  }
}
