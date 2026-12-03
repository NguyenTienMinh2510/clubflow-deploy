import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=process.env.REVIEW_FRONTEND;
const backend=process.env.REVIEW_BACKEND;
const out=process.env.REVIEW_OUTPUT;mkdirSync(out,{recursive:true});
const {chromium}=createRequire(import.meta.url)('C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {preview}=await import(pathToFileURL(root+'/client/node_modules/vite/dist/node/index.js'));
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
const ap=await port(),vp=await port(),base=`http://127.0.0.1:${vp}`,apiBase=`http://127.0.0.1:${ap}`;
assert.ok(process.env.REVIEW_UPLOAD_DIR,'Set REVIEW_UPLOAD_DIR outside evidence');
const env={...process.env,DATABASE_URL:process.env.DATABASE_URL,JWT_SECRET:'EXAMPLE-session-secret-A',APP_TODAY:'2026-10-20T10:00:00+07:00',UPLOAD_DIR:process.env.REVIEW_UPLOAD_DIR,PORT:String(ap)};
execFileSync(process.execPath,['src/seed.js'],{cwd:backend+'/server',env});
let server,front,browser,serverLog='',releasePending=()=>{};
async function start(secret){server=spawn(process.execPath,['src/server.js'],{cwd:backend+'/server',env:{...env,JWT_SECRET:secret},windowsHide:true,stdio:['ignore','pipe','pipe']});server.stdout.on('data',x=>serverLog+=x);server.stderr.on('data',x=>serverLog+=x);for(let i=0;i<300;i++){if(server.exitCode!==null)throw Error(serverLog);try{await fetch(apiBase+'/api/campaigns');return;}catch{await new Promise(r=>setTimeout(r,100));}}throw Error('API not ready');}
async function stop(){if(server&&server.exitCode===null){const done=new Promise(r=>server.once('exit',r));server.kill();await done;}}
const findings=[],checks=process.argv.includes('--race-only')?JSON.parse(readFileSync(out+'/positive-checks.json','utf8')):[],pageErrors=[];
const editor='/executive/campaigns/sab-2026/edit';
async function login(page,password='exec-demo') {await page.getByLabel('E-mail',{exact:true}).fill('exec@clubflow.test');await page.getByLabel('Password',{exact:true}).fill(password);const answer=page.waitForResponse(r=>r.url().endsWith('/api/auth/login'));await page.getByRole('button',{name:'Sign in',exact:true}).click();return await answer;}
try {
 await start(env.JWT_SECRET);console.log('initial API ready');
 front=await preview({root:root+'/client',configFile:root+'/client/vite.config.js',preview:{host:'127.0.0.1',port:vp,strictPort:true,proxy:{'/api':{target:apiBase}}}});
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 for(const width of process.argv.includes('--race-only')?[]:[360,768,1280]){
  const ctx=await browser.newContext({viewport:{width,height:960}});
  await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  await ctx.addInitScript(()=>localStorage.setItem('clubflow.auth',JSON.stringify({token:'invalid-review-token',user:{id:'u-exec',name:'Demo Executive',role:'executive'}})));
  const p=await ctx.newPage();p.on('pageerror',e=>pageErrors.push(String(e)));
  await p.goto(base+editor);await p.waitForURL(base+'/sign-in');await p.getByRole('alert').getByText('Your session is not valid. Sign in again.',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('clubflow.auth')),null);
  const metric=await p.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length}));assert.ok(metric.scrollWidth<=metric.width);assert.equal(metric.h1,1);
  await p.screenshot({path:out+`/sign-in-${width}.png`,fullPage:true});
  assert.equal((await login(p,'wrong-password')).status(),401);assert.equal(new URL(p.url()).pathname,'/sign-in');
  assert.equal((await login(p)).status(),200);await p.waitForURL(base+editor);await p.getByLabel('Campaign name',{exact:true}).waitFor();
  checks.push({width,cleared:true,serverMessage:true,wrongPasswordStatus:401,returnedTo:editor,...metric});
  await ctx.close();
 }
 console.log('positive checks ready');
 // Observe a real old-secret 401 after a new login. Only delivery timing is controlled;
 // the status/body come unchanged from the real Express authentication middleware.
 const ctx=await browser.newContext({viewport:{width:1280,height:960}});const p=await ctx.newPage();p.on('pageerror',e=>pageErrors.push(String(e)));
 await p.goto(base+editor);await p.waitForURL(base+'/sign-in');assert.equal((await login(p)).status(),200);await p.waitForURL(base+editor);await p.getByLabel('Campaign name',{exact:true}).waitFor();
 console.log('first login ready');await stop();await start('EXAMPLE-session-secret-B');console.log('rotated API ready');
 let release,arrived;const held=new Promise(r=>release=r),got=new Promise(r=>arrived=r);releasePending=release;
 await ctx.route('**/api/executive/campaigns/sab-2026/preview',async route=>{console.log('holding preview');const response=await route.fetch();console.log('preview status',response.status());assert.equal(response.status(),401);arrived();await held;await route.fulfill({response});});
 await p.getByRole('button',{name:'Preview Campaign',exact:true}).click();console.log('preview clicked');await Promise.race([got,new Promise((_,reject)=>setTimeout(()=>reject(Error('No held 401 arrived')),30000))]);console.log('401 held');
 await p.getByRole('button',{name:'Sign out',exact:true}).click();await p.waitForURL(base+'/sign-in');
 assert.equal((await login(p)).status(),200);await p.getByRole('button',{name:'Sign out',exact:true}).waitFor();
 const newToken=await p.evaluate(()=>JSON.parse(localStorage.getItem('clubflow.auth'))?.token);const hadNewSession=Boolean(newToken);assert.equal(hadNewSession,true);
 console.log('new login ready',p.url());const delivered=p.waitForResponse(r=>r.url().endsWith('/preview'));release();await (await delivered).finished();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('clubflow.auth'))?.token),newToken);assert.notEqual(new URL(p.url()).pathname,'/sign-in');await p.getByRole('button',{name:'Sign out',exact:true}).waitFor();
 const clearedNewSession=await p.evaluate(()=>localStorage.getItem('clubflow.auth')===null);assert.equal(clearedNewSession,false);
 findings.push({case:'late 401 for old token after successful new login',actualRoute:new URL(p.url()).pathname,hadNewSession,clearedNewSession,expected:'The current valid session must remain signed in',realResponseStatus:401});
 await p.screenshot({path:out+'/late-401.png',fullPage:true});await ctx.close();
 writeFileSync(out+'/results.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),backendHead:execFileSync('git',['rev-parse','HEAD'],{cwd:backend,encoding:'utf8'}).trim(),buildIndexSha256:createHash('sha256').update(readFileSync(root+'/client/dist/index.html')).digest('hex'),checks,findings,pageErrors},null,2));
 console.log(JSON.stringify({checks:checks.length,findings,pageErrors}));
} catch(e){writeFileSync(out+'/failure.json',JSON.stringify({error:String(e),checks,findings,pageErrors},null,2));throw e;}
finally {releasePending();if(browser)await browser.close();if(front){front.httpServer.closeAllConnections();front.httpServer.close();}await stop();writeFileSync(out+'/server.log',serverLog);}
