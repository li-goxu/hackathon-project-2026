const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:Number(process.argv[3])||960,height:Number(process.argv[4])||600}})
 p.on('pageerror',e=>console.error(e.message))
 const file=require('url').pathToFileURL(process.cwd()+'/../../outputs/home.html').href
 await p.route('**/home.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(process.argv[5]||'../../outputs/home.html','utf8').replace('const draw=renderer.render.bind(renderer)',`
 window.bench=async i=>{
 stage=i;focusTask()
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 let last=0,values=[],calls=[],tris=[]
 for(let j=0;j<85;j++){
 dirty=true
 await new Promise(requestAnimationFrame)
 const t=performance.now()
 if(j>=15){values.push(t-last);calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles)}
 last=t
 }
 const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
 return {room,device:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),ms:median(values),p95:values[Math.floor(values.length*.95)],mean:values.reduce((a,b)=>a+b,0)/values.length,buffer:gl.drawingBufferWidth,calls:median(calls),triangles:median(tris)}
 }
 const draw=renderer.render.bind(renderer)`)}))
 await p.goto(file);await p.waitForSelector('#wait',{state:'hidden',timeout:60000})
 await p.keyboard.press('e');await p.waitForTimeout(300)
 for(const i of [0,4,1]){console.log(await p.evaluate(i=>window.bench(i),i));if(i===4)await p.screenshot({path:'../../outputs/'+(process.argv[2]||'perf')+'.jpg'})}
 }finally{await b.close()}
})()
