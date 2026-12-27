const npc=new T.Group(),decode=s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
function dressResident(npc,parts){parts.forEach(({base,pose,tex,stride},i)=>{
 const g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(decode(base),8)
 for(const [k,n,o] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(k,new T.InterleavedBufferAttribute(buf,n,o))
 g.morphAttributes.position=[new T.BufferAttribute(decode(pose),3)]
 for(const encoded of stride){
 const delta=new Int16Array(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer)
 const values=Float32Array.from(delta,(n,k)=>buf.array[Math.floor(k/3)*8+k%3]+n*.0001)
 g.morphAttributes.position.push(new T.BufferAttribute(values,3))
 }
 // Build an additional seated pose from the neutral mesh, relying on the same topology.
 const sit=g.morphAttributes.position[5].array.slice()
 for(let j=0;j<sit.length;j+=3){
  const y=sit[j+1],z=sit[j+2],leg=Math.min(1,Math.max(0,(.91-y)/.46))
  if(y<.96){
   const knee=Math.max(0,1-Math.abs(leg-.5)*2)
   sit[j+1]=y-.425*(1-leg)-z*knee
   sit[j+2]=z*(1-knee)+leg*.395
  }else sit[j+1]-=.425
 }
 g.morphAttributes.position.push(new T.BufferAttribute(sit,3))
 const map=loader.load('data:image/png;base64,'+tex);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,alphaTest:i===3||i===2?.33:0,side:T.DoubleSide,roughness:.78}))
 if(i===1){mesh.material.color.setHex(0xb0a397);mesh.material.roughness=.24}
 if([0,3,4].includes(i)){
  const p=g.attributes.position,colors=[]
  for(let k=0;k<p.count;k++){
   const x=Math.abs(p.getX(k)),y=p.getY(k),z=p.getZ(k)
   const patch=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))*T.MathUtils.clamp((z-.055)*18,0,1)
   if(i===0){
    const warm=patch(.043,1.47,.026,.022),shade=patch(.031,1.493,.023,.009),lip=patch(.006,1.435,.019,.006)
    colors.push(1-.12*shade,1-.115*warm-.19*shade-.23*lip,1-.09*warm-.15*shade-.15*lip)
   }else{
    const v=i===3?.86+.58*T.MathUtils.clamp((x-.045)*31,0,1)+.08*Math.sin(x*720):.95+.045*Math.sin(112*y+6*Math.sin(22*z))
    colors.push(v,v,v)
   }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.material.vertexColors=true
  mesh.material.roughness=i===4?.91:i===3?.68:.61
 }
 mesh.castShadow=false;mesh.receiveShadow=true;npc.add(mesh)
})
}
dressResident(npc,PERSON)
npc.rotation.y=-.22
rooms[2].push(npc)
rooms[1].push(npc)
npc.position.set(-.47,.005,-.63)
let metInside=false,npcSteps=0,entering=false,doorWalk=false,doorOpen=0
const entrySpot={id:'entry',x:-1.69,z:1.29,direct:true,speed:.85,clearance:.48}
const radioSpot={id:'radio',x:-1.73,z:-.27,speed:.82,clearance:.5}
const nearSpot=(spot,d)=>Math.hypot(npc.position.x-spot.x,npc.position.z-spot.z)<d
function addRoom(n,fn){scene.clear();fn();rooms[n].push(...scene.children);roomSwitchableLights[n].push(...scene.children.filter(o=>o instanceof T.PointLight&&o.userData.roomLightIntensity!==undefined));scene.clear()}
function print(x,y,z,w,h,lines,color='#402b1d',paper='#f2dfb9'){
 let g=canvas(512);g.fillStyle=paper;g.fillRect(0,0,512,512);g.textAlign='center';g.fillStyle=color
 lines.forEach((l,i)=>{g.font='bold '+Math.min(330/lines.length,445/l.length)+'px sans-serif';g.fillText(l,256,(i+.72)*512/lines.length)})
 let t=new T.CanvasTexture(g.canvas);t.colorSpace=T.SRGBColorSpace
 return obj(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t}),x,y,z)
}
const parcel=new T.Group(),tray=new T.Group()
const soupBowl=new T.Group(),contents=new T.Group(),sticks=new T.Group()
let contactShadow,knob,led,lid,radioParts
addRoom(1,()=>{
 scene.add(parcel);parcel.position.set(-1.22,0,-.82)
 B(0xb98a56,0,.184,0,.51,.36,.4,.009,parcel)
 B(0xe1af73,0,.186,0,.085,.367,.405,.002,parcel)
 parcel.add(print(.09,.2,.205,.22,.14,['204','陈 先生']))
 B(0x6b4127,0,.095,.205,.43,.012,.004,0,parcel)
})
addRoom(2,()=>{
 let fill=new T.PointLight(0xffead6,2.1,3);fill.userData.roomLightIntensity=2.1;fill.position.set(-1.65,1.85,.65);scene.add(fill);ao(-.94,.012,-.56,1,.74);contactShadow=scene.children.at(-1)
 // wall calendar and sideboard
 B(pine,-2.63,.414,.52,.53,.82,1.48)
 B(wood,-2.61,.84,.52,.61,.055,1.57)
 for(let z of [.05,.52,.99]){
 B(wood,-2.35,.44,z,.046,.68,.44);B(brass,-2.3,.57,z,.055,.043,.043)
 }
 print(-2.936,1.81,.44,.54,.68,['四 月',' 1  2  3  4  5  6  7',' 8  9 10 11 12 13 14','15 16 17 18 19 20 21','22 23 24 25 26 27 28','29 30'],'#903521').rotation.y=PI/2
 for(let j=0;j<3;j++){
 let z=.88+j*.107;C(j?enamel:0x84451d,-2.55,.958,z,.047,.177);C(j?0x8a3931:enamel,-2.55,1.056,z,.05,.035)
 C(0xfbf3d2,-2.55,.96,z,.048,.085)
 }
 const radioStart=scene.children.length
 B(wood,-2.56,1.032,.31,.285,.33,.63,.027)
 B(0x392c22,-2.41,1.032,.31,.026,.273,.566)
 for(let j=0;j<14;j++)B(0xa08056,-2.389,1.03,.057+j*.021,.017,.246,.008)
 B(0xcba86c,-2.386,1.104,.458,.021,.055,.199)
 for(let j=0;j<13;j++)B(iron,-2.373,1.108,.369+j*.015,.003,j%3?.014:.031,.004)
 knob=B(brass,-2.346,.977,.459,.09,.091,.091,.022)
 B(iron,.048,0,0,.008,.065,.009,.003,knob)
 led=B(0x3c2716,-2.367,1.047,.539,.02,.019,.019)
 line(brass,[new V(-2.64,1.18,.12),new V(-2.64,1.65,-.23)],.005)
 radioParts=scene.children.slice(radioStart)
 // dinner pot and tea towels
 B(0x85999a,1.47,.65,-1.66,.31,.48,.032)
 for(let y of [.47,.505])B(enamel,1.47,y,-1.636,.31,.012,.01)
})
addRoom(0,()=>{
 scene.add(tray);tray.position.set(-2.62,.813,-.855);tray.visible=false
 B(pine,0,.014,0,.49,.029,.64,.013,tray)
 for(let i of [-1,1])B(wood,i*.234,.04,0,.022,.052,.64,.006,tray)
 const glaze=(color,roughness=.32)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide})
 const ivorySoup=glaze(0xfff6dd,.19),blue=glaze(0x284975,.2)
 function turned(profile,m,parent=tray){
 return obj(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),m,0,0,0,parent)}
 const bowlStart=tray.children.length
 turned([[0,.031],[.066,.031],[.067,.044],[.084,.05],[.104,.065],[.121,.085],[.137,.116],[.153,.164],[.16,.187],[.159,.193],[.154,.193],[.148,.166],[.13,.121],[.1,.08],[0,.058]],ivorySoup)
 function ring(x,y,z,r,w,m,parent=tray){
 let o=obj(new T.TorusGeometry(r,w,8,48),m,x,y,z,parent);o.rotation.x=PI/2;return o}
 for(let [y,r] of [[.192,.157],[.185,.159],[.172,.1555],[.049,.082]])ring(0,y,0,r,.0017,blue)
 soupBowl.position.y=.112
 for(const m of tray.children.slice(bowlStart)){m.position.y-=.112;soupBowl.add(m)}
 tray.add(soupBowl)
 const foodStart=tray.children.length
 const broth=canvas(768),grad=broth.createRadialGradient(384,384,0,384,384,385)
 grad.addColorStop(0,'#b4631b');grad.addColorStop(.87,'#984112');grad.addColorStop(1,'#552004');broth.fillStyle=grad;broth.fillRect(0,0,768,768)
 for(let j=0;j<2600;j++){
 let x=rand()*768,y=rand()*768,r=1+rand()**6*10
 broth.beginPath();broth.arc(x,y,r,0,PI*2);broth.fillStyle='rgba(255,170,30,.34)';broth.fill();broth.strokeStyle='#752d1066';broth.stroke()
 broth.beginPath();broth.arc(x,y,r*.85,3,4.6);broth.strokeStyle='#ffefad9c';broth.stroke()
 }
 let soup=glaze(0xffffff,.22);soup.map=new T.CanvasTexture(broth.canvas);soup.map.colorSpace=T.SRGBColorSpace
 obj(new T.CircleGeometry(.15,96),soup,0,.165,0,tray).rotation.x=-PI/2
 const wheat=[glaze(0xffdb85),glaze(0xe5a643),glaze(0xfbc461)]
 for(let j=0;j<39;j++){
 let pts=[],p=rand()*6.28,r=.025+.082*rand(),q=rand()*6.28
 for(let k=0;k<=32;k++){
 let a=p+k*.156,d=r+.015*sin(3*a+q)+.012*cos(a*5+p)
 pts.push(new V(.01+d*cos(a),.163+.007*sin(a*2+q)+.003*cos(a*5+p)+.00011*j,d*sin(a)))}
 line(wheat[j%3],pts,.0026,tray)}
 function oval(x,y,z,a,b,c,m){
 let o=obj(new T.SphereGeometry(1,40,20),m,x,y,z,tray);o.scale.set(a,b,c);return o}
 for(let j=0;j<2;j++){
 let x=-.065+j*.083,z=.045+j*.036
 oval(x,.178,z,.043,.013,.054,ivorySoup).rotation.y=.44
 oval(x+.002,.19,z-.003,.027,.009,.028,glaze(0xff9308,.19))
 }
 for(let j=0;j<5;j++){
 let a=-1.38+.284*j
 let leaf=new T.Group();tray.add(leaf);leaf.rotation.y=-a;leaf.position.set(.002,.175+j*.001,-.006)
 let o=oval(0,0,0,.048,.009,.022,glaze([0x42721e,0x679320,0x326316,0x5a8e22,0x396619][j]))
 leaf.add(o);o.position.set(.083,0,0)
 for(let k=-3;k<=3;k++){
 let x=.083+k*.009
 for(let side of [-1,1])line(0x799b30,[new V(x,.009,0),new V(x+.012,.006,.014*side)],.0007,leaf)}
 line(0xb3c861,[new V(.014,.003,0),new V(.049,.007,0),new V(.109,.009,0)],.0027,leaf)}
 for(let i=0;i<44;i++){
 let a=rand()*6.28,r=rand()*.056,x=.008+r*cos(a),z=-.024+r*sin(a)
 if(z>.024||x>.032&&z<-.026)continue
 let o=ring(x,.18+rand()*.003,z,.004+rand()*.003,.0016,i%3?0x659625:0xb4cb52)
 o.rotation.x+=rand()*.78;o.rotation.y=rand()*.6;o.scale.x=.73
 }
 contents.add(...tray.children.slice(foodStart));tray.add(contents)
 const stickStart=tray.children.length
 for(let x of [.188,.212]){
 let o=C(0x5a2515,x,.048,0,.006,.454,.0035,tray);o.rotation.x=PI/2
 for(let z of [.145,.158,.183])ring(x,.048,z,.0057,.001,brass).rotation.x=0}
 sticks.position.set(.2,.048,-.227)
 for(const m of tray.children.slice(stickStart)){m.position.sub(sticks.position);sticks.add(m)}
 tray.add(sticks)
 lid=new T.Group();tray.add(lid);lid.position.y=.204
 turned([[.166,-.011],[.165,-.004],[.145,.01],[.108,.024],[.052,.034],[0,.034]],blue,lid)
 ring(0,-.006,0,.165,.002,ivorySoup,lid)
 C(brass,0,.046,0,.025,.026,.014,lid)
 let note=print(.015,.046,.317,.251,.188,['趁热吃。','碗明天再还。']);note.rotation.set(-PI/2,0,PI/2);tray.add(note)
})
const block0=blocked
blocked=(x,z)=>block0(x,z)||room===2&&(x< -2.06&&z>-.45&&z<1.53||npc.visible&&Math.hypot(x-npc.position.x,z-npc.position.z)<.5)
const tasks=[
 ['谁在敲门？爸妈说这周也不回来。','去开门',0,[-.34,1.49,1.32],[.15,1.21,2.91]],
 ['陈伯　「小默，搭把手？这箱子，帮我搬到对门去。」','抱起纸箱',1,[-2.19,1.42,.49],[-1.22,.28,-.82]],
 ['您歇着，我来搬。','敲响 204 的门',1,[-2,1.5,.53],[-2,1.35,-1.2]],
 ['陈伯　「就搁餐桌上吧。沉吧？」','放下纸箱',2,[-1.44,1.5,1.65],[.04,.821,.34]],
 ['陈伯　「你瞧这收音机，又哑巴了。以前你陈奶奶天天拿它听戏。」','修好收音机',2,[-1.52,1.39,.59],[-2.48,1.07,.31]],
 ['旋钮松了，试试转一下……','调到有声音的地方',2,[-1.78,1.21,.52],[-2.346,.977,.459]],
 ['陈伯　「哎，对喽！就是这段。小默，晚上吃的啥？」','和陈伯说话',2,[-1.31,1.48,1.26],[-.94,1.32,-.56]],
 ['陈伯　「又吃泡面啊？老这么吃，胃哪受得了。」','接过晚饭',2,[-1.56,1.49,1.12],[-.94,1.21,-.56]],
 ['','',0,[],[]],
 ['书桌上，陈伯还给我留了张纸条。','揭开碗盖',0,[-1.65,1.32,-.73],[-2.62,1.044,-.855]],
 ['还冒着热气呢。','自由探索',0,[],[-2.62,.93,-.74]]
]
tasks.push(['得小心点，别把汤洒了。','打开 203 室',1,[],[-2,1.35,1.15]],['好久没闻到这么香的饭了。','放下晚饭',0,[],[-2.62,.81,-.855]])
let stage=0,busy=false,sound,track
$('header div:last-child').hidden=true
$('footer').innerHTML='<div id="words"><b id="speaker"></b><span id="speech"></span></div><div id="controls">WASD 移动　·　移动鼠标环顾　·　瞄准后按 E　·　R 看向目标　·　M 声音　·　H 隐藏</div><button id="hold" style="border-radius:7px;touch-action:none"></button>'
const style=document.createElement('style');style.textContent='footer{flex-wrap:wrap;gap:16px}#words{width:100%;text-align:center;font:600 clamp(17px,2.1vw,29px)/1.55 system-ui;color:white;text-shadow:1px 1px 2px #000,-1px -1px 2px #000,0 2px 6px #000}#speech{display:inline}#controls{opacity:.8}body.dreaming canvas{filter:blur(2px) brightness(.48)}body[data-stage="dream"] #hud,body[data-stage="dream"] #toys,body[data-stage="dream"] footer{display:none!important}#dream{position:fixed;inset:0;z-index:10;display:grid;place-items:center;background:radial-gradient(ellipse at center,#271e2be8,#0d0d12f5);backdrop-filter:blur(8px);color:#fff3d2;text-align:center}#dream div{animation:dreamIn 1.2s ease-out both}#dream small{display:block;color:#ffd79c;font-size:17px;letter-spacing:.25em;margin-bottom:24px}#dream p{font:500 clamp(26px,4vw,52px)/1.8 serif;letter-spacing:.08em;margin:0;text-shadow:0 2px 16px #000}#dream em{display:block;margin-top:38px;color:#fff9;font:14px system-ui;font-style:normal}@keyframes dreamIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media(max-width:710px){#controls{display:none}footer{justify-content:center}}';document.head.append(style)
$('footer').style.background='linear-gradient(transparent,#160e09ef)'
$('footer').style.paddingTop='64px'
const hold=$('#hold')
function focusTask(preserveRoom=false){
 renderer.shadowMap.needsUpdate=true
 deselect();guide.textContent=hints[stage]
 const [msg,verb,r,pos,target]=tasks[stage]
 if(!preserveRoom&&(room!==r||!scene.children.length))go(r)
 // A prior interaction may have left the camera inside a desk edge.
 if(stage===10&&room===0&&blocked(cam.position.x,cam.position.z)){
  cam.position.set(-1.43,1.56,-.84);stepPos.copy(cam.position)
 }
 hold.innerHTML='<kbd>E</kbd>'+verb
 $('#goal').textContent=room>=3?outdoorMessages[room]:nextPassage()?.label||hints[stage];document.body.dataset.room=room
 $('#chapter').textContent=room>=3?locationNames[room]:locationNames[room]+'　/　'+(stage<=3?'搭把手':stage<=7?'老收音机':'一碗热面')
 dirty=true
 hold.style.background='#251e17df'
 if(stage>=4)metInside=true
 npc.visible=room===2?metInside:room===1&&!metInside
 contactShadow.visible=room===2&&metInside
 dropButton.hidden=!carryingBox()
 document.body.dataset.stage=stage;syncResident();$('#mission').hidden=stage===10
}
/* PARCEL */
const ret=document.createElement('div')
ret.id='reticle';document.body.append(ret)
const guide=document.createElement('div');guide.id='guide';$('header').append(guide)
style.textContent+='#reticle{position:fixed;pointer-events:none;top:50%;left:50%;transform:translate(-50%,-50%);width:6px;height:6px;border-radius:50%;background:white;box-shadow:0 0 3px 1px #000b}#reticle.ready{background:#ffda83;outline:1px solid #ffe4a8;outline-offset:5px}body.clean #reticle{display:none}#guide{font-size:15px;text-shadow:0 1px 4px #000}#hold{border:1px solid #ffd788;color:#ffdf9d}#hold[hidden]{display:none}'
const doors=rooms[0].filter(o=>o.isMesh&&Math.abs(o.position.z-2.93)<.001&&Math.abs(o.position.x-.15)<.001||o.isMesh&&Math.abs(o.position.z-2.858)<.001)
const targets=[doors,[parcel],door204,[tableTop],radioParts,[knob],[npc],[npc],[mess],[tray],[]]
const hints=['打开卧室门','拿起走廊的纸箱','敲响 204 室的门','把纸箱放到餐桌上','修好旁柜上的收音机','转动收音机的旋钮','和陈伯说话','接过陈伯做的面','','查看书桌上的晚饭','自由探索　·　Q 附近可玩']
const reach=[2,2.35,2,2.15,1.5,1.15,2.25,2.25,2.35,1.55]
targets.push(door203,rooms[0].filter(o=>o.isMesh&&Math.abs(o.position.x+2.64)<.001&&Math.abs(o.position.y-.77)<.001))
hints.push('端着面回到 203 室','把晚饭放在书桌上')
reach.push(2.2,1.75,1.75)
const ray=new T.Raycaster(),center=new T.Vector2(),saved=new Map()
let active=false
function deselect(){
 for(const [m,original] of saved){m.material.dispose();m.material=original}
 saved.clear();active=false;ret.classList.remove('ready');hold.hidden=true
}
function pick(){
 toys.before()
 if(busy||!loaded)return false
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();scene.updateMatrixWorld(true)
 ray.setFromCamera(center,cam);ray.far=Math.max(3.2,reach[stage]??3.2)
 const hits=ray.intersectObjects(scene.children,true)
 for(let {object:o,distance} of hits){
 if(!o.isMesh||o.material?.depthWrite===false)continue
 let match=false,visible=true
 for(let a=o;a;a=a.parent){if(!a.visible||a.userData.foreground)visible=false;if(targets[stage].includes(a))match=true}
 if(visible)return toys.check(o,distance,match&&room===tasks[stage][2]&&distance<=reach[stage])
 }
 return false
}

