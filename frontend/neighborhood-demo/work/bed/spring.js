// Three days of neighbour life. Facts survive a reload; short animations do not.
const spring=(()=>{
 let running=false,demo=0,frozen=false,menu=false,inviting=false,sequence=[],wait=0,arrival=false
 let seeded=0,planted=0,returning=false,hand=null,heldSeconds=0
 const state=()=>({seeded,planted,inviting})
 const plants=[],models={}
 function pot(x,y,z){
  const p=cluster(x,y,z),growth=new T.Group(),buds=new T.Group()
  p.add(growth);growth.add(buds)
  C(0xa3563f,0,.08,0,.108,.16,.068,p)
  C(0xd68658,0,.148,0,.121,.034,.12,p)
  C(0x412c22,0,.165,0,.104,.01,.104,p)
  growth.position.y=.16
  for(let j=0;j<5;j++){
   const a=j*2.4,l=.23+.045*(j%3),stem=new T.Group()
   growth.add(stem);stem.rotation.z=.37*cos(a);stem.rotation.x=.36*sin(a)
   C(0x597444,0,l/2,0,.004,l,.005,stem)
   for(let i of [-1,1]){
    const leaf=obj(new T.SphereGeometry(1,10,7),i>0?0x607d43:0x405d34,i*.036,l*.59+i*.032,0,stem)
    leaf.scale.set(.023,.069,.013);leaf.rotation.z=-i*.94
   }
   const tip=new V(0,l,0).applyQuaternion(stem.quaternion)
   for(let k=0;k<5;k++){
    const petal=obj(new T.SphereGeometry(.021,10,7),j%2?0xe66365:0xc83152,tip.x+.019*sin(k*1.257),tip.y+.017*cos(k*1.257),tip.z,buds)
    petal.scale.z=.65
   }
   obj(new T.SphereGeometry(.013,8,6),0xf7c669,tip.x,tip.y,tip.z+.018,buds)
  }
  plants.push({p,growth,buds});return p
 }
 let garden,doorPot,deskPot
 lifeAdd(1,()=>{
  garden=pot(2.81,.008,.91);garden.scale.setScalar(1.7)
  doorPot=pot(-2.59,.016,.92);doorPot.scale.setScalar(.68);doorPot.visible=false
  lifeBind(1,garden,()=>!planted?'看看空花盆':'看看凤仙花',()=>notice(!planted?'花盆里只有一层松土。':days.day===planted?'土还是湿的，王姨刚浇过水。':days.day===planted+1?'一对嫩叶钻出了泥土。':'第一朵粉红色的小花开了。'))
  lifeBind(1,doorPot,()=>returning?'接过王姨手里的花':'收下王姨留下的花',takeFlower)
  for(const [key,color] of [['seeds',0xd0a876],['jasmine',0x356452],['mandarin',0xeb8526],['cake',0xe5c194]]){
   const o=models[key]=cluster(0,0,0);o.visible=false
   if(key==='mandarin'){obj(new T.SphereGeometry(.067,18,12),color,0,0,0,o);C(0x536c37,0,.067,0,.013,.012,.013,o)}
   else if(key==='jasmine'){C(color,0,0,0,.055,.15,.055,o);C(0xd4b478,0,.073,0,.058,.017,.058,o);C(0xe5d6b3,0,0,0,.056,.049,.056,o)}
   else{B(color,0,0,0,.145,key==='cake'?.079:.19,key==='cake'?.12:.016,.006,o)
    B(0xb94337,0,0,0,.023,key==='cake'?.081:.192,key==='cake'?.122:.018,.002,o)
    if(key==='seeds')B(0x476043,0,.015,0,.147,.036,.022,0,o)}
  }
 })
 lifeAdd(0,()=>{
  deskPot=pot(-2.76,.823,-.23);deskPot.scale.setScalar(.68);deskPot.visible=false
  lifeBind(0,deskPot,'看看王姨的凤仙花',()=>notice('王姨说，等这盆花结了籽，再分给楼里的邻居。'))
 })
 function refresh(){
  const age=days.day-planted
  plants[0].growth.visible=planted>0&&age>0
  plants[0].growth.scale.setScalar(age===1?.36:1)
  plants[0].buds.visible=age>=2
  doorPot.visible=facts.has('flowerLeft')&&!facts.has('flowerHome')
  deskPot.visible=facts.has('flowerHome')
  dirty=true
 }
 function takeFlower(){
  if(facts.has('flowerHome'))return
  facts.add('flowerHome');mo.connect(1);mo.feel('以前从来没人给我送过花。放在书桌上，刚好。');refresh()
  community.record('plantHome','王姨送的凤仙花，已经摆在 203 的书桌上。')
  if(returning)sayLine('花还小，先放你桌上。以后开花了，记得叫我来看看。',false,'谢谢王姨。','王姨：')
  else notice('纸条上写着「小默，你送的种子发芽了。这盆是我养的，送给你。王姨」')
 }
 function handoff(i,id){
  if(id==='seeds'&&i)seeded=days.day
  if(!running||toys.carrying||busy||hand)return
  const o=models[id];scene.add(o);o.visible=true;o.userData.foreground=true
  hand={o,i,start:lifeTime};keys.clear();busy=true;drag=false;focusMove=null
 }
 function pass(){
  const {o,i,start}=hand,u=Math.min(1,(lifeTime-start)/1.32),a=i?neighbours.wang:npc
  const end=a.position.clone().add(new V(-.19,1,.36).applyQuaternion(a.quaternion))
  const give=smooth((u-.21)/.55),down=smooth((u-.77)/.23)
  o.quaternion.copy(cam.quaternion);o.position.copy(local(.095,-.57+.37*smooth(u/.32),-.49)).lerp(end,give)
  o.position.y+=.07*sin(PI*u)-down*.15
  showHands();arm(0,null);arm(1,local(.15,-.38+.12*sin(PI*u)-down*.35,-.39-.25*give),-.27,.19)
  reach(a,(1-down)*smooth(u/.55));dirty=true
  if(u>=1){o.visible=false;o.removeFromParent();o.userData.foreground=false;hands.visible=false;hand=null;busy=false}
 }
 function reach(a,k){
  for(const m of a.children){const w=m.morphTargetInfluences;if(!w)continue
   for(let j=0;j<6;j++)w[j]*=1-k*.71
   w[0]+=k*.71
  }
 }
 function say(rows){sequence=rows;wait=lifeTime}
 function dialogue(){
  if(!sequence.length||busy||modeUI||pendingReply||lineActive(performance.now())||lifeTime<wait)return
  const [name,text,delay=0]=sequence.shift()
  if(name==='end'){if(visitRoom===1)nextVisit('return');else visit='home';facts.add('invitedMeal');inviting=false;days.reserve();notice('陈伯给你留了座，去 204 一起吃饭吧。');return}
  sayLine(text,name==='陈伯','',name+'：');subtitle.style.left='50%';subtitle.style.top='74%';subtitle.classList.add('reaction')
  wait=lifeTime+speechDuration/1000+delay
 }
 function options(i){
  if(!running)return
  if(i&&returning&&!facts.has('flowerHome')){
   option('收下凤仙花',takeFlower)
   option('王姨，还是放您窗台吧',()=>{
    returning=false;heldSeconds=0;facts.add('flowerDeclined');refresh()
    cancelDialogue();sayLine('也成。我养着，你路过可得来看看。',false,'','王姨：')
    community.record('declinedFlower','王姨把凤仙花留在了自己那边。')
   })
  }
  if(!i&&inviting&&visit==='knock'&&!sequence.length){
   option('回应陈伯的邀请',answer)
  }
 }
 function answer(){
  if(sequence.length)return
  cancelDialogue()
  say([['陈伯',facts.has('askedToStay')?'小默，上回是你来问，今天换我来喊你吃饭啦！':'小默，吃饭啦！'],['陈默','陈伯，今天又煮多了吗？',.55],['陈伯','没有。',.4],['陈伯','今天是专门给你做的。'],['end']])
 }
 function wangRoutine(dt,actor,move,face,change){
  if(!running||stage!==10||hand)return false
  if(facts.has('flowerDeclined')||!seeded||facts.has('flowerHome')&&!returning)return false
  const canPlant=!planted
  const canReturn=planted&&days.day>=Math.max(3,planted+1)&&!facts.has('flowerLeft')&&!facts.has('flowerHome')&&days.hour>=7&&days.hour<21
  if(!canPlant&&!canReturn&&!returning)return false
  if(room!==1&&canPlant){planted=seeded;refresh();return false}
  if(canReturn&&!returning){returning=true;heldSeconds=0}
  actor.visible=true
  const target=returning?[-1.46,.38]:[2.78,.29]
  const dx=target[0]-actor.position.x,dz=target[1]-actor.position.z
  const at=Math.hypot(dx,dz)<.17
  move(dt,room===1?cam.position:offCamera,false,false,false,false,{id:'flowers',x:target[0],z:target[1],direct:true,clearance:.35,face:returning?-2.02:0,speed:.92})
  face(dt)
  if(returning&&!facts.has('flowerHome')){
   doorPot.visible=true
   if(room===1){doorPot.position.set(-.23,.85,.29).applyQuaternion(actor.quaternion).add(actor.position);reach(actor,1)}
  }
  if(at){
   if(returning&&heldSeconds===0){
    impact();impact(.27);notice('王姨在 203 门口，手里捧着一盆花。')
    if(room===1&&!lineActive(performance.now()))sayLine('小默！这儿有盆花给你。',false,'','王姨：')
   }
   heldSeconds+=dt
   if(!returning)reach(actor,sin(Math.min(1,heldSeconds/2)*PI))
  }
  if(!returning&&heldSeconds>2){
   planted=days.day;heldSeconds=0;refresh();change('pass')
   community.record('plant','王姨把你送的凤仙花种在走廊的空盆里。')
  }else if(returning&&(heldSeconds>=12||facts.has('flowerHome'))){
   returning=false;heldSeconds=0;facts.add('flowerLeft');doorPot.position.set(-2.59,.016,.92);refresh();change('threshold')
   if(!facts.has('flowerHome'))notice('王姨把花和纸条留在了 203 门边。')
  }
  dirty=true;return true
 }
 let lastDay=0,helloAt=0,bannerTime=0
 const banner=document.createElement('div')
 banner.id='springTitle';banner.hidden=true;document.body.append(banner)
 function title(text,sub,duration=4){
  banner.innerHTML='<b>'+text+'</b><div>'+sub+'</div>';banner.hidden=false;bannerTime=lifeTime+duration
 }
 function shared(){
  if(!running||!facts.has('invitedMeal')||facts.has('springEnd'))return
  facts.add('springEnd');title('留一截春天','从一个人的泡面，到两个人的晚饭。',7)
 }
 function tick(dt){
  if(!running||document.hidden)return
  if(stage===10&&room===1&&!facts.has('morningMeet')&&!busy&&!modeUI)arrive()
  if(hand)pass()
  if(!banner.hidden&&lifeTime>=bannerTime)banner.hidden=true
  if(stage===10&&!modeUI&&!busy){
   if(lastDay!==days.day){
    lastDay=days.day;refresh()
    if(lastDay<=3)title(['','第一天 · 搭把手','第二天 · 被人记住','第三天 · 多一双筷子'][lastDay],['','对准床按 E，可以休息到明早','听听门外的动静','傍晚，回家看看吧。'][lastDay])
    if(days.day===2&&room===0){impact(.3);impact(.75)}
   }
   const calm=!pendingReply&&!lineActive(performance.now())&&!guestSeat.sitting&&!days.napping
   if(days.day>=2&&!facts.has('morningVoice')&&room===0&&calm&&!visiting()){
    facts.add('morningVoice');sayLine('老陈，在家吗？我把上回借的碗送来了。',false,'','门外的王姨：')
   }
   if(days.day>=3&&days.hour>=17&&days.hour<21&&!facts.has('invitedMeal')&&!inviting&&
     !bonds.profile(0).hurt&&(facts.has('supper')||facts.has('listened')||facts.has('covered'))&&
     (visit==='home'||visit==='idle')&&!neighbours.observe().phase&&!neighbours.inside&&!returning&&calm){
    inviting=true;facts.add('coming')
    if(room===2){answer()}else nextVisit('leaving')
   }
   if(inviting&&visit==='knock'&&room===1&&!sequence.length&&calm&&cam.position.distanceTo(npc.position)<2.45)answer()
   if(inviting&&visit==='knock'&&visitTime>24&&!sequence.length&&room===0){
    inviting=false;facts.add('invitedMeal');days.reserve();nextVisit('return');notice('陈伯在门外喊了一声：「饭在桌上，等你来！」')
   }
   dialogue()
   if(!sequence.length&&calm&&!inviting&&!returning&&!neighbours.observe().phase&&lifeTime>helloAt&&room===1){
    for(const [i,a] of [npc,neighbours.wang].entries()){
     if(!a.visible||bonds.profile(i).hurt||a.position.distanceTo(cam.position)>2.28||facts.has('hello'+days.day+i))continue
     if(!i&&visiting()||i&&days.day>=2&&!seeded&&!facts.has("seedHint"))continue
     if(i&&!neighbours.inside&&a.position.z<-.9)continue
     facts.add('hello'+days.day+i);helloAt=lifeTime+23
     if(i)neighbours.pause();else dialogHold=2.7
     sayLine(i?'小默，出门呀？':days.hour<12?'早啊，小默。昨晚睡得好不好？':'小默，回来啦？',!i,'',i?'王姨：':'陈伯：')
     break
    }
   }
  }
  if(!demo&&!busy&&!modeUI&&!sequence.length&&lifeTime>saveAt){saveAt=lifeTime+2;save()}
 }
 const slot='spring.apartment.v1',launch='spring.next',labels=['一个人的卧室','第一次搭把手','老收音机','门外的谈话','一包花种','午后的毯子','门前的花','多一双筷子']
 let saveAt=0,unavailable=false
 const snapshot=()=>({
  version:1,stage,room,metInside,pos:cam.position.toArray(),yaw,pitch,
  parcel:parcel.position.toArray(),parcelRoom:rooms.findIndex(r=>r.includes(parcel)),
  facts:[...facts],memories:neighbour.messages.slice(),radio:{on:radio.on,soft:radio.soft,freq:radio.freq},
  gifts:presents.snapshot(),calendar:days.snapshot(),people:neighbours.snapshot(),story:state(),
  scores:[0,1].map(i=>{const a=bonds.profile(i);return {total:a.total,hurt:a.hurt,last:a.last,seen:[...a.seen],thanks:a.thanks}}),
  mind:mo.snapshot(),firstBowl:firstMeal.snapshot(),giftKind,delivery,clean,tea:!!cups.visible,box:dropCounts.slice(),tidyBed:toys.bedMade
 })
 function save(){
  if(!running||demo||busy||sequence.length||neighbours.observe().phase==='join'||dreamActive||hand||radio.ready)return false
  try{localStorage.setItem(slot,JSON.stringify(snapshot()));return true}
  catch{if(!unavailable){notice('浏览器不允许保存，进度仅在本次有效。');unavailable=true}return false}
 }
 function read(){
  try{
   const d=JSON.parse(localStorage.getItem(slot))
   if(d&&d.version===1&&[0,1,2,3,4,6,7,9,10,11,12].includes(d.stage)&&rooms[d.room]&&d.scores?.length===2&&Array.isArray(d.facts)&&d.calendar&&d.story&&d.gifts&&d.people)return d
  }catch{}
 }
 function restore(d){
  stage=d.stage;metInside=d.metInside||stage>=4
  for(const k of d.facts)facts.add(k)
  neighbour.messages.push(...d.memories);Object.assign(radio,d.radio)
  d.scores.forEach((a,i)=>Object.assign(bonds.profile(i),a,{seen:new Set(a.seen)}))
  presents.restore(d.gifts);days.restore(d.calendar);mo.restore(d.mind);neighbours.restore(d.people)
  ;({seeded,planted}=d.story)
  dropCounts=d.box||[0,0,0];delivery=d.delivery;giftKind=d.giftKind
  if(delivery==='placed')deskGift.userData.reveal()
  if(delivery==='step'){doorGift.userData.reveal();doorGift.children[2].visible=true;doorGift.children[2].position.x=.18}
  if(delivery==='held')placeMark.visible=true
  cups.visible=d.tea;peels.visible=facts.has('fruit')||bonds.profile(0).seen.has('give_mandarin_fav')
  if(facts.has('invitedMeal')&&days.hour>=17&&days.hour<21)days.reserve()
  if(d.clean&&!clean)tidy()
  if(d.tidyBed)toys.makeBed()
  if(facts.has('coming')&&!delivery&&!facts.has('invitedMeal')&&!d.story.inviting)facts.delete('coming')
  visit=facts.has('coming')?'home':'idle';visitRoom=2
  if(stage===1)tasks[1][2]=d.parcelRoom
  if(stage===2||stage===3||stage>=4||d.parcelRoom!==1){
   rooms[1]=rooms[1].filter(o=>o!==parcel)
   if(!carryingBox())rooms[stage>=4?2:d.parcelRoom].push(parcel)
  }
  if(!carryingBox())parcel.position.fromArray(d.parcel)
  if(stage===9||stage===10){
   tray.visible=true;tray.position.set(-2.62,.813,-.855)
   if(stage===10){lid.rotation.x=.26;lid.position.set(-.12,.028,-.425);spoken.add(10)}
  }
  go(d.room);focusTask(true);firstMeal.restore(d.firstBowl)
  cam.position.fromArray(d.pos);yaw=d.yaw;pitch=d.pitch;cam.rotation.set(pitch,yaw,0,'YXZ');stepPos.copy(cam.position)
  if(metInside){npc.position.set(-1.69,.005,.61);npc.rotation.y=PI/2}
  if(carryingBox())carry(performance.now())
  if(stage===11||stage===12)placeMeal(performance.now())
  refresh();lastDay=days.day
  if(d.story.inviting){inviting=true;if(room===2)answer();else nextVisit('leaving')}
 }
 function preset(n){
  const d=snapshot()
  d.stage=n===1?0:n===2?1:n===3?4:10
  d.room=[0,0,1,2,1,1,2,0,0][n]
  d.calendar.minutes=[0,1050,1050,1050,1920,2010,2220,3360,3960][n]
  if(n>=3){d.parcel=[-.1,.825,.39];d.parcelRoom=2;d.facts.push('box');d.scores[0].seen.push('box');d.scores[0].total=2}
  if(n>=4){
   d.facts.push('radio','meal','coming','visit','morningVoice');d.scores[0].seen.push('radio');d.scores[0].total=4
   d.radio.on=true;d.radio.freq=97;d.delivery='placed'
  }
  if(n>=4)d.facts.push('ateFirst','returnedFirst')
  if(n>=5){d.people.knows=true;d.people.met=true;d.people.done=['bowl','onions','call'];d.people.reported=true}
  if(n>=6){d.facts.push('birthday','partyVisit');d.calendar.seen=['party']}
  if(n>=7){
   d.story.seeded=d.story.planted=2;d.gifts.stock=d.gifts.stock.filter(k=>k!=='seeds')
   d.gifts.learned[1].push('seeds');d.scores[1].seen.push('give_seeds_fav');d.scores[1].total=2
  }
  if(n===8){d.facts.push('flowerHome','flowerLeft','covered','listened','supper','together');d.calendar.supperCount=1;d.scores[0].total=9;d.scores[0].seen.push('supper','cover','listen')}
  delete d.mind;restore(d);lastDay=days.day
  const views=[
   null,[1.05,1.64,.24,.15,1.35,2.82],[-2,1.57,.56,-1.22,.55,-.82],
   [-1.63,1.49,1.31,-2.25,1,.38],[-1.63,1.47,.62,-1.22,1.17,-.51],
   [1.52,1.53,.52,2.7,1.26,-.24],[-1.21,1.51,1.26,.45,1,-.4],
   [.15,1.58,1.41,.15,1.27,2.83],[.15,1.58,1.41,.15,1.27,2.83]]
  const [x,y,z,a,b,c]=views[n];aim(x,y,z,new V(a,b,c),n===4?76:65)
  if(n===4){neighbours.prepareDemo();community.toggle()}
  if(n===5)neighbours.prepareGift()
  if(n===6)npc.position.set(.45,0,-1.04)
  if(n===7)neighbours.wang.position.set(-.78,.01,.19)
  if(n===7||n===8)notice('等门铃响起，按 E 打开 203 的门。')
  if(n===8)npc.position.set(-1.47,.01,1.56)
  if(n===1)dreamIntro()
 }

 const front=document.createElement('div'),badge=document.createElement('div')
 function arrive(){
  if(room===1&&returning&&!facts.has('flowerHome')&&cam.position.x< -1.7){
   aim(-2.71,1.54,-.27,new V(-1.46,1.21,.38),68)
   stepPos.copy(cam.position);notice('王姨捧着一盆花，靠近她按 E。')
  }
  if(running&&!demo&&stage===10&&room===1&&days.day>=2&&!facts.has('morningMeet')&&['home','idle'].includes(visit)&&!neighbours.inside&&!neighbours.observe().phase){
   facts.add('morningMeet');neighbours.prepareDemo()
   if(cam.position.x< -1.7)aim(-1.63,1.47,.62,new V(-1.22,1.17,-.51),76)
  }
 }
 let stoppedAt=null
 function suspend(on){
  if(on&&stoppedAt===null){
   stoppedAt=performance.now();clearTimeout(timer)
   if(voice)speechEngine.pause()
   sound?.suspend()
  }else if(!on&&stoppedAt!==null){
   const delta=performance.now()-stoppedAt;stoppedAt=null
   speechStart+=delta
   if(lineUntil)lineUntil+=delta
   if(voice){voiceEnd+=delta;speechEngine.resume()}
   if(subtitle.style.opacity==='1')timer=setTimeout(hideLine,Math.max(120,lineUntil-performance.now()+180))
   if(!muted)sound?.resume()
  }
 }
 function show(page){
  if(running)suspend(true)
  menu=page;mouseLook.sync();front.hidden=false;keys.clear();drag=false;document.body.classList.add('front')
  const saved=read()
  front.innerHTML='<div><small>二楼　 /　 203 室</small><h1>'+({main:'留一截春天',demo:'演示选段',settings:'游戏设置',confirm:'重新开始？'})[page]+'</h1><section></section><p></p></div>'
  function item(id,label,fn){
   const b=document.createElement('button');b.id='spring-'+id;b.textContent=label;b.onclick=e=>{fn();if(e.isTrusted&&running&&!menu&&!dreamActive)mouseLook.request()};front.querySelector('section').append(b)
  }
  const back=()=>running?close():show('main')
  if(page==='main'){
   if(saved)item('continue','继续游戏　·　第 '+(1+Math.floor(saved.calendar.minutes/1440))+' 天',()=>start('load'))
   item('new','新的故事',()=>saved?show('confirm'):start('new'))
   item('demo','演示选段',()=>show('demo'))
   item('settings','设置',()=>show('settings'))
  }else if(page==='demo'){
   labels.forEach((x,i)=>item(i+1,'0'+(i+1)+'　'+x,()=>choose(i+1)))
   item('back','返回',back)
   front.querySelector('p').textContent='独立演示，不覆盖故事进度。'
  }else if(page==='confirm'){
   item('yes','覆盖本机进度，重新开始',()=>start('new'));item('back','取消',back)
  }else{
   profiles.forEach((p,i)=>item('profile'+i,(i===quality?'●　':'○　')+p.name,()=>{setProfile(i);show(page)}))
   item('sound',muted?'声音　关':'声音　开',()=>{muted=!muted;try{localStorage.setItem('spring.mute',String(muted))}catch{};show(page)})
   item('back','返回',back)
  }
 }
 function close(){
  if(!frozen)suspend(false)
  menu=false;front.hidden=true;document.body.classList.remove('front');dirty=true
 }
 function status(){
  badge.hidden=!demo
  badge.textContent=(frozen?'暂停　':'')+labels[demo-1]+'　 F2 选段　F4 暂停　F6 重播'
 }
 function start(which){
  running=true;close();demo=Number(which)||0;status();refresh()
  if(demo)preset(demo)
  else if(which==='load'&&read())restore(read())
  else dreamIntro()
  saveAt=lifeTime+1
 }
 function choose(n){
  if(!running)return start(n)
  try{sessionStorage.setItem(launch,String(n));location.reload()}catch{notice('浏览器禁止切换选段，请刷新页面。')}
 }
 function key(e){
  if(menu){
   if(e.code==='Escape'&&menu!=='main')running?close():show('main')
   if(e.code==='F2') {e.preventDefault();show('demo')}
   if(menu==='demo'&&/^Digit[1-8]$/.test(e.code))choose(+e.code.slice(-1))
   return true
  }
  if(paused)return false
  if(e.code==='F2'||demo&&['F4','F6'].includes(e.code)){
   e.preventDefault();if(e.repeat)return true
   if(e.code==='F6')choose(demo)
   else if(busy||modeUI)notice('请先完成当前交互。')
   else if(e.code==='F2'){save();show('demo')}
   else{frozen=!frozen;suspend(frozen);keys.clear();drag=false;status()}
   return true
  }
  return frozen
 }
 function boot(){
  const style=document.createElement('style')
  style.textContent=`
  body.front>*:not(canvas):not(#springMenu):not(script):not(style){visibility:hidden}
  #springMenu:not([hidden]){position:fixed;inset:0;z-index:500;display:flex;align-items:center;padding:0 9vw;background:linear-gradient(95deg,#101c1af7,#18231eda 32%,#161d1844 70%,transparent);color:#fff3d8;pointer-events:auto}
  #springMenu>div{max-height:94vh;overflow:auto;padding:5px}
  #springMenu h1,#springTitle b{font:normal clamp(34px,5vw,76px) SimSun,serif;letter-spacing:.13em;margin:.36em 0 .75em}
  #springMenu small,#springMenu p{color:#e6c287;letter-spacing:.12em}
  #springMenu button{display:block;background:#16241eca;color:inherit;border:none;border-left:2px solid #bc9958;font:16px "Microsoft YaHei";margin:5px 0;padding:1.5vh 20px;width:100%;min-width:265px;text-align:left;cursor:pointer}
  #springMenu button:is(:hover,:focus-visible){background:#ead8ae;color:#182420}
  #springTitle,#springBadge{position:fixed;pointer-events:none;left:50%;transform:translateX(-50%);color:#fff2ce;z-index:26;text-align:center;background:#15231feb;padding:10px 22px;top:12%;font:14px "Microsoft YaHei"}
  #springTitle b{font-size:25px;line-height:1.8}#springBadge{top:1%;font-size:12px}
  `
  document.head.append(style);front.id='springMenu';badge.id='springBadge';badge.hidden=front.hidden=true;document.body.append(front,badge)
  window.addEventListener('pagehide',save)
  let next
  try{muted=localStorage.getItem('spring.mute')==='true';next=Number(sessionStorage.getItem(launch));sessionStorage.removeItem(launch)}catch{}
  if(next>=1&&next<=8)return start(next)
  refresh();show('main');renderer.render(scene,cam)
 }
 return {boot,key,save,arrive,tick,shared,options,handoff,wangRoutine,get seeded(){return seeded},get running(){return running},get inviting(){return inviting},get scripted(){return !!sequence.length},get blocked(){return menu||frozen},get holdPair(){return inviting||returning||running&&!demo&&!facts.has('morningMeet')}}
})()
