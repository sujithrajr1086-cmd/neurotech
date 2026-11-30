import { build } from 'esbuild';
import postgres from 'postgres';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

mkdirSync('outputs',{recursive:true});
await build({entryPoints:['server/supabase-db.ts'],bundle:true,platform:'node',format:'esm',packages:'external',outfile:'outputs/supabase-db-test.mjs'});
const {createPostgresBridge,postgresStatement}=await import(pathToFileURL(resolve('outputs/supabase-db-test.mjs')).href);
test('SQL adapter keeps quoted text and parameter values separate',()=>{
 assert.equal(postgresStatement("SELECT 'enquiries ?' FROM enquiries WHERE name=?"),"SELECT 'enquiries ?' FROM neurotech.enquiries WHERE name=$1");
 assert.equal(postgresStatement('INSERT OR IGNORE INTO enquiries (id) VALUES (?)'),'INSERT INTO neurotech.enquiries (id) VALUES ($1) ON CONFLICT DO NOTHING');
});
test('Supabase migration and application statements work inside a rollback-only transaction', {skip:!process.env.SUPABASE_DATABASE_URL},async()=>{
 const db=postgres(process.env.SUPABASE_DATABASE_URL,{ssl:'require',prepare:false,max:1,connect_timeout:10});
 const rollback=Object.assign(new Error('rollback'),{code:'QA_ROLLBACK'});
 try {
  await assert.rejects(db.begin(async tx=>{
   const exists=await tx.unsafe("SELECT 1 FROM information_schema.schemata WHERE schema_name='neurotech'");
   if(!exists.length) await tx.unsafe(readFileSync('supabase/migrations/001_portal.sql','utf8'));
   const bridge=createPostgresBridge(()=>tx);
   const id=crypto.randomUUID();
   await bridge.prepare('INSERT INTO auth_user(id,name,email,email_verified,created_at,updated_at) VALUES(?,?,?,1,?,?)').bind(id,'QA',id+'@example.test',Date.now(),Date.now()).run();
   await bridge.prepare("INSERT INTO student_enrolment(id,user_id,program,status,message,created_at,updated_at) VALUES(?,?,?,'pending',?,?,?) ON CONFLICT(user_id,program) DO UPDATE SET status='pending',message=excluded.message WHERE student_enrolment.status IN ('withdrawn','declined')").bind(id,id,'python','test',Date.now(),Date.now()).run();
   assert.equal((await bridge.prepare('SELECT event FROM enrolment_mail WHERE enrolment_id=?').bind(id).first()).event,'pending');
   await bridge.prepare("UPDATE student_enrolment SET status='approved' WHERE id=?").bind(id).run();
   assert.equal((await bridge.prepare('SELECT event FROM enrolment_mail WHERE enrolment_id=?').bind(id).all()).results.length,2);
   const rate="INSERT INTO enquiry_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count";
   await bridge.prepare(rate).bind(id,Date.now()).run();
   assert.equal((await bridge.prepare(rate).bind(id,Date.now()).first()).count,2);
   const statement='INSERT OR IGNORE INTO enquiries(id,kind,name,phone,email,program,payload,fingerprint,created_at,notification_status) VALUES(?,?,?,?,?,?,?,?,?,?)';
   const args=[id,'student','QA','0000000000',id+'@example.test','python','{}',id,Date.now(),'pending'];
   await bridge.prepare(statement).bind(...args).run();
   assert.equal((await bridge.prepare(statement).bind(...args).run()).meta.changes,0);
   const privacy=await tx.unsafe("SELECT has_schema_privilege('anon','neurotech','USAGE') AS anon, has_schema_privilege('authenticated','neurotech','USAGE') AS authenticated");
   assert.equal(privacy[0].anon,false); assert.equal(privacy[0].authenticated,false);
   await tx.unsafe('SET LOCAL ROLE authenticated');
   await assert.rejects(tx.unsafe('SELECT * FROM neurotech.enquiries'),{code:'42501'});
   throw rollback;
  }),e=>e===rollback);
 } finally { await db.end({timeout:2}); }
});