const spoken=new Set(),subtitle=$('#words')
document.body.append(subtitle)
style.textContent+='#words{position:fixed;pointer-events:none;transition:opacity .32s;transform:translate(-50%,-50%);max-width:min(86vw,740px);width:max-content;opacity:0;line-height:1.6;padding:4px 12px;border-radius:6px;background:#110e084d}body.clean #words{display:none}footer{min-height:100px}'
let speechStart=0,speechDuration=1
let timer,pendingReply=''
const responses={1:tasks[2][0],3:'还行，没看着那么沉。',6:'我买了点吃的，回去一泡就行。',7:{elder:'锅里正好多一碗，你端回去。下回想吃，敲门就行。',reply:'那……我可真端走啦。谢谢陈伯。'}}
function lineActive(now){
 return now<lineUntil||!!voice&&now<voiceEnd
}
function sayLine(text,elder,reply='',speaker=''){
 subtitle.classList.remove('reaction')
 clearTimeout(timer)
 pendingReply=reply
 $('#speaker').textContent=speaker|| (elder?'陈伯：':'陈默：')
 $('#speaker').style.color=(elder||speaker==='妈妈：')?'#ffce78':'#93ddff'
 $('#speech').textContent=text
 subtitle.style.opacity=1
 speechStart=performance.now();speechDuration=Math.max(1650,500+text.length*190);lineUntil=speechStart+speechDuration
 speakLine(text,elder,speaker.includes('王姨'))
 timer=setTimeout(hideLine,lineUntil-performance.now()+180)
 dirty=true
}
let dreamActive=false,dreamTimer,dreamOverlay
function wakeDream(){
 if(!dreamActive)return
 clearTimeout(dreamTimer);dreamActive=false;cancelDialogue();busy=false
 dreamOverlay?.remove();dreamOverlay=null;document.body.classList.remove('dreaming');focusTask(true)
 aim(1.05,1.64,.24,new V(.15,1.35,2.82),48);dirty=true
}
function dreamIntro(){
 if(dreamActive)return
 dreamActive=true;busy=true;keys.clear();cancelDialogue();document.body.classList.add('dreaming');document.body.dataset.stage='dream'
 dreamOverlay=document.createElement('div');dreamOverlay.id='dream';dreamOverlay.innerHTML='<div><small>梦里，妈妈轻声说</small><p>我和你爸不在你身边，<br>要好好照顾自己。</p><em>按 E 醒来</em></div>';document.body.append(dreamOverlay)
 subtitle.style.left='50%';subtitle.style.top='48%'
 sayLine('我和你爸不在你身边，要好好照顾自己。',false,'','妈妈：')
}
function advanceReply(now){
 if(pendingReply&&!lineActive(now)){
  if(pendingReply===tasks[2][0])spoken.add(2)
  if(typeof pendingReply==='string')sayLine(pendingReply,false)
  else sayLine(pendingReply.elder,true,pendingReply.reply)
 }
}
function hideLine(){
 clearTimeout(timer)
 if(pendingReply||lineActive(performance.now())){timer=setTimeout(hideLine,120);return}
 subtitle.style.opacity=0
}
function cancelDialogue(){
 pendingReply='';lineUntil=0;stopLine();hideLine()
}
function remindParcel(){
 if(room===0||!parcelLine())return
 cancelDialogue()
 const msg=room===2?'小默，帮我把箱子放到餐桌上吧。':'小默，帮我把箱子拿进屋吧。'
 subtitle.style.left='50%';subtitle.style.top='70%'
 sayLine(msg,true,room===1?'哎，这就来。':'')
}
function showNearby(pickNear,repairStarted=false){
 if(room!==tasks[stage][2])return
 if(busy||paused)return
 const [msg,,,pos,target]=tasks[stage],point=personTarget()
 if(!msg)return
 const horizontal=Math.hypot(cam.position.x-point.x,cam.position.z-point.z)
 if(stage===3&&entering&&!pickNear)return
 if(stage===4&&!repairStarted&&(entering||!nearSpot(radioSpot,.24)))return
 if(stage!==4&&!pickNear&&horizontal>[1.95,1.9,1.85,2.2,1.6,1.1,2.1,2.1,2.9,1.3,1.5,1.95,1.55][stage])return
 if(!spoken.has(stage)){
 if((stage===6||stage===7)&&!pickNear)return
 if(pendingReply||lineActive(performance.now()))return
 spoken.add(stage)
 const elder=msg.startsWith('陈伯　')
 sayLine(elder?msg.slice(4,-1):msg,elder,responses[stage])
 }
 if(subtitle.style.opacity!=='1'||subtitle.classList.contains('reaction'))return

 if($('#speaker').textContent==='陈伯：'&&npc.visible)point.copy(npc.position).y+=1.48
 cam.updateMatrixWorld();point.project(cam)
 const margin=subtitle.offsetWidth/2+10
 subtitle.style.left=T.MathUtils.clamp(innerWidth*(point.z>1?.5:.5+point.x*.5),margin,innerWidth-margin)+'px'
 subtitle.style.top=innerHeight*T.MathUtils.clamp(point.z>1?.76:.5-point.y*.5+(stage===1?-.16:.18),.24,.75)+'px'
}
let uiTime=-100,uiStage=-1
function updateSelection(){
 if(modeUI||guestSeat.sitting){deselect();ret.hidden=true;hold.hidden=true;tag.hidden=true;hint.textContent=guestSeat.sitting?'E 起身':'';return}
 if(busy){ret.hidden=tag.hidden=true;hint.textContent='';hold.hidden=true;return}
 const now=performance.now()
 if(room===2&&stage===uiStage&&!focusMove&&!drag&&!keys.size&&now-uiTime<32)return
 uiTime=now;uiStage=stage
 let next=pick()
 showNearby(next&&(!toys.item||toys.item.a?.[0]===npc)&&!toys.carrying);navigation(next);next=toys.selection(next)
 ret.hidden=busy
 if(next===active)return
 deselect()
 if(next){
 active=true;ret.classList.add('ready');hold.hidden=false
 for(const root of toys.item?.highlight||toys.item?.a||targets[stage])root.traverseVisible(m=>{
 if(root===npc||!m.isMesh||!m.material.emissive||!m.material.depthWrite)return
 saved.set(m,m.material);m.material=m.material.clone()
 m.material.emissive.setHex(toys.item&&toys.item.portal!==nextPassage()?0x11543d:stage===6||stage===7?0x492907:0x543607)
 })
 }
 dirty=true
}
function start(){
 if(spring.blocked||spring.scripted)return
 if(paused||modeUI)return
 if(focusMove){if(!active&&!toys.selected)return;focusMove=null}
 if(busy||!loaded||(!pick()&&!toys.carrying&&!toys.selected))return
 audioOn()
 if(toys.interact()||stage===10)return
 continueStory()
}
function continueStory(){
 if(stage===3&&!spoken.has(3)&&!pendingReply&&!lineActive(performance.now()))showNearby(true)
 if(stage===4&&!spoken.has(4)){
  // Keep walking during the repair animation if the player reached the dial first.
  cancelDialogue();showNearby(true,true)
 }
 if(stage===4){dialAnimation();return}
 if(stage===6||stage===7){
  if(!spoken.has(stage)){cancelDialogue();showNearby(true)}
  look()
 }
 deselect();ret.hidden=true;act()
}
hold.onclick=start
onblur=()=>keys.clear()

