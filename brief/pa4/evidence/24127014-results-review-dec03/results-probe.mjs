import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const root='C:/Users/admin/AppData/Local/Temp/clubflow-dec03-results-review';
const {startTestServer,login,send}=await import(pathToFileURL(root+'/server/test/helpers.js'));
const {pool}=await import(pathToFileURL(root+'/server/src/db.js'));
const srv=await startTestServer();
try {
 const token=await login(srv,'exec');
 await pool.query("UPDATE campaigns SET closed_early_at = $1 WHERE id='sab-2026'",['2026-10-20T10:00:00+07:00']);
 await pool.query("UPDATE applications SET status='rejected' WHERE id=ANY($1)",[['A08','A12','A13']]);
 const base='/api/campaigns/sab-2026';
 assert.equal((await send(srv,'POST',base+'/schedule/generate',{token,body:{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20}})).status,201);
 assert.equal((await send(srv,'POST',base+'/schedule/confirm',{token})).status,200);
 const patch=decision=>send(srv,'PATCH',base+'/results',{token,body:{rows:[{applicationId:'A01',decision}]}});
 const control=await patch('pass');assert.equal(control.status,200);
 const malformed=await patch(['pass']);
 const retained=await pool.query("SELECT decision FROM result_decisions WHERE application_id='A01'");
 const result={head:'86816c826c31f31221d6e8f2b1c4a5df8298da44',fixture:'Same confirmed seven-interview setup as the supplied results suite; SQL fixture is not full 02/03/04 integration',validControlStatus:control.status,invalidDecision:['pass'],observedStatus:malformed.status,body:malformed.body,retainedDecision:retained.rows[0].decision,expectedStatus:400};
 writeFileSync('C:/Users/admin/AppData/Local/Temp/clubflow-dec03-active/results-probe.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
} finally {await srv.close();}
