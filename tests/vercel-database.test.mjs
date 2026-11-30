import { build } from 'esbuild';
import { createClient } from '@libsql/client';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

test('Vercel libSQL bridge preserves auth, SQLite triggers and atomic writes', async () => {
  mkdirSync('outputs',{recursive:true});
  const outfile='outputs/vercel-db-test.mjs';
  await build({stdin:{contents:"export {createDatabaseBridge} from './server/vercel-bindings'; export {createStudentAuth} from './app/auth-core';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',packages:'external',outfile});
  const {createDatabaseBridge,createStudentAuth}=await import(pathToFileURL(resolve(outfile)).href);
  const client=createClient({url:':memory:'});
  try {
    for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) {
      await client.batch(readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean),'write');
    }
    const db=createDatabaseBridge(()=>client);
    let verification;
    const auth=createStudentAuth(db,'http://localhost:3000',randomBytes(48).toString('hex'),async mail=>{verification=mail.text.match(/http:\/\/localhost:3000\/\S+/)[0];});
    const request=(path,body,cookie='')=>auth.handler(new Request('http://localhost:3000/api/auth/'+path,{method:'POST',headers:{origin:'http://localhost:3000','content-type':'application/json',cookie,'cf-connecting-ip':'192.0.2.1'},body:JSON.stringify(body)}));
    const credentials={email:'bridge@example.test',password:'Bridge-local-test-password-123'};
    assert.equal((await request('sign-up/email',{...credentials,name:'Bridge QA'})).status,200);
    assert.equal((await request('sign-in/email',credentials)).status,403);
    await auth.handler(new Request(verification));
    const signIn=await request('sign-in/email',credentials);
    assert.equal(signIn.status,200);
    const cookie=signIn.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ');
    const session=await auth.api.getSession({headers:new Headers({cookie})});
    assert.equal(session.user.email,credentials.email);
    await db.prepare("INSERT INTO student_enrolment (id,user_id,program,status,message,created_at,updated_at) VALUES (?,?,?,'pending','',?,?)").bind('bridge-enrolment',session.user.id,'python',Date.now(),Date.now()).run();
    assert.equal((await db.prepare('SELECT event FROM enrolment_mail').first()).event,'pending');
    assert.equal((await db.prepare('SELECT id, program FROM student_enrolment').raw())[0][1],'python');
    await assert.rejects(db.batch([db.prepare("UPDATE student_enrolment SET status='approved' WHERE id='bridge-enrolment'"),db.prepare('INSERT INTO nonexistent_table VALUES (1)')]));
    assert.equal((await db.prepare('SELECT status FROM student_enrolment').first()).status,'pending');
    assert.equal((await db.prepare('SELECT count(*) AS n FROM enrolment_mail').first()).n,1);
    await request('sign-out',{},cookie);
    assert.equal(await auth.api.getSession({headers:new Headers({cookie})}),null);
  } finally { client.close(); }
});