onkeydown=e=>{
 if(spring.key(e))return
 if(e.code==='F3'){e.preventDefault();if(!e.repeat&&!dreamActive&&!paused)community.toggle();return}
 if(modeUI&&e.repeat&&!['ArrowRight','ArrowLeft'].includes(e.code))return
 if(guestSeat.key(e)||panelInput(e))return
 if(e.repeat)return
 if(e.code==='Escape'&&mouseLook.locked()){mouseLook.unlock();return}
 if(e.code==='Tab'||(e.code==='Escape'&&!paused)){e.preventDefault();help();return}
 if(paused)return
 if(e.code==='KeyM'){muted=!muted;$('#volume').textContent=muted?'已静音 · M':'已开启 · M';if(muted){stopLine();sound?.suspend()}else audioOn();return}
 audioOn()
 if(e.code==='KeyH')document.body.classList.toggle('clean')
 if(dreamActive&&e.code==='KeyE'){wakeDream();if(e.isTrusted)mouseLook.request();return}
 if(busy){
  if(stage===9&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))keys.add(e.code)
  return
 }
 if(e.code==="KeyX"&&carryingBox()){dropParcel();return}
 if(toys.control(e))return
 if(stage===10&&e.code==='KeyN'&&e.shiftKey)location.reload()
 else if(e.code==='KeyE')start()
 else if(e.code==='KeyR')look()
 else keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
