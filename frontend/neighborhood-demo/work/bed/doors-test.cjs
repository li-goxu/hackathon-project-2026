const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1120,height:700}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/../../outputs/home.html').href)
 const key=k=>p.keyboard.press(k),sleep=n=>p.waitForTimeout(n)
 await p.waitForSelector('body[data-room="0"]',{timeout:40000})
 await p.waitForSelector('#wait',{state:'hidden'})
 await key('e');await sleep(300)
 await sleep(600)
 async function aimAt(label){
 await key('q')
 const button=p.locator('#places button').filter({hasText:label}).first()
 await button.click({timeout:4500});await sleep(700)
 }
 async function use(label,room,stage){
 await aimAt(label)
 for(let i=0;i<4;i++){
 let text=await p.textContent('#hold')
 if(await p.isVisible('#hold')&&text.includes(label))break
 await p.keyboard.down('w');await sleep(370);await p.keyboard.up('w');await aimAt(label)
 }
 console.log(label,await p.textContent('#hold'),await p.isVisible('#hold'))
 assert(await p.isVisible('#hold')&&(await p.textContent('#hold')).includes(label))
 await key('e');await sleep(1300)
 assert.equal(await p.getAttribute('body','data-room'),String(room))
 assert.equal(await p.getAttribute('body','data-stage'),String(stage))
 }
 await aimAt('打开衣柜')
 await p.keyboard.down('s');await sleep(610);await p.keyboard.up('s');await p.keyboard.down('a');await sleep(360);await p.keyboard.up('a')
 await use('打开衣柜',0,0)
 await p.screenshot({path:'../../outputs/closet.jpg'})
 await use('关上衣柜',0,0)
 await use('开门去走廊',1,1)
 await use('进入陈伯家',2,1)
 await aimAt('开门去走廊')
 await p.keyboard.down('s');await sleep(590);await p.keyboard.up('s')
 await aimAt('开门去走廊');await p.screenshot({path:'../../outputs/inside204.jpg'})
 await use('开门去走廊',1,1)
 await use('进入 203 室',0,1)
 await use('开门去走廊',1,1)
 await use('进入 203 室',0,1)
 assert.deepEqual(errors,[]);console.log('Round trips passed')
 }finally{await b.close()}
})()
