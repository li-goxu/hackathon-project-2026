// Shared memories are recorded only when the corresponding action succeeds.
function createNeighbour(){
 const facts=new Set(),messages=[],cool=new Map()
 let elapsed=0,misses=0,upset=0,warm=0,thoughtful=0
 const names=['隔壁邻居','熟悉的邻居','亲近的朋友','像家人一样']
 return {
  facts,messages,
  remember(k,text){
   if(facts.has(k))return false
   facts.add(k);messages.unshift(text);if(k==='radio'||k==='visit')warm=24;if(k==='flower'||k==='listened')thoughtful=28;return true
  },
  get relation(){return names[facts.has('visit')&&facts.has('together')&&facts.has('radio')?3:facts.has('radio')?2:facts.has('box')?1:0]},
  get mood(){return upset>0?'有点无奈':thoughtful>0?'有点怀念':warm>0?'很高兴':'心情平静'},
  get gift(){return facts.has('flower')?'flower':facts.has('fruit')?'orange':'note'},
  tick(dt){warm-=dt;thoughtful-=dt;upset=Math.max(0,upset-dt);for(const [k,v] of cool)if(v<=dt)cool.delete(k);else cool.set(k,v-dt)},
  react(k,annoyed=false){if(cool.has(k))return false;cool.set(k,15);if(annoyed)upset=30;return true},
  roll(dt,rng=Math.random){
   if(!facts.has('meal')||facts.has('coming'))return false
   elapsed+=dt
   if(elapsed<12)return false
   elapsed-=12
   if(rng()<Math.min(.85,.4+.15*misses)){facts.add('coming');return true}
   misses++;return false
  }
 }
}
const neighbour=createNeighbour(),facts=neighbour.facts
let modeUI='',selectedRow=0,rowActions=[],dialogHold=0
const social=document.createElement('section')
social.id='neighbour';social.hidden=true;document.body.append(social)
const ribbon=document.createElement('div');ribbon.id='memory';document.body.append(ribbon)
style.textContent+=`
#neighbour,#memory{font-family:system-ui,"Microsoft YaHei",sans-serif;color:#fff6df}
#neighbour{position:fixed;inset:0;z-index:100;background:linear-gradient(90deg,#100e0c66,transparent 38%,transparent 58%,#100e0c66)}
#neighbour[hidden],body.clean #memory{display:none}
body.nearby #hud,body.nearby footer,body.nearby #reticle,body.nearby #places,body.nearby #hold{visibility:hidden}
#neighbour article,#neighbour nav,#memory{background:linear-gradient(130deg,#182822f5,#19201eef);box-shadow:0 12px 45px #0004;border:1px solid #ccdfbe35;border-radius:15px;padding:20px}
#neighbour article{position:absolute;left:3vw;top:5vh;width:min(31vw,300px);border-top:3px solid #ffcf81}
#neighbour h2{margin:8px 0;font:600 27px serif;color:#fff5db}
#neighbour p{margin:10px 0 0;line-height:1.7;font-size:14px;color:#e1e4d9}
#neighbour small,#memory{font-size:13px;letter-spacing:1px;color:#ffdb99}
#neighbour nav{position:absolute;right:4vw;top:47%;transform:translateY(-50%);width:min(32vw,265px);max-height:80vh;overflow:auto}
#neighbour button{position:static;display:block;box-sizing:border-box;border:1px solid #fff2;cursor:pointer;width:100%;margin:8px 0;padding:12px 14px;color:#fff5db;background:#fff1;text-align:left;font-size:16px;border-radius:7px;transform:none}
#neighbour button:hover,#neighbour button.chosen{background:#f7d394;color:#282217}
#memory{position:fixed;left:3vw;top:17vh;z-index:90;pointer-events:none;opacity:0;transition:opacity .25s;padding:12px 18px;max-width:70vw}
#neighbour .dial{position:absolute;top:auto;left:50%;bottom:5vh;transform:translateX(-50%);width:min(78vw,560px);padding:18px 24px}
.dial .rail{height:21px;position:relative;margin:17px 0 10px;background:repeating-linear-gradient(90deg,#b5b89e 0 1px,transparent 1px 5%);border-bottom:1px solid #bbb6}
.dial i{position:absolute;background:#ff9e66;top:-5px;width:3px;height:31px;box-shadow:0 0 9px #ff8342}
#neighbour .dial div.controls{display:flex;gap:8px}
#neighbour .dial button{text-align:center;flex:1;padding:9px 4px}
@media(max-width:680px){#neighbour article,#neighbour nav{padding:11px;width:39vw}#neighbour button{font-size:13px}#neighbour h2{font-size:21px}}
`
let ribbonTimer
function notice(text){
 ribbon.textContent=text;ribbon.style.opacity=1;clearTimeout(ribbonTimer)
 ribbonTimer=setTimeout(()=>ribbon.style.opacity=0,2700)
}
function remember(key,text){if(neighbour.remember(key,text)){if(['flower','fruit','tea','radio','box'].includes(key))bonds.change(0,key);else if(!['covered','supper','birthday','laundry'].includes(key))notice('陈伯记得  ·  '+text)}}
function chenSays(text){
 if(!npc.visible||pendingReply||lineActive(performance.now())||busy)return false
 subtitle.style.left='50%';subtitle.style.top='72%'
 sayLine(text,true);return true
}
function modal(name){
 returnFromGifts=null;social.classList.remove('dialogue')
 keys.clear();drag=false;focusMove=null;deselect();modeUI=name;mouseLook.sync()
 document.body.classList.toggle('nearby',!!name);social.hidden=!name
 if(!name){social.replaceChildren();rowActions=[];social.style.display='none'}else social.style.display='block'
 dirty=true
}
function option(text,fn,stay=false){
 const button=document.createElement('button')
 button.textContent=text;button.onclick=()=>{if(!stay)modal('');fn()}
 social.querySelector('nav').append(button);rowActions.push(button)
}
function selectRow(i){
 selectedRow=(i+rowActions.length)%rowActions.length
 rowActions.forEach((b,j)=>b.classList.toggle('chosen',j===selectedRow))
 rowActions[selectedRow]?.scrollIntoView({block:'nearest'})
}
function converse(){
 modal('talk');rowActions=[]
 residentCard(0,neighbour.relation,neighbour.mood+' · '+activityLabel())
 spring.options(0)
 if(stage===1&&room===1&&!facts.has('boxLater'))option('陈伯，我现在腾不开手',()=>{
  facts.add('boxLater');cancelDialogue();sayLine('陈伯，我这会儿有点事。',false,{elder:'没事儿，先忙你的。箱子搁这儿又跑不了。'})
  notice('可以先逛逛，回来抱起箱子就能继续。')
 })
 if(!days.napping&&facts.has('hidMeal'))option('说实话，那碗面我没吃',firstMeal.confess)
 if(!spring.inviting&&visiting()&&!facts.has('visit'))option('接过陈伯带来的东西',receiveVisit)
 if((stage===6||stage===7)&&room===2&&!toys.carrying)option(stage===6?'问问晚饭':'接过热面',continueStory)
 if(toys.held?.kind==='firstBowl')option('把空碗还给陈伯',()=>toys.give())
 else if(toys.carrying)option('送给陈伯 · '+toys.held.title,()=>toys.give())
 days.options(0)
 if(facts.has('laundry')&&!facts.has('returned'))option('把衣服交给陈伯',()=>{if(chenSays('风这么大，还好有你惦记。谢谢小默。'))remember('returned','把晒好的衣服送回来了');else notice('等陈伯说完再把衣服给他吧。')})
 bonds.apologizeOption(0);if(!days.napping)option('聊聊天',()=>bonds.chat(0))
 presents.menu(0)
 if(!bonds.profile(0).hurt&&!days.napping&&room===2&&(facts.has('tea')||facts.has('jasmine'))&&cups.visible)option('一起喝茶',()=>together('茶有点烫，慢慢喝。'))
 if(!bonds.profile(0).hurt&&!days.napping&&!days.dining&&room===2&&facts.has('radio'))option('一起听戏',guestSeat.invite)
 if(room===2&&stage===10&&!days.napping)option('想安静一会儿',()=>{guestSeat.rest();radio.on=false;radio.wait=undefined;chenSays('好，咱们歇一会儿。')})
 option(days.napping?'轻轻离开':'告别',()=>{if(!days.napping&&!lineActive(performance.now()))sayLine('回头见，陈伯。',false)})
 selectRow(0)
}
function together(text){
 if(!chenSays(text)){notice('等陈伯说完再试试。');return}
 dialogHold=5;mo.connect(0);remember('together','一起度过了一个下午')
}
function panelInput(e){
 if(!modeUI||e.code==='KeyM')return false
 e.preventDefault()
 if((modeUI==='talk'||modeUI==='wang')&&e.code==='KeyR'){flipJournal();return true}
 if(e.code==='Escape'&&returnFromGifts){returnFromGifts();return true}
 if(modeUI==='radio'){
  if(e.code==='Escape')endDial(false)
  if(['ArrowRight','KeyD','ArrowUp'].includes(e.code))dialStep(.5)
  if(['ArrowLeft','KeyA','ArrowDown'].includes(e.code))dialStep(-.5)
  if(e.code==='KeyR'&&radio.elapsed>=15)dialStep(97-radio.freq)
  if(e.code==='KeyE'&&facts.has('radio'))endDial(true)
 }else if(e.code==='Escape'){if(modeUI==='bench')benchExit?.();modal('')}
 else if(['ArrowUp','KeyW'].includes(e.code))selectRow(selectedRow-1)
 else if(['ArrowDown','KeyS'].includes(e.code))selectRow(selectedRow+1)
 else if(['KeyE','Enter'].includes(e.code))rowActions[selectedRow]?.click()
 return true
}

