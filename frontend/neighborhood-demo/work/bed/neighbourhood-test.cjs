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
assert(!community.active);key('F3');assert(community.active);assert(!neighbours.observe().knows);key('F3');assert(!community.active)
let metWang=false,heardStart=false,heardEnd=false
for(let i=0;i<230;i++){
 nowTest+=1000
 for(let j=0;j<20;j++){
  const dt=.05
  lifeTick(dt);neighbours.tick(dt)
  const obs=neighbours.observe()
  if(obs.line?.[2]==='know'&&!heardStart){assert(!obs.knows);heardStart=true}
  if(obs.knows&&!heardEnd){assert(heardStart);assert.notEqual(obs.line?.[2],'know');heardEnd=true}
  if(room===1&&npc.visible&&visitGoal())moveResident(dt,cam.position,false,false,false,false,visitGoal())
 }
 if(visit==='meeting')metWang=true
}
assert(heardEnd);console.log('PASS F3 toggle and knowledge only after spoken line');assert(metWang);assert(neighbours.report().knows)
assert.equal(neighbours.report().done.sort().join(','),'bowl,call,onions');assert(radio.soft)
go(1);npc.visible=true;npc.position.set(-1,0,0);neighbours.wang.visible=false
const fireTest=()=>{const f={e:{kind:'trash',radius:.06,title:'纸团',o:new T.Group()},v:new V(0,0,-5),r:1,life:0};f.e.o.position.set(-1,1.1,.28);toys.physics(f,.01);assert(f.struck);assert(f.v.z>0)}
const wangBefore=bonds.summary(1)
fireTest();assert(bonds.summary(0).includes('-1'));fireTest();assert(bonds.summary(0).includes('-2'));assert.equal(wangBefore,bonds.summary(1))
bonds.change(0,'apology');const restored=bonds.summary(0);bonds.change(0,'apology');assert.equal(bonds.summary(0),restored)
go(2);npc.visible=true;npc.position.set(0,0,0);npc.quaternion.identity()
assert(!bonds.witness({x:0,z:-1}));assert(bonds.witness({x:0,z:1}))
console.log('PASS impact, repeat, isolation, apology, sight')

// Exercise the actual scene and menu callbacks with a controlled calendar.
cancelDialogue();visit='home';visitRoom=2;metInside=true;entering=false;stage=10
go(2);focusTask(true);npc.visible=true;npc.position.set(-1.48,0,-1.1);aim(-1.42,1.55,1.45,new V(.45,1,.35),76)
const setHour=m=>{cancelDialogue();days.setTime(m);days.tick(.01);cancelDialogue()}
const choose=label=>{const b=rowActions.find(b=>b.textContent===label);assert(b,'missing '+label);b.click()}
setHour(1080);converse();choose('帮忙摆碗筷');cancelDialogue();converse();choose('留下来一起吃面')
assert(days.dining);advance(2);guestSeat.sit();assert(guestSeat.sitting);advance(18);assert(facts.has('supper'),'shared meal')
key('Escape');cancelDialogue();setHour(1220);assert(days.props.wash1.visible)
setHour(1245);assert.equal(days.props.fuse,undefined);assert(days.props.wash1.visible)
setHour(1270);assert(facts.has('dry'))
go(0);focusTask(true);key('KeyT');assert(!modeUI);aimPoint([-1.28,1.5,-.64],new V(0,.7,-.82));key('KeyE');choose('睡到早晨八点');days.tick(.05);assert.equal(days.day,2)
go(2);focusTask(true);npc.visible=true;entering=false;cancelDialogue();assert(days.props.cake.visible);aim(1.85,1.51,1.36,new V(-1.2,1,.9),73);advance(10);assert(neighbours.inside);assert(facts.has('partyVisit'));cancelDialogue();days.wish();assert(facts.has('birthday'));advance(6);assert(!neighbours.inside)
setHour(1440+780);advance(10);assert(days.napping);assert(seated>.8,'nap seat '+npc.position.toArray());days.cover();assert(facts.has('covered'))
days.wake();assert(!days.props.quilt.visible);days.ill();days.tick(.1);days.tick(.1);cancelDialogue();days.tick(.1);assert(days.props.porridge.visible)
go(1);focusTask(true);assert(days.hit(new V(1.05,.24,.87),.06));assert(days.props.soil.visible)
assert(days.gossip().length>1);assert(!neighbours.observe().heardBlanket)
cancelDialogue();go(2);focusTask(true);npc.visible=true;entering=false
converse();key('KeyR');choose('送礼物　·　4');key('Escape');assert.equal(rowActions[selectedRow].textContent,'送礼物　·　4')
choose('送礼物　·　4');choose('先不送了');choose('送礼物　·　4')
const initialScore=bonds.profile(0).total
choose('茉莉花茶　× 1');assert.equal(bonds.profile(0).total,initialScore+2);assert(presents.likes(0).includes('茉莉花茶'))
assert(!presents.likes(1).includes('凤仙花种'))
go(1);focusTask(true);neighbours.wang.visible=true;cancelDialogue()
const beforeWang=bonds.profile(1).total
neighbours.greet();choose('送礼物　·　3');assert(!rowActions.some(b=>b.textContent.includes('茉莉花茶')))
choose('凤仙花种　× 1');assert.equal(bonds.profile(1).total,beforeWang+2);assert(presents.likes(1).includes('凤仙花种'))
neighbours.greet();choose('送礼物　·　2');choose('砂糖橘　× 1');assert.equal(bonds.profile(1).total,beforeWang+3)
assert(!presents.likes(1).includes('砂糖橘'))
cancelDialogue();neighbours.greet();assert(rowActions.some(b=>b.textContent==='聊聊收音机'));assert(!rowActions.some(b=>b.textContent==='聊聊那条毯子'));modal('')
neighbours.testBlanket();neighbours.tick(.05);assert.equal(neighbours.observe().line[2],'blanket');assert(!neighbours.observe().heardBlanket)
cancelDialogue();neighbours.tick(9);assert(neighbours.observe().heardBlanket)
neighbours.greet();choose('聊聊那条毯子');assert($('#speech').textContent.includes('老陈跟我说'))
console.log('PASS second memory, source and follow-up')
console.log('PASS journal, cancel, shared gift stock, preferred and ordinary gifts')
console.log('PASS supper, rain, rest, birthday, nap, blanket, porridge, pot, gossip')
console.log('PASS shared listening, return seat, social memory, bowl, scallions, volume')

