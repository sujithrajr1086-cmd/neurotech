import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';

// Runs real application handlers and Better Auth against isolated, ephemeral D1.
// No production database, preview database, inbox, or external email service is used.
test('student account and portal security lifecycle', { timeout: 120000 }, async t => {
  const bundle = await build({ stdin: { contents: `import * as auth from './app/api/auth/[...all]/route.ts'; import * as portal from './app/api/portal/route.ts'; import * as admin from './app/api/admin/route.ts'; import * as operations from './app/api/admin/operations/route.ts'; export default {fetch(request) {const p=new URL(request.url).pathname; const route=p.startsWith('/api/auth/')?auth:p==='/api/admin'?admin:p==='/api/admin/operations'?operations:portal; return route[request.method]?.(request) || new Response('',{status:405});}};`, resolveDir: process.cwd() }, bundle:true, write:false, format:'esm', platform:'browser', conditions:['workerd','worker','browser'], external:['cloudflare:workers','node:*'], target:'es2022' });
  const mf = new Miniflare({ modules:[{type:'ESModule',path:'auth-test.mjs',contents:bundle.outputFiles[0].text}], compatibilityDate:'2026-05-15', compatibilityFlags:['nodejs_compat'], d1Databases:['DB'], bindings:{BETTER_AUTH_URL:'http://localhost:3000',BETTER_AUTH_SECRET:randomBytes(48).toString('hex'),AUTH_EMAIL_MODE:'local',PORTAL_ADMIN_EMAILS:'staff@example.test',NOTIFICATION_STAFF_EMAIL:'staff@example.test'} });
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB');
  for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) for(const statement of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean)) await db.prepare(statement).run();
  let ip=1;
  async function req(path,body,cookie='',headers={}) { return mf.dispatchFetch('http://localhost:3000'+path,{method:body===undefined?'GET':'POST',headers:{origin:'http://localhost:3000','content-type':'application/json','cf-connecting-ip':`192.0.2.${ip}`,cookie,...headers},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'}); }
  async function ok(response){const text=await response.text();assert.ok(response.ok,`${response.status}: ${text}`);return JSON.parse(text);}
  async function mailLink(email,subject){const row=await db.prepare('SELECT body FROM local_auth_mail WHERE recipient=? AND subject=? ORDER BY created_at DESC LIMIT 1').bind(email,subject).first();assert.ok(row);return row.body.match(/http:\/\/localhost:3000\/\S+/)[0];}
  async function create(email){ip++;await ok(await req('/api/auth/sign-up/email',{name:'Test Student',email,password:'Long-sample-password-123',callbackURL:'http://localhost:3000/login?verified=1'}));}
  async function verify(email){const link=await mailLink(email,'Verify your NeuroTech email');const r=await mf.dispatchFetch(link,{redirect:'manual'});assert.ok(r.status===302||r.ok,`verify ${r.status}`);}
  async function signin(email,password='Long-sample-password-123'){ip++;const r=await req('/api/auth/sign-in/email',{email,password});await ok(r.clone());const cookie=r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.ok(cookie.includes('session_token'));return cookie;}
  await t.test('anonymous and forged platform identity are rejected',async()=>{assert.equal((await req('/api/portal')).status,401);assert.equal((await req('/api/portal',undefined,'',{'oai-authenticated-user-id':'fake','oai-authenticated-user-email':'staff@example.test'})).status,401);});
  await create('student@example.test');
  await t.test('verification required, passwords hashed, wrong origin rejected',async()=>{assert.equal((await req('/api/auth/sign-in/email',{email:'student@example.test',password:'Long-sample-password-123'})).status,403);const row=await db.prepare('SELECT password FROM auth_account').first();assert.ok(row.password&&!row.password.includes('Long-sample'));assert.equal((await req('/api/auth/sign-in/email',{},'',{origin:'https://other.test'})).status,403);});
  await verify('student@example.test');
  const student=await signin('student@example.test');
  await t.test('student can save profile and request enrolment, but cannot self-approve',async()=>{await ok(await req('/api/portal',{action:'profile',phone:'9999999999',college:'Test College'},student));await ok(await req('/api/portal',{action:'request',program:'python',message:'Learn Python',status:'approved',userId:'someone-else'},student));const d=await ok(await req('/api/portal',undefined,student));assert.equal(d.enrolments.length,1);assert.equal(d.enrolments[0].status,'pending');assert.equal(d.profile.college,'Test College');assert.equal((await req('/api/admin',undefined,student)).status,403);assert.equal((await req('/api/portal',{action:'profile',phone:'',college:''},student,{origin:'https://other.test'})).status,403);});
  await create('other@example.test');await verify('other@example.test');const other=await signin('other@example.test');
  const d=await ok(await req('/api/portal',undefined,student));const enrollmentId=d.enrolments[0].id;
  await t.test('accounts are isolated and duplicate requests do not duplicate rows',async()=>{const x=await ok(await req('/api/portal',undefined,other));assert.equal(x.enrolments.length,0);assert.equal((await req('/api/portal',{action:'withdraw',id:enrollmentId},other)).status,409);await ok(await req('/api/portal',{action:'request',program:'python',message:''},student));assert.equal((await ok(await req('/api/portal',undefined,student))).enrolments.length,1);});
  await create('staff@example.test');await verify('staff@example.test');const staff=await signin('staff@example.test');
  await t.test('staff review gates access to resources',async()=>{await ok(await req('/api/admin',{action:'resource',program:'python',title:'Python study notes',kind:'material',url:'https://example.test/private-notes'},staff));assert.equal((await ok(await req('/api/portal',undefined,student))).resources.length,0);await ok(await req('/api/admin',{action:'review',id:enrollmentId,status:'approved'},staff));assert.equal((await ok(await req('/api/portal',undefined,student))).resources.length,1);assert.equal((await ok(await req('/api/portal',undefined,other))).resources.length,0);assert.equal((await req('/api/admin',{action:'review',id:enrollmentId,status:'declined'},staff)).status,409);});
  await t.test('revoking enrolment removes resource access immediately',async()=>{await ok(await req('/api/admin',{action:'revoke',id:enrollmentId},staff));const d=await ok(await req('/api/portal',undefined,student));assert.equal(d.enrolments[0].status,'revoked');assert.equal(d.resources.length,0);assert.equal((await req('/api/admin',{action:'revoke',id:enrollmentId},student)).status,403);});
  await t.test('notification events are durable, deduplicated and local-only',async()=>{
    const events=await db.prepare('SELECT * FROM enrolment_mail ORDER BY created_at').all();
    assert.equal(events.results.length,3);
    assert.deepEqual(events.results.map(r=>r.event),['pending','approved','revoked']);
    assert.ok(events.results.every(r=>r.status==='captured'));
    const id=events.results[0].id;
    await ok(await req('/api/admin/operations',{action:'retry',id},staff));
    const count=await db.prepare('SELECT count(*) AS n FROM local_auth_mail WHERE id=?').bind(`enrolment:${id}`).first();
    assert.equal(count.n,1);
    assert.equal((await req('/api/admin/operations?view=notifications',undefined,student)).status,403);
    assert.equal((await req('/api/admin/operations',{action:'retry',id},staff,{origin:'https://other.test'})).status,403);
    await db.prepare("UPDATE enrolment_mail SET status='failed', first_attempt_at=? WHERE id=?").bind(Date.now()-24*3600000,id).run();
    const retry=await ok(await req('/api/admin/operations',{action:'retry',id},staff));
    assert.equal(retry.delivery,'needs_review');
  });
  await t.test('staff enquiry inbox preserves notes and rejects stale edits and student access',async()=>{
    const id='11111111-1111-4111-8111-111111111111';
    await db.prepare("INSERT INTO enquiries (id,kind,name,phone,email,program,payload,fingerprint,created_at,notification_status) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(id,'college','QA Enquirer','9999999999','enquirer@example.test','python',JSON.stringify({message:'QA question',institution:'QA College',designation:'Coordinator',department:'CSE',studentCount:40,mode:'Online / Google Meet'}),'inbox-fixture',Date.now(),'not_configured').run();
    assert.equal((await req('/api/admin/operations')).status,401);
    assert.equal((await req('/api/admin/operations',undefined,student)).status,403);
    let inbox=await ok(await req('/api/admin/operations',undefined,staff));
    assert.equal(inbox.items[0].institution,'QA College');
    assert.equal(inbox.items[0].message,'QA question');
    await ok(await req('/api/admin/operations',{action:'enquiry',id,revision:0,status:'contacted',notes:'Call tomorrow'},staff));
    assert.equal((await req('/api/admin/operations',{action:'enquiry',id,revision:0,status:'resolved',notes:'stale'},staff)).status,409);
    inbox=await ok(await req('/api/admin/operations?status=contacted',undefined,staff));
    assert.equal(inbox.items[0].staff_notes,'Call tomorrow');
    assert.equal(inbox.items[0].revision,1);
    await ok(await req('/api/admin/operations',{action:'enquiry',id,revision:1,status:'resolved',notes:'Answered'},staff));
    assert.equal((await ok(await req('/api/admin/operations?status=resolved',undefined,staff))).items.length,1);
    assert.equal((await req('/api/admin/operations?page=-1',undefined,staff)).status,400);
  });
  await t.test('password reset revokes sessions and recovery token cannot be reused',async()=>{await ok(await req('/api/auth/request-password-reset',{email:'student@example.test',redirectTo:'http://localhost:3000/login?mode=reset'}));const link=await mailLink('student@example.test','Reset your NeuroTech password');const bounce=await mf.dispatchFetch(link,{redirect:'manual'});const token=new URL(bounce.headers.get('location')).searchParams.get('token');assert.ok(token);await ok(await req('/api/auth/reset-password',{token,newPassword:'New-sample-password-456'}));assert.equal((await req('/api/portal',undefined,student)).status,401);assert.equal((await req('/api/auth/reset-password',{token,newPassword:'Another-password-456'})).status,400);const current=await signin('student@example.test','New-sample-password-456');await ok(await req('/api/auth/sign-out',{},current));assert.equal((await req('/api/portal',undefined,current)).status,401);});
  await t.test('login rate limit is enforced',async()=>{ip=100;let response;for(let i=0;i<7;i++) response=await req('/api/auth/sign-in/email',{email:'none@example.test',password:'wrong-password-123'});assert.equal(response.status,429);});
});