const radio={freq:88,on:false,ready:false,release:null,elapsed:0,lock:0,note:0,beat:0,comment:false}
function station(f){
 if(f<90)return '杂音'
 if(f<92)return '新闻'
 if(f<95)return '流行音乐'
 if(f>=96.5&&f<=97.5)return '戏曲'
 if(f>=99)return '广告'
 return '杂音'
}
function stationSound(){
 const name=station(radio.freq),g=(radio.soft?.33:1)*(room===1?.016:voice?.035:.082)
 const music={'戏曲':[392,440,523,587,523,440,392,330,392,440,392,330,294,0,294,392],'流行音乐':[262,330,392,494,523,494,392,330],'广告':[659,659,784,880,0,0],'新闻':[440,554,659,0,0,0,0,0]}
 if(name==='杂音'){rustle(2700,.53,g*1.55);return}
 const seq=music[name],i=radio.note++%seq.length,f=seq[i]
 if(f){tone(name==='戏曲'?f*.94:f,f,.48,g,0,'triangle');tone(f*2,f*2,.38,g*.22)}
 if(name==='流行音乐')tone(116,58,.14,g)
 if(name==='新闻'&&i>2)rustle(750,.16,g*.8)
}
function dialDisplay(){
 const st=station(radio.freq)
 const captions={'新闻':'社区播报 · 明早楼道清扫','流行音乐':'午后放送 · 青春舞曲','戏曲':'戏曲选段 · 陈伯爱听的台','广告':'街坊市集 · 今日鲜橙','杂音':'沙沙声 · 继续寻找信号'}
 const meter=st==='杂音'?'▮▯▯▯':st==='戏曲'?'▮▮▮▮':'▮▮▮▯'
 $('#radioLabel').textContent=radio.freq.toFixed(1)+' MHz　'+meter
 $('#radioText').textContent=captions[st]
 $('#needle').style.left=(radio.freq-88)*100/14+'%'
 $('#radioHelp').hidden=radio.elapsed<15||facts.has('radio')
}
function dialStep(delta){
 if(!radio.ready)return
 const f=radio.freq
 radio.freq=Math.max(88,Math.min(102,f+delta))
 if(f!==radio.freq){radio.lock=0;radio.note=0;rustle(3100,.12,.14)}
 dialDisplay()
 if(station(radio.freq)==='流行音乐'&&!radio.comment){
  radio.comment=true;notice('陈伯　这歌倒挺热闹，你喜欢听这个？')
 }
}
function beginDial(){
 modal('radio');radio.ready=true;radio.release=null;radio.elapsed=radio.lock=0
 social.innerHTML='<article class="dial"><small>老收音机　/　FM　　寻找陈伯爱听的戏曲台</small><h2 id="radioLabel"></h2><div class="rail"><i id="needle"></i></div><p id="radioText"></p><div class="controls"><button>− 0.5</button><button>＋ 0.5</button><button id="radioHelp">辅助定位 R</button><button>收手 Esc</button></div><small>滚轮或方向键调台　·　听稳一秒'+(facts.has('radio')?'　·　E 保留频道':'')+'</small></article>'
 const b=social.querySelectorAll('button')
 b[0].onclick=()=>dialStep(-.5);b[1].onclick=()=>dialStep(.5);b[2].onclick=()=>dialStep(97-radio.freq);b[3].onclick=()=>endDial(facts.has('radio'))
 dialDisplay()
}
social.onwheel=e=>{e.preventDefault();if(modeUI==='radio')dialStep(e.deltaY<0?.5:-.5);else if(modeUI)selectRow(selectedRow+Math.sign(e.deltaY))}
function endDial(success){
 radio.ready=false;radio.release=success;modal('')
 if(success){radio.on=true;cue(5)}
}
function tuneStep(dt){
 if(!radio.ready)return
 radio.elapsed+=dt
 if(radio.elapsed>=15&&!facts.has('radio'))$('#radioHelp').hidden=false
 if(!facts.has('radio')&&station(radio.freq)==='戏曲'){
  radio.lock+=dt
  if(radio.lock>=1)endDial(true)
 }
}
function dialAnimation(){
 const previous=stage,perform=motion(5)
 busy=true;drag=false;keys.clear();focusMove=null;deselect()
 let last=performance.now(),progress=0
 radio.release=null
 function frame(t){
  const dt=clamp01((t-last)/1000);last=t
  if(document.hidden){requestAnimationFrame(frame);return}
  if(progress<.4){
   progress=Math.min(.4,progress+Math.min(dt,.08)/1.6)
   perform(progress)
   if(progress>=.4)beginDial()
  }else if(radio.ready){tuneStep(dt);perform(.4)}
  else{progress=Math.min(1,Math.max(progress,.73)+Math.min(dt,.08)/1.6);perform(progress)}
  dirty=true
  if(progress<1){requestAnimationFrame(frame);return}
  hands.visible=false;busy=false
  if(radio.release&&previous===4){
   remember('radio','一起找回了老戏曲台')
   stage=6;focusTask(true)
  }
  radio.release=null
 }
 requestAnimationFrame(frame)
}
// Reuse the sandbox's room registration and selection rules.
const {bind:lifeBind,movable:lifeMovable,add:lifeAdd}=toys
function cluster(x,y,z){
 const root=new T.Group();root.position.set(x,y,z);scene.add(root);return root
}
let cups,peels,deskGift,doorGift,placeMark,kettle,clothProp,stool
function bouquet(root){
 C(0x547856,0,.14,0,.005,.28,.005,root)
 for(let i=0;i<6;i++){
  const a=i*PI/3
  C(0xffdfa6,.034*cos(a),.28+.034*sin(a),0,.028,.02,.026,root).rotation.x=PI/2
 }
 C(0xd27d34,0,.28,.01,.023,.02,.022,root).rotation.x=PI/2
 for(let d of [-1,1])C(0x568355,d*.027,.15+d*.04,0,.014,.087,.007,root).rotation.z=-d*.84
}
function makeGift(x,y,z){
 const o=cluster(x,y,z)
 const flower=new T.Group(),fruit=new T.Group(),note=new T.Group()
 o.add(flower,fruit,note)
 bouquet(flower);C(0x618d85,0,.064,0,.049,.125,.036,flower)
 C(0xc6a472,0,.04,0,.12,.08,.095,fruit)
 for(let i=0;i<3;i++)obj(new T.SphereGeometry(.054,16,10),0xe8972d,.052*cos(i*2.1),.104,.052*sin(i*2.1),fruit)
 B(0xe7dcb1,0,.07,0,.19,.14,.012,.003,note)
 for(let i=0;i<3;i++)B(0x80552c,0,.093-i*.025,.008,.116-i*.019,.004,.002,0,note)
 o.visible=false
 o.userData.reveal=()=>{o.visible=true;flower.visible=giftKind==='flower';fruit.visible=giftKind==='orange';note.visible=giftKind==='note';dirty=true}
 return o
}
lifeAdd(0,()=>{
 const tin=cluster(-2.825,.896,-.49)
 C(0x325e51,0,0,0,.064,.178,.064,tin);C(0xddb677,0,.082,0,.068,.026,.068,tin)
 B(0xedd8a8,.061,0,0,.008,.066,.053,.002,tin)
 lifeMovable(0,tin,'茶叶',.092,'tea')
 const noodles=cluster(-2.51,.906,-.44)
 C(0xb24028,0,0,0,.089,.18,.066,noodles);C(0xffe5b6,0,.092,0,.094,.012,.094,noodles)
 C(0xe4bf77,0,.012,0,.084,.045,.078,noodles)
 lifeMovable(0,noodles,'泡面',.094,'noodles')
 deskGift=makeGift(-2.48,.821,-1.74);deskGift.rotation.y=PI/2
 placeMark=cluster(-2.48,.822,-1.74);placeMark.visible=false
 C(0xd4af72,0,.014,0,.11,.024,.11,placeMark)
 lifeBind(0,placeMark,'摆好陈伯的心意',displayGift)
 lifeBind(0,deskGift,'看看陈伯的礼物',()=>notice(giftText()))
})
let ringTime=-10,ringCount=0,lifeTime=0
lifeAdd(1,()=>{
 const bell=cluster(-1.27,1.29,-1.13)
 B(0x514534,0,0,0,.11,.17,.037,.008,bell)
 C(0xd8994f,0,0,.03,.034,.035,.034,bell).rotation.x=PI/2
 lifeBind(1,bell,'按 204 门铃',()=>{
  ringCount=lifeTime-ringTime<5?ringCount+1:1;ringTime=lifeTime
  if(metInside&&!visiting()){
   if(ringCount>=3&&visitRoom===2)bonds.change(0,'bell')
   else if(ringCount===1)notice('陈伯　小默啊，进来吧。')
  }else notice('屋里没有人应门。')
 })
 doorGift=makeGift(-1.24,.025,.79)
 lifeBind(1,doorGift,'捡起门口的心意',takeGift)
})
lifeAdd(2,()=>{
 cups=cluster(.79,.833,.64);cups.visible=false
 for(const d of [-1,1]){
  C(0xf2e3c7,d*.1,.046,0,.057,.092,.042,cups)
  C(0x97673a,d*.1,.094,0,.048,.004,.048,cups)
 }
 lifeBind(2,cups,'一起喝茶',()=>{if(days.napping||bonds.profile(0).hurt)return notice('让陈伯歇一会儿吧。');if(npc.visible)together('茶有点烫，慢慢喝。')})
 peels=cluster(1.09,.833,.25);peels.visible=false
 for(let i=0;i<4;i++)C(0xe88928,.055*cos(i*1.6),.008,.05*sin(i*1.6),.035,.009,.024,peels)
 kettle=cluster(-.56,1,-2)
 C(0x6b8384,0,.097,0,.094,.18,.114,kettle);C(0x3b4440,0,.20,0,.066,.025,.066,kettle)
 C(0x768d8c,.108,.119,0,.028,.139,.022,kettle).rotation.z=-.9
 clothProp=cluster(-.245,.83,.725);B(0x567778,0,0,0,.17,.014,.127,.005,clothProp)
 stool=cluster(2.09,0,.94);C(0x805236,0,.44,0,.21,.06,.21,stool)
 for(let i=0;i<4;i++)C(0x67462c,.13*cos(i*PI/2),.21,.13*sin(i*PI/2),.023,.42,.025,stool)
})
lifeBind(2,radioParts,'调整收音机',()=>openRadioOptions(),[-2.35,1,.46],1.5)
function openRadioOptions(){
 if(!facts.has('radio')){notice('先把箱子放到桌上。');return}
 modal('talk')
 social.innerHTML='<nav><small>收音机　'+radio.freq.toFixed(1)+' MHz</small></nav>'
 option('手动调频',dialAnimation)
 option(radio.soft?'恢复音量':'调低音量',()=>{radio.soft=!radio.soft;if(radio.soft)neighbours.lowered()})
 option(radio.on?'关闭收音机':'打开收音机',()=>{
  radio.on=!radio.on
  if(!radio.on&&npc.visible&&neighbour.react('off')){
   chenSays('哎，正唱到这儿呢。');radio.wait=undefined
  }
 })
 if(stage===10&&room===2&&npc.visible&&radio.on&&station(radio.freq)==='戏曲')option('趁陈伯听戏，故意拧到杂音',()=>{
  radio.freq=88;radio.soft=false;radio.wait=undefined;rustle(2100,.24,.07)
  bonds.change(0,'detune')
 })
 if(facts.has('offense-detune'))option('帮陈伯调回戏曲台',()=>{radio.freq=97;radio.on=true;radio.soft=true;radio.wait=undefined;notice('戏曲台调回来了。去跟陈伯说一声吧。')})
 option('返回',()=>{});selectRow(0)
}

