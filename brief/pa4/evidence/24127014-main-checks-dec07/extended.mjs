import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.env.REVIEW_BACKEND;
const {startTestServer,login,send}=await import(pathToFileURL(root+'/server/test/helpers.js'));
const {prepareSchedule}=await import(pathToFileURL(root+'/server/test/application-state.js'));
const {pool}=await import(pathToFileURL(root+'/server/src/db.js'));
const {seed}=await import(pathToFileURL(root+'/server/src/seed.js'));
const srv=await startTestServer(),checks=[];
async function snapshot(){const tables=(await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows;const state={};for(const {tablename}of tables){assert.match(tablename,/^[a-z_]+$/);state[tablename]=(await pool.query('SELECT to_jsonb(t) AS row FROM "'+tablename+'" t ORDER BY to_jsonb(t)::text')).rows;}return{state,files:readdirSync(process.env.UPLOAD_DIR).sort().map(name=>({name,hash:createHash('sha256').update(readFileSync(process.env.UPLOAD_DIR+'/'+name)).digest('hex')}))};}
const record=name=>checks.push({name,passed:true});
try{
 const tokens={};for(const n of ['exec','studentA','studentB','int-content','int-comms'])tokens[n]=await login(srv,n);
 async function denied(method,path,token,body,expected=403){const before=await snapshot();const r=await send(srv,method,path,{token,body});assert.equal(r.status,expected,path);assert.deepEqual(await snapshot(),before);}
 await denied('GET','/api/applications/A01',tokens.studentB);await denied('GET','/api/applications/A01/cv',undefined,undefined,401);await denied('PATCH','/api/applications/A01/note',tokens.studentA,{note:'forbidden'});record('S4 application ownership/auth/write denials preserve every public table and upload hash');
 const base='/api/applications?campaignId=sab-2026';
 const injection=await send(srv,'GET',base+'&q='+encodeURIComponent("' OR 1=1 --"),{token:tokens.exec});assert.equal(injection.status,200);assert.deepEqual(injection.body.applications,[]);
 const before=await snapshot();const bad=await send(srv,'GET',base+'&sort='+encodeURIComponent('name;DROP TABLE applications'),{token:tokens.exec});assert.equal(bad.status,400);assert.deepEqual(await snapshot(),before);
 const normal=await send(srv,'GET',base+'&q='+encodeURIComponent('Nguyễn Hoài An'),{token:tokens.exec});assert.equal(normal.status,200);assert.deepEqual(normal.body.applications.map(a=>a.id).sort(),['A01','A02']);record('S1 route04 injection and invalid sort are safe with normal search control');
 const pdf=readFileSync(root+'/mock/data/cv.pdf');
 async function upload(bytes){const f=new FormData();for(const[k,v]of Object.entries({campaignId:'sab-2026',positionId:'p-content',email:'studentb@clubflow.test',phone:'0901234511',statement:'Synthetic review application.',windowIds:JSON.stringify(['w-0900','w-0920','w-0940'])}))f.append(k,v);f.append('cv',new Blob([bytes],{type:'application/octet-stream'}),'../../index.js');const r=await fetch(srv.url+'/api/applications',{method:'POST',headers:{Authorization:'Bearer '+tokens.studentB},body:f});return{status:r.status,body:await r.json()};}
 const old=await snapshot();assert.equal((await upload(Buffer.from('<html>bad</html>'))).status,400);assert.deepEqual(await snapshot(),old);assert.equal((await upload(pdf)).status,201);const files=readdirSync(process.env.UPLOAD_DIR);assert.ok(files.some(n=>/^[a-f0-9-]{36}\.pdf$/i.test(n)));record('S5 bytes-only policy rejects HTML atomically, accepts real PDF with traversal name and octet-stream as UUID');
 await seed();await prepareSchedule(srv);
 const route='/api/interviews/I-A01/assessment';await denied('GET',route,tokens['int-comms']);await denied('POST',route,tokens['int-comms'],{comment:'forbidden'});await denied('POST',route,tokens.studentA,{comment:'forbidden'});await denied('POST',route,tokens.exec,{comment:'forbidden'});record('S4 assessment reads/writes require actual assignment and preserve every public table/upload');
 assert.deepEqual((await send(srv,'GET',route,{token:tokens['int-content']})).body,{assessment:null});
 await denied('POST',route,tokens['int-content'],{comment:'   '},400);
 const valid=await send(srv,'POST',route,{token:tokens['int-content'],body:{comment:'Independent review.',scores:{fit:4},recommendation:'pass'}});assert.equal(valid.status,201);assert.equal(valid.body.assessment.interviewerId,'u-int-content');assert.equal(valid.body.assessment.comment,'Independent review.');
 await denied('POST',route,tokens['int-content'],{comment:'replace'},409);assert.deepEqual((await send(srv,'GET',route,{token:tokens.exec})).body,valid.body);record('R8 confirmed assessment validation, valid submission, authorized read and duplicate immutability');
}finally{writeFileSync(process.env.REVIEW_OUTPUT,JSON.stringify({head:process.env.REVIEW_HEAD,checks,humanExecution:false,fullPublicTableSnapshots:true},null,2));await srv.close();}
console.log(JSON.stringify({checks:checks.length}));

