// Next.js-only replacement for the Cloudflare binding module. The existing
// SQLite statements and Drizzle D1 adapter use this small libSQL bridge.
import { createClient, type Client, type InValue } from "@libsql/client";

let client: Client | undefined;
function databaseClient() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken || !/^(libsql|https):\/\//.test(url)) {
    throw new Error("Production database is not configured.");
  }
  return client ??= createClient({ url, authToken, intMode: "number" });
}

export function createDatabaseBridge(connection: () => Client) {
  class Statement {
    constructor(readonly sql: string, readonly args: InValue[] = []) {}
    bind(...args: InValue[]) { return new Statement(this.sql, args); }
    async all() {
      const result = await connection().execute({ sql: this.sql, args: this.args });
      return { results: result.rows.map(row => Object.fromEntries(result.columns.map(column => [column, row[column]]))), success: true, meta: { changes: result.rowsAffected } };
    }
    async first(column?: string) { const row = (await this.all()).results[0]; return column ? row?.[column] ?? null : row ?? null; }
    async run() { return this.all(); }
    async raw() {
      const result = await connection().execute({ sql: this.sql, args: this.args });
      return result.rows.map(row => result.columns.map(column => row[column]));
    }
  }
  return {
    prepare(sql: string) { return new Statement(sql); },
    async batch(statements: Statement[]) {
      const results = await connection().batch(statements.map(statement => ({ sql: statement.sql, args: statement.args })), "write");
      return results.map(result => ({ results: result.rows.map(row => Object.fromEntries(result.columns.map(column => [column,row[column]]))), success: true, meta: { changes: result.rowsAffected } }));
    },
  };
}
const database = createDatabaseBridge(databaseClient);
export const env = new Proxy({} as Record<string, unknown>, {
  get(_target, key) {
    if (key === "DB") return process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN ? database : undefined;
    return typeof key === "string" ? process.env[key] : undefined;
  },
});
