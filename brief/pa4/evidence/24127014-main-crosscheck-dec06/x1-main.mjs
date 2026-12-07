// AI-assisted candidate probe, not the student's required human assertion or final-main cross-check.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const root = process.env.REVIEW_BACKEND;
const { startTestServer, login, send } = await import(pathToFileURL(root + '/server/test/helpers.js'));
const { pool } = await import(pathToFileURL(root + '/server/src/db.js'));
const { seed } = await import(pathToFileURL(root + '/server/src/seed.js'));
const pdf = readFileSync(root + '/mock/data/cv.pdf');
const checks = [];
const srv = await startTestServer();
const receipt = { head: process.env.REVIEW_HEAD, candidateOnly: false, integratedMainResourceChecks: true, humanContribution: false,
  finalMainAcceptance: false, assessmentCoverage: false, checks };
async function snapshot() {
  const applications = (await pool.query('SELECT * FROM applications ORDER BY id')).rows;
  const windows = (await pool.query('SELECT * FROM application_windows ORDER BY application_id, window_id')).rows;
  const files = readdirSync(process.env.UPLOAD_DIR).sort().map(name => ({ name,
    sha256: createHash('sha256').update(readFileSync(resolve(process.env.UPLOAD_DIR,name))).digest('hex') }));
  return { applications, windows, files };
}
function record(name) { checks.push({ name, passed: true }); }
try {
  const tokens = {};
  for (const name of ['exec', 'studentA', 'studentB', 'int-content', 'int-comms']) tokens[name] = await login(srv, name);
  const get = (id, token = tokens.exec) => send(srv, 'GET', '/api/applications/' + id, { token });
  const list = () => send(srv, 'GET', '/api/applications?campaignId=sab-2026&pageSize=50', { token: tokens.exec });
  const beforeList = await list(); assert.equal(beforeList.status, 200, JSON.stringify(beforeList.body));
  const originalIds = beforeList.body.applications.map(a => a.id).sort();
  const fileNames = () => readdirSync(process.env.UPLOAD_DIR).sort();
  const initialFiles = fileNames();
  async function submit({ positionId = 'p-content', statement = 'I would like to contribute to this team.',
    windows = ['w-0900','w-0920','w-0940'], bytes = pdf, type = 'application/pdf', name = 'sample.pdf', token = tokens.studentB } = {}) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ campaignId: 'sab-2026', positionId,
      email: 'studentb@clubflow.test', phone: '+84 901 234 511', statement,
      windowIds: JSON.stringify(windows), applicantId: 'u-studenta', role: 'executive' })) form.append(key, value);
    form.append('cv', new Blob([bytes], { type }), name);
    const res = await fetch(srv.url + '/api/applications', { method:'POST', headers:{ Authorization:'Bearer ' + token }, body:form });
    return { status:res.status, body:await res.json() };
  }
  for (const [label, change, field] of [
    ['HTML disguised as PDF', { bytes:Buffer.from('<html>not pdf</html>') }, 'cv'],
    ['file above 5 MB', { bytes:Buffer.concat([Buffer.from('%PDF-'),Buffer.alloc(5242881-5)]) }, 'cv'],
    ['301-word statement', { statement:Array(301).fill('word').join(' ') }, 'statement'],
    ['foreign availability', { windows:['w-0900','w-0920','outside-window'] }, 'windowIds'],
  ]) {
    const stateBefore = await snapshot();
    const res = await submit(change); assert.equal(res.status,400,label);
    assert.ok(Object.keys(res.body.error.fields).some(k=>k.startsWith(field)),label);
    assert.deepEqual((await list()).body.applications.map(a=>a.id).sort(),originalIds,label+' database');
    assert.deepEqual(fileNames(),initialFiles,label+' files');
    assert.deepEqual(await snapshot(),stateBefore,label+' full application/window rows and file hashes'); record('R2/S5: '+label+' preserves full application/window rows and file hashes');
  }
  const duplicate = await submit({ positionId:'p-events' }); assert.equal(duplicate.status,409);
  assert.deepEqual(fileNames(),initialFiles); record('R3: seeded duplicate is 409 without a file');
  const first = await submit({ statement:Array(300).fill('word').join(' '), name:'../../x1-escape-proof.pdf' });
  assert.equal(first.status,201); assert.equal(first.body.application.applicantId,'u-studentb');
  assert.ok(!fileNames().includes('x1-escape-proof.pdf'));
  assert.equal(existsSync(resolve(process.env.UPLOAD_DIR,'../../x1-escape-proof.pdf')),false);
  record('R2/S4/S5: 300 words allowed, identity token-owned and upload server-named');
  const filesAfterFirst = fileNames(); assert.equal((await submit()).status,409);
  assert.deepEqual(fileNames(),filesAfterFirst); record('R3: repeat submission changes no files');
  const second = await submit({ positionId:'p-comms' }); assert.equal(second.status,201);
  assert.notEqual(first.body.application.id,second.body.application.id); record('R3: a second position is allowed');
  const id1=first.body.application.id,id2=second.body.application.id;
  const untouched=(await get(id2)).body;
  assert.equal((await send(srv,'PATCH','/api/applications/'+id1+'/screening',{token:tokens.exec,body:{status:'shortlisted'}})).status,200);
  assert.deepEqual((await get(id2)).body,untouched); record('R4: real submitted-to-shortlisted transition leaves the same applicant’s other new application unchanged');
  const a02=(await get('A02')).body;
  assert.equal((await send(srv,'PATCH','/api/applications/A01/screening',{token:tokens.exec,body:{status:'shortlisted'}})).status,200);
  assert.deepEqual((await get('A02')).body,a02); record('R4: A01 same-target retry preserves A02 (seed already Shortlisted)');
  const note='X1_PREMERGE_PRIVATE_NOTE';
  assert.equal((await send(srv,'PATCH','/api/applications/A01/note',{token:tokens.exec,body:{note}})).status,200);
  assert.deepEqual((await get('A02')).body,a02);
  const own=await get('A01',tokens.studentA); assert.equal(own.status,200);
  assert.equal('note' in own.body.application,false); assert.equal(JSON.stringify(own.body).includes(note),false);
  record('R4/S4: A01 note is separate from A02 and absent from applicant detail');
  for (const [name,method,path,token,body,expected] of [
    ['studentB detail','GET','/api/applications/A01',tokens.studentB,undefined,403],
    ['studentB CV','GET','/api/applications/A01/cv',tokens.studentB,undefined,403],
    ['anonymous CV','GET','/api/applications/A01/cv',undefined,undefined,401],
    ['unassigned interviewer CV','GET','/api/applications/A01/cv',tokens['int-comms'],undefined,403],
    ['applicant screening','PATCH','/api/applications/A12/screening',tokens.studentA,{status:'shortlisted'},403],
    ['applicant note','PATCH','/api/applications/A01/note',tokens.studentA,{note:'forbidden'},403],
  ]) { assert.equal((await send(srv,method,path,{token,body})).status,expected,name); record('S4: '+name+' denied'); }
  assert.equal((await send(srv,'POST','/api/executive/campaigns/sab-2026/close-applications',{token:tokens.exec,body:{}})).status,200);
  assert.equal((await submit({positionId:'p-events',token:tokens.studentA})).status,409);
  record('R2: closed intake refuses a nonduplicate');
  // Separate fresh-seed phase: build Confirmed state through real APIs, without SQL fixture edits.
  await seed();
  for (const [id,status] of [['A12','shortlisted'],['A13','rejected']]) assert.equal((await send(srv,'PATCH','/api/applications/'+id+'/screening',{token:tokens.exec,body:{status}})).status,200);
  assert.equal((await send(srv,'POST','/api/executive/campaigns/sab-2026/close-applications',{token:tokens.exec,body:{}})).status,200);
  const setupPath='/api/executive/campaigns/sab-2026/interview-setup';
  const setup=(await send(srv,'GET',setupPath,{token:tokens.exec})).body.setup;
  const setupBody=Object.fromEntries(['interviewDate','interviewWindows','slotMinutes','roomIds','assignments'].map(k=>[k,setup[k]]));
  setupBody.assignments.find(a=>a.interviewerId==='u-int-events').availability[0].end='2026-11-07T11:20:00+07:00';
  assert.equal((await send(srv,'PUT',setupPath,{token:tokens.exec,body:setupBody})).status,200);
  const schedule='/api/campaigns/sab-2026/schedule';
  assert.equal((await send(srv,'POST',schedule+'/generate',{token:tokens.exec,body:{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20}})).status,201);
  assert.equal((await send(srv,'POST',schedule+'/confirm',{token:tokens.exec})).status,200);
  const cv=await fetch(srv.url+'/api/applications/A01/cv',{headers:{Authorization:'Bearer '+tokens['int-content']}});
  assert.equal(cv.status,200); assert.match(cv.headers.get('content-type'),/application\/pdf/);
  assert.ok(Buffer.from(await cv.arrayBuffer()).subarray(0,5).equals(Buffer.from('%PDF-')));
  assert.equal((await send(srv,'GET','/api/applications/A01/cv',{token:tokens['int-comms']})).status,403);
  record('S4/S5: only assigned Confirmed interviewer receives the actual PDF');
  assert.equal((await send(srv,'PATCH','/api/applications/A01/note',{token:tokens.exec,body:{note:'locked'}})).status,409);
  record('R7: Confirmed locks application notes');
  receipt.refusalSnapshotCoverage = { cases: 4, tables: ['applications','application_windows'], allColumns: true, fileSHA256: true, s4Denials: 'status-only; no full-state-invariance claim' };
  receipt.completed=true; console.log(JSON.stringify({completed:true,checks:checks.length,candidateOnly:false}));
} catch(error) { receipt.completed=false;receipt.error=String(error);throw error; }
finally { writeFileSync(process.env.REVIEW_OUTPUT,JSON.stringify(receipt,null,2));await srv.close(); }