// Keep the same parcel of flowers, fruit or a note visible during the handoff.
const returnProp=doorGift.clone()
returnProp.userData.foreground=true
returnProp.traverse(o=>{o.castShadow=false})
let receiveTime=0
function updateReturnProp(dt){
 const inHand=delivery==='held'&&!toys.carrying&&!busy&&!modeUI&&receiveTime>0
 const offered=!spring.inviting&&visiting()&&!delivery&&npc.visible
 returnProp.visible=inHand||offered
 if(!returnProp.visible){returnProp.removeFromParent();return}
 if(returnProp.parent!==scene)scene.add(returnProp)
 returnProp.children.forEach((o,i)=>o.visible=i===['flower','orange','note'].indexOf(giftKind))
 if(inHand){
  receiveTime-=dt
  returnProp.position.copy(local(.18,-.32,-.51));returnProp.quaternion.copy(cam.quaternion)
 }else{
  returnProp.position.set(.23,.84,.16).applyQuaternion(npc.quaternion).add(npc.position)
  returnProp.quaternion.copy(npc.quaternion)
 }
 dirty=true
}
let giftKind='orange'
let visit='idle',visitTime=0,visitRoom=2,delivery=null
function visiting(){return ['leaving','cross','knock'].includes(visit)}
function giftText(){
 return {flower:'这枝花开得正好，小默，放在你书桌上吧。',orange:'买多了，帮陈伯吃几个。',note:'小默，趁热吃，碗明天再还。'}[giftKind]
}
function nextVisit(state){
 visit=state;visitTime=0
 if(state==='cross'){
  visitRoom=1;npc.position.set(-1.82,.01,-.88);npc.rotation.y=0
  cue(0)
 }
 if(state==='knock'){
  for(const delay of [0,.22,.52])impact(delay)
  notice('咚、咚咚　·　陈伯在 203 门外')
 }
 if(state==='home'){
  visitRoom=2;npc.position.set(-1.42,.01,2.02);npc.rotation.y=PI;cue(0);entering=true;doorOpen=1;passages.find(p=>p.index===2).pivot.rotation.y=1.43
 }
 syncResident()
}
function syncResident(){
 if(!facts.has('coming')&&!['meeting','answering','return','cross','home'].includes(visit))return
 npc.visible=room===visitRoom;contactShadow.visible=npc.visible&&room===2
 dirty=true
}
function takeGift(){
 if(delivery==='held'||delivery==='placed')return
 const missed=delivery==='step'
 delivery='held';receiveTime=2.6;doorGift.visible=false;placeMark.visible=true
 remember('visit','陈伯特地来看你')
 notice((missed?'纸条上写着：':'')+giftText()+'　·　回到 203，按 Q 找「摆好陈伯的心意」')
 dirty=true
}
function displayGift(){
 if(delivery!=='held')return
 delivery='placed';placeMark.visible=false;deskGift.userData.reveal()
 notice(giftText())
}
function receiveVisit(){
 if(!visiting()||delivery)return
 takeGift();chenSays(giftText());nextVisit(visitRoom===2?'home':'return')
}
function leaveGift(){
 if(delivery)return
 doorGift.position.x=tasks[1][2]===1&&Math.hypot(parcel.position.x+1.24,parcel.position.z-.79)<.54?-2.76:-1.24
 doorGift.userData.reveal();doorGift.children[2].visible=true;doorGift.children[2].position.x=.18;delivery='step'
 notice('门外安静了下来。去 203 门口看看吧。')
 nextVisit('return')
}
function visitTick(dt){
 if(room>=3)return
 if(!facts.has('meal')||busy||modeUI||document.hidden||lineActive(performance.now())||pendingReply)return
 if(!spring.inviting&&visit==='idle'&&room!==2&&!bonds.profile(0).hurt&&neighbour.roll(dt)){
  giftKind=neighbour.gift==='flower'?'flower':'orange';nextVisit('leaving')
 }
 if(visit==='idle'||visit==='home')return
 visitTime+=dt
 if(visit==='leaving'&&nearSpot(exitGoal,.1))nextVisit('cross')
 else if(visit==='cross'&&(nearSpot(crossGoal,.12)||room===1&&visitTime>3&&cam.position.distanceTo(npc.position)<1.9))nextVisit('knock')
 else if(visit==='knock'&&visitTime>=10&&!spring.inviting)leaveGift()
 else if(visit==='return'&&(nearSpot(returnGoal,.1)||npc.position.z<-.66&&Math.abs(npc.position.x+2)<.46))nextVisit('home')
}
const exitGoal={id:'out',x:-1.47,z:2,speed:.89}
const crossGoal={id:'hallTo203',direct:true,x:-1.59,z:.69,speed:.81,clearance:.49}
const returnGoal={id:'back',direct:true,x:-1.72,z:-.86,speed:.91,clearance:.48}
const offCamera={x:99,z:99}
function visitGoal(){
 if(visit==='answering')return exitGoal
 if(visit==='meeting')return neighbours.chenGoal()
 if(visit==='leaving')return exitGoal
 if(visit==='cross'||visit==='knock')return crossGoal
 if(visit==='return'){
  if(room===1&&Math.abs(cam.position.x+1.72)<.52&&cam.position.z-.28<npc.position.z&&npc.position.z>-.72){
   return {id:'pass',direct:true,x:cam.position.x+(cam.position.x>-1.72?-.62:.62),z:Math.max(-.86,npc.position.z-.12),clearance:.38,speed:.76}
  }
  return returnGoal
 }
}
function doorArrived(){
 spring.arrive()
 syncResident()
 if(room===1&&visit==='knock')notice('陈伯在门边等你　·　对准陈伯按 E')
 if(room===1&&delivery==='step')notice('203 门口有陈伯留下的东西　·　按 Q 查看')
 if(room===0&&delivery==='held')notice('书桌旁亮着的托盘　·　Q 选择「摆好陈伯的心意」')
}
let dropCounts=[0,0,0]
function parcelLine(){
 const n=++dropCounts[room]
 if(n===1)return true
 if(n===2||neighbour.react('box'+room)){
  if(room===1)chenSays('这箱子沉吧？歇会儿也行。')
  if(room===2){notice('陈伯朝餐桌示意了一下。');gesture=1.3}
 }
 return false
}
const jobs=[
 ['整理餐桌',-.96,.7,PI/2],
 ['烧水',-.56,-1.16,PI],
 ['准备晚饭',-1.6,-1.15,PI],
 ['听戏',-1.73,.62,-PI/2],
 ['浇花',2,-1.17,PI],
 ['坐下歇脚',2.09,.94,-PI/2]
]
const lastDone=new Map()
let dwell=4,jobIndex=0,workTime=0,jobAge=0,gesture=0,fridgeTime=0,blockTime=0,doing='',teaTime=0
// Table ends at z=.86. The parcel ends at .59 and the cloth has a .0635 half-depth.
function wipeTable(t){
 clothProp.position.set(-.245+.065*cos(t*3),.83,.725+.042*sin(t*3))
}
function activityLabel(){return days.napping?'打盹':days.dining?'等你入座':visiting()?'上门看看':doing||((stage===6||stage===7)?'等你说话':'在附近走动')}
function everydayGoal(dt){
 if(fridgeTime>=18)return {id:'fridge',x:-1.88,z:-1.11,speed:.8,face:-2.4}
 if(radio.wait<=0&&!radio.on&&facts.has('radio'))return {id:'switch',x:-1.76,z:.35,speed:.78,face:-PI/2}
 if(teaTime>0)return {id:'brew',x:-.56,z:-1.16,speed:.85,face:PI}
 if(stage!==4&&stage!==10&&stage!==8&&stage!==9&&stage!==1)return null
 jobAge+=dt
 const allowed=i=>!(i===3&&!radio.on||i===4&&facts.has('flower')||i===2&&facts.has('meal'))
 if(jobAge>21||workTime>=dwell||!allowed(jobIndex)){
  lastDone.set(jobIndex,lifeTime)
  const rank=jobs.map((job,i)=>!allowed(i)?-Infinity:
    Math.random()*5+Math.min(35,lifeTime-(lastDone.get(i)??-40))*.14+
    (i===3&&radio.on?1.3:0)-(i===jobIndex?9:0))
  jobIndex=rank.indexOf(Math.max(...rank))
  dwell=(jobIndex===5?9:3)+Math.random()*6;workTime=jobAge=0
 }
 const [id,x,z,face]=jobs[jobIndex]
 return {id,x,z,face,speed:.76}
}
function lifeTick(dt){
 if(document.hidden)return
 lifeTime+=dt;neighbour.tick(dt);gesture=Math.max(0,gesture-dt);dialogHold=Math.max(0,dialogHold-dt)
 if(radio.ready||radio.on&&(room===2||room===1&&Math.abs(cam.position.x+2)<2.25)){
  radio.beat-=dt
  if(radio.beat<=0){stationSound();radio.beat=station(radio.freq)==='流行音乐'?.24:.34}
 }
 if(radio.wait>0&&!modeUI)radio.wait=Math.max(0,radio.wait-dt)
 if(!modeUI&&!busy&&room===2&&toys.fridgeOpen){
  const old=fridgeTime;fridgeTime+=dt
  if(old<18&&fridgeTime>=18&&npc.visible)bonds.change(0,'fridge')
  if(old<8&&fridgeTime>=8&&neighbour.react('fridge'))chenSays('想吃什么自己拿。')
 }else if(!toys.fridgeOpen)fridgeTime=0
 visitTick(dt);updateReturnProp(dt)
 const v=visitGoal()
 if(room<3&&v&&room!==visitRoom&&!busy&&!modeUI)moveResident(dt,offCamera,false,false,false,false,v)
}
// Idle motions share the existing mesh. The seated pose keeps the feet on the floor.
let seated=0,workBlend=0,workLean=0
function workPose(dt,goal,talking,oldX,oldZ){
 doing=''
 const dist=Math.hypot(npc.position.x-cam.position.x,npc.position.z-cam.position.z)
 const blockedByPlayer=goal&&!nearSpot(goal,.18)&&dist<.88&&Math.hypot(npc.position.x-oldX,npc.position.z-oldZ)<.0008
 blockTime=blockedByPlayer&&!talking&&!busy?blockTime+dt:0
 if(blockTime>3&&neighbour.react('block'))chenSays('小默，让陈伯过去一下。')
 const here=goal&&nearSpot(goal,.12)&&!talking&&!busy&&room===2
 if(here){
  if(goal.id==='fridge'){toys.closeFridge();fridgeTime=0}
  if(goal.id==='switch'&&cam.position.distanceTo(knob.position)>1.35){radio.on=true;radio.wait=undefined;cue(5)}
  if(goal.id==='brew'){
   teaTime-=dt;doing='泡茶'
   if(teaTime<=0){cups.visible=true;notice('茶泡好了。到桌边和陈伯一起喝茶吧。')}
  }
  if(goal.face!=null){
   workTime+=dt;doing=goal.id
  }
 }
 const s=sin(lifeTime*3)
 if(doing==='整理餐桌')wipeTable(lifeTime)
 if(doing==='烧水'||doing==='泡茶'){kettle.rotation.z=.045*s;rustleJob()}
 else kettle.rotation.z=0
 toys.animateJob(doing,lifeTime)
 seated+=(1-Math.exp(-dt*4))*(((doing==='打盹'||doing==='坐下歇脚'||doing==='同听')?1:0)-seated)
 const activeJob=!!doing||gesture>0
 workBlend+=((activeJob?1:0)-workBlend)*(1-Math.exp(-dt*7))
 const lean=doing==='听戏'?.08+.065*sin(lifeTime*5):doing==='整理餐桌'?.34+.095*s:doing==='坐下歇脚'?.045:.18+.07*sin(lifeTime*2.1)
 workLean+=(lean-workLean)*(1-Math.exp(-dt*6))
 if(!busy)for(const m of npc.children){
  const w=m.morphTargetInfluences
  if(!w)continue
  if(workBlend>.001){
   for(let i=0;i<6;i++)w[i]*=1-workBlend
   w[0]+=workBlend*workLean;w[5]+=workBlend*(1-workLean)
  }
  if(seated>.001){for(let i=0;i<6;i++)w[i]*=1-seated;w[6]=seated}
  else w[6]=0
 }
}
let lastSteam=0
function rustleJob(){if(lifeTime-lastSteam>.31){rustle(1100,.55,.09);lastSteam=lifeTime}}

