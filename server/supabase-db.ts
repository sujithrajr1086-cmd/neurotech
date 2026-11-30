import postgres from "postgres";

let connection: ReturnType<typeof postgres> | undefined;
export function postgresClient() {
  const url = process.env.SUPABASE_DATABASE_URL;
  if (!url) throw new Error("Supabase database is not configured.");
  return connection ??= postgres(url, { ssl: "require", prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10,
    types: { bigint: { to: 20, from: [20], serialize: (v: number) => String(v), parse: (v: string) => {
      const n = Number(v); if (!Number.isSafeInteger(n)) throw new Error("Unsafe database integer"); return n;
    } } },
  });
}

// Only application-owned, static statements reach this adapter. Values remain
// bound parameters. Qualifying tables avoids pooler-dependent search_path state.
const tables = new Set(["auth_user", "student_profile", "student_enrolment", "learning_resource", "enrolment_mail", "enquiries", "enquiry_rate_limits", "local_auth_mail"]);
export function postgresStatement(sql: string) {
  let index = 0;
  const ignore = /^INSERT OR IGNORE /i.test(sql);
  const converted = sql.replace(/'(''|[^'])*'|"(""|[^"])*"|\?|\b[a-z_][a-z_0-9]*\b/gi, (token, _a, _b, offset) => {
    if (token === "?") return `$${++index}`;
    if (tables.has(token) && sql[offset - 1] !== ".") return `neurotech.${token}`;
    return token;
  }).replace(/^INSERT OR IGNORE /i, "INSERT ").replace(/SET count=count\+1/gi, "SET count=enquiry_rate_limits.count+1");
  return converted + (ignore ? " ON CONFLICT DO NOTHING" : "");
}
type Value = string | number | boolean | null;
export function createPostgresBridge(getConnection = postgresClient) {
  class Statement {
    constructor(readonly sql: string, readonly args: Value[] = []) {}
    bind(...args: Value[]) { return new Statement(this.sql, args); }
    async all() {
      const rows = await getConnection().unsafe(postgresStatement(this.sql), this.args);
      return { results: Array.from(rows), success: true, meta: { changes: rows.count } };
    }
    async first(column?: string) { const row = (await this.all()).results[0]; return column ? row?.[column] ?? null : row ?? null; }
    async run() { return this.all(); }
    async raw() { return (await this.all()).results.map(row => Object.values(row)); }
  }
  return {
    prepare(sql: string) { return new Statement(sql); },
    async batch(statements: Statement[]) {
      return getConnection().begin(async tx => {
        const results = [];
        for (const statement of statements) {
          const rows = await tx.unsafe(postgresStatement(statement.sql), statement.args);
          results.push({ results: Array.from(rows), success: true, meta: { changes: rows.count } });
        }
        return results;
      });
    },
  };
}
const database = createPostgresBridge();
export const env = new Proxy({} as Record<string, unknown>, {
  get(_target, key) {
    if (key === "DB") return process.env.SUPABASE_DATABASE_URL ? database : undefined;
    return typeof key === "string" ? process.env[key] : undefined;
  },
});
