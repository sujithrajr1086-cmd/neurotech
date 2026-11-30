import postgres from 'postgres';

let db;
try {
  const project = new URL(process.env.SUPABASE_URL);
  const connection = new URL(process.env.SUPABASE_DATABASE_URL);
  if (project.hostname !== 'zulittkvgvivtpfirccb.supabase.co' || !connection.username.endsWith('.zulittkvgvivtpfirccb')) {
    throw Object.assign(new Error(), { code: 'PROJECT_MISMATCH' });
  }
  db = postgres(connection.toString(), { ssl: 'require', prepare: false, max: 1, connect_timeout: 10 });
  await db.unsafe('select 1 as connected');
  const tables = await db.unsafe("select count(*)::int as count from information_schema.tables where table_schema = 'neurotech'");
  console.log('Supabase database connection verified.');
  console.log('Existing NeuroTech tables:', tables[0].count);
} catch (error) {
  // Driver errors can contain connection strings: report only a bounded code.
  console.error('Supabase check failed:', /^[A-Z0-9_]{1,40}$/i.test(error.code || '') ? error.code : 'CONNECTION_ERROR');
  process.exitCode = 1;
} finally {
  if (db) await db.end({ timeout: 2 });
}
