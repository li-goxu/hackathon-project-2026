// Chen Mo's thoughts follow world time. They never change a quest stage.
const mo=(()=>{
 const now=()=>1440*(days.day-1)+days.worldMinutes
 const has=k=>facts.has(k)
 let ate=650,rested=480,company=850,feeling='',until=0
 const card=document.createElement('div')
 card.id='thought';card.hidden=true
 card.innerHTML='<small>陈默　·　心里话</small><div></div><span></span>'
 document.body.append(card)
 style.textContent+=`
 #thought{position:fixed;left:3vw;bottom:27vh;z-index:5;max-width:min(300px,31vw);border-left:2px solid #e0bf83;background:linear-gradient(110deg,#13211ffd,#192522dc);padding:11px 16px;color:#fff4dd;font:16px/1.6 "Microsoft YaHei",sans-serif;pointer-events:none}
 #thought small,#thought span{color:#e6c58c;font-size:12px;letter-spacing:1px}
 #thought span{color:#bcdfcf}
 body.clean #thought,body.browsing-nearby #thought,body.nearby #thought{display:none}
 `
 const bed=new V(0,.7,-.82)
 const chen=()=>room===visitRoom&&npc.visible?npc.position.clone().add(new V(0,1.28,0)):null
 function feel(text){feeling=text;until=lifeTime+8}
 function fed(shared=false){
  ate=now()
  if(shared){company=ate;feel('原来两个人吃饭，能吃这么久。')}
 }
 function sleep(minutes,elapsed){
  if(elapsed>=180)rested=minutes
  company+=Math.max(0,elapsed)
  feeling=''
 }
 function connect(i){
  if(bonds.profile(i).hurt)return
  const alone=now()-company>=180
  company=now()
  if(alone)feel(i?'王姨一开口，这层楼就热闹了。':'听陈伯说说话，心里松快多了。')
 }
 function canAsk(){
  return spring.running&&days.day>=2&&has('returnedFirst')&&!has('supper')&&!has('invitedMeal')&&!spring.inviting&&now()-ate>=240&&!bonds.profile(0).hurt
 }
 function route(text,r,point,label){
  if(room===r)return [text,point,label]
  const dest=room===1?r:1
  const door=passages.find(p=>p.index===room&&p.to===dest)
  return [text,door?.center,room===1?(r===0?'203 室':'204 室'):'走廊']
 }
 function think(){
  const h=days.hour,day=days.day
  const rest=t=>route(t,0,bed,'床')
  const elder=t=>route(t,chen()?room:2,chen(),'陈伯')
  const aunt=room===1&&neighbours.wang.visible?neighbours.wang.position.clone().add(new V(0,1.25,0)):null
  const together=has('listened')||has('supper')||has('covered')
  if(days.dining)return ['陈伯给我拉了把椅子。',guestChair.position.clone().add(new V(0,.55,0)),'椅子']
  if(spring.inviting)return elder('好像是陈伯在叫我。')
  if(visiting())return elder('门外有人，去看看吧。')
  if(has('flowerLeft')&&!has('flowerHome'))return route('门边那盆花上，好像有张写给我的纸条。',1,new V(-2.59,.23,.92),'门边的花')
  if(bonds.profile(0).hurt)return elder('刚才有点过分了。还是去跟陈伯道个歉吧。')
  if(bonds.profile(1).hurt&&aunt)return ['王姨好像还在生我的气。跟她说声对不起吧。',aunt,'王姨']
  if(days.napping&&room===2&&days.folded&&!days.covered)return ['陈伯睡着了。桌上那条毯子正好能给他盖上。',days.folded,'毯子']
  if(toys.held?.kind==='firstBowl')return elder('还碗的时候，得好好跟陈伯说声谢谢。')
  if(toys.carrying)return null
  if(feeling&&lifeTime<until)return [feeling]
  if(!has('ateFirst')&&!has('discardedMeal')&&tray.visible)return route('肚子有点饿了。陈伯给我的面还在桌上。',0,new V(-2.62,.96,-.855),'面碗')
  if(h>=22||h<6||now()-rested>=960)return rest('眼睛都快睁不开了。回床上睡一觉吧。')
  if(day===1&&room===0)return rest(has('returnedFirst')?'今天跟陈伯说了好多话。早点睡吧。':'明早去还碗吧。先睡一觉。')
  if(h>=17&&h<21&&has('invitedMeal')&&!has('springEnd')&&days.canDine)return elder('陈伯说给我留了座。别让他等太久。')
  if(room===1&&aunt&&has('seedHint')&&!spring.seeded&&presents.has('seeds'))return ['凤仙花种……我包里就有一包。',aunt,'王姨']
  if(h<13&&!has('returnedFirst')&&(has('ateFirst')||has('discardedMeal'))){
   const bowl=firstMeal.snapshot()
   if(bowl)return route(has('discardedMeal')?'空碗还得还。他要是问我，该怎么说呢？':'昨天那碗面真好吃。空碗还没还给陈伯呢。',bowl.room,new V(...bowl.pos),'空碗')
  }
  if(day>=2&&room===0&&!has('morningMeet')&&h<13)return route('门外是王姨的声音。他们在聊什么呢？',1,null,'走廊')
  if(h>=17&&h<21&&days.canDine&&now()-ate>=240)return elder(canAsk()?'有点饿了。今天，能不能自己开口问问陈伯？':'对门飘来面汤的香味。去看看陈伯吧。')
  if(h>=13&&h<15&&!has('covered')&&room!==2&&radio.on)return elder('午后还能听见对门的戏声。陈伯又听着睡着了？')
  if(!together&&room===2&&has('radio'))return elder('昨天只顾着调台了，还没陪陈伯听过一整段。')
  if(now()-company>=180&&room!==2)return elder(together?'有点想听陈伯讲以前的事了。':'屋里太安静了。去对门找陈伯坐坐吧。')
  if(room===0&&h<13)return rest('午后再去对门看看吧。现在可以眯一会儿。')
  if(room===0&&h<17)return rest('晚饭前还有点时间，先歇会儿吧。')
  if(h>=17&&room===0)return rest('今天过得还挺快。明早再去看看大家吧。')
  return null
 }
 let last='',shown=0,next=0,point=null
 function tick(){
  if(!spring.running||stage!==10||room>2||busy||modeUI||guestSeat.sitting||spring.scripted||lineActive(performance.now())||pendingReply||neighbours.observe().phase||document.hidden){
   card.hidden=true;point=null;return
  }
  const item=think()
  if(!item){card.hidden=true;point=null;last='';return}
  const [text,target,label]=item,k=text+room+label
  if(last!==k){last=k;next=lifeTime+1;shown=0;card.hidden=true}
  point=target
  if(lifeTime<next)return
  if(!shown||lifeTime-shown>=35){
   shown=lifeTime
   card.querySelector('div').textContent=text
   card.querySelector('span').textContent=point?'R　看向'+label:''
  }
  card.hidden=lifeTime-shown>9
 }
 return {tick,fed,sleep,connect,canAsk,feel,get target(){return point},
  snapshot:()=>({ate,rested,company}),
  restore(s){if(s)({ate,rested,company}=s);else{ate=now()-(has('ateFirst')&&days.day===1?0:360);company=now()-90;rested=now()-Math.max(0,days.worldMinutes-480)}}
 }
})()