function act(){
 if(stage===10)return
 busy=true;keys.clear();drag=false;dirty=true
 let at=performance.now(),action=stage;cue(action)
 const mealStart=tray.position.clone(),mealRot=tray.quaternion.clone()
 const perform=motion(action)
 if(action===7){scene.add(tray);tray.visible=true;perform(0)}
 function animate(t){
 let u=Math.min(1,(t-at)/({0:900,1:1150,2:1000,3:1050,5:1600,6:1800,7:1550,8:1400,9:1050,11:900,12:1050}[action]||1200)),a=(1-cos(PI*u))/2,b=sin(PI*u)



 if(action===6||action===7){
  const lean=action===7?.78*smooth(u/.34)*(1-smooth((u-.42)/.49)):.26*smooth(u/.25)*(1-smooth((u-.25)/.32))
  for(const m of npc.children){
   const w=m.morphTargetInfluences
   if(!w)continue
   for(let i=0;i<6;i++)w[i]*=1-lean
   w[0]+=lean
  }
 }
 if(action===8){mess.scale.y=1-a;if(a>.55&&!clean){tidy();renderer.shadowMap.needsUpdate=true}}
 if(action===9){lid.position.set(-.12*a, .204+.22*b-.176*a,-.425*a);lid.rotation.x=b*.26}
 if(action===12){
 tray.position.lerpVectors(mealStart,new V(-2.62,.813,-.855),a);tray.position.y+=.11*b
 tray.quaternion.copy(mealRot).slerp(new T.Quaternion(),a);grip(tray,.024,.145)
 }else if(action===11){placeMeal(t)}else perform(u)
 dirty=true
 if(u<1)return requestAnimationFrame(animate)
 if([3,6,7].includes(action)&&(pendingReply||lineActive(t)))return requestAnimationFrame(animate)
 hands.visible=false;parcel.userData.foreground=false
 if(action===1)rooms[room]=rooms[room].filter(o=>o!==parcel)
 if(action===3){
  rooms[2].push(parcel);remember("box","你帮忙把箱子送进屋")
  cancelDialogue()
 }


 if(action===12){tray.userData.foreground=false;facts.add("meal")}
 stage=action===1&&room===2?3:({5:6,7:11,11:12,12:9})[action]??(stage+1)
 focusTask(stage===11||action===1)

 if(stage===11||stage===12)placeMeal(t)
 if(stage===10)notice('对准面碗按 E，趁热吃吧。')
 view.style.opacity='1';busy=false
 }
 requestAnimationFrame(animate)
}
const personTarget=()=>nextPassage()?.center.clone()||(stage===6||stage===7?npc.position.clone().add(new V(0,1.27,0)):new V(...tasks[stage][4]))
/* RESIDENT */
const moveResident=makeResident(npc)
let previous=performance.now()
const clamp01=x=>Math.min(1,Math.max(0,x))
function living(now){
 let realDt=Math.max(0,(now-previous)/1000),dt=Math.min(.085,realDt);previous=now
 mouseLook.sync()
 if(paused||spring.blocked){requestAnimationFrame(living);return}
 if(voice&&now>voiceEnd)stopLine()
 advanceReply(now)
 if(voice&&!spoken.has(stage))dirty=true
 wardrobe.step(dt);toys.frame(dt);lifeTick(Math.min(.25,realDt));neighbours.tick(dt);bonds.tick();days.tick(Math.min(.25,realDt));guestSeat.tick(Math.min(.25,realDt))
 if(busy||!keys.size)stepPos.copy(cam.position)
 else if(stepPos.distanceTo(cam.position)>.54&&now-lastStep>220){
  stepPos.copy(cam.position);lastStep=now;footstep()
 }
 if(focusMove){
 const f=focusMove,k=smooth((now-f.at)/310)
 yaw=f.yaw+f.gap*k;pitch=f.pitch+(f.tilt-f.pitch)*k;dirty=true
 if(k===1)focusMove=null
 }
 if(!busy&&!spoken.has(stage)&&lineUntil&&now>lineUntil){lineUntil=0;dirty=true}
 if(!busy&&(stage===11||stage===12)){cam.rotation.set(pitch,yaw,0,'YXZ');placeMeal(now);dirty=true}
 if(npc.visible&&(room===1||room===2)){
 const oldX=npc.position.x,oldZ=npc.position.z
 const priorityJob=teaTime>0||fridgeTime>=18||radio.wait===0
 const seatGoal=guestSeat.goal(),meetingGoal=neighbours.chenGoal()
 const chat=(stage===6||stage===7)&&!priorityJob&&!seatGoal
 const talking=!(days.napping&&seated>.8)&&!guestSeat.sitting&&!neighbours.pairing()&&(modeUI==="talk"||dialogHold>0||subtitle.style.opacity==="1"||now<lineUntil||!!voice&&now<voiceEnd||chat&&(busy||cam.position.distanceTo(npc.position)<2.8))
 let goal=null
 if(room===1){
  const following=carryingBox()||doorWalk
  goal={id:'hall',direct:true,speed:1.04,clearance:.54,
    x:doorWalk?-1.78:following?T.MathUtils.clamp(cam.position.x+.85,-3.8,3.8):oldX,
    z:doorWalk?-.66:following?T.MathUtils.clamp(cam.position.z-.35,-.62,.62):oldZ}
 }else if(entering)goal=entrySpot
 else if(stage===4){
  // Stand on the free side of the cabinet when the player is already at the dial.
  if(!spoken.has(4)&&Math.hypot(cam.position.x-radioSpot.x,cam.position.z-radioSpot.z)<.55){
   radioSpot.z=cam.position.z<.41?1.02:-.27
  }
  goal=radioSpot
 }
 else if(stage<=3)goal={id:'wait',x:oldX,z:oldZ,direct:true}
 const dayGoal=days.goal()
 if(dayGoal)goal=dayGoal
 else if(seatGoal)goal=seatGoal
 else if(meetingGoal)goal=meetingGoal
 else if(visitGoal())goal=visitGoal()
 else if(room===2&&!entering&&!talking&&!busy&&priorityJob)goal=everydayGoal(dt)||goal
 else if(room===2&&!entering&&!chat&&!talking&&!busy&&(stage!==4||spoken.has(4)))goal=everydayGoal(dt)||goal
 const finishingWalk=stage===4&&busy&&!nearSpot(radioSpot,.18)&&!radio.ready
 moveResident(dt,cam.position,chat&&!meetingGoal,false,busy&&!doorWalk&&!entering&&!finishingWalk,
   talking&&!doorWalk&&!finishingWalk&&!(room===1&&stage===2),goal)
 workPose(dt,goal,talking,oldX,oldZ)
 animateExpression(dt)
 if(room===2&&entering&&(nearSpot(entrySpot,.08)||npc.position.z<1.87&&cam.position.distanceTo(npc.position)<1.8))entering=false
 if(room===2&&doorOpen>0&&npc.position.z<1.92){
  doorOpen=Math.max(0,doorOpen-dt*1.9)
  passages.find(p=>p.index===2).pivot.rotation.y=1.43*smooth(doorOpen)
  if(!doorOpen)impact()
 }
 npcSteps+=Math.hypot(npc.position.x-oldX,npc.position.z-oldZ)
 if(npcSteps>.405){npcSteps-=.405;footstep(.67/Math.max(1,cam.position.distanceTo(npc.position)*.55))}
 contactShadow.position.set(npc.position.x,.012,npc.position.z)
 dirty=true
 }
 firstMeal.tick(Math.min(.12,realDt));spring.tick(Math.min(.25,realDt));community.tick();mo.tick()
 if(!busy&&(stage===2||stage===3)){carry(now);dirty=true}
 requestAnimationFrame(living)
}
const hands=new T.Group(),arms=[]
hands.userData.foreground=true
const skin=npc.children[0],attrs=skin.geometry.attributes,raw=attrs.position.data.array,verts=[]
for(let k=0;k<raw.length;k+=24){
 let good=true
 for(let q=k;q<k+24;q+=8)if(raw[q]>-.178||raw[q+2]<.114||raw[q+1]>.994)good=false
 if(good)for(let j=0;j<24;j++)verts.push(raw[k+j])
}
const hg=new T.BufferGeometry(),hb=new T.InterleavedBuffer(new Float32Array(verts),8)
for(const [k,n,o] of [['position',3,0],['normal',3,3],['uv',2,6]])hg.setAttribute(k,new T.InterleavedBufferAttribute(hb,n,o))
hg.translate(.2378,-.92,-.1652);hg.rotateY(PI);hg.rotateX(.69)
// Furthest fingertip along the hand's forward axis, in palm coordinates.
const fingerPad=new V(0,0,Infinity)
for(let i=0;i<hb.count;i++){
 const v=new V().fromBufferAttribute(hg.attributes.position,i)
 if(v.z<fingerPad.z)fingerPad.copy(v)
}
const sleeveMat=cloth('#485e64'),rib=cloth('#293e47')
for(let side of [-1,1]){
 let palm=new T.Group(),hand=new T.Mesh(hg,skin.material.clone());palm.add(hand);hands.add(palm)
 hand.scale.x=side;hand.material.color.setHex(0xffe1ca);hand.material.roughness=.65
 const sleeve=new T.Mesh(new T.CylinderGeometry(.043,.078,1,28,18),sleeveMat)
 let v=sleeve.geometry.attributes.position
 for(let i=0;i<v.count;i++){let y=v.getY(i),f=1+.056*sin(y*59+v.getX(i)*23)+.035*sin(y*30+v.getZ(i)*42);v.setXYZ(i,v.getX(i)*f,y,v.getZ(i)*f)}
 sleeve.geometry.computeVertexNormals()
 const cuff=new T.Mesh(new T.CylinderGeometry(.038,.047,.079,28),rib)
 hands.add(sleeve,cuff);arms.push({palm,sleeve,cuff,side})
}
const local=(x,y,z)=>new V(x,y,z).applyQuaternion(cam.quaternion).add(cam.position)
function arm(i,wrist,roll=0,bend=0){
 let {palm,sleeve,cuff,side}=arms[i]
 palm.visible=sleeve.visible=cuff.visible=!!wrist
 if(!wrist)return
 const elbow=local(.32*side,-.38,.095),axis=wrist.clone().sub(elbow),len=axis.length()
 axis.normalize();palm.position.copy(wrist);palm.quaternion.copy(cam.quaternion)
 palm.rotateZ(roll);palm.rotateX(bend);palm.rotateY(side*.09)
 sleeve.quaternion.setFromUnitVectors(new V(0,1,0),axis);cuff.quaternion.copy(sleeve.quaternion)
 sleeve.scale.y=Math.max(.02,len-.055);sleeve.position.copy(elbow).lerp(wrist,.5).addScaledVector(axis,-.0275)
 cuff.position.copy(wrist).addScaledVector(axis,-.027)
}
function showHands(){if(hands.parent!==scene)scene.add(hands);hands.visible=true}
function grip(item,y,z){
 showHands()
 for(let i=0;i<2;i++){
 const s=i?1:-1
 const w=new V(s*(item===soupBowl?.196:item===tray?.259:.292),y,z).applyQuaternion(item.quaternion).add(item.position)
 arm(i,w,-s*.16,.16)
 }
}
function carry(now){
 cam.rotation.set(pitch,yaw,0,'YXZ')
 const bob=sin(now*.009)*(keys.size?.016:.003)
 if(parcel.parent!==scene)scene.add(parcel)
 parcel.userData.foreground=true
 parcel.quaternion.copy(cam.quaternion);parcel.position.copy(local(.005*sin(now*.004),-.463+bob,-.70))
 grip(parcel,.303,.173)
}
const smooth=x=>{x=clamp01(x);return x*x*(3-2*x)}
function motion(action){
 let touched=false
 let savedPos=cam.position.clone(),origin=parcel.position.clone(),rot=parcel.quaternion.clone()
 let target=personTarget()
 if(action===0)target.set(.49,1,2.82)
 if(action===2)target.set(-1.96,1.38,-1.12)
 if(action===4||action===5)target.set(-2.296,.978,.459)
 if(action===9)target.set(-2.62,1.07,-.855)
 if(action===3)target.set(-.1,1,.39)
 if(action===7)target=npc.position.clone().add(new V(0,1.12,0))
 const approach=target.clone().sub(savedPos),dist=approach.length()
 let travel=approach.clone().normalize().multiplyScalar(Math.max(0,dist-(action===1||action===3?.94:.68)))
 if(action===6||action===8)travel.setScalar(0)
 if(action===7)travel.multiplyScalar(.48)
 return u=>{
 const reach=smooth(u/.38)*(1-smooth((u-.73)/.27)),lift=smooth((u-.34)/.5)
 if(action!==9)cam.position.copy(savedPos).addScaledVector(travel,reach)
 if(action===6)return
 if(action===8){showHands();for(let i=0;i<2;i++)arm(i,local((i?1:-1)*(.21+.11*sin(PI*u)),-.6+.42*reach,-.23-.39*reach),i?1.15:-1.15);return}
 showHands()
 if(action===1||action===3){
 parcel.userData.foreground=true
 let p=action===1?local(0,-.463,-.70):new V(-.1,.825,.39)
 const f=action===1?lift:smooth(u/.72)
 parcel.position.copy(origin).lerp(p,f);parcel.position.y+=.12*sin(f*PI)
 parcel.quaternion.copy(rot).slerp(action===1?cam.quaternion:new T.Quaternion(),f)
 grip(parcel,.303,.173)
 let visibility=action===1?smooth(u/.34):1-smooth((u-.72)/.28)
 for(let i=0;i<2;i++)arm(i,local(i?.31:-.31,-.57,-.19).lerp(arms[i].palm.position,visibility),i?-.18:.18)
 return
 }
 if(action===7){
 // Chen offers the bowl, holds still during the grip, then transfers its weight.
 const offer=smooth(u/.32),take=smooth((u-.43)/.52),grasp=smooth((u-.08)/.32)
 const carryPoint=local(0,-.34,-.63)
 const offered=target.clone().add(new V(0,-.20+.08*offer,.27+.15*offer).applyQuaternion(npc.quaternion))
 tray.position.copy(offered).lerp(carryPoint,take)
 tray.position.y+=.034*sin(take*PI)
 tray.rotation.y=yaw
 for(let i=0;i<2;i++){
  const sign=i?1:-1
  const hand=new V(sign*.259,.024,.145).applyQuaternion(tray.quaternion).add(tray.position)
  arm(i,local(sign*.27,-.49,-.2).lerp(hand,grasp),-sign*.16,.16)
 }
 return
 }
 let tip=target.clone()
 if(action===9)tip.copy(lid.position).add(tray.position).y+=.05
 if(action===2){parcel.position.copy(local(-.08,-.50,-.66));parcel.quaternion.copy(cam.quaternion);arm(0,local(-.363,-.20,-.49),.14,.14)}
 if(action===2)tip.z+=.085*Math.abs(sin(u*PI*6))
 if(action===5){
  // Reach, settle on the dial, turn together, then release.
  const turn=(radio.freq-88)/14
  const orientation=new T.Quaternion().setFromAxisAngle(new V(0,1,0),PI/2)
  orientation.multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),-.68+1.5*turn))
  const contact=knob.position.clone().add(new V(.052,0,0))
  const wrist=contact.clone().sub(fingerPad.clone().applyQuaternion(orientation))
  arm(0,null)
  arm(1,local(.26,-.49,-.22).lerp(wrist,reach))
  const palm=arms[1].palm
  palm.quaternion.slerp(orientation,reach)
  if(!touched&&reach===1&&fingerPad.clone().applyQuaternion(palm.quaternion).add(palm.position).distanceTo(contact)<.002){
   touched=true;tone(390,210,.08,.055)
  }
  if(touched){
   knob.rotation.x=1.5*turn
   const locked=station(radio.freq)==='戏曲'
   led.material.color.setHex(locked?0x9ad77b:0xff9f39);led.material.emissive.setHex(locked?0x63bc44:0xaa5000)
  }
  return
 }
 let w=tip.add(new V(.057,-.024,.157).applyQuaternion(cam.quaternion))
 if(action!==2)arm(0,null);arm(1,local(.26,-.49,-.22).lerp(w,reach),-.63,-.08)
 }
}
const ui=document.createElement('div')
ui.id='hud'
ui.innerHTML='<div id="mission"><div id="chapter"></div><div id="goal"></div></div><canvas id="radar" width="360" height="360"></canvas><div id="tag"><i></i><b></b></div><div id="hint"></div>'
document.body.append(ui)
const panel=document.createElement('dialog')
panel.innerHTML='<small>留一截春天　 /　 操作</small><h2>一碗热面</h2><p>跟着金色标记走。中心白点变成金色时，按一次 E。</p><div>移动和侧移 <b>W A S D</b></div><div>环顾四周 <b>移动鼠标</b></div><div>看向目标 <b>R</b></div><div>互动 <b>E</b></div><div>对准床休息 <b>E</b></div><div>社区观察 <b>F3</b></div><div>隐藏界面 <b>H</b></div><div>声音 <b id="volume">M</b></div><button id="resume">继续　Tab</button><button id="restart">返回主菜单</button>'
document.body.append(panel)
style.textContent+=`
body{background:#0c0c0a}
header,#controls,#guide{display:none!important}
#hud{pointer-events:none;position:fixed;inset:0;font-family:system-ui;text-shadow:0 1px 4px #0009;color:white}
#mission{position:absolute;left:3vw;top:5vh;padding:9px 36px 11px 15px;background:linear-gradient(90deg,#10120fd9 45%,transparent);border-left:3px solid #ffd176;min-width:245px}
#chapter{font-size:12px;letter-spacing:2px;color:#ffda91;font-weight:600}
#goal{margin-top:4px;font-size:clamp(16px,1.46vw,22px);font-weight:600;letter-spacing:1px}
#radar{position:absolute;left:2.6vw;bottom:4vh;width:clamp(100px,19vh,175px);filter:drop-shadow(0 2px 6px #0007);cursor:default}
#tag{position:absolute;display:flex;gap:7px;align-items:center;transform:translate(-50%,-50%);color:#ffda80;font-size:13px;white-space:nowrap;filter:drop-shadow(0 1px 2px #151009)}
#tag i{width:11px;height:11px;transform:rotate(45deg);border:2px solid #ffda80;background:#30250b80}
#tag b{font-variant-numeric:tabular-nums;color:white}
#tag[hidden],body.clean #hud{display:none}
#hint{position:absolute;bottom:6vh;left:50%;transform:translateX(-50%);font-size:14px;background:#10120fb0;padding:8px 14px;border-radius:3px;white-space:nowrap}
#hint:empty{display:none}
footer{justify-content:flex-end;background:none!important;min-height:0!important;bottom:2vh}
#hold{font-size:16px;box-shadow:0 2px 10px #0004;color:white;background:#111710dd!important;border:0;border-radius:3px!important;padding:9px 15px}
#hold kbd{font:bold 15px system-ui;color:#201c12;background:#ffda85;border-radius:3px;padding:1px 7px;margin-right:10px}
#words{z-index:3;max-width:min(65vw,750px);background:none;font-weight:600;line-height:1.5;text-shadow:0 2px 4px black,1px 1px 1px black,-1px -1px 2px black}
@keyframes appear{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
dialog{background:#161915f5;color:#fff;border:1px solid #fff2;padding:30px;width:min(440px,90vw);border-radius:7px}
dialog::backdrop{background:#07090690;backdrop-filter:blur(5px)}
dialog small{margin:0;color:#ffda85}dialog h2{font-size:30px;margin:8px 0}
dialog div{padding:9px 0;border-bottom:1px solid #fff2}dialog b{float:right;color:#ffdf9f}
dialog button{margin:24px 12px 0 0;border-radius:3px}#resume{background:#ffda85;color:#191916}
@media(max-width:740px){#radar{width:88px}#hint{bottom:20vh;font-size:12px}#mission{min-width:0;padding-right:16px}#hold{font-size:13px}}
`
let paused=false,muted=false,focusMove=null,lastStep=0,stepPos=new V(),lineUntil=0
const radar=$('#radar').getContext('2d'),tag=$('#tag'),hint=$('#hint')
const footprints=[
 [[-.55,.45,5,5],[0,-.8,1.84,2.5],[-2.64,-1.08,.63,1.67],[-2.54,2.36,.78,1.1]],
 [[0,0,10,2.6],[-2,1.19,1.1,.14],[-2,-1.19,1.1,.14],[2,1.19,1.1,.14],[2,-1.19,1.1,.14]],
 [[0,0,6,5],[.45,.38,1.75,1.04],[-.26,-2.05,5.3,.79],[-2.63,.52,.53,1.48],[.45,1.14,.48,.46],[.45,-.38,.48,.46]]]
