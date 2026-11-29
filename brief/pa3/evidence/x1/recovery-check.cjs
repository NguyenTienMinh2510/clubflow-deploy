// Run from a built, pinned main checkout. PREVIEW_URL, PLAYWRIGHT_MODULE, CHROME_BIN and OUT_DIR are optional.
// CHECK_FILTER reruns selected groups. No package install, routing adapter or seed override.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const fs=require('node:fs'), path=require('node:path'), net=require('node:net'), assert=require('node:assert/strict');

const {spawn,execFileSync}=require('node:child_process');

const root=process.cwd(), origin=process.env.PREVIEW_URL || 'http://127.0.0.1:5192', out=process.env.OUT_DIR || path.join(require('node:os').tmpdir(),'clubflow-x1-final-29');

fs.mkdirSync(out,{recursive:true});

const report={date:'2026-11-29',sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),checks:[],findings:[],limits:['Independent C7/C10 cross-check and full UI lifecycle on exact main.','Full lifecycle uses UI for all data-changing business actions; API reads supply independent assertions.','Injected field/transport probes are identified separately from actual mock modes.']};

const users=JSON.parse(fs.readFileSync('mock/data/users.json')), servers=[], contexts=[];let browser;

async function backend(mode='normal'){

 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));

 const child=spawn(process.execPath,['mock/server.mjs'],{cwd:root,windowsHide:true,env:{...process.env,PORT:String(port),MOCK_MODE:mode}});let logs='';

 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('mock startup timeout')),10000);child.stdout.on('data',x=>{logs+=x;if(logs.includes('ClubFlow mock')){clearTimeout(timer);resolve();}});child.stderr.on('data',x=>logs+=x);child.on('error',reject);});

 const s={base:`http://127.0.0.1:${port}`,child,mode,logs:()=>logs};servers.push(s);return s;

}

