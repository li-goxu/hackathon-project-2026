import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:5189,strictPort:true}})
const browser=await chromium.launchPersistentContext(resolve('.profile'),{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking'],viewport:{width:800,height:500}})
try{
const p=browser.pages()[0],errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e)})
p.on('console',e=>{if(e.type()==='error'){console.log(e.text());errors.push(e.text())}})
await p.goto('http://127.0.0.1:5189/')
const key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms),shot=async name=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));await p.screenshot({path:'shots/'+name+'.jpg',quality:88});console.log(name,await p.locator('strong').textContent())}
await shot('village');await p.click('#start');await shot('before');await key('e');await p.waitForSelector('footer:not(:empty)')
await p.keyboard.down('w')
await p.waitForFunction(()=>document.querySelector('strong').textContent.includes('李婆婆'),null,{timeout:35000}).catch(async e=>{await shot("blocked");throw e})
await p.keyboard.up('w');await key('e')
await p.waitForFunction(()=>document.querySelector('aside').textContent.includes('测量'))
console.log('walk across bridge PASS')
await key('2');await shot('old');await key('e');await shot('measure');await key('e')
const box=await p.locator('#work canvas').boundingBox({timeout:7000})
const xy=(x,y)=>[box.x+x*box.width/420,box.y+y*box.height/800]
for(const y of [610,400,190]){await p.mouse.move(...xy(52,y));await p.mouse.down();await p.mouse.move(...xy(373,y),{steps:10});await p.mouse.up()}
await shot('work');await p.click('#work button:nth-of-type(2)',{timeout:5000})
for(const [x,y] of [[41,51],[378,51],[41,746],[378,746]])await p.mouse.click(...xy(x,y))
await p.click('#work button:last-child');await shot('marks');await p.click('#work button:last-child')
await p.waitForSelector('#hud');await key('3');await shot('new');await key('e');await p.waitForFunction(()=>document.querySelector('aside').textContent.includes('暮色'))
await key('4');await shot('after');await key('e');await p.waitForSelector('#end',{timeout:5000});await shot('ending');await p.click('#end button');await p.keyboard.down('w');await wait(3300);await p.keyboard.up('w')
await p.evaluate(()=>document.exitPointerLock());await wait(200)
await p.mouse.move(400,300);await p.mouse.down()
await p.evaluate(()=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:1122,movementY:-55})))
await p.mouse.up();await shot('inside');await key('1');await shot('reset')
if(errors.length)throw Error(errors.join());console.log('PASS')
}finally{await browser.close();server.httpServer.close()}





