const bonds=(()=>{
 const bank=DIALOGUE_BANK
 const people=['陈伯','王姨'].map(name=>({name,total:0,last:'',hurt:false,seen:new Set(),times:{},turn:{},thanks:[]}))
 const feed=document.createElement('div')
 feed.id='bondFeed';feed.hidden=true;document.body.append(feed)
 style.textContent+='#bondFeed{position:fixed;left:3vw;top:calc(5vh + clamp(60px,12vh,110px));background:#13211fee;border-left:3px solid;padding:10px 16px;font:600 clamp(12px,1.2vw,15px) system-ui;pointer-events:none;z-index:8;border-radius:2px 8px 8px 2px}body.nearby #bondFeed{display:none}'
 let until=0,waiting=null
 function pick(i,key){
  const a=bank[key][2+i],turn=people[i].turn
  if(!a.length)return ''
  turn[key]=turn[key]===undefined?Math.floor(Math.random()*a.length):(turn[key]+1)%a.length
  return a[turn[key]]
 }
 function present(i){return i?(room===1||neighbours.inside)&&neighbours.wang.visible:room!==0&&npc.visible}
 function tick(){
  if(lifeTime>=until)feed.hidden=true
  if(!waiting)return
  const {i,text,r,expires,key}=waiting
  if(room!==r||lifeTime>expires){waiting=null;return}
  if(modeUI||busy||pendingReply||lineActive(performance.now()))return
  waiting=null
  presents.heard(i,key)
  subtitle.style.left='50%';subtitle.style.top='72%'
  sayLine(text,!i,'',people[i].name+'：');subtitle.classList.add('reaction')
  if(i)neighbours.pause();else dialogHold=3
 }
 function speak(i,key){
  const text=pick(i,key)
  if(text)waiting={i,text,key,r:room,expires:lifeTime+8}
 }
 function change(i,key){
  const a=people[i],[why,n]=bank[key]
  if(n>0&&key!=='apology'&&a.seen.has(key))return
  if(key==='apology'&&!a.hurt)return
  if(n<0&&lifeTime-(a.times[key]??-100)<(key==='again'?2:12))return
  a.seen.add(key);a.times[key]=lifeTime;a.total+=n
  if(!i&&['snap','detune','startle'].includes(key)){
   for(const k of ['snap','detune','startle'])facts.delete('offense-'+k)
   facts.add('offense-'+key)
  }
  if(n<0){if(i===0&&days.napping)days.wake(true);a.hurt=true;if(!i)neighbour.react(key,true)}
  if(key==='apology'||key==='fixPot'&&a.last.includes('花盆'))a.hurt=false
  a.last=(n>0?'+':'')+n+'　'+why
  feed.style.color=n>0?'#a6f2ce':'#ffb49d'
  const brief={hit:'被砸到了',again:'又被砸到了',rummage:'翻了纸篓',bell:'反复按铃',fridge:'忘关冰箱',apology:'听到了你的道歉',listen:'一起听戏',clean:'收拾垃圾',onions:'帮忙送葱',soft:'调低音量'}
  feed.textContent=a.name+'　好感 '+(n>0?'+':'−')+Math.abs(n)+'　·　'+(brief[key]||why);feed.hidden=false;until=lifeTime+3.2
  const meaning={box:'陈伯记住了你帮他把箱子搬进屋。',radio:'陈伯记住了，是你找回了老戏曲台。',listen:'你和陈伯第一次坐下来听完了一段戏。',supper:'陈伯记住了你来吃晚饭，下次会多摆一副碗筷。',cover:'毯子盖好了。陈伯还在睡。',give_seeds_fav:'王姨收下了凤仙花种，窗台上的空盆有用处了。',give_jasmine_fav:'陈伯收下了茉莉花茶，准备烧水泡茶。',apology:a.name+'接受了你的道歉。'}
  if(meaning[key]){
   community.record(i+key,meaning[key],false)
   feed.textContent='好感 +'+n+'　·　'+meaning[key]
  }else community.record(i+key,a.name+'　'+a.last,false)
  if(i&&['soft','onions'].includes(key))a.thanks.push(key)
  else if(present(i)||key==='bell'||key==='bang')speak(i,key)
 }
 function witness(p){
  if(room!==2||!npc.visible)return false
  const d=new V(p.x-npc.position.x,0,p.z-npc.position.z)
  return d.length()<3.5&&d.normalize().dot(new V(0,0,1).applyQuaternion(npc.quaternion))>.35
 }
 function impact(p,k){
  for(const i of [0,1]){
   if(!present(i))continue
   const pos=(i?neighbours.wang:npc).position
   const y=p.y-pos.y,top=i?1.58:1.68-seated*.42
   if(y<.21||y>top+k||Math.hypot(p.x-pos.x,p.z-pos.z)>k+(y>top-.27?.145:.218))continue
   const a=people[i]
   change(i,lifeTime-(a.hit??-100)<30?'again':'hit');a.hit=lifeTime
   return true
  }
  return false
 }
 function chat(i){
  mo.connect(i)
  const a=people[i]
  speak(i,a.hurt?'cool':a.thanks.shift()||presents.hint(i)||(a.total>=4?'close':'chat'))
 }
 function apologizeOption(i){
  if(people[i].hurt)option('为刚才的事道歉',()=>{
   if(lineActive(performance.now())||pendingReply){notice('等对方说完吧。');return}
   const lines={snap:'陈伯，刚才我冲您撒气了。对不起。',startle:'陈伯，对不起。我没想到真会吓着您。',detune:'对不起，陈伯。我不该乱拧您的收音机。'}
   const reason=!i&&Object.keys(lines).find(k=>facts.has('offense-'+k))
   sayLine(lines[reason]||pick(i,'sorry'),false);change(i,'apology');
   if(reason){
    facts.delete('offense-'+reason)
    if(reason==='snap'&&days.canDine&&room===2){days.reserve();speak(i,'reconcile')}
   }
   mo.connect(i);mo.feel('把那句对不起说出口，心里好受多了。')
  })
 }
 return {tick,impact,witness,change,chat,apologizeOption,
  profile:i=>people[i],
  summary(i){const a=people[i];return '<p>好感　'+a.total+(a.last?'<br><small>上次 '+a.last+'</small>':'')+'</p>'},
  search(p){if(witness(p))change(0,'rummage');else notice('几张旧报纸，还有个空信封。')}
 }
})()