async function api(s,url,method='GET',body,user='u-exec') {const r=await fetch(s.base+url,{method,headers:{Authorization:`Bearer token-${user}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});const bytes=Buffer.from(await r.arrayBuffer());return{status:r.status,bytes,body:r.headers.get('content-type')?.includes('json')?JSON.parse(bytes):null};}

async function ui(s,id='u-studenta',anonymous=false){const user=users.find(u=>u.id===id);const context=await browser.newContext({acceptDownloads:true,viewport:{width:768,height:1000},...(!anonymous?{storageState:{cookies:[],origins:[{origin,localStorage:[{name:'clubflow.auth',value:JSON.stringify({token:`token-${id}`,user})}]}]}}:{})});contexts.push(context);const u={context,requests:[],errors:[],injection:null,active:0,origin};

 await context.route('**/*',async route=>{const request=route.request(),url=new URL(request.url());if(!['localhost','127.0.0.1'].includes(url.hostname))return route.abort();if(!url.pathname.startsWith('/api/'))return route.continue();const row={method:request.method(),path:url.pathname+url.search};u.requests.push(row);u.active++;try{if(u.injection&&await u.injection(route,row))return;try{const response=await route.fetch({url:s.base+url.pathname+url.search,postData:request.postDataBuffer()??undefined});row.status=response.status();await route.fulfill({response});}catch(e){if(!/closed|disposed/.test(e.message))throw e;}}finally{u.active--;}});

 u.page=await context.newPage();u.page.on('pageerror',e=>u.errors.push(e.message));return u;

}

async function settle(u){let last=-1,stable=0;for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,100));if(!u.active&&last===u.requests.length){stable++;if(stable>=6)return;}else stable=0;last=u.requests.length;}throw Error('API requests did not settle');}
async function load(u,route){await u.page.goto(origin+route);await settle(u);}

function ok(name,detail){report.checks.push({name,status:'PASS',detail});}

async function check(name,fn){if(process.env.CHECK_FILTER&&!new RegExp(process.env.CHECK_FILTER).test(name))return;console.log('RUN '+name);try{await fn();ok(name);console.log('PASS '+name);}catch(e){report.findings.push({name,error:e.stack});console.error(name,e.message);}}

async function layout(u,route,name){for(const width of [360,768,1280]){await u.page.setViewportSize({width,height:1000});const start=u.requests.length;await load(u,route);await u.page.reload();await u.page.waitForLoadState('networkidle');assert.equal(await u.page.locator('h1').count(),1);assert.ok(await u.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+width);assert.deepEqual(await u.page.locator('a,button').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length&&getComputedStyle(n).display!=='inline'&&n.getBoundingClientRect().height<43.5).map(n=>n.textContent)),[]);await u.page.screenshot({path:path.join(out,`${name}-${width}.png`),fullPage:true});const req=u.requests.slice(start);for(const method of new Set(req.map(r=>r.method)))assert.equal(method,'GET');}assert.deepEqual(u.errors,[]);fs.writeFileSync(path.join(out,`${name}.html`),await u.page.content());}

const apply='/applicant/apply?campaignId=sab-2026&positionId=p-events',list='/applicant/applications';

const pdf=fs.readFileSync('mock/data/cv.pdf');

async function form(u,{position='p-events',words=8,bytes=pdf,email='studenta@clubflow.test'}={}){await load(u,`/applicant/apply?campaignId=sab-2026&positionId=${position}`);await u.page.getByLabel('Email',{exact:true}).fill(email);await u.page.getByLabel('Phone',{exact:true}).fill('0901234501');await u.page.getByLabel('CV (PDF)',{exact:true}).setInputFiles({name:'cv.pdf',mimeType:'application/pdf',buffer:bytes});await u.page.getByLabel('Motivation statement',{exact:true}).fill(Array(words).fill('motivation').join(' '));const boxes=u.page.getByRole('group',{name:'Interview availability',exact:true}).getByRole('checkbox');for(let i=0;i<3;i++)await boxes.nth(i).check();}

async function submit(u,code){const [r]=await Promise.all([u.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/applications'&&r.request().method()==='POST'),u.page.getByRole('button',{name:/^(Submit application|Retry submission)$/}).click()]);assert.equal(r.status(),code,await r.text());await u.page.waitForLoadState('networkidle');return r;}

async function invalid(u,field){const count=u.requests.filter(r=>r.method==='POST').length;await u.page.getByRole('button',{name:'Submit application',exact:true}).click();await u.page.locator(field+'[aria-invalid="true"]').first().waitFor();assert.equal(u.requests.filter(r=>r.method==='POST').length,count);const desc=await u.page.locator(field).first().getAttribute('aria-describedby');assert.ok(desc);}

async function login(s,id,route){const v=await ui(s,id,true),user=users.find(x=>x.id===id);await load(v,route);await v.page.getByLabel('E-mail',{exact:true}).fill(user.email);await v.page.getByLabel('Password',{exact:true}).fill(user.password);await v.page.getByRole('button',{name:'Sign in',exact:true}).click();await v.page.waitForURL(origin+route);await settle(v);return v;}
async function click(v,name){await v.page.getByRole('button',{name,exact:true}).click();await settle(v);}
async function snapshot(v,name){fs.writeFileSync(path.join(out,name+'.html'),await v.page.content());await v.page.screenshot({path:path.join(out,name+'.png'),fullPage:true});}
async function sizes(v,route,name){await layout(v,route,name);if(name==='c7'){const list=await v.page.locator('.screening-list').boundingBox(),detail=await v.page.locator('#screening-detail').boundingBox();assert.ok(list.x+list.width<=detail.x+1||list.y+list.height<=detail.y+1,'drawer overlays list');}await snapshot(v,name);}
(async()=>{browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});const s=await backend(),v=await ui(s,'u-exec');
await check('C7 mapped 400 retains note; real Confirm 409 then Refresh preserves unsaved note and locks writes',async()=>{await load(v,'/executive/applications?campaignId=sab-2026&applicationId=A01');const note=v.page.getByLabel('Private to the Executive',{exact:true});await note.fill('Retained X1 note');let sent=false;v.injection=async(route,row)=>{if(!sent&&row.method==='PATCH'&&row.path==='/api/applications/A01/note'){sent=true;await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:{code:'VALIDATION_ERROR',message:'Injected note probe',fields:{note:'Injected note field error'}}})});return true;}return false;};await click(v,'Save Changes');assert.equal(await note.inputValue(),'Retained X1 note');assert.equal(await note.getAttribute('aria-invalid'),'true');await v.page.getByText('Injected note field error',{exact:true}).waitFor();v.injection=null;const setup=(await api(s,'/api/executive/campaigns/sab-2026/interview-setup')).body.setup;const body=Object.fromEntries(['interviewDate','interviewWindows','slotMinutes','roomIds','assignments'].map(k=>[k,setup[k]]));body.assignments[2].availability[0].end='2026-11-07T11:20:00+07:00';assert.equal((await api(s,'/api/executive/campaigns/sab-2026/interview-setup','PUT',body)).status,200);assert.equal((await api(s,'/api/applications/A12/screening','PATCH',{status:'shortlisted'})).status,200);assert.equal((await api(s,'/api/executive/campaigns/sab-2026/close-applications','POST')).status,200);assert.equal((await api(s,'/api/campaigns/sab-2026/schedule/generate','POST',{date:'2026-11-07',start:'09:00',end:'12:00',slotMinutes:20})).status,201);assert.equal((await api(s,'/api/campaigns/sab-2026/schedule/confirm','POST')).status,200);await note.fill('Unsaved text at concurrent Confirm');await click(v,'Save Changes');await click(v,'Refresh application');assert.equal(await note.inputValue(),'Unsaved text at concurrent Confirm');assert.equal(await note.getAttribute('readonly'),'');assert.equal(await v.page.getByRole('button',{name:'Save Changes',exact:true}).isDisabled(),true);await snapshot(v,'c7-locked');});
await check('C10 POST saved but 502 plus GET 503 retains draft and locks resubmit until read recovery',async()=>{const q=await ui(s,'u-int-content');await load(q,'/interviewer/interviews/I-A01');const comment=q.page.getByLabel('Written assessment (required)',{exact:true});await comment.fill('Independent uncertain response check');let posts=0,reads=0; q.injection=async(route,row)=>{if(row.path!='/api/interviews/I-A01/assessment')return false;if(row.method==='POST'){posts++;const request=route.request();const r=await route.fetch({url:s.base+row.path,postData:request.postDataBuffer()});assert.equal(r.status(),201);await route.fulfill({status:502,contentType:'application/json',body:JSON.stringify({error:{code:'BAD_GATEWAY',message:'Injected lost response'}})});return true;}if(row.method==='GET'&&reads++===0){await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'UNAVAILABLE',message:'Injected lookup failure'}})});return true;}return false;};await click(q,'Submit Assessment');assert.equal(posts,1);assert.equal(await comment.inputValue(),'Independent uncertain response check');assert.equal(await q.page.getByRole('button',{name:'Submit Assessment',exact:true}).isDisabled(),true);await click(q,'Check saved assessment');await q.page.getByText('Assessment submitted',{exact:true}).waitFor();assert.equal(posts,1);assert.equal((await api(s,'/api/interviews/I-A01/assessment','GET',undefined,'u-int-content')).body.assessment.comment,'Independent uncertain response check');await snapshot(q,'c10-recovered');report.requests=q.requests;});
})().catch(e=>{report.fatal=e.stack;process.exitCode=1;console.error(e);}).finally(async()=>{for(const c of contexts){try{await c.unrouteAll({behavior:'wait'});await c.close();}catch{}}if(browser)await browser.close();for(const [i,s] of servers.entries()){fs.writeFileSync(path.join(out,`mock-${i}-${s.mode}.log`),s.logs());s.child.kill();}fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({checks:report.checks.length,findings:report.findings,fatal:report.fatal}));if(report.findings.length)process.exitCode=1;});
