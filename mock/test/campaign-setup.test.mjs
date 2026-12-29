import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { createCampaignRoutes, createSetupRoutes } from '../campaign-setup.mjs';

// Isolated module/state regressions. Real HTTP, auth, mode and teacher-checker runs
// are recorded separately; no reset or clock-control production endpoint exists.
function fixture({ noApplications = false, unpublished = false } = {}) {
  const dataDir = new URL('../data/', import.meta.url);
  const db = Object.fromEntries(fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).map((f) =>
    [f.slice(0,-5), JSON.parse(fs.readFileSync(new URL(f,dataDir),'utf8'))]));
  if (noApplications) db.applications = [];
  const campaign = db.campaigns[0];
  if (unpublished) campaign.status = 'draft';
  let schedule = {status:'none'};
  let beforeRead = async () => {};
  class ApiError extends Error {
    constructor(status,code,message,fields) { super(message); Object.assign(this,{status,code,fields}); }
  }
  const api = createCampaignRoutes({db,ApiError,requireRole:() => db.users.find((u) => u.role === 'executive'),
    readJson:async (req) => { let body=''; for await (const chunk of req) body+=chunk; await beforeRead(); return JSON.parse(body || '{}'); },
    now:() => db.clock.now,getSchedule:() => schedule});
  const routes = [...api.routes,...createSetupRoutes(api,{db})];
  const base = '/api/executive/campaigns/sab-2026';
  async function call(method,suffix,body,contentType='application/json') {
    const route = routes.find(([m,p]) => m===method && p === '/api/executive/campaigns/:campaignId'+suffix);
    assert.ok(route,`${method} ${suffix}`);
    const req = Readable.from(body === undefined ? [] : [JSON.stringify(body)]);
    req.headers = {'content-type':contentType};
    try { return await route[2]({req,params:{campaignId:'sab-2026'}}); }
    catch (error) { if (!(error instanceof ApiError)) throw error; return {status:error.status,body:{error:{code:error.code,message:error.message,...(error.fields?{fields:error.fields}:{})}}}; }
  }
  function payload() {
    return Object.fromEntries(['club','name','description','instructions','opensAt','closesAt','interviewDate','interviewWindows','positions'].map((k) => [k,structuredClone(campaign[k])]));
  }
  const setupBody = () => { const {campaignId,locks,...value}=api.setup(campaign); return value; };
  async function snapshot() { return {db:structuredClone(db),executive:await call('GET',''),setup:await call('GET','/interview-setup')}; }
  return {api,db,campaign,call,payload,setupBody,snapshot,base,setReadGate:(gate)=>{beforeRead=gate;},setSchedule:(value)=>{schedule=value;}};
}

test('C3 stale snapshots reject all three operations and preserve all stored state',async () => {
  const f=fixture({noApplications:true});
  const captured=f.payload(); captured.name='Retained edit';
  assert.equal((await f.call('PUT','/draft',captured)).status,200);
  const changed=f.setupBody();
  changed.interviewWindows=changed.interviewWindows.map((w)=>({...w,id:w.id+'-new'}));
  assert.equal((await f.call('PUT','/interview-setup',changed)).status,200);
  assert.deepEqual(f.api.setup(f.campaign).interviewWindows,changed.interviewWindows);
  const before=await f.snapshot();
  for (const [method,path] of [['PUT','/draft'],['POST','/preview'],['POST','/publish']]) {
    const result=await f.call(method,path,captured); assert.equal(result.status,409);
    assert.match(result.body.error.message,/setup changed/); assert.equal('fields' in result.body.error,false);
    assert.deepEqual(await f.snapshot(),before);
  }
  const retry={...captured,interviewWindows:changed.interviewWindows};
  assert.equal((await f.call('POST','/publish',retry)).status,200);
  assert.equal(f.campaign.name,'Retained edit');
});

test('assigned zero-application position cannot be deleted; explicit C4 unassignment permits retry',async () => {
  const f=fixture({noApplications:true});
  f.campaign.positions.push({...f.campaign.positions[0],id:'p-spare',title:'Support'});
  f.db.interviewers[0].positionIds.push('p-spare');
  const body=f.payload();body.positions=body.positions.filter((p)=>p.id!=='p-spare');
  const before=await f.snapshot();
  assert.equal((await f.call('POST','/publish',body)).status,409);
  assert.deepEqual(await f.snapshot(),before);
  const setup=f.setupBody();setup.assignments[0].positionIds=['p-content'];
  assert.equal((await f.call('PUT','/interview-setup',setup)).status,200);
  assert.equal((await f.call('POST','/publish',body)).status,200);
  assert.ok(!f.campaign.positions.some((p)=>p.id==='p-spare'));
});

