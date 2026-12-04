import assert from 'node:assert/strict';
import { startTestServer, login, send } from './schedule/server/test/helpers.js';
import { pool } from './schedule/server/src/db.js';
const srv = await startTestServer();
const blocker = await pool.connect();
try {
 const token = await login(srv,'exec');
 await blocker.query('BEGIN');
 await blocker.query('SELECT status FROM schedules WHERE campaign_id=$1 FOR UPDATE',['sab-2026']);
 const pending = send(srv,'POST','/api/campaigns/sab-2026/schedule/generate',{
   token,body:{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20},
 });
 let waiting=false;
 for(let i=0;i<100;i++) {
  const {rows}=await pool.query("SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE 'SELECT status, params, confirmed_at%'");
  if(rows.length){waiting=true;break;}
  await new Promise(r=>setTimeout(r,50));
 }
 assert.ok(waiting,'generate is waiting on the schedule lock after reading campaign settings');
 await blocker.query('UPDATE campaigns SET slot_minutes=30 WHERE id=$1',['sab-2026']);
 await blocker.query('COMMIT');
 const generated=await pending;
 const {rows}=await pool.query('SELECT slot_minutes FROM campaigns WHERE id=$1',['sab-2026']);
 const durations=[...new Set((generated.body.schedule?.rows ?? []).filter(r=>r.start).map(r=>(Date.parse(r.end)-Date.parse(r.start))/60000))];
 console.log(JSON.stringify({waitingObserved:waiting,responseStatus:generated.status,currentSlotMinutes:rows[0].slot_minutes,generatedDurations:durations,expected:'400 slotMinutes mismatch, or schedule based on current 30-minute setting'}));
 assert.equal(rows[0].slot_minutes,30);
 assert.equal(generated.status,201);
 assert.ok(durations.includes(20),'reproduced stale duration after lock wait');
} finally {
 await blocker.query('ROLLBACK'); blocker.release(); await srv.close();
}
