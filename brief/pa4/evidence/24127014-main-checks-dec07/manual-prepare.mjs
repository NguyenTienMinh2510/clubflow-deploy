// Prepare two synthetic databases and localhost APIs; sends no student-designated manual case.
import {createRequire} from 'node:module';
import {execFileSync,spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdirSync,writeFileSync,openSync,existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createServer} from 'node:net';
const root=process.cwd(),out=join(process.env.LOCALAPPDATA,'clubflow-manual-dec07');mkdirSync(out,{recursive:true});
const {Client}=createRequire(root+'/server/package.json')('pg');
const admin=new Client({connectionString:process.env.MANUAL_DATABASE_ADMIN});await admin.connect();
const result=existsSync(join(out,'session.json'))?JSON.parse(readFileSync(join(out,'session.json'),'utf8')):{head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),humanCasesExecuted:false};
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
try{for(const kind of ['open','confirmed']){
 if(result[kind+'Base'])continue;
 const db='anh_manual_dec07_'+kind;
 if(!(await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[db])).rowCount)await admin.query('CREATE DATABASE '+db);
 else {const checkUrl=new URL(process.env.MANUAL_DATABASE_ADMIN);checkUrl.pathname='/'+db;const check=new Client({connectionString:checkUrl.href});await check.connect();try{if((await check.query("SELECT 1 FROM pg_tables WHERE schemaname='public'")).rowCount)throw Error('Existing database has tables; refusing to reseed.');}finally{await check.end();}}
 const url=new URL(process.env.MANUAL_DATABASE_ADMIN);url.pathname='/'+db;
 const ap=await port(),env={...process.env,DATABASE_URL:url.href,JWT_SECRET:randomBytes(32).toString('hex'),UPLOAD_DIR:join(out,kind+'-uploads'),PORT:String(ap),REVIEW_BACKEND:root};
 if(kind==='open')execFileSync(process.execPath,['src/seed.js'],{cwd:root+'/server',env,windowsHide:true});
 else {const setup=join(out,'confirmed-setup.mjs');writeFileSync(setup,"import{pathToFileURL}from'node:url';const r=process.env.REVIEW_BACKEND;const h=await import(pathToFileURL(r+'/server/test/helpers.js'));const f=await import(pathToFileURL(r+'/server/test/application-state.js'));const s=await h.startTestServer();try{await f.prepareSchedule(s)}finally{await s.close()}");execFileSync(process.execPath,[setup],{cwd:root,env,windowsHide:true});}
 const log=openSync(join(out,kind+'.log'),'a');const child=spawn(process.execPath,['src/server.js'],{cwd:root+'/server',env,detached:true,windowsHide:true,stdio:['ignore',log,log]});child.unref();
 const base='http://127.0.0.1:'+ap;let ready=false;for(let i=0;i<150;i++){try{if((await fetch(base+'/api/campaigns')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error(kind+' API not ready');
 result[kind+'Base']=base;result[kind+'Pid']=child.pid;
}}finally{await admin.end();writeFileSync(join(out,'session.json'),JSON.stringify(result,null,2));}
console.log(JSON.stringify(result));
