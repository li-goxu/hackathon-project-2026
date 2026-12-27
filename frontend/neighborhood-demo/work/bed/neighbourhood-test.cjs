// Run after node game.cjs. Exercise the built scene without a GPU or speech service.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const html=fs.readFileSync(path.join(__dirname,'../../outputs/home.html'),'utf8')
const shim="\n\nconst atob=s=>Buffer.from(s,'base64').toString('latin1')\nlet onkeydown,onkeyup,onblur,onresize,innerWidth=1024,innerHeight=660,devicePixelRatio=1\nlet nowTest=1,queue=[],performance={now:()=>nowTest}\nconst noop=()=>{},requestAnimationFrame=f=>queue.push(f),setTimeout=(fn,ms)=>{const job={fn,at:nowTest+ms};timers.add(job);return job},clearTimeout=x=>timers.delete(x),timers=new Set(),setInterval=noop,clearInterval=noop\nfunction mock(){\n const o={style:{},dataset:{},children:[],classList:{add:noop,remove:noop,toggle:noop},querySelector:()=>mock(),querySelectorAll:()=>[mock(),mock(),mock(),mock()],getContext:()=>mock(),createRadialGradient:()=>mock(),createLinearGradient:()=>mock(),getImageData:()=>({data:new Uint8Array(1024*1024)}),measureText:()=>({width:65}),append(v){this.children.push(v)},click(){this.onclick?.()},hidden:false}\n o.canvas=o;return new Proxy(o,{get:(x,k)=>k in x?x[k]:noop})\n}\nconst window=mock(),document=mock(),tags=new Map(),Event=class{},dispatchEvent=noop\nwindow.__THREE__=undefined;window.AudioContext=null;window.speechSynthesis=null;document.hidden=false;document.body=mock();document.head=mock()\ndocument.createElement=mock;document.querySelector=s=>{if(!tags.has(s))tags.set(s,mock());return tags.get(s)}\n"
const play=`function advance(sec){
 for(let i=0;i<Math.ceil(sec*30);i++){
 nowTest+=1000/30;for(const job of timers)if(job.at<=nowTest){timers.delete(job);job.fn()}const run=queue;queue=[];for(const f of run)f(nowTest)
 }
}
function aimPoint(pos,target){aim(...pos,target,65);focusTask(true);advance(.1);updateSelection()}
function key(code){onkeydown({code,preventDefault:noop});onkeyup({code})}

stage=6;go(2);metInside=true;entering=false;radio.on=true;radio.freq=97;facts.add('radio');spoken.add(6);npc.position.set(-1.4,0,-.9);focusTask(true);aim(-1.62,1.43,1.22,new V(-.73,.66,2.06),73);window.atSeat=()=>[guestSeat.sitting,npc.position.toArray(),seated,doing,Array.from(facts),modeUI,guestChair.position.x];window.lookChair=()=>aim(-.56,1.46,1.85,new V(.45,.455,1.28),68);
advance(1);key('KeyE');advance(2);window.lookChair();advance(.5);key('KeyE');key('KeyE');advance(3);assert(!facts.has('listened'));document.hidden=true;advance(7);document.hidden=false;assert(!facts.has('listened'));advance(15);assert(facts.has('listened'));key('Escape');assert(!guestSeat.sitting)
advance(4);assert(!guestCup.visible);go(1);focusTask(true);advance(2);go(2);focusTask(true);aim(-1.68,1.62,1.9,new V(.4,.7,.4),68);advance(17);console.log('cup',guestCup.visible,npc.position.toArray());assert(guestCup.visible)
stage=10;go(1);metInside=true;visit='home';visitRoom=2;facts.add('meal');facts.add('coming');radio.on=true;radio.soft=false;radio.freq=97;npc.position.set(-1.47,0,2);focusTask(true);aim(.4,1.42,.56,new V(-1.43,1.14,-.44),71)
let metWang=false
for(let i=0;i<230;i++){
 nowTest+=1000
 for(let j=0;j<20;j++){
  const dt=.05
  lifeTick(dt);neighbours.tick(dt)
  if(room===1&&npc.visible&&visitGoal())moveResident(dt,cam.position,false,false,false,false,visitGoal())
 }
 if(visit==='meeting')metWang=true
}
console.log(neighbours.report());assert(metWang);assert(neighbours.report().knows)
assert.equal(neighbours.report().done.sort().join(','),'bowl,call,onions');assert(radio.soft)
go(1);npc.visible=true;npc.position.set(-1,0,0);neighbours.wang.visible=false
const fireTest=()=>{const f={e:{kind:'trash',radius:.06,title:'纸团',o:new T.Group()},v:new V(0,0,-5),r:1,life:0};f.e.o.position.set(-1,1.1,.28);toys.physics(f,.01);assert(f.struck);assert(f.v.z>0)}
const wangBefore=bonds.summary(1)
fireTest();assert(bonds.summary(0).includes('-1'));fireTest();assert(bonds.summary(0).includes('-2'));assert.equal(wangBefore,bonds.summary(1))
bonds.change(0,'apology');const restored=bonds.summary(0);bonds.change(0,'apology');assert.equal(bonds.summary(0),restored)
go(2);npc.visible=true;npc.position.set(0,0,0);npc.quaternion.identity()
assert(!bonds.witness({x:0,z:-1}));assert(bonds.witness({x:0,z:1}))
console.log('PASS impact, repeat, isolation, apology, sight')
console.log('PASS shared listening, return seat, social memory, bowl, scallions, volume')

`
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))
 .replace(/exports.assets = \{ "street":[^\n]+/,'exports.assets = {};')
 .replace('new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })','{domElement:mock(),shadowMap:{},render:noop,setDrawingBufferSize:noop}')
 .replace('new T.TextureLoader()','{load:()=>new T.Texture()}')
 .replace('return {explore(){','return {physics,explore(){')
 .replace('return {tick,deliver()','return {report:()=>({done:Array.from(done),knows,state,phase}),tick,deliver()')
 .replace('const draw=renderer.render.bind(renderer)',()=> 'loaded=true;muted=true;wakeDream();requestAnimationFrame(frame);'+play+'\nthrow new Error("TEST_DONE");')
if(!script.includes('TEST_DONE')||!script.includes('report:()=>'))throw Error('Missing integration hook')
let passed=false
try{vm.runInNewContext(shim+'\n'+script,{Buffer,console,assert:require('node:assert/strict'),TextDecoder,TextEncoder,URL,Blob,structuredClone},{timeout:60000})}catch(e){if(e.message!=='TEST_DONE')throw e;passed=true}
if(!passed)throw Error('Scene test never ran')
