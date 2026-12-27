// The first meal stays on the original tray until Chen Mo finishes it.
// Wang's borrowed bowl and the later shared suppers have separate lifecycles.
const firstMeal=(()=>{
 const home=new V(-2.62,.925,-.855)
 let entry=null,action='',elapsed=0,bite=0
 const prompt=toys.bind(0,tray,'陈伯送来的面',chooseMeal,[-2.62,.99,-.855],2.15)
 prompt.available=()=>stage===10&&tray.visible&&!facts.has('ateFirst')&&!facts.has('discardedMeal')
 prompt.highlight=[soupBowl]
 const strands=new T.Group()
 sticks.add(strands)
 for(let j=-1;j<=1;j++){
  const pts=Array.from({length:10},(_,i)=>new V(.008*j+.004*sin(i+j),-.012*i,.006*cos(i+j)))
  line(0xf5c574,pts,.0028,strands)
 }
 strands.visible=false
 const held=()=>entry&&toys.held===entry
 function begin(kind){
  cancelDialogue();action=kind;elapsed=bite=0;busy=true;keys.clear();drag=false;focusMove=null;deselect()
 }
 function chooseMeal(){
  if(!prompt.available()||busy||toys.carrying)return
  modal('meal');social.innerHTML='<nav><small>陈伯送来的面</small></nav>'
  option('趁热吃',eat)
  option('倒掉这碗面',()=>{
   if(!prompt.available())return
   facts.add('discardedMeal');empty();rustle(520,.45,.05);dirty=true;renderer.shadowMap.needsUpdate=true
   mo.feel('倒是倒了。等会儿还碗，他要问起来呢？')
   notice('面倒掉了。空碗还在桌上。')
  })
  option('先放着',()=>{});selectRow(0)
 }
 function eat(){
  if(!prompt.available()||busy||toys.carrying)return
  begin('eat')
 }
 function empty(saved){
  contents.visible=false
  if(entry)return
  if(facts.has('returnedFirst')){soupBowl.visible=false;return}
  soupBowl.removeFromParent()
  const r=[0,1,2].includes(saved?.room)?saved.room:0
  soupBowl.position.copy(home)
  if(saved?.pos)soupBowl.position.fromArray(saved.pos)
  rooms[r].push(soupBowl)
  if(room===r)scene.add(soupBowl)
  entry=toys.movable(r,soupBowl,'空碗',.081,'firstBowl')
  if(saved?.held&&r===room)entry.run()
 }
 function give(){
  if(days.napping)return notice('陈伯睡着了，等他醒了再还吧。')
  if(!facts.has('discardedMeal'))return begin('give')
  modal('meal');social.innerHTML='<nav><small>陈伯接过碗前，问你吃得惯吗</small></nav>'
  option('说实话，面让我倒了',()=>begin('give'))
  option('骗他说吃完了',()=>begin('lie'))
  option('先不还了',()=>{});selectRow(0)
 }
 function confess(){
  if(!facts.delete('hidMeal'))return
  cancelDialogue();sayLine('陈伯，上回我骗您了。那碗面……我给倒了。',false)
  bonds.change(0,'truth');mo.feel('这回总算说出来了。')
 }
 function tick(dt){
  if(!action)return
  elapsed+=dt;dirty=true
  if(action==='give'||action==='lie'){
   const u=Math.min(1,elapsed/1.35),k=smooth(u/.85)
   const end=new V(-.18,1,.38).applyQuaternion(npc.quaternion).add(npc.position)
   soupBowl.position.lerp(end,k)
   grip(soupBowl,-.02,.035)
   if(u<1)return
   const lie=action==='lie'
   action='';busy=false;toys.finishReturn()
   remember('returnedFirst','把第一碗面的空碗亲手还给陈伯')
   impact();mo.connect(0)
   if(lie){
    facts.add('hidMeal');sayLine('嗯……吃完了。',false,{elder:'那就好。下回还照这个味儿做。'})
    mo.feel('他还想再给我做。要不，找个机会跟他说实话？')
   }else if(facts.has('discardedMeal')){
    sayLine('我没吃……给倒了。对不起，陈伯。',false);bonds.change(0,'honestMeal')
   }else{
    sayLine('陈伯，碗还您。汤都让我喝光了。',false);bonds.change(0,'returnBowl')
   }
   return
  }
  const u=Math.min(1,elapsed/3.6),phase=(u*3)%1
  const lift=smooth(phase*2)*(1-smooth((phase-.56)/.44))
  const take=smooth(u*9)*(1-smooth((u-.88)/.12))
  const tip=new V(0,.18,.02).applyMatrix4(tray.matrixWorld).lerp(local(-.036,-.114,-.355),lift)
  sticks.position.copy(tray.worldToLocal(tip)).lerp(new V(.2,.048,-.227),1-take)
  const direction=new V(.93,.2,.3).normalize().applyQuaternion(cam.quaternion)
  sticks.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(new V(0,0,1),direction),take)
  strands.visible=phase>.06&&phase<.56
  strands.quaternion.copy(sticks.quaternion).invert()
  strands.scale.y=1-smooth((phase-.38)/.18)
  const hand=sticks.localToWorld(new V(0,0,.31))
  showHands();arm(0,null);arm(1,local(.25,-.45,-.42).lerp(hand,take),-.48,.12)
  if(u*3>bite+.42){bite++;rustle(580,.22,.044);tone(327,260,.065,.012)}
  const remaining=1-.55*smooth(u)
  contents.scale.set(remaining,1,remaining);contents.position.y=-.116*smooth(u)
  if(u<1)return
  sticks.position.set(.2,.048,-.227);sticks.rotation.set(0,0,0)
  action='';busy=false;hands.visible=false;facts.add('ateFirst');mo.fed();empty()
  renderer.shadowMap.needsUpdate=true
  sayLine('好久没吃到这么热乎的面了。',false)
  notice('对准空碗按 E 拿起，可以亲手还给陈伯。')
 }
 return {tick,give,confess,
  snapshot(){return entry&&!facts.has('returnedFirst')?{room:entry.r,pos:(held()?entry.spawn:soupBowl.position).toArray(),held:!!held()}:null},
  restore(saved){if(facts.has('ateFirst')||facts.has('discardedMeal'))empty(saved)}
 }
})()
