import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

mkdirSync('outputs',{recursive:true});
await build({stdin:{contents:"export {GET,POST} from './app/api/auth/[...all]/route'; export {getStudentAuth} from './server/supabase-auth';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',packages:'external',outfile:'outputs/supabase-auth-test.mjs',plugins:[{
 name:'isolated-supabase',setup(b){
  b.onResolve({filter:/student-auth$/},()=>({path:resolve('server/supabase-auth.ts')}));
  b.onResolve({filter:/supabase-db$/},()=>({path:'db',namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
   const DB={prepare(){return {bind(){return this},async first(){return {count:1}},async run(){return {}}}}};
   export const env={DB}; export function postgresClient(){return {async unsafe(){return []}}};
  `}));
 }}]});
const auth=await import(pathToFileURL(resolve('outputs/supabase-auth-test.mjs')).href);
test('Supabase auth API contract and recovery/session security',async t=>{
 const oldFetch=globalThis.fetch;
 const keys=['APP_URL','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_AUTH_EMAIL_READY','NEUROTECH_RUNTIME'];
 const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 Object.assign(process.env,{NEUROTECH_RUNTIME:'supabase',APP_URL:'https://portal.example.test',SUPABASE_URL:'https://auth.example.test',SUPABASE_PUBLISHABLE_KEY:'test-publishable-key',SUPABASE_AUTH_EMAIL_READY:'true'});
 const user={id:'10000000-0000-4000-8000-000000000001',email:'student@example.test',email_confirmed_at:new Date().toISOString(),user_metadata:{name:'Student'},aud:'authenticated',created_at:new Date().toISOString()};
 const jwt=[{alg:'HS256',typ:'JWT'},{sub:user.id,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600,session_id:'20000000-0000-4000-8000-000000000001'},'signature'].map(v=>Buffer.from(typeof v==='string'?v:JSON.stringify(v)).toString('base64url')).join('.');
 const session={access_token:jwt,refresh_token:'test-refresh',expires_in:3600,token_type:'bearer',user};
 const calls=[];
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(typeof url==='string'?url:url.url || url.toString());
  assert.equal(u.origin,'https://auth.example.test');
  calls.push({path:u.pathname,method:options.method,body:options.body});
  if(u.pathname.endsWith('/token')) return Response.json(session);
  if(u.pathname.endsWith('/user')) return Response.json(user);
  if(u.pathname.endsWith('/verify')) return Response.json(session);
  if(u.pathname.endsWith('/logout')) return new Response(null,{status:204});
  return Response.json({});
 };
 const post=(path,body,origin='https://portal.example.test',cookie='')=>auth.POST(new Request('https://portal.example.test/api/auth/'+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify(body)}));
 try {
  await t.test('rejects foreign origin before contacting authentication provider',async()=>{
   const count=calls.length; assert.equal((await post('sign-in/email',{},'https://foreign.example.test')).status,403);assert.equal(calls.length,count);
  });
  await t.test('accepts canonical Host behind Next internal URL but rejects a foreign Host',async()=>{
   const headers={host:'portal.example.test',origin:'https://portal.example.test','content-type':'application/json'};
   const request=host=>new Request('http://localhost:3000/api/auth/sign-in/email',{method:'POST',headers:{...headers,host},body:'{}'});
   assert.equal((await auth.POST(request('portal.example.test'))).status,400);
   assert.equal((await auth.POST(request('foreign.example.test'))).status,403);
  });
  await t.test('blocks account email flows until configured',async()=>{
   process.env.SUPABASE_AUTH_EMAIL_READY='false';assert.equal((await post('sign-up/email',{})).status,503);process.env.SUPABASE_AUTH_EMAIL_READY='true';
  });
  await t.test('rejects weak signup and invalid recovery tokens',async()=>{
   assert.equal((await post('sign-up/email',{email:user.email,name:'Student',password:'short'})).status,400);
   assert.equal((await post('reset-password',{token:'bad',newPassword:'long-enough-password'})).status,400);
  });
  let cookies;
  await t.test('sign-in sets secure HttpOnly cookies and honours remember choice',async()=>{
   const r=await post('sign-in/email',{email:user.email,password:'long-enough-password',rememberMe:true});
   assert.equal(r.status,200);const headers=r.headers.getSetCookie();
   assert.ok(headers.some(v=>v.includes('HttpOnly')&&v.includes('Secure')&&v.includes('Max-Age=604800')));
   cookies=headers.map(v=>v.split(';')[0]).join('; ');
   const short=await post('sign-in/email',{email:user.email,password:'long-enough-password',rememberMe:false});
   assert.ok(short.headers.getSetCookie().filter(v=>!v.includes('Max-Age=0')).every(v=>!v.includes('Max-Age=')));
  });
  await t.test('rejects a valid provider JWT when its server session was revoked',async()=>{
   assert.equal(await auth.getStudentAuth().api.getSession({headers:new Headers({cookie:cookies})}),null);
  });
  await t.test('recovery verifies token and revokes sessions without exposing recovery cookies',async()=>{
   const start=calls.length;
   const r=await post('reset-password',{token:'a'.repeat(64),newPassword:'updated-long-password'});
   assert.equal(r.status,200);
   const seen=calls.slice(start);assert.ok(seen.some(c=>c.path.endsWith('/verify')));assert.ok(seen.some(c=>c.path.endsWith('/user')&&c.method==='PUT'));assert.ok(seen.some(c=>c.path.endsWith('/logout')));
   assert.ok(r.headers.getSetCookie().every(v=>!v.includes('base64-')));
  });
 } finally { globalThis.fetch=oldFetch;for(const k of keys) {if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];} }
});