function mapHUD(target){
 const c=radar,p=cam.position
 c.clearRect(0,0,360,360);c.save();c.translate(180,180)
 c.beginPath();c.arc(0,0,168,0,PI*2);c.fillStyle='#0c1212ce';c.fill();c.lineWidth=7;c.strokeStyle='#0b0d0cd9';c.stroke();c.clip()
 c.save();c.rotate(yaw);c.scale(39,39);c.translate(-p.x,-p.z)
 footprints[room].forEach(([x,z,w,d],i)=>{
 c.fillStyle=i?'#353a37':'#92958e';c.fillRect(x-w/2,z-d/2,w,d)
 if(!i){c.strokeStyle='#e4ded2';c.lineWidth=.094;c.strokeRect(x-w/2,z-d/2,w,d)}
 })
 if(npc.visible){c.beginPath();c.arc(npc.position.x,npc.position.z,.14,0,PI*2);c.fillStyle='#a0e6ef';c.fill()}
 c.restore()
 if(target){
 const dx=target.x-p.x,dz=target.z-p.z,s=Math.min(39,146/Math.max(.01,Math.hypot(dx,dz)))
 c.save();c.rotate(yaw);c.translate(dx*s,dz*s);c.rotate(PI/4-yaw)
 c.fillStyle='#ffd165';c.fillRect(-10,-10,20,20);c.lineWidth=3;c.strokeStyle='#402e11';c.strokeRect(-10,-10,20,20);c.restore()
 }
 c.beginPath();c.moveTo(0,-21);c.lineTo(14,15);c.lineTo(0,9);c.lineTo(-14,15);c.closePath();c.fillStyle='white';c.lineWidth=4;c.strokeStyle='#141b18';c.stroke();c.fill();c.restore()
}
let mapTime=-100,lastMapStage=-1
function navigation(selected){
 const dest=personTarget(),distance=cam.position.distanceTo(dest)
 if(stage===10&&room<3){tag.hidden=true;hint.textContent='';if(performance.now()-mapTime>65||lastMapStage!==10){mapHUD(null);mapTime=performance.now();lastMapStage=10}return}
 if(performance.now()-mapTime>65||lastMapStage!==stage){mapHUD(dest);mapTime=performance.now();lastMapStage=stage}
 tag.hidden=busy||selected
 const q=dest.clone().project(cam)
 const v=cam.worldToLocal(dest.clone())
 let x=q.x,y=-q.y
 if(v.z>=0){x=v.x>=0?1.2:-1.2;y=0}
 const off=Math.abs(x)>.86||Math.abs(y)>.7
 const scale=Math.max(1,Math.abs(x)/.84,Math.abs(y)/.65)
 tag.style.left=(50+50*x/scale)+'%'
 tag.style.top=(50+50*y/scale-(off?0:stage===6||stage===7?16:6))+'%'
 const symbol=tag.querySelector('i')
 symbol.style.transform=off?'rotate('+(Math.atan2(y,x)*180/PI+45)+'deg)':'rotate(45deg)'
 symbol.style.borderWidth=off?'3px 3px 0 0':'2px'
 tag.querySelector('b').textContent=distance.toFixed(1)+' m'
 hint.textContent=busy||selected?'':off?'按 R 看向目标':distance>(room>=3?3.1:reach[stage])?'WASD 靠近目标':'移动鼠标，将白点对准目标'

}
/* AUDIO */
function look(){
 const thought=stage===10&&room<3?mo.target:null
 if(stage===10&&room<3&&!thought){toys.explore();return}
 const dir=(thought?thought.clone():personTarget()).sub(cam.position)
 const gap=Math.atan2(-dir.x,-dir.z)-yaw
 focusMove={at:performance.now(),yaw,pitch,gap:Math.atan2(sin(gap),cos(gap)),tilt:Math.atan2(dir.y,Math.hypot(dir.x,dir.z))}
}
let pauseAt=0
function help(){
 if(busy||modeUI)return
 paused=!paused;keys.clear();drag=false;focusMove=null
 mouseLook.sync()
 if(paused){pauseAt=performance.now();panel.showModal();if(voice)speechEngine.pause();sound?.suspend();clearTimeout(timer)}
 else{panel.close();speechStart+=performance.now()-pauseAt;if(voice){voiceEnd+=performance.now()-pauseAt;speechEngine.resume()}lineUntil+=performance.now()-pauseAt;if(subtitle.style.opacity==='1')timer=setTimeout(hideLine,3100);if(!muted)sound?.resume();dirty=true}
}
$('#resume').onclick=help
$('#restart').onclick=()=>{spring.save();location.reload()}
panel.oncancel=e=>{e.preventDefault();help()}
const wheel=view.onwheel
view.onwheel=e=>{if(!spring.blocked&&!busy&&!paused&&!modeUI)wheel(e)}
function placeMeal(now){
 if(tray.parent!==scene)scene.add(tray)
 tray.visible=true;tray.userData.foreground=true
 tray.position.copy(local(0,-.385+sin(now*.007)*.003,-.66));tray.quaternion.copy(cam.quaternion)
 grip(tray,.024,.145)
}