`
const springTests=process.argv.includes('--spring')
const checks=play.split('stage=6;')[0].replace('sec*30','sec*12').replace('1000/30','1000/12')+`
spring.start(['meal','lie','honest'].includes(scenario)?'new':scenario);wakeDream();advance(.25)
if(['meal','lie','honest'].includes(scenario)){
 const discard=scenario!=='meal'
 stage=9;metInside=true;facts.add('meal');tray.visible=true;focusTask(true)
 const targetMeal=()=>aimPoint([-1.55,1.54,-.87],new V(-2.62,.96,-.855))
 targetMeal();key('KeyE');advance(3);assert.equal(stage,10)
 key('KeyE');assert.equal(modeUI,'meal');rowActions[discard?1:0].click();advance(4);assert.equal(facts.has('ateFirst'),!discard);assert(!contents.visible)
 key('KeyE');advance(.3);assert.equal(toys.held?.kind,'firstBowl')
 aimPoint([-1.45,1.55,.6],new V(-1.45,.15,1.7));key('KeyE');advance(.2);assert(!toys.carrying)
 aimPoint([-1.45,1.55,.6],soupBowl.position);key('KeyE');advance(.2);assert(toys.carrying)
 for(const [dest,p] of [[1,[.15,1.58,1.41]],[2,[-2,1.55,.52]]]){
  const door=passages.find(q=>q.index===room&&q.to===dest)
  aimPoint(p,door.center);key('KeyE');advance(1.2)
  assert.equal(room,dest);assert.equal(toys.held?.r,dest)
 }
 npc.position.set(-.82,0,-.42);cancelDialogue()
 aimPoint([-1.28,1.54,.82],npc.position.clone().add(new V(0,1.25,0)));key('KeyE')
 rowActions.find(b=>b.textContent==='把空碗还给陈伯').click();if(discard)rowActions[scenario==='lie'?1:0].click();advance(2)
 assert(facts.has('returnedFirst'));assert(!toys.carrying);assert(!soupBowl.visible);assert.equal(bonds.profile(0).seen.has('returnBowl'),!discard)
 if(discard){
  assert(facts.has('discardedMeal'));assert.equal(facts.has('hidMeal'),scenario==='lie')
  if(scenario==='lie'){cancelDialogue();converse();rowActions.find(b=>b.textContent.includes('说实话')).click();assert(!facts.has('hidMeal'))}
  assert(bonds.profile(0).seen.has(scenario==='lie'?'truth':'honestMeal'));console.log('PASS discard',scenario)
 }
 console.log('PASS eat, empty bowl, drop, pickup, two doors and return')
 for(let i=0;i<=360;i++){
  wipeTable(i/60)
  const p=clothProp.position
  assert(p.z-.0635>.39+.21&&p.z+.0635<.86&&p.x-.085>-.42)
 }
 cancelDialogue();days.setTime(1440+1080);days.tick(.05);assert(mo.canAsk())
 converse()
 const ask=rowActions.find(b=>b.textContent==='陈伯，今晚能一起吃吗？');assert(ask);ask.click()
 assert(days.dining&&facts.has('askedToStay'))
 mo.fed();assert(!mo.canAsk())
 console.log('PASS wipe clearance, returned bowl unlocks initiative, hunger clears')

}else if(scenario==='new'){
 assert.equal(days.worldMinutes,1050)
 stage=10;days.tick(1);assert(Math.abs(days.worldMinutes-1051.2)<1e-6)
 assert.equal(WORLD_DAY_MS,1200000)
 stage=10;metInside=true;facts.add('meal');facts.add('radio');radio.on=true;radio.freq=97;focusTask(true)
 days.setTime(1920);advance(.3);assert(facts.has('morningVoice'));assert(Math.abs(clockStamp-days.worldMinutes)<.2)
 go(1);doorArrived();assert.equal(visit,'meeting')
 advance(38);assert(neighbours.observe().knows)
 go(0);doorArrived();days.setTime(3960);advance(2)
 assert(!spring.inviting);assert(!facts.has('flowerLeft'))
 assert(spring.save());console.log('PASS day rollover, morning meeting, no unearned gifts or invitation')
}else{
if(scenario===5){cancelDialogue();presents.give(1,{id:'seeds',who:1})}
advance(scenario===4?35:scenario===7?26:scenario>=4?16:1)
assert.equal(stage,[0,0,1,4,10,10,10,10,10][scenario]);assert.equal(room,[0,0,1,2,1,1,2,0,0][scenario])
if(scenario===4)assert(neighbours.observe().knows)
if(scenario===5)assert.equal(spring.snapshot().story.planted,2)
if(scenario===6){
 const choose=label=>{const b=rowActions.find(b=>b.textContent.includes(label));assert(b,label);b.click()}
 const p=bonds.profile(0),score=p.total
 assert(days.asleep);cancelDialogue();converse();choose('故意拍手');assert(!days.napping&&p.hurt&&p.total===score-2)
 cancelDialogue();converse();choose('道歉');assert(!p.hurt&&p.total===score-1)
 cancelDialogue();openRadioOptions();choose('拧到杂音');assert(radio.freq===88&&p.hurt)
 openRadioOptions();choose('调回戏曲');assert(radio.freq===97&&radio.soft)
 cancelDialogue();converse();choose('道歉');assert(!p.hurt)
 cancelDialogue();days.setTime(1440+1080);days.tick(.05);cancelDialogue();converse();choose('烦不烦');assert(p.hurt&&!days.props.extra.visible)
 cancelDialogue();converse();choose('道歉');assert(!p.hurt&&days.props.extra.visible)
 console.log('PASS nap prank, radio repair, dinner argument and reconciliation')
}
if(scenario===7)assert(facts.has('flowerLeft'))
if(scenario===8){
 assert(spring.inviting);go(1);doorArrived();aim(-2.2,1.54,.54,new V(-1.59,1,.69),65);advance(20)
 assert(facts.has('invitedMeal'));assert(days.props.extra.visible)
 spring.shared();assert(facts.has('springEnd'));console.log('PASS special invitation')
}
assert(!spring.save());console.log('PASS demo',scenario)
}

