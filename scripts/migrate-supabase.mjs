import postgres from 'postgres';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

let db;
try {
 const url = new URL(process.env.SUPABASE_DATABASE_URL);
 if (!url.username.endsWith('.zulittkvgvivtpfirccb')) throw Object.assign(new Error(),{code:'PROJECT_MISMATCH'});
 db = postgres(url.toString(),{ssl:'require',prepare:false,max:1,connect_timeout:10});
 await db.begin(async tx => {
  await tx.unsafe('SELECT pg_advisory_xact_lock(1791305152)');
  await tx.unsafe('CREATE TABLE IF NOT EXISTS public.neurotech_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
  await tx.unsafe('ALTER TABLE public.neurotech_migrations ENABLE ROW LEVEL SECURITY');
  await tx.unsafe('REVOKE ALL ON public.neurotech_migrations FROM PUBLIC, anon, authenticated');
  for (const name of readdirSync('supabase/migrations').filter(n => n.endsWith('.sql')).sort()) {
   const source=readFileSync(`supabase/migrations/${name}`,'utf8');
   const hash=createHash('sha256').update(source).digest('hex');
   const rows=await tx.unsafe('SELECT checksum FROM public.neurotech_migrations WHERE name=$1',[name]);
   if(rows.length) { if(rows[0].checksum!==hash) throw Object.assign(new Error(),{code:'MIGRATION_CHANGED'}); continue; }
   await tx.unsafe(source);
   await tx.unsafe('INSERT INTO public.neurotech_migrations(name,checksum) VALUES($1,$2)',[name,hash]);
   console.log('Prepared migration:',name);
  }
 });
 console.log('Supabase migrations committed.');
} catch(error) {
 console.error('Migration failed; transaction rolled back. Code:', /^[A-Z0-9_]{1,40}$/i.test(error.code || '') ? error.code : 'MIGRATION_ERROR'); process.exitCode=1;
} finally { if(db) await db.end({timeout:2}); }
