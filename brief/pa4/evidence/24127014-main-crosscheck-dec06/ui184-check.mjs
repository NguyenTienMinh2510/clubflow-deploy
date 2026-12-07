import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
const backend=process.env.REVIEW_BACKEND,frontRoot=process.env.REVIEW_FRONTEND,out=process.env.REVIEW_OUTPUT;
mkdirSync(out,{recursive:true});
const {chromium}=createRequire(import.meta.url)('C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {preview}=await import(pathToFileURL(frontRoot+'/client/node_modules/vite/dist/node/index.js'));
async function freePort(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
const ap=await freePort(),vp=await freePort(),apiBase=`http://127.0.0.1:${ap}`;
const env={...process.env,PORT:String(ap),UPLOAD_DIR:process.env.REVIEW_UPLOAD_DIR};
execFileSync(process.execPath,['src/seed.js'],{cwd:backend+'/server',env,windowsHide:true});
const server=spawn(process.execPath,['src/server.js'],{cwd:backend+'/server',env,windowsHide:true,stdio:['ignore','pipe','pipe']});
let log='',front,browser;server.stdout.on('data',x=>log+=x);server.stderr.on('data',x=>log+=x);
const checks=[],errors=[];let token,user;
async function api(path,method='GET',body){const r=await fetch(apiBase+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const d=await r.json();assert.ok(r.ok,`${path}: ${r.status} ${JSON.stringify(d)}`);return d;}
try{
 let ready=false;for(let i=0;i<150;i++){try{if((await fetch(apiBase+'/api/campaigns')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready,log);
 ({token,user}=await api('/api/auth/login','POST',{email:'exec@clubflow.test',password:'exec-demo'}));
 await api('/api/campaigns/sab-2026/schedule/generate','POST',{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20});
 await api('/api/campaigns/sab-2026/schedule','PATCH',{rows:[{applicationId:'A02',start:'2026-11-07T09:20:00+07:00',interviewerId:'u-int-comms',roomId:'r-b'}]});
 front=await preview({root:frontRoot+'/client',configFile:frontRoot+'/client/vite.config.js',preview:{host:'127.0.0.1',port:vp,strictPort:true,proxy:{'/api':{target:apiBase}}}});
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 for(const width of [360,768,1280])for(const [name,path]of [['c8','/executive/schedule'],['c9','/executive/schedule/confirm']]){
  const ctx=await browser.newContext({viewport:{width,height:960}});await ctx.addInitScript(({token,user})=>localStorage.setItem('clubflow.auth',JSON.stringify({token,user})),{token,user});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.goto(`http://127.0.0.1:${vp}`+path);
  await page.locator('table tbody tr').first().waitFor();await page.locator('.row-reason').first().waitFor();
  const metric=await page.evaluate(()=>{
   const table=document.querySelector('table'),wrap=table.closest('.table-wrap');
   const times=[];const walker=document.createTreeWalker(table,NodeFilter.SHOW_TEXT);let node;
   while(node=walker.nextNode())for(const match of node.textContent.matchAll(/\b\d{2}:\d{2}\b/g)){const range=document.createRange();range.setStart(node,match.index);range.setEnd(node,match.index+5);times.push({text:match[0],rects:range.getClientRects().length});}
   return{viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,wrapClient:wrap.clientWidth,wrapScroll:wrap.scrollWidth,wrapTabIndex:wrap.tabIndex,overflowX:getComputedStyle(wrap).overflowX,wrapRule:getComputedStyle(table).overflowWrap,reasonMin:Math.min(...[...document.querySelectorAll('.row-reason')].map(el=>el.getBoundingClientRect().width)),timeCells:times,footer:document.querySelector('footer').innerText,h1:document.querySelectorAll('h1').length};
  });
  assert.ok(metric.documentWidth<=width,name+' document overflow');assert.equal(metric.wrapRule,'break-word');assert.equal(metric.wrapTabIndex,0);assert.ok(['auto','scroll'].includes(metric.overflowX));assert.ok(metric.reasonMin>=255);assert.ok(metric.timeCells.length>0);assert.ok(metric.timeCells.every(t=>t.rects===1),name+' fragmented time');assert.equal(metric.h1,1);assert.ok(!/PA#3|mock API/.test(metric.footer));
  if(width<=768)assert.ok(metric.wrapScroll>metric.wrapClient,name+' contained scrolling');
  await page.locator('.table-wrap').evaluate(el=>{el.scrollLeft=160;});if(width<=768)assert.ok(await page.locator('.table-wrap').evaluate(el=>el.scrollLeft>0));
  await page.screenshot({path:out+`/${name}-${width}.png`,fullPage:true});checks.push({name,width,...metric});await ctx.close();
 }
 assert.deepEqual(errors,[]);writeFileSync(out+'/results.json',JSON.stringify({frontendHead:execFileSync('git',['rev-parse','HEAD'],{cwd:frontRoot,encoding:'utf8'}).trim(),backendHead:execFileSync('git',['rev-parse','HEAD'],{cwd:backend,encoding:'utf8'}).trim(),checks,errors,scope:'Draft schedule with real Conflict and Unassigned reasons; C8/C9 render and contained scrolling, not full C1-C11'},null,2));console.log(JSON.stringify({checks:checks.length,errors:errors.length}));
}catch(error){writeFileSync(out+'/failure.json',JSON.stringify({error:String(error),checks,errors},null,2));throw error;}
finally{if(browser)await browser.close();if(front){front.httpServer.closeAllConnections();await new Promise(r=>front.httpServer.close(r));}if(server.exitCode===null){const stopped=new Promise(r=>server.once('exit',r));server.kill();await stopped;}writeFileSync(out+'/server.log',log);}
