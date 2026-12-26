const {chromium}=require('playwright-core')
;(async()=>{let b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{let p=await b.newPage({viewport:{width:1120,height:700}});p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(process.cwd()+'/../../outputs/home.html').href)
const sleep=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k)
await p.waitForSelector('#wait',{state:'hidden',timeout:60000})
await key('Tab');await p.waitForSelector('dialog[open]');await key('Escape');await p.waitForSelector('dialog',{state:'hidden'});await key('m');await key('m');await key('h');await key('h');console.log('menu ok')
for(let i=0;i<15;i++){
await sleep(650)
let stage=await p.getAttribute('body','data-stage')
console.log(stage,await p.textContent('#guide'))
await p.screenshot({path:'../../outputs/play'+stage+'.jpg'})
if(stage==='10'){await key('e');await p.waitForSelector('body[data-stage="0"]',{timeout:60000});console.log('restart ok');break}
for(let j=0;j<11;j++){
await key('r');await sleep(580)
if(await p.isVisible('#hold'))break
await p.keyboard.down('w');await sleep(380);await p.keyboard.up('w')
}
await sleep(230)
await p.screenshot({path:'../../outputs/use'+stage+'.jpg'})
if(!await p.isVisible('#hold'))throw Error('stuck '+stage)
await key('e')
await p.waitForFunction(s=>document.body.dataset.stage!==s,stage,{timeout:18000})
}
}finally{await b.close()}})()

