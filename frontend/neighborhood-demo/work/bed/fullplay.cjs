const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{let b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{let p=await b.newPage({viewport:{width:1120,height:700}});const errors=[];p.on('pageerror',e=>(console.error(e.message),errors.push(e.message)))
await p.goto(require('url').pathToFileURL(process.cwd()+'/../../outputs/home.html').href,{waitUntil:'domcontentloaded',timeout:60000})
const sleep=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k)
async function checkDream(skip=false){
 await p.waitForSelector('#wait',{state:'hidden',timeout:60000})
 await p.locator('#spring-new').click()
 if(await p.isVisible('#spring-yes'))await p.locator('#spring-yes').click()
 const dream=p.locator('body[data-stage="dream"] #dream')
 await dream.waitFor({state:'visible',timeout:60000})
 assert.match((await dream.innerText()).replace(/\s/g,''),/妈妈.*我和你爸不在你身边，要好好照顾自己。/)
 assert.equal(await p.isVisible('#mission'),false)
 await sleep(6500)
 assert.equal(await p.getAttribute('body','data-stage'),'dream')
 await key('e')
 await p.waitForSelector('body[data-stage="0"] #mission',{timeout:skip?3500:30000})
 assert.equal(await p.isVisible('#dream'),false)
}
await checkDream()
await sleep(500);await key('Tab');await p.waitForSelector('dialog[open]');for(const n of [0,2,1]){
 await p.locator('#graphics button').nth(n).click()
 await sleep(450)
 if(await p.locator('#graphics button').nth(n).getAttribute('aria-pressed')!=='true')throw Error('profile')
 }
 await key('Escape');await p.waitForSelector('dialog',{state:'hidden'});await key('m');await key('m');await key('h');await key('h');console.log('menu ok')
const stages=[]
for(let i=0;i<15;i++){
await sleep(650)
let stage=await p.getAttribute('body','data-stage')
stages.push(stage)
assert.notEqual(stage,'8','cleaning must stay optional')
console.log(stage,await p.textContent('#guide'))
await p.screenshot({path:'../../outputs/play'+stage+'.jpg'})
if(stage==='10'){await p.keyboard.down('s');await sleep(520);await p.keyboard.up('s');await key('q');await p.waitForSelector('#places button');await key('q');await key('Shift+n');await checkDream(true);if(errors.length)throw Error(errors.join(';'));console.log('restart ok');break}
for(let j=0;j<11;j++){
await key('r');await sleep(580)
if(await p.isVisible('#hold')&&(['6','7'].includes(stage)||!(await p.textContent('#hold')).includes('陈伯 · 互动')))break
await p.keyboard.down('w');await sleep(380);await p.keyboard.up('w')
}
await sleep(230)
await p.screenshot({path:'../../outputs/use'+stage+'.jpg'})
if(!await p.isVisible('#hold'))throw Error('stuck '+stage)
const prior=await p.getAttribute('body','data-room');await key('e')
if(stage==='4'){await p.waitForSelector('#radioLabel');for(let k=0;k<18;k++)await key('ArrowRight')}
if(stage==='6'||stage==='7'){await p.waitForSelector('#neighbour nav');await key('e')}
await p.waitForFunction(([s,r])=>document.body.dataset.stage!==s||document.body.dataset.room!==r,[stage,prior],{timeout:18000})
}
assert.deepEqual(stages.slice(-3),['12','9','10'])
}finally{await b.close()}})()