test('initial unpublished draft cannot orphan an existing setup assignment',async () => {
  const f=fixture({noApplications:true,unpublished:true});const body=f.payload();body.positions.shift();
  const before=await f.snapshot();
  assert.equal((await f.call('PUT','/draft',body)).status,409);
  assert.deepEqual(await f.snapshot(),before);
});

test('unpublished setup is checked against the closing time of the saved draft',async () => {
  const f=fixture({noApplications:true,unpublished:true});f.campaign.closesAt='2026-10-10T00:00:00+07:00';
  assert.equal((await f.call('PUT','/draft',{...f.payload(),closesAt:'2026-10-25T00:00:00+07:00'})).status,200);
  const body=JSON.parse(JSON.stringify(f.setupBody()).replaceAll('2026-11-07','2026-10-20'));
  const refused=await f.call('PUT','/interview-setup',body);
  assert.equal(refused.status,400);assert.deepEqual(Object.keys(refused.body.error.fields),['interviewDate']);
});

test('published C4 rejects a saved draft-only position, then accepts it after Publish',async () => {
  const f=fixture();const body=f.payload();const {id,...newPosition}=body.positions[0];
  body.positions.push({...newPosition,title:'New role'});
  const saved=await f.call('PUT','/draft',body);assert.equal(saved.status,200);
  const newId=saved.body.campaign.positions.at(-1).id;
  const setup=f.setupBody();setup.assignments[0].positionIds.push(newId);
  const before=await f.snapshot();
  const denied=await f.call('PUT','/interview-setup',setup);
  assert.equal(denied.status,400);assert.ok(denied.body.error.fields['assignments[0].positionIds[1]']);
  assert.deepEqual(await f.snapshot(),before);
  body.positions=saved.body.campaign.positions;
  assert.equal((await f.call('POST','/publish',body)).status,200);
  assert.equal((await f.call('PUT','/interview-setup',setup)).status,200);
});

test('empty room selection persists and never changes the room catalogue',async () => {
  const f=fixture();const rooms=structuredClone(f.db.rooms);const body=f.setupBody();body.roomIds=[];
  assert.equal((await f.call('PUT','/interview-setup',body)).status,200);
  assert.deepEqual((await f.call('GET','/interview-setup')).body.setup.roomIds,[]);
  assert.deepEqual(f.db.rooms,rooms);
});

test('Confirmed blocks all campaign and setup writes without mutation',async () => {
  const f=fixture();f.setSchedule({status:'confirmed'});const before=await f.snapshot();
  for (const [method,path,body] of [['PUT','/draft',f.payload()],['POST','/preview',f.payload()],['POST','/publish',f.payload()],['POST','/close-applications',{}],['PUT','/interview-setup',f.setupBody()]]) {
    assert.equal((await f.call(method,path,body)).status,409);assert.deepEqual(await f.snapshot(),before);
  }
});

test('existing draft allows A08 availability extension, rejects shrinking and room changes',async () => {
  const f=fixture();f.setSchedule({status:'draft'});
  const body=f.setupBody();body.assignments[2].availability[0].end='2026-11-07T11:20:00+07:00';
  assert.equal((await f.call('PUT','/interview-setup',body)).status,200);
  const before=await f.snapshot();
  const shrink=structuredClone(body);shrink.assignments[2].availability[0].end='2026-11-07T11:00:00+07:00';
  assert.equal((await f.call('PUT','/interview-setup',shrink)).status,409);
  assert.deepEqual(await f.snapshot(),before);
  const room=structuredClone(body);room.roomIds=['r-a'];
  assert.equal((await f.call('PUT','/interview-setup',room)).status,409);
  assert.deepEqual(await f.snapshot(),before);
});

test('Close is explicit/idempotent and preserves configured closing date and applications',async () => {
  const f=fixture();const close=f.campaign.closesAt;const applications=structuredClone(f.db.applications);
  const first=await f.call('POST','/close-applications',{});assert.equal(first.status,200);
  const timestamp=f.campaign.closedEarlyAt;f.db.clock.now='2026-10-21T10:00:00+07:00';
  assert.equal((await f.call('POST','/close-applications',{})).status,200);
  assert.equal(f.campaign.closedEarlyAt,timestamp);assert.equal(f.campaign.closesAt,close);
  assert.deepEqual(f.db.applications,applications);
});

test('Preview never persists content or allocates a selectable ID',async () => {
  const f=fixture();const body=f.payload();const {id,...row}=body.positions[0];body.positions.push(row);
  const before=await f.snapshot();const preview=await f.call('POST','/preview',body);
  assert.equal(preview.status,200);assert.equal(preview.body.campaign.positions.at(-1).id,undefined);
  assert.deepEqual(await f.snapshot(),before);
});

test('window assertions accept equivalent instants and reordered stable IDs',async () => {
  const f=fixture();const body=f.payload();body.interviewWindows.reverse();
  body.interviewWindows=body.interviewWindows.map((w)=>({...w,start:new Date(w.start).toISOString(),end:new Date(w.end).toISOString()}));
  assert.equal((await f.call('POST','/preview',body)).status,200);
});