// One shared supply for both neighbours. Only a completed handoff consumes a gift.
const presents=(()=>{
 const items=[
  {id:'jasmine',name:'茉莉花茶',who:0},
  {id:'mandarin',name:'砂糖橘',who:0},
  {id:'seeds',name:'凤仙花种',who:1},
  {id:'cake',name:'桂花糕',who:1}
 ]
 const stock=new Set(items.map(x=>x.id))
 const learned=[new Set(),new Set()],talks=[0,0]
 function known(i,item){
  return learned[i].has(item.id)
 }
 function hint(i){
  if(talks[i]++%2)return
  const next=items.find(g=>g.who===i&&!known(i,g))
  if(next)return 'hint_'+next.id
 }
 function heard(i,key){
  if(key.startsWith('hint_'))learned[i].add(key.slice(5))
 }
 function likes(i){
  const names=items.filter(g=>g.who===i&&known(i,g)).map(g=>g.name)
  if(!i&&facts.has('radio'))names.unshift('老唱段')
  if(!i&&facts.has('tea')&&!learned[0].has('jasmine'))names.push('热茶')
  if(!i&&facts.has('fruit')&&!learned[0].has('mandarin'))names.push('橘子')
  if(i&&bonds.profile(1).seen.has('soft'))names.push('安静的楼道')
  return names.join(' · ')||'还不清楚，聊聊看吧。'
 }
 function give(i,g){
  if(!stock.has(g.id))return
  if(busy||pendingReply||lineActive(performance.now())||(!i&&days.napping)){
   notice('等一会儿再送吧，礼物还在包里。');return
  }
  stock.delete(g.id);spring.handoff(i,g.id)
  if(g.who===i)learned[i].add(g.id)
  if(!i&&g.id==='jasmine'){neighbour.remember('jasmine','小默送来一包茉莉花茶');teaTime=2}
  if(!i&&g.id==='mandarin')peels.visible=true
  bonds.change(i,'give_'+g.id+(g.who===i?'_fav':''))
  rustle(780,.3,.05);dirty=true
 }
 function menu(i){
  if(!stock.size||!i&&days.napping)return
  option('送礼物　·　'+stock.size,()=>{
   const old=rowActions,idx=rowActions.findIndex(b=>b.textContent.startsWith('送礼物')),nav=social.querySelector('nav')
   const back=()=>{
    nav.replaceChildren(...old);rowActions=old;returnFromGifts=null
    social.querySelector('.line b').textContent=bonds.profile(i).name
    social.querySelector('.line span').textContent=opening
    selectRow(idx)
   }
   const opening=social.querySelector('.line span').textContent
   social.querySelector('.line b').textContent='陈默的背包'
   social.querySelector('.line span').textContent='挑一份礼物送给'+bonds.profile(i).name+'。'
   returnFromGifts=back;nav.replaceChildren();rowActions=[]
   for(const g of items)if(stock.has(g.id))option(g.name+'　× 1',()=>give(i,g))
   option('先不送了',back,true);selectRow(0)
  },true)
 }
 return {menu,likes,hint,heard,has:id=>stock.has(id),
  snapshot(){return {stock:[...stock],learned:learned.map(s=>[...s])}},
  restore(s){stock.clear();for(const id of s.stock)stock.add(id);s.learned.forEach((a,i)=>learned[i]=new Set(a))}}
})()

