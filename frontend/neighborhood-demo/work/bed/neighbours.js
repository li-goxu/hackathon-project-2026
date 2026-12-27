// Each resident owns their mesh, pose clock and navigation state.
const neighbours=(()=>{
 const wang=new T.Group()
 dressResident(wang,WANG_MODEL)
 const moveWang=makeResident(wang)
 const expressWang=installExpressions(wang,'王姨：',95)
 const player=()=>room===1?cam.position:offCamera
 const near=(a,x,z,r)=>Math.hypot(a.position.x-x,a.position.z-z)<r
 const entry={x:2,z:-.58}
 let state='outside',clock=0,door=1
 let heldTime=0,met=false,knows=false,reported=false
 let chatGoal=null
 function change(next){state=next;clock=0}
 function sayWang(t){
  if(room!==1||lineActive(performance.now())||pendingReply)return false
  sayLine(t,false,'','王姨：');heldTime=3;return true
 }
 function greet(){
  if(lineActive(performance.now())){notice('等她说完再聊吧。');return}
  modal('wang')
  residentCard(1,met?'熟悉的邻居':'住在楼道那头',wangMood())
  option(knows&&!reported?'聊聊收音机':'打个招呼',()=>{
   if(knows&&!reported){reported=sayWang('小默，听陈伯说，是你把那台收音机调好的？')}
   else if(!met)bonds.change(1,'hello');else bonds.chat(1)
   met=true
  })
  bonds.apologizeOption(1)
  if(errand==='onions'&&phase==='approach'&&!toys.carrying&&gifts.onions.visible){
   option('我帮您把葱带给陈伯',()=>{
    const o=gifts.onions.clone()
    o.position.copy(wang.position);o.position.y=.22;scene.add(o);rooms[1].push(o)
    gifts.onions.visible=false;done.add('onions');finishPair()
    lifeMovable(1,o,'王姨的葱',.21,'scallions').run()
    sayWang('好，麻烦你啦。')
   })
   option('我今天不方便',()=>{sayWang('行，我自己拿过去。')})
  }
  if(annoyed>0)option('我去把声音调小点',()=>{sayWang('好，轻一点就成。');annoyed=4})
  option('我先回去了',()=>{})
  social.querySelector('nav').insertAdjacentHTML('beforeend','<small>↑ ↓ 选择　E 确认　Esc 返回</small>')
  selectRow(0)
 }
 wang.position.set(2,0,-1.94)
 lifeAdd(1,()=>{
  scene.add(wang)
  plant(3.23,0,-.93,.78)
  lifeBind(1,wang,'王姨 · 打招呼',greet,null,2.35).highlight=[]
  lifeBind(1,wangPivot,'敲 202 的门',()=>{
   impact();if(state==='home'){change('outside');cue(0)}
   else notice('王姨在走廊。')
  },[2,1.45,-1.12])
 })
 const baseBlock=blocked
 blocked=(x,z)=>baseBlock(x,z)||room===1&&wang.visible&&near(wang,x,z,.4)&&!near(wang,cam.position.x,cam.position.z,.4)
 // Meetings reserve both actors. A fact is shared only after its line ends.
 const done=new Set()
 let errand='',phase='',delay=0,index=0,conversation=[],nextOut=0,annoyed=0,callTime=0
 const door204Hall=passages.find(p=>p.index===1&&p.to===2)
 const meeting={id:'neighbour',x:-1.91,z:-.63,face:1.42,direct:true,clearance:.38,speed:.82}
 const gifts={}
 lifeAdd(1,()=>{
  const bowl=gifts.bowl=cluster(0,0,0)
  C(enamel,0,0,0,.105,.085,.055,bowl)
  C(0x396682,0,.026,0,.102,.014,.1,bowl)
  const bag=gifts.onions=cluster(0,0,0)
  C(0x98704a,0,-.09,0,.115,.21,.092,bag)
  for(let j=-3;j<=3;j++){
   C(0xf3eaca,.022*j,.057,0,.012,.15,.016,bag)
   C(j%2?0x507c34:0x829340,.032*j,.212,0,.01,.24,.013,bag).rotation.z=-.1*j
  }
  bag.visible=bowl.visible=false
 })
 const placed={}
 lifeAdd(2,()=>{
  for(const [k,o] of Object.entries(gifts)){
   const m=placed[k]=o.clone()
   m.position.set(k==='bowl'?1.94:1.62,k==='bowl'?1.038:1.2,-2.23)
   scene.add(m)
  }
 })
 function volumeIssue(){return radio.on&&!radio.soft}
 function prepare(){
  if(stage!==10||!['idle','home'].includes(visit)||room===2||lifeTime<nextOut||phase)return false
  errand=!done.has('bowl')?'bowl':!done.has('onions')?'onions':!done.has('call')&&volumeIssue()?'call':''
  if(!errand)return false
  if(errand==='call'){callTime=5;change('phone')}
  else change('approach')
  if(gifts[errand])gifts[errand].visible=true
  phase='approach';return true
 }
 function finishPair(){
  if(visit==='meeting')nextVisit('return')
  if(visit==='answering'){visit=facts.has('coming')?'home':'idle';syncResident()}
  phase='';delay=0;chatGoal=null;nextOut=lifeTime+24+Math.random()*15
  change('threshold')
 }
 function lines(){
  if(errand==='call')return [['王姨','老陈，刚才电话里我一句都没听清。'],['陈伯','哎，我给它调小点。','lower'],['王姨','这下听得清了。谢谢啊。']]
  if(errand==='onions')return [['王姨','自家种的葱，给你留了一把。'],['陈伯','正好，明早给小默煮面用。','gift']]
  const a=[['王姨','老陈，碗给你送回来了。','gift']]
  if(facts.has('radio')&&radio.on&&!knows)a.push(['王姨','哎，你这老家伙又响啦？'],['陈伯','嗯，对门小默给调好的。','know'])
  else a.push(['陈伯','谢谢啊，进来坐坐？'])
  return a
 }
 function speakNext(){
  const row=conversation[index]
  if(!row){finishPair();return}
  if(room===1&&near(wang,cam.position.x,cam.position.z,3.3)){
   if(lineActive(performance.now())||pendingReply)return
   sayLine(row[1],row[0]==='陈伯','',row[0]+'：')
  }
  delay=Math.max(2.5,.8+.19*row[1].length)
  phase='line'
 }
 function updatePair(dt){
  annoyed=Math.max(0,annoyed-dt)
  if(!phase||heldTime>0||dialogHold>0)return
  if(phase==='line'&&room===1&&lineActive(performance.now()))return
  if(errand==='call'&&!volumeIssue()&&!done.has('call')){
   done.add('call');finishPair();return
  }
  if(state==='phone'){
   if((callTime-=dt)>0)return
   change('approach')
  }
  if(state!=='approach')return
  const arrived=near(wang,-.95,-.29,.13)
  if(phase==='approach'){
   if(clock>18){finishPair();return}
   if(!arrived)return
   if(!['home','idle'].includes(visit)){finishPair();return}
   if(room===1)impact()
   visit='answering';phase='waiting'
  }
  if(phase==='waiting'){
   if(room===2||clock>32){finishPair();return}
   if(!nearSpot(exitGoal,.15))return
   if(room===1&&Math.hypot(cam.position.x+1.82,cam.position.z+.88)<.49)return
   nextVisit('cross');visit='meeting';chatGoal=meeting;phase='join'
  }
  if(phase==='join'){
   if(clock>38){finishPair();return}
   if(!nearSpot(meeting,.13))return
   conversation=lines();index=0;phase='ready'
   if(errand==='call'){annoyed=22;neighbour.react('volume',true)}
  }
  if(phase==='ready'){speakNext();return}
  if(phase!=='line'||(delay-=dt)>0)return
  const effect=conversation[index][2]
  if(effect==='know'){
   knows=true
   if(room===1&&near(wang,cam.position.x,cam.position.z,1.7)){
    conversation.push(['王姨','小默，正说你呢。手真巧！','introduced'])
   }
  }
  if(effect==='introduced'){reported=true;met=true}
  if(effect==='lower'){radio.soft=true;done.add('call');annoyed=10}
  if(effect==='gift'){
   gifts[errand].visible=false;placed[errand].visible=true;done.add(errand)
  }
  index++;phase='ready'
 }
 function giftPose(){
  const o=gifts[errand]
  if(!o||!o.visible)return
  const reach=phase==='line'&&conversation[index]?.[2]==='gift'
  o.position.set(-.215,reach?.96:.82,reach?.39:.13).applyQuaternion(wang.quaternion).add(wang.position)
  for(const m of wang.children){
   const w=m.morphTargetInfluences
   if(w&&reach){for(let i=0;i<6;i++)w[i]*=.28;w[0]+=.72}
  }
 }

 function tick(dt){
  if(document.hidden||paused)return
  if(room===1&&(state!=='home'||door>0))dirty=true
  if(modeUI==='wang'){
   moveWang(dt,player(),false,false,false,true)
   expressWang(dt);return
  }
  if(busy||modeUI)return
  updatePair(dt)
  if(room===1&&visit==='meeting')door204Hall.pivot.rotation.y=1.26
  else if(room===1&&visit==='return')door204Hall.pivot.rotation.y=0
  clock+=dt;heldTime=Math.max(0,heldTime-dt)
  const p=wang.position
  const open=state==='outside'||state==='inside'||state==='threshold'&&near(wang,2,-.6,.55)
  door=T.MathUtils.clamp(door+dt*(open?1.9:-1.9),0,1)
  wangPivot.rotation.y=1.53*smooth(door)
  wang.visible=state!=='home'
  let x=p.x,z=p.z,angle=0
  if(state==='home'){
   if(clock>20||stage===10&&!done.has('bowl')&&clock>3)change('outside')
   return
  }
  if(state==='outside'){
   if(door>.92){x=2;z=-.47}
   if(near(wang,2,-.47,.09)&&!prepare())change(Math.random()<.65?'plant':'pass')
  }else if(state==='plant'){
   x=3.16;z=-.31;angle=PI
   if(clock>6&&!prepare())change(Math.random()<.5?'pass':'threshold')
  }else if(state==='pass'){
   x=1.02;z=-.35;angle=-PI/2
   if(clock>9&&!prepare())change('threshold')
  }else if(state==='approach'){
   x=-.95;z=-.29;angle=-1.93
  }else if(state==='phone'){
   x=1.48;z=-.28;angle=-1.36
  }else if(state==='threshold'){
   x=entry.x;z=entry.z;angle=PI
   if(near(wang,x,z,.1))change('inside')
  }else if(state==='inside'){
   if(door>.94){x=2;z=-1.96}
   if(p.z< -1.88){change('home');for(const o of Object.values(gifts))o.visible=false}
  }
  const stopped=heldTime>0
  const yielding=npc.visible&&room===1&&near(npc,x,z,.57)
  moveWang(dt,player(),false,false,yielding,stopped,{id:state,direct:true,x,z,face:angle,clearance:.5,speed:.82})
  expressWang(dt);giftPose()
 }
 function wangMood(){return annoyed>0?'还有点介意刚才的声音':state==='plant'?'看看门口的花':'在附近走动'}
 return {tick,deliver(){placed.onions.visible=true;done.add('onions');bonds.change(1,'onions')},wang,pause(){heldTime=3},lowered(){if(annoyed>0||errand==='call'&&phase){annoyed=0;bonds.change(1,'soft')}},mood:wangMood,chenGoal:()=>visit==='meeting'?chatGoal:null,pairing:()=>visit==='meeting'&&modeUI!=='talk'}
})()