requestAnimationFrame(living)
/* FURNISHINGS */
/* SANDBOX */
/* LIFE */
/* PLACES */
// Facial deltas are added to the existing gait and seated poses.
// Coordinates are measured on Chen's mesh, in millimetres relative to the model origin.
function installExpressions(npc,who,faceShift=0){
 const head=npc.children.slice(0,3)
 let turn=0,nod=0
 function makeNeck(){return npc.children.slice(0,4).map(m=>{
  const g=m.geometry,p=g.attributes.position,k=g.morphAttributes.position.length
  for(const axis of ['turn','nod']){
   // Base vertices interleave position, normal and UV. Morph targets require packed XYZ.
   const a=new Float32Array(p.count*3)
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j)-1.33,z=p.getZ(j)-.012
    a[3*j]=x;a[3*j+1]=p.getY(j);a[3*j+2]=p.getZ(j)
    const angle=T.MathUtils.smoothstep(y,0,.09)*(axis==='turn'?.14:.078)
    const c=Math.cos(angle),s=Math.sin(angle)
    if(axis==='turn'){a[3*j]=c*x+s*z;a[3*j+2]=.012+c*z-s*x}
    else{a[3*j+1]=1.33+c*y-s*z;a[3*j+2]=.012+c*z+s*y}
   }
   const attr=new T.BufferAttribute(a,3);attr.name=axis;g.morphAttributes.position.push(attr)
  }
  m.updateMorphTargets()
  return {m,k}
 })}
 const bell=(d,r)=>Math.exp(-(d*d)/(r*r))
 const smoothGate=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)}
 for(const [part,m] of head.entries()){
  const g=m.geometry,p=g.attributes.position,base=g.morphAttributes.position.length
  m.userData.expressionBase=base
  const names=['blink','smile','brow','jaw','gazeX','gazeY']
  const shapes=names.map(()=>new Float32Array(3*p.count))
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*1000,y=p.getY(i)*1000+faceShift,z=p.getZ(i)*1000,a=Math.abs(x),side=Math.sign(x)
   const offset=(j,dx=0,dy=0,dz=0)=>{
    shapes[j][i*3]=(x+dx)*.001;shapes[j][i*3+1]=(y+dy-faceShift)*.001;shapes[j][i*3+2]=(z+dz)*.001
   }
   for(let k=0;k<names.length;k++)offset(k)
   if(part===1){
    // Rotate the eyeballs around their own centres, with slight recession under closed lids.
    const rx=x-side*32,ry=y-1505,rz=z-116
    offset(0,0,0,-3)
    offset(4,.15*rz,0,-.15*rx)
    offset(5,0,.13*rz,-.13*ry)
   }else if(part===2){
    offset(2,0,2.9+bell(a-20,12),.35)
    offset(1,0,.85,.24)
   }else if(y>1360&&y<1560&&z>63){
    const front=smoothGate(63,115,z),eye=bell(a-30,15)*front
    const lid=eye*bell(y-1503,9)
    offset(0,0,(1501.4-y)*Math.min(1,1.48*lid),1.25*lid)
    const corner=bell(a-22,11)*bell(y-1431,10)*front
    const cheek=bell(a-35,19)*bell(y-1469,22)*front
    offset(1,side*(2.9*corner+cheek),4.3*corner+2.8*cheek+lid*.6,cheek-1.2*corner)
    const brow=front*bell(a-28,23)*bell(y-1519,9)
    offset(2,0,3.4*brow,.35*brow)
    const jaw=front*smoothGate(1360,1398,y)*(1-smoothGate(1428,1433,y))*bell(a,34)
    const lip=front*bell(a,20)*bell(y-1435,3.8)
    offset(3,0,-5.6*jaw+.8*lip,-1.4*jaw+.5*lip)
   }
  }
  names.forEach((name,i)=>{const attr=new T.BufferAttribute(shapes[i],3);attr.name=name;g.morphAttributes.position.push(attr)})
  m.updateMorphTargets()
 }
 head[1].material.roughness=.29
 let time=0,nextBlink=1.7,smile=0,brow=0,jaw=0,gx=0,gy=0
 function update(dt){
  time+=dt
  const phase=time-nextBlink
  const blink=who==='陈伯：'&&days.napping&&seated>.8?1:phase<0?0:phase<.075?smoothGate(0,.075,phase):1-smoothGate(.09,.22,phase)
  if(phase>.22)nextBlink=time+2.4+Math.random()*3.2
  const speaking=Number(subtitle.style.opacity)===1&&$('#speaker').textContent===who&&lineActive(performance.now())
  const engaged=who==='王姨：'?modeUI==='wang'||speaking:modeUI==='talk'||speaking||dialogHold>0||Number(subtitle.style.opacity)===1&&room===2
  const mood=who==='王姨：'?neighbours.mood():neighbour.mood,annoyed=mood==='有点无奈'||mood.includes('介意')
  const happy=mood==='很高兴'||mood==='惦记着你'||who==='陈伯：'&&doing==='听戏'
  const ease=(v,d,k)=>v+(d-v)*(1-Math.exp(-k*dt))
  smile=ease(smile,annoyed?-.22:happy?(engaged?.73:.26):engaged?.27:.04,4)
  brow=ease(brow,(annoyed?-.48:engaged?.42:0)+(speaking?.26*Math.sin(time*6):0),8)
  // Approximate speech timing from the visible text; pause on punctuation.
  const words=$('#speech').textContent||''
  const progress=Math.max(0,(performance.now()-speechStart)/speechDuration)*words.length
  const index=Math.floor(progress),glyph=words[index]||''
  const syllable=!glyph||/[。？！、，…；]/.test(glyph)?0:
   (.43+(glyph.charCodeAt(0)%8)*.072)*Math.pow(Math.sin(Math.PI*(progress-index)),.8)
  jaw=ease(jaw,speaking?syllable:0,24)
  const dx=cam.position.x-npc.position.x,dz=cam.position.z-npc.position.z
  const horizontal=Math.max(.35,Math.hypot(dx,dz))
  gx=ease(gx,engaged?T.MathUtils.clamp((dx*cos(npc.rotation.y)-dz*sin(npc.rotation.y))*3/horizontal,-1,1):.25*sin(time*1.7),10)
  gy=ease(gy,engaged?T.MathUtils.clamp((cam.position.y-1.51+seated*.42)*4/horizontal,-1,1):-.24,10)
  turn=ease(turn,gx*.74,4)
  nod=ease(nod,-gy*.48+(speaking?.31*sin(time*4.4):.08*sin(time*1.4)),5)
  for(const {m,k} of neck){m.morphTargetInfluences[k]=turn;m.morphTargetInfluences[k+1]=nod}
  for(const m of head){
   const w=m.morphTargetInfluences,k=m.userData.expressionBase
   w[k]=blink;w[k+1]=smile;w[k+2]=brow;w[k+3]=jaw;w[k+4]=gx;w[k+5]=gy
  }
 }
 const neck=makeNeck()
 return update
}
const animateExpression=installExpressions(npc,'陈伯：')
/* NEIGHBOURS */
/* BONDS */
/* DAYS */
worldMinutes=()=>days.worldMinutes
/* COMMUNITY */
/* FIRST MEAL */
/* SPRING */
/* THOUGHTS */

