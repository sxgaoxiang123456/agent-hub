import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * 创建数据库 client，兼容 Edge Runtime 和 Node.js Runtime。
 * Edge Runtime 不支持 file: scheme，此时返回 null，由调用方降级处理。
 */
function createDbClient() {
  const url = process.env.TURSO_DATABASE_URL ?? "";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  try {
    return createClient({ url, authToken });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("URL_SCHEME_NOT_SUPPORTED")) {
      console.warn(
        "[db] Edge Runtime 不支持 file: scheme，数据库操作将在 after() 回调中跳过"
      );
      return null;
    }
    throw err;
  }
}

const client = createDbClient();

/**
 * Drizzle ORM 实例。
 * 在 Edge Runtime + file: URL 环境下为 null，调用方需检查。
 */
export const db = client ? drizzle(client, { schema }) : null;

export { schema };
