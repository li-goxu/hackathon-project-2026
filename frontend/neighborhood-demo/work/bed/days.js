// Calendar starts when the first meal is over. Only active exploration advances it.
const days=(()=>{
 const clock=document.createElement('div'),shade=document.createElement('div')
 clock.id='dayClock';shade.id='evening';clock.hidden=true;document.body.append(clock,shade)
 style.textContent+='#dayClock{position:fixed;top:4vh;left:3vw;background:#182a2bea;color:#ffe5b3;padding:7px 14px;font:600 14px system-ui;border-left:3px solid #efb977;pointer-events:none;z-index:2}body.clean #dayClock,body.nearby #dayClock{display:none}body[data-stage="10"] :is(#hud,#hold,#toys,footer,#reticle){z-index:3}body[data-stage="10"] #memory{top:calc(5vh + clamp(60px,12vh,110px) + 54px)}#evening{position:fixed;inset:0;pointer-events:none;transition:background .65s;z-index:1}'
 let timeLabel='',minutes=1050,day=1,hour=17.5,weather=false,rainSound=0
 let lateMeals=0,napTime=0,dinner=false,ate=0,nap=false,covered=false,sick=false,awake=0,spill=false
 let setDay=0,inviteDay=0,finished=0,supperCount=0,napDay=0,thanks=false,party=false
 const seen=new Set(),props={}
 const once=(key,fn)=>{if(!seen.has(key)){seen.add(key);fn()}}
 const angry=i=>bonds.profile(i).hurt
 const quiet=()=>!lineActive(performance.now())&&!pendingReply&&!modeUI&&!busy
 const home=()=>room===2&&npc.visible&&!entering&&!visitGoal()
 const napSeat={id:'打盹',x:.45,z:-.43,face:0,speed:.55,direct:true}
 const back={id:'靠椅',x:.45,z:-1.05,face:0,speed:.82}
 const nearChair=()=>Math.abs(npc.position.x-.45)<.14&&npc.position.z<-.25&&npc.position.z>-1.22
 function goal(){
  if(!home())return null
  if(nap)return nearChair()?napSeat:back
  if(dinner&&!guestSeat.sitting)return {id:'准备晚饭',x:-1.6,z:-1.15,face:PI,speed:.85}
  return null
 }
 function bowl(id,x,y,z){
  const o=props[id]=cluster(x,y,z)
  C(0xede3c8,0,.066,0,.126,.125,.065,o)
  C(0x32546a,0,.112,0,.125,.012,.122,o)
  C(0xe4c789,0,.132,0,.116,.007,.116,o)
  for(let j=0;j<12;j++)B(j%2?0x467a3a:0xf8edd6,.075*sin(j*3),.138,.07*cos(j*2),.017,.004,.008,0,o)
  for(let j of [-1,1])C(wood,.162+j*.014,.01,0,.005,.266,.004,o).rotation.x=PI/2
  o.visible=false;return o
 }
 lifeAdd(2,()=>{
  const b=bowl('extra',.39,.827,.635)
  lifeBind(2,b,'坐下来吃面',()=>join())
  const cake=props.cake=cluster(.43,.83,.19)
  C(0xefe2bb,0,.09,0,.18,.16,.18,cake)
  for(let j=0;j<7;j++)C(0xb64431,.14*sin(j*.898),.186,.14*cos(j*.898),.022,.033,.022,cake)
  for(let x of [-.05,0,.05]){
   C(0xdf9468,x,.227,0,.009,.11,.009,cake)
   C(new T.MeshBasicMaterial({color:0xffcd51}),x,.3,0,.002,.04,.012,cake)
  }
  cake.visible=false;lifeBind(2,cake,'陪陈伯许个愿',wish)
  const quilt=props.quilt=cluster(.45,.61,-.21)
  B(0x507874,0,0,0,.5,.09,.36,.035,quilt)
  B(0x507874,0,-.135,.153,.5,.3,.058,.025,quilt)
  for(let x of [-.18,-.14,.14,.18])B(0xe2d6ac,x,-.135,.185,.012,.27,.006,0,quilt)
  quilt.visible=false
  const folded=props.folded=cluster(.89,.85,.03)
  for(let i=0;i<3;i++)B(i===1?0xc6c8a4:0x507874,0,i*.04,0,.34,.045,.214,.016,folded)
  folded.visible=false;lifeBind(2,folded,'给陈伯盖上毯子',cover)
 })
 lifeAdd(0,()=>{
  const porridge=bowl('porridge',-2.55,.82,-1.36)
  lifeBind(0,porridge,'喝陈伯送来的粥',()=>{porridge.visible=false;mo.fed();sick=false;awake=0;notice('碗底还有几颗红枣。嗓子舒服多了。');remember('well','陈伯送来的热粥')})
  const take=bowl('take',-2.56,.82,-.62)
  lifeBind(0,take,'吃带回来的面',()=>{take.visible=false;mo.fed();awake=0;notice('面还热着。')})
 })
 lifeAdd(1,()=>{
  const dry=props.dry=cluster(-2.86,.03,.95)
  for(let j=0;j<3;j++)B(j===1?0xe8dfce:0xc2cacc,0,.045*j,0,.37,.045,.21,.013,dry)
  dry.visible=false;lifeBind(1,dry,'拿回陈伯叠好的衣服',()=>{dry.visible=false;notice('还留着一点晒过太阳的味道。')})
  const pot=props.pot=cluster(1.05,.01,.87)
  C(0xab5b43,0,.15,0,.182,.29,.112,pot);C(0x452e20,0,.30,0,.168,.02,.168,pot)
  for(let j=0;j<9;j++){
   const leaf=obj(new T.SphereGeometry(1,10,8),j%2?0x50652d:0x658448,.09*sin(j*3),.45,.08*cos(j*3),pot)
   leaf.scale.set(.046,.213,.045);leaf.rotation.z=.6*sin(j*3)
  }
  const soil=props.soil=cluster(1.38,.014,.83)
  for(let j=0;j<27;j++)B(0x523727,.19*sin(j*7),0,.11*cos(j*2),.042,.019,.038,.005,soil)
  soil.visible=false
  lifeBind(1,[pot,soil],()=>spill?'扶起花盆，扫掉泥土':'看看王姨的花',()=>{if(!spill)return notice('王姨养的吊兰，新冒了一截嫩芽。')
   spill=soil.visible=false;pot.rotation.z=0;pot.position.y=.01;rustle(440,.6,.08);dirty=true
   if(bonds.profile(1).seen.has('mess'))bonds.change(1,'fixPot')
   notice('花盆扶好了。')})
  for(let j=0;j<2;j++){
   const o=props['wash'+j]=cluster(3.39+j*.62,1.58,.92)
   B(wood,0,.3,0,.58,.022,.03,0,o)
   B(j?0xc2cacc:0xb39369,0,0,0,.45,.6,.054,.015,o)
   for(let x of [-.17,.17])B(0xe8dfce,x,.3,0,.029,.094,.068,.003,o)
   lifeBind(1,o,j?'收回自己的衣服':'帮陈伯收衣服',()=>{if(!weather)return notice('还有点潮，让它再晒一会儿。')
    o.visible=false;rustle(640,.6,.05)
    if(!j){remember('laundry','抢在雨里收了陈伯的衣服');bonds.change(0,'rain')}
    else notice('还好，衣服没有淋湿。')})
  }
  B(wood,3.7,1.91,.92,1.49,.034,.04)
 })
 function hit(p,k){
  if(room===1&&p.y>.32&&p.y<2.2&&Math.abs(p.z)>1.12-k&&Math.abs(Math.abs(p.x)-2)<.49){
   impact();if(p.x<0&&p.z<0&&visitRoom===2&&stage===10)bonds.change(0,'bang')
   if(p.x>0&&p.z>0)notice('门那头传来一阵狗叫。')
   return true
  }
  if(room!==1||spill||p.y>.66+k||Math.hypot(p.x-1.05,p.z-.87)>.175+k)return false
  spill=props.soil.visible=true;props.pot.rotation.z=-PI/2;props.pot.position.y=.19;impact();rustle(330,.45,.12)
  if(neighbours.wang.visible&&neighbours.wang.position.distanceTo(p)<3.6)bonds.change(1,'mess')
  else notice('哎，花盆倒了……')
  return true
 }
 function sleepUntil(makeBed){
  if(room!==0||stage!==10||toys.carrying||visiting())return notice('现在还不能休息。')
  modal('rest');social.innerHTML='<nav><small>定个闹钟</small></nav>'
  for(let [h,label] of [[8,'睡到早晨八点'],[13,'休息到午后一点'],[18,'休息到傍晚六点']])option(label,()=>{
   const slept=((h*60-minutes%1440+1440)%1440)||1440
   minutes+=slept;mo.sleep(minutes,slept);awake=0;weather=false;notice('闹钟响了。');tone(552,660,.25,.03)
  })
  if(makeBed)option('铺平被子',makeBed)
  option('先不休息',()=>{});selectRow(0)
 }
 function cover(){
  if(!nap||covered||seated<.8)return notice('等陈伯坐稳再盖吧。')
  covered=props.quilt.visible=true;props.folded.visible=false;rustle(300,.7,.06)
  remember('covered','给睡着的陈伯盖上毯子');bonds.change(0,'cover')
 }
 function wake(noisy=false){
  if(!nap)return
  nap=props.quilt.visible=props.folded.visible=false;thanks=covered;covered=false
  if(noisy&&!thanks)chenSays('哎哟，我怎么睡着了。')
 }
 function join(initiative=false){
  if(!home()||toys.carrying||angry(0)||finished===day||!evening())return notice('等陈伯有空再一起吃吧。')
  wake();dinner=true;props.extra.visible=true;setDay=day;guestSeat.dine()
  if(initiative){
   facts.add('askedToStay')
   cancelDialogue()
   sayLine('陈伯……我今天能留下来，跟您一起吃吗？',false,{elder:'那还用问？去，自己拿双筷子。',reply:'那我来摆筷子。'})
   return
  }
  chenSays(supperCount?'筷子早给你摆好了。':'坐，我再添一双筷子。')
 }
 function wish(){
  if(!party||facts.has('birthday'))return
  if(nap)return notice('陈伯睡着了，等他醒了再许愿吧。')
  if(!home()||!quiet())return notice('等陈伯在家时再一起许愿吧。')
  props.cake.visible=false;party=false;remember('birthday','陪陈伯过生日');bonds.change(0,'birthday')
  for(let [i,f] of [392,392,440,392,523,494].entries())tone(f,f,.2,.04,i*.25)
 }
 const evening=()=>hour>=17&&hour<21
 const birthday=()=>day===2&&(!spring.running||hour>=15)&&!facts.has('birthday')
 function options(i){
  if(stage!==10)return
  if(i){
   if(room===1&&birthday()&&!facts.has('invited'))option('约王姨给陈伯过生日',()=>{facts.add('invited');sayLine('蛋糕我来买，你去陪他说说话。',false,'','王姨：');props.cake.visible=party=true})
   return
  }
  if(!home())return
  if(nap){
   if(seated<=.8)return
   if(!covered&&seated>.8)option('给陈伯盖毯子',cover)
   option('轻轻叫醒他',()=>wake(true))
   option('故意拍手吓他一跳',()=>{if(nap){wake();thanks=false;impact();bonds.change(0,'startle')}});return
  }
  if(angry(0))return
  if(sick&&!props.porridge.visible)option('说起最近的咳嗽',care)
  if(party)option('陈伯，生日快乐！',wish)
  if(evening()&&finished!==day&&!toys.carrying){
   if(dinner){option('取消这次晚饭',()=>{dinner=false;ate=0});return}
   if(mo.canAsk())option('陈伯，今晚能一起吃吗？',()=>join(true))
   else option('留下来一起吃面',join)
   if(setDay!==day)option('帮忙摆碗筷',()=>{props.extra.visible=true;setDay=day;impact();bonds.change(0,'table')})
   option('带一碗回去吃',()=>{finished=day;props.extra.visible=false;props.take.visible=true;chenSays('行，给你放书桌上。别搁凉了。')})
   option('今天先不吃了',()=>{finished=day;props.extra.visible=false;chenSays('行，回去记得吃点东西。')})
   option('别管我吃没吃，烦不烦啊',()=>{
    props.extra.visible=false;cancelDialogue();sayLine('我吃不吃饭，您能不能别老问了？',false)
    bonds.change(0,'snap')
   })
  }
 }
 function care(){
  if(!chenSays('怎么咳成这样？给你熬了粥，回屋记得喝。'))return
  props.porridge.visible=true
 }
 function tick(dt){
  if(stage!==10||document.hidden||paused||busy||modeUI)return
  minutes+=dt*WORLD_DAY_MINUTES*1000/WORLD_DAY_MS;awake+=dt;day=1+Math.floor(minutes/1440);hour=minutes%1440/60
  clock.hidden=false
  const raining=hour>=20&&hour<21.5
  if(raining&&!weather){
   props.wash1.visible=true;props.wash0.visible=!facts.has('laundry')
   notice('雨点打在玻璃上。走廊尽头还晾着衣服。')
  }
  if(raining){
   if((rainSound-=dt)<=0){rainSound=.85;rustle(1700,1,.027)}
   if(hour>=21&&props.wash1.visible&&bonds.profile(0).total>=3&&!angry(0)){
    props.wash1.visible=false;props.dry.visible=true;remember('dry','陈伯替你把衣服收了');notice('陈伯把你的衣服收在了门边。')
   }
  }
  weather=raining
  const night=hour<8||hour>=19
  shade.style.background=night?'#0b18434d':hour>=17?'#ff913911':'transparent'
  const pad=n=>String(n).padStart(2,'0')
  timeLabel='第 '+day+' 天　'+pad(Math.floor(hour))+':'+pad(Math.floor(minutes%60))+(weather?'　雨':night?'　夜':'')
  const label=timeLabel
  if(clock.textContent!==label)clock.textContent=label
  if(day===2&&hour>=(spring.running?15:8)&&hour<22)once('party',()=>{
   party=props.cake.visible=true;notice('王姨捎了蛋糕来。今天是陈伯的生日。')
  })
  if(day>2||day===2&&hour>=22)party=props.cake.visible=false
  if((hour>=23||hour<5)&&awake>=85&&!sick)ill()
  if(!home()){
   if(room!==2){wake();dinner=false;ate=0}
   return
  }
  if(!quiet()||spring.scripted)return
  if(thanks){thanks=false;chenSays('毯子是你盖的吧？醒来的时候，腿上暖烘烘的。');return}
  if(!nap&&!angry(0)&&sick&&!props.porridge.visible){care();return}
  if(!dinner&&(!evening()||finished===day))props.extra.visible=false
  if(!mo.canAsk()&&!(spring.running&&day>=3&&!facts.has("invitedMeal")&&(facts.has("supper")||facts.has("covered")||facts.has("listened")))&&!spring.inviting&&!angry(0)&&evening()&&finished!==day&&inviteDay!==day&&!guestSeat.sitting&&!nap){
   inviteDay=day
   if(supperCount){props.extra.visible=true;community.record('place','陈伯记得你来吃过饭，今天提前摆好了你的碗筷。')}
   chenSays(supperCount?'小默，老位置，碗筷都给你摆好了。':'锅里还有面，留下来一起吃？');return
  }
  if(dinner&&guestSeat.sitting&&seated>.88&&nearSpot(napSeat,.15)){
   ate+=dt
   if(ate>=5){
    dinner=false;ate=0;finished=day;supperCount++;awake=0;props.extra.visible=false
    remember('supper','坐在一起吃了顿晚饭');bonds.change(0,'supper');mo.fed(true);spring.shared()
   }
  }
  if(!nap&&!neighbours.inside&&!angry(0)&&!dinner&&!guestSeat.sitting&&napDay!==day&&((hour>=13&&hour<15)||(finished===day&&hour<20&&evening()))){
   napDay=day;nap=true;radio.on=true;radio.freq=97;guestSeat.rest();napTime=0
  }
  if(nap){
   if(guestSeat.sitting||!radio.on||angry(0)){wake();return}
   if(nearSpot(napSeat,.15)&&seated>.8){
    props.folded.visible=!covered
    if(!covered)once('sleep'+day,()=>notice('陈伯听着戏，打起了盹。桌上有条毯子。'))
   }
   if((napTime+=dt)>36)wake()
  }
 }
 function snack(){
  mo.fed()
  lateMeals++;if(awake>35||hour>=21||hour<6||lateMeals>1)ill();else notice('又是泡面。今晚早点休息吧。')
 }
 function ill(){if(sick)return;sick=true;rustle(240,.24,.1);rustle(320,.18,.1,.32);notice('咳、咳……嗓子有点不舒服。')}
 function gossip(){
  if(birthday())return [['王姨','老陈，生日快乐！蛋糕放桌上了。'],['陈伯',facts.has('invited')?'小默还真把你请来了。':'你还记得啊。等小默来一起吃。']]
  if(angry(0))return [['王姨','刚才那声响怎么回事？'],['陈伯','小默玩闹没收住手。我得缓缓。']]
  const story=facts.has('covered')?['陈伯','怕我着凉，还给我盖了毯子。','blanket']:facts.has('radio')?['陈伯','挺懂事的，收音机也是他帮我调的。','know']:['陈伯','那孩子挺懂事的。']
  return [['王姨','对门那孩子，最近怎么样？'],story,['王姨','一个人住，也没人给他做饭。'],['陈伯','明天再多煮一碗。']]
 }
 return {tick,goal,hit,options,snack,ill,gossip,wake,sleepUntil,birthday,
  get folded(){return props.folded.visible?props.folded.position:null},
  get covered(){return covered},get canDine(){return evening()&&finished!==day&&!dinner},
  get worldMinutes(){return minutes%WORLD_DAY_MINUTES},get hour(){return hour},reserve(){props.extra.visible=true;setDay=day;inviteDay=day},
  snapshot(){return {minutes,supperCount,napDay,finished,lateMeals,thanks,party,sick,seen:[...seen]}},
  restore(s){
   ({minutes,supperCount,napDay,finished,lateMeals,thanks,party,sick}=s)
   day=1+Math.floor(minutes/1440);hour=minutes%1440/60;props.cake.visible=party
   for(const k of s.seen)seen.add(k)
  },
  get timeLabel(){return timeLabel},get needsBlanket(){return nap&&!covered},
  get inviting(){return evening()&&inviteDay===day&&finished!==day&&!dinner&&!guestSeat.sitting&&home()},
  get celebrating(){return party&&day===2&&hour>=8&&hour<22},get napping(){return nap},get asleep(){return nap&&seated>.8},get dining(){return dinner},get day(){return day}}
})()