// Lock only during play. A browser can require another click after Esc or a reload.
const mouseLook=(()=>{
 const startDrag=view.onpointerdown,dragMove=view.onpointermove
 const hint=document.createElement('div')
 hint.id='mouseLookHint'
 hint.style.cssText='position:fixed;top:8%;left:50%;transform:translateX(-50%);padding:6px 14px;background:#16221ee0;color:#ffedc7;border-radius:4px;pointer-events:none;z-index:24;font:13px system-ui'
 hint.hidden=true;document.body.append(hint)
 let pending=false,wanted=false,failed=false,leaving=false,nearby=false
 const locked=()=>document.pointerLockElement===view
 const menu=()=>!spring.running||spring.blocked||paused||modeUI||nearby||dreamActive||document.hidden
 function refresh(){
  const hide=!!(menu()||busy||locked()||pending||drag||document.body.classList.contains?.('clean'))
  if(hint.hidden!==hide)hint.hidden=hide
  const text=failed?'单击重试锁定，或按住左键拖动环顾':'点击画面，移动鼠标环顾'
  if(hint.textContent!==text)hint.textContent=text
 }
 function release(){
  drag=false
  if(locked()&&!leaving){leaving=true;document.exitPointerLock()}
  refresh()
 }
 function fail(){
  if(!pending)return
  failed=true;pending=false;wanted=false;refresh()
 }
 function request(){
  if(menu()||locked()||pending||leaving||failed)return
  wanted=pending=true
  try{view.requestPointerLock()?.catch(fail)}catch{fail()}
  refresh()
 }
 function sync(gesture=false){
  if(menu()){release();return}
  if(gesture&&wanted&&!busy)request()
  refresh()
 }
 document.addEventListener('pointerlockerror',fail)
 document.addEventListener('pointerlockchange',()=>{
  pending=false;drag=false
  if(locked()){
   failed=false;wanted=true
   if(menu())release()
  }else{
   const manual=!leaving;leaving=false
   if(manual){wanted=false;keys.clear();focusMove=null}
  }
  refresh()
 })
 document.addEventListener('mousemove',e=>{
  if(!locked()||menu()||busy||(!e.movementX&&!e.movementY))return
  focusMove=null
  yaw-=e.movementX*.0024
  pitch=T.MathUtils.clamp(pitch-e.movementY*.0024,-1.49,1.45)
  dirty=true
 })
 view.onpointerdown=e=>{
  if(menu()||busy||e.button!==0)return
  audioOn();focusMove=null
  if(e.pointerType==='touch'||!view.requestPointerLock){startDrag(e);return}
  if(failed){failed=false;startDrag(e)}
  request()
 }
 view.onpointermove=e=>{if(drag&&!locked()&&!busy&&!menu())dragMove(e)}
 // Menu buttons run before the bubbling click. Restore only a previously locked view.
 window.addEventListener('click',e=>{if(e.isTrusted&&e.target!==view)sync(true)})
 window.addEventListener('keyup',e=>{if(e.isTrusted&&!e.repeat&&['KeyE','KeyQ','Enter','Tab','F4','Escape','KeyR'].includes(e.code))sync(true)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){wanted=false;keys.clear();release()}})
 return {sync,request,locked,unlock(){wanted=false;keys.clear();release()},setNearby(v){nearby=v;sync()}}
})()

/* PERFORMANCE */
focusTask()
spring.boot()
const draw=renderer.render.bind(renderer)
renderer.render=(world,camera)=>{if(world===scene&&camera===cam)updateSelection();return draw(world,camera)}
}