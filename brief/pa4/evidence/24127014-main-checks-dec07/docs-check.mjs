import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=process.env.REVIEW_BACKEND,out=process.env.REVIEW_OUTPUT;
const {seed}=await import(pathToFileURL(root+'/server/src/seed.js'));
const {pool}=await import(pathToFileURL(root+'/server/src/db.js'));
const {createApp}=await import(pathToFileURL(root+'/server/src/app.js'));
mkdirSync(out,{recursive:true});
const doc=execFileSync('git',['show','fe28ab2e605814e157ed6f52d6d1abc4ffa45c99:BACKEND.md'],{cwd:root,encoding:'utf8'});
const sections=doc.split(/(?=^### )/m).filter(s=>/^### (R[1-7]|S[1345])\b/.test(s));
const rows=[];
try{for(const section of sections){
 const id=section.match(/^### (\w+)/)[1],file='review189-'+id+'.md';
 // Temporary untracked review input; existing checker remains unchanged.
 writeFileSync(root+'/docs/api/'+file,section.split(/^## /m)[0]);
 await seed();const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 try{const child=spawn(process.execPath,[root+'/tools/contract-check.mjs','--repo',root,'--only',file,'--base','http://127.0.0.1:'+server.address().port,'--json',out+'/'+id+'.json'],{cwd:root,env:process.env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let log='';child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);const code=await new Promise(r=>child.once('exit',r));writeFileSync(out+'/'+id+'.txt',log);rows.push({id,code});
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
 }}finally{await pool.end();writeFileSync(out+'/summary.json',JSON.stringify(rows,null,2));}
console.log(JSON.stringify(rows));if(rows.some(r=>r.code))process.exitCode=1;
