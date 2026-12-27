function installPlay(){let hotMusic;
 const links=new Map(),entries=[],pins=[],anims=[],flights=[],limits=[[-2.94,1.69,-1.91,2.87],[-4.89,4.89,-1.15,1.15],[-2.87,2.82,-2.26,2.3]]
 const hud=document.createElement('div')
 hud.id='toys';hud.innerHTML='<section id="places"></section><div id="toast"></div><div id="power" hidden><i></i></div><div id="toybar"></div>'
 document.body.append(hud)
 style.textContent+=`
 #toys{position:fixed;inset:0;pointer-events:none;color:white;text-shadow:0 1px 4px black}
 #places{position:absolute;right:3vw;top:5vh;max-height:53vh;overflow-y:auto;pointer-events:auto;width:214px;background:#101c1df0;border-radius:6px}
 body.browsing-nearby #words{left:calc(50% - 116px)!important;top:75%!important;max-width:calc(94vw - 240px);box-sizing:border-box}
 @media(max-width:780px){body.browsing-nearby #words{left:calc(50% - 94px)!important;max-width:calc(94vw - 200px)}}
 #places button{width:100%;border:0;margin:0;border-bottom:1px solid #ffffff1a;font-size:14px;text-align:left;display:block;border-radius:0;padding:9px 13px}
 #places button:hover{background:#234d47;color:white}
 #places em{float:right;color:#91eac9;font-style:normal;font-size:12px}
 #toast,#toybar,#power{position:absolute;left:50%;transform:translateX(-50%);max-width:88vw;text-align:center}
 #toast{top:10%;font-weight:600;background:#102020eb;border-left:3px solid #94ffda;padding:10px 20px;transition:opacity .2s;border-radius:3px}
 #toybar{bottom:5vh;padding:8px 15px;background:#0b181aeb;color:#baffed;border-radius:4px;white-space:pre-line}
 #power{top:56%;width:145px;background:#121813cc;height:7px}
 #power i{background:#88ffcd;height:100%;display:block}
 #toast:empty,#toybar:empty,body.clean #toys{display:none}
 #reticle.play{background:#91ffe0;outline-color:#91ffe0}
 #hold.play kbd{background:#91ffe0}
 @media(max-width:780px){#toybar{font-size:12px;bottom:17vh}#places{width:180px}}
 `
 const toast=$('#toast'),bar=$('#toybar'),list=$('#places'),power=$('#power')
 let clearMsg,current=null,lit=null,chosen=null,held=null,charge=0,prev=performance.now(),lastRoom=-1,opened=false,turn=null,clock=0,score=[0,0,0],attempts=[0,0,0],gift=false
 const free=()=>![2,3,11,12].includes(stage)
 function say(s,time=3000){clearTimeout(clearMsg);toast.textContent=s;clearMsg=setTimeout(()=>toast.textContent='',time)}
 function bind(r,objects,name,run,pos,range=2.35){
 let a=Array.isArray(objects)?objects:[objects];a=a.filter(Boolean)
 if(!a.length)throw Error('missing interactive '+name)
 const e={r,a,name,run,pos,range}
 entries.push(e);a.forEach(o=>links.set(o,e));return e
 }
 const visible=e=>(!e.available||e.available())&&e.r===room&&e.a.some(o=>{for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}return false})
 const where=e=>e.pos?new V(...e.pos):e.a[0].getWorldPosition(new V())
 const label=e=>typeof e.name==='string'?e.name:e.name()
 function menu(){
 document.body.classList.toggle('browsing-nearby',opened)
 mouseLook.setNearby(opened)
 list.replaceChildren()
 if(!opened)return

 const seen=new Set()
 for(const e of entries.filter(e=>visible(e)&&(free()||e.always)).sort((a,b)=>where(a).distanceTo(cam.position)-where(b).distanceTo(cam.position))){
 if(seen.has(label(e))||label(e).startsWith('敲琴键'))continue
 seen.add(label(e))
 let b=document.createElement('button'),em=document.createElement('em');em.textContent=where(e).distanceTo(cam.position).toFixed(1)+' m'
 b.textContent=label(e);b.append(em);list.append(b)
 b.onclick=()=>{opened=false;menu();chosen=e;const d=where(e).sub(cam.position),gap=Math.atan2(-d.x,-d.z)-yaw
 focusMove={at:performance.now(),yaw,pitch,gap:Math.atan2(sin(gap),cos(gap)),tilt:Math.atan2(d.y,Math.hypot(d.x,d.z))}
 say(label(e)+'　·　按 E 互动',2100)}
 }
 }
 function tween(t,fn){anims.push({at:clock,t,fn})}
 function note(n,d=.28){tone(n,n,d,.055);tone(n*2,n*2,d*.48,.012)}
 const group=(x,y,z)=>{let o=new T.Group();scene.add(o);o.position.set(x,y,z);return o}
 const find=(r,fn)=>rooms[r].filter(o=>o.isMesh&&fn(o.position,o))
 const surfaces=[
 [[-2.64,-1.08,.64,1.67,.81],[0,-.76,1.9,2.54,.65],[-2.54,2.36,.78,1.1,2.1]],
 [],[[.45,.38,1.74,.96,.825],[.075,-2.08,4.57,.77,.99],[-2.61,.52,.61,1.57,.87]]]
 function surface(p,r){return surfaces[r].find(([x,z,w,d])=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2)?.[4]||0}
 function movable(r,o,title,radius,kind){
 const spawn=o.position.clone()
 let e=bind(r,o,'拿起'+title,()=>{held=e;chosen=null;o.userData.foreground=true;charge=0;showHands();arm(0,null);tone(225,340,.1,.03);dirty=true},null,2.35)
 Object.assign(e,{o,spawn,title,radius,kind});return e
 }
 const bins=[new V(1.21,.54,1.83),null,new V(2.17,.47,-1.08)]
 function bin(r){
 const p=bins[r],bucket=group(p.x,0,p.z)
 const m=new T.MeshStandardMaterial({color:0x315050,side:T.DoubleSide,roughness:.7})
 obj(new T.CylinderGeometry(.249,.172,p.y,40,1,true),m,0,p.y/2,0,bucket)
 C(0x182827,0,.012,0,.174,.02,.174,bucket)
 for(let y of [p.y,.037,p.y-.062])obj(new T.TorusGeometry(.171+.078*y/p.y,.012,8,40),y===p.y?0xe4be75:0x233735,0,y,0,bucket).rotation.x=PI/2
 const binInteraction=bind(r,bucket,r===2?'纸团投篮 · F 翻纸篓':'纸团投篮',()=>{spawnBall();say('瞄准篓口，按住空格蓄力，松开投出。B 补球',4000)},[p.x,.33,p.z])
 binInteraction.bin=r;binInteraction.always=true
 }
 const balls=[]
 function spawnBall(){
  if(room>=3)return
 if(!free()||held||busy)return
 let e=balls[room]
 if(flights.some(f=>f.e===e))return
 e.o.visible=true;e.run()
 }
 const rack=[]
 function resetRack(){
 for(let p of rack){p.down=false;p.o.position.copy(p.spawn);p.o.rotation.set(0,0,0)}
 score[1]=0;attempts[1]=0;dirty=true
 }
 function makeBall(r,x,y,z){
 const objBall=obj(new T.DodecahedronGeometry(.065,1),r===1?0xc96429:0xe9e0cd,x,y,z)
 if(r!==1){let a=objBall.geometry.attributes.position
 for(let i=0;i<a.count;i++){let v=new V().fromBufferAttribute(a,i);v.multiplyScalar(1+.13*sin(v.x*147+v.z*69));a.setXYZ(i,v.x,v.y,v.z)}objBall.geometry.computeVertexNormals()}
 else for(let i=0;i<3;i++)obj(new T.TorusGeometry(.065,.0025,6,32),0x432924,0,0,0,objBall).rotation.set(i===1?PI/2:0,i===2?PI/2:0,0)
 balls[r]=movable(r,objBall,r===1?'橡胶球':'纸团',.066,'ball')
 }
 addRoom(0,()=>{
 bin(0);makeBall(0,-.4,.068,1.09)
 const lamp=group(-2.74,.812,-.414)
 C(0x284d4e,0,.022,0,.112,.04,.112,lamp);C(brass,0,.248,0,.014,.44,.014,lamp)
 C(0x285a53,0,.45,0,.08,.16,.157,lamp)
 const bulb=C(0xfde4ae,0,.369,0,.148,.012,.148,lamp),l=new T.PointLight(0xffd087,0,2.6)
 lamp.add(l);l.position.set(.1,.306,0)
 bind(0,lamp,()=>l.intensity?'关台灯':'开台灯',()=>{l.intensity=l.intensity?0:1.7;bulb.material.emissive.setHex(l.intensity?0xffdf92:0)})
 const fan=group(1.23,0,.62)
 C(iron,0,.046,0,.215,.08,.215,fan);C(iron,0,.57,0,.027,1,.027,fan)
 const rotor=new T.Group();rotor.position.y=1.1;fan.add(rotor);fan.rotation.y=-.88
 for(let j=0;j<3;j++){
 const a=j*PI*2/3,o=obj(new T.SphereGeometry(1,16,12),0x709c98,.149*cos(a),.149*sin(a),0,rotor)
 o.scale.set(.139,.064,.018);o.rotation.z=a+.21}
 obj(new T.SphereGeometry(.07,18,14),enamel,0,0,.029,rotor)
 for(let j=1;j<=6;j++)obj(new T.TorusGeometry(j*.05,.003,6,40),iron,0,1.1,.09,fan)
 for(let j=0;j<8;j++)B(iron,0,1.1,.09,.601,.005,.005,0,fan).rotation.z=j*PI/8
 let speed=0;bind(0,fan,'调节风扇',()=>{fanSpeed=speed=(speed+1)%4;say(['风扇关了','微风','中风','强风'][speed])},[1.23,1.1,.62])
 pins.push(dt=>{if(speed&&room===0){rotor.rotation.z+=dt*speed*5;dirty=true}})
 const keysBoard=group(-.96,.015,2.58)
 B(0x493529,0,.052,0,1.1,.096,.46,.022,keysBoard)
 const pads=[],song=[0,2,4],freq=[262,294,330,392,440,523,587,659]
 let played=[],best=0,playing=false
 function playKey(i){
 let key=pads[i];note(freq[i],.6);key.material.emissive.setHex(0xe29847)
 tween(.24,f=>{key.position.y=.116-.018*sin(PI*f);if(f===1)key.material.emissive.setHex(0)})}
 function demo(){if(playing)return
 playing=true;played=[]
 say('记住亮起的音　·　听完按数字键 1–8 回奏',3000)
 song.forEach((n,i)=>tween(.18+.52*i,f=>{if(f===1)playKey(n)}))
 tween(.55+.52*song.length,f=>{if(f===1){playing=false;say('轮到你了　·　按 1–8，Z 重听')}})}
 function music(i){
 if(playing)return
 playKey(i);played.push(i)
 if(song[played.length-1]!==i){played=[];say('再试一次　·　Z 重听，或自由弹奏');return}
 if(played.length===song.length){best=song.length;played=[];say('接对了 '+best+' 个音！Z 挑战下一段');song.push(Math.floor(rand()*8))}
 }
 for(let j=0;j<8;j++){
 let x=(j-3.5)*.126,k=B([0xb4523b,0xc67542,0xd39936,0x87a85f,0x458e82,0x497b9b,0x565681,0x966587][j],x,.116,0,.112,.04,.411-j*.023,.011,keysBoard)
 pads.push(k);bind(0,k,'敲琴键 '+(j+1),()=>music(j),[-.96+x,.14,2.58])
 }
 bind(0,keysBoard,'木琴接龙',demo,[-.96,.105,2.58])
 hotMusic={demo,music,board:keysBoard}
 })
 const bedding=find(0,(p,m)=>{
  if(p.z===-.828||p.z===-.83||p.z===.256)return Math.abs(p.x)<.86&&p.y<.65
  if(p.lengthSq()||!m.geometry.attributes.position)return false
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  const c=m.geometry.boundingBox.getCenter(new V())
  return Math.abs(c.x)<.55&&Math.abs(c.y-.69)<.12&&Math.abs(c.z+1.54)<.33
 })
 function smoothBed(){blanketInteraction.made=true;say(flattenBlanket()?'你把被子抻平了。':'被子已经铺平了。')}
 const blanketInteraction=bind(0,[...blanketObjects,...bedding],()=>stage===10?'床 · 休息 / 铺被子':'铺平被子',()=>stage===10?days.sleepUntil(smoothBed):smoothBed(),[0,.72,-.82],3.2)
 blanketInteraction.always=true
 for(const o of paperScrapGroups){const item=movable(0,o,'纸团',.06,'trash');item.always=true}
 for(const o of paperCupGroups){const item=movable(0,o,'纸罐',.09,'trash');item.always=true}
 for(const o of sockGroups){const item=movable(0,o,'袜子',.08,'sock');item.always=true}
 const blinds=find(0,p=>Math.abs(p.x-1.745)<.001)
 let shut=true
 blinds.forEach(o=>o.rotation.z=-1.48)
 bind(0,blinds,'转动百叶窗',()=>{shut=!shut;const start=windowTransmission,target=shut ? .38 : 1;tween(.44,u=>{for(let o of blinds)o.rotation.z=-.05-(shut?u:1-u)*1.43;windowTransmission=start+(target-start)*u;updateWorldLighting(worldMinutes(performance.now()))})},[1.74,1.93,-.67],3.1)
 const cal=find(0,p=>Math.abs(p.x+1.38)<.002&&p.z<-1.96)
 bind(0,cal,'翻看日历',()=>say('4 月 10 日　·　给爸妈打电话。下面又补了一行：别忘了自己吃饭。',4500),[-1.38,1.39,-1.99],3)
 bind(0,find(0,p=>p.x< -2.9&&p.y>1.3&&p.y<1.8&&p.z<-.1),'看留言板',()=>say('隔壁陈伯留的字：木琴从左往右数，先试试 1、3、5。'),[-2.92,1.47,-1.08])
 addRoom(1,()=>{
 makeBall(1,-2.94,.07,.32)
 for(let j=0;j<6;j++){
 let col=j%3,row=Math.floor(j/3)
 let o=group(3.28,.158,(col-1)*.285+row*.142)
 o.position.x+=row*.32
 C(j%2?0x37766c:0xa74431,0,0,0,.101,.31,.101,o)
 for(let h of [-.144,0,.144])C(enamel,0,h,0,.104,h===0?.066:.015,.104,o)
 rack.push({o,spawn:o.position.clone(),down:false})
 bind(1,o,'重摆球瓶',()=>{resetRack();say('B 拿球，瞄准瓶子，按住空格再松开。')})
 }
 for(let sign of [-1,1]){
 const bell=group(1.22,1.29,sign*1.13)
 B(iron,0,0,0,.095,.156,.06,.015,bell)
 obj(new T.SphereGeometry(.034,16,12),enamel,0,0,-sign*.024,bell)
 let clicks=0
 bind(1,bell,'按 '+(sign>0?'201':'202')+' 门铃',()=>{note(587);tone(440,440,.64,.056,.28);say((sign>0?['门里传来小狗的脚步声。','汪！汪汪！','有人轻声说：别把它逗醒啦。']:['里面传来一阵琴声。','隔壁有人跟着哼了两句。','琴声停了。'])[clicks++%3])})
 }
 })
 const notices=['失物招领　·　走廊尽头的球瓶可以打，打完记得摆回去。','204 陈伯　·　家里橘子太多，路过来拿。','楼道公约　·　请不要半夜按门铃。','203 的小朋友　·　木琴按 Z 可以听示范。','周日下午　·　一起给窗台的花浇水。','球瓶挑战　·　试试用两球打倒六个。']
 for(let i=0;i<6;i++){
 let x=i%3*.39-.39,y=1.47+.33*Math.floor(i/3)
 bind(1,find(1,p=>Math.abs(p.x-x)<.01&&Math.abs(p.y-y)<.154&&Math.abs(p.z+1.1)<.012),'读公告 '+(i+1),()=>say(notices[i]),[x,y,-1.09])
 }
 let can,fridgeJob=null,fridgeState=false,water=false,filled=false,bloom=false,heat=false,cookTime=0,done=false,flow,pour,flower,steam,flame
 addRoom(2,()=>{
 bin(2);makeBall(2,-1.95,.067,1.87)
 flow=C(new T.MeshStandardMaterial({color:0x8fdafb,transparent:true,opacity:.61}),1.24,1.118,-2.03,.012,.227,.018)
 flow.visible=false
 const tap=find(2,p=>Math.abs(p.x-1.24)<.02&&p.y>=.99)
 tap.push(...rooms[2].filter(o=>o.geometry?.type==='TubeGeometry'&&o.material===brass))
 bind(2,[...tap,flow],()=>water?'关水龙头':'开水龙头',()=>{water=!water;flow.visible=water;say(water?'水开了。把水壶装满试试。':'水关好了。')},[1.24,1.055,-2])
 can=group(.56,1.001,-1.96)
 C(0x41878c,0,.098,0,.087,.19,.105,can);C(0x273a3a,0,.197,0,.079,.01,.079,can)
 C(enamel,.124,.11,0,.023,.184,.035,can).rotation.z=-.98
 obj(new T.TorusGeometry(.068,.009,6,24),brass,-.093,.119,0,can)
 bind(2,can,'水壶接水',()=>{
 if(!water){say('先把右边的水龙头打开。');return}
 if(filled){say('水壶满了，给旁边的盆栽浇水吧。');return}
 filled=true;say('接满了！现在可以浇花了。')
 tween(1.1,t=>{can.position.x=.56+.68*Math.min(1,t*4,(1-t)*4);can.position.z=-1.96-.063*sin(t*PI)})
 },[.56,1.12,-1.96])
 flower=group(2,1.42,-2)
 for(let n=0;n<5;n++){
 const f=new T.Group();f.position.set(.08*sin(n*2.5),.05*sin(n*3),.09*cos(n*2.5));flower.add(f)
 C(0x3e7027,0,-.115,0,.004,.23,.004,f)
 for(let j=0;j<6;j++)obj(new T.SphereGeometry(.022,10,8),n%2?0xfbb769:0xf0ddd7,.027*cos(j*PI/3),.027*sin(j*PI/3),0,f)
 obj(new T.SphereGeometry(.017,10,8),0xb65823,0,0,.021,f)}
 flower.visible=false
 const plantParts=find(2,p=>Math.abs(p.x-2)<.18&&p.y>1.04&&p.y<1.64&&Math.abs(p.z+2)<.18)
 bind(2,[...plantParts,flower],'照看盆栽',()=>{
 if(bloom)return say('陈伯：这盆花，还是她当年种的。')
 if(!filled)return say('土有点干，水壶就在水池左边。')
 filled=false;bloom=true;remember('flower','你帮忙浇过那盆花');flower.visible=true;say('开花了！陈伯说，明天剪一枝送给你。')
 tween(1.75,t=>{can.position.set(.56+1.16*sin(PI*t),1.001+.62*sin(PI*t),-1.96);can.rotation.z=-.97*sin(PI*t)**5;flower.scale.setScalar(Math.max(.001,(t-.55)/.45))})
 },[2,1.23,-2])
 const lidParts=find(2,p=>Math.abs(p.x+1.68)<.01&&p.y>1.30&&p.y<1.36)
 const pot=find(2,p=>Math.abs(p.x+1.68)<.27&&p.y>=1.03&&p.y<1.30&&p.z< -1.81)
 flame=C(new T.MeshBasicMaterial({color:0x62bfee}),-1.68,1.054,-2,.178,.019,.178);flame.visible=false
 steam=group(-1.68,1.34,-2)
 for(let i=0;i<7;i++)obj(new T.SphereGeometry(.034,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}),.09*sin(i*3),.04*i,.06*cos(i),steam)
 steam.visible=false
 bind(2,[...pot,...lidParts],()=>heat?'关火出锅':'挑战煮蛋',()=>{
 heat=!heat;flame.visible=heat;steam.visible=heat
 if(heat){cookTime=clock;say('观察火候条，在金色区间按 E 关火。',2300)}
 else{let seconds=clock-cookTime;done=seconds>=4&&seconds<=5.5
 say(done?'溏心蛋正好！陈伯：下回你掌勺。':seconds<4?'还没熟。按 E 再试一次。':'煮老了，下次早点关火。')
 if(done){note(523);tone(784,784,.38,.05,.18)}}
 },[-1.68,1.2,-2])
 pins.push(()=>{if(!heat||room!==2)return
 let t=clock-cookTime;steam.children.forEach((m,i)=>{let v=(t*.75+i*.143)%1;m.position.y=v*.38;m.material.opacity=.2*(1-v);m.scale.setScalar(.5+v)})
 lidParts.forEach((o,i)=>{o.position.y=(o.userData.y0??=o.position.y)+.006*Math.abs(sin(t*18))})
 if(t>7){heat=steam.visible=flame.visible=false;say('陈伯帮你关了火。再试一次？')}
 dirty=true})
 const fruit=find(2,p=>p.x>.78&&p.x<1.06&&p.y>.956&&p.y<1.09&&p.z>.25&&p.z<.5)
 fruit.forEach(o=>movable(2,o,'水果',.066,'fruit'))
 const fridge=find(2,p=>p.x< -2.12&&p.z< -1.41&&p.z> -1.65&&p.y<2.1)
 const hinge=group(-2.92,0,-1.55)
 hinge.updateMatrixWorld(true)
 for(let o of fridge){rooms[2].splice(rooms[2].indexOf(o),1);hinge.attach(o)}
 let open=false
 const inside=group(-2.56,0,-1.566)
 B(0xd2e9eb,0,1,0,.674,1.95,.03,0,inside)
 for(let y of [.28,.65,1,1.4,1.69]){
 B(enamel,0,y,.04,.63,.035,.095,.002,inside)
 for(let i=0;i<3;i++){let x=-.19+i*.19
 C([0x9a3823,0x47855b,0xebbb65][i],x,y+.104,.042,.058,.17,.058,inside)
 C(enamel,x,y+.198,.042,.045,.023,.045,inside)}
 }
 inside.visible=false
 fridgeJob=bind(2,[hinge,inside],()=>open?'关冰箱':'开冰箱',()=>{open=!open;fridgeState=open;inside.visible=true;tween(.53,u=>{hinge.rotation.y=-1.48*(open?smooth(u):1-smooth(u));if(u===1)inside.visible=open})},[-2.56,1.1,-1.52])
 })
 let cookingBar=document.createElement('div');cookingBar.style='position:absolute;bottom:16%;left:50%;transform:translateX(-50%);width:260px;height:13px;border:2px solid white;background:linear-gradient(90deg,#15282b 57.14%,#ffbc4a 57.14% 78.57%,#793627 78.57%)'
 cookingBar.innerHTML='<div style="position:absolute;bottom:19px;width:100%;text-align:center">火候　·　金色区域关火</div><b style="position:absolute;top:-5px;width:4px;height:20px;background:white"></b>';hud.append(cookingBar);cookingBar.hidden=true
 const aimDots=new T.Group()
 for(let i=0;i<22;i++)obj(new T.SphereGeometry(.012,6,5),new T.MeshBasicMaterial({color:0xffd685}),0,0,0,aimDots)
 function shot(){
 const speed=3.2+Math.min(1,(clock-charge)/1.1)*5.5
 const dir=cam.getWorldDirection(new V())
 return {p:local(.04,-.06,-.34),v:dir.multiplyScalar(speed).add(new V(0,1.8,0))}
 }
 function releaseObject(mode){
 if(!held)return
 const e=held,o=e.o
 let {p,v}=shot()
 if(mode==='returned'){o.visible=false;o.removeFromParent();rooms[e.r]=rooms[e.r].filter(x=>x!==o)}
 else if(mode==='reset'){o.position.copy(e.spawn);o.rotation.set(0,0,0)}
 else if(mode==='noodles'){o.visible=false;days.snack()}
 else if(mode==='eat'){o.visible=false;mo.fed();say('咔嚓！好甜。');tone(180,58,.13,.05)}
 else if(mode==='wardrobe'){o.visible=false;wardrobe.open=true;say('袜子放进衣柜了。')}
 else if(mode==='scallions'){o.visible=false;neighbours.deliver();chenSays('替我谢谢王姨，明早煮面正好用。')}
 else if(mode==='tea'){o.visible=false;remember('tea','你送来一罐茶叶');teaTime=2}
 else if(mode==='give'){o.visible=false;gift=true;peels.visible=true;remember('fruit','一个橘子，两人分着吃');tasks[10][0]='水果一人一半。明天，我也想给陈伯做顿饭。'}
 else if(mode==='place'){
 p=local(0,0,-.82)
 const [x,X,z,Z]=limits[room];p.x=T.MathUtils.clamp(p.x,x+.1,X-.1);p.z=T.MathUtils.clamp(p.z,z+.1,Z-.1)
 p.y=surface(p,room)+e.radius;o.position.copy(p);tone(150,68,.13,.055)
 }else{
 if(e.kind==='ball')attempts[room]++
 o.position.copy(p);flights.push({e,v,life:0,scored:false,r:room});tone(265,63,.12,.045)
 }
 renderer.shadowMap.needsUpdate=true;o.userData.foreground=false;held=null;hands.visible=false;charge=0;aimDots.removeFromParent();power.hidden=true;dirty=true
 }
 function physics(f,dt){
 const {e,v,r}=f,p=e.o.position,k=e.radius,[x,X,z,Z]=limits[r]
 f.life+=dt
 v.y-=9.8*dt;let old=p.y;p.addScaledVector(v,dt);e.o.rotation.z+=v.x*dt*3;e.o.rotation.x-=v.z*dt*3
 for(let [a,min,max] of [['x',x,X],['z',z,Z],['y',0,2.9]]){
 if(p[a]<min+k||p[a]>max-k){p[a]=T.MathUtils.clamp(p[a],min+k,max-k);v[a]*=-.48}
 }
 if(!f.struck&&r===room&&v.length()>1&&(days.hit(p,k)||bonds.impact(p,k))){f.struck=true;v.x*=-.28;v.z*=-.28;v.y=.45}
 if(r===1&&e.kind==='ball'){
 for(let item of rack){
 let a=item.o.position
 if(!item.down&&Math.abs(p.x-a.x)<.16&&Math.abs(p.z-a.z)<.154&&p.y<.366){
 item.down=true;score[1]++;tone(460,84,.21,.06)
 let dir=v.z>0?1:-1
 tween(.38,t=>{item.o.rotation.z=t*PI/2;item.o.position.y=.158-.057*t;item.o.position.x=item.spawn.x+.21*t;item.o.position.z=item.spawn.z+dir*.08*t})
 v.multiplyScalar(.83);say(score[1]===6?'全倒！用了 '+attempts[1]+' 球。按 X 再开一局。':'击倒 '+score[1]+' / 6　·　B 再来一球')
 }}
 }else if(bins[r]&&(e.kind==='ball'||e.kind==='trash'||e.kind==='sock')){
 const b=bins[r]
 if(old>=b.y&&p.y<=b.y&&Math.hypot(p.x-b.x,p.z-b.z)<.226){
 if(!f.struck&&e.kind==='trash'&&r===2&&bonds.witness(b))bonds.change(0,'clean')
 score[r]++
 if(e.kind==='trash'||e.kind==='sock')say('扔进垃圾桶了！')
 else{say('进了！命中 '+score[r]+' / '+attempts[r]+'　·　B 再投');note(659);tone(988,988,.36,.05,.13)}
 e.o.visible=false;return true}
 }
 const floor=surface(p,r)+k
 if(p.y<=floor&&old>=floor-.013&&v.y<0){if(v.y<-.62&&room===f.r)footstep(Math.min(.68,-v.y*.12));p.y=floor;v.y*=-.36;v.x*=.69;v.z*=.69}
 if(f.life>3.25||p.y<=floor+.012&&v.length()<.53){
 if(p.y<floor-.01||p.y>floor+.03)p.y=floor
 if(e.kind==='ball'&&r!==1)say('差一点　·　B 取回纸团再试')
 return true}
 return false
 }
 let soundTick=0
 function frame(dt){
 if((soundTick-=dt)<=0){soundTick=.15;ambience(water,heat)}
 if(lastRoom!==room){lastRoom=room;opened=false;menu();chosen=null;toast.textContent='';bar.textContent='';if(heat&&room!==2)heat=steam.visible=flame.visible=false}
 clock+=dt
 for(let i=anims.length-1;i>=0;i--){const a=anims[i],f=clamp01((clock-a.at)/a.t);a.fn(f);if(f>=1){anims.splice(i,1);renderer.shadowMap.needsUpdate=true};dirty=true}
 pins.forEach(fn=>fn(dt))
 cookingBar.hidden=!heat;if(heat)cookingBar.lastChild.style.left=100*(clock-cookTime)/7+'%'
 for(let i=flights.length-1;i>=0;i--){
 let f=flights[i],end=false
 for(let t=0;t<dt&&!end;t+=.012)end=physics(f,Math.min(.012,dt-t))
 if(end){flights.splice(i,1);renderer.shadowMap.needsUpdate=true};dirty=true}
 if(!held)return
 showHands();if(held.o.parent!==scene)scene.add(held.o)
 cam.rotation.set(pitch,yaw,0,'YXZ')
 if(held.kind==='firstBowl'){
  held.o.position.copy(local(0,-.255,-.59));held.o.rotation.set(0,yaw,0)
  grip(held.o,-.045,.09);dirty=true;return
 }
 let o=held.o;o.position.copy(local(.178,-.106,-.399));arm(1,local(.224,-.187,-.247),-.78,.15)
 if(charge){
 if(!aimDots.parent)scene.add(aimDots)
 const {p,v}=shot()
 aimDots.children.forEach((o,i)=>{let t=(i+1)*.046;o.position.copy(p).addScaledVector(v,t);o.position.y-=4.9*t*t;o.visible=o.position.y>0})
 power.hidden=false;power.firstChild.style.width=Math.min(100,100*(clock-charge)/1.1)+'%'}
 dirty=true
 }
 function interact(){
 if(chosen&&visible(chosen)&&cam.position.distanceTo(where(chosen))<=chosen.range)current=chosen
 if(current?.wardrobe&&held?.kind==='sock'){releaseObject('wardrobe');return true}
  if(current?.stairs&&held?.kind==='firstBowl'){say('先把碗放稳，再走楼梯。');return true}
  if(current?.stairs){opened=false;menu();current.run();return true}
 if(current===personEntry){charge=0;power.hidden=true;aimDots.removeFromParent();opened=false;menu();converse();return true}
 if(current?.portal&&held&&['fruit','tea','noodles','scallions','trash','sock','firstBowl'].includes(held.kind)){
  charge=0;const e=held,d=current.portal.to
  rooms[e.r]=rooms[e.r].filter(o=>o!==e.o)
  e.r=d;rooms[d].push(e.o);e.spawn.set(...[[-1.51,.1,1.9],[-1.31,.1,.24],[-1.26,.1,1.72]][d]);e.spawn.y=e.radius
  current.run();return true
 }
 if(current?.always&&held?.kind==='firstBowl'){say('先把碗放下吧。');return true}
 if(current?.always&&held)releaseObject("reset")
 if(held){
 releaseObject('place')
 return true}
 if(!current)return false
 const item=current
 if(item.always){opened=false;menu()}
 deselect();current=lit=null;if(!item.portal)objectCue(label(item));item.run();chosen=null;dirty=true
 return true
 }
 const personEntry={name:'陈伯 · 互动',a:[npc],run:()=>converse(),always:true}
 let faceNPC=false
 function before(){current=null;faceNPC=false}
 function check(o,dist,main){
 for(let a=o;a;a=a.parent){
 if(a===npc&&dist<=2.25&&free()){
   faceNPC=true;current=personEntry;return true
  }
 const e=links.get(a)
 if(e&&(!e.available||e.available())&&(e.always||free()&&!main)&&dist<=e.range&&!flights.some(f=>f.e===e)){current=e;return true}
 }
 return main
 }
 function selection(next){
 const changed=lit!==current;lit=current
 if(changed)deselect()
 const optional=!!current&&current.portal!==nextPassage();hold.classList.toggle('play',optional);ret.classList.toggle('play',optional)
 if(held&&!current?.always){
 hint.textContent='';tag.hidden=true;hold.hidden=true;ret.hidden=false
 bar.textContent=held.kind==='firstBowl'?'E 放下　·　对准陈伯按 E 还碗　·　X 归位':(faceNPC&&held.kind==='fruit'?'E 送给陈伯':'E 放下')+'　空格蓄力投出　X 归位'+(held.kind==='fruit'||stage===10&&held.kind==='noodles'?'　F 吃掉':'')
 return false}
 if(next){const text=current?label(current):tasks[stage][1];if(hold.textContent!=='E'+text)hold.innerHTML='<kbd>E</kbd>'+text}
 if(current){hint.textContent='';tag.hidden=true}
 if(!busy&&free()&&!next){
 if(chosen&&visible(chosen)){
 let d=cam.position.distanceTo(where(chosen))
 hint.textContent=label(chosen)+'　'+(d>chosen.range?'再靠近一点':'瞄准后按 E')+(stage===10?'　·　Q 附近可玩':'　·　R 回主线')
 }else if(room===0&&cam.position.distanceTo(hotMusic.board.position)<2.42)hint.textContent='Z 木琴接龙　·　数字键 1–8 弹奏'
 }
 bar.textContent=''
 return next
 }
 function control(e){
 if(paused||busy)return false
 const k=e.code
 if(k==='KeyQ'){opened=!opened;menu();return true}
 if(k==='KeyR'){chosen=null;opened=false;menu()}
 if(held?.kind==='firstBowl'&&k==='Space'){e.preventDefault();return true}
 if(held&&k==='Space'){charge=clock||.001;e.preventDefault();return true}
 if(held&&k==='KeyX'){releaseObject('reset');return true}
 if(!free())return false
 if(k==='KeyF'&&!held&&current?.bin===2){if(!e.repeat)bonds.search(bins[2]);return true}
 if(k==='KeyB'&&!held){spawnBall();if(held)say(room===1?'瞄准走廊尽头的球瓶　·　X 重摆':'试试投进废纸篓！空格蓄力，松开投出');return true}
 if(k==='KeyX'){if(held)releaseObject('reset');else if(room===1){resetRack();say('球瓶已摆好。B 拿球。')}return true}
 if(stage===10&&held&&k==='KeyF'&&held.kind==='noodles'){releaseObject('noodles');return true}
 if(held&&k==='KeyF'&&held.kind==='fruit'){releaseObject('eat');return true}
 if(room===0&&cam.position.distanceTo(hotMusic.board.position)<2.65){
 if(k==='KeyZ'){hotMusic.demo();return true}
 if(/^Digit[1-8]$/.test(k)){hotMusic.music(+e.key-1);return true}}
 return false
 }
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&charge&&held&&!paused&&!modeUI)releaseObject('throw')})
 window.addEventListener('blur',()=>{charge=0;power.hidden=true;aimDots.removeFromParent()})
 for(const p of passages){
 const e=bind(p.index,p.node,p.label,()=>travelDoor(p),p.center.toArray(),2.16)
 e.always=true;e.portal=p;e.highlight=p.moving
 }
 const closet=bind(0,wardrobe.root,()=>wardrobe.open?'关上衣柜':'打开衣柜',()=>{
 wardrobe.open=!wardrobe.open
 tone(173,88,.25,.033)
 },[-2.17,1.21,2.36],2.5)
 closet.highlight=wardrobe.handles;closet.always=true;closet.wardrobe=true
 const bedroomLamp=bind(0,roomLampSwitch,()=>roomLampOn?'关掉房间灯':'打开房间灯',toggleRoomLamp,[-.96,1.2,2.46],3.2)
 bedroomLamp.highlight=[roomSwitchLever];bedroomLamp.always=true
 roomSwitchSystems.forEach((system,room)=>{
 if(!system)return
 let on=true
 const roomName=room===1?'走廊':room===2?'陈伯家':'房间'
 const item=bind(room,system.root,()=>on?'关掉'+roomName+'的灯':'打开'+roomName+'的灯',()=>{
  on=!on
  for(const light of roomSwitchableLights[room])light.intensity=on?light.userData.roomLightIntensity:0
  system.bulbMaterial.emissiveIntensity=on?1.5:.025;system.lever.position.y=on?.026:-.026
  say(roomName+'的灯已'+(on?'打开':'关闭'));dirty=true
 },[system.root.position.x,1.2,system.root.position.z],3.2)
 item.highlight=[system.lever];item.always=true
 })
 panel.querySelector('p').textContent='抱纸箱时 X 原地放下，瞄准后 E 再抱起。对准陈伯按 E 查看关系，方向键选择，E 确认，Esc 返回。收音机可用滚轮调台。饭后自由探索，Shift + N 重开。金色是主线，薄荷绿是可选互动。Q 选择附近物件，B 拿球，空格蓄力松开投出，E 放下，X 归位。卧室木琴可用 Z 和数字键，厨房水果可按 F 吃掉。'
 function give(){
  if(!held)return
  if(held.kind==='firstBowl')firstMeal.give()
  else if(held.kind==='scallions')releaseObject('scallions')
  else if(held.kind==='fruit'&&!facts.has('fruit')){cancelDialogue();releaseObject('give')}
  else if(held.kind==='tea'&&!facts.has('tea'))releaseObject('tea')
  else{
   const msg=held.kind==='noodles'?'泡面少吃点，留着应急吧。':held.kind==='ball'?'这球你自己投，陈伯给你数着。':'心意我领了，你自己留着吧。'
   if(!chenSays(msg))notice('陈伯　'+msg)
  }
 }
 let watered=false,workSteam=false
 function animateJob(doing,t){
  if(!heat){
   if(doing==='准备晚饭'){steam.visible=true;workSteam=true;steam.children.forEach((o,i)=>o.position.y=(t*.36+.08*i)%.43)}
   else if(workSteam){steam.visible=false;workSteam=false}
  }
  if(doing==='浇花'&&!bloom&&!filled){
   watered=true;can.position.set(1.76,1.42,-1.72);can.rotation.z=-.85-.15*sin(t*3)
   if(Math.floor(t*10)%5===0)rustle(1200,.13,.025)
  }else if(watered){watered=false;can.position.set(.56,1.001,-1.96);can.rotation.z=0}
 }
 return {get bedMade(){return blanketInteraction.made},makeBed(){flattenBlanket();blanketInteraction.made=true},explore(){opened=!opened;menu()},before,check,selection,interact,frame,control,bind,movable,add:addRoom,give,animateJob,
 finishReturn(){if(held?.kind==='firstBowl')releaseObject('returned')},get held(){return held},get fridgeOpen(){return fridgeState},closeFridge(){if(fridgeState)fridgeJob.run()},get item(){return current},get carrying(){return !!held},get selected(){return !!chosen&&visible(chosen)&&cam.position.distanceTo(where(chosen))<=chosen.range}}
}
const toys=installPlay()