// One physical chair; returning to the room never resets its position.
const guestSeat=(()=>{
 let place=0,target=0,standing=null,shared=0,invited=false,quiet=false,oldRoom=-1,settle=0
 let pending=false,actionTime=0
 const allowed=()=>room===2&&[6,7,10].includes(stage)&&!busy&&!toys.carrying
 function move(to){
  if(!allowed()||standing||pending)return
  target=to;impact()
 }
 function sit(){
  if(!allowed()||place<.999||target!==1)return
  standing={p:cam.position.clone(),yaw,pitch}
  keys.clear();drag=false;focusMove=null;deselect()
  aim(.45,1.14,1.32,new V(.35,1.12,-.38),75)
  notice('E 起身　·　拖动视角看看四周')
 }
 function leave(){
  if(!standing)return
  cam.position.copy(standing.p);yaw=standing.yaw;pitch=standing.pitch
  stepPos.copy(cam.position);keys.clear();standing=null;shared=0;dirty=true
 }
 function use(){
  if(pending){notice('陈伯正帮你留座。');return}
  if(!allowed()){notice('先把手里的事忙完吧。');return}
  if(target===0){move(1);return}
  if(place<.999)return
  modal('seat');social.innerHTML='<nav><small>餐桌旁</small></nav>'
  option('坐一会儿',sit);option('把椅子推回墙边',()=>move(0));option('算了',()=>{});selectRow(0)
 }
 lifeBind(2,guestChair,()=>target?'坐下或推回椅子':'把椅子拉到桌边',use,null,2.85)
 function invite(){
  if(!radio.on){radio.freq=97;radio.on=true;stationSound()}
  if(target===0)move(1)
  notice('把椅子拉好后，对准椅子按 E 坐下。')
 }
 // The ring route ends behind the chair. Only the last step goes off the ring.
 const back={id:'behind',x:.45,z:-1.05,face:0,speed:.82}
 const seat={id:'同听',x:.45,z:-.43,face:0,speed:.52,direct:true}
 const pull={id:'留座',x:-.86,z:1.74,face:1.25,speed:.82}
 function goal(){
  if(room!==2||entering||visitGoal())return null
  if((standing||settle>0)&&radio.on){
   if(nearSpot(seat,.15)||nearSpot(back,.15)||npc.position.z<-.42&&Math.abs(npc.position.x-.45)<.13)return seat
   return back
  }
  if(npc.position.z<-.25&&npc.position.z>-.88&&Math.abs(npc.position.x-.45)<.15)return {...back,direct:true}
  return pending?pull:null
 }
 function tick(dt){
  if(document.hidden)return
  if(oldRoom!==room){
   if(room===2){invited=false;quiet=false;actionTime=0}
   else{pending=false;settle=0;shared=0}
   oldRoom=room
  }
  if(room!==2||busy||modeUI)return
  if(allowed()&&facts.has('listened')&&!invited&&!quiet&&!standing&&!visitGoal()&&!entering&&teaTime<=0&&!lineActive(performance.now())){
   pending=true;invited=true
  }
  if(pending){
   actionTime+=dt
   if(actionTime>14)pending=false
   else if(nearSpot(pull,.15)){
    gesture=.8;pending=false
    if(!target){target=1;impact()}else guestCup.visible=true
    if(neighbour.mood!=='有点怀念')chenSays('小默，赶巧了，刚开场。')
   }
  }
  if(place!==target){
   place+=Math.sign(target-place)*Math.min(Math.abs(target-place),dt*.86)
   guestChair.position.lerpVectors(chairWall,chairTable,smooth(place));dirty=true
  }
  settle=Math.max(0,settle-dt)
  if(standing){
   settle=2;dirty=true
   if(radio.on&&station(radio.freq)==='戏曲'&&seated>.9&&nearSpot(seat,.12)){
    shared+=dt
    if(shared+1e-8>=6&&!facts.has('listened')){
     invited=true;neighbour.remember('listened','和小默坐在一起听了戏');facts.add('together')
     bonds.change(0,'listen')
    }
   }else shared=0
  }
 }
 function key(e){
  if(!standing)return false
  if(['KeyE','KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code)&&!e.repeat)leave()
  return true
 }
 return {tick,key,goal,invite,rest(){quiet=true;pending=false},get sitting(){return !!standing}}
})()