test('incomplete draft permits absent quota but Publish rejects it without mutation',async () => {
  const f=fixture();const body=f.payload();delete body.positions[0].quota;
  const result=await f.call('PUT','/draft',body);assert.equal(result.status,200);
  const before=await f.snapshot();assert.equal((await f.call('POST','/publish',body)).status,400);
  assert.deepEqual(await f.snapshot(),before);
});

test('unknown prototype-named top-level keys are rejected atomically',async () => {
  const f=fixture();const body=f.payload();
  Object.defineProperty(body,'__proto__',{value:'unexpected',enumerable:true});
  const before=await f.snapshot();const result=await f.call('POST','/publish',body);
  assert.equal(result.status,400);assert.equal(result.body.error.fields.__proto__,'This field is not accepted.');
  assert.deepEqual(await f.snapshot(),before);
});

test('existing schedule draft accepts reordered equivalent window assertions',async () => {
  const f=fixture();f.setSchedule({status:'draft'});const body=f.setupBody();
  body.interviewWindows.reverse();body.interviewWindows=body.interviewWindows.map(w=>({...w,start:new Date(w.start).toISOString(),end:new Date(w.end).toISOString()}));
  const original=structuredClone(f.campaign.interviewWindows);
  assert.equal((await f.call('PUT','/interview-setup',body)).status,200);
  assert.deepEqual(f.campaign.interviewWindows,original);
  assert.deepEqual((await f.call('GET','/interview-setup')).body.setup.interviewWindows,original);
});

test('JSON media type is exact while a charset parameter remains valid',async () => {
  const f=fixture();const body=f.payload();const before=await f.snapshot();
  assert.equal((await f.call('POST','/publish',body,'application/jsonp')).status,400);
  assert.deepEqual(await f.snapshot(),before);
  assert.equal((await f.call('POST','/preview',body,'application/json; charset=utf-8')).status,200);
});

test('new C4 windows and availability are persisted in Vietnam time',async () => {
  const f=fixture({noApplications:true});const body=f.setupBody();
  body.interviewWindows=body.interviewWindows.map(w=>({...w,id:w.id+'-new',start:new Date(w.start).toISOString(),end:new Date(w.end).toISOString()}));
  body.assignments=body.assignments.map(a=>({...a,availability:a.availability.map(r=>({start:new Date(r.start).toISOString(),end:new Date(r.end).toISOString()}))}));
  const result=await f.call('PUT','/interview-setup',body);assert.equal(result.status,200);
  for(const w of result.body.setup.interviewWindows){assert.match(w.start,/\+07:00$/);assert.match(w.end,/\+07:00$/);}
  assert.equal(result.body.setup.interviewWindows[0].start,'2026-11-07T09:00:00+07:00');
  for(const a of result.body.setup.assignments)for(const r of a.availability){assert.match(r.start,/\+07:00$/);assert.match(r.end,/\+07:00$/);}
});

function deferredRead(f) {
  let release,entered;
  const gate=new Promise(r=>{release=r;});
  const started=new Promise(r=>{entered=r;});
  f.setReadGate(async()=>{entered();await gate;});
  return {started,release,allowOtherReads:()=>f.setReadGate(async()=>{})};
}

for(const [method,path] of [['POST','/publish'],['PUT','/draft'],['POST','/preview']]) {
  test(`${path} rechecks closure after a deferred body read`,async()=>{
    const f=fixture();const body=f.payload();body.name='Must not save after close';
    const gate=deferredRead(f);const pending=f.call(method,path,body);await gate.started;gate.allowOtherReads();
    assert.equal((await f.call('POST','/close-applications',{})).status,200);
    const before=await f.snapshot();gate.release();
    assert.equal((await pending).status,409);assert.deepEqual(await f.snapshot(),before);
  });
}

test('setup PUT rechecks Confirmed after a deferred body read',async()=>{
  const f=fixture();const body=f.setupBody();body.roomIds=['r-c'];
  const gate=deferredRead(f);const pending=f.call('PUT','/interview-setup',body);await gate.started;gate.allowOtherReads();
  f.setSchedule({status:'confirmed'});const before=await f.snapshot();gate.release();
  assert.equal((await pending).status,409);assert.deepEqual(await f.snapshot(),before);
});

test('Close rechecks Confirmed after a deferred body read',async()=>{
  const f=fixture();const gate=deferredRead(f);const pending=f.call('POST','/close-applications',{});
  await gate.started;gate.allowOtherReads();f.setSchedule({status:'confirmed'});const before=await f.snapshot();gate.release();
  assert.equal((await pending).status,409);assert.deepEqual(await f.snapshot(),before);
});
