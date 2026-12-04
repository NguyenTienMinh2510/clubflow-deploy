import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const source=execFileSync('git',['show','156bc53840aeecd8e39ed12d6b96f45e48f716f2:docs/api/07-results.md'],{encoding:'utf8'});
const block=[...source.matchAll(/```http\s*\n([\s\S]*?)```/g)].map(m=>m[1]).find(b=>b.startsWith('PUT /api/executive/campaigns/sab-2026/interview-setup'));
assert.ok(block);const body=JSON.parse(block.split(/\r?\n\r?\n/).at(-1).trim());
assert.equal(body.interviewWindows.find(w=>w.id==='w-1140').end,'2026-11-07T12:00:00+07:00');
const {startTestServer,login,send}=await import(pathToFileURL(process.env.REVIEW_BACKEND+'/server/test/helpers.js'));
const srv=await startTestServer();try{
 const token=await login(srv,'exec'),path='/api/executive/campaigns/sab-2026/interview-setup';
 assert.equal((await send(srv,'POST','/api/executive/campaigns/sab-2026/close-applications',{token,body:{}})).status,200);
 const before=await send(srv,'GET',path,{token});const bad=structuredClone(body);bad.interviewWindows.find(w=>w.id==='w-1140').end='2026-10-20T10:00:00+07:00';
 const refused=await send(srv,'PUT',path,{token,body:bad});assert.equal(refused.status,400);assert.deepEqual((await send(srv,'GET',path,{token})).body,before.body);
 const accepted=await send(srv,'PUT',path,{token,body});assert.equal(accepted.status,200);
 assert.deepEqual(accepted.body.setup.interviewWindows,before.body.setup.interviewWindows);
 assert.equal(accepted.body.setup.assignments.find(a=>a.interviewerId==='u-int-events').availability[0].end,'2026-11-07T11:20:00+07:00');
 const missing=await send(srv,'PATCH','/api/applications/A12/screening',{token,body:{status:'shortlisted'}});assert.equal(missing.status,404);
 const receipt={contractHead:'156bc53840aeecd8e39ed12d6b96f45e48f716f2',runtimeHead:process.env.REVIEW_HEAD,oldPayloadStatus:refused.status,oldPayloadFields:refused.body.error.fields,fixedPayloadStatus:accepted.status,canonicalWindowsPreserved:true,availabilityExtended:true,route04Status:missing.status,fullStandaloneAcceptance:false};
 writeFileSync(process.env.REVIEW_OUTPUT,JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await srv.close();}
