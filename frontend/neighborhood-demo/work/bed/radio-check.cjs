const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:800,height:500}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const html=fs.readFileSync('../../outputs/home.html','utf8').replace('const draw=renderer.render.bind(renderer)',`
 window.probe=code=>eval(code)
 const draw=renderer.render.bind(renderer)`)
 await p.route('**/home.html',r=>r.fulfill({body:html,contentType:'text/html'}))
 await p.goto('http://localhost/home.html')
 const run=code=>p.evaluate(c=>window.probe(c),code),key=k=>p.keyboard.press(k),sleep=n=>p.waitForTimeout(n)
 await p.waitForSelector('body[data-room="0"]',{timeout:40000})
 await p.waitForSelector('#wait',{state:'hidden'})
 await key('e');await sleep(300)

 const result=await run("(()=>{go(2);stage=4;focusTask(true);aim(-1.4,1.5,.45,knob.position,65);const step=motion(5);return [.2,.38,.42,.56,.70,.9,1].map(t=>{if(t>.42)radio.freq=t>=.7?102:95;step(t);const p=arms[1].palm;return [t,knob.rotation.x,fingerPad.clone().applyQuaternion(p.quaternion).add(p.position).distanceTo(knob.position.clone().add(new V(.052,0,0)))]})})()")
 console.log(result)
 assert(result.slice(0,3).every(r=>r[1]===0))
 assert(result.slice(1,5).every(r=>r[2]<.002))
 assert(result[3][1]>0&&result[6][1]===1.5)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
