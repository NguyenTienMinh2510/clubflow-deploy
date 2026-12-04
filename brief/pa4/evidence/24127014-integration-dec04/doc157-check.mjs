import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const root=process.env.REVIEW_BACKEND;
const {startTestServer,login,send}=await import(pathToFileURL(root+'/server/test/helpers.js'));
const {seed}=await import(pathToFileURL(root+'/server/src/seed.js'));
const srv=await startTestServer();const checks=[];
try{
 const token=await login(srv,'exec');const path='/api/campaigns/sab-2026/schedule';
 const generate=()=>send(srv,'POST',path+'/generate',{token,body:{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20}});
 let res=await generate();assert.equal(res.status,201);
 const rows=res.body.schedule.rows;
 assert.equal(rows.filter(r=>r.status==='proposed').length,7);assert.equal(rows.find(r=>r.applicationId==='A08').status,'unassigned');
 assert.ok(!rows.some(r=>['A12','A13'].includes(r.applicationId)));
 checks.push({rule:'R5',status:res.status,proposed:7,unassigned:'A08',reason:rows.find(r=>r.applicationId==='A08').reason});
 res=await send(srv,'PATCH',path,{token,body:{rows:[{applicationId:'A02',start:'2026-11-07T09:20:00+07:00',interviewerId:'u-int-comms',roomId:'r-b'}]}});
 assert.equal(res.status,200);for(const id of ['A01','A02'])assert.equal(res.body.schedule.rows.find(r=>r.applicationId===id).status,'conflict');
 checks.push({rule:'R6',status:200,rows:res.body.schedule.rows.filter(r=>['A01','A02'].includes(r.applicationId)).map(r=>({id:r.applicationId,status:r.status,reason:r.reason}))});
 await seed();await generate();res=await send(srv,'POST',path+'/confirm',{token});assert.equal(res.status,409);
 const expected='Cannot confirm: the campaign still accepts applications; A12 (Mai Phương Thảo) is still Pending Review; A13 (Lý Gia Hân) is still Pending Review; A08 (Hoàng Thảo Vy) is Unassigned.';
 assert.equal(res.body.error.message,expected);checks.push({rule:'R7',status:409,message:expected});
 const cors=await fetch(srv.url+'/api/auth/me',{headers:{Origin:'http://attacker.example'}});assert.equal(cors.status,401);assert.equal(cors.headers.get('access-control-allow-origin'),null);
 checks.push({rule:'S3',status:401,corsHeader:null});
 const receipt={documentHead:'240a20b9e69a88cf289e4d3c5e6d3052b81081bc',runtimeHead:process.env.REVIEW_HEAD,checks,limits:'R8 standalone contract runtime still depends on route04; TODO rows are not accepted as implemented'};
 writeFileSync(process.env.REVIEW_OUTPUT,JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await srv.close();}
