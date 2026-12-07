import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {writeFileSync,mkdirSync} from 'node:fs';
const root=process.cwd(),out=process.env.REVIEW_OUTPUT;mkdirSync(out,{recursive:true});
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
const {preview}=await import(pathToFileURL(root+'/client/node_modules/vite/dist/node/index.js'));
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
const ap=await port(),vp=await port(),apiBase='http://127.0.0.1:'+ap,base='http://127.0.0.1:'+vp;
const env={...process.env,PORT:String(ap)},editor='/executive/campaigns/sab-2026/edit';
execFileSync(process.execPath,['src/seed.js'],{cwd:root+'/server',env});
let server,front,browser,logs='';const checks=[],errors=[];
async function start(secret){server=spawn(process.execPath,['src/server.js'],{cwd:root+'/server',env:{...env,JWT_SECRET:secret},windowsHide:true,stdio:['ignore','pipe','pipe']});server.stdout.on('data',x=>logs+=x);server.stderr.on('data',x=>logs+=x);for(let i=0;i<200;i++){if(server.exitCode!==null)throw Error(logs);try{if((await fetch(apiBase+'/api/campaigns')).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('API unavailable');}
async function stop(){if(server&&server.exitCode===null){const done=new Promise(r=>server.once('exit',r));server.kill();await done;}}
async function login(p){await p.getByLabel('E-mail',{exact:true}).fill('exec@clubflow.test');await p.getByLabel('Password',{exact:true}).fill('exec-demo');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForURL(base+editor);await p.getByLabel('Campaign name',{exact:true}).waitFor();}
try{
 await start(env.JWT_SECRET);front=await preview({root:root+'/client',configFile:root+'/client/vite.config.js',preview:{host:'127.0.0.1',port:vp,strictPort:true,proxy:{'/api':{target:apiBase}}}});
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 for(const width of [360,768,1280]){
  const secret=randomBytes(32).toString('hex');await stop();await start(secret);
  const ctx=await browser.newContext({viewport:{width,height:960},reducedMotion:"reduce"}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+editor);await p.waitForURL(base+'/sign-in');await login(p);
  const session=await p.evaluate(()=>JSON.parse(localStorage.getItem('clubflow.auth')));
  const current=await fetch(apiBase+'/api/executive/campaigns/sab-2026',{headers:{Authorization:'Bearer '+session.token}});assert.equal(current.status,200);const before=await current.json();
  await stop();await start(secret);await p.reload();await p.getByLabel('Campaign name',{exact:true}).waitFor();assert.equal(new URL(p.url()).pathname,editor);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('clubflow.auth')).token),session.token);
  const persisted=await fetch(apiBase+'/api/executive/campaigns/sab-2026',{headers:{Authorization:'Bearer '+session.token}});assert.deepEqual(await persisted.json(),before);
  await stop();await start(randomBytes(32).toString('hex'));
  const response=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/executive/campaigns/sab-2026/preview'&&r.status()===401);
  await p.getByRole('button',{name:'Preview Campaign',exact:true}).click();await response;await p.waitForURL(base+'/sign-in');await p.getByRole('alert').getByText('Your session is not valid. Sign in again.',{exact:true}).waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('clubflow.auth')),null);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.waitForTimeout(350);await p.screenshot({path:out+'/expired-'+width+'.png',fullPage:true});await login(p);checks.push({width,sameSecretRestartKeepsSessionAndCampaign:true,rotatedSecret401:true,cleared:true,serverReason:true,reauthReturnsToEditor:true});await ctx.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(browser)await browser.close();if(front){front.httpServer.closeAllConnections();await new Promise(r=>front.httpServer.close(r));}await stop();writeFileSync(out+'/results.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),checks,errors,humanExecution:false},null,2));writeFileSync(out+'/server.log',logs);}
console.log(JSON.stringify({checks:checks.length,errors:errors.length}));