let returnFromGifts=null
function residentCard(i,relation,mood){
 const {name,total,hurt}=bonds.profile(i)
 const status=hurt?'有点别扭':total>=7?'彼此惦记':total>=4?'亲近的朋友':total>=1&&relation==='住在楼道那头'?'熟悉的邻居':relation
 const peer=facts.has('partyVisit')?'多年老友':neighbours.exchanged?'常来往的邻居':'同楼邻居'
 const greeting=!i&&days.asleep?'呼……':!i&&days.napping?'我去眯一会儿。':hurt?'刚才那事儿，我还得缓缓。':i?'小默，找王姨有事呀？':total>=4?'小默，来坐坐吧。':'小默，怎么啦？'
 const roomName=i?'202 室':'204 室'
 social.classList.add('dialogue')
 social.innerHTML=`<div class="who">${name}<span>${roomName}　/　${status}</span></div>
 <article class="journal" hidden>
 <div class="cover"><small>二楼　 /　 ${roomName}</small><h2>${name}</h2>
 <div>${i?'爽快 · 热心':'沉稳 · 念旧'}　 /　好感 ${total>0?'+':''}${total}</div>
 <div>${hurt?'还在意刚才的事':mood}</div></div>
 <div class="leaf"><b>喜欢的东西</b><div>${presents.likes(i)}</div>
 <b>人际关系</b>
 <div class="tie">陈默<span>${status}</span></div>
 <div class="tie">${i?'陈伯':'王姨'}<span>${peer}</span></div></div></article>
 <div class="line"><b>${name}</b><span>${greeting}</span></div><nav class="choices"></nav>
 <div class="guide"><button class="flip"><kbd>R</kbd>邻里手记</button><span><kbd>↑ ↓</kbd>选择</span><span><kbd>E</kbd>确认</span><span><kbd>Esc</kbd>返回</span></div>`
 social.querySelector('.flip').onclick=flipJournal
}
function flipJournal(){
 const book=social.querySelector('.journal')
 book.hidden=!book.hidden
 social.querySelector('.who').hidden=!book.hidden
 social.querySelector('.flip').innerHTML='<kbd>R</kbd>'+(book.hidden?'邻里手记':'收起手记')
}
style.textContent+=`
#neighbour.dialogue{--ink:#f7e9cd;--gold:#ffdb9c;--type:clamp(14px,1.44vw,23px);background:linear-gradient(0deg,#090a09fd,#100e0dbe 23%,transparent 50%),linear-gradient(180deg,#100e0c7a,transparent 28%);font-size:var(--type);text-shadow:0 2px 5px #171107}
#neighbour.dialogue *{box-sizing:border-box}
#neighbour.dialogue :is(.who,.journal)[hidden]{display:none}
#neighbour .who{position:absolute;left:5vw;top:7vh;font:bold 1.62em SimSun,serif;letter-spacing:3px}
#neighbour .who span{font:500 .55em "Microsoft YaHei",sans-serif;letter-spacing:1px;margin-left:1.15em;color:var(--ink)}
#neighbour .line{position:absolute;bottom:18vh;left:5vw;max-width:52vw;font:1.45em/1.55 SimSun,serif}
#neighbour .line b{display:block;color:var(--gold);font:600 .66em "Microsoft YaHei",sans-serif;letter-spacing:.23em;margin-bottom:.5em}
#neighbour .choices{right:5vw;top:auto;bottom:13vh;transform:none;width:clamp(230px,28vw,440px);max-width:38vw;max-height:70vh;border:0;background:none;box-shadow:none;padding:0;border-radius:0;scrollbar-width:thin;scrollbar-color:#e7c89588 transparent}
#neighbour .choices button{font-size:1em;color:#fff7e8de;line-height:1.35;margin:2px 0;background:linear-gradient(90deg,#0c0c0b70,transparent);border:0;border-left:2px solid #fff4;border-radius:0;padding:clamp(5px,1.18vh,14px) 1em;text-shadow:0 1px 4px #000}
#neighbour .choices button:hover,#neighbour .choices button.chosen{background:linear-gradient(90deg,#5d5143bd,#29231c30);color:var(--gold);border-color:var(--gold);font-weight:650}
#neighbour .guide{position:absolute;left:5vw;right:5vw;bottom:4vh;display:flex;align-items:center;justify-content:flex-end;gap:2vw;padding-top:2vh;border-top:1px solid #fff4;font-size:clamp(12px,1.1vw,18px)}
#neighbour .guide button{display:inline-block;background:none;width:auto;margin:0;color:var(--ink);padding:0;border:none;font-size:inherit}
#neighbour .guide kbd{display:inline-block;border:1px solid #f9ecd694;border-radius:3px;font:1em Arial;padding:2px 6px;margin-right:.55em}
#neighbour .journal{width:min(31vw,365px);top:5vh;left:5vw;padding:0;max-height:60vh;overflow:auto;border:0;border-top:2px solid #d9c597;border-radius:0;text-shadow:none;background:#182520f5;box-shadow:0 8px 20px #120b072b;font:500 clamp(13px,1.15vw,19px)/1.65 "Microsoft YaHei",sans-serif}
#neighbour .cover{padding:.9em 1.3em;color:#efe6cc}
#neighbour .cover small{color:#decfa9;font-size:.92em}
#neighbour .cover h2{font:bold 2em/1.2 SimSun,serif;letter-spacing:.14em;margin:.2em 0}
#neighbour .leaf{padding:1em 1.3em 1.3em;color:#392d20;background:repeating-linear-gradient(#f1e7cd 0 calc(2em - 1px),#d9cfb7 calc(2em - 1px) 2em);font:1.07em/2 KaiTi,SimSun,serif}
#neighbour .leaf b{display:block;color:#90492f;font-size:.9em;letter-spacing:.12em}
#neighbour .leaf div+b{margin-top:.65em}
#neighbour .tie{display:flex;justify-content:space-between;gap:.5em}
@media(max-height:600px){#neighbour .journal{top:3vh;font-size:12px}#neighbour .cover,#neighbour .leaf{padding:.5em 1em}#neighbour .line{font-size:1.15em;bottom:15vh}#neighbour .cover h2{font-size:1.55em}}
@media(max-aspect-ratio:1/1){#neighbour .journal{max-height:49vh;width:54vw}#neighbour .line{bottom:13vh;font-size:1.05em;max-width:43vw}#neighbour .choices{max-width:45vw;max-height:42vh}#neighbour .guide{gap:1.4vw;font-size:11px}#neighbour .guide kbd{margin-right:3px;padding:2px 3px}}
`
