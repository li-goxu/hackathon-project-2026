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
 await key('r');await sleep(600)
 console.log('audio',await run('sound.state'),await run('speechEngine?.getVoices().filter(v=>v.lang==="zh-CN").map(v=>v.name)'))
 assert.equal(await run('sound.state'),'running')
 await run('window.meter=sound.createAnalyser();mix.connect(window.meter);true')
 for(const effect of ['footstep()','cue(0)','objectCue("门铃")','tune()','speakLine("你好",true)']){
 if(effect==='tune()')await run('go(2);true')
 const peak=await run('(async()=>{'+effect+';let buf=new Float32Array(window.meter.fftSize),m=0;for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,15));window.meter.getFloatTimeDomainData(buf);m=Math.max(m,...buf)}clearInterval(track);return m})()')
 console.log(effect,peak);assert(peak>.001||effect.startsWith('speak'))
 await sleep(1500)
 }
 await run('rooms[1]=rooms[1].filter(o=>o!==parcel);true')
 for(const r of [1,0,2]){
 await run('go('+r+');stage=room===2?3:2;aim(-1.43,1.5,.12,new V(-1.43,1,-1),65);focusTask(true);true')
 await sleep(450);await key('x');await p.waitForSelector('body[data-stage="1"]',{timeout:5000})
 console.log('drop',r,await run('[parcel.position.toArray(),room,rooms.map(a=>a.includes(parcel))]'))
 assert.equal(await run('rooms.filter(a=>a.includes(parcel)).length'),1)
 await key('r');await sleep(900);assert(await p.isVisible('#hold'));await key('e')
 await p.waitForSelector('body[data-stage="'+(r===2?3:2)+'"]',{timeout:6000})
 assert(await run('!rooms.some(a=>a.includes(parcel))&&parcel.parent===scene'))
 }
 await run('stage=6;aim(-1.58,1.53,.75,npc.position.clone().add(new V(0,1.33,0)),65);focusTask(true);true')
 const pos=await run('npc.position.toArray()');await sleep(1400)
 const end=await run('npc.position.toArray()')
 assert.equal(pos[0],end[0]);assert.equal(pos[2],end[2])
 assert(await run('Math.cos(npc.rotation.y-Math.atan2(cam.position.x-npc.position.x,cam.position.z-npc.position.z))>.995'))
 assert.deepEqual(errors,[]);console.log('OK')
 }finally{await b.close()}
})()
