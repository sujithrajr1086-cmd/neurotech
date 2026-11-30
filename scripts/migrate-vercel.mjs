import { createClient } from '@libsql/client';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Run explicitly after pulling the intended environment; never during build.
if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) throw Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN securely first.');
const client = createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN});
try {
  await client.execute('CREATE TABLE IF NOT EXISTS neurotech_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at INTEGER NOT NULL)');
  const journal=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8'));
  for(const entry of journal.entries){
    const name=entry.tag;
    const source=readFileSync(`drizzle/${name}.sql`,'utf8');
    const checksum=createHash('sha256').update(source).digest('hex');
    const existing=await client.execute({sql:'SELECT checksum FROM neurotech_migrations WHERE name=?',args:[name]});
    if(existing.rows.length){if(existing.rows[0].checksum!==checksum)throw Error(`Applied migration changed: ${name}`);continue;}
    await client.batch([
      ...source.split('--> statement-breakpoint').map(sql=>sql.trim()).filter(Boolean),
      {sql:'INSERT INTO neurotech_migrations (name,checksum,applied_at) VALUES (?,?,?)',args:[name,checksum,Date.now()]},
    ],'write');
    console.log(`Applied ${name}`);
  }
} finally { client.close(); }
