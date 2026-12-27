// The overlay observes simulation state. Opening it never starts a meeting or advances a clock.
const community=(()=>{
 const panel=document.createElement('div')
 panel.id='community';panel.hidden=true;document.body.append(panel)
 const tips=[0,1].map(()=>{
  const el=document.createElement('div')
  el.className='residentThought';el.hidden=true;document.body.append(el)
  return {el,last:'',until:0,p:new V()}
 })
 style.textContent+=`
 #bondFeed{max-width:min(86vw,480px);box-sizing:border-box}#community,.residentThought{position:fixed;pointer-events:none;z-index:12;color:#f3ecda;font-family:system-ui,"Microsoft YaHei",sans-serif}
 body.clean :is(#community,.residentThought),body.nearby :is(#community,.residentThought),body.browsing-nearby :is(#community,.residentThought){display:none}
 #community{right:2.4vw;top:4vh;width:clamp(265px,26vw,382px);max-width:40vw;background:linear-gradient(145deg,#131f1ef5,#111716ec);border-top:2px solid #dbb978;box-shadow:0 9px 32px #0004;padding:1em 1.18em;font-size:clamp(13px,1.03vw,17px);line-height:1.52;font-variant-numeric:tabular-nums}
 #community .row{display:flex;align-items:baseline;justify-content:space-between;gap:.5em}
 #community strong{font:bold 1.32em SimSun,serif;letter-spacing:.12em}
 #community .row span{color:#f1d294;font-size:.93em}
 #community section{position:static;border-top:1px solid #f6e5b923;margin-top:.78em;padding-top:.65em}
 #community .context{color:#b5c8bf;font-size:.9em;margin-top:.28em}
 #community .trace{color:#ffdd9e}
 #community .path{border-left:2px solid #79bba3;background:#8ac5ab12;padding:.6em .8em;margin-top:.75em}
 #community .path b{display:block;color:#a9dfc9;margin-bottom:.25em}
 #community .path.live{border-color:#f4c47c;background:#f4c47c17}
 #community .path.live b{color:#ffdb9b}
 .residentThought{padding:.34em .78em;transform:translate(-50%,-100%);background:#111b19e3;border-left:2px solid #e0b776;border-radius:2px;white-space:nowrap;font-size:clamp(13px,1.05vw,18px);box-shadow:0 2px 9px #0003}
 .residentThought:before{content:"···";color:#ffda97;letter-spacing:2px;margin-right:.5em;font-weight:bold}
 @media(max-height:570px){#community{font-size:12px;line-height:1.32;padding:.7em 1em;top:2vh}#community section{margin-top:.4em;padding-top:.38em}#community .path{padding:.4em .6em}}
 @media(max-width:620px){#community{font-size:11px;padding:.55em .75em}#community .row{flex-wrap:wrap;gap:0 .3em}}
 `
 let open=false,next=0,html='',latest='',sendingUntil=0,queued=''
 const history=new Set()
 function record(key,text,feedback=true){
  if(history.has(key))return
  history.add(key);latest=text;next=0
  if(feedback)queued=text
 }
 function heard(topic){
  const transfer='陈默'+(topic==='radio'?'帮陈伯修好了收音机':'给打盹的陈伯盖了毯子')
  sendingUntil=lifeTime+6
  record('heard_'+topic,'王姨听陈伯说，'+transfer+'。',room===1&&cam.position.distanceTo(neighbours.wang.position)<3.8)
 }
 function toggle(){
  open=!open;next=0;panel.hidden=!open
  if(open)render(neighbours.observe())
 }
 function reason(i,s){
  if(s.line||lineActive(performance.now()))return ''
  if(!i){
   if(stage===1&&!facts.has('box'))return '想请你搭把手'
   if(visit==='knock')return '给你带了东西'
   if(days.asleep)return days.needsBlanket?'打起了盹':'睡得很安稳'
   if(bonds.profile(0).hurt)return '有点介意刚才的事'
   if(guestSeat.reserving)return '在给你留座'
   if(days.inviting)return '想留你吃晚饭'
   if(stage===4&&metInside)return '惦记着收音机'
   if(stage===6||stage===7)return stage===6?'有话想问你':'给你留了碗面'
  }else{
   if(bonds.profile(1).hurt)return '还在生气'
   if(s.offer)return '有把葱想捎给陈伯'
   if(s.annoyed)return '嫌收音机太响'
   if(s.topic)return '有话想跟你说'
   if(s.state==='plant')return '在看门口的花'
  }
  return ''
 }
 function pin(i,s,now){
  const {el,p}=tips[i],actor=i?neighbours.wang:npc
  el.hidden=true
  if(busy||modeUI||!actor.visible||!(i?room===1||neighbours.inside:room===1||room===2))return
  const msg=reason(i,s)
  if(!msg){tips[i].last='';return}
  p.copy(actor.position);p.y+=i?1.72:1.81-seated*.42
  if(p.distanceTo(cam.position)>4.4)return
  p.project(cam)
  if(p.z>1||p.z< -1||Math.abs(p.x)>.98||p.y<-.84||p.y>1.32)return
  const x=innerWidth*(1+p.x)/2,y=Math.max(50,innerHeight*(1-p.y)/2)
  if(x<90||x>innerWidth-86||x<innerWidth*.31&&y<innerHeight*.23||open&&x>innerWidth*.66)return
  if(i&&!tips[0].el.hidden&&Math.abs(x-tips[0].x)<165&&Math.abs(y-tips[0].y)<44)return
  if(msg!==tips[i].last){tips[i].last=msg;tips[i].until=now+4.2;el.textContent=msg}
  if(now>tips[i].until&&!open)return
  tips[i].x=x;tips[i].y=y
  el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';el.hidden=false
 }
 function render(s){
  const line=s.line
  const lead={leaving:'准备去 203',cross:'往 203 走',knock:'等陈默开门',return:'回 204',answering:'去开门',meeting:'和王姨碰面'}
  const chen=lead[visit]||(room===2&&npc.visible?days.asleep?'打盹':days.dining?'准备一起吃饭':guestSeat.reserving?'留座':doing||'在家活动':!metInside?'在走廊':'在家')
  const wang=neighbours.inside?'来给陈伯过生日':({home:'在家',outside:'出门',threshold:'往家走',inside:'回家',plant:'照看花草',pass:'在走廊散步',phone:'接电话',approach:({onions:'送葱',bowl:'还碗',gossip:'找陈伯聊天',call:'请陈伯调低音量'})[s.errand]})[s.state]||'在走廊'
  function row(i,place,task,mood){
   const a=bonds.profile(i)
   const action=line?(line[0]===a.name?'正在说话':'正在听'+line[0]+'说话'):task
   return '<section><div class="row"><b>'+a.name+'　'+place+'</b><span>对陈默好感 '+(a.total>0?'+':'')+a.total+'</span></div><div class="context">'+action+' · '+(a.hurt?'还在介意':mood)+'</div></section>'
  }
  const active=line&&['know','blanket'].includes(line[2])
  const received=[]
  if(s.knows)received.push('陈默调好了收音机')
  if(s.heardBlanket)received.push('陈默给打盹的陈伯盖了毯子')
  const path=active?'正在转述':received.length?'已获知':'尚未获知'
  const source=active?(line[2]==='know'?'陈默调好了收音机':'陈默给打盹的陈伯盖了毯子'):received.join('<br>')||(facts.has('radio')?'修收音机的事，王姨还没听说。':'还没有传给王姨的消息。')
  const title=stage===10?days.timeLabel||'自由探索':stage<4?'搭把手':stage<7?'老收音机':'一碗热面'
  const text='<div class="row"><strong>社区观察</strong><span>F3　收起</span></div><div class="context">'+title+'　·　'+(neighbours.exchanged?'两家常有往来':'同楼邻居')+'</div>'+
   row(0,metInside&&visitRoom===2?'204 室':'走廊',chen,neighbour.mood)+
   row(1,neighbours.inside?'204 室':s.state==='home'?'202 室':'走廊',wang,s.annoyed?'在意音量':s.offer?'想请人帮忙':s.topic?'有话想问':'平静')+
   '<div class="path '+(active||lifeTime<sendingUntil?'live':'')+'"><b>陈伯　→　王姨　·　'+path+'</b>'+source+'</div>'+
   '<section><div class="trace">'+(line?'此刻 · '+line[0]:'最近的变化')+'</div>'+(line?'「'+line[1]+'」':latest||'还没有新的邻里互动。')+'</section>'
  if(text!==html){html=text;panel.innerHTML=text}
 }
 function tick(){
  if(document.hidden||paused||dreamActive)return
  if(queued&&!modeUI&&!busy&&Number(ribbon.style.opacity)!==1){
   notice(queued);queued=''
  }
  if(lifeTime<next)return
  next=lifeTime+.075
  const s=neighbours.observe()
  cam.updateMatrixWorld()
  pin(0,s,lifeTime);pin(1,s,lifeTime)
  if(open)render(s)
 }
 return {toggle,tick,heard,record,get active(){return open}}
})()