`
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')).replace('spring.boot()',springTests?'':'dreamIntro()')
 .replace('return {boot,key,save','return {start,snapshot,boot,key,save')
 .replace('return {menu,likes','return {give,menu,likes')
 .replace(/exports.assets = \{ "street":[^\n]+/,'exports.assets = {};')
 .replace('new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })','{domElement:mock(),shadowMap:{},render:noop,setDrawingBufferSize:noop}')
 .replace('new T.TextureLoader()','{load:()=>new T.Texture()}')
 .replace('return {tick,goal,hit,options','return {props,wish,cover,setTime:m=>minutes=m,tick,goal,hit,options')
 .replace('return {tick,key,goal,invite','return {sit,tick,key,goal,invite')
 .replace('return {get bedMade','return {physics,get bedMade')
 .replace('return {tick,deliver()','return {greet,testBlanket(){errand="gossip";state="approach";phase="ready";conversation=days.gossip();index=1;heldTime=dialogHold=0},report:()=>({done:Array.from(done),knows,state,phase}),tick,deliver()')
 .replace('const draw=renderer.render.bind(renderer)',()=> 'loaded=true;muted=true;wakeDream();requestAnimationFrame(frame);'+(springTests?checks:play)+'\nthrow new Error("TEST_DONE");')
if(!script.includes('TEST_DONE')||!script.includes('report:()=>'))throw Error('Missing integration hook')
const compiled=new vm.Script(shim+'\n'+script)
const scenarios=springTests?['meal','lie','honest','new',4,6,1,2,3,5,8,7]:[0]
for(const scenario of scenarios){
 if(springTests&&process.argv[3]&&String(scenario)!==process.argv[3])continue
global.gc?.()
let passed=false
try{compiled.runInNewContext({scenario,localStorage:{setItem(){},getItem(){return null}},Buffer,console,assert:require('node:assert/strict'),TextDecoder,TextEncoder,URL,Blob,structuredClone},{timeout:120000})}catch(e){if(e.message!=='TEST_DONE')throw e;passed=true}
if(!passed)throw Error('Scene test never ran')

}
